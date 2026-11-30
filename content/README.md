# content/ · 内容总入口

> **这里不写代码，只放"去哪改东西"的索引和可以直接抄的模板。**
> 所有游戏里的**文字**和**数值**都在 `../js/` 的 `data-*.js` / `config` 文件里。
> 这个目录是给社团同学（不会编程也能写）的工作台。

---

## 三分钟上手

1. 打开 `../js/`，找下面表格里对应的文件
2. **复制一条现成的**，改文字或数字
3. 存盘，双击 `../index.html` 刷新就能看到
4. 改完跑一次体检（见文末）

**改之前先备份**：把文件复制一份，改名加 `.bak`。改坏了换回来。

---

## 一、总表：想改什么 → 去哪

### 🟢 放心改（纯内容，改错最多不生效，不会崩游戏）

| 想改 | 文件 | 找什么 |
|---|---|---|
| 界面上的所有短文案（按钮、标题、提示） | `js/01b-i18n.js` | `L("key")` 的表，改引号里的中文 |
| 主菜单「游戏说明」那段长文字 | `js/01b-i18n.js` | `about.body` |
| 给玩家发消息 / 删消息 | **`js/00c-messages.js`** | 文件顶部的 `MESSAGES` 数组 |
| 新手介绍 / 鸣谢列表 / 更新日志 | `docs/guide.md` / `credits.md` / `changelog.md` | 直接写 Markdown |
| 通用随机事件 | `js/07-data-events.js` | `EVENTS` 数组 |
| 学校专属事件（15 条） | `js/08-data-events-school.js` | 单独存放，升级游戏本体不会覆盖 |
| 社团名单、抢社团概率、社团事件 | `js/05b-data-clubs.js` + `js/05l-data-clubs-extra.js` | 13 个社团各 8 条 |
| 运动锻炼的连锁事件 | `js/05c-data-sport.js` | 事件 id 以 `sp_` 开头 |
| 做题题库（493 题） | `js/05d-data-quiz.js` + `js/05d2-data-quiz-more.js` | `QUIZ_BANK[科目]` / `QUIZ_EXTRA` / `QUIZ_MORE`，见 **模板 20** |
| 寒暑假事件（5 套 × 12 条） | `js/05e-data-vacation.js` | 按假期分组 |
| 旅游景点（18 个）与文案 | `js/05f-data-travel.js` | `TRAVEL_SPOTS`、`TRAVEL_ROUTES` |
| 节假日事件（8 个） | `js/09-data-fixed.js` | `HOLIDAY_EVENTS` |
| 文具袋 / 小卖铺 / 图书 | `js/05i-data-stationery.js` | 40 种文具 + 16 本书；**只有笔和橡皮占格子**，见模板 19 / 21 |
| 图书角联动事件 | `js/05j-data-stationery-events.js` | 笔丢了、书借出等 15 条 |
| 成就 | `js/10-data-achievements.js` | |
| 结局 | `js/11-data-endings.js` | |
| 破茧（负面天赋消除） | `js/12-data-cures.js` | `CURES` |
| 天赋退化（久不练习会失去） | `js/12-data-cures.js` | `TALENT_DECAY` |
| 天赋库、家庭背景天赋 | `js/03-data-talents.js` | `TALENTS`、`FAMILY_TALENTS` |
| 主题配色、名字、文案 | `js/02c-themes.js` | `THEME_SKINS`、`SEASON_PALETTES` |
| 科目表、卷面满分 | `js/04-data-subjects.js` | |
| 体艺节三届主题 | `js/09-data-fixed.js` | `SPORTS_FEST_THEMES` |
| 固定日程排在第几周 | `js/09-data-fixed.js` | `SPORTS_FEST_WEEK`、`runFixed()` |

### 🟡 谨慎改（数值，改完要跑一遍平衡测试）

