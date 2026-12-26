'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const game=vm.createContext({React:{},jQuery:{}});
game.window=game;
const read=id=>fs.readFileSync(path.join(__dirname,'../src',id+'.js'),'utf8');
for(const id of ['lib','data_item','data_studio','data_event','data_place','data_mst','data_dungeon',
    'expedition-data','expedition-snow','data','expedition-atlas','expedition-grid','expedition-facilities',
    'expedition-factory','expedition-robots','expedition-world','expedition-post','expedition-save'])
    vm.runInContext(read(id),game,{filename:id});
const init=read('main').split('var MainComponent = React.createClass({')[1].split('getInitialState:')[1].split('childContextTypes:')[0].trim().replace(/,$/,'');
const fresh=vm.runInContext('('+init+')',game);
const {ExpWorld:W,ExpAtlas:A,ExpSave:S,ExpSnow:X,ExpFactory:F,ExpGrid:G}=game;
function enter(s,id){
    s.currentScene='branch';
    s.world.pos={...A.sites[id]};
    s.world.seen[W.here(s)]=true;
    return W.enter(s,'place');
}
function reload(s){
    s.currentScene='branch';
    return S.restore(S.pack(s),fresh());
}
function route(){
    const s=fresh();
    assert.ok(W.known(s,'switchyard'));
    assert.match(enter(s,'rootwood'),/折返站/);
    assert.equal(enter(s,'switchyard'),'');
    const bag=s.boxSaveData.bag.things;
    bag.battery=4;
    assert(!X.repair(s));
    assert.equal(bag.battery,4);
    bag.wire=8;
    assert(X.repair(s));
    assert(!X.repair(s));
    assert.equal(bag.battery,2);assert.equal(bag.wire,4);
    for(const id of ['dayGarden','brassPit','rootwood']){
        assert.match(enter(s,'bellFerry'),/三张车票/);
        assert.equal(enter(s,id),'');
        X.win(s,id,'lastDriver');
        assert(!X.done(s,'snowStop'));
        X.win(s,id,X.stations[id].boss);
        X.win(s,id,X.stations[id].boss);
    }
    assert.equal(X.tickets(s).length,3);
    assert.equal(enter(s,'bellFerry'),'');
    assert(!X.available(s,'bellFerry','bellWhale'));
    assert(!X.ring(s,['rootwood','dayGarden','brassPit']));
    assert(X.ring(s,['dayGarden','rootwood','brassPit']));
    assert(X.available(s,'bellFerry','bellWhale'));
    X.win(s,'bellFerry','bellWhale');
    assert.equal(enter(s,'platformZero'),'');
    assert(!X.finish(s,'snowLamp'));
    X.win(s,'platformZero','lastDriver');
    return s;
}
test('结局互斥且仅结局后解锁夜班，重载与重生都保留雪线进度',()=>{
    let s=route();
    assert(!X.available(s,'platformZero','polarHunt'));
    assert(X.finish(s,'snowRide'));
    assert(!X.finish(s,'snowLamp'));
    assert(X.available(s,'platformZero','polarHunt'));
    X.win(s,'platformZero','polarHunt');
    s=reload(s);
    s.boxSaveData.bag.things.blood=999;
    const talent=Object.keys(game.SKILL_DATA).find(k=>game.SKILL_DATA[k].isTalent);
    assert.equal(W.rebirth(s,talent),'');
    assert(X.done(s,'snowNight'));assert.equal(X.ending(s),'snowRide');
    assert.equal(X.tickets(s).length,3);
});
test('上车结局对三种载具的预览、扣油和统计一致',()=>{
    const s=route(),w=s.world;
    const to={x:6,y:1},home=W.here(s),dest=W.key(to);
    for(const p of [w.pos,to]){
        const id=W.key(p);
        w.bases[id]=W.makeBase(p,'车站');w.bases[id].airstrip=true;
        w.seen[id]=w.rails[id]=w.roads[id]=true;
    }
    s.boxSaveData.bag.things.fuel=10;
    const modes=['car','train','plane'];
    w.vehicles=modes.map(type=>({type,...w.pos}));
    const before=modes.map(m=>W.trip(s,to,m).fuel);
    assert(X.finish(s,'snowRide'));
    modes.forEach((mode,i)=>{
        const copy=reload(s);
        assert.equal(W.here(copy),home);
        const fuel=W.trip(copy,to,mode).fuel;
        assert.equal(fuel,Math.round(before[i]*800)/1000);
        assert.equal(W.move(copy,to,mode).reason,'');
        assert.equal(W.here(copy),dest);
        assert.equal(W.fuel(copy),10-fuel);
        assert.equal(copy.world.stats.fuel,fuel);
    });
});
test('留灯结局覆盖异地光伏和冬季，临近满电时只计实际入库',()=>{
    const s=route();
    assert(X.finish(s,'snowLamp'));
    for(const id of ['30,24','5,1']){
        const base=s.world.bases[id]||(s.world.bases[id]=W.makeBase(s.world.pos,'站台'));
        base.grid=G.fresh();base.grid.solar=true;
    }
    s.season='winter';W.tick(s,12,6);
    for(const base of Object.values(s.world.bases)){
        assert.equal(base.grid.energy,12);base.grid.energy=0;
    }
    s.season='spring';W.tick(s,12,6);
    for(const base of Object.values(s.world.bases)){
        assert.equal(base.grid.energy,16);base.grid.energy=23;
    }
    W.tick(s,1,8);
    for(const base of Object.values(s.world.bases)){
        assert.equal(base.grid.energy,24);assert.equal(base.grid.solarMade,29);
    }
});
test('制作机器人遵守车票解锁条件，八种新配方可实际入库',()=>{
    const s=fresh(),b=W.atBase(s),r={type:'maker',charge:4,home:s.world.active};
    b.buildings.bigBox.own=b.buildings.makeTable.own=b.buildings.alchemyTable.own=true;
    for(const [table,target] of [[game.MAKE_DATA,'makeTable'],[game.ALCHEMY_DATA,'alchemyTable']]){
        for(const [item,recipe] of Object.entries(table)){
            if(!recipe.event?.startsWith('snow'))continue;
            const flag=s.eventSaveData[recipe.event],order={target,item,limit:0};
            const stock=b.boxes.bigBox.things={...recipe.require,battery:1};
            flag.experienced=false;
            assert(!F.items(s,r,target).includes(item));
            assert.equal(F.deliver(s,r,order),0);
            flag.experienced=true;
            assert(F.items(s,r,target).includes(item));
            assert.equal(F.deliver(s,r,order),recipe.amount||1);
            assert.equal(stock[item],recipe.amount||1);
        }
    }
});
