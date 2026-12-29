'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const g=vm.createContext({React:{},jQuery:{}});g.window=g;
const read=name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8');
for(const id of ['lib','data_item','data_studio','data_event','data_place','data_mst','data_dungeon','expedition-data','expedition-snow','expedition-gate-sites','expedition-gate','expedition-gate-duel','data','expedition-atlas','expedition-grid','expedition-facilities','expedition-factory','expedition-robots','expedition-world','expedition-post','expedition-islands','expedition-tide','expedition-save'])
    vm.runInContext(read(id),g,{filename:id});
const init=read('main').split('var MainComponent = React.createClass({')[1].split('getInitialState:')[1].split('childContextTypes:')[0].trim().replace(/,$/,'');
const fresh=vm.runInContext('('+init+')',g);
const {ExpWorld:W,ExpTide:T,ExpSave:S,ExpGrid:G,ExpRobots:R}=g;
function fixture(){
    const s=fresh(),b=W.atBase(s);
    s.boxSaveData.scienceTable.things.wiring=1;
    b.buildings.bigBox.own=true;
    b.boxes.bigBox.things={wood:90,wire:8,scrap:10,iron:18,battery:15,tidePatch:5};
    assert.equal(T.act(s,'build','boat').reason,'');
    return s;
}
const reload=s=>S.restore(S.pack(s),fresh());

// 优先取透镜，必要时走顺流绕路。遇到来电时先试安全选项。
function solve(t,max=0){
    const seen=new Set();
    function walk(){
        const v=T.replay(t),x=v.path.length,z=T.zones[v.zone],r=v.path[x-1];
        const state=[x,r,v.lenses,v.hull,v.charge,v.pending?1:0,v.shield,v.path[x-2]].join();
        if(seen.has(state))return null;
        seen.add(state);
        if(v.lenses+Math.floor((z.steps-x+1)/2)<(max||z.goal))return null;
        if(x===z.steps&&!v.pending)return v.lenses>=(max||z.goal)&&v.charge?[1]:null;
        let list=v.pending?['a','b']:[1,0,2].sort((a,b)=>Number(v.map[x][b].kind==='lens')-Number(v.map[x][a].kind==='lens'));
        for(const next of list){
            if(T.step(t,v,next).reason)continue;
            t.active.moves.push(next);
            const route=walk();
            t.active.moves.pop();
            if(route)return [next,...route];
        }
        return null;
    }
    return walk();
}

test('有电先用蓄电，停航、补片与异地接管，旧档补齐',()=>{
    const prev=S.pack(fresh());delete prev.world.tide;
    assert.equal(S.restore(prev,fresh()).world.tide.serial,0);
    let s=fixture();
    const base=W.atBase(s),grid=base.grid=G.fresh();grid.solar=true;grid.energy=4;
    const before=JSON.stringify(s);
    assert(T.act(s,'launch',1).reason);assert.equal(JSON.stringify(s),before);
    assert.equal(T.act(s,'launch',0).reason,'');
    assert.deepEqual([grid.energy,grid.used,base.boxes.bigBox.things.battery],[0,4,15]);
    assert.equal(T.act(s,'move',1).reason,'');
    assert(T.replay(T.data(s)).pending);
    assert(T.act(s,'move',0).reason);
    s=reload(s);
    assert.equal(T.act(s,'move','a').reason,'');
    assert.equal(T.act(s,'move',0).reason,'');
    assert.equal(T.replay(T.data(s)).hull,4);
    assert.equal(T.act(s,'move','patch').reason,'');
    assert.equal(T.replay(T.data(s)).hull,5);
    assert(T.act(s,'move','patch').reason);
    assert.equal(T.act(s,'move','wait').reason,'');assert(T.act(s,'move','wait').reason);
    const active=s.world.active;
    s.world.bases['31,24']=W.makeBase({x:31,y:24},'外站');
    s.world.bases['31,24'].buildings.bigBox.own=true;
    s.world.pos={x:31,y:24};W.enter(s,'base');
    assert.match(T.act(s,'return').reason,/出发基地/);
    s.world.pos={x:30,y:24};W.enter(s,'base');
    const report=T.act(s,'return').report;
    assert.equal(report.rescued,true);assert.equal(report.loot.fruit,1);
    assert.equal(s.world.bases[active].boxes.bigBox.things.fruit,1);
    assert(T.act(s,'return').reason);
});
test('四片海域连续点灯、满仓寄存和领取、运输载量与最高分均可存读',()=>{
    let s=fixture();
    assert.equal(R.capacity(s),8);
    W.atBase(s).boxes.bigBox.size=Object.keys(W.atBase(s).boxes.bigBox.things).length;
    for(let zone=0;zone<4;zone++){
        assert.equal(T.act(s,'launch',zone).reason,'');
        const path=solve(T.data(s));assert(path,'找不到航路 '+zone);
        let q;
        for(const cmd of path){
            const prev=T.replay(T.data(s));s=reload(s);
            assert.deepEqual(T.replay(T.data(s)),prev);
            q=T.act(s,'move',cmd);
            assert.equal(q.reason,'');
        }
        assert(q.report.first&&q.report.lit);
        assert.equal(s.world.tide.wins[zone],1);
        const t=s.world.tide;
        if(zone===0){
            const old=t.stores['30,24'].pearlFog;assert(old>=3);
            T.act(s,'take');
            assert.equal(s.boxSaveData.bag.things.pearlFog,old);
            T.act(s,'take');assert.equal(s.boxSaveData.bag.things.pearlFog,old);
            assert.equal(T.act(s,'build','hull').reason,'');
            W.atBase(s).boxes.bigBox.size=50;
        }
    }
    s=reload(s);
    assert(s.world.tide.best>=300);assert.equal(R.capacity(s),12);
    const other=s.world.bases['31,24']=W.makeBase({x:31,y:24},'港口');
    other.buildings.bigBox.own=true;
    const ship=R.add(s,'hauler',s.world.active);
    assert.equal(R.configure(s,ship,'31,24','wood'), '');
    R.tick(s,R.status(s,ship).hours);
    assert.equal(other.boxes.bigBox.things.wood,12);
});
test('每海区百张海图都有可完成任务的航线，首两区使用原装船',()=>{
    const s=fixture();T.act(s,'launch',0);
    const t=T.data(s);
    for(let zone=0;zone<4;zone++){
        t.active.zone=zone;
        if(zone===2)t.parts={boat:true,hull:true,cell:true};
        for(let n=1;n<=100;n++){
            t.serial=n;
            assert.ok(solve(t),'海域 '+zone+' 航次 '+n);
        }
    }
});
test('拒绝无效指令、越界返航记录、非法货栈，且不重复计入奇遇',()=>{
    const s=fixture();T.act(s,'launch',0);
    const raw=S.pack(s);
    for(const list of [[0,2],['b'],[1,0],['wait','wait'],[1,'a','a'],[2,2,2,2,2,2,1]]){
        raw.world.tide.active.moves=list;
        assert.throws(()=>S.restore(raw,fresh()));
    }
    raw.world.tide.active.moves=[1,'a'];
    raw.world.tide.stores['30,24']={testWeapon:1};
    assert.throws(()=>S.restore(raw,fresh()));
    assert.equal(T.act(s,'move',1).reason,'');assert.equal(T.act(s,'move','a').reason,'');
    assert.equal(Object.keys(s.world.tide.found).length,1);
    assert(T.act(s,'move','b').reason);
});