| 想改 | 文件 | 字段 |
|---|---|---|
| 学习收益 / 遗忘 / 考试 / 压力四个旋钮 | `js/02-config.js` | `study` |
| 三档难度系数 | `js/02-config.js` | `difficultyTune` |
| 默认难度与学期跨度 | `js/02-config.js` | `start` |
| 每周事件数、连锁概率 | `js/02-config.js` | `chainChance`、`maxEventsPerWeek`、`eventsPerAction` |
| 学习代价（掉健康、涨压力） | `js/02-config.js` | `studyCost` |
| 运动连锁概率 | `js/02-config.js` | `sport.chainChance` |
| 中考折算权重、总分 530 | `js/09-data-fixed.js` | `zhongkao()` |
| 语文 87 分以上的提分曲线 | `js/15-engine-study.js` | 考试公式 |
| 亲情回落、家庭矛盾线 | `js/02-config.js` / `js/03c-family.js` | `family` |
| 屏幕情绪特效开关 | `js/02-config.js` | `mood` |
| 属性哪些可见 / 模糊 | `js/01-utils.js` | `PROP_HUD` / `PROP_HIDDEN` / `PROP_BLUR` |
| 配图总开关 | `js/02-config.js` | `usePhotos`（现为 `false`） |
| 校历月份映射 | `js/02b-time.js` | `TERM_MONTHS` |

### 🔴 别动（引擎，改错会全局崩）

| 文件 | 为什么 |
|---|---|
| `js/00-docs.js` | **生成物**，由 `sync-docs.js` 写出，手改会被覆盖 |
| `js/13-engine-effects.js` | 中文指令解释器，所有事件的 `run: [...]` 都靠它 |
| `js/14-engine-talent.js` | 天赋引擎 |
| `js/15-engine-study.js` | 学习/考试/成绩结算 |
| `js/16-flow.js` | 周推进与事件抽取（814 行，最大） |
| `js/17-ui.js` | 弹窗渲染、HUD、飘字 |
| `js/18-save.js` | 存档结构与字段过滤 |
| `js/19-boot.js` | 启动点火 |
| `js/00b-docs-live.js` | 文档弹窗（换行处理极易出错） |
| `js/02c-themes.js` 里的插值函数 | 改配色只改 `THEME_SKINS` / `SEASON_PALETTES` 的色值 |

---

## 二、不会编程也能写：中文指令

事件里「选了之后会发生什么」用中文写，不用会 JS：

```js
opts: [
  {t: "一起捡几片", run: ["心态 +6", "悟性 +2", "提示 你把最完整的一片夹进了课本。"]},
  {t: "匆匆走过",   run: ["压力 -2"]},
]
```

指令全集在 `js/13-engine-effects.js` 文件头，常用的有：

| 写法 | 意思 |
|---|---|
| `心态 +6` / `压力 -2` | 改属性 |
| `语文 +12` | 改某科学力 |
| `学力 全科 +5` | 全科一起改 |
| `提示 一句话` | 写一句旁白 |
| `记 学习 1` | 记次数（用来解锁成就 / 破茧） |
| `给天赋 专注` | 获得天赋 |
| `去天赋 厌学` | 移除天赋 |
| `加成 学习 0.1 2周` | 临时加成 |

写错指令**体检会报出来**，不会静默失效。

---

## 三、可复制模板

见 **`templates.md`** —— 加事件、改概率、加题目、加天赋、加成就、发消息、加主题、加景点、加节假日，每类都有能直接抄的完整例子。

---

## 四、改完必做

```
cd tools
node check-content.js        # 内容体检：指令、题库答案、天赋引用、消息 id
cd ..
node tools/sync-docs.js      # 只改了 docs/*.md 才跑
node tools/make-single.js    # 每次都要跑，重新生成 game.html
```

看到「✅ 全部通过」才算完。**两个入口都要验**：`index.html` 和 `game.html`。

---

## 五、特别提醒

- **更新日志 `docs/changelog.md` 未经维护者确认不许写** （**2026-11-07 维护者已确认并落盘，本条对 v1.4 这轮已执行完毕**；下一位接手新产品周期时仍照此流程）
- **全英文文件名**，启动脚本内容纯 ASCII
- 改主题配色要跑对比度（正文 ≥8、描边 ≥3）
- 改任何内容后 `game.html` 必须重新打包，不然单文件版还是旧的
- 每批改动前**整目录复制一份备份**

更细的开发说明见 `../docs/DEV_INDEX.md`，踩过的坑见 `../docs/HANDOVER.md` 第 5 节。


