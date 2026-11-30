/* ==================================================================
 * 内容层 · 留言板（主菜单存档上方 / 游戏内每周行动上方）
 * ------------------------------------------------------------------
 *
 * ★★ 给要改文案的同学：只改这个文件，别的一行都不用动 ★★
 *
 *   【怎么改】
 *     1. 在本地 clone 下来的仓库里，用记事本 / VS Code 打开本文件
 *     2. 在下面三个数组的任意一个里加一行，照着已有行的样子写
 *     3. 保存（Ctrl+S）
 *     4. 刷新网页 —— 新句子立刻出现，不用跑任何命令
 *     5. git commit + push 回 GitHub —— 别人打开也是新的
 *
 *   【为什么是 .js 不是 .md / .txt】
 *     双击 index.html 打开（file:// 协议）时，浏览器不允许页面去读
 *     旁边的 .md / .json / .txt（会被 CORS 拦掉）。只有 <script src>
 *     加载的 .js 能直接读。这个文件在 index.html 里有一行引用，
 *     所以改的是「原码」，不是任何生成物 —— 传回 GitHub 就生效。
 *
 *   【两种写法，随便挑】
 *     "一句话。"                              纯文本，最省事
 *     {t: "一句话", by: "出处 / 签名"}        要标出处或署名时用这个
 *
 *     中文引号、破折号、书名号都能直接用；别写 HTML 标签。
 *     一行一条，**每行末尾都加英文逗号 ,（最后一行也加）** —— 这样往下接新行不会写坏文件。
 *     别用英文双引号包住句子里再出现英文双引号，会截断。
 *
 *   【三块内容】
 *     BOARD_TIPS      玩法提示与介绍（下面已有一批）
 *     BOARD_QUOTES    诗句 / 短文案，引用必须标出处（下面已有一批）
 *     BOARD_CLASSMATE 同学投稿，可留签名 —— 现有 6 条
 *                     （含长诗），继续往下加就行
 *
 *   【两套节奏 · v1.5.9】
 *     · 主菜单：**每 20 秒自动换一句，刷新页面也换一句**（维护者要求）。
 *       按固定步长走确定性洗牌，一轮（= 句子总数）内不重复，不会乱跳。
 *       想改间隔就改下面的 BOARD_MENU_MS。
 *     · 游戏内：仍是 **一周一句**，按 S.week 走；读档、刷新都不变。
 *       同学投稿单独一路：**每五周必定出现至少一次**，窗口内哪一周出
 *       由存档种子决定，不同存档错开；6 条投稿依次轮转。
 *     想让句子更多，直接往数组里加就行，不用改任何逻辑。
 *     长句（超过 42 字）会完整显示、可滚动看完，不会打省略号。
 *
 *   【单文件版 game.html】
 *     那是发给老师审核的打包快照，改完本文件后跑一次
 *       node tools/make-single.js
 *     才会同步。仓库主入口 index.html 不需要这一步。
 *
 * 维护等级：内容层（表格随便改）/ 下面的函数别乱动
 * ================================================================== */

    /* ------------------------------------------------------------------
     * 一 · 玩法提示与介绍
     * 写得像写在黑板角上的字：短、具体、不总结、不升华。
     * v1.6.0 又添了一批更有人味的：俏皮、吐槽、同学口吻、反问，
     * 同一件事换个说法，别整块读下来像说明书
     * ------------------------------------------------------------------ */
    const BOARD_TIPS = [
      /* v1.6.1 · 老版那些说明书写法的，要么删、要么改口。
       * 同一个机制只留一句，别连着几周都在讲同一件事。 */
      "你可以在 6 个学期都开局，不过终点都会是初三下册哦。",
      "寒暑假不占周号，白捡的，别客气。",
      "三年一百二十周，你打算怎么花。",
      "从初二下开局，得先填生地成绩哦。",
      "生地会考在初二下期末，考完这两科就锁死啦。",
      "实验操作第一次认真做，当场就能拿满十分。",
      "语文过了 87，再往上像是爬坡，还带风的那种。",
      "做题能选科目，一次一到五道，随你。",
      "初一没有物理化学，别翻了。",
      "上午念书，下午找人说话，就这么排。",
      "周末排过一次表，下周直接沿用，懒人福音。",
      "周末四段全排学习，你是想把自己排成课表吗。",
      "点「进入下一周」，没用完的时间折成健康。",
      "读档回同一周，剩下的时间还在，不会清零。",
      "地狱难度心态掉到 20 以下，学习那几个按钮就锁了。",
      "真实模式没数字，看条长短，凭感觉过。",
      "选完就有回话，解锁天赋和成就一块儿弹出来。",
      "压力攒高了会连着出事。",
      "考完试别急着走，家长看完成绩单才决定给不给零花钱。",
      "要零花钱不花时间；亲情不到一百，一周只准问一次哦。",
      "钱不会变负，最多就是买不了而已嘛。",
      "假期钱够就出门，省内两站，全国三站。",
      "钱不够买满两站也没事，去一站就能出发。",
      "月考成就当场解锁，不用等下周。",
      "社团一年抢一次，不想换就选续留。",
      "周三下午，点名册上记得划掉自己。",
      "体艺节初一少年，初二行者，初三星辰大海。",
      "两个犯冲的天赋不会同时到手，会折成悟性。",
      "正面天赋久不练会退化，负面的能破茧消掉。",
      "成就和天赋图鉴都在顶栏，漏了哪些自己翻。",
      "旧存档直接读，文具袋会给你补上。",
      "主题随便换，存档又不会生气。",
      "四季主题跟着月份变色，夏转秋那一段最好看。",
      "消息红点就是没读，点开就记住啦。",
      "主菜单也能摆一局五子棋，不记进任何存档。",
      "横着拿手机也行，棋盘照样是方的。",
      "音乐能导入自己的歌，音量会记住。",

      /* 文具与书 */
      "只有笔和橡皮占格子，别的放心塞。",
      "铅笔得配橡皮，不然做题那栏还是灰的。",
      "笔快没水了就去小卖部，一支碳素笔十二块。",
      "笔没水了还硬写，卷子上只会多一个墨团。",
      "橡皮越擦越小，等它没了才想起来买，晚啦。",
      "抽屉里那支没墨的笔，真的该扔了。",
      "笔报废会弹一下，买支新的就亮了呀。",
      "米线要趁热，笔也得趁早买。",
      "别问我怎么知道的，上周刚栽过。",
      "文具袋拉链一坏就散落，东西容易丢，念书也慢。",
      "事件里写「笔丢了」，文具袋里就真少一支。",
      "书读完还能再翻，又不收你第二次钱。",
      "一个存档里，同一种书只留一本哦。",
      "借来的书到周自己会回去，别替它操心。",

      /* 短句 · 走廊里的声音 */
      "铃响前那五分钟，走廊最吵。",
      "考砸那天，先歇一会儿再翻书？",
      "心情差的时候硬学，字看得进去吗。",
    ];

    /* ------------------------------------------------------------------
     * 二 · 诗句与短文案
     * by 写作者 + 篇名；民谚 / 古联标成「古联」「民谚」，不硬安作者
     * 有意掺了闲适、写景、送别，不全是鸡血
     * ------------------------------------------------------------------ */
    const BOARD_QUOTES = [
      {t: "长风破浪会有时，直挂云帆济沧海", by: "李白《行路难》"},
      {t: "会当凌绝顶，一览众山小", by: "杜甫《望岳》"},
      {t: "不畏浮云遮望眼，自缘身在最高层", by: "王安石《登飞来峰》"},
      {t: "欲穷千里目，更上一层楼", by: "王之涣《登鹳雀楼》"},
      {t: "大鹏一日同风起，扶摇直上九万里", by: "李白《上李邕》"},
      {t: "鹏北海，凤朝阳。又携书剑路茫茫", by: "辛弃疾《鹧鸪天·送廓之秋试》"},
      {t: "希君生羽翼，一化北溟鱼", by: "李白《江夏使君叔席上赠史郎中》"},
      {t: "春风得意马蹄疾，一日看尽长安花", by: "孟郊《登科后》"},
      {t: "一鸣从此始，相望青云端", by: "刘禹锡《送韦秀才道冲赴制举》"},
      {t: "莫等闲，白了少年头，空悲切", by: "岳飞《满江红》"},
      {t: "千淘万漉虽辛苦，吹尽狂沙始到金", by: "刘禹锡《浪淘沙》"},
      {t: "沉舟侧畔千帆过，病树前头万木春", by: "刘禹锡《酬乐天扬州初逢席上见赠》"},
      {t: "山重水复疑无路，柳暗花明又一村", by: "陆游《游山西村》"},
      {t: "天生我材必有用", by: "李白《将进酒》"},
      {t: "江山代有才人出，各领风骚数百年", by: "赵翼《论诗》"},
      {t: "我劝天公重抖擞，不拘一格降人才", by: "龚自珍《己亥杂诗》"},
      {t: "落红不是无情物，化作春泥更护花", by: "龚自珍《己亥杂诗》"},
      {t: "路漫漫其修远兮，吾将上下而求索", by: "屈原《离骚》"},
      {t: "少壮不努力，老大徒伤悲", by: "汉乐府《长歌行》"},
      {t: "盛年不重来，一日难再晨", by: "陶渊明《杂诗》"},
      {t: "及时当勉励，岁月不待人", by: "陶渊明《杂诗》"},
      {t: "读书不觉已春深，一寸光阴一寸金", by: "王贞白《白鹿洞二首》"},
      {t: "少年易老学难成，一寸光阴不可轻", by: "朱熹《劝学诗》"},
      {t: "三更灯火五更鸡，正是男儿读书时", by: "颜真卿《劝学诗》"},
      {t: "黑发不知勤学早，白首方悔读书迟", by: "颜真卿《劝学诗》"},
      {t: "明日复明日，明日何其多", by: "文嘉《明日歌》"},
      {t: "我生待明日，万事成蹉跎", by: "文嘉《明日歌》"},
      {t: "业精于勤，荒于嬉", by: "韩愈《进学解》"},
      {t: "书山有路勤为径，学海无涯苦作舟", by: "古联"},
      {t: "读书破万卷，下笔如有神", by: "杜甫《奉赠韦左丞丈二十二韵》"},
      {t: "纸上得来终觉浅，绝知此事要躬行", by: "陆游《冬夜读书示子聿》"},
      {t: "问渠那得清如许？为有源头活水来", by: "朱熹《观书有感》"},
      {t: "不积跬步，无以至千里", by: "荀子《劝学》"},
      {t: "千里之行，始于足下", by: "《老子》"},
      {t: "学而不思则罔，思而不学则殆", by: "《论语·为政》"},
      {t: "温故而知新，可以为师矣", by: "《论语·为政》"},
      {t: "知之者不如好之者，好之者不如乐之者", by: "《论语·雍也》"},
      {t: "三人行，必有我师焉", by: "《论语·述而》"},
      {t: "敏而好学，不耻下问", by: "《论语·公冶长》"},
      {t: "行到水穷处，坐看云起时", by: "王维《终南别业》"},
      {t: "竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生", by: "苏轼《定风波》"},
      {t: "莫听穿林打叶声，何妨吟啸且徐行", by: "苏轼《定风波》"},
      {t: "回首向来萧瑟处，归去，也无风雨也无晴", by: "苏轼《定风波》"},
      {t: "谁道人生无再少？门前流水尚能西", by: "苏轼《浣溪沙》"},
      {t: "采菊东篱下，悠然见南山", by: "陶渊明《饮酒》"},
      {t: "问君何能尔？心远地自偏", by: "陶渊明《饮酒》"},
      {t: "好读书，不求甚解", by: "陶渊明《五柳先生传》"},
      {t: "山光悦鸟性，潭影空人心", by: "常建《题破山寺后禅院》"},
      {t: "等闲识得东风面，万紫千红总是春", by: "朱熹《春日》"},
      {t: "横看成岭侧成峰，远近高低各不同", by: "苏轼《题西林壁》"},
      {t: "不识庐山真面目，只缘身在此山中", by: "苏轼《题西林壁》"},
      {t: "静以修身，俭以养德", by: "诸葛亮《诫子书》"},
      {t: "非淡泊无以明志，非宁静无以致远", by: "诸葛亮《诫子书》"},
      {t: "夫学须静也，才须学也", by: "诸葛亮《诫子书》"},
      {t: "海内存知己，天涯若比邻", by: "王勃《送杜少府之任蜀州》"},
      {t: "莫愁前路无知己，天下谁人不识君", by: "高适《别董大》"},
      {t: "洛阳亲友如相问，一片冰心在玉壶", by: "王昌龄《芙蓉楼送辛渐》"},
      {t: "举头望明月，低头思故乡", by: "李白《静夜思》"},
      {t: "独坐幽篁里，弹琴复长啸", by: "王维《竹里馆》"},
      {t: "空山新雨后，天气晚来秋", by: "王维《山居秋暝》"},
      {t: "明月松间照，清泉石上流", by: "王维《山居秋暝》"},
      {t: "人闲桂花落，夜静春山空", by: "王维《鸟鸣涧》"},
      {t: "春眠不觉晓，处处闻啼鸟", by: "孟浩然《春晓》"},
      {t: "野火烧不尽，春风吹又生", by: "白居易《赋得古原草送别》"},
      {t: "星垂平野阔，月涌大江流", by: "杜甫《旅夜书怀》"},
      {t: "无边落木萧萧下，不尽长江滚滚来", by: "杜甫《登高》"},
      {t: "两个黄鹂鸣翠柳，一行白鹭上青天", by: "杜甫《绝句》"},
      {t: "窗含西岭千秋雪，门泊东吴万里船", by: "杜甫《绝句》"},
      {t: "停车坐爱枫林晚，霜叶红于二月花", by: "杜牧《山行》"},
      {t: "小荷才露尖尖角，早有蜻蜓立上头", by: "杨万里《小池》"},
      {t: "接天莲叶无穷碧，映日荷花别样红", by: "杨万里《晓出净慈寺送林子方》"},
      {t: "一山有四季，十里不同天", by: "云南民谚"},
    ];

    /* ------------------------------------------------------------------
     * 三 · 同学投稿（维护者提供，可继续加）
     * ------------------------------------------------------------------
     * 加的时候照下面这样写一行就行，签名可留可不留：
     *
     *   "晚自习铃响前那五分钟，走廊上全是跑回教室的脚步声。",
     *   {t: "考砸那天，我妈没骂我，给我煮了碗米线。", by: "初三（4）班 · 小林"},
     *   {t: "黑板上没擦干净的那道辅助线，我记了三年。", by: "2027 届 8 班"},
     *
     * 不写 by 就只显示句子；写了 by 就当作签名显示在右下角。
     * 别编同学名字 —— 只放真的有人投来的。
     * ------------------------------------------------------------------ */
    const BOARD_CLASSMATE = [
      {t: "世界灿烂盛大，欢迎回家", by:"《全球高考》"},
      {t: "最好的答卷，是世界安宁，教育的资源，请你普及硝烟的大地，飞啊，请看见黎明，别被折断羽翼",by:"2027届可盼听宁"},
      {t: "春山应当为我惊愕，不只为平生错落，更为我孤身踏雪，未改旧时轮廓。我来时群星正落，去后野草自蓬勃，若你问起平生曲折，山月已替我答过",by:"千重山"},
      {t: "当行囊装上远方的重量，脚步叩响未名的渴望，勇气是暗夜不灭的星光，在风里稳稳地亮，若骤雨打湿单薄的肩膀，请抬头看云层怎样流淌，那被遮住的、更深的明亮，正静静滤过沧桑，不必燃烧成灼人的太阳，把每寸光都照向八方，请做那枚淡泊的月亮，在属于自己的轨道上，圆缺皆成诗行",by:"千重山"},
      {t:"沙漠之狐向你致敬！",by:"2027届张司诺"},
      {t:"一个BUG是BUG，一堆BUG能work",by:"2027届夏毅夫"},
    ];


    /* ==================================================================
     * 下面是不用改的逻辑
     * ================================================================== */

    function boardNorm(x, g) {
      if (typeof x === "string") return {t: x, by: "", _g: g};
      if (x && typeof x === "object") return {t: String(x.t || ""), by: String(x.by || ""), _g: g};
      return null;
    }

    /* 三组按「提示 → 诗句 → 同学」拼起来。
     * 每次取都重新读数组 —— 这样维护者改完文件、刷新页面就能生效，
     * 不需要缓存，也不需要跑 sync-docs / make-single。 */
    function boardAll() {
      const out = [];
      [BOARD_TIPS, BOARD_QUOTES, BOARD_CLASSMATE].forEach((list, g) => {
        (Array.isArray(list) ? list : []).forEach(x => {
          const it = boardNorm(x, g);
          if (it && it.t.trim()) out.push(it);
        });
      });
      return out;
    }

    /* 32 位整数哈希：同一个种子永远得到同一个结果 */
    function boardHash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    }

    /* 确定性洗牌：Fisher-Yates，随机源完全由 seed 决定。
     * 不用浏览器自带的随机数 —— 否则刷新页面 / 读档句子就变了。 */
    function boardDeck(n, seed) {
      const a = Array.from({length: n}, (_, i) => i);
      let s = (seed >>> 0) || 1;
      const next = () => {
        s ^= s << 13; s >>>= 0;
        s ^= s >>> 17;
        s ^= s << 5;  s >>>= 0;
        return s / 4294967296;
      };
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }

    /* 第 week 周取哪一句。
     *
     * v1.5.7（维护者要求）：**每五周至少出现一次同学留言**。
     * 把周切成 5 周一段的窗口，窗口内哪一周出同学句由种子决定
     * （不同存档位置错开，不是永远卡在第 1 周）。其余 4 周只从
     * 非同学池里洗牌，一轮内不重复；同学句自己也按窗口轮转，
     * 5 条投稿会依次出现，不会连着五周都是同一条。
     *
     * 两个池分开洗，互不干扰：加/删同学投稿不会打乱提示与诗句的顺序。
     * 没有同学投稿时自動退回原来的整池洗牌（BOARD_CLASSMATE 曾长期留空）。 */
    function boardPick(lines, seed, week) {
      const n = lines.length;
      if (!n) return {t: "", by: ""};
      const w = Math.max(0, Math.floor(week || 0));
      const mates = lines.filter(x => x._g === 2);
      if (mates.length) {
        const win = Math.floor(w / 5);
        const anchor = boardHash(String(seed) + "|mate-anchor|" + win) % 5;
        if (w % 5 === anchor) {
          const md = boardDeck(mates.length, boardHash(String(seed) + "|mate-order"));
          return mates[md[win % mates.length]] || mates[0];
        }
        const rest = lines.filter(x => x._g !== 2);
        if (!rest.length) return mates[win % mates.length];
        const round = Math.floor(w / rest.length);
        const deck = boardDeck(rest.length, boardHash(String(seed) + "|rest|" + round));
        return rest[deck[w % rest.length]] || rest[0];
      }
      const round = Math.floor(w / n);
      const deck = boardDeck(n, boardHash(String(seed) + "|" + round));
      return lines[deck[w % n]] || lines[0];
    }

    /* 存档的种子：按槽位 + 姓名 + 起点学期算，写回 S 只是省得每次重算。
     * 这是「可选字段」，旧档没有会自动补，也不用升 SAVE_VER ——
     * 存档序列化是白名单，读档后重算结果完全一样。 */
    function boardSeed() {
      if (typeof S === "undefined" || !S) return 0;
      if (Number.isFinite(S.boardSeed)) return S.boardSeed >>> 0;
      const slot = (typeof slotCur !== "undefined") ? slotCur : 0;
      const s = boardHash([S.name || "", slot, S.term || 0, S.gender || ""].join("|"));
      S.boardSeed = s;
      return s;
    }

    /* ------------------------------------------------------------------
     * v1.5.9 · 主菜单「过段时间 / 刷新」自动换一句
     * ------------------------------------------------------------------
     * 口径：主菜单停留时每 BOARD_MENU_MS 换一句；刷新页面也换一句。
     * **游戏内不受影响** —— 仍按 S.week 一周一句、读档稳定。
     *
     * 两个独立的推进量相加，得到 step：
     *   · 会话计数：sessionStorage 里每次刷新 +1（同一标签页累计）
     *   · 绝对时间片：每 20 秒 +1（人不动，句子也自己往前走）
     * step 送进 boardPickMenu() 的确定性洗牌，一轮内不重复。
     * 不用 Math.random()：不是乱跳，是按节奏往前走；切后台不算时间片跳跃。
     * ------------------------------------------------------------------ */
    const BOARD_MENU_MS = 20000;              // ★ 想改间隔就改这里（毫秒）
    const BOARD_MENU_SEED = 20261113;
    const BOARD_MENU_SESSION_KEY = "htzx_board_menu_step_v1";
    let BOARD_MENU_SESSION_STEP = 0;

    function boardMenuSessionStep() {
      try {
        if (typeof sessionStorage === "undefined") throw 0;
        let n = Number(sessionStorage.getItem(BOARD_MENU_SESSION_KEY) || "0");
        if (!isFinite(n) || n < 0) n = 0;
        n += 1;
        sessionStorage.setItem(BOARD_MENU_SESSION_KEY, String(n));
        return n;
      } catch (e) {
        /* 微信 / 隐私模式可能禁掉 sessionStorage：秒级时间兜底，
         * 刷新跨秒照样换；实在不行定时器也会推进。 */
        return Math.floor(Date.now() / 1000);
      }
    }

    function boardMenuStep() {
      return BOARD_MENU_SESSION_STEP + Math.floor(Date.now() / BOARD_MENU_MS);
    }

    /* 主菜单专用：整池确定性洗牌，一轮内不重复。
     * 故意**不带**五周窗口保底 —— 那是游戏内机制，主菜单只是随便看看，
     * 别每 5 句就硬插一条同学投稿。 */
    function boardPickMenu(lines, seed, step) {
      const n = lines.length;
      if (!n) return {t: "", by: ""};
      const w = Math.max(0, Math.floor(step || 0));
      const round = Math.floor(w / n);
      const deck = boardDeck(n, boardHash(String(seed) + "|menu|" + round));
      return lines[deck[w % n]] || lines[0];
    }

    /* 旧口径保留供对照 / 兼容，主菜单取句已不再用它 */
    function boardMenuWeek() {
      const d = new Date();
      const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const dow = (t.getDay() + 6) % 7;
      t.setDate(t.getDate() - dow + 3);
      const y = t.getFullYear();
      const first = new Date(y, 0, 4);
      const fdow = (first.getDay() + 6) % 7;
      first.setDate(first.getDate() - fdow + 3);
      return y * 100 + 1 + Math.round((t - first) / (7 * 86400000));
    }

    function boardEsc(s) {
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    /* 上次渲染的 key：renderHUD 会被频繁调用，内容没变就不动 DOM。
     * 签名只取三组的长度 + 首尾两句，不构造 128 个对象 ——
     * renderHUD 每次都跑，这里必须便宜（性能红线）。
     * 维护者改了文案（数量或首尾句变了）也会让签名变，同页热改照样生效。 */
    let BOARD_LAST_KEY = "";
    function boardSig() {
      const t = BOARD_TIPS, q = BOARD_QUOTES, m = BOARD_CLASSMATE;
      const first = x => (typeof x === "string") ? x : ((x && x.t) || "");
      return [t.length, q.length, m.length, first(t[0]), first(t[t.length - 1]),
              first(q[0]), first(q[q.length - 1]), first(m[0]), first(m[m.length - 1])].join("|");
    }

    function boardRender(force) {
      const menu = document.getElementById("boardBarMenu");
      const game = document.getElementById("boardBarGame");
      if (!menu && !game) return;

      const startHidden = document.getElementById("startScreen");
      const onMenu = !!(startHidden && !startHidden.classList.contains("hidden"));
      const seed = onMenu ? BOARD_MENU_SEED : boardSeed();
      /* 主菜单 = 时间片 + 刷新次数；游戏内 = 周数 */
      const menuStep = onMenu ? boardMenuStep() : 0;
      const pos = onMenu ? menuStep : ((typeof S !== "undefined" && S) ? S.week : 0);
      const key = [onMenu ? "m" : "g", seed, pos, boardSig()].join("|");
      if (!force && key === BOARD_LAST_KEY) return;   // 没到下一句就不重绘
      BOARD_LAST_KEY = key;

      const lines = boardAll();
      const it = onMenu
        ? boardPickMenu(lines, seed, menuStep)
        : boardPick(lines, seed, pos);
      /* 长诗（千重山那几首）一个字都不截：整条板允许变高，
       * 超长时正文区自己可滚动 —— 内容完整，只是要拖一下看完。 */
      const long = it.t.length > 42;
      const cls = "board-bar" + (long ? " board-long" : "");
      const tag = long ? "📌 留言板 · 长句可滚动" : "📌 留言板";
      const html = '<span class="board-tag">' + tag + '</span>' +
        '<span class="board-text">' + boardEsc(it.t) + '</span>' +
        (it.by ? '<span class="board-by">' + boardEsc(it.by) + '</span>' : "");
      if (menu) {menu.className = cls; menu.innerHTML = html;}
      if (game) {game.className = cls; game.innerHTML = html;}
    }

    /* ------------------------------------------------------------------
     * 主菜单自动轮换：每 2 秒检查一次时间片，变了才重绘（key 去重兜底）。
     * 只在主菜单可见时跑；进游戏 / 切后台都直接返回，零开销。
     * 没有任何 CSS 动画 —— 换句就是换文本，守住性能红线。
     * ------------------------------------------------------------------ */
    if (typeof window !== "undefined" && typeof document !== "undefined") {
      BOARD_MENU_SESSION_STEP = boardMenuSessionStep();
      setInterval(() => {
        try {
          if (document.hidden) return;
          const scr = document.getElementById("startScreen");
          if (!scr || scr.classList.contains("hidden")) return;
          boardRender();
        } catch (e) {}
      }, 2000);
    }
