/* ==================================================================
 * 引擎层 · 背景音乐 / 歌单（v1.5.7 重做）
 * ------------------------------------------------------------------
 * 曲库内容在 **js/21b-audio-tracks.js**（改完刷新即生效，别在这里加曲子）。
 * 音频文件放 assets/music/。这个文件只管播放与界面。
 *
 *   · 三种来源：曲库（仓库里的文件）/ 本地导入（blob）/ 内置备用（合成）
 *   · 玩家把任意来源组合成一个歌单，上下移或拖拽排序，可增删
 *   · 循环模式：顺序循环 / 单曲循环 / 随机
 *   · 可拖动的听歌进度条（timeupdate 更新，拖动即 seek）
 *   · 音量、歌单、循环模式都写进 localStorage
 *
 * ★ 浏览器不允许页面一打开就出声：默认暂停，玩家点一次「▶ 播放」才启动。
 * ★ 导入的本地文件只在本次会话有效（blob URL 刷新即失效），读档时自动滤掉。
 * ★ 曲库为空时不自动播放任何东西；面板会提示去放文件或本地导入。
 *
 * 维护等级：配置层（曲目表在 21b）/ 引擎层（下面别乱动）
 * ================================================================== */

    /* 内置备用：Web Audio 实时合成的短循环，不加载任何外部文件。
     * v1.5.7 起降级为「备用」，默认不进歌单 —— 默认曲库由 21b 决定。 */
    const AUDIO_TRACKS = [
      {id: "lamp", n: "晚自习的灯", tag: "慢 · 正弦 · 一拍一音", bpm: 62, wave: "sine", gain: .16, echo: .22, pad: true,
        notes: [60, 64, 67, 72, 67, 64, 62, 0, 60, 64, 69, 72, 69, 64, 62, 0]},
      {id: "lixing", n: "立行号", tag: "平稳 · 五声音阶", bpm: 76, wave: "triangle", gain: .13, echo: .14, pad: true,
        notes: [60, 62, 64, 67, 69, 67, 64, 62, 60, 0, 64, 67, 69, 72, 69, 0]},
      {id: "stars", n: "群星", tag: "稀疏 · 高音 · 长回声", bpm: 52, wave: "sine", gain: .12, echo: .42, pad: false,
        notes: [72, 0, 0, 79, 0, 76, 0, 0, 74, 0, 0, 81, 0, 79, 0, 0]},
      {id: "grass", n: "草原", tag: "明亮 · 大调 · 稍快", bpm: 96, wave: "triangle", gain: .11, echo: .12, pad: true,
        notes: [67, 69, 71, 72, 71, 69, 67, 64, 62, 64, 67, 69, 67, 64, 62, 0]},
      {id: "rain", n: "雨后", tag: "小调 · 很慢 · 低音垫", bpm: 56, wave: "sine", gain: .15, echo: .30, pad: true,
        notes: [57, 60, 64, 0, 62, 60, 57, 0, 55, 57, 60, 64, 62, 0, 57, 0]},
      {id: "wind", n: "风的形状", tag: "轻 · 无和弦垫 · 跳音", bpm: 108, wave: "sine", gain: .10, echo: .26, pad: false,
        notes: [72, 76, 79, 0, 76, 74, 72, 0, 69, 72, 76, 0, 74, 72, 69, 0]},
      {id: "dusk", n: "黄昏教学楼", tag: "暖 · 慢三拍", bpm: 68, wave: "triangle", gain: .13, echo: .20, pad: true,
        notes: [60, 0, 64, 67, 0, 64, 62, 0, 59, 0, 62, 67, 0, 64, 62, 0]},
      {id: "ink", n: "素墨", tag: "极简 · 留白多", bpm: 48, wave: "sine", gain: .10, echo: .36, pad: false,
        notes: [60, 0, 0, 0, 67, 0, 0, 0, 64, 0, 0, 0, 62, 0, 0, 0]}
    ];

    const AUDIO_KEY = "htzx_audio_v2";
    let AUDIO = {
      ctx: null, master: null, delay: null, timer: null,
      volume: .45, playing: false,
      el: null,                 // 统一的 <audio>，用于曲库 / 本地导入
      curId: "", idx: 0, srcTry: 0,
      seeking: false, seekPct: 0,
      queue: [], order: "loop",   // loop | one | random
      imported: [],               // {id, n, url, fileName}
      builtinStep: 0,
      dragFrom: -1
    };

    /* ------------------------------------------------------------------
     * 曲目录：三种来源合成一张表，界面和歌单都按 id 引用
     * ------------------------------------------------------------------ */
    function audioLibEntries() {
      const list = (typeof AUDIO_LIBRARY !== "undefined" && Array.isArray(AUDIO_LIBRARY)) ? AUDIO_LIBRARY : [];
      return list.filter(t => t && (t.file || t.url)).map((t, i) => {
        /* v1.5.8 多格式兼容：主源 + 可选 alt 回退源，按浏览器能力自动挑 */
        const srcs = [];
        if (t.url) srcs.push(t.url);
        else {
          if (t.file) srcs.push("assets/music/" + t.file);
          if (t.alt) srcs.push("assets/music/" + t.alt);
        }
        return {id: "lib:" + i, kind: "lib", n: String(t.n || t.file || "未命名"),
          by: String(t.by || ""), srcs: srcs, src: srcs[0] || ""};
      });
    }
    function audioFileEntries() {
      return AUDIO.imported.map(x => ({id: x.id, kind: "file", n: x.n, by: "本地导入",
        srcs: [x.url], src: x.url}));
    }
    function audioBuiltinEntries() {
      return AUDIO_TRACKS.map(t => ({id: "built:" + t.id, kind: "builtin", n: t.n,
        by: "内置备用 · " + t.tag, srcs: [], src: "", raw: t}));
    }
    function audioAllEntries() {return audioLibEntries().concat(audioFileEntries(), audioBuiltinEntries());}
    function audioEntry(id) {return audioAllEntries().find(x => x.id === id) || null;}

    function audioLoad() {
      try {
        const d = JSON.parse(localStorage.getItem(AUDIO_KEY) || "{}");
        if (Number.isFinite(d.volume)) AUDIO.volume = Math.max(0, Math.min(1, d.volume));
        if (["loop", "one", "random"].indexOf(d.order) >= 0) AUDIO.order = d.order;
        if (Array.isArray(d.queue)) {
          /* 本地导入的 blob URL 刷新就失效，读回来时滤掉，别留一首点不动的 */
          AUDIO.queue = d.queue.filter(id => typeof id === "string" && id.indexOf("file:") !== 0 && audioEntry(id));
        } else {
          /* 第一次打开：曲库里有什么就全进歌单（曲库为空 → 空歌单） */
          AUDIO.queue = audioLibEntries().map(x => x.id);
        }
        if (typeof d.idx === "number") AUDIO.idx = Math.max(0, Math.min(AUDIO.queue.length - 1, d.idx));
        if (typeof d.curId === "string" && audioEntry(d.curId)) AUDIO.curId = d.curId;
      } catch (e) {AUDIO.queue = audioLibEntries().map(x => x.id);}
    }
    function audioSave() {
      try {
        localStorage.setItem(AUDIO_KEY, JSON.stringify({
          volume: AUDIO.volume, order: AUDIO.order, queue: AUDIO.queue,
          idx: AUDIO.idx, curId: AUDIO.curId
        }));
      } catch (e) {}
    }

    /* ------------------------------------------------------------------
     * 多格式兼容（v1.5.8）
     * ------------------------------------------------------------------
     * 曲库是 m4a / AAC；玩家还会导入 mp3 / ogg / flac / opus / webm …
     * 用 canPlayType 逐源判断，挑第一个浏览器说得出 "probably"/"maybe" 的。
     * 判断不出来就交给浏览器自己试，error 事件再自动切下一个源 ——
     * 不会因为一首放不了就把整个歌单卡住。
     * ------------------------------------------------------------------ */
    const AUDIO_FORMATS = [
      {ext: "mp3",  mime: 'audio/mpeg',                       label: "MP3"},
      {ext: "m4a",  mime: 'audio/mp4; codecs="mp4a.40.2"',  label: "M4A / AAC"},
      {ext: "aac",  mime: 'audio/aac',                        label: "AAC"},
      {ext: "mp4",  mime: 'audio/mp4',                        label: "MP4 音频"},
      {ext: "ogg",  mime: 'audio/ogg; codecs="vorbis"',       label: "Ogg Vorbis"},
      {ext: "oga",  mime: 'audio/ogg',                        label: "Ogg"},
      {ext: "opus", mime: 'audio/ogg; codecs="opus"',         label: "Opus"},
      {ext: "wav",  mime: 'audio/wav',                        label: "WAV"},
      {ext: "wave", mime: 'audio/wav',                        label: "WAV"},
      {ext: "flac", mime: 'audio/flac',                       label: "FLAC"},
      {ext: "webm", mime: 'audio/webm; codecs="opus"',        label: "WebM"},
      {ext: "3gp",  mime: 'audio/3gpp',                       label: "3GP"},
      {ext: "aif",  mime: 'audio/aiff',                       label: "AIFF"},
      {ext: "aiff", mime: 'audio/aiff',                       label: "AIFF"}
    ];
    const AUDIO_IMPORT_RE = /\.(mp3|m4a|aac|mp4|ogg|oga|opus|wav|wave|flac|webm|mpga|mpeg|3gp|aif|aiff|caf)$/i;

    function audioFmtOf(src) {
      const ext = String(src || "").split("?")[0].split("#")[0].split(".").pop().toLowerCase();
      return AUDIO_FORMATS.find(f => f.ext === ext) || null;
    }
    function audioCanPlay(src) {
      const f = audioFmtOf(src);
      if (!f) return true;                 /* 认不出的扩展名交给浏览器试，别提前拦 */
      try {
        const el = AUDIO.el || document.createElement("audio");
        const r = el.canPlayType(f.mime);
        return r !== "";                  /* "probably" / "maybe" 都算能试 */
      } catch (e) {return true;}
    }
    function audioPickSrc(e, from) {
      const srcs = (e && e.srcs && e.srcs.length) ? e.srcs : (e && e.src ? [e.src] : []);
      if (!srcs.length) return "";
      for (let i = (from || 0); i < srcs.length; i++) if (audioCanPlay(srcs[i])) return srcs[i];
      return srcs[0];
    }
    function audioFormatReport() {
      const out = [];
      ["mp3", "m4a", "ogg", "opus", "wav", "flac", "webm"].forEach(ext => {
        const f = AUDIO_FORMATS.find(x => x.ext === ext);
        if (!f) return;
        let ok = false;
        try {ok = (AUDIO.el || document.createElement("audio")).canPlayType(f.mime) !== "";} catch (e) {}
        out.push((ok ? "✅ " : "❌ ") + f.label);
      });
      return out.join("　");
    }

    /* ------------------------------------------------------------------
     * Web Audio（只给内置备用用）
     * ------------------------------------------------------------------ */
    function audioEnsureCtx() {
      if (AUDIO.ctx) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {if (typeof toast === "function") toast("这个浏览器放不了内置曲，可以导入本地音频。"); return false;}
      try {
        AUDIO.ctx = new AC();
        AUDIO.master = AUDIO.ctx.createGain(); AUDIO.master.gain.value = AUDIO.volume * .5;
        AUDIO.delay = AUDIO.ctx.createDelay(1.0); AUDIO.delay.delayTime.value = .28;
        const fb = AUDIO.ctx.createGain(); fb.gain.value = .22;
        AUDIO.master.connect(AUDIO.ctx.destination);
        AUDIO.delay.connect(fb); fb.connect(AUDIO.delay); AUDIO.delay.connect(AUDIO.master);
        return true;
      } catch (e) {return false;}
    }
    function midiHz(n) {return 440 * Math.pow(2, (n - 69) / 12);}
    function audioNote(n, wave, gain, echo, dur) {
      if (!AUDIO.ctx || n === 0) return;
      const t = AUDIO.ctx.currentTime, osc = AUDIO.ctx.createOscillator(), g = AUDIO.ctx.createGain();
      osc.type = wave; osc.frequency.value = midiHz(n);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .035);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      osc.connect(g); g.connect(AUDIO.master);
      if (echo > 0 && AUDIO.delay) {const e = AUDIO.ctx.createGain(); e.gain.value = echo; g.connect(e); e.connect(AUDIO.delay);}
      osc.start(t); osc.stop(t + dur + .05);
      const sub = AUDIO.ctx.createOscillator(), sg = AUDIO.ctx.createGain();
      sub.type = "sine"; sub.frequency.value = midiHz(n - 12);
      sg.gain.setValueAtTime(0, t); sg.gain.linearRampToValueAtTime(gain * .32, t + .06);
      sg.gain.exponentialRampToValueAtTime(.0001, t + dur * 1.3);
      sub.connect(sg); sg.connect(AUDIO.master); sub.start(t); sub.stop(t + dur * 1.3 + .05);
    }

    function audioStopTimers() {
      if (AUDIO.timer) {clearInterval(AUDIO.timer); AUDIO.timer = null;}
      if (AUDIO.master) AUDIO.master.gain.value = 0;
    }

    /* ------------------------------------------------------------------
     * 播放核心
     * ------------------------------------------------------------------ */
    function audioPause() {
      AUDIO.playing = false;
      audioStopTimers();
      if (AUDIO.el) {try {AUDIO.el.pause();} catch (e) {}}
      audioSave();
      if (typeof audioPanelRefresh === "function") audioPanelRefresh();
    }

    function audioPlayEntry(id) {
      const e = audioEntry(id);
      if (!e) {if (typeof toast === "function") toast("这首不在曲库里了，重新选一首吧。"); return;}
      audioStopTimers();
      if (AUDIO.el) {try {AUDIO.el.pause();} catch (e) {}}
      AUDIO.curId = id;
      const qi = AUDIO.queue.indexOf(id); if (qi >= 0) AUDIO.idx = qi;

      if (e.kind === "builtin") {
        if (!audioEnsureCtx()) return;
        if (AUDIO.ctx.state === "suspended") {try {AUDIO.ctx.resume();} catch (x) {}}
        AUDIO.master.gain.value = AUDIO.volume * .5;
        AUDIO.builtinStep = 0;
        const t = e.raw, beat = 60 / t.bpm;
        const tick = () => {
          if (!AUDIO.playing || AUDIO.curId !== id) return;
          const n = t.notes[AUDIO.builtinStep % t.notes.length];
          audioNote(n, t.wave, t.gain, t.echo, beat * 1.7);
          if (t.pad && AUDIO.builtinStep % 4 === 0) audioNote(48 + (AUDIO.builtinStep % 8 ? 5 : 0), "sine", t.gain * .4, 0, beat * 3.4);
          AUDIO.builtinStep++;
          /* 内置曲是无限短循环，走两轮就当「一首放完」，交给歌单切下一首 */
          if (AUDIO.builtinStep >= t.notes.length * 2) audioNext(true);
        };
        AUDIO.playing = true; tick();
        AUDIO.timer = setInterval(tick, beat * 1000);
      } else {
        if (!AUDIO.el) {
          AUDIO.el = new Audio();
          AUDIO.el.preload = "metadata";
          AUDIO.el.addEventListener("timeupdate", audioOnTime);
          AUDIO.el.addEventListener("loadedmetadata", audioOnTime);
          AUDIO.el.addEventListener("ended", () => {if (AUDIO.playing) audioNext(true);});
          AUDIO.el.addEventListener("error", () => {
            const cur = audioEntry(AUDIO.curId);
            const srcs = (cur && cur.srcs && cur.srcs.length) ? cur.srcs : (cur && cur.src ? [cur.src] : []);
            /* 主源放不了 → 自动试下一个回退源（m4a 不行就换 mp3） */
            if (srcs.length > 1 && AUDIO.srcTry < srcs.length - 1) {
              AUDIO.srcTry++;
              const next = srcs[AUDIO.srcTry];
              AUDIO.el.src = next; AUDIO.el.load();
              AUDIO.el.play().catch(() => {});
              if (typeof toast === "function") toast("这个格式放不了，正在试备用格式…");
              return;
            }
            if (typeof toast === "function") toast("《" + (cur ? cur.n : "这首") +
              "》放不了：确认 assets/music/ 里有文件，或换 MP3 / OGG 格式。");
          });
        }
        AUDIO.srcTry = 0;
        AUDIO.el.src = audioPickSrc(e, 0);
        AUDIO.el.loop = (AUDIO.order === "one");
        AUDIO.el.volume = AUDIO.volume;
        const pr = AUDIO.el.play();
        if (pr && pr.catch) pr.catch(() => {
          if (typeof toast === "function") toast("点一下「▶ 播放」再试，或检查音频文件是否放对了目录。");
        });
        AUDIO.playing = true;
      }
      audioSave();
      if (typeof audioPanelRefresh === "function") audioPanelRefresh();
    }

    function audioNext(natural) {
      const q = AUDIO.queue;
      if (!q.length) {audioPause(); return;}
      if (AUDIO.order === "one" && AUDIO.curId) {audioPlayEntry(AUDIO.curId); return;}
      if (AUDIO.order === "random" && q.length > 1) {
        let k = AUDIO.idx;
        while (k === AUDIO.idx) k = Math.floor(Math.random() * q.length);
        AUDIO.idx = k;
      } else {
        AUDIO.idx = (AUDIO.idx + 1) % q.length;
      }
      audioPlayEntry(q[AUDIO.idx]);
    }
    function audioPrev() {
      const q = AUDIO.queue; if (!q.length) return;
      AUDIO.idx = (AUDIO.idx - 1 + q.length) % q.length;
      audioPlayEntry(q[AUDIO.idx]);
    }

    function audioToggle() {
      if (AUDIO.playing) {audioPause(); return;}
      if (!AUDIO.queue.length) {
        if (typeof toast === "function") toast("歌单还是空的：去曲库点「+」，或导入一首本地音乐。");
        return;
      }
      const id = AUDIO.curId && audioEntry(AUDIO.curId) ? AUDIO.curId : AUDIO.queue[Math.min(AUDIO.idx, AUDIO.queue.length - 1)];
      audioPlayEntry(id);
    }

    function audioSetVolume(v) {
      AUDIO.volume = Math.max(0, Math.min(1, Number(v) || 0));
      if (AUDIO.master && AUDIO.playing) AUDIO.master.gain.value = AUDIO.volume * .5;
      if (AUDIO.el) AUDIO.el.volume = AUDIO.volume;
      audioSave();
      const el = document.getElementById("audioVolVal");
      if (el) el.textContent = Math.round(AUDIO.volume * 100) + "%";
    }

    function audioSetOrder(k) {
      AUDIO.order = (["loop", "one", "random"].indexOf(k) >= 0) ? k : "loop";
      if (AUDIO.el) AUDIO.el.loop = (AUDIO.order === "one");
      audioSave();
      if (typeof audioPanelRefresh === "function") audioPanelRefresh();
    }

    /* ------------------------------------------------------------------
     * 进度条 · v1.6.0 重做
     * ------------------------------------------------------------------
     * 旧版两个毛病（维护者反馈「鬼畜抽搐 / 跳不到实际位置」）：
     *   1. 拖动时靠 document.activeElement 判断要不要回写滑块值。
     *      鼠标 / 触屏拖动时 activeElement 常常根本不是那个 input，
     *      timeupdate 每 ~250ms 就把 value 抢回旧位置 → 抽搐。
     *   2. 每个 oninput 都立刻改 currentTime，一拖就是十几次 seek，
     *      浏览器反复解码跳转，timeupdate 带着滞后值回来，又抢滑块。
     *   3. 没有「松手」事件，切歌 / 换循环时 audioPanelRefresh() 整体
     *      重建 innerHTML，正在拖的滑块被换掉。
     *   4. 内置备用曲没有真实时间轴，拖了只改乐句步数，看起来像没跳。
     *
     * 现在：**拖的时候只预览，不碰音频；松手才真正 seek 一次。**
     *   pointerdown → seeking=true → timeupdate 一律不碰滑块
     *   input       → 只改「预览时间」文字
     *   change / pointerup / blur → seeking=false → 真跳一次 → 刷新
     * 内置曲的进度条直接禁用并写明「实时循环」，不再给假的拖动。
     * ------------------------------------------------------------------ */
    function audioFmt(s) {
      if (!isFinite(s) || s < 0) s = 0;
      const m = Math.floor(s / 60), x = Math.floor(s % 60);
      return m + ":" + (x < 10 ? "0" : "") + x;
    }
    function audioSeekPct(v) {return Math.max(0, Math.min(1000, Number(v) || 0));}

    /* timeupdate / loadedmetadata：只改文字与 disabled，不重建面板 */
    function audioOnTime() {
      const seek = document.getElementById("audioSeek");
      if (!seek || !AUDIO.el) return;
      const e = audioEntry(AUDIO.curId);
      const isBuiltin = !!(e && e.kind === "builtin");
      const d = AUDIO.el.duration, c = AUDIO.el.currentTime;
      const b = document.getElementById("audioDur");
      if (b) b.textContent = isBuiltin ? "实时循环" : (isFinite(d) && d > 0 ? audioFmt(d) : "--:--");
      if (isBuiltin) {seek.disabled = true; return;}
      const ready = isFinite(d) && d > 0;
      seek.disabled = !ready;              /* metadata 没好之前不许拖 */
      if (AUDIO.seeking) return;            /* ★ 拖动中一律不碰滑块 */
      if (!ready) return;
      seek.value = String(Math.round(c / d * 1000));
      seek.classList.remove("dragging");
      const a = document.getElementById("audioCur");
      if (a) a.textContent = audioFmt(c);
    }

    /* 按下：进入拖动态 */
    function audioSeekStart() {
      if (!audioEntry(AUDIO.curId)) return;
      AUDIO.seeking = true;
      const seek = document.getElementById("audioSeek");
      if (seek) seek.classList.add("dragging");
    }
    /* 拖动中：只预览时间，不改 currentTime —— 不抽搐的关键 */
    function audioSeekPreview(v) {
      const pct = audioSeekPct(v);
      AUDIO.seekPct = pct;
      const d = AUDIO.el && isFinite(AUDIO.el.duration) ? AUDIO.el.duration : 0;
      const a = document.getElementById("audioCur");
      if (a && d > 0) a.textContent = audioFmt(pct / 1000 * d);
    }
    /* 松手 / 键盘结束：真正跳一次。
     * pointerup 与 change 会先后各来一次，用「同值 + 80ms 内」合并，
     * 不去拦连续两次不同位置的跳转。 */
    function audioSeekEnd(v) {
      const pct = audioSeekPct(v), now = Date.now();
      if (!AUDIO.seeking && AUDIO.seekEndAt && now - AUDIO.seekEndAt < 80 && AUDIO.seekEndVal === pct) return;
      AUDIO.seeking = false;
      AUDIO.seekEndAt = now; AUDIO.seekEndVal = pct;
      audioSeekTo(pct);
      if (typeof audioPanelRefresh === "function") audioPanelRefresh();
    }
    /* 真正的 seek（保留同名入口，供程序调用 / 兼容） */
    function audioSeekTo(v) {
      const pct = audioSeekPct(v);
      AUDIO.seekPct = pct;
      const e = audioEntry(AUDIO.curId);
      if (e && e.kind === "builtin") {    /* 内置曲按乐句定位 */
        const t = e.raw;
        AUDIO.builtinStep = Math.floor(pct / 1000 * t.notes.length * 2);
        return true;
      }
      if (!AUDIO.el || !isFinite(AUDIO.el.duration) || AUDIO.el.duration <= 0) return false;
      const target = pct / 1000 * AUDIO.el.duration;
      try {AUDIO.el.currentTime = target;} catch (err) {return false;}
      const a = document.getElementById("audioCur");
      if (a) a.textContent = audioFmt(AUDIO.el.currentTime);
      return true;
    }

    /* ------------------------------------------------------------------
     * 歌单编辑：加入 / 移除 / 上下移 / 拖拽
     * ------------------------------------------------------------------ */
    function audioQueueAdd(id) {
      if (!audioEntry(id)) return;
      AUDIO.queue.push(id); audioSave();
      if (typeof audioPanelRefresh === "function") audioPanelRefresh();
    }
    function audioQueueAddAll() {
      audioLibEntries().concat(audioBuiltinEntries()).forEach(x => {
        if (AUDIO.queue.indexOf(x.id) < 0) AUDIO.queue.push(x.id);
      });
      audioSave();
      if (typeof audioPanelRefresh === "function") audioPanelRefresh();
    }
    function audioQueueClear() {
      AUDIO.queue = []; AUDIO.idx = 0; AUDIO.curId = "";
      audioPause();
    }
    function audioQueueRemove(i) {
      if (i < 0 || i >= AUDIO.queue.length) return;
      const wasCur = AUDIO.queue[i] === AUDIO.curId;
      AUDIO.queue.splice(i, 1);
      if (AUDIO.idx >= AUDIO.queue.length) AUDIO.idx = Math.max(0, AUDIO.queue.length - 1);
      if (wasCur) {AUDIO.curId = ""; audioPause();}
      else {audioSave(); if (typeof audioPanelRefresh === "function") audioPanelRefresh();}
    }
    function audioQueueMove(i, d) {
      const j = i + d;
      if (i < 0 || j < 0 || i >= AUDIO.queue.length || j >= AUDIO.queue.length) return;
      const t = AUDIO.queue[i]; AUDIO.queue[i] = AUDIO.queue[j]; AUDIO.queue[j] = t;
      if (AUDIO.curId === t) AUDIO.idx = j;
      audioSave();
      if (typeof audioPanelRefresh === "function") audioPanelRefresh();
    }
    function audioDragStart(ev, i) {
      AUDIO.dragFrom = i;
      try {ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", String(i));} catch (e) {}
    }
    function audioDragOver(ev) {try {ev.preventDefault(); ev.dataTransfer.dropEffect = "move";} catch (e) {}}
    function audioDrop(ev, i) {
      try {ev.preventDefault();} catch (e) {}
      const from = AUDIO.dragFrom;
      AUDIO.dragFrom = -1;
      if (typeof from !== "number" || from < 0 || from === i || from >= AUDIO.queue.length) return;
      const id = AUDIO.queue.splice(from, 1)[0];
      AUDIO.queue.splice(i, 0, id);
      AUDIO.idx = AUDIO.queue.indexOf(AUDIO.curId); if (AUDIO.idx < 0) AUDIO.idx = 0;
      audioSave();
      if (typeof audioPanelRefresh === "function") audioPanelRefresh();
    }

    function audioImportFiles(files) {
      if (!files || !files.length) return;
      let added = 0, rejected = [];
      Array.prototype.forEach.call(files, f => {
        if (!f) return;
        /* 双判断：有些系统给的 f.type 是空的，只认扩展名；
         * 反过来有些浏览器给 application/octet-stream，也别误杀。 */
        const byName = AUDIO_IMPORT_RE.test(f.name || "");
        const byMime = /^audio\//i.test(f.type || "") || /octet-stream/i.test(f.type || "");
        if (!byName && !byMime) {rejected.push(f.name); return;}
        const id = "file:" + Date.now() + ":" + AUDIO.imported.length + ":" + Math.random().toString(36).slice(2, 6);
        const url = URL.createObjectURL(f);
        AUDIO.imported.push({id: id, n: f.name, url: url, fileName: f.name});
        AUDIO.queue.push(id); added++;
      });
      audioSave();
      if (rejected.length && typeof toast === "function")
        toast("跳过了 " + rejected.length + " 个不是音频的文件：" + rejected.slice(0, 2).join("、"));
      if (!added && !rejected.length && typeof toast === "function")
        toast("没读到文件，换 mp3 / ogg / wav / m4a 试试。");
      if (typeof audioPanelRefresh === "function") audioPanelRefresh();
    }

    /* ------------------------------------------------------------------
     * 兼容旧入口（index.html 与其它模块可能还在调这些名字）
     * ------------------------------------------------------------------ */
    function audioPlay(trackId) {
      const id = trackId ? "built:" + trackId : "";
      if (id && audioEntry(id)) {
        if (AUDIO.queue.indexOf(id) < 0) AUDIO.queue.push(id);
        audioPlayEntry(id);
      } else audioToggle();
    }
    function audioPlayFile(file) {audioImportFiles([file]);}
    function audioPlayFileAgain() {if (AUDIO.curId) audioPlayEntry(AUDIO.curId); else audioToggle();}

    /* ------------------------------------------------------------------
     * 界面
     * ------------------------------------------------------------------ */
    function audioPanelHtml() {
      const cur = audioEntry(AUDIO.curId);
      const state = AUDIO.playing
        ? `<span style="color:var(--green)">♪ 正在播放 · ${TZ(cur ? cur.n : "")}</span>`
        : `<span style="color:var(--dim)">已暂停${AUDIO.queue.length ? " · 点播放继续" : " · 歌单还是空的"}</span>`;
      const isBuiltin = cur && cur.kind === "builtin";
      /* 内置曲没有时间轴：别拿上一次真实曲的 duration 画一条假进度 */
      const d = (!isBuiltin && AUDIO.el && isFinite(AUDIO.el.duration)) ? AUDIO.el.duration : 0;
      const c = AUDIO.el ? AUDIO.el.currentTime : 0;
      const canSeek = !isBuiltin && d > 0;
      const seekVal = AUDIO.seeking ? AUDIO.seekPct : (d > 0 ? Math.round(c / d * 1000) : 0);

      let h = `<div class="audio-panel"><div class="audio-state">${state}</div>`;

      /* 播放控制 + 可拖进度条 */
      h += `<div class="audio-controls">
        <button class="btn" onclick="audioPrev()">⏮ 上一首</button>
        <button class="btn" onclick="audioToggle()">${AUDIO.playing ? "⏸ 暂停" : "▶ 播放"}</button>
        <button class="btn" onclick="audioNext(false)">⏭ 下一首</button>
        <span class="audio-vol">音量 <input type="range" id="audioVol" min="0" max="100" value="${Math.round(AUDIO.volume * 100)}" oninput="audioSetVolume(this.value/100)"><b id="audioVolVal">${Math.round(AUDIO.volume * 100)}%</b></span>
      </div>`;
      h += `<div class="audio-seek"><span id="audioCur">${canSeek ? (AUDIO.seeking ? audioFmt(AUDIO.seekPct / 1000 * d) : audioFmt(c)) : "0:00"}</span>
        <input type="range" id="audioSeek" min="0" max="1000" value="${seekVal}" ${canSeek ? "" : "disabled"}
               onpointerdown="audioSeekStart()" oninput="audioSeekPreview(this.value)"
               onchange="audioSeekEnd(this.value)" onpointerup="audioSeekEnd(this.value)"
               onblur="audioSeekEnd(this.value)" aria-label="听歌进度">
        <span id="audioDur">${canSeek ? audioFmt(d) : (isBuiltin ? "实时循环" : "--:--")}</span></div>`;
      h += `<div class="audio-note">${isBuiltin
        ? "内置备用是浏览器实时合成的短循环，没有时间轴，进度条用不了。想拖进度请选曲库或导入的音乐。"
        : "按住拖到想听的地方，松手才跳过去；拖动时不会反复卡一下。"}</div>`;

      /* 循环模式 */
      h += `<div class="audio-orders"><span class="audio-h">循环</span>
        <button class="btn mini${AUDIO.order === "loop" ? " on" : ""}" onclick="audioSetOrder('loop')">🔁 顺序循环</button>
        <button class="btn mini${AUDIO.order === "one" ? " on" : ""}" onclick="audioSetOrder('one')">🔂 单曲</button>
        <button class="btn mini${AUDIO.order === "random" ? " on" : ""}" onclick="audioSetOrder('random')">🔀 随机</button></div>`;

      /* 歌单 */
      h += `<div class="audio-h">🎶 我的歌单（${AUDIO.queue.length} 首）
        <button class="btn mini" onclick="audioQueueAddAll()">全部加入</button>
        <button class="btn mini" onclick="audioQueueClear()">清空</button></div>`;
      if (!AUDIO.queue.length) {
        h += `<div class="audio-empty">歌单空着。去下面「曲库」点 +，或者导入本地音乐。</div>`;
      } else {
        h += `<div class="audio-queue">`;
        AUDIO.queue.forEach((id, i) => {
          const e = audioEntry(id); if (!e) return;
          const on = id === AUDIO.curId ? " on" : "";
          h += `<div class="audio-qrow${on}" draggable="true"
              ondragstart="audioDragStart(event,${i})" ondragover="audioDragOver(event)" ondrop="audioDrop(event,${i})">
            <span class="audio-qnum">${i + 1}</span>
            <span class="audio-qname" onclick="audioPlayEntry('${id}')">${on ? "♪ " : ""}${TZ(e.n)}<small>${TZ(e.by)}</small></span>
            <button class="mini-btn" title="上移" onclick="audioQueueMove(${i},-1)">↑</button>
            <button class="mini-btn" title="下移" onclick="audioQueueMove(${i},1)">↓</button>
            <button class="mini-btn" title="移出歌单" onclick="audioQueueRemove(${i})">×</button></div>`;
        });
        h += `</div><div class="audio-note">可以直接拖动某一行调整顺序；点名字立刻播放。</div>`;
      }

      /* 曲库三组 */
      const groups = [
        ["📀 曲库（仓库里的音乐）", audioLibEntries()],
        ["📂 我导入的（本次会话有效）", audioFileEntries()],
        ["🎛 内置备用（浏览器实时合成）", audioBuiltinEntries()]
      ];
      groups.forEach(([title, list]) => {
        h += `<div class="audio-h">${title}（${list.length}）</div>`;
        if (!list.length) {
          h += `<div class="audio-empty">${title.indexOf("曲库") >= 0
            ? "曲库还是空的：把音频放到 <code>assets/music/</code>，在 <code>js/21b-audio-tracks.js</code> 里加一行，刷新就有。"
            : "还没有。"}</div>`;
        } else {
          h += `<div class="audio-tracks">`;
          list.forEach(e => {
            const inQ = AUDIO.queue.indexOf(e.id) >= 0;
            h += `<div class="audio-track${e.id === AUDIO.curId ? " on" : ""}">
              <b onclick="audioPlayEntry('${e.id}')">${TZ(e.n)}</b><small>${TZ(e.by)}</small>
              <div class="audio-track-btns"><button class="mini-btn" onclick="audioPlayEntry('${e.id}')">▶ 播放</button>
              <button class="mini-btn" onclick="audioQueueAdd('${e.id}')">${inQ ? "+ 再加一首" : "+ 加入歌单"}</button></div></div>`;
          });
          h += `</div>`;
        }
      });

      h += `<div class="audio-import"><label class="btn" style="cursor:pointer">📂 导入本地音乐<input type="file" id="audioFile" accept="audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac,.webm,.mp4" multiple style="display:none"></label>
        <span class="audio-note">支持 MP3 / M4A / AAC / OGG / Opus / WAV / FLAC / WebM 等；可以一次选多首，自动排进歌单。文件不会上传，只在本次会话内播放。</span></div>`;
      h += `<div class="audio-fmt">🔎 当前浏览器格式自检：${audioFormatReport()}</div>`;
      h += `<div class="create-note">曲库曲目是仓库里的文件（当前 21 首 M4A / AAC），双击打开也能播；
        主格式放不了会自动试 <code>alt</code> 备用源。改 <code>js/21b-audio-tracks.js</code> 刷新即生效。
        浏览器要求先点一下才允许出声，所以每次打开页面默认暂停。</div></div>`;
      return h;
    }

    /* 只替换正文、不重开弹窗 */
    function audioPanelRefresh() {
      if (AUDIO.seeking) return;           /* ★ 正在拖进度条时不许整体重建 DOM */
      const body = document.getElementById("modalBody");
      if (!body) return;
      body.innerHTML = audioPanelHtml();
      const f = document.getElementById("audioFile");
      if (f) f.onchange = e => {if (e.target.files && e.target.files.length) audioImportFiles(e.target.files);};
    }

    function openAudioPanel() {
      audioLoad();
      /* feedback:false —— 面板里每个按钮都是纯操作，不该再弹「这一下的结果」 */
      if (typeof showModal === "function") {
        showModal("🎵 背景音乐", audioPanelHtml(), [{t: "关闭", fn: () => {}}],
          null, false, false, {kind: "free", badge: "🎵 背景音乐", feedback: false});
        const f = document.getElementById("audioFile");
        if (f) f.onchange = e => {if (e.target.files && e.target.files.length) audioImportFiles(e.target.files);};
      }
    }

    /* 启动时不自动播放（浏览器策略），只读回歌单与音量 */
    audioLoad();