---

## v1.4 D 批新增（文具袋 / 图书）

| 文件 | 改什么 | 等级 |
|---|---|---|
| `js/05i-data-stationery.js` 顶部 `STATIONERY_DEFS` | 加文具：id / n / icon / cat / dur / price / weekly / perk / need / cap | 放心改 |
| `js/05i-data-stationery.js` 顶部 `BOOK_DEFS` | 加书：progMax / stamPer / stages（at 递增、末条必须是 1）/ lore | 放心改 |
| `js/05i-data-stationery.js` `SHOP_GROUPS` | 小卖铺分哪些组；**全部文具与书自动上架** | 放心改 |
| `js/05i-data-stationery.js` `BAG_RULES` | 磨损速度、散落惩罚、上网刷新数量与浮动 | 放心改 |
| `js/05j-data-stationery-events.js` | 文具联动事件（用「文具 xxx」指令） | 放心改 |
| `js/05i-data-stationery.js` 下半部分函数 | 引擎逻辑 | 别动 |

改完跑 `cd tools && node check-content.js`，会自动查：文具 id 重复、价格/耐久非法、书的 stages 是否递增且收尾、每个 `SHOP_GROUPS` 分组都有商品、三类联动指令是否齐全。


---

## v1.4 E 批新增（小游戏 / 音乐 / 界面分层）

| 文件 | 改什么 | 等级 |
|---|---|---|
| `js/05k-data-minigame-events.js` | 小游戏触发事件（写「小游戏 五子棋」） | 放心改 |
| `js/20-minigames.js` 顶部 `GMK_SCORE` / `GMK_DEFENSE` / `GMK_REWARD` | AI 强度、胜负属性反馈 | 放心改 |
| `js/21-audio.js` 顶部 `AUDIO_TRACKS` | 内置曲：id / n / tag / bpm / wave / gain / echo / pad / notes（MIDI 音高，0 = 休止） | 放心改 |
| `css/10-layers.css` 顶部 `--glass-*` / `--tint-top` | 四层玻璃透明度、叠白强度、圆角阴影 | 放心改 |
| `js/22-ui-layers.js` 的 `updateResPill()` | 顶栏资源条显示哪些资源 | 谨慎改 |
| `js/20-minigames.js` 的 `gmkFinish()` / `js/21-audio.js` 播放函数 | 事件链与播放逻辑 | 别动 |

改完跑 `cd tools && node check-content.js`（会自动附带 `check-contrast.js`）。改主题配色后**必须**看对比度那段输出，正文 ≥8 / 次要 ≥5 / 描边 ≥3 才算过。

**加触发事件的最小例子**（照抄进 `js/05k-data-minigame-events.js` 的 `MINIGAME_EVENTS`）：

```js
{
  id: "gmk_after_exam", w: 3, minGap: 16, slot: "weekend",
  t: "考完试的那张空桌",
  c: "教室只剩几个人，有人把棋盘往桌上一摊。",
  opts: [
    {t: "下一局", stam: 4, run: ["小游戏 五子棋"]},
    {t: "先收拾书包", stam: 1, run: ["心态 +2", "提示 棋盘收进柜子的声音很轻。"]}
  ]
}
```

`stam` 是这一选项消耗的体力；`run` 里的中文指令由 `js/13-engine-effects.js` 转发。加完 id 不要和已有事件重复，体检会查。


---

## 改 CSS 时的一条硬规矩（坑 63）

`--glow` / `--glow2` / `--brand-rgb` 存的是 **rgb 三元组**（`"169, 95, 198"`），不是颜色。写颜色必须包一层：

```css
/* ✅ 对 */
background: rgb(var(--glow2, 192, 138, 232));
box-shadow: 0 0 12px rgba(var(--glow), .3);

/* ❌ 错：浏览器展开成 169, 95, 198，整条属性被丢弃，条就「空了」 */
background: var(--glow2, var(--gold));
```

`cd tools && node check-content.js` 会自动扫出这类误用。上次它波及耐久条、读书进度条、体力条、地图圆点共 10 处，表现是「只有低耐久的红条看得见」。


---

## v1.4.1 · 两处口径

