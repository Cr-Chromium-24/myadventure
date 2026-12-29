'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const g=vm.createContext({React:{},jQuery:{}});g.window=g;
const read=name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8');
for(const id of ['lib','data_item','data_studio','data_event','data_place','data_mst','data_dungeon','expedition-data','expedition-snow','expedition-gate-sites','expedition-gate','expedition-gate-duel','data','expedition-atlas','expedition-grid','expedition-facilities','expedition-factory','expedition-robots','expedition-world','expedition-survey','expedition-post','expedition-islands','expedition-tide','expedition-save'])
    vm.runInContext(read(id),g,{filename:id});
const init=read('main').split('var MainComponent = React.createClass({')[1].split('getInitialState:')[1].split('childContextTypes:')[0].trim().replace(/,$/,'');
const fresh=vm.runInContext('('+init+')',g);
const {ExpWorld:W,ExpTide:T,ExpSave:S,ExpGrid:G,ExpRobots:R}=g;
const reload=s=>S.restore(S.pack(s),fresh());
const Q=g.ExpGate,D=g.ExpGateDuel,A=g.ExpAtlas;
function build(rounds,weapon='nightmare',eq=['forgetShoe','forgetClaw','nightWatch','ferryMail','auroraLantern'],marks=0,shadows=0){
    const s=fresh();
    s.generation=rounds;
    const level=rounds*4;
    Object.assign(s.skill,{melee:level,shoot:level,magic:level,def:level,agile:level,fighter:Math.floor(rounds/3),physique:Math.min(10,Math.floor(rounds/4)),durable:4});
    s.playerState.san.amount=500;
    for(const k of eq){
        s.currentEquip[g.ITEM_DATA[k].equipType]=k;
        s.boxSaveData.bag.things[k]=1;
    }
    s.defaultWeapon=[weapon,weapon];s.boxSaveData.bag.things[weapon]=2;s.boxSaveData.bag.things.gateCell=2;
    for(const r of Q.routes.slice(0,marks))s.eventSaveData[r.stamp].experienced=true;
    for(const id of Q.ids.slice(0,shadows))s.eventSaveData[id+'Shadow'].experienced=true;
    return s;
}
const middle=['forgetShoe','gateGlove','nightWatch','gateCoat','gateBand'];
const high=['gateBoots','gateGlove','gateChain','gateCoat','gateBand'];
// 直接在测试里套用正常战斗的伤害与射程方法。
const combatSource=read('main').split('var BattleComponent = React.createClass({')[1];
const methods={};
for(const k of ['getPlayerDamage','getDamageBuffType','matchesBeat','getMstDamage','getChance']){
    methods[k]=vm.runInContext('(function'+combatSource.split(k+':function')[1].split('\n    },')[0]+'\n})',g);
}
function stats(s,k){
    const m=g.MST_DATA[k],w=s.defaultWeapon[0];
    const getMaxState=t=>100*(1+(s.skill[t==='san'||t==='ps'?'durable':'physique']||0));
    const b={...methods,context:{...s,mstState:m,getMaxState},props:{mst:k,prefix:{},raid:true},step:0};
    return D.profile(s,D.info(k),b.getPlayerDamage(w),b.getMstDamage(m.damage),b.getChance(w),0,w);
}
// 每回合只保留少量分支，同等进度时优先降低偏移并留下能量。
function trial(s,k,profile,limit=18){
    const m=g.MST_DATA[k],st=profile||stats(s,k);
    let q=[{v:D.start(s,k),path:[],sum:0}],best=0;
    const hp=m.maxHp;
    while(q.length){
        let pool=[],seen=new Set();
        for(const {v,path,sum} of q){
            for(const a of ['draw','guard','burst']){
                const n=D.step(s,v,a,st);
                if(!n)continue;
                const route=[...path,a],loss=sum+n.taken;
                if(n.end==='胜利'&&loss<100*(s.skill.physique+1))return {won:true,route,loss,turn:n.turn,drift:n.drift};
                if(n.end||loss>=100*(s.skill.physique+1))continue;
                const key=[n.hp,n.power,n.last,n.signed,n.phase,n.step,n.drift].join();
                if(seen.has(key))continue;
                seen.add(key);
                best=Math.max(best,1-n.hp/hp);
                pool.push({v:n,path:route,sum:loss,score:n.hp/hp-1.5*n.signed+0.009*n.drift-0.028*n.power+loss/1500});
            }
        }
        pool.sort((a,b)=>a.score-b.score);
        q=pool.slice(0,limit);
    }
    return {won:false,best};
}

