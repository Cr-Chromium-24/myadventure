// 野外调查 · 七境手札。坐标和故事由固定种子确定，存档只记录每处最后选了哪一项。
(function (global) {
    'use strict';
    const A = ExpAtlas;
    const has = (obj, id) => Object.prototype.hasOwnProperty.call(obj, id);
    const pages = {
        plain:  ['草浪里的刻度', '先遣队出发时没带尺子，于是轮流走一百步，把最矮那个人的步幅定成一格。她后来成了领队。'],
        forest: ['树的回信', '领队给沿路的树系上布条。第二年春天，林子里多了许多小小的布窝，一只只新鸟从里面探出头来。'],
        ridge:  ['回声点名', '山口起雾，谁也看不清前面的同伴。每隔十步，最后一人就从队尾报数。有人总会多报一声，算上那条狗。'],
        river:  ['旧桥的去向', '暴雨拆走了桥。测绘员在下游找了三天，最后在一户人家的房顶上，认出了自己刻过名字的桥板。'],
        marsh:  ['苇荡灯火', '过沼泽时，领队把灯留在了最深的水洼边。她说，地图上可以画个叉，可走夜路的人更想看见光。'],
        snow:   ['一线炊烟', '雪盖住了界桩。那天大家隔着山谷看见一缕炊烟，第一次在地图上写下了“家”这个字。'],
        waste:  ['最后一张图', '交图那天，领队把空白的背面朝上。她说，要给后来的人留个地方，把我们没走过的路也画上去。']
    };
    const terrainIds = Object.keys(pages);

    // 共用行动价格，每处发现另写情境和两种结局。一项至少可徒手完成。
    function action(name, desc, ps, hours, give = {}, need = {}) {
        Object.freeze(need);
        Object.freeze(give);
        return result => Object.freeze({name, desc, need, ps, hours, give, result});
    }
    const watch = action('静静观察', '等周围安静下来，记下动静。', 1, 0.5);
    const trace = action('追踪痕迹', '沿着旧痕走一圈，补全记录。', 3, 0.75);
    const draw = action('画幅速写', '把眼前的细节收进手札。', 2, 0.25);
    const listen = action('侧耳细听', '分辨风声里夹杂的响动。', 1, 0.25);
    const lift = action('翻找碎石', '移开浮土，拣出石块和夹在其中的硝石。', 5, 1, {stone: 2, saltpeter: 2});
    const stones = action('翻找碎石', '拣出路标旁边多余的石块。', 5, 1, {stone: 2});
    const wood = action('收拾散木', '挑出没朽坏的木头。', 4, 0.75, {wood: 2});
    const bark = action('剥下树皮', '从倒木上取一块完整的树皮。', 3, 0.5, {bark: 1});
    const herb = action('辨认药草', '在背阴处找一株熟悉的药草。', 2, 0.75, {herb: 1});
    const berries = action('摘取浆果', '绕到枝叶后，够一够熟透的果实。', 4, 0.75, {fruit: 2});
    const seeds = action('收集种子', '轻敲草穗，留种带回去。', 3, 0.5, {seed: 2});
    const water = action('接取清水', '沿着水痕找到干净的源头。', 4, 1, {water: 1});
    const rinse = action('冲洗石面', '用随身的水洗去泥垢，收好刻石。', 2, 0.5, {stone: 2}, {water: 1});
    const bird = action('撒种引鸟', '用一点种子引路，跟着鸟找果子。', 2, 0.5, {fruit: 2}, {seed: 1});
    const decoy = action('放下浆果', '把小家伙引开，再取它身旁的药草。', 1, 0.5, {herb: 1}, {fruit: 1});
    const prop = action('支起木杆', '撑住缺口，取出背后的存水。', 2, 0.5, {water: 2}, {wood: 1});
    const float = action('放树皮船', '沿着小船漂去的方向寻找漂木。', 2, 0.75, {wood: 2}, {bark: 1});
    const thaw = action('引火融雪', '用一块木头生火，化雪装水。', 2, 0.75, {water: 2}, {wood: 1});
    const dig = action('挖开积雪', '刨到雪下的枯枝层。', 5, 1, {wood: 2});
    const rub = action('拓印图案', '用纸压出旧图案，取一小块印石。', 1, 0.5, {stone: 1}, {paper: 1});

    // 每种地貌按从北到南、从西到东的分区顺序编排。
    const stories = {
        plain: [
            ['风铃草坡', '一阵铃响从草根滚向坡顶。', listen('原来干果壳里藏着一把小铃铛。'), seeds('最后一声铃响落进了口袋。')],
            ['歪嘴稻草人', '一只麻雀正往草人的嘴里塞东西。', watch('它把去年掉的半截胡子还了回来。'), bird('麻雀跳上低枝，对着一簇浆果歪了歪头。')],
            ['翻倒的跷跷板', '两块朽木架在石头上，背面刻着身高。', draw('最矮的一道旁边写着“以后由我带路”。'), wood('两端都轻了，石头终于歇了下来。')],
            ['半圈篱笆', '围栏只有半圈，浆果却都长在圈外。', berries('摘完才看见木牌上写着“自己拿”。'), seeds('草穗落进掌心，篱笆里露出一排旧脚印。')],
            ['草叶上的墨点', '草叶上留着几滴墨水，旁边有只打翻的砚台。', trace('黑脚印通向一个鼠洞，测绘员的墨水大盗落网了。'), rinse('砚台底下刻着一格歪歪扭扭的小地图。')],
            ['空马厩', '饮水槽已经干涸，马蹄印里冒出嫩芽。', herb('马蹄的凹坑正好遮住午后的阳光。'), wood('槽板已经松了，你捡起掉在外面的两块。')],
            ['会走的路牌', '路牌上的箭头正缓慢转向，四下却没有风。', watch('一只蜗牛爬过转轴。你在地图旁画了个问号。'), wood('箭头停在一堆散木前。你捡起两根，路牌又开始转了。')],
            ['草海白帆', '一块白布在草浪上时隐时现。', trace('一条小狗正拖着晾衣绳散步。'), seeds('白布扫过草穗，把种子抖进了你的靴子。')],
            ['百步桩', '两根木桩中间，草上踩出几条长短不同的小路。', trace('你走了一百零三步，矮三步也算及格。'), herb('最短的那条路旁有一行小小的药草。')],
            ['长耳乘客', '一只兔子坐在药草旁，盯着废车站的远方。', draw('时刻表上唯一的车次是“等草长高”。'), decoy('乘客换到了浆果旁的特等座。')],
            ['纸鸢尾巴', '断线风筝挂在灌木上，尾巴垂到果枝边。', berries('摘果时顺手松了线，风筝又飞了一小段。'), bird('鸟群把风筝当成了会飞的餐桌。')],
            ['浅草旧井', '歪斜的井盖压住了泉口，水从石缝里渗出。', water('你在草丛里找到了细细的泉眼。'), prop('木杆卡住井沿，水声终于清脆起来。')],
            ['石头羊群', '一群白石头沿草坡排队，只有一只面朝你。', draw('它是牧羊犬。耳朵是两片灰色的石屑。'), lift('羊群脚下堆满当年雕刻时留下的边角料。')],
            ['归雁落脚处', '数不清的脚印围成巨大的箭头。', watch('最后一只雁落地，把箭头踩成了一棵树。'), seeds('草穗间夹着一根发亮的灰羽。')]
        ],
        forest: [
            ['空心哨树', '一段倒木上钻了五个整齐的小孔。', listen('风从第五个孔穿过时，惊醒了树洞里的松鼠。'), bark('树皮下有一行字，“别吹第五个孔”。')],
            ['蓝线鸟窝', '窝边系着褪色的蓝布条，像旧日的路标。', draw('图上多了一条通往树梢的岔路。'), bird('两只雏鸟探头时，亲鸟正落在一簇浆果上。')],
            ['蘑菇小径', '蘑菇从树桩排到另一棵树的阴影里。', trace('小径下方横着一整棵埋在土里的树。'), herb('蘑菇丛尽头的嫩芽是熟悉的药草。')],
            ['树根隧道', '一只刺猬正把干叶往药草旁边推。', watch('它把最后一片叶子盖在鼻尖上，睡着了。'), decoy('一颗浆果让它暂缓了今天的装修计划。')],
            ['一圈春天', '断树的年轮间有一道特别宽的缝。', bark('树皮里还卡着当年的半枚木牌。'), wood('两段干枝一碰，掉出了一把陈年的松针。')],
            ['林间漏斗', '几片巨大的叶子把露水送往同一个方向。', water('叶尖下正好搁着一只旧水杯。'), draw('你记下了不用绳子也能接水的办法。')],
            ['红鼻子树桩', '一颗红果子卡在树桩的两处节眼中间。', berries('树桩失去了鼻子，一旁又冒出两颗红果。'), bird('鸟儿嫌弃地绕过树桩，飞向更甜的果丛。')],
            ['失踪的桥板', '一段木板高高架在树杈上，下面没有河。', trace('树干上的旧水线离你头顶还有两尺。'), wood('掉落的木料上留着模糊的水纹。')],
            ['树洞邮局', '一截倒木里塞着卷成筒的树叶。', draw('每封信都写着同一个地址，“有阳光的地方”。'), bark('一封卷起来的信顺势滑了出来，上面画着太阳。')],
            ['背阴苗圃', '散落的药草被一只野兔守得严严实实。', herb('你在兔子看不见的树影里找到另一株。'), decoy('它叼走浆果，留下一个形状规整的小土坑。')],
            ['双生树', '两截老树根之间，细细的泉水正往外冒。', water('入口的水沁凉，树影在杯底晃了两下。'), prop('根须被撑开，水从空隙里涌了出来。')],
            ['夜行者的棋盘', '扁石上刻着格线，松果和石子分列两边。', watch('一只松鼠搬走所有松果，宣布石子获胜。'), rub('拓印上多了一只踩过棋局的小爪印。')]
        ],
        ridge: [
            ['歪斜界碑', '一行小字正被崩落的石屑埋住。', lift('石碑末尾写着“此处多落石”。'), rinse('水顺着旧刻痕画出了一座山的侧影。')],
            ['逆风坡', '云向东去，崖上的草却一齐向西倒。', watch('风在崖壁前打了个转，又推着云往前走。'), herb('迎风处的草贴地生长，一摸便闻到药香。')],
            ['哑巴山口', '大声喊话毫无回应，一颗石子落地却响了三遍。', listen('最远的回声迟了整整两次呼吸。'), lift('你收起扁石，免得别人把这里当作三条路。')],
            ['盘羊驿道', '凸起的岩石上连续印着蹄形的浅坑。', trace('最后两个坑在你头顶。会爬山真好。'), rinse('冲掉泥巴才发现，小蹄印里还有更小的蹄印。')],
            ['山腹滴钟', '水滴敲打石碗，一下一下，像有人报时。', water('你装满水，山腹的钟停了半刻。'), listen('第十二下总会分成两滴，难怪这里的钟走得快。')],
            ['三角影子', '峭壁投下一块笔直的三角形阴影。', draw('阴影的尖角正好落在石壁上的刻度边。'), rub('石片标的不是时辰，而是离下一场雪还有几天。')],
            ['崖边小园', '一只小兽趴在药草旁，仔细舔着爪子。', herb('你绕到石背，留下一半叶片让它来年再长。'), decoy('它抱着浆果下了坡，再没回头。')],
            ['石头路标', '叠石顶端压着一片树叶，叶尖朝向山下。', draw('背面刻着“别怕，山下有灯”。你也画了一盏。'), stones('你拣了两块多余的石料，把歪倒的路标扶正。')],
            ['木梯尽头', '残梯的最后一级和一棵树平齐。', trace('树梢还有一段更细的梯子，给松鼠用正好。'), wood('旧梯脚边的两根横木还很结实。')],
            ['沉睡的石鲸', '山腰的巨石像搁浅的鲸，背上长着草。', seeds('风吹起草籽，像鲸背喷出的水花。'), draw('你在鲸尾添了几道浪，它就游回了海里。')]
        ],
        river: [
            ['倒漂的叶片', '落叶贴着河岸逆流而上。', watch('一尾小鱼正躲在叶影下顶着它游。'), float('树皮船绕回原处，撞上两段搁浅的漂木。')],
            ['石上的鱼群', '浅水里有几条从不摆尾的鱼。', lift('石板上留下了鱼骨的印子，真鱼早就走远了。'), rinse('鱼儿竟是刻在石头上的，每条嘴里都衔着一颗星。')],
            ['沙洲脚印', '一串赤脚印停在河心的一小片沙地上。', trace('脚印旁还藏着一双蹼印。又是谁穿错了鞋？'), water('沙洲上游有一股不起泥沙的清泉。')],
            ['木筏坟场', '几条旧筏子卡在石缝里，绳子已经散了。', wood('最干的两块木板上留着半个船名。'), float('小船钻进了筏底，你在那里找到了另一半船名。')],
            ['浅滩石门', '一块石头堵在泉眼前，只留下一指宽的缝。', water('水流很小，够装一壶。'), prop('撑开石门，清泉从下方分成两股。')],
            ['最后的渡费', '卵石堆旁立着一根刻满横线的船桩。', draw('最后一条横线下面画着一条欢快的小狗。'), lift('渡费原来是块小石子。你把旧船桩重新垫稳了。')]
        ],
        marsh: [
            ['白鹭脚店', '一片高地上，白鹭们排队站在旧木桩上。', watch('轮到最后一只时，第一只已经飞回来排队了。'), seeds('高草抖落了种子，鸟儿们齐刷刷转过头。')],
            ['倒下的提灯', '一盏熄灭的灯躺在药草丛里，旁边卧着一只田鼠。', herb('提灯下的药草没有被泥浆浸坏。'), decoy('田鼠钻回灯罩，原来那是它的家。')],
            ['芦苇哨兵', '插在泥里的空心苇管正轮流冒泡。', listen('呱，呱呱。哨兵换班，青蛙开始点名。'), draw('苇管下方连着一排小洞，恰好勾出水道的轮廓。')],
            ['漂走的院子', '一排篱笆带着半扇门在水面上缓慢移动。', wood('门框留下两块松动的木板，院子继续赶路。'), float('树皮船被篱笆拦下，做了院子的新门牌。')],
            ['浮岛菜园', '开满小白花的草垛正挤在一块。', seeds('草籽落下时，浮岛也跟着晃了一晃。'), herb('岛上的草根织得很密，像一张会生长的网。')],
            ['不会熄的灯', '水草深处，一簇绿光忽明忽暗。', watch('萤火虫停在一排小木桩上，照出了一条栈道。'), trace('栈道尽头有块牌子，“走夜路的朋友请轻点”。')]
        ],
        snow: [
            ['雪里的门把手', '雪面上伸出半个铜把手，底下传来细细的风声。', dig('门早就不在了，门框还留下两截好木头。'), listen('风穿过了锁孔，像在说“请进”。')],
            ['冰窗花', '一片冰壳里冻着完整的花瓣。', draw('花有六瓣，冰花也是。'), thaw('雪在火旁化成了水，花瓣安静地浮在上面。')],
            ['雪兔转盘', '一圈兔子脚印绕得规规矩矩。', trace('原来有两只兔子，一直踩着彼此的脚印。'), dig('你挖到一截枯枝。兔子们在这儿磨过牙。')],
            ['向北的石针', '风把石柱磨得一边薄一边厚。', lift('背风处的碎石全朝着同一个方向。'), rub('纸上密密的细线记着一整冬的风。')],
            ['布满针眼的雪', '冰面有许多针尖大的小孔，排成七列。', watch('一只鸟走过来检查了自己的脚印。'), thaw('针孔化开，几颗小气泡争先恐后钻出冰面。')],
            ['倾斜的烟囱', '一截烟囱从积雪里探出头，口沿留着黑灰。', dig('下面还有一小堆码好的木柴。你给后来人留了大半。'), draw('你给烟囱补上一缕炊烟，这地方立刻暖和了些。')],
            ['冰下驼铃', '冰层深处传来叮的一声。', listen('冰柱下方空了一截，风一吹就碰响冰壁。'), thaw('火光照亮了几排冰柱，好像一串透明的铃。')],
            ['雪塑守望者', '雪人披着厚霜，手里的树枝指向天边。', trace('雪人背后有一行小字，“请替我站一会儿岗”。'), dig('你挖出两根备用的树枝，雪人身边还有一排。')],
            ['风里的一行字', '几块黑石头在雪上摆出一个残缺的字。', draw('从图上倒过来看，原来是“家”。'), lift('你移走两块多余的石料，那个字又能读了。')],
            ['红围巾', '一条褪色的红布缠在埋入雪堆的木杆上。', watch('风平时才看清，那是几枚缝在一起的旧路标。'), dig('你取走折断的支架，把红布系回杆顶。')],
            ['雪檐水帘', '斜坡下挂着一排长短相间的冰锥。', water('最短的一根正在滴水，正好接满一壶。'), thaw('火苗旁的雪化得飞快，冰锥映出一排小太阳。')],
            ['破洞的雪橇', '一条拖痕在雪坡尽头戛然而止。', trace('小小的爪印朝四面散开，看样子乘客都没事。'), wood('两根滑木已经脱落，你把它们捆在一起。')],
            ['沉默的报时台', '一只石盘半埋在雪里，盘面结着冰。', draw('石盘上只有两个刻度，“天亮”和“添柴”。'), rub('冰下还有一条浅线，标的是“等春天”。')],
            ['倒长的树林', '冰面下倒映着树影，抬头却找不到树。', watch('远处山坡的倒影正巧被冰面折了过来。'), thaw('积雪化成一小锅水，锅里也装进了整片森林。')],
            ['春天的洞口', '山雀在一片融雪边急促地叫。', herb('一片嫩绿已经从冻土里钻了出来。'), dig('冻土下的旧枝条围成了一个过冬的窝。')]
        ],
        waste: [
            ['无油的灯架', '一排石灯盏底部积满了红沙。', lift('移开灯旁的碎石，地上露出一条引路的白线。'), rinse('冲去红沙后，每盏灯的底部都刻着火苗。')],
            ['发烫的邮筒', '铁皮烫手，投信口却轻轻颤动。', listen('里面住着一窝蟋蟀，正在代收整片荒地的信。'), draw('旧邮戳上有一条已经消失的河。')],
            ['背风粮仓', '岩石背面挤满了干得发白的穗子。', seeds('荒草的种子很轻，揣进口袋还想随风飞走。'), bird('麻雀带你找到一丛躲在岩石背后的红果。')],
            ['消失的车辙', '两道深深的车辙走到半途只剩一道。', trace('车轮掉了，车夫把剩下的半辆推成了独轮车。'), wood('沙里有两截断辐条，一根上还贴着补丁。')],
            ['裂开的陶缸', '陶缸裂成两半，内壁却印着一片完整的叶子。', draw('你描下叶脉，像极了分岔的水道。'), lift('垫缸的石头都还完好，缸里的沙早已流空。')],
            ['打盹的守门员', '一只蜥蜴守着荒地上难得的绿荫。', herb('你从岩石的另一边取了一株草，没惊动它。'), decoy('蜥蜴朝浆果点头，慢吞吞挪开了身子。')],
            ['石盘上的星图', '浅坑和短线连成图案，只有斜着看才清楚。', rub('纸上七颗星围着一个小火堆。'), watch('影子慢慢转过石盘，亮起了一颗白色的小星。')],
            ['沙里开花的树', '枯树上系着许多打结的彩色碎布。', bark('脱落的树皮内侧有一行愿望，“下场雨吧”。'), watch('布结在风里开开合合，远看真像满树花。')],
            ['路边的阴凉', '两排木架撑着一小块阴影，地面还留有水渍。', water('沿水渍绕到架后，岩缝里正渗出清水。'), prop('支起架子，下面藏着给过路人预留的水。')],
            ['半张告示', '石板上的字被风磨得只剩下半截。', rinse('洗去沙尘，认出了“风大，压好帽子”。'), trace('一串脚印追着一顶滚远的草帽。')],
            ['刺丛红灯', '满是钩刺的矮树上挂着几盏小红灯。', berries('你等风把刺枝吹开，摘下两颗熟果。'), bird('鸟儿轻松地从背面钻进去了，你也找到了缺口。')],
            ['倒扣的水桶', '一个旧木桶扣在地上，桶边有一圈绿芽。', herb('木桶替草芽挡住了正午的阳光。'), prop('垫起桶沿，底下的储水罐竟然还盖得严严实实。')],
            ['山风的算盘', '一排石珠子卡在平行的石槽里。', listen('每有一阵风吹过，石珠就替山谷拨一次数。'), lift('槽边散着两颗备用的石珠，大小正合适。')],
            ['木轮日晷', '斜插在沙里的车轮把一天分成十二小段。', draw('午间的那一段格外长，旁边写着“午睡”。'), wood('沙地旁散落着换下来的两根旧辐条。')],
            ['一张摇晃的床', '空吊床在两棵枯树之间晃个不停。', watch('原来还有只田鼠躺在缝里，四脚朝天。'), bark('地上的倒木掉了层皮，正好给吊床遮了点风。')],
            ['地底的鼓声', '每走几步，脚下就传来空空的响声。', trace('你绕开空洞，在手札上画了一条弧形绕路。'), lift('碎石底下有条浅沟，声音一直传到很远。')],
            ['地图的背面', '荒地边缘立着一块光秃秃的石板，背面比正面平整。', draw('你在手札上留出一页空白，等着下一条路。'), rub('石板上只有一个字，“续”。')]
        ]
    };

    // 10×8 分区内用独立随机序列选点。点间至少四格，避开起点周围和所有剧情地点。
    function scatter() {
        const found = new Map(), chosen = [], assigned = {};
        const fixed = A.surveyAnchors;
        let seed = 3283;
        const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        const width = A.W / 10, height = A.H / 8;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 10; col++) {
                let spot, score = -Infinity;
                for (let y = Math.floor(row * height); y < Math.floor((row + 1) * height); y++) {
                    for (let x = Math.floor(col * width); x < Math.floor((col + 1) * width); x++) {
                        if (Math.max(Math.abs(x - A.start.x), Math.abs(y - A.start.y)) <= 3) continue;
                        const distance2 = p => (p.x - x) ** 2 + (p.y - y) ** 2;
                        if (fixed.some(p => distance2(p) < 4) || chosen.some(p => distance2(p) < 16)) continue;
                        const dx = x + 0.5 - (col + 0.5) * width, dy = y + 0.5 - (row + 0.5) * height;
                        const value = random() - 0.02 * (dx * dx + dy * dy);
                        if (value > score) { score = value; spot = {x, y}; }
                    }
                }
                if (!spot) continue;
                chosen.push(spot);
                const terrain = A.terrain(spot.x, spot.y), catalog = stories[terrain];
                const index = assigned[terrain] || 0;
                assigned[terrain] = index + 1;
                const [name, desc, first, second] = catalog[index % catalog.length];
                const choices = Object.freeze([first, second]);
                found.set(A.key(spot.x, spot.y), Object.freeze({name, desc, terrain, choices}));
            }
        }
        return found;
    }
    const records = scatter();
    function at(x, y) {
        return A.inside(x, y) ? records.get(A.key(x, y)) || null : null;
    }
    function progress(world) {
        const surveyed = world.surveys || {};
        const visited = new Set();
        let count = 0;
        for (const key of Object.keys(surveyed)) {
            const event = records.get(key);
            if (!event || (surveyed[key] !== 0 && surveyed[key] !== 1)) continue;
            visited.add(event.terrain);
            count++;
        }
        const terrains = terrainIds.filter(id => visited.has(id));
        const complete = terrains.length === terrainIds.length;
        return {
            count, total: records.size, terrains, complete, title: complete ? '七境测绘师' : '',
            pages: terrains.map(terrain => ({terrain, name: pages[terrain][0], text: pages[terrain][1]}))
        };
    }

    // 调查先扣体力，再由游戏时钟结算饮食和温度。按本次可能达到的最差温度预留消耗。
    function survival(state, choice) {
        const p = state.playerState, hours = choice.hours;
        if (!(p.hp.amount > 0)) return '请先恢复生命';
        if (!(p.ps.amount >= choice.ps)) return '体力不足，请先休息';
        const temp = p.temp ? p.temp.amount : 0;
        const cold = Math.ceil(Math.max(0, hours - temp - 20) * hours / 10);
        const heat = Math.ceil(Math.max(0, temp + hours - 20) * hours / 10);
        let hunger = FULL_DESC_PER_HOUR;
        for (const id of Object.values(state.currentEquip || {})) {
            const rec = id && ITEM_DATA[id] && ITEM_DATA[id].rec;
            if (rec && rec.full < 0) hunger -= rec.full;
        }
        if (!(p.full.amount > hours * hunger)) return '请先补充食物';
        if (!(p.moist.amount > hours * MOIST_DESC_PER_HOUR + heat)) return '请先补充水分';
        if (!(p.hp.amount + p.ps.amount - choice.ps > cold)) return '太冷了，请先取暖或恢复体力';
        return '';
    }

    // 费用和奖励只在背包内结算。先试算扣费后还有几个空位，同一件物品只占一格。
    function prepare(state, index) {
        const w = state.world, p = w.pos;
        const event = p && at(p.x, p.y);
        const result = {reason: '', hours: 0, text: '', revealed: 0, newTerrain: false, completes: false};
        const fail = reason => ({result: Object.assign(result, {reason})});
        if (state.currentScene && state.currentScene !== 'branch') return fail('请先返回世界地图');
        if (!event) return fail('此处没有调查点');
        const key = A.key(p.x, p.y);
        if (!w.seen || !w.seen[key]) return fail('请先探索此格');
        if (index !== 0 && index !== 1) return fail('请选择调查方式');
        const choice = event.choices[index];
        Object.assign(result, {choice, hours: choice.hours});
        if (w.surveys && has(w.surveys, key)) return fail('此处已经调查过了');
        const report = progress(w);
        result.newTerrain = !report.terrains.includes(event.terrain);
        result.completes = result.newTerrain && report.terrains.length === terrainIds.length - 1;
        const risk = survival(state, choice);
        if (risk) return fail(risk);

        const bag = state.boxSaveData.bag;
        const items = Object.assign({}, bag.things);
        for (const [id, n] of Object.entries(choice.need)) {
            if (!(items[id] >= n)) return fail('背包里缺少' + ITEM_DATA[id].name);
            if ((items[id] -= n) === 0) delete items[id];
        }
        for (const [id, n] of Object.entries(choice.give)) {
            items[id] = (items[id] || 0) + n;
            if (items[id] > 1e12) return fail('背包里的' + ITEM_DATA[id].name + '已达上限');
        }
        if (Object.keys(items).length > Math.max(bag.size, Object.keys(bag.things).length)) {
            return fail('背包空间不足，请先腾出空位');
        }
        return {result, event, key, items, reveal: report.complete || result.completes};
    }
    function preview(state, index) {
        return prepare(state, index).result;
    }
    function apply(state, index) {
        const {result, event, key, items, reveal} = prepare(state, index);
        if (result.reason) return result;
        const w = state.world, choice = result.choice;
        state.boxSaveData.bag.things = items;
        state.playerState.ps.amount -= choice.ps;
        if (!w.surveys) w.surveys = {};
        w.surveys[key] = index;
        if (reveal) result.revealed = A.reveal(w, w.pos.x, w.pos.y, 7);

        const loot = Object.entries(choice.give).map(([id, n]) => ITEM_DATA[id].name + ' ×' + n);
        let text = choice.result;
        if (loot.length) text += ' 获得' + loot.join('、') + '。';
        if (result.newTerrain) text += ' 《七境手札》收录「' + pages[event.terrain][0] + '」。';
        if (result.completes) text += ' 获得称号「七境测绘师」，今后每次调查勘明周围 7 格。';
        if (result.revealed) text += ' 新勘明 ' + result.revealed + ' 格。';
        result.text = text;
        return result;
    }
    global.ExpSurvey = {at, preview, apply, progress};
})(window);