- **「体力」对外叫「剩余时间」**，`S.stam` / `STAMINA` / 事件字段 `stam` / CSS 类 `.stambar` 都没改。想加新行动，还是在 `js/03e-stamina.js` 的 `STAMINA.actCost` 里定价；界面文案写「时间 −N」。
- **文具门禁**：`bagGate(k)` 挡 study / quiz / read。新增会消耗笔的行动入口时，记得也调 `bagGateNotice(k)`，否则玩家能绕过行动面板。`tools/check-content.js` 会查。


---

## 性能红线（坑 67，别加回来）

- **不要给顶栏 / 弹窗加 `backdrop-filter: blur`**。`--panel` 是不透明色，模糊的是被遮住的区域，纯浪费，实测弹窗掉到 26fps。
- **氛围特效保持单个全屏层**（`css/05-mood.css`）。四种效果用四段渐变 + `--mood-*` 变量控制，别拆成多个 `::before/::after`，更别用 `mix-blend-mode`。
- **无限动画只动 `opacity` / `transform`**。动 `text-shadow`、`background-position` 会每帧重绘；天赋面板常驻，这类动画会一直烧 CPU。
- **`say()` 的日志 DOM 上限别删**，`S.logs` 也别裁（反馈系统拿数组长度当游标）。滚动必须合到下一帧。
- 新增常刷新的面板走 `setHudHtml(id, html)`，别直接 `innerHTML =`。

`cd tools && node check-content.js` 会自动查这些。改完想确认性能，用真实 rAF 帧间隔测（别开 `--disable-frame-rate-limit`）。


---

## 存档与边界（v1.5 A 批）

- **改存档结构**：只改 `js/18-save.js` 的 `MIGRATIONS`（加一级）和 `SAVE_VER`（+1）。
  每级 up 函数必须**幂等**——只在字段非法时补默认值，别覆盖玩家数据。
- **别删** `__future` 的「只读不写」、`slotFlag()` 的不可枚举标记、`raw[i]` 原样写回。
  新版存档在旧版游戏里打开，不能被悄悄覆盖。
- **别删** 旧档 `migratedFrom < 9` 补发文具那段：v9 前没有文具袋，不补会让学习 / 做题 / 读书一起变灰。
- **加新数值字段**：在 `js/01-utils.js` 的 `sanitizeState()` 里补一行 clamp，别散落 `||` 兜底。
  这个函数只在读档时跑一次，放进 `renderHUD()` 会拖慢帧率。
- **花钱一律 `spendMoney()`**，别直接写 `S.prop.经济 = ...`（Q7 不允许欠钱）。
- **`mergeXxxEvents` 是 IIFE 立即执行函数**，按「零引用」扫描会命中但不能删——删了事件池就空了。

`cd tools && node check-content.js` 会自动查上面这些（`checkSaveFramework`）。


---

## 天赋与事件的联动（v1.5 B 批）

- 事件数据里可直接写 `needTalent` / `noTalent` / `talentBoost`，见 `templates.md` **模板 13**。
- **成就计数唯一来源的事件只能用 `talentBoost`**（竞赛选拔、图书角、体艺节排练、
  季节冬、志愿服务、深夜台灯）。挂 `needTalent` 会让没天赋的玩家永远拿不到成就。
- 天赋 `inc` 是**单向写**的，引擎 `talentPairConflict()` 双向查。别把 91 条边补成对称表，
  内容作者只写一侧就够。
- 文具精确指令见 **模板 14**。**从指令正则读出的数字必须 `parseInt`**（坑 69）。
- `tools/check-content.js` 的 `checkLogicLinks()` 会自动查以上各项。


---

## v1.5 C 批新增内容

- **社团事件** `js/05l-data-clubs-extra.js`：13 社各补 4 条，每社共 8 条。
  加社团事件照抄同文件任意一条，**必须带「计数 club」**，否则社团天赋累计不涨。
- **随机事件 + 长链** `js/05m-data-events-extra.js`：`EXTRA_EVENTS` 30 条日常；
  `EPIC_EVENTS` 5 条主线 / 41 层。写长链看 `templates.md` **模板 15** ——
  后续层 `w:0`、`epic:true`、**不要写 cond**、第 1 层 `once:true`。
