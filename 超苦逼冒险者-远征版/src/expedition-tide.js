// 浮灯群岛。保存出航编号和每一手指令，读档重放，避免中途换图或重复结算。
(function(root){
    'use strict';
    const W=ExpWorld;
    const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
    const keys=Object.keys;
    const zones=[
        {name:'芦苇浅湾',goal:1,steps:7,desc:'浮标里有个小孩的声音。“你们那边的岸，会走吗？”跟着芦花找到第一座塔。',
            story:'灯光扫过水面，一排小屋正慢慢游开。有人用窗帘打旗语。“我们叫鲸背镇。每年这时候，总有一盏灯告诉我们往哪儿去。”',
            prize:{pearlFog:2,glowKelp:5}},
        {name:'沉帆海峡',goal:2,steps:7,desc:'断桅像长在海里的枯树林。潜水员说，风一吹，沉船会唱起当年的引航歌。',
            story:'第二束光穿过了几百面水下的帆。最小的帆上补着一整张地图。弧线交汇处，画了一头正驮着房屋换气的鲸。',
            prize:{pearlFog:3,shellPlate:5}},
        {name:'长夜冰海',goal:3,steps:7,desc:'鲸背镇的屋檐结冰了。鲸妈妈在冰下听得见歌，却找不到透气的水面。',
            story:'三束灯光在一处冰窟交会。鲸妈妈跃出水面，镇上的孩子把一排小船放进浪里。船舱都叠成了两层，你赶紧抄下这套装箱法。',
            prize:{whaleAmber:1,pearlFog:4,shellPlate:3}},
        {name:'风暴眼',goal:3,steps:9,desc:'云里又响起那首歌。深入九段风暴航道，带回更多透镜和货物，刷新单航次纪录。',
            story:'风眼里没有雷声。鲸群围成一圈，小鲸在正中间学唱第一句。每年风暴季，拾光号都能来听它唱到哪儿了。',
            prize:{whaleAmber:2,pearlFog:5,shellPlate:5}}
    ];
    const rules=[
        '透镜箭头与潮位一致时，打捞不伤船。',
        '沉船附送一块护板，可抵消下一次触礁或打捞损伤，最多携带一块。',
        '连续直行会结冰，从第二次直行起每段多耗 1 电。换线破冰，进灯塔不受影响。',
        '涨潮时北线、退潮时南线有雷暴，额外损失 1 点船体。可等潮避雷。'
    ];
    zones.forEach((z,i)=>{z.rule=rules[i];});
    const plans={
        boat:{name:'拾光号', hours:3, need:{wood:12,iron:6,scrap:6,wire:4},desc:'建一艘无人打捞船。所有基地共用，初始船体 5、电量 8。'},
        hull:{name:'双层船壳', hours:2, need:{pearlFog:3,iron:8,wood:6},desc:'船体上限与出发船体增加 2 点。'},
        cell:{name:'深循环电池', hours:2, need:{pearlFog:4,battery:3,wire:4},desc:'电量上限与出发电量增加 2 点。'},
        vane:{name:'潮汐舵', hours:3, need:{pearlFog:5,shellPlate:4,part:6},desc:'每航次第一次等潮不耗电。'},
        net:{name:'拢雾网', hours:3, need:{pearlFog:6,shellPlate:6,whaleAmber:1},desc:'每次取回透镜时多打捞 1 颗雾珠。'}
    };
    const names={lens:'透镜',reef:'虹贝礁',wreck:'沉船',flow:'顺流',grove:'藻林',port:'船坞',radio:'奇遇',light:'灯塔',start:'起航'};
    function fresh(){
        return {parts:{},serial:0,wins:[0,0,0,0],best:0,found:{},stores:{},active:null};
    }
    const data=s=>s.world.tide||fresh();
    const unlocked=(t,z)=>Number.isInteger(z)&&!!zones[z]&&(!z||!!t.wins[z-1]);
    const add=(stock,give)=>{for(const id of keys(give))stock[id]=(stock[id]||0)+give[id];};
    const contents=items=>keys(items).map(id=>ITEM_DATA[id].name+' ×'+items[id]).join('、');
    const stocked=(s,cost)=>keys(cost).every(id=>(W.stock(s)[id]||0)>=cost[id]);
    const limits=(t,gulf)=>({hull:t.parts.hull?7:5,charge:8+(t.parts.cell?2:0)+(gulf?1:0)});
    // 每两个航段有一处透镜，间隔足以从最北航道切换到最南航道。
    function chart(zone,serial){
        let seed=(serial*3911+zone*1871+71171)%2147483646+1;
        const roll=n=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n);};
        const grid=[[null,{kind:'start'},null]],steps=zones[zone].steps;
        const start=roll(4);
        for(let x=1;x<steps;x++){
            const even=x%2===0, point=roll(3);
            const kinds=even?['lens','wreck',roll(2)?'port':'flow']:['radio',roll(2)?'reef':'wreck',roll(2)?'grove':'flow'];
            const row=[];
            for(let i=0;i<3;i++){
                const kind=kinds[i];
                const n={kind,high:!!roll(2),index:(start+Math.floor(x/2))%4};
                row[(point+i)%3]=n;
            }
            // 第一程的中道必有呼叫，便于熟悉无线电和选择操作。
            if(x===1)[row[point],row[1]]=[row[1],row[point]];
            if(!even&&zone===3&&x===5)row[1]={kind:'flow'};
            grid.push(row);
        }
        grid.push([null,{kind:'light'},null]);
        return grid;
    }
    function create(t){
        const a=t.active, max=limits(t,a.gulf);
        return {map:chart(a.zone,t.serial),zone:a.zone,max,hull:max.hull,charge:max.charge,lenses:0,
            path:[1],high:!!(t.serial%2),held:false,waits:0,patch:false,shield:false,loot:{},pending:null,
            note:'点亮圈或下方选项前进，点远处航点查看说明。每段结束时潮位互换。',finished:false,points:0};
    }
    function step(t,v,cmd){
        const x=v.path.length,z=v.zone,seg=zones[z],r=v.path[x-1];
        const info={reason:'',hours:0.5,hull:0,charge:0,cost:0,loot:{},name:'',text:''};
        const fail=reason=>Object.assign(info,{reason});
        if(v.finished)return fail('已经靠岸');
        if(v.pending){
            if(cmd!=='a'&&cmd!=='b')return fail('请先回应无线电');
            const q=v.pending.choices[cmd==='a'?0:1];
            Object.assign(info,q,{hours:0,cost:Math.max(0,-q.charge)});
        }else if(cmd==='wait'){
            if(v.held)return fail('本段已等过潮');
            info.name='等潮';
            info.cost=t.parts.vane&&!v.waits?0:1;
            info.charge=-info.cost;
            info.text='锚链收起。潮水换了方向。';
        }else if(cmd==='patch'){
            if(v.patch)return fail('本航次已经修补过');
            if(v.hull>=v.max.hull)return fail('船体完好');
            info.name='修补';info.hull=2;info.text='贴好补片，船舱不再进水。';
        }else{
            if(!Number.isInteger(cmd)||Math.abs(cmd-r)>1||!v.map[x][cmd])return fail('只能进入下一列相邻航道');
            const node=v.map[x][cmd],kind=node.kind,aligned=v.high===node.high;
            info.name=names[kind];info.cost=1;
            switch(kind){
                case 'lens':
                    info.loot={pearlFog:t.parts.net?2:1};
                    info.hull=aligned?0:z===3?-2:-1;
                    info.text=aligned?'顺潮捞回一枚透镜。':'顶着浪捞回一枚透镜，船壳擦伤。';
                    break;
                case 'wreck':
                    info.cost=2;
                    info.loot=z===0?{scrap:4,iron:3}:z===1?{copperOre:4,wire:3}:z===2?{saltpeter:8,battery:2}:{gem:1,circuit:2};
                    info.text='绞盘拉出一口漏水的货箱。';break;
                case 'reef':
                    info.hull=v.high?-1:-2;
                    info.loot=z?{shellPlate:3,pearlFog:1}:{pearlFog:1,fish:3};
                    info.text='水下的贝群一齐合上了壳。';break;
                case 'grove':
                    info.loot={glowKelp:4,fish:3};info.text='一网捞起一片细碎的月光。';break;
                case 'port':
                    info.hull=2;info.text='船坞帮忙补好了船底。';break;
                case 'flow':
                    info.cost=0;info.charge=1;info.text='放开螺旋桨，让海流倒推发电。';break;
                case 'radio':
                    info.contact=ExpIslands.get(z,node.index);
                    info.text='无线电传来呼叫。';break;
                case 'light':
                    info.text=v.lenses>=seg.goal?'透镜就位，灯塔亮了！':'透镜不足，货物照常归港。';
                    if(v.lenses>=seg.goal)info.loot=seg.prize;
                    break;
            }
            if(z===1&&kind==='wreck'){
                info.shield=true;
                info.text+=' 船舷装上了护板。';
            }else if(z===1&&v.shield&&info.hull<0){
                info.shield=false;
                info.hull=0;
                info.text=kind==='lens'?'护板挡下撞击，捞到一枚透镜。':'护板替你挡下了贝群。';
            }
            if(z===2&&kind!=='light'&&cmd===r&&v.path[x-2]===r){
                info.cost++;info.effect='结冰';
            }
            if(z===3&&cmd===(v.high?0:2)){
                info.hull--;info.effect='雷暴';
            }
            info.charge-=info.cost;
        }
        if(v.charge<info.cost)return fail('船电不足');
        if(v.hull+info.hull<=0)return fail('船体无法承受');
        info.charge=Math.min(v.max.charge-v.charge,info.charge);
        info.hull=Math.min(v.max.hull-v.hull,info.hull);
        return info;
    }
    function advance(t,v,cmd){
        const q=step(t,v,cmd);
        if(q.reason)return q;
        v.charge+=q.charge;v.hull+=q.hull;
        if(q.shield!==undefined)v.shield=q.shield;
        add(v.loot,q.loot);
        v.note=q.text+(keys(q.loot).length?' '+contents(q.loot):'');
        if(cmd==='wait'){v.waits++;v.held=true;v.high=!v.high;}
        else if(cmd==='patch')v.patch=true;
        else if(v.pending)v.pending=null;
        else {
            const node=v.map[v.path.length][cmd];
            v.path.push(cmd);v.held=false;v.high=!v.high;
            if(node.kind==='lens')v.lenses++;
            if(node.kind==='radio')v.pending=q.contact;
            if(node.kind==='light'){
                v.finished=true;
                v.lit=v.lenses>=zones[v.zone].goal;
                v.points=100*v.lenses+v.hull*10+v.charge*5+keys(v.loot).reduce((a,id)=>a+v.loot[id],0);
            }
        }
        return q;
    }
    function replay(t){
        if(!t.active)return null;
        const v=create(t);
        for(const cmd of t.active.moves){
            if(advance(t,v,cmd).reason||v.finished)throw Error('航行指令无效');
        }
        return v;
    }
    // 只允许航线能产出的物资留在码头。船坞、货栈与航程均为可选旧档字段。
    const goods=new Set(['pearlFog','shellPlate','whaleAmber','glowKelp','fish','scrap','iron','copperOre','wire','saltpeter','battery','gem','circuit']);
    zones.forEach((zone,z)=>{
        for(let i=0;i<4;i++)for(const c of ExpIslands.get(z,i).choices)keys(c.loot).forEach(k=>goods.add(k));
    });
    function clean(raw,bases){
        const ok=pass=>{if(!pass)throw Error('浮灯群岛存档无效，请检查船坞、航程或货栈');};
        const record=o=>o&&typeof o==='object'&&!Array.isArray(o);
        const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9;
        const t=fresh();
        if(raw===undefined)return t;
        ok(record(raw)&&count(raw.serial)&&count(raw.best)&&record(raw.parts)&&record(raw.found)&&record(raw.stores));
        t.serial=raw.serial;t.best=raw.best;
        ok(Array.isArray(raw.wins)&&raw.wins.length===4);
        raw.wins.forEach((n,z)=>{ok(count(n)&&(!n||unlocked(t,z)));t.wins[z]=n;});
        ok(t.wins.reduce((a,b)=>a+b,0)+(raw.active?1:0)<=t.serial);
        for(const key of keys(raw.parts)){
            ok(own(plans,key)&&raw.parts[key]===true);t.parts[key]=true;
        }
        ok(t.parts.boat||!t.serial&&!keys(t.parts).length);
        for(const key of keys(raw.found)){
            ok(/^[0-3][0-3]$/.test(key)&&[1,2,3].includes(raw.found[key]));
            t.found[key]=raw.found[key];
        }
        for(const key of keys(raw.stores)){
            const store=raw.stores[key];
            ok(own(bases,key)&&record(store));t.stores[key]={};
            for(const id of keys(store)){
                ok(goods.has(id)&&Number.isSafeInteger(store[id])&&store[id]>0&&store[id]<=1e12);
                t.stores[key][id]=store[id];
            }
        }
        if(raw.active!==null){
            const a=raw.active;
            ok(record(a)&&typeof a.home==='string'&&own(bases,a.home)&&unlocked(t,a.zone)&&
                typeof a.gulf==='boolean'&&Array.isArray(a.moves)&&a.moves.length<=28);
            t.active={home:a.home,zone:a.zone,gulf:a.gulf,moves:a.moves.slice()};
            replay(t);
        }
        return t;
    }
    function check(s,op,value){
        const t=data(s),b=W.atBase(s);
        const job={reason:'',hours:0,need:{}};
        const fail=reason=>Object.assign(job,{reason});
        if(s.currentScene!=='home'||!b)return fail('请进入基地再操作');
        if(!b.buildings.bigBox.own)return fail('本基地需要大箱子');
        if(op==='claim'||op==='take')return job;
        if(!s.boxSaveData.scienceTable.things.wiring)return fail('请先研究电工基础');
        if(t.active){
            if(t.active.home!==W.here(s))return fail('请回到出发基地「'+s.world.bases[t.active.home].name+'」接管拾光号');
            if(op==='return'){job.hours=0.5;return job;}
            if(op!=='move')return fail('请在归港后操作');
            Object.assign(job,step(t,replay(t),value));
            if(value==='patch')job.need={tidePatch:1};
        }else if(op==='build'){
            if(!own(plans,value)||t.parts[value]||value!=='boat'&&!t.parts.boat)return fail('当前无法改装');
            Object.assign(job,plans[value]);
        }else if(op==='launch'){
            if(!t.parts.boat||!unlocked(t,value))return fail('航线尚未开放');
            if(t.serial>=1e9)return fail('航次达到上限');
            job.grid=b.grid&&b.grid.energy>=4&&b.grid.used<=1e12-4?4:0;
            job.need=job.grid?{wood:2}:{wood:2,battery:1};
            job.hours=0.5;
        }else return fail('没有正在进行的航行');
        if(!job.reason&&!stocked(s,job.need))return fail(value==='patch'?'缺少船用补片':'物资不足');
        return job;
    }
    function unload(s,t,bag){
        const home=W.here(s),store=t.stores[home]||{},box=bag?s.boxSaveData.bag:W.atBase(s).boxes.bigBox;
        const took={};
        for(const item of keys(store)){
            const prev=box.things[item]||0;
            if(!prev&&keys(box.things).length>=box.size)continue;
            const count=Math.min(store[item],1e12-prev);
            if(!count)continue;
            box.things[item]=prev+count;took[item]=count;
            if(!(store[item]-=count))delete store[item];
        }
        if(!keys(store).length)delete t.stores[home];
        return took;
    }
    function act(s,op,value){
        const job=check(s,op,value);
        if(job.reason)return job;
        const t=s.world.tide=data(s);
        if(op==='claim'||op==='take'){
            const took=unload(s,t,op==='take');
            job.note=keys(took).length?'已领取 '+contents(took):'没有空位，请先整理物品。';
            return job;
        }
        if(!W.spend(s,job.need))return {reason:'物资不足'};
        if(op==='build'){
            t.parts[value]=true;
            job.note='装配完成 · '+plans[value].name;
        }else if(op==='launch'){
            if(job.grid){
                const g=W.atBase(s).grid;
                g.energy-=4;g.used+=4;
            }
            t.serial++;
            t.active={home:W.here(s),zone:value,moves:[],gulf:s.placeSaveData.gulf.visited};
            job.note='第 '+t.serial+' 航次 · 出发前往'+zones[value].name;
        }else{
            const v=replay(t),z=v.zone,a=t.active;
            if(op==='move'){
                if(v.pending){
                    const node=v.map[v.path.length-1][v.path[v.path.length-1]];
                    const key=''+z+node.index;
                    t.found[key]=(t.found[key]||0)|(value==='a'?1:2);
                }
                advance(t,v,value);
                a.moves.push(value);
                if(!v.finished)return job;
            }else{
                for(const id of keys(v.loot))if(!(v.loot[id]=Math.floor(v.loot[id]/2)))delete v.loot[id];
            }
            const first=v.lit&&!t.wins[z];
            if(v.lit){
                t.wins[z]++;
                if(z===3)t.best=Math.max(t.best,v.points);
            }
            job.report={zone:z,first,lit:!!v.lit,rescued:!v.finished,loot:v.loot,points:v.points,lenses:v.lenses};
            job.note=zones[z].name+' · '+(v.lit?'点亮灯塔':v.finished?'平安归港':'呼叫救援')+' · '+(contents(v.loot)||'空舱');
            if(!t.stores[a.home])t.stores[a.home]={};
            add(t.stores[a.home],v.loot);
            unload(s,t,false);
            t.active=null;
        }
        W.log(s,'浮灯群岛 · '+job.note);
        return job;
    }
    root.ExpTide={zones,plans,names,data,limits,unlocked,clean,replay,check,step,act,contents};
})(window);
