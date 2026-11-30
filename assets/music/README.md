# 背景音乐曲库目录

当前有 **21 首**，来自 `github.com/xiayifu2011/tmp-rubbish` 的 `music/`。
全部是 M4A / AAC-LC（44.1~48 kHz 立体声，约 48 MB）。

## 文件为什么叫 t01 ~ t21

仓库里的原名含中文、空格、逗号、全角括号和中文引号，例如
`空心人札记“生命是一万次的谎话，吊唁着梦和童话”.m4a`。
这种路径在 `file://` 双击打开时容易加载失败，zip 也会带中文文件名。
所以统一重命名成 `t01.m4a` … `t21.m4a`，**原曲名一字不改地写在
`js/21b-audio-tracks.js` 的 `n` 字段里**，游戏里看到的是原名。
`tracklist.json` 存着「安全名 ↔ 原名」对照，方便核对。

## 加 / 换曲子

1. 把音频文件放进这个目录，文件名用纯英文、不带空格
2. 在 `js/21b-audio-tracks.js` 的 `AUDIO_LIBRARY` 里加一行
   `{file: "t22.m4a", n: "曲名", by: "出处"}`
3. 保存 → 刷新网页，新曲子立刻出现在「📀 曲库」并自动进默认歌单
4. `git commit && push` 回 GitHub 后线上同步

**不用跑任何命令、不用改生成物。** 单文件快照 `game.html` 要跑一次
`node tools/make-single.js` 才同步（它本来就内嵌不了音频）。

⚠️ 把 `game.html` 单独发给别人时，**要连 `assets/music/` 一起发**，
否则页面找得到曲目名、找不到声音文件。

## 多格式兼容

- 21 首主源是 M4A / AAC，现代 Chrome / Edge / Safari / Firefox 实测都能解码
- 清单每项可选写 `alt: "mp3/xxx.mp3"`，浏览器不支持主格式时自动回退
  （`mp3/t01.mp3` 是 64k 样例，用来验证回退链路真的通）
- 想给全部 21 首都生成 MP3 回退：在仓库根目录跑
  `sh tools/make-audio-fallback.sh`，会自动转码并补好 `alt`
- 不跑也行；删掉 `mp3/` 目录也行，播放器会跳过不存在的备用源
- 玩家本地导入支持 MP3 / M4A / AAC / OGG / Opus / WAV / FLAC / WebM / MP4 等，
  按 MIME 和扩展名双重判断；放不了会点名哪一首、建议换什么格式，不会整个歌单卡住
- 音乐面板底部有「格式自检」，显示当前浏览器能放哪些格式

音频文件别超过 GitHub 单文件 100 MB 限制；当前单首最大约 4.3 MB。