- **心事** `js/05o-data-romance.js`：指令与静态禁词口径见 **模板 16**。
  状态在 `S.romance`，存档 v10；改数值只动 `romanceWeekly()` 与 `romanceStudyMul()`。
- 三个新文件都要在 `index.html` 挂 script、`tools/check-content.js` 的 `DATA_FILES` 里登记。


---

## v1.5 D 批 · 写文案前先看这里

- **段尾别加总结句**，写完具体动作就停。对照 `templates.md` **模板 17** 的坏例/好例表。
- 破茧 / 退化文案在 `js/12-data-cures.js`，结局在 `js/11-data-endings.js`，
  校本事件在 `js/08-data-events-school.js`。`poem` 古诗保留，不要一起删。
- **真实模式不许出现具体数值**：改数字显示先过 `templates.md` **模板 18** 的五处出口清单。
- 主菜单「游戏说明」在 `js/01b-i18n.js` 的 `about.body`，不是 HTML，也不是 `docs/guide.md`。
  改完要跑 `node tools/sync-docs.js && node tools/make-single.js`。
- 文具耐久 / 读书进度条在 `css/07-bag.css` 的 `.bagbar`，现在是 **12px**，别改回去。
- `tools/check-content.js` 的 `checkDBatch()` 会扫代码块残留与 AI 味套话，改完文案必跑。


**v1.5.1 图书**：一种书一个存档只留一本，读完点「🔁 复读」有别的小收益。
**v1.5.3 容量**：只有**笔（write）和橡皮（eraser）**占格子；书、球拍、尺具、书签、文具袋本身一律不占。
容量一律用 `bagCount()`，别用 `items.length`；加复读效果改 `BOOK_REREAD`。
详见 `templates.md` **模板 19 / 21** 与 `HANDOVER.md` 坑 79 / 81。

---

## v1.5.6 · 留言板（最常改的一块，放最前面说）

- **唯一要改的文件**：`js/00d-board.js`。文件头写了怎么改，照着加一行就行。
- 三块内容：`BOARD_TIPS`（玩法提示）、`BOARD_QUOTES`（诗句，必须带 `by` 出处）、
  `BOARD_CLASSMATE`（同学投稿，可带 `by` 签名；当时留空，后来由维护者补，现有 6 条）。
- 两种写法：`"一句话。"` 或 `{t: "一句话", by: "出处 / 签名"}`。
- **改完保存 → 刷新网页就生效**，不用跑 `sync-docs.js`、不用跑 `make-single.js`；
  push 回 GitHub 后别人打开也是新的。原因见 `docs/HANDOVER.md` §5.26：
  这个文件是 `index.html` 直接 `<script src>` 加载的**源码**，不是生成物。
  ⚠️ 千万别改成 `.md` / `.txt` + `fetch` —— 双击打开（file://）会被浏览器拦掉。
- 句子要短（≤42 字）、不重复、不要段尾总结句、不要 AI 味套话，
  不要出现恋爱 / 心事相关字眼。`tools/check-content.js` 的 `checkBoard()` 会拦。
- 一个存档按自己的种子把全部句子洗牌，一周取一句，**一轮（当前 128 句）内不重复**；
  不同存档种子不同，顺序错开。改句子数量不用动任何逻辑。
- 抄写格式看 `templates.md` **模板 22**。

---

## v1.5.7 · 音乐曲库 / 文字存档 / 同学投稿

- **音乐曲库**：唯一要改的是 **`js/21b-audio-tracks.js`**（和留言板一样，改完刷新即生效、push 回 GitHub 即生效）。
  音频文件放 `assets/music/`，数组里加一行 `{file: "xxx.mp3", n: "曲名", by: "出处"}`。
  ✅ **v1.5.8 已补齐**：维护者上传了 `music/` 目录，共 **21 首 M4A / AAC**。
  原名含中文与空格，已统一重命名成 `t01`~`t21.m4a`（原曲名保留在清单 `n` 字段），
  对照表在 `assets/music/tracklist.json`。曲库不再为空。
  播放器在 `js/21-audio.js`（引擎层，别乱动）；多格式兼容、自动回退见模板 23，
  模板见 `templates.md` **模板 23**。
