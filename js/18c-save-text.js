/* ==================================================================
 * 引擎层 · 文字版存档导入导出 + 微信环境提示（v1.5.7）
 * ------------------------------------------------------------------
 * 背景：有玩家反馈存档会消失。微信内置浏览器会在清理缓存 / 换设备 /
 *       长时间不打开时把 localStorage 一起清掉，而且用户往往没意识到
 *       自己是在微信里打开的网页。
 *
 * 这一层做三件事：
 *   1. 认出微信，主菜单常驻一条提示；每个新存档开局再提醒一次
 *   2. 检测「上次明明有档、这次全没了」→ 提示去导入
 *   3. 文字版存档：可以复制成一段文字，也可以存成 .txt 放本地
 *
 * 【容错设计：坏了一部分也照样能导】
 *   · 每个存档槽、槽里的每个字段，各自独立成一行
 *   · 每行自带 CRC，改了 / 截断了只丢那一行，别的不受影响
 *   · 关键字段（姓名 / 周数 / 学期 / 版本）另写一行冗余，
 *     主行坏了也能靠它把槽救回来
 *   · 缺的字段交给 loadSaves() 的迁移表与 sanitizeState() 补默认值
 *   · 口令不对时自动再试默认口令，不会整段作废
 *
 * 【加密口径（如实说明）】
 *   UTF-8 → 流异或混淆 → URL-safe Base64。目的是不让存档变成随手可改的
 *   明文、复制时不被聊天软件截断，**不是密码学强加密**，别拿来存敏感信息。
 *   不引任何外部库，file:// 双击也能用。
 *
 * 维护等级：引擎层（一般不动）
 * ================================================================== */

    const ST_MAGIC = "HTZX-SAVE-1";        /* 整份（三槽一起） */
    const ST_MAGIC_ONE = "HTZX-SAVE-1S";   /* 单槽：v1.6.2 起槽位卡片上的导出 */
    const ST_HAD_KEY = "htzx_had_save_v1";

    function isWechat() {
      try {return /MicroMessenger/i.test(navigator.userAgent || "");} catch (e) {return false;}
    }

    /* ------------------------------------------------------------------
     * 编码：FNV-1a 校验 + xorshift 流异或 + URL-safe base64
     * ------------------------------------------------------------------ */
    function stHash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) {h ^= str.charCodeAt(i); h = Math.imul(h, 16777619);}
      return h >>> 0;
    }
    function stKey(pass) {return stHash("htzx::" + String(pass || "") + "::2026") || 1;}
    function stCrypt(bytes, key) {
      let s = key >>> 0 || 1;
      const out = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) {
        s ^= s << 13; s >>>= 0;
        s ^= s >>> 17;
        s ^= s << 5;  s >>>= 0;
        out[i] = bytes[i] ^ (s & 0xff);
      }
      return out;
    }
    function stB64(bytes) {
      let s = "";
      for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
      return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    function stUnb64(str) {
      str = String(str).replace(/-/g, "+").replace(/_/g, "/");
      while (str.length % 4) str += "=";
      const s = atob(str), out = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
      return out;
    }
    function stEnc(value, key) {
      const s = JSON.stringify(value);
      const bytes = new TextEncoder().encode(s);
      const b = stB64(stCrypt(bytes, key));
      return stHash(b).toString(16).padStart(8, "0") + "|" + b;
    }
    function stDec(crc, b64, key) {
      if (stHash(b64).toString(16).padStart(8, "0") !== crc) return {ok: false};
      try {
        const bytes = stCrypt(stUnb64(b64), key);
        return {ok: true, value: JSON.parse(new TextDecoder().decode(bytes))};
      } catch (e) {return {ok: false};}
    }

    /* ------------------------------------------------------------------
     * 导出：一行一个字段，关键字段另写一份冗余
     * ------------------------------------------------------------------ */
    function stBuildText(pass) {
      const key = stKey(pass);
      const saves = (typeof loadSaves === "function") ? loadSaves() : [];
      const lines = [ST_MAGIC,
        "# 红塔中学 · 文字版存档（复制全部文字即可备份）",
        "# 导出时间：" + new Date().toLocaleString(),
        "# 换设备 / 清了缓存后：把整段文字粘回任意一个「📥 导入」，点一次就行",
        "# 每行互相独立，少了或改坏几行不影响别的行；换行被聊天软件吃掉、开头那行丢了，整段粘回来照样能读"];
      let n = 0;
      saves.forEach((d, i) => {
        if (!d || typeof d !== "object") return;
        /* 冗余行：姓名 / 周数 / 学期 / 版本，主行坏了也能救回整槽 */
        lines.push("M|" + i + "|" + stEnc([d.name, d.week, d.term, d.v], key));
        Object.keys(d).forEach(k => {
          if (k === "__sum" || k === "__future" || k === "__suspect") return;
          if (k.indexOf("|") >= 0) return;
          let v; try {v = JSON.stringify(d[k]);} catch (e) {return;}
          if (v === undefined) return;
          lines.push("F|" + i + "|" + k + "|" + stEnc(d[k], key));
          n++;
        });
      });
      return {text: lines.join("\n"), slots: saves.filter(Boolean).length, fields: n};
    }

    /* ==================================================================
     * v1.6.3 · 切行层：完全不依赖换行
     * ------------------------------------------------------------------
     * 真实事故：玩家把导出的文字复制到备忘录 / 微信 / 聊天框，再复制回来时
     * **所有换行被压成空格**，整段变成一行。旧版要求「第一行严格等于 magic」，
     * 于是直接判「开头不是 HTZX-SAVE-1S」，一段好好的存档导不回来。
     *
     * 现在按「数据行自身的标记」切，而不是按 \n 切：
     *   · 每行都是 M|槽号|crc|b64 或 F|槽号|key|crc|b64
     *   · crc 固定 8 位 hex，b64 只含 A-Za-z0-9-_，不含 | 和空白
     *   · 注释行（# 开头）、空行、BOM、多余空白、
 全部自动忽略
     * 所以换行在 / 不在 / 混着、magic 前后多几个字，都能读。
     *
     * magic 只用来分辨「单槽版」和「三槽整份版」，不是导入的硬门槛 ——
     * 但仍要求它出现在开头一段里，避免把别的文字误当存档。
     * ================================================================== */
    function stRows(text) {
      const raw = String(text || "").replace(/^\uFEFF/, "");
      /* magic 只要求出现在「第一行数据之前」：转发时前面被加了时间戳 /
       * 引用符 / 一大段闲话也能认，不会因为是第 N 行就判失败。 */
      const firstData = raw.search(/[MF]\|\d+\|/);
      const head = firstData >= 0 ? raw.slice(0, firstData) : raw;
      /* 注意 1S 要先判：'HTZX-SAVE-1S' 里也含 'HTZX-SAVE-1' */
      const magic = /HTZX-SAVE-1S/.test(head) ? "one"
                  : /HTZX-SAVE-1(?!S)/.test(head) ? "all" : "";
      /* M: 4 段；F: 5 段。可选组吃掉 F 的 key；M 行会自然回溯到不吃。
       * crc 段故意不卡死「8 位 hex」：被改坏的行也要收进 rows 走一遍 CRC，
       * 才能如实计进 bad（跳过几行），而不是悄悄消失。 */
      const re = /[MF]\|\d+\|(?:[^|\s]+\|)?[^|\s]+\|[A-Za-z0-9_-]+/gi;
      const rows = []; let m;
      while ((m = re.exec(raw)) !== null) {
        const p = m[0].split("|");
        rows.push({kind: p[0], slot: +p[1], rest: p.slice(2).join("|")});
      }
      return {magic, rows, len: raw.length};
    }

    /* ------------------------------------------------------------------
     * 严格解析（备用）：按 magic 分单槽 / 整份，逐行校验、坏行跳过、
     * 口令自动回退。v1.6.4 起玩家入口统一走 stSmartImport()（不强制
     * magic、自动认格式）；这两个留给回归脚本和「必须严格分格式」的场合。
     * ------------------------------------------------------------------ */
    function stParseText(text, pass) {
      const g = stRows(text);
      if (g.magic === "one")
        return {ok: false, msg: "这是「单槽版」存档（开头 HTZX-SAVE-1S）。请点下面的「放进槽位 1 / 2 / 3」，或回主菜单用槽位卡片上的「📥 导入」。"};
      if (g.magic !== "all")
        return {ok: false, msg: "没找到 HTZX-SAVE-1 开头那行。把导出的整段文字重新复制一遍（第一行也要带上），或直接选 .txt 文件。"};
      const rows = g.rows;
      if (!rows.length) return {ok: false, msg: "读到了开头，但没找到任何存档数据行 —— 文字可能被截断了。"};

      /* 先试玩家填的口令，再试默认口令，取通过行数多的那一组 */
      const tries = [stKey(pass), stKey("")];
      let best = null;
      tries.forEach(key => {
        const out = [{}, {}, {}], meta = [null, null, null];
        let good = 0, bad = 0;
        rows.forEach(r => {
          if (r.slot < 0 || r.slot > 2) {bad++; return;}
          let crc, b64, k = null;
          if (r.kind === "M") {const p = r.rest.split("|"); crc = p[0]; b64 = p[1];}
          else {const p = r.rest.split("|"); if (p.length < 3) {bad++; return;} k = p[0]; crc = p[1]; b64 = p.slice(2).join("|");}
          const dec = stDec(crc, b64, key);
          if (!dec.ok) {bad++; return;}
          good++;
          if (r.kind === "M") meta[r.slot] = dec.value;
          else out[r.slot][k] = dec.value;
        });
        if (!best || good > best.good) best = {out, meta, good, bad};
      });

      const saves = [null, null, null];
      let slots = 0;
      for (let i = 0; i < 3; i++) {
        const d = best.out[i], m = best.meta[i];
        if (!d || (!Object.keys(d).length && !m)) continue;
        /* 关键字段兜底：主行丢了就靠冗余行，实在没有给个能开局的最小值 */
        if (typeof d.name !== "string" && m) d.name = String(m[0] || "未命名");
        if (!isFinite(d.week) && m) d.week = Number(m[1]) || 0;
        if (!isFinite(d.term) && m) d.term = Number(m[2]) || 0;
        if (!isFinite(d.v) && m) d.v = Number(m[3]) || 10;
        if (typeof d.name !== "string") d.name = "未命名";
        if (!isFinite(d.week)) d.week = 0;
        if (!isFinite(d.term)) d.term = 0;
        if (!isFinite(d.v)) d.v = 10;
        d.week = Math.max(0, d.week); d.term = Math.max(0, d.term);
        delete d.__sum;          /* 让 loadSaves() 重算，不认旧校验 */
        saves[i] = d; slots++;
      }
      return {ok: slots > 0, slots, good: best.good, bad: best.bad, saves};
    }

    /* 整份面板入口：自动认单槽 / 整份两种文字，只写文字里真正有的槽，
     * 不把没出现在备份里的槽清成 null（旧版会，玩家后开的新档会被抹掉）。 */
    function stImportText(text, pass) {
      const r = stSmartImport(text, pass, null, {});
      if (!r.ok) return r;
      return Object.assign({}, r, {saves: (typeof loadSaves === "function") ? loadSaves() : null});
    }

    /* ==================================================================
     * v1.6.2 · 按槽位单独导入 / 导出
     * ------------------------------------------------------------------
     * 维护者口径：「每个存档槽位都可以单独导入，导入存档是在槽位里导入导出的」。
     * 所以入口从「主菜单一个整份面板」改成**每个槽位卡片上两个按钮**，
     * 导出的文字只包含那一个槽，导入也只写回那一个槽，别的槽纹丝不动。
     *
     * 整份版（ST_MAGIC）继续保留在「📤 整份备份」里，旧备份不会作废。
     *
     * 单槽文字里所有行统一写 slot=0，导入时整体重映射到目标槽 ——
     * 这样从 1 号槽导出的文字，粘到 3 号槽也能用，不挑编号。
     * 容错口径照旧：逐行 CRC + 关键字段冗余行 + 口令自动回退。
     * ================================================================== */
    function stEsc(x) {
      return String(x == null ? "" : x).replace(/&/g,"&amp;").replace(/</g,"&lt;")
        .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
    }

    function stBuildSlotText(slot, pass) {
      const key = stKey(pass);
      const saves = (typeof loadSaves === "function") ? loadSaves() : [];
      const d = saves[slot];
      if (!d || typeof d !== "object") return {ok: false, msg: "这个槽位还是空的，没有可导出的存档。"};
      const lines = [ST_MAGIC_ONE,
        "# 红塔中学 · 槽位 " + (slot + 1) + " 的存档（单槽版）",
        "# 姓名：" + String(d.name || "未命名") + " · 第 " + (isFinite(d.week) ? d.week : 0) + " 周",
        "# 导出时间：" + new Date().toLocaleString(),
        "# 粘回任意一个「📥 导入」，点一次就导入；每行独立，少几行或改坏几行也能导回能读出的部分",
        "# 复制时换行被吃掉、变成一整段，或开头那行丢了，整段粘回去照样能读"];
      let n = 0;
      lines.push("M|0|" + stEnc([d.name, d.week, d.term, d.v], key));
      Object.keys(d).forEach(k => {
        if (k === "__sum" || k === "__future" || k === "__suspect") return;
        if (k.indexOf("|") >= 0) return;
        let v; try {v = JSON.stringify(d[k]);} catch (e) {return;}
        if (v === undefined) return;
        lines.push("F|0|" + k + "|" + stEnc(d[k], key));
        n++;
      });
      return {ok: true, text: lines.join("\n"), fields: n,
        name: String(d.name || "未命名"), week: isFinite(d.week) ? d.week : 0};
    }

    /* 严格单槽解析（备用）：只认单槽版，整份给明确指引。
     * v1.6.3 起切行走 stRows()，换行丢了 / 注释混一起都照读。
     * 玩家入口已改走 stSmartImport()，见下方 v1.6.4 段。 */
    function stParseSlotText(text, pass) {
      const g = stRows(text);
      if (g.magic === "all")
        return {ok: false, msg: "这是一份「三槽整份备份」。请到主菜单「📤 整份备份」里导入；或在原来的槽位上重新点「📤 导出」拿单槽版。"};
      if (g.magic !== "one")
        return {ok: false, msg: "没找到 HTZX-SAVE-1S 开头那行。把导出的整段文字重新复制一遍（第一行也要带上），或直接选 .txt 文件。"};
      /* 忽略行里的槽号，统一重映射到目标槽 */
      const rows = g.rows;
      if (!rows.length) return {ok: false, msg: "读到了开头，但没找到任何存档数据行 —— 文字可能被截断了。"};

      const tries = [stKey(pass), stKey("")];
      let best = null;
      tries.forEach(key => {
        const out = {}; let meta = null, good = 0, bad = 0;
        rows.forEach(r => {
          let crc, b64, k = null;
          if (r.kind === "M") {const p = r.rest.split("|"); crc = p[0]; b64 = p[1];}
          else {const p = r.rest.split("|"); if (p.length < 3) {bad++; return;} k = p[0]; crc = p[1]; b64 = p.slice(2).join("|");}
          const dec = stDec(crc, b64, key);
          if (!dec.ok) {bad++; return;}
          good++;
          if (r.kind === "M") meta = dec.value; else out[k] = dec.value;
        });
        if (!best || good > best.good) best = {out, meta, good, bad};
      });
      const d = best.out, m = best.meta;
      if (!best.good) return {ok: false, msg: "一行都没读出来 —— 口令不对，或文字被改坏了。"};
      if (typeof d.name !== "string" && m) d.name = String(m[0] || "未命名");
      if (!isFinite(d.week) && m) d.week = Number(m[1]) || 0;
      if (!isFinite(d.term) && m) d.term = Number(m[2]) || 0;
      if (!isFinite(d.v) && m) d.v = Number(m[3]) || 10;
      if (typeof d.name !== "string") d.name = "未命名";
      if (!isFinite(d.week)) d.week = 0;
      if (!isFinite(d.term)) d.term = 0;
      if (!isFinite(d.v)) d.v = 10;
      d.week = Math.max(0, d.week); d.term = Math.max(0, d.term);
      delete d.__sum;                 /* 让 loadSaves() 重算校验和 */
      return {ok: true, save: d, good: best.good, bad: best.bad,
        name: d.name, week: d.week};
    }

    /* ==================================================================
     * v1.6.4 · 智能导入：一次点击，粘哪儿都能进
     * ------------------------------------------------------------------
     * 上一版的毛病（玩家原话「导入不了 HTZX-SAVE-1S」）：
     *   · 覆盖已有档要「同一个按钮点两次」，第一次只出一行红字，
     *     玩家以为没反应 / 坏了
     *   · 单槽文字粘进「整份备份」面板被「整份导入」直接拒绝，
     *     得自己去认下面三个小按钮
     *   · 整份导入会 writeSaves(三槽数组)，把备份里没有的槽清成 null
     *
     * 现在统一走 stSmartImport()：
     *   · 不强制 magic 那一行 —— 转发时把开头弄丢了，只要有数据行就读
     *   · 单槽 / 整份按「文字里实际有几个槽有数据」判断，不看按钮名
     *   · 只写涉及的槽，其余原样保留
     *   · 一次点击完成，成功弹一个看得见的结果窗
     *   · 未来版本只读档仍然拦住
     * ================================================================== */
    function stFixSlot(d, m) {
      if (typeof d.name !== "string" && m) d.name = String(m[0] || "未命名");
      if (!isFinite(d.week) && m) d.week = Number(m[1]) || 0;
      if (!isFinite(d.term) && m) d.term = Number(m[2]) || 0;
      if (!isFinite(d.v) && m) d.v = Number(m[3]) || 10;
      if (typeof d.name !== "string") d.name = "未命名";
      if (!isFinite(d.week)) d.week = 0;
      if (!isFinite(d.term)) d.term = 0;
      if (!isFinite(d.v)) d.v = 10;
      d.week = Math.max(0, d.week); d.term = Math.max(0, d.term);
      delete d.__sum;               /* 让 loadSaves() 重算校验和 */
      return d;
    }

    function stSmartImport(text, pass, preferSlot, opts) {
      opts = opts || {};
      if (typeof loadSaves !== "function" || typeof writeSaves !== "function")
        return {ok: false, msg: "存档模块没加载。"};
      const g = stRows(text);
      if (!g.rows.length)
        return {ok: false, msg: "没读到任何存档数据行。请把导出的整段文字重新复制一遍（换行丢了、开头那行丢了都没关系），或直接选 .txt 文件。"};

      /* 口令先试玩家填的，再试默认，取通过行数多的一组 */
      const tries = [stKey(pass), stKey("")];
      let best = null;
      tries.forEach(key => {
        const out = [{}, {}, {}], meta = [null, null, null];
        let good = 0, bad = 0;
        g.rows.forEach(r => {
          if (r.slot < 0 || r.slot > 2) {bad++; return;}
          let crc, b64, k = null;
          if (r.kind === "M") {const q = r.rest.split("|"); crc = q[0]; b64 = q[1];}
          else {const q = r.rest.split("|"); if (q.length < 3) {bad++; return;} k = q[0]; crc = q[1]; b64 = q.slice(2).join("|");}
          const dec = stDec(crc, b64, key);
          if (!dec.ok) {bad++; return;}
          good++;
          if (r.kind === "M") meta[r.slot] = dec.value;
          else out[r.slot][k] = dec.value;
        });
        if (!best || good > best.good) best = {out, meta, good, bad};
      });
      if (!best.good)
        return {ok: false, msg: "一行都没读出来 —— 口令不对，或文字被改坏了。把口令框留空再试一次。"};

      const parsed = [];
      for (let i = 0; i < 3; i++) {
        const d = best.out[i], m = best.meta[i];
        if (!Object.keys(d).length && !m) continue;
        parsed.push({slot: i, save: stFixSlot(d, m)});
      }
      if (!parsed.length)
        return {ok: false, msg: "读到了数据行，但拼不出完整存档。试试用 .txt 文件导入。"};

      const a = loadSaves();
      const common = {ok: true, good: best.good, bad: best.bad, magic: g.magic};

      /* —— 单槽：magic=one，或整份里其实只有 1 个槽有数据 —— */
      if (g.magic === "one" || parsed.length === 1) {
        let target;
        if (typeof preferSlot === "number" && preferSlot >= 0 && preferSlot <= 2) target = preferSlot;
        else if (g.magic === "all") target = parsed[0].slot;      /* 尊重整份里的原槽号 */
        else {target = a.findIndex(x => !x); if (target < 0) target = 0;}  /* 单槽文字粘整份面板 → 放空槽 */
        if (a[target] && a[target].__future)
          return {ok: false, msg: "槽位 " + (target + 1) + " 是更新版本留下的存档，只能删除或导出，不能覆盖导入。"};
        const replaced = a[target] ? String(a[target].name || "未命名") + " · 第 " + (isFinite(a[target].week) ? a[target].week : 0) + " 周" : null;
        a[target] = parsed[0].save;
        if (!writeSaves(a)) return {ok: false, msg: "浏览器不让写入（无痕模式 / 空间满）。"};
        try {localStorage.setItem(ST_HAD_KEY, "1");} catch (e) {}
        if (typeof renderSlots === "function") renderSlots();
        return Object.assign(common, {mode: "one", slots: 1, target, replaced,
          save: parsed[0].save, name: parsed[0].save.name, week: parsed[0].save.week});
      }

      /* —— 多槽整份 —— */
      if (opts.singleOnly)
        return {ok: false, msg: "这份文字里有 " + parsed.length + " 个存档。请到主菜单「📤 整份备份」里一次导入；或只复制某一个槽位「📤 导出」出来的单槽文字。"};
      const targets = [];
      parsed.forEach(o => {
        if (a[o.slot] && a[o.slot].__future) return;    /* 未来档只读，跳过 */
        a[o.slot] = o.save; targets.push(o.slot);
      });
      if (!targets.length)
        return {ok: false, msg: "这几个槽都是更新版本留下的只读存档，没法覆盖。"};
      if (!writeSaves(a)) return {ok: false, msg: "浏览器不让写入（无痕模式 / 空间满）。"};
      try {localStorage.setItem(ST_HAD_KEY, "1");} catch (e) {}
      if (typeof renderSlots === "function") renderSlots();
      return Object.assign(common, {mode: "all", slots: targets.length, targets,
        name: (parsed[0].save || {}).name || "未命名", week: (parsed[0].save || {}).week || 0, target: targets[0]});
    }

    /* 成功必须看得见：以前只闪一个 toast，玩家还以为没导进去。
     * 直接把当前弹窗换成结果窗，一个「知道了」关掉。 */
    function stShowResult(r) {
      if (typeof showModal !== "function") return;
      const where = r.mode === "all"
        ? "槽位 " + r.targets.map(i => i + 1).join("、")
        : "槽位 " + (r.target + 1);
      const cover = (r.mode === "one" && r.replaced)
        ? '<br><span style="color:var(--red)">原来的「' + stEsc(r.replaced) + '」已被覆盖，不能撤销。</span>'
        : '';
      const rest = r.mode === "all"
        ? '<br>没出现在这份备份里的槽位保持原样，没被清空。'
        : '<br>别的槽没动。';
      const body = '<div class="st-panel"><div class="st-warn" style="font-size:.95rem">' +
        '<b>✅ 导入成功</b><br><br>放进：' + where +
        (r.mode === "one" ? '<br>存档：<b>' + stEsc(r.name) + ' · 第 ' + r.week + ' 周</b>' : '') +
        cover + rest +
        '<br><br>读出 ' + r.good + ' 行' + (r.bad ? '，跳过 ' + r.bad + ' 行坏内容（缺的字段游戏会自动补默认值）' : '，一行没坏') + '。' +
        '<br><br><span style="color:var(--dim);font-size:.82rem">回主菜单就能看到槽位卡片已经变了，点「继续」接着玩。</span></div></div>';
      showModal("📥 导入成功", body,
        [{t: "知道了", fn: () => {}}], null, false, false,
        {kind: "free", badge: "📥 存档", feedback: false});
    }

    /* ★ 槽位入口：只写一个槽，别的槽原样保留；整份多槽文字给明确指引 */
    function stImportSlotText(text, pass, slot) {
      if (!(slot >= 0 && slot <= 2)) return {ok: false, msg: "槽位编号不对。"};
      return stSmartImport(text, pass, slot, {singleOnly: true});
    }

    /* ------------------------------------------------------------------
     * 微信 / 存档丢失提示
     * ------------------------------------------------------------------ */
    function stWarnHtml() {
      return "⚠️ 你正在<b>微信里</b>打开这个页面。微信清理缓存时，存档会一起不见。" +
        "点右上角「···」→「在浏览器打开」会更稳；另外记得点存档槽位上的「📤 导出」把文字版" +
        "复制进备忘录，或存成 .txt 放到本地。";
    }
    function stNormalWarnHtml() {
      return "存档只存在这台设备的这个浏览器里。清浏览器数据、换设备、或用无痕模式打开，" +
        "都可能让它不见。建议偶尔点对应槽位的「📤 导出」留一份文字版。";
    }

    function stRenderWarn() {
      const el = document.getElementById("wechatWarn");
      if (!el) return;
      if (isWechat()) {el.innerHTML = stWarnHtml(); el.classList.remove("hidden");}
      else el.classList.add("hidden");
    }

    /* 想让每台设备每次开局都弹窗，把下面改成 true。
     * 默认 false：非微信环境用「日志 + toast」提醒，不打断刚开局的流程；
     * 微信里无论开关如何都弹窗（那是数据最容易丢的场景）。 */
    const ST_NOTICE_POPUP = false;

    /* 每个新存档开局时提醒一次。
     * 弹窗会等当前弹窗先关掉，免得盖掉开学固定事件。 */
    function stStartNotice() {
      const wx = isWechat();
      const text = wx
        ? '⚠️ 正在微信里打开：微信清缓存会把存档一起清掉。点右上角「···」→「在浏览器打开」，并去主菜单对应槽位点「📤 导出」留一份文字版。'
        : '💾 存档只在这台设备的浏览器里。清缓存 / 换设备前，去主菜单对应槽位点「📤 导出」留一份文字版。';
      /* 日志常驻 + toast 即时，不打断流程 */
      if (typeof say === "function") say(text, wx ? "bad" : "sys");
      if (typeof toast === "function") toast("💾 记得导出存档（主菜单 → 槽位上的「📤 导出」）");
      if (!wx && !ST_NOTICE_POPUP) return;
      if (typeof showModal !== "function") return;
      const body = '<div style="line-height:1.75;font-size:.9rem">' +
        (wx ? stWarnHtml() + '<br><br>这一局已经开始，随时可以回主菜单，在这个存档的槽位上点「📤 导出」。'
            : '新的一局开始了。' + stNormalWarnHtml()) +
        '<br><br><span style="color:var(--dim);font-size:.8rem">每次大版本更新前，导出一份最省心。</span></div>';
      const go = () => showModal(wx ? "⚠️ 先说一句存档的事" : "💾 存档提醒", body,
        [{t: "知道了", fn: () => {}}], null, false, false,
        {kind: "free", badge: "💾 存档提醒", feedback: false});
      const wait = n => {
        const mask = document.getElementById("modalMask");
        if (mask && !mask.classList.contains("hidden") && n > 0) {setTimeout(() => wait(n - 1), 250); return;}
        go();
      };
      setTimeout(() => wait(40), 350);   // 最多等 10 秒，不无限等
    }

    /* 上次有档、这次全空 → 大概率被浏览器/微信清了 */
    function stCheckLost() {
      try {
        const had = localStorage.getItem(ST_HAD_KEY) === "1";
        const any = (typeof loadSaves === "function") && loadSaves().some(Boolean);
        if (had && !any && typeof showModal === "function") {
          showModal("存档不见了？", '<div style="line-height:1.75;font-size:.9rem">' +
            '这台设备上一次还记着存档，这次打开却是空的 —— 多半是浏览器或微信清了缓存。' +
            '<br><br>如果你导出过文字版，去对应槽位点「📥 导入」粘回来就能接着玩；' +
            '导过三槽整份的话，也可以点下面的按钮整份恢复。没导出过也别急，这局重新开始，记得顺手存一份。</div>',
            [{t: "打开整份备份面板", fn: () => {if (typeof openSaveText === "function") openSaveText();}},
             {t: "知道了", fn: () => {}}], null, false, false,
            {kind: "free", badge: "💾 存档", feedback: false});
        }
      } catch (e) {}
    }
    /* 有档时打个标记，供下次检测 */
    function stMarkHad() {
      try {if (loadSaves().some(Boolean)) localStorage.setItem(ST_HAD_KEY, "1");} catch (e) {}
    }

    /* ------------------------------------------------------------------
     * 面板：复制 / 存 .txt / 粘贴 / 选文件 / 导入
     * ------------------------------------------------------------------ */
    function stPanelHtml() {
      const wx = isWechat();
      return '<div class="st-panel">' +
        '<div class="st-warn">' + (wx ? stWarnHtml() : stNormalWarnHtml()) + '</div>' +
        '<div class="st-row"><button class="btn" onclick="stDoExport()">📋 生成文字存档</button>' +
        '<button class="btn" onclick="stDoCopy()">📄 复制全部</button>' +
        '<button class="btn" onclick="stDoDownload()">💾 存成 .txt</button></div>' +
        '<div class="st-row"><label class="btn" style="cursor:pointer">📂 选 .txt 文件<input type="file" id="stFile" accept=".txt,text/plain" style="display:none"></label>' +
        '<button class="btn primary" onclick="stDoImport()">📥 一键导入（自动认格式）</button></div>' +
        '<div class="st-row"><span class="st-pass" style="flex:0 0 auto;white-space:nowrap">想指定槽位：</span>' +
        '<button class="btn tiny" data-st-import onclick="stWholeImportSlot(0,this)">槽位 1</button>' +
        '<button class="btn tiny" data-st-import onclick="stWholeImportSlot(1,this)">槽位 2</button>' +
        '<button class="btn tiny" data-st-import onclick="stWholeImportSlot(2,this)">槽位 3</button></div>' +
        '<div class="st-row st-pass">口令（可选，留空用默认）<input type="text" id="stPass" placeholder="两边填一样就行" autocomplete="off"></div>' +
        '<textarea id="stText" spellcheck="false" placeholder="点「生成文字存档」会出现在这里；也可以把以前复制的文字粘进来（换行丢了、开头那行丢了都没关系）。"></textarea>' +
        '<div id="stMsg" class="st-msg">粘进来点一下「一键导入」就行，单槽版 / 三槽整份版都认。少几行、改坏几行、换行被吃掉都能导回能读出的部分。文字是混淆过的，不是明文存档，但别当作密码学加密。</div>' +
        '<div class="audio-note">一键导入会自动放进空槽、只写备份里有的槽，别的槽不动；想指定某个槽就点上面「槽位 1 / 2 / 3」。<br>也可以关掉这里，直接用槽位卡片上的「📤 导出」「📥 导入」。</div>' +
        '</div>';
    }

    /* v1.6.4：覆盖不再要「点两次」或原生 confirm。
     * 弹窗顶部已经把「会覆盖谁」写成红条，按钮一次点下去就导完，
     * 紧接着弹一个看得见的结果窗。玩家不会再以为点了没反应。 */

    function stMsg(t, bad) {
      const el = document.getElementById("stMsg");
      if (el) {el.textContent = t; el.style.color = bad ? "var(--red)" : "var(--green)";}
    }
    function stPass() {
      const el = document.getElementById("stPass");
      return el ? el.value : "";
    }
    function stDoExport() {
      const r = stBuildText(stPass());
      const ta = document.getElementById("stText");
      if (ta) ta.value = r.text;
      stMsg("已生成：" + r.slots + " 个存档 / " + r.fields + " 行字段。复制全部，或存成 .txt。");
      stMarkHad();
    }
    function stDoCopy() {
      const ta = document.getElementById("stText");
      if (!ta || !ta.value) {stMsg("先点「生成文字存档」。", true); return;}
      ta.focus(); ta.select();
      let ok = false;
      try {ok = document.execCommand("copy");} catch (e) {}
      if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ta.value).then(() => stMsg("已复制到剪贴板。")).catch(() => stMsg("复制没成功，手动全选复制框里的文字。", true));
      } else stMsg(ok ? "已复制到剪贴板。" : "复制没成功，手动全选复制框里的文字。", !ok);
    }
    function stDoDownload() {
      const ta = document.getElementById("stText");
      if (!ta || !ta.value) {stMsg("先点「生成文字存档」。", true); return;}
      try {
        const blob = new Blob([ta.value], {type: "text/plain;charset=utf-8"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const d = new Date(), pad = x => String(x).padStart(2, "0");
        a.href = url;
        a.download = "红塔中学存档_" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + ".txt";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => {try {URL.revokeObjectURL(url);} catch (e) {}}, 1000);
        stMsg("已存成 .txt，放到网盘 / 备忘录 / 发给自己都行。");
      } catch (e) {stMsg("这个浏览器不让下载，改用「复制全部」。", true);}
    }
    function stDoImport() {
      const ta = document.getElementById("stText");
      if (!ta || !ta.value.trim()) {stMsg("把导出的文字粘进框里再点导入。", true); return;}
      const r = stImportText(ta.value, stPass());
      if (!r.ok) {stMsg("没能导入：" + r.msg, true); return;}
      stShowResult(r);
    }

    /* 单槽文字粘在整份面板里时，让玩家明确选一个槽 —— 不猜槽、不覆盖别的槽 */
    function stWholeImportSlot(i, btn) {
      const ta = document.getElementById("stText");
      if (!ta || !ta.value.trim()) {stMsg("先把导出的文字粘进框里（或选 .txt 文件）。", true); return;}
      const r = stImportSlotText(ta.value, stPass(), i);
      if (!r.ok) {stMsg("没能导入：" + r.msg, true); return;}
      stShowResult(r);
    }

    function openSaveText() {
      if (typeof showModal === "function") {
        showModal("📤 整份备份 · 三槽一起", stPanelHtml(),
          [{t: "关闭", fn: () => {}}], null, false, false,
          {kind: "free", badge: "📤 整份备份", feedback: false});
        const f = document.getElementById("stFile");
        if (f) f.onchange = e => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const rd = new FileReader();
          rd.onload = () => {
            const ta = document.getElementById("stText");
            if (ta) ta.value = String(rd.result || "");
            stMsg("已读入 " + stEsc(file.name) + "。点「一键导入」就行，想指定槽位点上面「槽位 1 / 2 / 3」。");
          };
          rd.onerror = () => stMsg("文件读不出来，试试直接复制粘贴。", true);
          rd.readAsText(file, "utf-8");
        };
      }
    }

    /* ==================================================================
     * v1.6.2 · 槽位卡片上的「📤 导出」「📥 导入」
     * 两个弹窗都只管一个槽，id 沿用 stText / stMsg / stPass / stFile，
     * 所以复制、口令、选文件、提示都能复用上面的函数。
     * 同时只会开一个弹窗，不会串。
     * ================================================================== */
    function openSlotExport(i) {
      if (typeof showModal !== "function") return;
      const r = stBuildSlotText(i, "");
      if (!r.ok) {
        showModal("📤 槽位 " + (i + 1) + " · 导出", '<div class="st-panel"><div class="st-msg" style="color:var(--red)">' + stEsc(r.msg) + '</div></div>',
          [{t: "关闭", fn: () => {}}], null, false, false,
          {kind: "free", badge: "📤 单槽导出", feedback: false});
        return;
      }
      const body = '<div class="st-panel">' +
        '<div class="st-warn">下面是 <b>槽位 ' + (i + 1) + ' · ' + stEsc(r.name) + '（第 ' + r.week + ' 周）</b> 的存档，只含这一个槽。复制全部，或存成 .txt 放好。</div>' +
        '<div class="st-row"><button class="btn" onclick="stDoCopy()">📄 复制全部</button>' +
        '<button class="btn" onclick="stSlotDownload(' + i + ')">💾 存成 .txt</button></div>' +
        '<textarea id="stText" spellcheck="false" readonly></textarea>' +
        '<div id="stMsg" class="st-msg">导出的文字经过混淆，不是明文，但也别当密码学加密用。粘回任意槽位的「📥 导入」都行，不挑编号。</div>' +
        '</div>';
      showModal("📤 槽位 " + (i + 1) + " · 导出", body,
        [{t: "关闭", fn: () => {}}], null, false, false,
        {kind: "free", badge: "📤 单槽导出", feedback: false});
      const ta = document.getElementById("stText");
      if (ta) ta.value = r.text;
      stMsg("已生成 " + r.fields + " 行字段。复制全部，或存成 .txt。");
    }

    function stSlotDownload(i) {
      const ta = document.getElementById("stText");
      if (!ta || !ta.value) {stMsg("先点「生成文字存档」。", true); return;}
      try {
        const a0 = (typeof loadSaves === "function") ? loadSaves()[i] : null;
        const nm = (a0 && a0.name) ? String(a0.name).replace(/[\\/:*?"<>|]/g, "_") : "未命名";
        const blob = new Blob([ta.value], {type: "text/plain;charset=utf-8"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const d = new Date(), pad = x => String(x).padStart(2, "0");
        a.href = url;
        a.download = "红塔中学存档_槽位" + (i + 1) + "_" + nm + "_" +
          d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + ".txt";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => {try {URL.revokeObjectURL(url);} catch (e) {}}, 1000);
        stMsg("已存成 .txt，发给自己或放网盘都行。");
      } catch (e) {stMsg("这个浏览器不让下载，改用「复制全部」。", true);}
    }

    function openSlotImport(i) {
      if (typeof showModal !== "function") return;
      const a = (typeof loadSaves === "function") ? loadSaves() : [];
      const cur = a[i];
      const curTxt = cur
        ? '<b style="color:var(--red)">槽位 ' + (i + 1) + ' 现在有「' + stEsc(cur.name || "未命名") + ' · 第 ' + (isFinite(cur.week) ? cur.week : 0) + ' 周」，导入会覆盖它，不能撤销。</b><br><span style="color:var(--dim);font-size:.82rem">不想覆盖就点关闭，去空槽的「📥 导入」。</span>'
        : '<b>槽位 ' + (i + 1) + ' 现在是空的</b>，导入后会占住这个槽。别的槽不会动。';
      const body = '<div class="st-panel">' +
        '<div class="st-warn">' + curTxt + ' 只写回这一个槽。</div>' +
        '<div class="st-row"><label class="btn" style="cursor:pointer">📂 选 .txt 文件<input type="file" id="stFile" accept=".txt,text/plain" style="display:none"></label>' +
        '<button class="btn primary" data-st-import onclick="stSlotDoImport(' + i + ',this)">📥 导入到槽位 ' + (i + 1) + '</button></div>' +
        '<div class="st-row st-pass">口令（可选，导出时填过就填一样的）<input type="text" id="stPass" placeholder="留空用默认" autocomplete="off"></div>' +
        '<textarea id="stText" spellcheck="false" placeholder="把槽位导出的那段文字粘进来；也可以点上面选 .txt 文件。"></textarea>' +
        '<div id="stMsg" class="st-msg">粘进来点一次「导入到槽位 ' + (i + 1) + '」就行，导完会弹结果窗。少几行、改坏几行、换行被吃掉、开头那行丢了，都能导回能读出的部分。</div>' +
        '</div>';
      showModal("📥 槽位 " + (i + 1) + " · 导入", body,
        [{t: "关闭", fn: () => {}}], null, false, false,
        {kind: "free", badge: "📥 单槽导入", feedback: false});
      const f = document.getElementById("stFile");
      if (f) f.onchange = e => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const rd = new FileReader();
        rd.onload = () => {
          const ta = document.getElementById("stText");
          if (ta) ta.value = String(rd.result || "");
          stMsg("已读入 " + stEsc(file.name) + "，点「导入到槽位 " + (i + 1) + "」写回存档。");
        };
        rd.onerror = () => stMsg("文件读不出来，试试直接复制粘贴。", true);
        rd.readAsText(file, "utf-8");
      };
    }

    function stSlotDoImport(i, btn) {
      const ta = document.getElementById("stText");
      if (!ta || !ta.value.trim()) {stMsg("先把导出的文字粘进框里，或选一个 .txt 文件。", true); return;}
      const r = stImportSlotText(ta.value, stPass(), i);
      if (!r.ok) {stMsg("没能导入：" + r.msg, true); return;}
      stShowResult(r);
    }

    /* 启动：主菜单提示条 + 存档丢失检测 */
    (function stBoot() {
      if (typeof document === "undefined") return;
      const run = () => {
        stRenderWarn();
        stMarkHad();
        stCheckLost();
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
      else run();
    })();
