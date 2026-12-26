// 雪线末班车。车票与铃谱记在事件栏，不占背包，丢弃战利品也不影响通关。
(function (root) {
    'use strict';
    const {material, deposit} = ExpData;
    material('frostResin', '霜松脂', 12, '倒生林场的针叶树脂。烧起来没有烟，能把热量封在衣料里。');
    material('bellOre', '鸣铜矿', 16, '铜喉矿坑的矿石。用指节敲它，能听见极远的汽笛。');
    material('dayBerry', '昼莓', 10, '白昼温室培育的果实，果肉里盛着一口阳光。可在炼金台酿制昼莓酒。');
    material('starSand', '星砂', 24, '沉钟渡和零号站台的微光沙砾。隔着手套也会轻轻振动。');
    material('whistle', '回响簧片', 90, '击败林场、矿坑、温室的守卫必得。可以调校雪线武器。');
    material('bellHeart', '沉钟芯', 230, '击败沉钟渡的渡河巨鲸必得。钟已经停了，芯里还有一声未响。');
    material('nightCore', '夜车炉心', 460, '击败零号站台的无名列车长或极夜追猎者必得。可用于打造雪线装备。');
    material('auroraShard', '极光棱晶', 820, '零号站台的暴雪夜班专属战利品。用来打造巡夜灯。');
    ITEM_DATA.dayWine = {
        name:'昼莓酒', type:'cooked', isDrink:true, canUse:true, value:32,
        effect:{hp:24, ps:36, san:48, moist:10, temp:6}, desc:'雪国的暖身酒。列车员用搪瓷杯盛，杯底有一行小字，值勤时只许闻。'
    };
    ALCHEMY_DATA.dayWine = {event:'snowStart', timeNeed:1, amount:2, require:{dayBerry:6, alco:1, water:1}};
    function forge(id, data, event, timeNeed, require) {
        ITEM_DATA[id] = data;
        MAKE_DATA[id] = {event, timeNeed, require};
    }
    forge('pineBoots', {
        name:'踏雪靴', type:'equip', equipType:'foot', value:96, agileInc:12, runChanceMul:0.5,
        desc:'鞋底涂了霜松脂。增加 12 点射程优势，敌人追上你的概率减半。'
    }, 'snowStart', 3, {frostResin:6, bellOre:3, part:4});
    forge('switchBlade', {
        name:'道岔斩斧', type:'weapon', weaponType:'melee', range:32, damage:580, reiToDmg:110,
        durable:180, require:{ps:3}, block:0.65, value:388,
        desc:'每次轮回额外增加 110 点伤害。未命中时有 65% 几率格挡。'
    }, 'snowTimber', 4, {frostResin:6, iron:8, whistle:2, part:6});
    forge('ringRifle', {
        name:'鸣铜长铳', type:'weapon', weaponType:'shoot', range:96, damage:540, reiToDmg:125,
        durable:480, require:{ps:2}, bullet:'bullet', value:414,
        desc:'每次轮回额外增加 125 点伤害。每发消耗 1 颗普通子弹。'
    }, 'snowBrass', 5, {bellOre:8, iron:6, whistle:2, wire:8});
    forge('sunWand', {
        name:'白昼花杖', type:'weapon', weaponType:'magic', range:55, damage:560, reiToDmg:115,
        durable:120, require:{san:6}, dmgTo:{target:'hp',buff:0.05}, value:391,
        desc:'每次轮回额外增加 115 点伤害。造成伤害的 5% 转化为生命。'
    }, 'snowDay', 4, {dayBerry:10, crystal:2, whistle:2, wood:6});
    forge('ferryMail', {
        name:'渡钟重甲', type:'equip', equipType:'body', value:820, dmgMul:0.12, frozenArm:0.2,
        desc:'减免 88% 伤害。每次攻击有 20% 几率冻结敌人。'
    }, 'snowCross', 6, {bellHeart:2, starSand:8, bellOre:6, iron:12});
    forge('nightWatch', {
        name:'夜车怀表', type:'equip', equipType:'neck', value:1510, reiToAtk:0.24, agileInc:18,
        desc:'每次轮回增加 24% 伤害，并增加 18 点射程优势。表针永远停在发车前一分钟。'
    }, 'snowStop', 7, {nightCore:2, bellHeart:1, starSand:10, circuit:3});
    forge('auroraLantern', {
        name:'巡夜灯', type:'equip', equipType:'head', value:2590, dmgMul:0.5, agileInc:24, reiToAtk:0.18,
        desc:'头灯照亮雪路。伤害减半，射程优势增加 24 点，每次轮回增加 18% 伤害。'
    }, 'snowNight', 8, {auroraShard:2, nightCore:2, starSand:12, circuit:4});

    // 小怪参加常规狩猎和种群再生。守卫单独约战，失败、逃跑和复战不受种群数量限制。
    function enemy(id, name, maxHp, hpMul, damage, range, reward, chanceGet, floor, cycle) {
        MST_DATA[id] = {name, maxHp, hpMul, damage, range, reward, chanceGet, chaseChance:0, floor, cycle};
    }
    enemy('railRat','啮轨兽',4200,22,2100,12,{gold:160, scrap:8},{battery:0.5},96);
    enemy('resinStag','琥珀角鹿',6000,26,3300,22,{gold:180, frostResin:4},{gem:0.25},105);
    enemy('chimeBat','钟乳翼蝠',7200,28,3800,38,{gold:200, bellOre:4},{copperOre:0.8},115);
    enemy('glassMoth','日蚀灯蛾',6500,30,4100,26,{gold:200, dayBerry:5},{crystal:0.25},116);
    enemy('iceOar','白骨摆渡人',10000,65,14500,28,{gold:300, starSand:4},{whistle:0.3},128);
    enemy('ashHound','烬雪猎犬',10000,200,37000,44,{gold:400, starSand:6},{bellHeart:0.25},138);
    enemy('rootKing','倒悬树王',12000,45,13500,18,{gold:320, whistle:2, frostResin:4},{gem:0.5},125,'mms');
    enemy('bronzeMaw','吞声矿龙',10800,60,15800,32,{gold:340, whistle:2, bellOre:4},{crystal:0.5},128,'ssa');
    enemy('sunQueen','玻璃蜂后',9600,62,17000,40,{gold:340, whistle:2, dayBerry:6},{crystal:0.5},129,'aam');
    enemy('bellWhale','渡河巨鲸',150000,18,42000,35,{gold:450, bellHeart:2, starSand:6},{whistle:0.4},139,'sam');
    enemy('lastDriver','无名列车长',30000,200,49000,52,{gold:580, nightCore:2, starSand:6},{bellHeart:0.5},150,'mas');
    enemy('polarHunt','极夜追猎者',65000,220,62000,68,{gold:850, auroraShard:1, nightCore:2},{bellHeart:0.6},160,'asmsma');

    const events = {
        snowStart:'修复折返站的售票机', snowTimber:'击败倒悬树王', snowBrass:'击败吞声矿龙',
        snowDay:'击败玻璃蜂后', snowChord:'集齐林场、矿坑和温室的三张车票', snowBell:'敲响沉钟渡的引航钟',
        snowCross:'击败渡河巨鲸', snowStop:'击败无名列车长', snowRide:'带煤球上车',
        snowLamp:'陪煤球留灯', snowNight:'击败极夜追猎者'
    };
    for (const id of Object.keys(events)) EVENT_DATA[id] = {name:events[id]};
    const need = {battery:2, wire:4};
    const branches = ['rootwood','brassPit','dayGarden'];
    const stations = {
        switchyard:{
            title:'多出来的乘客', flag:'snowStart',
            story:'旧站长把两本账摊在暖炉上。雪崩那晚，救援车接走了三十七名乘客，山下却只收回三十六张票。此后每到零点，那列车就回来找人。',
            after:'售票机吐出三张补票通知。站长递来一把缺了口的剪票钳。“请替我去这三站查查。谁也不该在雪里等这么久。”',
            unlock:'三处中途站已标入地图。炼金台可酿昼莓酒，制造台可做踏雪靴。'
        },
        rootwood:{
            title:'无人认领的饭盒', flag:'snowTimber', boss:'rootKing', ticket:2, tone:'木铃',
            story:'倒挂的树根缠住了餐车。车窗里排着三十六个饭盒，车底还搁着一只豁口的搪瓷碗。树王正拼命把碗往土里藏。',
            after:'厨师的便条贴在碗底。“给三十七号多留两块肉。它今天替我们先走了两趟雪坡。”',
            unlock:'制造台解锁道岔斩斧。'
        },
        brassPit:{
            title:'矮处的拉绳', flag:'snowBrass', boss:'bronzeMaw', ticket:3, tone:'铜铃',
            story:'矿井的升降笼里，报警绳一直垂到离地半尺。一条腹中塞满铃铛的矿龙守着绳尾，张嘴却发不出声音。',
            after:'一串旧铃铛滚了出来。矿工在绳结上缝了一块布，免得三十七号咬伤牙。“雪崩那天，是它把我们全叫醒的。”',
            unlock:'制造台解锁鸣铜长铳。'
        },
        dayGarden:{
            title:'小一号的制服', flag:'snowDay', boss:'sunQueen', ticket:1, tone:'瓷铃',
            story:'温室里晒着一件四只袖口的红制服。玻璃蜂后把整片屋顶砌成蜂巢，阳光正一格一格地消失。',
            after:'你从制服口袋里摸出一枚小瓷铃。领口的布条上歪歪扭扭地绣着“领路员　煤球”。',
            unlock:'制造台解锁白昼花杖。'
        },
        bellFerry:{
            title:'冰下的渡轮', flag:'snowCross', boss:'bellWhale',
            story:'铁轨没入冰河。船桩上拴着三只铃，一行小字刻得很浅。“照票号从小到大报到，听见鲸声就收缆。”',
            after:'巨鲸翻身，冰下浮起一节渡轮车厢。黑狗叼着一只旧帽子跑出来，冲着北岸吠了三声。帽檐上别着第三十七张票，乘客一栏写的是“列车长”。',
            unlock:'零号站台已标入地图。制造台解锁渡钟重甲。'
        },
        platformZero:{
            title:'请出示车票', flag:'snowStop', boss:'lastDriver',
            story:'列车长的影子立在检票口。“还差一个。”煤球把帽子推到他脚边。他仍在数，一遍，又一遍。你举起剪票钳，挡住迎面压来的车灯。',
            after:'咔嚓。你在第三十七张票上剪了一个小月牙。三十六人先下了山，列车长把自己的座位让给煤球，独自留下扳道岔。如今他终于想起自己也该下车了。',
            unlock:'制造台解锁夜车怀表。替煤球选一份新差事。'
        }
    };
    function station(id, name, hours, requireEvent, desc, resources, things, mob) {
        PLACE_DATA[id] = {name, timeNeed:hours, requireEvent, desc, resource:resources, things,
            mst:{[mob]:{balancedAmount:5}}, huntDesc:'狩猎'+MST_DATA[mob].name, snow:true};
    }
    station('switchyard','折返站',7.6,null,'风把积雪吹进售票口，窗口挂着一顶空帽子。',{
        sleeper:deposit('旧枕木','拆取',{wood:6, scrap:2},{ps:6, axe:1},1.5,16,0.22),
        tap:deposit('站台水管','接水',{water:4},{ps:4},1,12,0.2)
    },{wood:6, water:4, bread:2, scrap:3},'railRat');
    station('rootwood','倒生林场',9.35,'snowStart','树冠埋在土下，树根攀着低低的云。',{
        pine:deposit('倒生霜松','割脂',{frostResin:3, bark:2},{ps:8, axe:1},2,14,0.18),
        lumber:deposit('枕木林','伐木',{wood:10},{ps:7, axe:1},2,20,0.24)
    },{frostResin:3, wood:8, fruit:4},'resinStag');
    station('brassPit','铜喉矿坑',10,'snowStart','井下的回声总比敲击声早半拍。',{
        bell:deposit('共振矿脉','开采',{bellOre:3, copperOre:2},{ps:9, pickaxe:1},2,14,0.18),
        salt:deposit('硝石晶洞','凿取',{saltpeter:9, iron:3},{ps:8, pickaxe:1},2,16,0.24)
    },{bellOre:3, iron:5, copperOre:4},'chimeBat');
    station('dayGarden','白昼温室',10,'snowStart','雪原上唯一一扇从不结霜的窗。',{
        berry:deposit('昼莓藤','采摘',{dayBerry:4, fruit:2},{ps:6},1.5,16,0.22),
        nursery:deposit('育苗床','留种',{seed:6, herb:3},{ps:5},1.5,14,0.2)
    },{dayBerry:4, herb:3, water:6},'glassMoth');
    station('bellFerry','沉钟渡',12.8,'snowChord','冰河上有三根通向水底的缆绳。',{
        sand:deposit('星屑浅湾','淘洗',{starSand:3},{ps:8, shovel:1},2,12,0.16),
        slick:deposit('油轮残骸','抽油',{crudeOil:6, scrap:2},{ps:7},2,14,0.2)
    },{starSand:3, fuel:3, scrap:4},'iceOar');
    station('platformZero','零号站台',13.2,'snowCross','时刻表上所有的钟都只剩下一根指针。',{
        drift:deposit('极光雪堆','筛取',{starSand:4, saltpeter:5},{ps:9, shovel:1},2,14,0.16),
        carriage:deposit('弃置车厢','拆解',{scrap:6, iron:5},{ps:8, pickaxe:1},2,18,0.22)
    },{starSand:5, fuel:4, bread:3},'ashHound');

    const endings = {
        snowRide:{title:'带煤球上车', perk:'汽车、火车和飞机每次出行节省 20% 燃油。',
            story:'列车长把红制服重新扣好。车头多了个矮座，煤球把鼻子伸出窗外。后来每逢岔路，你总能听见一声短促的叫，提醒你哪条路更省油。'},
        snowLamp:{title:'陪煤球留灯', perk:'所有基地的光伏电站每天最多发电 16 点，冬季 12 点。',
            story:'你把车灯接上温室的蓄电板，给煤球在灯下搭了个窝。入夜，沿线人家一盏一盏亮起灯。再没人需要独自摸黑去扳道岔了。'}
    };
    const done = (s,flag) => !!(s.eventSaveData[flag] && s.eventSaveData[flag].experienced);
    const ending = s => Object.keys(endings).find(id => done(s,id));
    const tickets = s => branches.filter(id => done(s,stations[id].flag));
    function mark(s, flag) {
        if (done(s,flag)) return;
        s.eventSaveData[flag].experienced = true;
        ExpWorld.log(s, '雪线末班车 · '+events[flag]);
    }
    function present(s,id) {
        const p = s.world.pos;
        return s.currentScene === id && ExpAtlas.siteAt(p.x,p.y) === id && !ExpWorld.lockReason(s,id);
    }
    function repair(s) {
        if (!present(s,'switchyard') || done(s,'snowStart') || !ExpWorld.spend(s,need)) return false;
        mark(s,'snowStart');
        return true;
    }
    function ring(s, notes) {
        if (!present(s,'bellFerry') || done(s,'snowBell') || tickets(s).length !== 3 ||
            notes.length !== 3 || !notes.every((id,i) => branches.includes(id) && stations[id].ticket === i+1)) return false;
        mark(s,'snowBell');
        return true;
    }
    function available(s, id, boss) {
        const station = stations[id];
        if (!station || !boss || !present(s,id)) return false;
        if (boss === 'polarHunt') return id === 'platformZero' && !!ending(s);
        return boss === station.boss && (id !== 'bellFerry' || done(s,'snowBell'));
    }
    function win(s, id, boss) {
        if (!available(s,id,boss)) return;
        mark(s,boss === 'polarHunt' ? 'snowNight' : stations[id].flag);
        if (tickets(s).length === 3) mark(s,'snowChord');
    }
    function finish(s,flag) {
        if (!present(s,'platformZero') || !done(s,'snowStop') || ending(s) ||
            !Object.prototype.hasOwnProperty.call(endings,flag)) return false;
        mark(s,flag);
        return true;
    }
    // step 表示本场已完成的动作数。战斗预览和实际结算共用同一拍。
    const beats = {m:['melee','近战','贴身'], s:['shoot','射击','腾空'], a:['magic','魔法','凝霜']};
    function phase(id,step) {
        const cycle = MST_DATA[id].cycle;
        if (!cycle) return null;
        const beat = beats[cycle[step % cycle.length]];
        return {type:beat[0], style:beat[1], name:beat[2], next:beats[cycle[(step+1) % cycle.length]][1]};
    }
    root.ExpSnow = {stations, branches, endings, need, done, tickets, ending, repair, ring, available, win, finish, phase};
})(window);