- **留言板同学投稿**：`BOARD_CLASSMATE` 现在由维护者维护，已有 6 条（含 129 字长诗；v1.6.5 新增「一个BUG是BUG，一堆BUG能work」／2027届夏毅夫）。
  每 5 周窗口强制出一次同学留言，位置由存档种子决定；长句自动切成「完整显示 + 可滚动」，不省略号。
  加句子仍照 **模板 22**，注意**每行末尾都要英文逗号**，别用全角逗号做分隔（会整文件语法错误）。
- **文字版存档**：`js/18c-save-text.js`，玩家侧入口是主菜单「📤 存档」。
  逐行 CRC + 关键字段冗余 + 口令回退，坏几行也能导回能读出的部分。微信内打开会常驻提示。
  这是引擎层，改文案不用碰它；玩家用法见 `templates.md` **模板 24**。

---

## v1.5.9 · 主菜单留言板「过段时间 / 刷新」自动换一句

维护者反馈：主菜单那句话太久不变，希望**过段时间或刷新后自动换一下**。
注意只改主菜单节奏，**游戏内仍是一周一句**，别一起改了。

| 场景 | 现在 | 以前 |
|---|---|---|
| 主菜单停留不动 | 每 **20 秒**换一句 | 一周才换 |
| 刷新页面 | 立刻换一句 | 同一周内不变 |
| 游戏内 | 按 `S.week` 一周一句，读档 / 刷新都不变 | 不变 |

实现都在 `js/00d-board.js` 的「下面是不用改的逻辑」段，文案数组一个字不用动：

- `BOARD_MENU_MS = 20000` —— **想改间隔就改这一个数**（毫秒）。例如改成 `10000` 就是 10 秒一换
- `boardMenuStep()` = `sessionStorage 刷新计数 + 绝对时间片`。两个量相加，
  所以「刷新 +1」和「每 20 秒 +1」都能推进，互不覆盖
- `boardPickMenu()` 是主菜单专用的**整池确定性洗牌**：133 步一轮内不重复，
  一轮走完换个种子重洗。**故意不带五周保底** —— 那是游戏内机制，
  主菜单只是随便看看，别每 5 句就硬插一条同学投稿
- 定时器每 2 秒检查一次，只在主菜单可见时跑；进游戏 / 切后台直接返回。
  没有任何动画，换句就是换文本，不破性能红线
- 微信等禁掉 `sessionStorage` 的环境会退化成秒级时间戳兜底：刷新跨秒照样换，
  停留仍按 20 秒走；不影响游戏内

⚠️ 别把 `boardMenuWeek()`（自然周）再接回 `boardRender` —— `checkBoard()` 会拦下来。
长句（千重山那首 129 字）轮换到了照样完整显示、可滚动，不会打省略号。

---

## v1.6.0 · 留言板「人味」文案

维护者觉得玩法提示整块读下来像说明书，举例：
「你可以在 6 个学期都开局，不过终点都会是初三下册哦。」

`js/00d-board.js` 的 `BOARD_TIPS` 现在 **54 条**（v1.6.1 精简过）：v1.6.0 曾一度堆到 80 条，
维护者嫌「有点太多了、干句没人味」，于是删掉重复说法、剩下的全改成口语。
当时是：原来 56 条保留，
那条「六个学期都能开局…」按示例改写，另加 **24 条**分四种口气：

| 风格 | 例子 |
|---|---|
| 俏皮 | 寒暑假不占周号，白捡的，别客气。 |
| 吐槽 / 幽默 | 笔没水了还硬写，卷子上只会多一个墨团。 |
| 同学口吻 · 短促 | 铃响前那五分钟，走廊最吵。 |
| 反问 / 留白 | 三年一百二十周，你打算怎么花。 |

**加句子的规矩没变**（模板 22）：每行尾逗号、别用英文双引号、
≤42 字、别写 HTML。`check-content.js` 会拦 AI 味套话、恋爱类静态禁词和重复句。
**当前**文案池 **132 句**（54 提示 + 72 诗句 + 6 同学投稿），够 120 周不重复；
主菜单一轮不重复的步数自动跟着句子数变，不用改逻辑。
`check-content.js` 会拦两件事：总数掉到 120 以下、提示又堆回 60 条以上。

