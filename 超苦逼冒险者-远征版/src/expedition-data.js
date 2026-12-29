// 在 data.js 生成初始存档之前登记。地点、科技、配方和委托走原有游戏流程。
(function (root) {
    'use strict';

    // 交易系统按单件估价。多件产出的配方在这里写明单价，避免按整批材料估价。
    function material(id, name, value, desc) {
        ITEM_DATA[id] = {name: name, type: 'met', value: value, desc: desc};
    }

    material('stone', '石料', 2, '铺路和砌地基用。溪流边可以徒手捡，带铁镐去矿洞或赤铜岭更快。');
    material('scrap', '回收件', 3, '从旧车坞拆下的弹簧和齿轮。可制作电池、电路板和车辆。');
    material('copperOre', '铜矿', 5, '赤铜岭的红色矿石。学会电工基础后，能在制造台拉成铜线。');
    material('wire', '铜线', 2, '制造电路板和电池的导线。在制造台用铜矿加工。');
    material('crudeOil', '原油', 4, '取自废油井。研究燃油精炼后，在制造台加木头蒸馏。');
    material('fuel', '燃油', 3, '供汽车、火车、飞机和燃油发电站使用。制造台能精炼原油，炼金台也能用酒精调制。');
    material('battery', '电池', 5, '每节可供机器人工作 4 次。放在所属基地的大箱子里，制作机器人的「电池保供」可自动补充。');
    ITEM_DATA.saltpeter.desc = '制作火药、电池的原料。可在溪流、矿洞、赤铜岭、湿地、星落坑采集，沼气池产肥时也会产出硝石。';
    ITEM_DATA.marshGasTank.desc = '每天转化池中每种原料各 1 份。除肥料外，每份原料还产出 1 份硝石，存入独立的硝石槽。';
    material('circuit', '电路板', 16, '控制机器人和飞机的核心。学会自动控制后，在制造台组装。');
    material('pearlFog', '雾珠', 18, '潮雾在透镜上凝成的小珠。浮灯群岛的灯塔守会用它们改装打捞船。');
    material('shellPlate', '虹贝甲片', 14, '沉帆海峡的礁石上藏着巨大的虹贝，贝壳比铁皮轻得多。');
    material('whaleAmber', '鲸蜡琥珀', 90, '在长夜冰海或风暴眼点亮灯塔，鲸背镇的孩子会寄来一块金色的琥珀。');
    material('tidePatch', '船用补片', 4, '遥控拾光号航行时，可从出发基地取 1 份恢复 2 点船体，每航次限用一次。');
    ITEM_DATA.glowKelp = {name:'月光藻', type:'food', value:5, desc:'在藏宝湾采集或遥控拾光号打捞。和生鱼一起下锅煮汤。', canUse:true, effect:{moist:5,san:3}};
    ITEM_DATA.tideSoup = {name:'月光鱼汤', type:'cooked', value:14, desc:'舀一勺，半个月亮就泡进了汤里。', canUse:true, effect:{full:22,moist:22,san:12,hp:8}};
    ITEM_DATA.tideLens = {name:'照潮镜',type:'equip',equipType:'head',value:130,agileInc:8,desc:'探索地图的视野半径增加 2 格，射程优势增加 8 点。'};
    ITEM_DATA.shellBoot = {name:'虹贝轻履',type:'equip',equipType:'foot',value:180,moveFaster:0.68,runChanceMul:0.7,desc:'步行耗时减少 32%，敌人追上你的概率降低 30%。'};
    ITEM_DATA.whaleCharm = {name:'鲸歌吊坠',type:'equip',equipType:'neck',value:320,rec:{hp:1,ps:1},desc:'把它贴近耳朵，听见有小镇在唱歌。每游戏小时恢复 1 点生命和 1 点体力。'};
    MAKE_DATA.tidePatch = {science:'wiring', timeNeed:1, amount:2, require:{wood:2,scrap:2}};
    MAKE_DATA.tideLens = {science:'wiring', timeNeed:3, require:{pearlFog:5,wire:4,gem:1,iron:4}};
    MAKE_DATA.shellBoot = {science:'wiring', timeNeed:4, require:{pearlFog:4,shellPlate:7,rope:2,iron:4}};
    MAKE_DATA.whaleCharm = {science:'wiring', timeNeed:5, require:{whaleAmber:2,pearlFog:6,shellPlate:4,wire:4}};

    function research(id, name, requiresScience, hours, materials, desc) {
        ITEM_DATA[id] = {name: name, type: 'unknownBonus', desc: desc};
        SCIENCE_DATA[id] = {science: requiresScience, timeNeed: hours, require: materials};
    }

    // 两条并行路线。铁路只需掌握机械技术，飞机还需要自动控制产出的电路板。
    research('surveying', '勘测营造', 'meterial', 4, {wood: 8, part: 3, paper: 1},
        '在地图上开辟基地、铺设公路，并找到废油井的入口。');
    research('oilRefining', '燃油精炼', 'surveying', 4, {crudeOil: 4, iron: 4, part: 3},
        '可用制造台精炼原油，或用炼金台把酒精调成燃油。');
    research('motorTech', '内燃机', 'oilRefining', 6, {fuel: 2, scrap: 6, part: 8, iron: 8},
        '可以制造汽车。公路上行驶更快，也更省油。');
    research('railTech', '铁路工程', 'motorTech', 6, {iron: 12, wood: 16, part: 8},
        '可以铺设铁路并制造火车。铁轨必须逐格相连。');
    research('wiring', '电工基础', 'surveying', 4, {copperOre: 4, scrap: 2, iron: 4},
        '在制造台拉制铜线、组装电池。铜矿来自赤铜岭，回收件来自旧车坞。');
    research('gridTech', '营地供电', 'wiring', 5, {wire: 6, iron: 6, scrap: 4, part: 4},
        '在工程工坊的「电力」页建造发电站、扩建蓄电池组，向本营地的机器人和水井供电。');
    research('automation', '自动控制', 'wiring', 6, {wire: 6, battery: 2, part: 10, scrap: 4},
        '在制造台组装电路板、用小麦留种，在工程工坊建造采集、运输和制作机器人。');
    research('aviation', '航空工程', 'motorTech', 8, {circuit: 3, gem: 2, gold: 4, feather: 6},
        '可以修建机场、制造飞机。电路板需先研究电工基础和自动控制。');

    MAKE_DATA.fuel = {timeNeed: 1, amount: 3, require: {crudeOil: 2, wood: 1}, science: 'oilRefining'};
    ALCHEMY_DATA.fuel = {timeNeed: 1, amount: 2, require: {alco: 1, wood: 1}, science: 'oilRefining'};
    MAKE_DATA.wire = {timeNeed: 1, amount: 4, require: {copperOre: 2}, science: 'wiring'};
    MAKE_DATA.battery = {timeNeed: 1, amount: 2, require: {wire: 2, scrap: 1, saltpeter: 1}, science: 'wiring'};
    MAKE_DATA.circuit = {timeNeed: 1, require: {wire: 2, scrap: 1, part: 1}, science: 'automation'};
    MAKE_DATA.seed = {timeNeed: 0.5, amount: 5, require: {wheat: 5}, science: 'automation'};
    ITEM_DATA.seed.desc = '每次耕种需要 10 份。学会自动控制后，可在制造台用 5 份小麦留出 5 份种子。';

    // 施工由地图和基地面板结算。线性工程的造价与工时均按单格计算。
    var plans = {
        base: {
            name: '基地', desc: '在这里定居。从建造开始，独立扩建各项设施。', science: 'surveying',
            require: {wood: 20, stone: 10, part: 6, iron: 4}, hours: 5
        },
        road: {
            name: '公路', desc: '平整路面，供步行和汽车通行。', science: 'surveying',
            require: {wood: 2, stone: 2}, hours: 0.5
        },
        rail: {
            name: '铁路', desc: '铺设一格铁轨。连通两地后火车才能通行。', science: 'railTech',
            require: {iron: 2, wood: 1}, hours: 0.75
        },
        car: {
            name: '汽车', desc: '消耗燃油。可以越野，在公路上更快、更省油。', science: 'motorTech',
            require: {scrap: 10, part: 12, iron: 16}, hours: 8
        },
        train: {
            name: '火车', desc: '消耗燃油，沿相连的铁轨高速行驶。', science: 'railTech',
            require: {scrap: 14, part: 18, iron: 24}, hours: 10
        },
        plane: {
            name: '飞机', desc: '消耗燃油，在两座机场之间直飞。', science: 'aviation',
            require: {scrap: 18, circuit: 8, part: 28, iron: 28, gem: 3}, hours: 12
        },
        generator: {
            name: '燃油发电站', desc: '蓄电耗尽时，从本地大箱子取用 1 份燃油，发电 12 点。', science: 'gridTech',
            require: {wire: 6, iron: 12, part: 10, scrap: 6}, hours: 6
        },
        solar: {
            name: '光伏电站', desc: '每天 7 至 18 点整各发 1 点电，冬季仅偶数整点发电。', science: 'gridTech',
            require: {wire: 8, circuit: 3, iron: 8, gem: 2, scrap: 6}, hours: 8
        },
        store: {
            name: '蓄电池组', desc: '增加 24 点蓄电容量，最多扩建 3 次。', science: 'gridTech',
            require: {wire: 4, battery: 4, iron: 6, part: 6}, hours: 4
        },
        airstrip: {
            name: '机场', desc: '让本基地可以起降飞机。目的地也要有机场。', science: 'aviation',
            require: {stone: 16, wood: 12, iron: 8, part: 5}, hours: 5
        },
        gatherer: {
            name: '采集机器人', desc: '按指令往返于资源点和基地，优先使用基地电网，无电时使用电池。', science: 'automation',
            require: {scrap: 8, circuit: 3, part: 8, iron: 8}, hours: 6
        },
        hauler: {
            name: '运输机器人', desc: '从所属基地运送物资到其他基地，每趟消耗 1 点电，停电后使用电池。', science: 'automation',
            require: {scrap: 8, circuit: 4, part: 10, iron: 12}, hours: 6
        },
        maker: {
            name: '制作机器人', desc: '管理营地流水线。可从大箱子取料，自动收获、种植、酿造、布陷阱、取水、制肥及操作各类工作台。', science: 'automation',
            require: {scrap: 8, circuit: 4, part: 10, iron: 10}, hours: 6
        }
    };

    // 可再生资源使用原版的库存和季节增长曲线，散落物则拾完即止。
    function deposit(name, action, things, require, timeNeed, initAmount, circle) {
        return {
            name: name, action: action, things: things, require: require,
            timeNeed: timeNeed, initAmount: initAmount, circle: circle
        };
    }

    PLACE_DATA.river.resource.gravel = deposit('浅滩乱石', '捡拾', {stone: 4}, {ps: 4}, 1, 20, 0.3);
    PLACE_DATA.river.resource.saltBank = deposit('河岸硝霜', '捡拾', {saltpeter: 3}, {ps: 3}, 1, 12, 0.35);
    PLACE_DATA.swamp.resource.saltMud = deposit('白硝泥滩', '挖掘', {saltpeter: 4}, {ps: 4, shovel: 1}, 1, 16, 0.35);
    PLACE_DATA.mine.resource.quarry = deposit('石壁', '开采', {stone: 8}, {ps: 5, pickaxe: 1}, 1.5, 15, 0.25);
    PLACE_DATA.mine.resource.copperVein = deposit('细铜脉', '开采', {copperOre: 2}, {ps: 5, pickaxe: 1}, 1.5, 10, 0.2);
    PLACE_DATA.ruins.resource.oldEngine = deposit('废弃引擎', '拆解', {scrap: 6}, {ps: 8, pickaxe: 1}, 2, 12, 0.25);
    PLACE_DATA.gulf.resource.moonBed = deposit('月光藻滩', '捞取', {glowKelp:3}, {ps:4}, 1, 12, 0.25);
    PLACE_DATA.gulf.desc = '水手替拾光号校准了潮汐表。今后从任意基地出航，初始电量和电量上限都增加 1 点。';

    MST_DATA.scrapMole = {
        name: '发条鼹鼠', maxHp: 54, damage: 8, range: 2, chaseChance: 0.25,
        reward: {scrap: 2, saltpeter: 1}, chanceGet: {part: 0.5}
    };
    MST_DATA.echoWarden = {
        name: '回声巡卫', maxHp: 170, damage: 25, range: 8, chaseChance: 0.5,
        reward: {scrap: 4, copperOre: 2, saltpeter: 3}, chanceGet: {crystal: 0.5, gem: 0.15}
    };

    PLACE_DATA.orchard = {
        name: '野果园', timeNeed: 2, desc: '歪斜的邮筒旁，守园人还在等一封回信。',
        resource: {
            berryBush: deposit('老莓树', '采摘', {fruit: 4}, {ps: 4}, 1, 12, 0.2),
            fallenBranches: deposit('倒木', '劈开', {wood: 4, bark: 1}, {ps: 4, axe: 1}, 1, 10, 0.2)
        },
        things: {fruit: 8, seed: 5, wood: 4},
        mst: {butterFly: {balancedAmount: 6}, crow: {balancedAmount: 4}},
        event: {postOrchard: true}
    };
    PLACE_DATA.scrapyard = {
        name: '旧车坞', timeNeed: 2.5, requireEvent: 'tramp',
        desc: '报废的邮车堆成小山。车底偶尔传来发条转动的声音。',
        resource: {
            chassis: deposit('旧底盘', '拆解', {scrap: 4}, {ps: 6}, 1.5, 30, 0.3),
            axle: deposit('锈蚀车轴', '撬开', {iron: 3, scrap: 1}, {ps: 5, pickaxe: 1}, 1.5, 12, 0.2)
        },
        things: {scrap: 10, wood: 4, part: 2},
        mst: {scrapMole: {balancedAmount: 7}}, huntDesc: '追赶鼹鼠',
        event: {postDepot: true}
    };
    PLACE_DATA.copperRidge = {
        name: '赤铜岭', timeNeed: 3, requireEvent: 'miner',
        desc: '红色矿带顺着山脊延伸。带上铁镐，别忘了留些体力下山。',
        resource: {
            copperVein: deposit('赤铜矿脉', '开采', {copperOre: 4}, {ps: 6, pickaxe: 1}, 1.5, 24, 0.3),
            saltVein: deposit('硝石夹层', '开采', {saltpeter: 6}, {ps: 5, pickaxe: 1}, 1.5, 16, 0.3),
            quarry: deposit('山脊石层', '开采', {stone: 8}, {ps: 5, pickaxe: 1}, 1.5, 18, 0.25)
        },
        things: {stone: 10, copperOre: 6},
        mst: {eagle: {balancedAmount: 4}}
    };
    PLACE_DATA.oilField = {
        name: '废油井', timeNeed: 3.5, science: 'surveying',
        desc: '井下仍有原油。手摇泵的木把上刻着一串呼号。',
        resource: {
            pump: deposit('手摇油泵', '抽取', {crudeOil: 4}, {ps: 7}, 2, 30, 0.3),
            rig: deposit('废弃井架', '拆解', {scrap: 3}, {ps: 5, pickaxe: 1}, 1, 10, 0.2)
        },
        things: {crudeOil: 6, scrap: 6},
        mst: {scrapMole: {balancedAmount: 4}},
        event: {postPump: true}
    };
    PLACE_DATA.observatory = {
        name: '风向台', timeNeed: 4, requireEvent: 'map_2',
        desc: '风向标早已锈死，旧天线偶尔还能收到远方的呼叫。',
        resource: {
            coil: deposit('废线圈', '回收', {scrap: 2, copperOre: 1}, {ps: 5}, 1.5, 10, 0.2),
            rainTank: deposit('集雨槽', '取水', {water: 3}, {ps: 4}, 1, 8, 0.15)
        },
        things: {paper: 2, wood: 5, scrap: 4},
        mst: {eagle: {balancedAmount: 5}},
        event: {postTower: true}
    };
    PLACE_DATA.crater = {
        name: '星落坑', timeNeed: 6, requireEvent: 'map_3',
        desc: '坑底晶石倒映着星空。巡卫会把你的脚步声原样放回来。',
        resource: {
            starCore: deposit('陨晶层', '凿取', {crystal: 1}, {ps: 12, pickaxe: 1}, 4, 6, 0.08),
            saltRim: deposit('环坑硝脉', '开采', {saltpeter: 8}, {ps: 6, pickaxe: 1}, 1.5, 15, 0.3),
            starMetal: deposit('熔结矿带', '开采', {iron: 4, copperOre: 2}, {ps: 7, pickaxe: 1}, 2, 12, 0.2)
        },
        things: {stone: 8, copperOre: 6, scrap: 5},
        mst: {echoWarden: {balancedAmount: 4}}, huntDesc: '挑战巡卫'
    };

    // 让老地点也提供前进方向。地图标记的解锁仍沿用原事件条件。
    EVENT_DATA.miner.desc = '找我领铁镐。矿洞出铁，赤铜岭的铜矿更丰富。';
    EVENT_DATA.map_2.place = '遥远的湿地、风向台';
    EVENT_DATA.map_2.d_2 = '风向台还能收到远方的信号。湿地住着酒仙，记得带点酒。';
    EVENT_DATA.map_3.place = '战争营地、星落坑';
    EVENT_DATA.map_3.d_2 = '若想避开战火，就绕去星落坑。那里能采到水晶，小心巡卫。';

    // 一条可选的邮路，下一站的委托只在交付上一站后出现。科技不以委托为前提。
    EVENT_DATA.postOrchard = {
        expeditionQuest: true, name: '守园人', desc: '没寄出的信 · 一封沾着果汁的家书。',
        want: {fruit: 4, water: 1}, get: {scrap: 3, paper: 2}, giveDesc: '帮忙换班',
        d_1: ['“我女儿去风向台值夜班了。邮车坏了，信一直压在车坞。”',
            '“帮我备好路上的吃喝，我就能把车上的收音机拆下来给你。”'],
        d_2: '守园人递来回收件和两张纸。“去旧车坞找修车匠。静谧森林的流浪汉认得去那儿的路。”'
    };
    EVENT_DATA.postDepot = {
        expeditionQuest: true, event: 'postOrchard', name: '修车匠', desc: '没寄出的信 · 车轮能转，喇叭没声。',
        want: {part: 4, copperOre: 4}, get: {wire: 4, iron: 4}, giveDesc: '修好喇叭',
        d_1: ['“这信我记得。车没油，开不动。要不把信念给她听？”',
            '“拿些零件和铜矿来，我给你接上发报机。银溪镇的矿工知道赤铜岭在哪儿。”'],
        d_2: '修车匠把家书递给你，喇叭里只剩杂音。“去废油井找泵工，他有电池。先在科研台学会材料提纯和勘测营造。”'
    };
    EVENT_DATA.postPump = {
        expeditionQuest: true, event: 'postDepot', name: '泵工', desc: '没寄出的信 · 手摇泵旁的旧电池。',
        want: {wire: 2, scrap: 4, crudeOil: 4}, get: {fuel: 6, battery: 2}, giveDesc: '接回线圈',
        d_1: ['“这里的泵一转，电池就有电。坏的是线圈。”',
            '“帮我接好导线，再抽些原油。我把多余的电池给你。”'],
        d_2: '泵工将电池和燃油装好。“拿一节电池、两张纸去风向台。溪流的长者知道路，记得请他画第二张地图。”'
    };
    EVENT_DATA.postTower = {
        expeditionQuest: true, event: 'postPump', name: '值夜员', desc: '没寄出的信 · 呼号的另一头。',
        want: {battery: 1, paper: 2}, get: {circuit: 2, fuel: 3}, giveDesc: '发送家书',
        d_1: ['你对着话筒试着念出家书的第一句。背后有人轻轻敲了两下桌子。',
            '“我就在这儿啊。借我一节电池和两张纸，我想给爸爸回信。”'],
        d_2: '“爸，今年给我留两罐果酱。”电台那头传来一声笑。值夜员送你电路板和燃油。“长夜电台还连着五座信号台。听听它们的故事吧。”'
    };

    root.ExpData = {plans: plans, material: material, deposit: deposit};
})(window);
