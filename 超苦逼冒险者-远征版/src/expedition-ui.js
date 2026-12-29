var expeditionUI = Text(function(){/*
var XW = ExpWorld, XA = ExpAtlas;
var gameContext = {game:React.PropTypes.object.isRequired};
var xPaths = {
    boat:'M2 14h20l-4 5H6z M12 2v12 M12 3l7 8h-7 M9 6l-5 5h5z M2 22l5-1 5 1 5-1 5 1',
    map:'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3z M8 2v17 M16 5v17',
    build:'M15 3l6 6-4 4-2-2-10 10-2-2 10-10-2-2-4 2 2-4z',
    flag:'M5 22V3M5 4c5-5 9 4 16-1v11c-7 5-11-4-16 1',
    pin:'M12 22s8-9 8-13a8 8 0 1 0-16 0c0 4 8 13 8 13z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    book:'M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1v15',
    skill:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z M18 2v4m-2-2h4',
    saves:'M3 3h14l4 4v14H3z M8 3v6h8V3 M7 21v-8h10v8',
    settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    bag:'M4 10a8 6 0 0 1 16 0v11H4z M9 5V2h6v3M7 21v-8h10v8M8 9h8 M9 13v2',
    sort:'M3 5h12M3 10h9M3 15h6M3 20h3M18 9v12m-4-4 4 4 4-4',
    close:'M5 5l14 14M19 5 5 19', arrow:'M3 12h17m-7-7 7 7-7 7', back:'M21 12H4m7 7-7-7 7-7',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 3',
    sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2',
    moon:'M21 14A9.5 9.5 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z',
    temp:'M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0z M12 10v8 M18 5h3M18 9h2',
    hp:'M12 21 4 13C-2 6 6 0 12 7c6-7 14-1 8 6z',
    full:'M3 16a5 5 0 0 0 6 5l11-11c3-5-3-10-7-7L3 13zM11 6l3 3M7 10l3 3',
    moist:'M12 2C11 5 5 10 5 15a7 7 0 0 0 14 0c0-5-6-10-7-13zM9 15q0 2 2 3',
    ps:'M14 2 4 14h7l-1 8 10-13h-7z',
    san:'M2 12q10-15 20 0-10 15-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    home:'M2 20 14 3M22 20 10 3M3 20h18M9 20l3-6 3 6',
    makeTable:'M2 10h20v4H2zM5 14v7m14-7v7M6 10V5h5v5M15 3l4 7',
    scienceTable:'M9 2h6M10 2v7L3 19l2 2h14l2-2-7-10V2M7 14h10',
    trap:'M4 4v16h16M4 5h14v3M18 8a4 6 0 1 1-1 0M8 20l6-6',
    alchemyTable:'M9 2h6M10 2v5a8 8 0 1 0 4 0V2M5 13q5-3 9 0t5 0',
    magicTable:'M12 2l9 7-9 13L3 9zM3 9h18M12 2 8 9l4 13 4-13z',
    alco:'M6 3h12q5 9 0 18H6Q1 12 6 3M4 8h16M4 16h16M10 3v18M14 3v18',
    cooker:'M4 9h16v8l-2 3H6l-2-3zM2 11h2m16 0h2M8 6q-2-2 0-4M15 6q-2-2 0-4',
    well:'M2 8 12 2l10 6H2M6 8v7m12-7v7M3 15h18v6H3zM12 8v4',
    farm:'M12 21V10Q9 3 2 4q0 9 10 9M12 17Q23 18 22 8q-8 1-10 9M5 21h14',
    toilet:'M5 21V5l7-3 7 3v16zM9 21V9h6v12M11 15h1',
    sleepPlace:'M3 4v17m18-8v8M3 17h18v-6H10v6M4 8h5v5H4',
    bigBox:'M3 7l9-5 9 5v11l-9 4-9-4zM3 7l9 5 9-5M12 12v10M8 5l9 5v5',
    robot:'M3 8h18v12H3zM12 8V3m-2 0h4M8 12v2m8-2v2M9 17h6M1 12v4m22-4v4',
    car:'M3 12l3-7h12l3 7v7H3zM3 12h18M6 15h2m8 0h2M6 19v2m12-2v2',
    train:'M5 5q0-3 7-3t7 3v12H5z M5 11h14M12 5v5M8 14h1m6 0h1M8 17l-4 5m12-5 4 5M7 20h10',
    plane:'M10 10 2 14v3l8-2v4l-3 2v1l5-1 5 1v-1l-3-2v-4l8 2v-3l-8-4V5q-2-6-4 0z',
    walk:'M15 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 13l2-5 5-1 3 5 4 1M12 7l-2 7 5 3 1 5M10 14l-2 5-4 2',
    rail:'M7 2 3 22M17 2l4 20M5 6h14M4 12h16M2 19h20',
    road:'M7 2 2 22M17 2l5 20M12 3v4m0 3v4m0 3v4',
    fuel:'M4 6h7l3-3h5v4l2 2v12H4zM6 3h4M9 11l7 7m0-7-7 7',
    market:'M3 11v10h18V11M2 11l3-8h14l3 8H2M8 11l1-8M16 11l-1-8M10 21v-6h4v6',
    edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
    target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6',
    radio:'M12 7 6 22m6-15 6 15M9 16h6M7 5q-4 4 0 8m10-8q4 4 0 8M4 2q-7 7 0 14M20 2q7 7 0 14',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
    dev:'M8 5l-6 7 6 7m8-14 6 7-6 7M14 3l-4 18',
    check:'M3 12l6 6L21 5', plus:'M4 12h16M12 4v16', minus:'M4 12h16'
};
function XIcon(p) {
    return <svg aria-hidden="true" className="x-icon" width={p.size||19} height={p.size||19} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={xPaths[p.name]||xPaths.skill}/></svg>;
}
function ItemArt(p) {
    var id=p.item, data=ITEM_DATA[id];
    var name=({axe:'build',wood:'full',water:'moist',bread:'full',part:'settings',pickaxe:'build',fuel:'fuel',crudeOil:'fuel',battery:'ps',circuit:'robot',paper:'book',bark:'full',scroll:'map',fruit:'farm',herb:'farm',
        frostResin:'moist',bellOre:'magicTable',starSand:'skill',dayBerry:'sun',dayWine:'alchemyTable',whistle:'rail',bellHeart:'settings',nightCore:'train',auroraShard:'magicTable',
        pineBoots:'walk',ringRifle:'target',sunWand:'sun',nightWatch:'clock',auroraLantern:'radio',
        gateInk:'moist',gateFlint:'magicTable',gateDust:'clock',gateNib:'edit',gateWax:'sun',gateGlass:'target',gateStar:'skill',
        gateFoil:'map',gateCell:'ps',gateGun:'target',gateRifle:'target',gateRod:'edit',gateStaff:'moon',gateBoots:'walk',gateChain:'lock',
        tidePatch:'build',pearlFog:'moon',shellPlate:'boat',whaleAmber:'sun',glowKelp:'farm',tideLens:'target',shellBoot:'walk',whaleCharm:'boat'})[id] ||
        ({food:'farm',cooked:'full',met:'bigBox',weapon:'build',poizon:'alchemyTable',equip:'skill',quest:'flag',tool:'build',bullet:'ps',art:'magicTable'})[data.type];
    return <span className={'x-item-art art-'+data.type+' art-'+id}><XIcon name={name} size={20}/></span>;
}
function xNumber(n){ return Number(n.toFixed(3)); }
function xTime(h) {
    var minutes = Math.floor(h*60+1e-7);
    return ('0'+Math.floor(minutes/60)).slice(-2)+':'+('0'+(minutes%60)).slice(-2);
}
function xTitle(s,id) {
    if(id==='home')return '基地';
    if(id==='branch')return '世界地图';
    if(id==='dungeon')return '地牢';
    return XW.siteName(id);
}
function xPct(w) {return (Object.keys(w.seen).length*100/(XA.W*XA.H)).toFixed(1)+'%';}
function ExpHeader(p){
    var g=p.game, s=g.state;
    return <header className="x-header">
        <div className="x-brand"><img src="./res/compass.svg" alt=""/><h1>超苦逼冒险者</h1><span>远征版</span></div>
        <nav>{s.dev?<button className="x-debug" onClick={g.openMenu.bind(null,'dev')}><XIcon name="dev"/>开发者模式</button>:null}
        {['book','skill','saves','settings'].map(function(t,i){
            return <button key={t} onClick={g.openMenu.bind(null,t)}><XIcon name={t}/>{['远征手记','技能','存档','设置'][i]}{t==='skill'&&s.menuHint>0?<b>!</b>:null}</button>
        })}</nav>
    </header>
}
function SceneHeading(p){
    var g=p.game, s=g.state, w=s.world, scene=s.currentScene, night=s.time.hour<5||s.time.hour>=19;
    return <div className="panel-heading x-scene-heading">
        <XIcon name={scene==='home'?'home':scene==='branch'?'map':'pin'}/>
        <strong>{xTitle(s,scene)}</strong><small>{w.pos.x} , {w.pos.y}</small>
        <div className="x-date">
            {s.generation?<span>轮回 {s.generation}</span>:null}
            <b>{XW.seasons[s.season]}</b><span>第 {s.time.day} 天</span>
            <span><XIcon name={night?'moon':'sun'} size={17}/>{xTime(s.time.hour)}</span>
            <span className="x-weather">{Math.round(g.getEnveronmentTemperature(s.time.day)+((PLACE_DATA[scene]||{}).temp||0))}°C</span>
        </div>
    </div>
}
function FieldHint(p) {
    var s=p.game.state, w=s.world, text='走到地点所在的格子，选择进入。开车前记得带上燃油。';
    if(s.currentScene==='home'&&s.world.tide&&s.world.tide.active)text='拾光号在航，返回「'+w.bases[s.world.tide.active.home].name+'」的浮灯群岛面板可以续航。离开控制台后航程暂停，可以存档。';
    else if(s.mstState.gate||(s.mstState.echo))text='断锚用折返，封缄用贯穿，汲电用牵引。偏移满 100 会被拉回本站。稳相针每战可用一次。';
    else if(s.currentScene==='dunguen')text='地牢 71 层起有机会获得魂晶石，101 层起战斗和宝箱必得。121 层起可在入口挑战地牢回响。完成暴雪夜班也可开启整条试炼。';
    else if(XQ.sites[s.currentScene]||XQ.sites[XA.siteAt(w.pos.x,w.pos.y)])text=XQ.goal(s);
    else if(XS.stations[s.currentScene]&&s.mstState.cycle)text='留意本回合弱点。两行可以选不同武器，伤害已经算入弱点加成。想撤退时点「跑路」。';
    else if(XS.stations[s.currentScene]||XS.stations[XA.siteAt(w.pos.x,w.pos.y)])text=snowNext(s);
    else if(!s.placeSaveData.forest.visited)text='出门后选中西北方的静谧森林。带上斧子砍两次树，就能做床铺和制造台了。';
    else if(s.currentScene==='forest')text='采集后点「全部拾取」。给流浪汉一些吃的，他认得去银溪镇的路。';
    else if(!s.buildingSaveData.sleepPlace.own && s.currentScene==='home')text='用 2 份树皮建床铺，睡觉能恢复体力。冬天还需要暖床科技。';
    else if(!s.eventSaveData.tramp.experienced)text='静谧森林里有人在求救。点背包里的食物交给他，听听小镇的消息。';
    else if(!s.eventSaveData.miner.experienced)text='去银溪镇找采矿小分队，领取铁镐并取得矿洞的坐标。';
    else if(!s.boxSaveData.scienceTable.things.surveying) text='建造制造台和科研台。学会材料提纯，再研究勘测营造，就能修路和建立新基地。';
    else if(!w.radio.started) text='请溪流的长者标注湿地，然后去风向台。也许那台老收音机还没坏。';
    else if(!w.radio.ending) text='五座信号台的坐标已记录在远征手记里。准备好零件与电池再出发。';
    else if(!XS.done(s,'snowNight')) text='雪线末班车 · '+snowNext(s);
    else if(!XQ.done(s,'gateLetter9'))text='万址之门 · '+XQ.goal(s);
    return <div className="x-hint"><b><XIcon name="flag" size={16}/>行囊便笺</b><p>{text}</p></div>
}
function ExpSummary(p){
    var g=p.game,w=g.state.world;
    return <button className="x-summary" onClick={g.openMenu.bind(null,'book')}>
        <span>地图探索 <b>{xPct(w)}</b></span>
        <i><em style={{width:xPct(w)}}/></i>
        <span><small><XIcon name="home" size={15}/>基地 {getLength(w.bases)}</small><small><XIcon name="robot" size={15}/>机器人 {w.robots.length}</small><small><XIcon name="radio" size={15}/>{getLength(w.radio.fixed)} / 5</small></span>
    </button>
}

function xWorkshop(game,tab) {
    game.callWindow(<Workshop initial={tab}/>);
}
var CampView=React.createClass({
    contextTypes:gameContext,
    getInitialState:function(){ return {edit:false,name:''}; },
    rename:function(e){
        e.preventDefault();
        var g=this.context.game, value=this.state.name.trim();
        if(!value) return g.notify('营地需要一个名字。');
        XW.atBase(g.state).name=value.slice(0,12);
        this.setState({edit:false});
        g.refreshWorld();
    },
    render:function(){
        var g=this.context.game,s=g.state,b=XW.atBase(s),w=s.world;
        var list=Object.keys(b.buildings).filter(function(id){return b.buildings[id].own;});
        var hint=!b.buildings.makeTable.own?'8 份木头可以搭起制造台。':!b.buildings.bigBox.own?'建造大箱子，储存这个基地的物资。':!b.buildings.scienceTable.own?'建造科研台，解锁更多图纸。':'工坊默认先用背包，再用本地大箱子。';
        return <div className="x-camp">
            <div className={'x-camp-image'+(s.time.hour<5||s.time.hour>=19?' night':'')}>
                <div className="camp-info">
                    <small><XIcon name="pin" size={15}/>{XA.terrains[XA.terrain(b.x,b.y)].name} · 驻地</small>
                    {this.state.edit?<form onSubmit={this.rename}>
                        <input aria-label="基地名称" autoFocus={true} maxLength={12} value={this.state.name} onChange={function(e){this.setState({name:e.target.value});}.bind(this)}/>
                        <button type="submit">确定</button><button type="button" onClick={function(){this.setState({edit:false})}.bind(this)}>取消</button>
                    </form>:<h2>{b.name}<button aria-label="重命名基地" title="重命名基地" onClick={function(){this.setState({edit:true,name:b.name})}.bind(this)}><XIcon name="edit" size={16}/></button></h2>}
                </div>
            </div>
            <div className="x-facilities">
                <div className="x-row-title"><strong>基地设施</strong><small>{list.length-1} / {Object.keys(b.buildings).length-1}</small><span>{hint}</span></div>
                <div className="home">{list.map(function(id){return id==='build'&&list.length===Object.keys(b.buildings).length ? null : <BuildingComponent key={id} building={id}/>;})}</div>
            </div>
            <div className="x-actions">
                <button onClick={xWorkshop.bind(null,g,'motor')}><XIcon name="build"/>工程工坊</button>
                <button onClick={xWorkshop.bind(null,g,'tasks')}><XIcon name="robot"/>机器人</button>
                {s.boxSaveData.scienceTable.things.wiring?<button className="x-sea-open" onClick={openTide.bind(null,g)}><XIcon name="boat"/>浮灯群岛</button>:null}
                {b.grid?<button title="管理电力" onClick={xWorkshop.bind(null,g,'grid')}><XIcon name="ps"/>{b.grid.energy}/{ExpGrid.capacity(b)}</button>:null}
                <button className="x-primary x-leave" onClick={this.props.onLeave}><XIcon name="map" size={21}/>出门 · 世界地图<XIcon name="arrow"/></button>
            </div>
        </div>
    }
});

function xConstruct(game,id,to,done){
    if(game.busy) return;
    var preview=XW.project(game.state,id,to);
    if(preview.reason) return game.notify(preview.reason);
    game.AudioEngine.playEffect('build');
    var work={};
    game.useTime(function(){
        var result=XW.build(game.state,id,to,work);
        if(result.reason)return game.notify(result.reason);
        game.refreshWorld();
        game.notify((XW.signals[id]?'修复成功 · ':'建成 · ')+result.name+(result.line?' '+result.path.length+' 格':''));
        if(done) done(result);
    },preview.hours,work);
}
function XCost(p){
    var stock=p.bagOnly?p.s.boxSaveData.bag.things:XW.stock(p.s);
    function guide(k){
        p.game.catalogItem=k;
        p.game.openMenu('book');
    }
    return <div className="x-cost">
        {Object.keys(p.need).map(function(k){
            var short=(stock[k]||0)<p.need[k]?'short':'';
            var content=<span className={short}>{ITEM_DATA[k].name} <b>{stock[k]||0}/{p.need[k]}</b></span>;
            return p.game&&xMaterials.indexOf(k)>=0?<button key={k} type="button" className="x-lookup" title={'查找'+ITEM_DATA[k].name+'的来源'} onClick={guide.bind(null,k)}>{content}</button>:
                <span key={k} title={ITEM_DATA[k].desc}>{content}</span>;
        })}
    </div>
}
function ProjectRow(p){
    var g=p.game, s=g.state, spec=ExpData.plans[p.id], job=XW.project(s,p.id,p.to);
    var icon=({base:'home',gatherer:'robot',hauler:'robot',maker:'robot',airstrip:'flag',generator:'fuel',solar:'sun',store:'ps'})[p.id]||p.id;
    var label=p.id==='road'||p.id==='rail'?'铺设'+job.name+' '+job.path.length+' 格':p.id==='base'?'建立基地':p.id==='airstrip'?'修建机场':p.id==='maker'?'组装制作机器人':'制造'+job.name;
    if(p.id==='solar'||p.id==='generator')label='修建'+job.name;
    if(p.id==='store')label='扩建蓄电池组';
    return <div className="x-project">
        <div><strong><XIcon name={icon}/>{job.name}</strong><small>{xNumber(job.hours)} 小时</small><p>{p.id==='solar'&&XS.done(s,'snowLamp')?'雪线灯网 · 每天最多发电 16 点，冬季 12 点。':spec.desc}</p>
            <XCost need={job.need} s={s} game={g}/>
        </div>
        <div>
            {job.reason?<span className="x-why">{job.reason}</span>:null}
            <button disabled={!!job.reason} className="x-primary" onClick={xConstruct.bind(null,g,p.id,p.to,p.done)}>{label}</button>
        </div>
    </div>
}

function xOrderName(w,r,k){
    if(r.type==='maker')return ExpFactory.name(k);
    if(r.type==='gatherer')return XW.siteName(k);
    return w.bases[k]?w.bases[k].name+' ('+k+')':'';
}
function xNewOrder(s,r,existing){
    var targets=ExpRobots.targets(s,r),target=targets[0]||'',item='';
    for(var i=0;i<targets.length&&!item;i++){
        var t=targets[i],items=ExpRobots.items(s,r,t);
        for(var j=0;j<items.length;j++){
            var k=items[j];
            if(!existing.some(function(o){return o.target===t&&o.item===k;})){target=t;item=k;break;}
        }
    }
    if(!item&&target)item=ExpRobots.items(s,r,target)[0]||'';
    return {target:target,item:item,stop:r.type==='gatherer'?'optimal':'none',min:0,limit:0,reserve:0};
}
function xOrderProduct(r,target,item){
    return r.type==='maker'?ExpFactory.label(target,item):ITEM_DATA[item].name;
}
function xCycleSlots(o){
    return o.item!=='collect'&&['farm','alco','trap'].indexOf(o.target)>=0;
}
function xOrderValid(o){
    return !!(o.target&&o.item)&&['min','limit','reserve'].every(function(k){
        return o[k]!==''&&Number.isSafeInteger(Number(o[k]))&&Number(o[k])>=0&&Number(o[k])<=999999;
    });
}
function xCleanOrder(o){
    var order={target:o.target,item:o.item,stop:o.stop||'none',min:Number(o.min),limit:Number(o.limit),reserve:Number(o.reserve)};
    if(xCycleSlots(o))order.slots=o.slots===undefined?1:Number(o.slots);
    return order;
}
// 只往草稿追加本营地已解锁的工序，保留玩家原有指令和排序。
function xProductionLines(s,r){
    var available=ExpFactory.targets(s,r);
    var water=['well','water',24],compost=['marshGasTank','shit',12],hoe=['makeTable','hoe',1];
    var grain=['farm','wheatCrop'],fruit=['farm','fruitCrop'],reserve=['makeTable','seed',15];
    var lines=[
        {name:'电池保供',icon:'ps',need:['power'],steps:[['power','battery',12]]},
        {name:'全营收取',icon:'bigBox',need:[],steps:[['farm','collect'],['alco','collect'],['trap','collect'],['marshGasTank','collect'],['marshGasTank','saltpeter'],['well','water'],['toilet','shit']]},
        {name:'麦田循环',icon:'farm',need:['farm','marshGasTank','makeTable'],steps:[water,grain,reserve,['marshGasTank','wheat',4],hoe]},
        {name:'小麦酿酒',icon:'alco',need:['farm','alco'],steps:[water,compost,grain,reserve,['alco','beer',12],hoe]},
        {name:'果园设陷',icon:'trap',need:['farm','trap'],steps:[water,compost,fruit,['trap','fruitTrap'],hoe]},
        {name:'酿酒制油',icon:'fuel',need:['alco','alchemyTable'],steps:[['alco','alco_beer',12],['alco','alco_fruitAlco',12],['alchemyTable','fuel',24]]}
    ];
    var base=s.world.bases[r.home];
    if(s.boxSaveData.scienceTable.things.wiring)lines.push({name:'船坞备料',icon:'boat',need:['makeTable'],steps:[['makeTable','wire',12],['makeTable','battery',8],['makeTable','tidePatch',4]]});
    if(base.grid&&base.grid.generator)lines.splice(1,0,{name:'燃油补给',icon:'fuel',need:['makeTable'],steps:[['makeTable','fuel',Math.min(999999,base.grid.reserve+12)]]});
    return lines.filter(function(line){
        line.steps=line.steps.filter(function(pair){
            return available.indexOf(pair[0])>=0&&ExpFactory.items(s,r,pair[0]).indexOf(pair[1])>=0;
        });
        return line.steps.length&&line.need.every(function(t){
            return line.steps.some(function(pair){return pair[0]===t;});
        });
    });
}
function ProductionLines(p){
    var lines=xProductionLines(p.s,p.robot);
    return <div className="x-production-lines">
        {lines.length?<div className="x-line-presets">
            <strong>快速添加</strong>
            {lines.map(function(line){return <button key={line.name} onClick={p.append.bind(null,line.steps,line.need[0]==='power'||line.name==='燃油补给')}
                title={line.steps.map(function(pair){return ExpFactory.label(pair[0],pair[1]);}).join(' → ')}>
                <XIcon name={line.icon} size={15}/>{line.name}
            </button>;})}
        </div>:null}
        <p>电池保供和燃油补给加在队首，其他工序追加到末尾。配方会循环生产，选「只收获」可收取该设施所有成熟批次。</p>
        <p>{lines.some(function(line){return line.name==='麦田循环';})?'麦田循环会用小麦留种、制肥。首轮备好种子 10、肥料 4、水 2 和锄头 1。':'卫生间升级两次即可用沼气池制肥，并从硝石槽收取硝石。'}</p>
    </div>;
}
function SupplyOrders(p){
    var grid=p.game.state.world.bases[p.robot.home].grid;
    function add(type){
        var orders=ExpRobots.supplyOrders(p.game.state,p.robot,type);
        if(!orders.length)return p.game.notify(type==='fuel'?'先进入废油井或静谧森林，解锁对应物资。':'先进入旧车坞、赤铜岭、溪流或矿洞，解锁对应物资。');
        p.append(orders.map(function(o){return [o.target,o.item,o.limit];}),true);
    }
    return <div className="x-line-presets x-production-lines">
        <button onClick={add.bind(null,'battery')}><XIcon name="ps" size={15}/>电池原料</button>
        {grid&&grid.generator?<button onClick={add.bind(null,'fuel')}><XIcon name="fuel" size={15}/>燃油原料</button>:null}
        <span>仅添加已探访地点，默认按最快恢复采集。电池用回收件、铜矿和硝石。{grid&&grid.generator?'燃油用原油和木头。':''}</span>
    </div>;
}
function PowerInfo(p){
    var info=p.info;
    return <div className="x-command-desc x-power-info">
        <strong><XIcon name="ps" size={15}/>{info.detail} · 铜矿 {p.source.copperOre||0}</strong>
        <div>{info.reason?<span className={info.reason==='储备充足'?'good':'warn'}>{info.reason}</span>:
            <span className="good">{info.action} · {xNumber(info.hours)} 小时{getLength(info.need)?' · 用料 '+xSurveyList(info.need):''}</span>}</div>
        <div>铜线 2、回收件 1、硝石 1 制成 2 节电池。缺线时用铜矿拉线，缺硝石时收取硝石槽并用粪便补料。</div>
        <div>库存 ≤ 2 节优先保供。完全断电时改用应急发条，每道工序多用 4 小时。上限填 0 默认备 12 节。</div>
    </div>;
}
function RobotSummary(p){
    var gather=p.robot.type==='gatherer',haul=p.robot.type==='hauler';
    return <div className="x-production-summary">
        {p.list.map(function(o,i){
            var info=ExpRobots.describe(p.s,p.robot,o);
            var running=p.status.running&&p.status.index===i;
            var desc=info.detail||(info.need&&getLength(info.need)?xSurveyList(info.need):'');
            if(gather){
                var rule=o.stop==='optimal'?'最快恢复':o.stop==='leave'?'保留 '+o.min+' 次':'采完为止';
                desc=XW.siteName(o.target)+' · '+rule;
                if(info.hours)desc+=' · 可采 '+info.remaining+' 次 · 库存 '+info.stock+(o.limit?'/'+o.limit:'');
            }else if(haul){
                desc=xOrderName(p.s.world,p.robot,o.target)+' · 出发仓留存 '+o.reserve;
                if(info.hours)desc+=' · 收货仓 '+info.stock+(o.limit?'/'+o.limit:'');
            }
            return <div key={i} className={running?'is-running':''}>
                <span>{i+1}</span><XIcon name={gather?'pin':haul?'bigBox':o.target==='power'?'ps':o.target==='marshGasTank'?'toilet':o.target} size={17}/>
                <strong>{xOrderProduct(p.robot,o.target,o.item)}</strong>
                <span>{desc}</span><b className={running?'good':''}>{info.reason||(running?p.status.label:'就绪')}</b>
            </div>;
        })}
    </div>;
}
function FacilityInfo(p){
    var info=p.info,o=p.order;
    var products=ExpFactory.outputs(o.target,o.item);
    var inventory=products.length<=2?products.map(function(k){return ITEM_DATA[k].name+' '+(p.source[k]||0);}).join('、'):'';
    return <div className="x-command-desc">
        {info.detail?<div>{info.detail}{inventory?'　·　仓内 '+inventory:''}</div>:null}
        {info.need&&getLength(info.need)?<span>用料 {xSurveyList(info.need)}　</span>:null}
        {info.reason?<span className="warn">{info.reason}</span>:
            <span className="good">{info.action} · {xNumber(info.hours)} 小时{info.kind==='collect'?' · 入库 '+info.amount+' 件':''}</span>}
    </div>;
}
function RobotOrder(p){
    var r=p.robot,s=p.game.state,w=s.world,gather=r.type==='gatherer',maker=r.type==='maker';
    var o=p.order,i=p.i,targets=ExpRobots.targets(s,r),items=o.target?ExpRobots.items(s,r,o.target):[];
    var power=maker&&o.target==='power',facility=maker&&ExpFacilities.handles(o.target);
    var valid=xOrderValid(o),info=valid?ExpRobots.describe(s,r,xCleanOrder(o)):{};
    var source=w.bases[r.home].boxes.bigBox.things;
    function change(key,e){
        var value=e.target.value,patch={};patch[key]=value;
        if(key==='target'){
            var choices=ExpRobots.items(s,r,value);
            patch.item=choices.indexOf(o.item)>=0?o.item:choices[0]||'';
            if(value==='power')patch.limit=12;
            else if(power)patch.limit=0;
            patch.slots=1;
        }
        if(key==='stop'&&value!=='leave')patch.min=0;
        p.update(i,patch);
    }
    function number(field,label,title){
        return <label className="x-r-number">{label}<input type="number" min="0" max="999999" step="1" value={o[field]} aria-label={title} onChange={change.bind(null,field)}/></label>;
    }
    if(o.target&&targets.indexOf(o.target)<0)targets.push(o.target);
    if(o.item&&items.indexOf(o.item)<0)items.push(o.item);
    return <div className={'x-command'+(p.active?' is-running':'')}>
        <div className="x-command-head">
            <strong>目标 {i+1}</strong>{p.active?<span className="good">执行中</span>:null}
            {p.count>1?<div>
                <button disabled={!i} aria-label="上移" onClick={p.shift.bind(null,i,-1)}>↑</button>
                <button disabled={i===p.count-1} aria-label="下移" onClick={p.shift.bind(null,i,1)}>↓</button>
                <button onClick={p.remove.bind(null,i)}>移除</button>
            </div>:null}
        </div>
        <div className="x-command-fields">
            <label>{maker?'设施':gather?'采集地':'收货基地'}
                <select aria-label="机器人目标" value={o.target} onChange={change.bind(null,'target')}>
                    {targets.length?targets.map(function(t){return <option value={t} key={t}>{xOrderName(w,r,t)}</option>;}):
                        <option value="">{gather?'请先进入资源点':maker?'需要工作台':'另一座基地需要大箱子'}</option>}
                </select>
            </label>
            <label>{facility?'作业':maker?'配方':'物资'}
                <select aria-label="机器人货物" value={o.item} onChange={change.bind(null,'item')}>
                    {items.length?items.map(function(k){return <option value={k} key={k}>{xOrderProduct(r,o.target,k)}</option>;}):
                        <option value="">{maker?'暂无已解锁配方':'暂无物资'}</option>}
                </select>
            </label>
            {gather?<label>采集停止条件<select aria-label="采集停止条件" value={o.stop} onChange={change.bind(null,'stop')}>
                <option value="optimal">最快恢复</option><option value="leave">自定义留存</option><option value="none">采完为止</option>
            </select></label>:null}
            {gather&&o.stop==='leave'?number('min','保留次数','资源点保留次数'):null}
            {r.type==='hauler'?number('reserve','出发仓留存','出发仓库保留数量'):null}
            {maker&&xCycleSlots(o)?<label className="x-r-number">同时占用
                <select aria-label="同时占用槽位" value={o.slots===undefined?1:o.slots} onChange={change.bind(null,'slots')}>
                    {Array.from({length:Math.max(2+XW.scienceLevel(s,o.target+'SizeBonus'),Number(o.slots)||1)},function(_,j){
                        return <option key={j} value={j+1}>{j+1} 格</option>;
                    })}
                    <option value="0">全部空位</option>
                </select>
            </label>:null}
            {number('limit',r.type==='hauler'?'收货仓上限':power?'电池上限':'库存上限','目标库存上限')}
        </div>
        {!valid?<div className="warn">{o.item?'数量需为 0 至 999999 的整数。':'请先选好目标和物品。'}</div>:power?<PowerInfo info={info} source={source}/>:facility?<FacilityInfo info={info} order={o} source={source}/>:<div className="x-command-desc">
            {gather&&info.hours?'可采 '+info.remaining+' 次 · 保留 '+info.minimum+' 次（留 '+info.optimal+' 次恢复最快） · ':null}
            {maker&&info.need?'用料 '+xSurveyList(info.need)+' · ':null}
            {r.type==='hauler'?'出发仓 '+(source[o.item]||0)+' 件 · 收货仓 ':'库存 '}{info.stock} 件
            {info.hours?' · 每'+(maker?'批':'趟')+' '+xNumber(info.hours)+' 小时':''}
            {info.amount&&!info.reason?' · 交付 '+info.amount+' 件':''}
            {info.reason?<div className="warn">{info.reason}</div>:null}
        </div>}
    </div>;
}

function xRobotName(r){
    return (r.name||ExpData.plans[r.type].name)+' #'+r.id;
}
var RobotPanel=React.createClass({
    getInitialState:function(){
        return {rows:ExpRobots.orders(this.props.robot),dirty:false,untouched:false,summary:true};
    },
    edit:function(rows){this.setState({rows:rows,dirty:true,untouched:false});},
    append:function(steps,prioritize){
        var g=this.props.game,list=this.state.untouched?[]:this.state.rows.slice();
        var added=[],gather=this.props.robot.type==='gatherer';
        steps.forEach(function(pair){
            if(list.some(function(o){return o.target===pair[0]&&o.item===pair[1];}))return;
            added.push({target:pair[0],item:pair[1],slots:1,limit:pair[2]||0,min:0,reserve:0,stop:gather?'optimal':'none'});
        });
        list=prioritize?added.concat(list):list.concat(added);
        if(list.length>ExpRobots.MAX_ORDERS)return g.notify('剩余目标数不足，请先移除部分目标。');
        if(!added.length)return g.notify('这些目标已经在列表中了。');
        this.edit(list);
        g.notify('已添加 '+added.length+' 个目标，确认数量和顺序后保存。');
    },
    switchView:function(){
        if(!this.state.summary)return this.setState(this.getInitialState());
        if(!this.state.rows.length){
            var row=xNewOrder(this.props.game.state,this.props.robot,[]);
            return this.setState({rows:[row],dirty:true,untouched:true,summary:false});
        }
        this.setState({summary:false});
    },
    add:function(){
        var list=this.state.rows;
        if(list.length<ExpRobots.MAX_ORDERS)this.edit(list.concat(xNewOrder(this.props.game.state,this.props.robot,list)));
    },
    update:function(i,patch){
        var list=this.state.rows.slice();
        list[i]=Object.assign({},list[i],patch);
        this.edit(list);
    },
    remove:function(i){
        var list=this.state.rows.slice();
        if(list.length>1){list.splice(i,1);this.edit(list);}
    },
    shift:function(i,direction){
        var list=this.state.rows.slice(),o=list.splice(i,1)[0];
        list.splice(i+direction,0,o);
        this.edit(list);
    },
    apply:function(){
        var g=this.props.game,r=this.props.robot;
        var error=ExpRobots.configureOrders(g.state,r,this.state.rows.map(xCleanOrder));
        if(!error)this.setState(this.getInitialState());
        g.notify(error || (xRobotName(r)+' 已保存 '+this.state.rows.length+' 项调度'));
        g.refreshWorld();
    },
    toggle:function(){
        var g=this.props.game,r=this.props.robot;
        var error=ExpRobots.setEnabled(g.state,r,!r.enabled);
        if(error)g.notify(error);
        g.refreshWorld();
    },
    rename:function(e){
        e.preventDefault();
        var r=this.props.robot,name=this.state.nameDraft.trim();
        if(name)r.name=name;
        else delete r.name;
        this.setState({nameDraft:null});
        this.props.game.refreshWorld();
    },
    render:function(){
        // 筛选只隐藏卡片，保留当前页尚未保存的调度和改名草稿。
        if(!this.props.visible)return null;
        var g=this.props.game,s=g.state,w=s.world,r=this.props.robot,source=w.bases[r.home],store=source.boxes.bigBox.things;
        var status=ExpRobots.status(s,r),list=this.state.rows,dirty=this.state.dirty,maker=r.type==='maker',summary=this.state.summary,unit=maker?'次':'趟';
        var single=r.type==='hauler'&&list.length===1&&ExpRobots.orders(r).length===1&&list[0].target===r.target&&list[0].item===r.item;
        var label=!r.target?'派遣':single&&dirty&&Number(list[0].reserve)!==(r.reserve||0)&&Number(list[0].limit)===ExpRobots.orders(r)[0].limit?'更新留存':'保存调度';
        return <div className="x-robot">
            <div className="x-row-title"><XIcon name="robot"/>
                {this.state.nameDraft!=null?<form className="x-robot-rename" onSubmit={this.rename}>
                    <input type="text" aria-label="机器人名称" autoFocus={true} maxLength={16} value={this.state.nameDraft}
                        placeholder="留空恢复默认名称" onFocus={function(e){e.target.select();}}
                        onChange={function(e){this.setState({nameDraft:e.target.value});}.bind(this)}
                        onKeyDown={function(e){if(e.key==='Escape')this.setState({nameDraft:null});}.bind(this)}/>
                    <button type="submit" className="x-primary">确定</button>
                    <button type="button" onClick={function(){this.setState({nameDraft:null});}.bind(this)}>取消</button>
                </form>:<strong className="x-robot-name">{xRobotName(r)}
                    <button aria-label="重命名机器人" title="重命名机器人" onClick={function(){this.setState({nameDraft:r.name||''});}.bind(this)}><XIcon name="edit" size={15}/></button>
                </strong>}
                <small>{r.name?ExpData.plans[r.type].name+' · ':''}{source.name} · {r.home}</small>
                <span className={status.running?'good':'warn'}>{maker&&r.enabled&&summary&&!status.running?'等待下一道工序':status.label}</span>
            </div>
            {status.item?<p>{maker&&summary&&!status.running?'共 '+list.length+' 道工序':xOrderName(w,r,status.target)+' · '+xOrderProduct(r,status.target,status.item)}　已交付 {r.total} 件 / {r.trips} {unit}{status.running?'　进度 '+Math.floor(status.progress*100)+'%':''}</p>:null}
            <div className="x-meter"><em style={{width:status.progress*100+'%'}}/></div>
            <div className="x-r-power">{source.grid?xGridState(source)+' '+source.grid.energy+'/'+ExpGrid.capacity(source)+' · ':''}机身余电 {r.charge} {unit} · 库存电池 {store.battery||0} 节{maker?' · 大箱子 '+getLength(store)+'/'+source.boxes.bigBox.size+' 格':''}</div>
            {maker&&!summary?<ProductionLines robot={r} s={s} append={this.append}/>:null}
            {r.type==='gatherer'&&!summary?<SupplyOrders robot={r} game={g} append={this.append}/>:null}
            {summary&&list.length?<RobotSummary list={list} status={status} s={s} robot={r}/>:list.map(function(o,i){
                return <RobotOrder key={i} game={g} robot={r} order={o} i={i} count={list.length} active={!dirty&&status.running&&status.index===i}
                    update={this.update} shift={this.shift} remove={this.remove}/>;
            },this)}
            <div className={'x-command-tools'+(maker&&dirty?' x-draft':'')}>
                {!dirty?<button aria-expanded={!summary} onClick={this.switchView}><XIcon name={summary?'edit':'robot'} size={15}/>{summary?'编辑调度':'收起调度'}</button>:null}
                {summary?null:<button disabled={list.length>=ExpRobots.MAX_ORDERS} onClick={this.add}>添加目标</button>}
                <small>{list.length} / {ExpRobots.MAX_ORDERS}{dirty&&r.target?' · 未保存':''}</small>
                {dirty?<button onClick={this.switchView}>{r.target?'撤销修改':'取消'}</button>:null}
                {summary?null:<button className="x-primary" disabled={!dirty||!list.every(xOrderValid)} onClick={this.apply}>{label}</button>}
                <button disabled={!r.target} onClick={this.toggle}>{r.enabled?'暂停':'恢复'}</button>
            </div>
        </div>;
    }
});
var RobotList=React.createClass({
    getInitialState:function(){
        var s=this.props.game.state;
        return {home:XW.atBase(s)?XW.here(s):'',type:''};
    },
    filter:function(home,type){
        this.setState({home:home,type:type});
        this.refs.list.parentNode.scrollTop=0;
    },
    render:function(){
        var g=this.props.game,s=g.state,w=s.world,here=XW.here(s),home=this.state.home,type=this.state.type;
        var totals={},types={gatherer:0,hauler:0,maker:0},count=0;
        w.robots.forEach(function(r){
            totals[r.home]=(totals[r.home]||0)+1;
            if(home&&r.home!==home)return;
            types[r.type]++;
            if(!type||type===r.type)count++;
        });
        return <div className="x-robot-list" ref="list">
            <div className="x-robot-filters">
                <label>所属基地<select aria-label="所属基地" value={home} onChange={function(e){this.filter(e.target.value,type);}.bind(this)}>
                    <option value="">全部基地</option>
                    {Object.keys(w.bases).map(function(k){
                        return <option key={k} value={k}>{(k===here?'当前 · ':'')+w.bases[k].name+' ('+k+') · '+(totals[k]||0)+' 台'}</option>;
                    })}
                </select></label>
                <label>机器人类型<select aria-label="机器人类型" value={type} onChange={function(e){this.filter(home,e.target.value);}.bind(this)}>
                    <option value="">全部类型</option>
                    {Object.keys(types).map(function(k){
                        return <option key={k} value={k}>{ExpData.plans[k].name+' · '+types[k]+' 台'}</option>;
                    })}
                </select></label>
                <div aria-live="polite">显示 <b>{count}</b> / {w.robots.length} 台</div>
            </div>
            {!w.robots.length?<div className="x-empty"><XIcon name="robot" size={42}/><h4>还没有机器人</h4>
                <p>在科研台研究电工基础和自动控制。备好制造台和大箱子，就能在工程工坊制造机器人。</p>
                <button onClick={this.props.build}>查看制造材料</button>
            </div>:!count?<div className="x-empty"><XIcon name="robot" size={38}/>
                <h4>{home&&!totals[home]?'该基地还没有机器人':'没有符合条件的机器人'}</h4>
                <button onClick={this.filter.bind(null,'','')}>查看全部机器人</button>
            </div>:<p className="x-note">达到上限、缺料或等待成熟时顺次切换。普通目标上限 0 表示不限。每次优先用所属基地的 1 点电，无电时用电池。每节可用 4 次，运输每趟最多 {ExpRobots.capacity(s)} 件。</p>}
            {w.robots.map(function(r){
                var visible=(!home||r.home===home)&&(!type||r.type===type);
                return <RobotPanel key={r.id} game={g} robot={r} visible={visible}/>;
            })}
        </div>;
    }
});
function xGridState(b){
    var source=ExpGrid.quote(b);
    return source==='grid'?'蓄电供电':source==='fuel'?'燃油待命':'电网无电';
}
function GridPanel(p){
    var g=p.game,s=g.state,b=XW.atBase(s);
    if(!b)return <div className="x-empty"><XIcon name="ps" size={42}/><h4>请前往一座基地</h4><p>每座基地独立供电。可在远征手记的基地页查看各处蓄电量。</p></div>;
    var grid=b.grid,stock=b.boxes.bigBox.things,capacity=ExpGrid.capacity(b);
    var active=s.world.robots.filter(function(r){return r.home===XW.here(s)&&r.enabled;}).length;
    var reason=grid&&grid.generator?ExpGrid.generationProblem(b):'';
    function toggle(key){
        if(g.busy)return;
        grid[key]=!grid[key];
        g.refreshWorld();
    }
    function reserve(e){
        if(g.busy)return;
        var n=Number(e.target.value);
        if(Number.isSafeInteger(n)&&n>=0&&n<=999999){
            grid.reserve=n;
            g.refreshWorld();
        }
    }
    function generate(){
        if(g.busy)return;
        var error=ExpGrid.manual(b);
        g.refreshWorld();
        g.notify(error||'消耗 1 份燃油，蓄电增加 12 点');
    }
    return <div className="x-grid-panel">
        <div className="x-grid-head">
            <div className="x-grid-title"><XIcon name="ps" size={20}/><strong>{b.name} · {grid?xGridState(b):'尚未接电'}</strong>
                <span>{grid?<b>{grid.energy} / {capacity}</b>:<b>0 / 0</b>} 点蓄电</span></div>
            <div className="x-grid-meter"><div style={{width:(grid?grid.energy/capacity*100:0)+'%'}}/></div>
            <div className="x-grid-totals"><span>已启用机器人 <b>{active}</b> 台</span><span>本地燃油 <b>{stock.fuel||0}</b> 份</span><span>备用电池 <b>{stock.battery||0}</b> 节</span></div>
        </div>
        <p className="x-note">{grid?'每趟或每道工序用 1 点电。优先使用蓄电，再按需发电，停电后自动切回电池。':'在科研台依次研究「电工基础」和「营地供电」。建好任一电站即有 24 点蓄电容量，所属机器人自动接入。'}</p>
        {grid&&grid.generator?<div className="x-grid-section">
            <div className="x-grid-row"><strong><XIcon name="fuel" size={17}/>燃油发电站</strong>
                <button aria-pressed={grid.auto} onClick={toggle.bind(null,'auto')}>{grid.auto?'关闭自动发电':'开启自动发电'}</button>
                <button className="x-primary" disabled={!!reason} title={reason} onClick={generate}>发电一次</button>
            </div>
            <div className="x-grid-row">
                <label>预留燃油 <input type="number" min="0" max="999999" step="1" aria-label="预留燃油" defaultValue={grid.reserve} onChange={reserve} onBlur={function(e){e.target.value=grid.reserve;}}/> 份</label>
                <small>{reason||'1 份燃油可发 12 点电'} · 已用 {grid.burned} 份</small>
            </div>
            <p>仅从本地大箱子取油。{grid.auto?'蓄电用尽时按需启动。':'自动发电已关闭。'}手动和自动发电都会留下预留量。</p>
            <p>{s.boxSaveData.scienceTable.things.oilRefining?'自动补给可在调度里设置。采集机器人选「燃油原料」，制作机器人选「燃油补给」。':'研究「燃油精炼」后，可让制作机器人用 2 份原油和 1 份木头自动补充 3 份燃油。'}</p>
        </div>:null}
        {grid&&grid.solar?<div className="x-grid-section">
            <div className="x-grid-row"><strong><XIcon name="sun" size={17}/>光伏电站</strong><span>累计供电 {grid.solarMade} 点</span></div>
            <p>{s.eventSaveData.snowLamp.experienced?'雪线灯网 · 每天 7 至 18 点整各发 1 点电，非冬季每逢 9、12、15、18 点多发 1 点。':'每天 7 至 18 点整各发 1 点电，冬季仅偶数整点发电。'}蓄满后暂停。</p>
        </div>:null}
        {grid?<div className="x-grid-section">
            <div className="x-grid-row"><strong><XIcon name="moist" size={17}/>水井电泵</strong>
                <button disabled={!b.buildings.well.own} aria-pressed={grid.pump} onClick={toggle.bind(null,'pump')}>{!b.buildings.well.own?'先建造水井':grid.pump?'关闭电泵':'开启电泵'}</button>
            </div>
            <p>{s.season==='winter'&&grid.pump?'井水结冰，电泵已暂停，不耗电。开春自动恢复。':'每天结束时用 1 点电，额外抽水 6 份。冬季或停电时暂停，不动用电池。'}</p>
        </div>:null}
        {grid?<div className="x-grid-foot">累计用电 {grid.used} 点 · 蓄电扩建 {grid.store} / 3</div>:null}
        {!grid||!grid.generator?<ProjectRow game={g} id="generator"/>:null}
        {!grid||!grid.solar?<ProjectRow game={g} id="solar"/>:null}
        {grid&&grid.store<3?<ProjectRow game={g} id="store"/>:null}
    </div>;
}
var Workshop=React.createClass({
    contextTypes:gameContext,
    getInitialState:function(){return {tab:this.props.initial||'motor'};},
    render:function(){
        var g=this.context.game,w=g.state.world,tab=this.state.tab,base=XW.atBase(g.state);
        var go=function(t){this.setState({tab:t});}.bind(this);
        var content;
        if(tab==='tasks')content=<RobotList game={g} build={go.bind(null,'machines')}/>;
        else if(tab==='grid')content=<GridPanel game={g}/>;
        else {
            var ids=tab==='motor'?['car','train','airstrip','plane']:tab==='machines'?['gatherer','hauler','maker']:['base','road','rail'];
            content=<div>
                <p className="x-note">{tab==='motor'?'车辆停在下车处。燃油优先从随身余油、背包和脚下基地的大箱子依次扣除。':tab==='machines'?'建好后前往「调度」分配任务。机器人按游戏时间运行。':'在地图上选择终点，可以一次铺设沿途的公路和铁轨。已铺路段不重复收费。'}</p>
                {ids.map(function(id){return <ProjectRow key={id} game={g} id={id}/>})}
            </div>;
        }
        return <div className="x-workshop">
            <div className="x-subhead"><button onClick={g.callWindow.bind(null,null)}><XIcon name="back" size={16}/>返回</button>
                <strong>工程工坊</strong><small>{base?base.name:'野外'} · 可用燃油 {XW.fuel(g.state)}</small></div>
            <div className="x-tabs">{['motor','works','machines','tasks','grid'].map(function(t,i){
                return <button key={t} className={t===tab?'selected':''} onClick={go.bind(null,t)}>{['载具与机场','地图工程','制造机器人','调度','电力'][i]}</button>;
            })}</div>
            <div className="x-work-body" key={tab}>{content}</div>
        </div>
    }
});
*/});