---

## 消息栏第二封信 · 投稿号召（开发部亲自写的）

`js/00c-messages.js` 的 `MESSAGES` 数组里是 `msg-002`，日期 `2026-11-30`
（维护者写的「2026.11.30」，列表统一用 `YYYY-MM-DD`）、`pin: true`，排在第一封上面。
**2026-11-30 晚维护者重写过一次**，现在标题是「泥嚎，我们需要你的投稿」，
正文四段逐字照抄，只按语义分段：

- 开头「泥嚎！……上次那篇AI味已经溢出屏幕了吧？」
- 「……你们应该不难发现里面**有同学的签名与留言**。」← 上一版漏成「里面。」，这次补齐
- 投稿范围（事件 / 背景音乐 / 创意 / 同学个性留言签名 / 所有文本内容）
- 投稿邮箱 **`HTZX-TowerCode@163.com`**

⚠️ 别润色这封信，也别把 `泥嚎` 改回「你好」、把 `AI味已经溢出屏幕了吧` 改成书面语 ——
那正是维护者要的「不是 AI 写的」感觉。改 `id` 会让所有人重新看到未读红点；
现在保留 `msg-002`，已读状态不重置，但点开就是新文案。
`check-content.js` 会查标题、开头、邮箱、那半句漏字，以及不许残留旧版「你嚎」。

删消息照旧：整块删掉即可，已读记录会自动清理。

---

## v1.6.2 · 存档改成「按槽位」导入导出

维护者纠正：不是「主菜单一个面板导出三槽」，而是**每个存档槽位都能单独导入导出，入口就在槽位卡片上**。

| 位置 | 做什么 |
|---|---|
| 有档槽位 | `📤 导出` / `📥 导入`，另有原来的继续 / 重开 / 删除 |
| **空槽** | `📥 导入`（换设备、清缓存后正是从空槽把档放回来）+ 新开存档 |
| 更新版本只读档 | 只给 `📤 导出` 和删除，**不给导入**，不许绕过只读保护 |
| 主菜单「📤 整份备份」 | 保留，一次导出 / 导入三个槽，旧备份不作废 |

- 单槽文字开头 `HTZX-SAVE-1S`，只含那一个槽；整份是 `HTZX-SAVE-1`。
- 单槽文字里所有行写 `slot=0`，导入时**整体重映射到目标槽** —— 1 号槽导出的文字粘到 3 号槽也能用，不挑编号。
- 导入只改 `loadSaves()[slot]` 一个下标，别的两槽原样写回。
- 容错照旧：逐行 CRC、关键字段冗余行、口令自动回退；删掉 `name` 主行也能靠冗余行把姓名救回来。
- 整份文字粘进单槽会**明确拒绝并给指引**，不猜玩家想导到哪个槽（猜错会覆盖错槽）。
- 覆盖已有档先弹确认；下载文件名带槽位号与姓名，例如 `红塔中学存档_槽位1_点击甲_20261130.txt`。

代码都在 `js/18c-save-text.js` 的「v1.6.2」段，槽位按钮在 `js/17-ui.js` 的 `renderSlots()`。
`check-content.js` 会查三个分支的按钮、单槽 magic、以及「单槽导入不许退化成整份覆盖」。

---

## v1.6.3 · 导入不再依赖换行（真实事故修复）

维护者 2026-11-30 反馈「导入不了 `HTZX-SAVE-1S`」，并贴了一段实际存档文字。
复现结论：**数据本身完全没问题**（还原换行后 65/65 行全通过、姓名「无名氏」、第 1 周），
问题在于**换行被压成空格**——复制到备忘录 / 微信 / 聊天框再复制回来时很常见。
旧版要求 `lines[0].trim() === "HTZX-SAVE-1S"`，一压平就整段判失败。
导出注释里偏偏写着「每行独立」，挺讽刺的。

### 现在怎么读

`js/18c-save-text.js` 新增 `stRows(text)`：**按数据行自身的标记切，不按 `\n` 切**。

