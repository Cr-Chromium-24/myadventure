// 万址之门。所有永久进度均为独立的旧式事件，旧档自动补齐，重生保留。
(function (root) {
    'use strict';
    const sites = ExpGateSites;
    const routes = [
        {label:'地标', path:['gateSalt','gateNeedle','gateAtlas'], stamp:'gateLand', raw:'gateFlint', clue:'岩层里压着北极星。'},
        {label:'时标', path:['gateDial','gatePendulum','gateNoon'], stamp:'gateTime', raw:'gateDust', clue:'正午的影子指着昨天。'},
        {label:'名标', path:['gateChoir','gateMask','gateName'], stamp:'gateSoul', raw:'gateInk', clue:'把我忘掉以前，先叫一声我的名字。'}
    ];
    const tail = ['gateForge','gateSpine','gateMirror','gateArch'];
    const ids = ['gatePost', ...routes.flatMap(r => r.path), ...tail];
    const event = (id,name) => { EVENT_DATA[id] = {name}; };
    const done = ExpSnow.done;
    const won = id => id === 'gatePost' ? 'gateOpen' : id+'Won';
    const clear = (s,id) => done(s,won(id));
    const marks = s => routes.filter(r => done(s,r.stamp)).length;
    const shadows = s => ids.filter(id => done(s,id+'Shadow')).length;
    const depth = s => letters.filter(e => done(s,e)).length;
    function mark(s,flag) {
        if (done(s,flag)) return;
        s.eventSaveData[flag].experienced = true;
        ExpWorld.log(s,'万址之门 · '+EVENT_DATA[flag].name);
    }
    const {material} = ExpData;
    material('gateInk','界墨',35,'未写下的名字在瓶里打转。压名标、制门箔和配制稳相针的原料。');
    material('gateFlint','锚岩',40,'能在没有地面的地方投下影子。压地标、架索和铸甲的原料。');
    material('gateDust','时尘',40,'放进沙漏，最下面的一粒总会先落下。压时标和启动门环的原料。');
    material('gateNib','断笔尖',140,'守路者的刻笔。新章每站的第一战必掉，锻造第一批武器时用得上。');
    material('gateWax','不熄封蜡',360,'在世界的背面仍有温度。击败各站首领必得，可以反复挑战。');
    material('gateGlass','逆光镜片',620,'倒影先于你眨眼。各站的逆址敌人必掉，可反复获取。');
    material('gateStar','天外邮票',1350,'万址之门通电后，在九封死信的战斗中获得。用于打造终章装备。');
    material('gateFoil','门箔',100,'把地址压进极薄的金属，折起来能听见脚步声。装配万址门环、接通三条线路时需要。');
    material('gateCell','稳相针',175,'万址之门战斗专用。在作战界面使用，降 24 点偏移并充能 3 点，每战限一次，不占回合。');
    MAKE_DATA.gateFoil = {event:'gateOpen',timeNeed:3,amount:4,require:{gateInk:6,starSand:4,wire:6,scrap:8}};
    ALCHEMY_DATA.gateCell = {event:'gateOpen',timeNeed:2,amount:3,require:{gateInk:3,dayBerry:4,battery:2,gateNib:1}};
    function craft(id, data, flag, timeNeed, require) {
        ITEM_DATA[id] = data;
        MAKE_DATA[id] = {event:flag,timeNeed,require};
    }
    function weapon(id,name,type,range,damage,reiToDmg,flag,require,desc) {
        const gun = type === 'shoot', wand = type === 'magic';
        const data = {name,type:'weapon',weaponType:type,range,damage,reiToDmg,durable:gun?900:480,
            value:damage,require:wand?{san:9}:{ps:gun?4:5},
            desc:desc+' 每次轮回再加 '+reiToDmg+' 点伤害。'+(gun?'每击消耗 1 颗子弹。':'')};
        if (gun) data.bullet = 'bullet';
        craft(id,data,flag,flag==='gateOpen'?6:10,require);
    }
    weapon('gateEdge','拆信长刃','melee',85,2500,680,'gateOpen',{gateNib:2,gateWax:1,iron:12,bellOre:8},'刀脊上有一行小字，“请沿虚线拆封”。');
    weapon('gateGun','投递栓炮','shoot',180,2200,620,'gateOpen',{gateNib:2,gateWax:1,circuit:2,iron:10},'能把一颗铅弹送到收信人手里。');
    weapon('gateRod','留白笔','magic',110,2300,660,'gateOpen',{gateNib:2,gateWax:1,gateInk:8,crystal:2},'把敌人从明天的日历上划掉。');
    weapon('gateAxe','刻界斧','melee',142,9400,2450,'gateLand',{gateGlass:3,gateFlint:24,gateWax:3,bellHeart:2},'把地平线当作斧刃的磨刀石。');
    weapon('gateRifle','午刻重铳','shoot',260,8400,2280,'gateTime',{gateGlass:3,gateDust:24,gateWax:3,nightCore:2},'枪响过了一天才传回来。');
    weapon('gateStaff','唤名杖','magic',175,9100,2340,'gateSoul',{gateGlass:3,gateInk:24,gateWax:3,auroraShard:1},'杖尖牵着所有走失过的名字。');
    weapon('gateDawn','第十封信','melee',260,25500,6400,'gateLetter9',{gateStar:12,gateGlass:6,gateFoil:8,gateWax:8},'给下一个独自出发的人。');
    craft('gateCoat',{name:'锚岩外骨骼',type:'equip',equipType:'body',value:3400,dmgMul:0.025,reiToAtk:0.35,
        desc:'减免 97.5% 伤害，每次轮回增伤 35%。门战抵消每回合 1 点偏移。'},
        'gateSaltWon',8,{gateFlint:18,gateNib:4,iron:18,gateWax:2});
    craft('gateGlove',{name:'拨针手甲',type:'equip',equipType:'hand',value:3600,reiToAtk:0.95,agileInc:25,
        desc:'每次轮回增伤 95%，射程 +25。门战初始多 2 格能量。'},
        'gateDialWon',8,{gateDust:18,gateNib:4,part:24,gateWax:2});
    craft('gateBand',{name:'无脸冠',type:'equip',equipType:'head',value:3400,reiToAtk:0.68,dmgMul:0.28,
        desc:'减免 72% 伤害，每次轮回增伤 68%。门战限时延长 2 回合。'},
        'gateChoirWon',8,{gateInk:18,gateNib:4,crystal:3,gateWax:2});
    craft('gateChain',{name:'返航锁链',type:'equip',equipType:'neck',value:7600,reiToAtk:1.35,agileInc:60,
        desc:'每次轮回增伤 135%，射程 +60。门战中折返成功挡下重击时，额外充能 2 点。'},
        'gateForgeWon',10,{gateFoil:6,gateGlass:4,gateWax:4,starSand:15});
    craft('gateBoots',{name:'无重力行靴',type:'equip',equipType:'foot',value:12500,reiToDef:0.42,reiToAtk:0.68,agileInc:60,
        desc:'每次轮回令所受伤害再减 42%、增伤 68%，射程 +60。每战首次贯穿少耗 1 格能量。'},
        'gateLetter3',12,{gateStar:4,gateGlass:4,gateDust:20,gateFoil:4});
    const unlocks = {gateOpen:'门箔、稳相针、拆信长刃、投递栓炮、留白笔',gateSaltWon:'锚岩外骨骼',
        gateDialWon:'拨针手甲',gateChoirWon:'无脸冠',gateLand:'刻界斧',gateTime:'午刻重铳',gateSoul:'唤名杖',
        gateForgeWon:'返航锁链',gateLetter3:'无重力行靴',gateLetter9:'第十封信'};
    // 各站按守路、首领、逆址三战编排。生命以百万等效生命计，攻击以万计。
    // 两段行动表在半血切换，后半轮从第一招重排。逆址追加一条常驻法则。
    const foes = {};
    function foe(id,key,name,hp,atk,guard,rank,score,law,reward) {
        const [opening,fury] = score.split('/');
        const data = {name,maxHp:Math.round(hp*1e6/guard),hpMul:guard,damage:atk*1e4,
            range:96+rank*10,chaseChance:0,reward,chanceGet:{},gate:true};
        MST_DATA[key] = data;
        foes[key] = {id,key,rank,opening,fury,law};
    }
    function line(id,rank,hp,atk,names,patterns,law) {
        const guard = rank<4 ? 600 : rank<7 ? 1200 : 2400;
        const source = routes.find(r=>r.path.includes(id));
        const raw = source ? source.raw : id === 'gatePost' ? 'gateInk' : ['gateFlint','gateDust','gateInk','gateFlint'][tail.indexOf(id)];
        const parts = names.split(' '), sets = patterns.split(' ');
        foe(id,id+'Guard',parts[0],hp,atk,guard,rank,sets[0],'',{gateNib:3,[raw]:6});
        foe(id,won(id),parts[1],hp*1.48,Math.ceil(atk*1.28),guard,rank+1,sets[1],rank>=6?law:'',{gateWax:3,[raw]:9});
        foe(id,id+'Shadow',parts[2],hp*2.15,Math.ceil(atk*1.75),guard,rank+2,sets[2],law,{gateGlass:2,gateWax:1});
        event(id+'Guard','击败'+parts[0]);
        event(won(id),'攻克'+PLACE_DATA[id].name+' · '+parts[1]);
        event(id+'Shadow','逆址 · '+parts[2]);
    }
    line('gatePost',0,360,124,'食邮鸦群 删址官 灰羽公证人','phpph/phphv pphps/phpsv pdhpsh/pshphv','echo');
    line('gateSalt',1,860,210,'盐骨刀螳 千里踏勘者 雪盐行刑队','phphv/hppsh psphp/hspdh phshdp/ehphps','stone');
    line('gateNeedle',2,1510,270,'落针隼 穿山长针 缝天人','dpvhs/phphe hpeps/psdhhv phespd/shpehp','echo');
    line('gateAtlas',3,2480,340,'空白蠹鲸 负城玄龟 地图尽头的巨人','hpsdp/pshep pshpev/hepshd hpdshe/eshphv','stone');
    line('gateDial',1,870,200,'迟到一刻的狼 灰昼报时人 永眠司辰','pdhph/psdpv pdhvp/hspdp vpshdp/dhpseh','toll');
    line('gatePendulum',2,1480,280,'逆行钟摆 铁索摆渡蛛 倒走的岁月','phdps/dhepv phvpsd/hpesph edpshp/shpdeh','rush');
    line('gateNoon',3,2520,325,'噬光飞舟 食日巨瞳 第二颗太阳','sdphp/dpehv epdhps/hepsdp dhepsv/hspdeh','toll');
    line('gateChoir',1,855,215,'吞字伶人 静默指挥家 哑剧独裁者','pephp/ehpsp pheps/epdph pehsph/shepdh','echo');
    line('gateMask',2,1560,255,'人皮纸鸢 千面殡仪师 夜游百相','pehps/dpshe ehpspd/shpepv pshepd/hdpehs','veil');
    line('gateName',3,2510,335,'抹名鬼车 碑林执笔者 失名众生','ehpdp/phesv psehpd/esphhv shepdv/hpehps','veil');
    line('gateForge',5,13200,650,'铜水祭司 环海铸匠 钢铁胎心','pshdpe/hpdseh hpepshd/dhspehv edhpshe/shpdhev','stone');
    line('gateSpine',6,26400,860,'索道蛛皇 断脊风龙 天穹缆车','pdhepvs/shedphp shepdhp/dhpehsv dehpshe/hepsdhv','rush');
    line('gateMirror',7,55200,1090,'逆潮潜航者 邮差的倒影 玻璃海啸','hepspd/shdphev epdhshv/hspehdp shpedhv/dhesphv','echo');
    line('gateArch',8,100800,1460,'门枢巨像 万世拒收者 另一位开门人','sdhpehp/ehpsdhv dhephsv/hesphds epdhshv/shdpehs','veil');
    const letters = [];
    const names = ['淹没的车站','未诞生的城','冻住的正午','错过的生日','留在井下的星','陌生的故乡','遗忘者的遗嘱','最后一位报童','寄信的你'];
    const stories = [
        '收件处在水下二十米。邮差借了艘船，信封上还粘着几粒水草。',
        '这里明年才动工。有人已经把门牌钉在一株向日葵上。',
        '每天十二点，塔下的女孩长大一岁。她寄来一双刚织好的小手套。',
        '“今年别再送我一盏灯了。把那个提灯的人带回来。”',
        '井里那颗星是旧邮袋的搭扣。阿杳在搭扣内侧刻了所有同伴的名字。',
        '这张地图上没有河流，只有你曾走过的脚印。连绕过第一棵树的那一步都在。',
        '“我的房子和船留给你。等你想起我是谁，再替我签收。”',
        '报童把九份明天的报纸叠好。只有一份登着邮差平安回家的消息。',
        '你摊开那封退信。落款就在手边，墨水还湿着。阿杳递给你一支笔，这一次，你写下了回信。'
    ];
    names.forEach((name,i)=>{
        const key = 'gateLetter'+(i+1);
        letters.push(key);
        const patterns = ['phdepsv/shpehdv','ephsdpv/dhesphv','sphdeph/hdpshev'];
        foe('gateArch',key,name,Math.round(190000*Math.pow(1.37,i)),2100+i*450,4000,10+i,
            patterns[i%3],['echo','stone','toll','rush','veil','echo rush','toll stone','veil echo','rush stone veil'][i],
            {gateStar:2,gateGlass:1});
        event(key,'死信第 '+(i+1)+' 封 · '+name);
    });
    const tasks = {};
    function task(id,flag,label,hours,need,story,dials) {
        event(flag,label);
        tasks[id] = {id,flag,label,hours,need,story,dials};
    }
    routes.forEach(r=>task(r.path[2],r.stamp,'压印'+r.label,3,{[r.raw]:15,gateWax:2,gateGlass:2},r.clue));
    task('gatePost','gateJoined','拼合三标',4,{gateFoil:8,gateWax:4,auroraShard:1},'三张薄片拼成一个空心圆。圆里的海浪朝天上打去，船坞就在浪尖。',[2,4,1]);
    task('gateForge','gateRing','浇铸门环',6,{gateFlint:18,gateFoil:6,iron:24,gateWax:3},'这只圆环的内侧比外侧长。接下来要替它找一条足够长的索。');
    task('gateSpine','gateCable','张紧返航索',4,{gateDust:18,wire:24,gateGlass:2,battery:6},'绳索一端系在本地。无论将来去哪里，都有路可以回家。');
    task('gateMirror','gateHome','锚定此岸',5,{gateInk:18,gateGlass:3,starSand:16},'一只手从镜面伸出来，阿杳抓住了绳子。她终于看见自己的影子落在脚下。',[1,3,4]);
    task('gateArch','gateReady','点亮万址之门',8,{gateFoil:12,gateGlass:4,gateWax:6,gateDust:20,battery:10},
        '门环亮起，地标、时标、名标依次应答。阿杳按住了寄发杆。“目的地那一栏，留给下一张地图。”门缝里落下九封无人签收的死信。',[4,2,3]);
    function present(s,id) {
        const p = s.world.pos;
        return s.currentScene === id && ExpAtlas.siteAt(p.x,p.y) === id && !ExpWorld.lockReason(s,id);
    }
    function keys(id) {
        const list = [id+'Guard',won(id),id+'Shadow'];
        return id === 'gateArch' ? list.concat(letters) : list;
    }
    function barrier(s,id) {
        const t = tasks[id];
        if (!t || done(s,t.flag)) return '';
        const route = routes.find(r=>r.path[2] === id);
        if (id==='gatePost') return marks(s)<3 ? '收集地标、时标、名标后回到退信总局。' : '';
        if (route) {
            if (!clear(s,id)) return '先击败当地首领。';
            if (!done(s,id+'Shadow')) return '击败本站逆址敌人。';
            if (!route.path.slice(0,2).some(k=>done(s,k+'Shadow')))
                return '在'+route.path.slice(0,2).map(k=>PLACE_DATA[k].name).join('或')+'完成一场逆址战。';
            return '';
        }
        if (id==='gateArch') {
            if (!clear(s,id)) return '先击败万世拒收者。';
            if (shadows(s)<8) return '完成 8 处不同的逆址战。';
        } else if (!done(s,id+'Guard')) return '先击败当地守路者。';
        return '';
    }
    function lock(s,key) {
        const f = foes[key],id = f.id,t = tasks[id];
        if (letters.includes(key)) {
            if (!done(s,'gateReady')) return '先点亮万址之门。';
            if (letters.indexOf(key)>depth(s)) return '上一封死信仍未签收。';
            if (key==='gateLetter9' && shadows(s)<14) return '集齐 14 枚逆址印记。';
        } else if (key===won(id)) {
            if (!done(s,id+'Guard')) return '先击败守路者。';
            if (tail.slice(0,3).includes(id) && !done(s,t.flag)) return '先'+t.label+'。';
        } else if (key===id+'Shadow' && !clear(s,id)) return '先击败本站首领。';
        return '';
    }
    function available(s,key) {
        return !!foes[key] && present(s,foes[key].id) && !lock(s,key);
    }
    function win(s,key) {
        if (!available(s,key)) return false;
        mark(s,key);
        return true;
    }
    // 三环各有五档。转动任意一环时，顺时针方向的下一环也前进一档。
    function turn(dials,i) {
        return dials.map((v,j)=>j===i || j===(i+1)%3 ? (v+1)%5 : v);
    }
    const aligned = (t,dials) => !t.dials || (Array.isArray(dials) && dials.length===3 && t.dials.every((n,i)=>n===dials[i]));
    const stocked = (s,t) => Object.keys(t.need).every(k=>s.boxSaveData.bag.things[k]>=t.need[k]);
    function install(s,id,dials) {
        const t = tasks[id];
        if (!t || !present(s,id) || done(s,t.flag) || barrier(s,id) || !aligned(t,dials) || !stocked(s,t)) return false;
        if (!ExpWorld.spend(s,t.need)) return false;
        mark(s,t.flag);
        return true;
    }
    function supplies(s) {
        const need = {};
        for (const t of Object.values(tasks)) {
            if (done(s,t.flag)) continue;
            for (const [k,n] of Object.entries(t.need)) need[k]=(need[k]||0)+n;
        }
        // 门箔按整批折算，且先给后续工程留够铜线和星砂。
        const recipe=MAKE_DATA.gateFoil, raw={...need};
        const batches=Math.max(0,Math.ceil(((need.gateFoil||0)-(s.boxSaveData.bag.things.gateFoil||0))/recipe.amount));
        delete raw.gateFoil;
        if (batches) for (const [k,n] of Object.entries(recipe.require)) raw[k]=(raw[k]||0)+batches*n;
        return {need,raw,batches};
    }
    function goal(s) {
        if (!done(s,'snowNight')) return '先在零号站台完成暴雪夜班，击败极夜追猎者。';
        if (!clear(s,'gatePost')) return '一封署着你名字的退信到了。前往退信总局，夺回三条邮路。';
        if (marks(s)<3) return '三线顺序自选。每线攻克三站，在末站和前两站之一赢得逆址战，再到末站压印。';
        if (!done(s,'gateJoined')) return '带上门箔、封蜡和极光棱晶，回退信总局拼合三标。';
        for (const id of tail) {
            const t = tasks[id];
            if (clear(s,id) && done(s,t.flag)) continue;
            const action = !done(s,id+'Guard') ? '击败守路者' : (!done(s,t.flag) ? (barrier(s,id)||t.label) : '击败首领');
            return PLACE_DATA[id].name+' · '+action;
        }
        if (depth(s)===9) return '第十封信已经写好。门环维持待机，目的地仍是空白。';
        if (depth(s)===8 && shadows(s)<14) return '补齐 14 处逆址印记，解封最后一封死信。';
        return '门环已通电，等待接入新地图。万址之门旁还有 '+(9-depth(s))+' 封死信。';
    }
    // 手记顶端保留正在进行的邮路和缺印的位置，坐标仍需自己走过去。
    function targets(s) {
        if (!done(s,'snowNight')) return [];
        if (!clear(s,'gatePost')) return ['gatePost'];
        if (marks(s)<3) return routes.filter(r=>!done(s,r.stamp)).map(r=>{
            const [a,b,c] = r.path;
            if (!clear(s,a)) return a;
            if (!clear(s,b) || (!done(s,a+'Shadow') && !done(s,b+'Shadow'))) return b;
            return c;
        });
        if (!done(s,'gateJoined')) return ['gatePost'];
        const next = tail.find(id=>!clear(s,id));
        if (next) return [next];
        if ((!done(s,'gateReady') && shadows(s)<8) || (depth(s)===8 && shadows(s)<14))
            return ids.filter(id=>!done(s,id+'Shadow'));
        return ['gateArch'];
    }
    root.ExpGate = {ids,sites,foes,routes,tail,letters,stories,unlocks,tasks,won,done,clear,marks,shadows,depth,
        keys,barrier,lock,available,win,turn,aligned,stocked,install,goal,targets,supplies};
})(window);