function visit(s,id){
    s.currentScene='branch';
    s.world.pos={...A.sites[id]};
    A.reveal(s.world,s.world.pos.x,s.world.pos.y,3);
    assert.equal(W.enter(s,'place'),'',id);
    assert.ok(R.items(s,{type:'gatherer'},id).some(k=>['gateFlint','gateDust','gateInk'].includes(k)));
}
function fight(s,key){
    assert.equal(Q.win(s,key),true,key);
    assert.ok(Q.done(s,key));
}
function install(s,id){
    const t=Q.tasks[id],bag=s.boxSaveData.bag.things;
    assert.equal(Q.barrier(s,id),'',id);
    for(const k in t.need)delete bag[k];
    assert.equal(Q.install(s,id,t.dials),false,'缺少材料不能安装');
    Object.assign(bag,t.need);
    let dial=[0,0,0];
    if(t.dials){
        assert.equal(Q.install(s,id,dial),false,'校准失败不消耗材料');
        const queue=[dial],seen=new Set();
        while(queue.length){
            dial=queue.shift();
            if(Q.aligned(t,dial))break;
            if(seen.has(dial.join()))continue;
            seen.add(dial.join());
            for(let j=0;j<3;j++)queue.push(Q.turn(dial,j));
        }
        assert.ok(Q.aligned(t,dial),id);
    }
    assert.equal(Q.install(s,id,dial),true,id);
    assert.equal(Q.install(s,id,dial),false);
    for(const k in t.need)assert.equal(bag[k],undefined);
}
test('万址之门所有敌人高于雪线及满词缀地牢，远征版的旧档自动补上新字段',()=>{
    const enemies=Object.keys(Q.foes).map(k=>g.MST_DATA[k]);
    assert.equal(enemies.length,51);
    assert.equal(new Set(enemies.map(m=>m.name)).size,51);
    const hp=m=>m.maxHp*m.hpMul;
    const weak=Math.min(...enemies.map(hp)),atk=Math.min(...enemies.map(m=>m.damage));
    const dungeon=Object.values(g.DUNGEON_DATA).flatMap(f=>Object.keys(f.mst).map(k=>g.MST_DATA[k]));
    assert.equal(weak,360000000);
    assert.equal(atk,1240000);
    assert.ok(weak>Math.max(...dungeon.map(m=>m.maxHp*(m.hpMul||1)))*(1+g.PREFIX_DATA.fat.buff)*10);
    assert.ok(atk>Math.max(...dungeon.map(m=>m.damage))*(1+g.PREFIX_DATA.atk.buff)*10);
    for(const m of [g.MST_DATA.lastDriver,g.MST_DATA.polarHunt]){
        assert.ok(weak>=10*hp(m)&&weak<=100*hp(m));
        assert.ok(atk>=10*m.damage&&atk<=100*m.damage);
    }
    for(const [k,f] of Object.entries(Q.foes)){
        for(const move of f.opening+f.fury)assert.ok(D.moves[move]);
        for(const c of D.orders[k]||'')assert.ok(f.fury.includes(c),k);
        for(const item of Object.keys(g.MST_DATA[k].reward))assert.ok(g.ITEM_DATA[item]);
        for(const law of f.law.split(' '))if(law)assert.ok(D.laws[law]);
    }
    const snap=S.pack(fresh());
    snap.eventSaveData.snowNight.experienced=true;
    for(const group of [snap.placeSaveData,snap.eventSaveData,snap.durableSaveData]){
        for(const k of Object.keys(group))if(k.startsWith('gate'))delete group[k];
    }
    const s=S.restore(snap,fresh());
    assert.ok(W.known(s,'gatePost')&&!W.known(s,'gateAtlas'));
    assert.ok(s.placeSaveData.gateName.resource);
    assert.equal(s.durableSaveData.gateAxe,0);
    assert.equal(Q.shadows(s),0);
    assert.equal(Q.done(s,'gateReady'),false);
});
test('三条路线可按六种顺序完成，转生、压印、工程、存读、死信及终点均可衔接',()=>{
    for(const order of ['012','021','102','120','201','210']){
        let s=fresh();
        assert.ok(W.lockReason(s,'gatePost'));
        s.eventSaveData.snowNight.experienced=true;
        visit(s,'gatePost');
        assert.ok(!Q.win(s,'gateOpen'));
        assert.ok(!Q.win(s,'gateSaltGuard'));
        fight(s,'gatePostGuard');fight(s,'gateOpen');
        assert.equal(Q.supplies(s).batches,7);
        assert.equal(Q.supplies(s).raw.wire,66);
        assert.equal(Q.targets(s).length,3);
        assert.ok(Q.barrier(s,'gatePost'));
        for(const pos of order){
            const r=Q.routes[+pos];
            for(const id of r.path){
                visit(s,id);
                const [guard,boss,shadow]=Q.keys(id);
                assert.ok(!Q.win(s,boss)&&!Q.win(s,shadow));
                fight(s,guard);fight(s,boss);
                if(id!==r.path[1])fight(s,shadow);
            }
            install(s,r.path[2]);
            s.currentScene='branch';s=reload(s);
        }
        assert.equal(Q.marks(s),3);
        assert.equal(Q.shadows(s),6);
        assert.equal(Q.targets(s)[0],'gatePost');
        s.boxSaveData.bag.things.blood=3;
        assert.equal(W.rebirth(s,'fighter'),'');
        assert.equal(Q.marks(s),3);
        visit(s,'gatePost');install(s,'gatePost');
        for(const id of Q.tail){
            visit(s,id);
            const [guard,boss,shadow]=Q.keys(id);
            assert.ok(Q.barrier(s,id));
            fight(s,guard);
            if(id!=='gateArch'){
                assert.equal(Q.available(s,boss),false);
                install(s,id);
            }
            fight(s,boss);
            if(id==='gateForge')fight(s,shadow);
        }
        assert.ok(Q.barrier(s,'gateArch'));
        assert.ok(!Q.win(s,'gateLetter1'));
        fight(s,'gateArchShadow');
        install(s,'gateArch');
        assert.equal(Object.keys(Q.supplies(s).need).length,0);
        assert.equal(Q.shadows(s),8);
        assert.ok(!Q.win(s,'gateLetter2'));
        Q.letters.slice(0,8).forEach(k=>fight(s,k));
        assert.equal(Q.win(s,'gateLetter9'),false);
        assert.equal(Q.targets(s).length,6);
        for(const id of Q.ids){
            if(Q.done(s,id+'Shadow'))continue;
            visit(s,id);fight(s,id+'Shadow');
        }
        visit(s,'gateArch');fight(s,'gateLetter9');
        s.currentScene='branch';s=reload(s);
        assert.equal(Q.shadows(s),14);assert.equal(Q.depth(s),9);
        assert.equal(Q.done(s,'gateReady'),true);
        assert.equal(W.here(s),W.key(A.sites.gateArch));
    }
});
test('51 战存在使用实装装备的通关路线，全程牵引无法通关，末战需要签收',()=>{
    const s=build(60,'gateAxe',high,3,14);
    for(const key of Object.keys(Q.foes)){
        const p=stats(s,key);
        const r=trial(s,key,p,35);
        assert.ok(r.won,key);
        assert.ok(r.turn>=5&&r.turn<=D.limit(s,Q.foes[key]));
        let v=D.start(s,key);
        for(const a of r.route)v=D.step(s,v,a,p);
        assert.equal(v.signed,(D.orders[key]||'').length);
        assert.equal(v.end,'胜利');
        v=D.start(s,key);
        while(!v.end)v=D.step(s,v,'draw',p);
        assert.notEqual(v.end,'胜利',key);
    }
    const early=build(25);
    for(const k of ['gatePostGuard','gateOpen'])assert.ok(trial(early,k,null,35).won);
    const mid=build(29,'gateEdge',middle,0,2);
    for(const r of Q.routes)assert.ok(trial(mid,r.path[2]+'Shadow',null,35).won);
    const key='gateLetter9',st=stats(s,key);
    const v={...D.start(s,key),hp:1,power:0,drift:48};
    assert.equal(D.step(s,v,'guard',st),null);
    assert.equal(D.step(s,v,'draw',st).hp,1);
    const w=D.inject(s,v);
    assert.equal(w.power,3);assert.equal(w.drift,24);assert.equal(D.inject(s,w),null);
    assert.equal(v.drift,48);
    assert.equal(D.step(s,{...v,drift:99},'draw',st).end,'偏移失控');
});
test('地牢回响按记录逐段开放，旧档补齐、异地进度、复战、转生和自动炼金',()=>{
    const before=S.pack(fresh());
    for(const e of D.echoes)delete before.eventSaveData[e.flag];
    before.eventSaveData.map_4.experienced=true;
    let s=S.restore(before,fresh());
    s.world.pos={...A.sites.dunguen};A.reveal(s.world,s.world.pos.x,s.world.pos.y,3);
    assert.equal(W.enter(s,'place'),'');
    assert.equal(D.level(s),0);
    let total=0;
    for(const e of D.echoes){
        s.dungeonSaveData.deepest=e.floor-1;
        assert.equal(D.winEcho(s,e.key),null);
        s.dungeonSaveData.deepest=e.floor;
        const skip=D.echoes[e.index+1];
        if(skip)assert.equal(D.winEcho(s,skip.key),null);
        assert.equal(D.nextEcho(s),e);
        const b=s.world.bases[s.world.active];
        b.buildings.bigBox.own=b.buildings.alchemyTable.own=true;
        const maker={home:s.world.active,type:'maker',charge:1};
        const unlocked=()=>R.items(s,maker,'alchemyTable').includes('reiPart');
        assert.equal(unlocked(),e.index>=4);
        total+=D.winEcho(s,e.key).reiPart;
        assert.equal(D.winEcho(s,e.key).reiPart,e.amount);
        assert.equal(D.level(s),e.index+1);
        assert.equal(unlocked(),e.index>=3);
        if(e.index===3){
            b.boxes.bigBox.things={starSand:3,bellOre:4,saltpeter:6};
            assert.equal(g.ExpFactory.deliver(s,maker,{target:'alchemyTable',item:'reiPart',limit:0}),2);
            assert.deepEqual({...b.boxes.bigBox.things},{reiPart:2});
        }
    }
    assert.equal(total,46);
    s.currentScene='branch';
    s.boxSaveData.bag.things.blood=3;
    assert.equal(W.rebirth(s,'fighter'),'');
    s=reload(s);
    assert.equal(D.level(s),6);
    assert.equal(D.winEcho(s,'stardustFish'),null);
    s.eventSaveData.snowNight.experienced=true;
    s.dungeonSaveData.deepest=1;
    visit(s,'gatePost');
    assert.equal(D.winEcho(s,'stardustFish').reiPart,8);
    assert.equal(D.level(s),6);
    const boost=D.resonance(s,Q.foes.gatePostGuard);
    assert.equal(boost.damage,4.5);
    assert.ok(Math.abs(boost.defense-0.82)<1e-10);
    assert.equal(D.resonance(s,Q.foes.gateLetter9).damage,1.875);
});
test('地牢魂晶石按期望减半，半颗随机取整，钥匙宝箱先计双份',()=>{
    const source=read('main').split('var DungeonComponent = React.createClass({')[1];
    const reward=vm.runInContext('(function'+source.split('getReward:function')[1].split('\n    },')[0]+'\n})',g);
    for(const [floor,count] of [[1,0],[70,0],[71,0.5],[100,0.5],[101,1],[120,1],[121,2],[140,2],[141,3],[150,3],[151,5],[200,5]]){
        assert.equal(D.crystals(floor),count);
        assert.equal(D.addCrystals({reiPart:2},floor,1,()=>0.9).reiPart,Math.floor(count)+1);
        const chest=reward(floor);
        assert.ok((chest.reiPart||0)>=Math.floor(count));
        assert.ok((reward(floor,2).reiPart||0)>=2*count);
        if(!count)assert.equal(chest.reiPart,undefined);
    }
    assert.equal(D.addCrystals({},71,1,()=>0.49).reiPart,1);
    assert.equal(D.addCrystals({},71,1,()=>0.5).reiPart,undefined);
    assert.deepEqual({...D.addCrystals({gold:3},71,2)},{reiPart:1,gold:6});
    assert.equal(D.addCrystals({reiPart:3},151,2).reiPart,13);
});
test('食邮鸦群以虚无法杖、巡夜灯和夜车怀表为基准，十轮回魔法 200 需要第六阶回响',()=>{
    const k='gatePostGuard';
    for(const coat of ['chargeShirt','forgetCoat']){
        const s=build(10,'vanity',['forgetShoe','forgetClaw','nightWatch',coat,'auroraLantern']);
        Object.assign(s.skill,{magic:200,agile:180,def:180,physique:4,durable:4,fighter:2});
        assert.equal(D.limit(s,D.info(k)),23);
        const baseline=stats(s,k).raw;
        for(const e of D.echoes){
            if(e.index===5)assert.ok(!trial(s,k,null,60).won,coat);
            s.eventSaveData[e.flag].experienced=true;
        }
        assert.ok(Math.abs(stats(s,k).raw-4.5*baseline)<1e-8);
        const fight=trial(s,k,null,60);
        assert.ok(fight.won && fight.turn>=20 && fight.turn<=23,coat);
        s.generation=8;s.skill.magic=180;
        assert.ok(!trial(s,k,null,60).won,coat);
        s.generation=coat==='chargeShirt'?11:12;s.skill.magic=200;
        assert.ok(trial(s,'gateOpen',null,60).won,coat);
    }
});
test('门战中诅咒和死灵法杖的加伤有上限',()=>{
    const s=build(10,'vanity',['forgetShoe','forgetClaw','nightWatch','chargeShirt','auroraLantern']);
    const dmg=()=>stats(s,'gatePostGuard').raw;
    const vanity=dmg();
    s.defaultWeapon[0]='curseStaff';
    assert.ok(dmg()<vanity);
    s.defaultWeapon[0]='deadStaff';
    s.boxSaveData.bag.things.humanMeat=1000;
    const cap=dmg();
    assert.ok(cap<vanity);
    s.boxSaveData.bag.things.humanMeat=100000;
    assert.equal(dmg(),cap);
});
test('回响练习不受初始轮回限制',()=>{
    const eq=['forgetShoe','forgetClaw','nightWatch','forgetCoat','auroraLantern'];
    const trainee=build(0,'nightmare',eq);
    for(const e of D.echoes){
        assert.ok(trial(trainee,e.key,null,35).won,e.key);
        trainee.eventSaveData[e.flag].experienced=true;
    }
});