- 每行固定 `M|槽号|crc|b64` 或 `F|槽号|key|crc|b64`；crc 是 8 位 hex，b64 只含 `A-Za-z0-9-_`
- 注释行、空行、BOM、`\r\n`、多余空白、聊天引用符 `>`、转发时间戳，全部自动忽略
- magic 只要求出现在**第一行数据之前**，用来分辨单槽 (`HTZX-SAVE-1S`) / 整份 (`HTZX-SAVE-1`)
- 已实测：压平、全角空格压平、顿号压平、`> ` 引用前缀、时间戳前缀、注释混行、删 10 行、改坏 3 行，全都能导

**两个解析器都走 `stRows()`**：`stParseText()`（整份）与 `stParseSlotText()`（单槽）。
`check-content.js` 会拦「谁又把 `split(/\r?\n/)` 或 `lines[0]` 加回来」。

### 顺手理顺的两处

1. **整份面板加了「📥 单槽版放进：槽位 1 / 2 / 3」**。玩家习惯性把单槽文字粘进主菜单那个面板时，
   不再只弹一句「开头不是…」，而是能直接选一个槽放进去，只动那一个槽。
   点「整份导入」遇到单槽文字会给明确指引，不猜槽（猜错会覆盖错槽）。
2. **覆盖确认不用原生 `confirm()` 了**。微信 / 部分 webview 会吞掉它或默认返回 false，
   玩家会以为「点了导入没反应」。现在第一次点把按钮改成「⚠️ 再点一次确认覆盖」+ 红字提示，
   20 秒内再点才写盘；同一次弹窗确认过一次就够（改口令重试不再反复拦），重开弹窗才重置。

### 给玩家写指引时别再写

- ❌ 「开头不是 HTZX-SAVE-1S，确认把整段文字都复制进来了」（没说怎么办）
- ✅ 「没找到开头那行 → 把导出的整段文字重新复制一遍，第一行也要带上，或直接选 .txt 文件」
- ❌ 「每行独立」（暗示换行必须在）
- ✅ 「换行被聊天软件吃掉、变成一整段也没关系，整段粘回来照样能读」

模板 23 已同步。

---

## v1.6.4 · 存档导入「一次点击，粘哪儿都能进」

玩家原话：「导入不了 HTZX-SAVE-1S」，附了一整段**换行被压成空格**的导出文字。
拿那段原文一测，解析层其实 `65 行零坏行` —— 问题**不在解析**，在 UI：

| 旧毛病 | 现在 |
|---|---|
| 覆盖已有档要「同一个按钮点两次」，第一次只出一行红字，玩家以为没反应 | **点一次就导入**，弹窗顶部红条写明会覆盖谁，导完弹一个看得见的结果窗 |
| 单槽文字粘进「整份备份」面板，点「整份导入」被直接拒绝 | 主按钮改「📥 一键导入（自动认格式）」，单槽文字自动放进第一个空槽 |
| 整份导入 `writeSaves(三槽数组)`，把备份里没有的槽清成 null | `stSmartImport()` 只写文字里真正有的槽，后来新开的档不会被抹掉 |
| 转发时把开头 `HTZX-SAVE-1S` 那行弄丢就导不了 | 不强制 magic，只要有 `M|` / `F|` 数据行就读 |

统一入口 `stSmartImport(text, pass, preferSlot, opts)`，在 `js/18c-save-text.js` 的 v1.6.4 段：

- `stImportText()`（整份面板）→ `preferSlot=null`，自动认格式
- `stImportSlotText()`（槽位面板）→ `preferSlot=槽号` + `singleOnly:true`，整份多槽文字给明确指引，不猜槽
- 成功后 `stShowResult()` 把当前弹窗换成结果窗，写明放进哪个槽、覆盖了谁、读出几行、跳过几行坏内容

`stParseText()` / `stParseSlotText()` 保留为**严格解析备用**（回归脚本用），玩家入口不再走它们。
复现样本 `tools/fixtures/player-save-flat.txt` 就是玩家贴回来的原文，
`verify_save_import.js` 拿它跑双入口 × 9 种场景 × 五档分辨率，40/40。

改文案时别把「点一次」「自动认格式」「导入成功」这几个词删掉 —— `check-content.js` 会查。
