var expeditionMenu=Text(function(){/*
var xTabs = {book:'远征手记',skill:'技能',saves:'存档',settings:'设置',dev:'开发者'};
var SavePanel=React.createClass({
    getInitialState:function(){return {error:''};},
    read:function(id){
        try {
            var raw=localStorage.getItem('expedition.save.'+id);
            if(raw)return ExpSave.parse(raw);
        } catch(e){return {bad:true};}
        return null;
    },
    fail:function(e){this.setState({error:e.message||'无法读取这个存档。'});},
    write:function(id){
        if(this.read(id)&&!confirm('覆盖这个存档位原有的记录？'))return;
        this.props.game.upload(false,id);
        this.setState({error:''});
    },
    load:function(data,id){
        if(!confirm('读取将替换当前未保存的进度，确定继续？'))return;
        try {this.props.game.loadState(data,id==='test');}
        catch(e){this.fail(e);}
    },
    saveFile:function(){
        var g=this.props.game;
        try {
            var json=JSON.stringify(ExpSave.pack(g.state));
            download(new Blob([json],{type:'application/json'}),'远征版'+(g.state.dev?'-测试':'')+'-第'+g.state.time.day+'天-'+Date.now()+'.json','application/json');
        } catch(e){this.fail(e);}
    },
    file:function(e){
        var f=e.target.files[0];
        e.target.value='';
        if(!f)return;
        if(f.size>16*1024*1024)return this.fail(new Error('文件过大，请选择小于 16 MB 的存档。'));
        var reader=new FileReader();
        reader.onerror=this.fail;
        reader.onload=function(){
            if(!this.isMounted())return;
            try {this.load(ExpSave.parse(reader.result),'file');}
            catch(error){this.fail(error);}
        }.bind(this);
        reader.readAsText(f);
    },
    render:function(){
        var g=this.props.game,s=g.state,can=g.canSave();
        var ids=[1,2,3,'auto'];
        if(s.dev||this.read('test'))ids.push('test');
        return <div className="x-saves">
            <h3>本机存档</h3>
            <p>记录存在当前浏览器中。更换浏览器、移动游戏或清理数据前，请导出文件备份。</p>
            {!can?<p className="warn">{s.menuDesc.death?'请选择一份存档继续，或重新开始。':'请回到基地或地图并结束当前操作后保存。'}</p>:null}
            {s.dev?<p className="warn">开发者模式只写入测试槽，正式存档不受影响。</p>:null}
            {ids.map(function(id){
                var d=this.read(id), ok=!!(d&&d.time&&d.world&&d.world.pos&&d.world.bases);
                return <div className="x-slot" key={id}>
                    <strong>{id==='auto'?'出门自动':id==='test'?'测试存档':'存档 '+id}</strong>
                    <span>{ok?'第 '+d.time.day+' 天　'+xTime(+d.time.hour)+' · '+xCoord(d.world.pos)+' · '+getLength(d.world.bases)+' 处基地':d?'无法读取':'空存档位'}</span>
                    {id!=='auto'&&(id==='test')===s.dev?<button disabled={!can} onClick={this.write.bind(null,id)}>保存</button>:null}
                    <button disabled={!ok} onClick={this.load.bind(null,d,id)}>读取</button>
                </div>
            }.bind(this))}
            <h4>文件备份与迁移</h4>
            <p>可选远征版 JSON，或原版 save 文件夹中的 .js 存档。导入后请另存到本机存档位。</p>
            <div className="x-file-row">
                <button className="x-primary" disabled={!can} onClick={this.saveFile}>导出存档</button>
                <button onClick={function(){this.refs.file.click()}.bind(this)}>导入文件</button>
                <input type="file" ref="file" accept=".js,.json,.txt" style={{display:'none'}} onChange={this.file}/>
            </div>
            {this.state.error?<p className="warn" role="alert">{this.state.error}</p>:null}
        </div>
    }
});
function xStartTest(g){
    if(!g.canSave())return g.notify('请先回到地图或基地。');
    g.backup=ExpSave.pack(g.state);
    g.setState({dev:true,showMenu:'dev'});
}
function SettingsPanel(p){
    var g=p.game,s=g.state;
    function toggle(id){s.settings[id]=!s.settings[id];g.setState({settings:s.settings});}
    return <div className="x-settings">
        <h3>冒险设置</h3>
        <div className="x-slot"><strong>游戏音效</strong><button onClick={g.setVolume}>{g.AudioEngine.on?'开':'关'}</button></div>
        <div className="x-slot"><strong>自动整理背包</strong><button onClick={toggle.bind(null,'sort')}>{s.settings.sort?'开':'关'}</button></div>
        <div className="x-slot"><strong>出门时自动保存</strong><button onClick={toggle.bind(null,'autoSave')}>{s.settings.autoSave?'开':'关'}</button></div>
        <div className="x-slot"><strong>开发者模式</strong><span>{g.canSave()?'直接编辑存档、加速动作和测试地图':'请回到基地或地图后操作'}</span>
            <button disabled={!g.canSave()} onClick={s.dev?g.openMenu.bind(null,'dev'):xStartTest.bind(null,g)}>{s.dev?'编辑存档':'开启开发者模式'}</button>
        </div>
        <h4>操作提示</h4>
        <p>地图上点格选路，再点一次前往。滚轮缩放，拖动平移，方向键或 WASD 逐格移动。按回车进入脚下的地点，Esc 返回角色视角。</p>
        <p>背包中右键使用或穿戴物品。打开容器后，单击物品转移一组，点右上角的数字或按住 Alt 单击可指定数量。按住 Ctrl 或 Shift 单击物品每次最多转移 10 或 100 件。</p>
        <p>原作 maou · 离线版 Vailin · 基于 0.32 的远征改版</p>
        <button className="x-danger" onClick={function(){if(confirm('放弃本局未保存进度并重新开始？本机存档不会删除。'))g.init();}}>重新开始</button>
    </div>
}

// 从新的空白局构造完整测试草稿。只有按下“应用修改”才会替换运行中的游戏。
function xTestDrive(game){
    var s=game.getInitialState(),w=s.world,a=w.bases[w.active],p=XA.sites.mine,k=XW.key(p);
    s.startSeason=s.season='spring';
    s.time={day:9,hour:8};
    var b=w.bases[k]=XW.makeBase(p,'北岭矿站');
    a.airstrip=b.airstrip=true;
    ['makeTable','scienceTable','sleepPlace','bigBox','cooker','well'].forEach(function(id){a.buildings[id].own=true;});
    ['makeTable','sleepPlace','bigBox'].forEach(function(id){b.buildings[id].own=true;});
    ['meterial','tool','smith_1','surveying','oilRefining','motorTech','railTech','wiring','gridTech','automation','aviation'].forEach(function(id){
        s.boxSaveData.scienceTable.things[id]=1;
    });
    ['tramp','miner','map_1','map_2'].forEach(function(id){s.eventSaveData[id].experienced=true;});
    s.eventSaveData.tramp.foodGot=56;
    ['forest','river','town','mine','scrapyard','copperRidge','oilField'].forEach(function(id){s.placeSaveData[id].visited=true;});
    s.boxSaveData.bag.size=16;
    s.boxSaveData.bag.things={axe:1,pickaxe:1,fruit:8,water:8,bread:6,fuel:16,part:8,crudeOil:4,paper:6,copperOre:4,scrap:4};
    a.boxes.bigBox.things={wood:48,iron:20,stone:30,part:20,scrap:8,battery:16,wire:10,fuel:12,circuit:4,powder:4,water:6};
    b.boxes.bigBox.things={wood:15,stone:10,battery:10,fuel:10};
    XA.reveal(w,a.x,a.y,13);
    var line=[w.pos].concat(XA.route(w,w.pos,p,'walk').path);
    line.forEach(function(pt){w.roads[XW.key(pt)]=true;w.rails[XW.key(pt)]=true;});
    ['car','train','plane'].forEach(function(type){w.vehicles.push({x:a.x,y:a.y,type:type});});
    var gather=ExpRobots.add(s,'gatherer',k),haul=ExpRobots.add(s,'hauler',k);
    var error=ExpRobots.configure(s,gather,'mine','iron') || ExpRobots.configure(s,haul,w.active,'iron',2);
    if(error)throw new Error(error);
    XW.log(s,'试驾 · 松风营地与北岭矿站已通车。矿站的机器人会采铁，留下 2 份后将多余铁块运回松风营地。');
    return ExpSave.pack(s);
}
// 把收获和补料安排在同一个早晨，便于查看库存与新一轮生产。
function xProductionDemo(game){
    var s=game.getInitialState(),w=s.world,b=w.bases[w.active];
    s.startSeason=s.season='spring';
    s.time={day:5,hour:6};
    ['bigBox','makeTable','scienceTable','sleepPlace','well','toilet','farm','alco','trap','cooker','alchemyTable'].forEach(function(k){b.buildings[k].own=true;});
    ['meterial','tool','surveying','oilRefining','wiring','automation'].forEach(function(k){s.boxSaveData.scienceTable.things[k]=1;});
    b.boxes.toiletUpdate.things={showerPlace:1,marshGasTank:1};
    b.boxes.bigBox.things={battery:12,fruit:12,hoe:2,seed:10,iron:20,wood:20};
    b.boxes.marshGasTank.things={fertilizer:4};
    b.boxes.shit.things={shit:4};
    b.buildings.farm.list=[{type:'wheatCrop',timeMax:96,timeNow:94}];
    b.buildings.alco.list=[{type:'beer',timeMax:72,timeNow:70}];
    b.buildings.trap.list=[{type:'fruitTrap',succeed:true,itemGet:'feather',itemAmount:2}];
    b.buildings.trap.hint=true;
    var r=ExpRobots.add(s,'maker',w.active);
    var jobs=[['well','water',24],['marshGasTank','shit',12],['farm','wheatCrop'],['makeTable','seed',15],
        ['alco','beer',12],['trap','fruitTrap'],['makeTable','hoe',1]].map(function(row){
        return {target:row[0],item:row[1],limit:row[2]||0};
    });
    var error=ExpRobots.configureOrders(s,r,jobs);
    if(error)throw new Error(error);
    XW.log(s,'营地流水线 · 去床铺睡 8 小时，查看大箱子里的麦酒和羽毛，再看看新播的麦田。');
    return ExpSave.pack(s);
}
var DeveloperPanel=React.createClass({
    getInitialState:function(){
        var g=this.props.game;
        var value=g.canSave()?ExpSave.pack(g.state):null;
        return {json:JSON.stringify(value,null,2),error:'',item:'wood',number:10,site:'forest'};
    },
    apply:function(){
        try {
            this.props.game.loadState(ExpSave.parse(this.state.json),true);
        } catch(e) {this.setState({error:e.message});}
    },
    edit:function(action){
        try {
            if(action==='production'){
                this.setState({json:JSON.stringify(xProductionDemo(this.props.game),null,2),error:''});
                return this.props.game.notify('流水线草稿已就绪，点击「应用修改」开始。');
            }
            if(action==='drive'){
                this.setState({json:JSON.stringify(xTestDrive(this.props.game),null,2),error:''});
                return this.props.game.notify('试驾草稿已就绪，点击「应用修改」开始。');
            }
            var s=ExpSave.parse(this.state.json), w=s.world, b=w.bases[w.active], bag=s.boxSaveData.bag;
            if(action==='reveal') XA.reveal(w,w.pos.x,w.pos.y,110);
            if(action==='tech') Object.keys(SCIENCE_DATA).forEach(function(k){s.boxSaveData.scienceTable.things[k]=1;});
            if(action==='base') Object.keys(b.buildings).forEach(function(k){b.buildings[k].own=true;});
            if(action==='heal') {
                var g=this.props.game;
                Object.keys(s.playerState).forEach(function(k){s.playerState[k].amount=k==='temp'?0:g.getMaxState(k);});
            }
            if(action==='kit'){
                b.buildings.makeTable.own=b.buildings.bigBox.own=b.buildings.scienceTable.own=true;
                ['wood','stone','iron','part','wire','fuel','circuit','scrap','gem','battery','crudeOil','copperOre'].forEach(function(k){
                    b.boxes.bigBox.things[k]=(b.boxes.bigBox.things[k]||0)+160;
                });
                b.boxes.bigBox.size=Math.max(b.boxes.bigBox.size,getLength(b.boxes.bigBox.things));
            }
            if(action==='lab'){
                ['water','fruit','bread','fuel','wood','iron','stone','part','pickaxe','blood','reiPart','scroll'].forEach(function(k){
                    bag.things[k]=(bag.things[k]||0)+80;
                });
            }
            if(action==='item'){
                var n=Number(this.state.number);
                if(!Number.isSafeInteger(n)||n<0||n>1e9)throw new Error('请输入 0 到十亿的整数。');
                if(n===0)delete bag.things[this.state.item];else bag.things[this.state.item]=n;
            }
            if(action==='jump'){
                var id=this.state.site,p=XA.sites[id],place=PLACE_DATA[id];
                if(place && place.requireEvent)s.eventSaveData[place.requireEvent].experienced=true;
                if(id==='bellFerry'||id==='platformZero'){
                    ['snowStart','snowTimber','snowBrass','snowDay','snowChord'].forEach(function(key){s.eventSaveData[key].experienced=true;});
                    if(id==='platformZero')s.eventSaveData.snowBell.experienced=true;
                }
                if(place && place.science)s.boxSaveData.scienceTable.things[place.science]=1;
                if(XW.signals[id])w.radio.started=true;
                s.currentScene='branch';
                w.pos={x:p.x,y:p.y};w.mode='walk';XA.reveal(w,p.x,p.y,3);
            }
            this.setState({json:JSON.stringify(s,null,2),error:''});
        } catch(e){this.setState({error:e.message});}
    },
    undo:function(){
        var g=this.props.game;
        if(g.backup)g.loadState(g.backup,true);
    },
    render:function(){
        var g=this.props.game,s=g.state;
        if(!g.canSave())return <p>请先回到地图或基地，并结束当前操作。</p>;
        var goods=Object.keys(ITEM_DATA).filter(function(id){return TYPE_DATA[ITEM_DATA[id].type];});
        return <div className="x-developer">
            <h3>开发者模式</h3>
            <p>操作等待缩短为 0.05 秒。下方工具只改草稿，点击「应用修改」才会生效。应用时会备份当前进度，退出模式后保留已应用的修改。</p>
            <div className="x-test-drive">
                <button onClick={this.edit.bind(null,'drive')}><XIcon name="train" size={16}/>双基地试驾</button>
                <p>替换草稿。出门后任选汽车、火车或飞机前往北岭矿站 (34,20)。在机器人调度中可查看采铁和运输进度。</p>
            </div>
            <div className="x-test-drive">
                <button onClick={this.edit.bind(null,'production')}><XIcon name="farm" size={16}/>营地流水线</button>
                <p>替换草稿。应用后，在床铺睡 8 小时。查看机器人如何收麦、留种、酿酒、补种、制肥和重新布置陷阱。</p>
            </div>
            <div className="x-cheats">
            {['reveal','tech','base','heal','kit','lab'].map(function(k,i){
                return <button key={k} onClick={this.edit.bind(null,k)}>{['揭开迷雾','全部科技','解锁本地设施','恢复状态','工程物资入库','背包测试物资'][i]}</button>
            }.bind(this))}
            </div>
            <div className="x-cheats">
                <select aria-label="背包物品" value={this.state.item} onChange={function(e){this.setState({item:e.target.value});}.bind(this)}>
                    {goods.map(function(k){return <option value={k} key={k}>{ITEM_DATA[k].name} · {k}</option>})}
                </select>
                <input aria-label="物品数量" type="number" value={this.state.number} min="0" onChange={function(e){this.setState({number:e.target.value});}.bind(this)}/>
                <button onClick={this.edit.bind(null,'item')}>设置数量</button>
                <select aria-label="测试地点" value={this.state.site} onChange={function(e){this.setState({site:e.target.value});}.bind(this)}>
                    {Object.keys(XA.sites).map(function(k){return <option key={k} value={k}>{XW.siteName(k)}</option>})}
                </select>
                <button onClick={this.edit.bind(null,'jump')}>解锁并定位</button>
            </div>
            <p>可编辑完整 JSON。背包在 boxSaveData.bag.things，基地在 world.bases，角色状态在 playerState。</p>
            <textarea spellCheck="false" aria-label="存档 JSON" value={this.state.json} onChange={function(e){this.setState({json:e.target.value,error:''});}.bind(this)}/>
            {this.state.error?<p role="alert" className="warn">{this.state.error}</p>:null}
            <div className="x-cheats">
                <button className="x-primary" onClick={this.apply}>应用修改</button>
                <button onClick={function(){this.setState(this.getInitialState());}.bind(this)}>重置草稿</button>
                <button disabled={!g.backup} onClick={this.undo}>恢复上次备份</button>
                <button onClick={function(){g.setState({dev:false,showMenu:''});}}>退出开发者模式</button>
            </div>
        </div>
    }
});

function SkillPanel(p) {
    var s=p.game.state, talents=Object.keys(SKILL_DATA).filter(function(k){return SKILL_DATA[k].isTalent;});
    var ordinary=Object.keys(s.skill).filter(function(k){return !SKILL_DATA[k].isTalent;});
    function skill(id){
        var def=SKILL_DATA[id],level=s.skill[id]||0;
        return <div className="x-entry" key={id}>
            <strong>{def.name}<small>{def.one?'已掌握':level+' 级'}</small></strong>
            <p>{def.desc}</p>{def.isTalent?<small>下一级 · 魔王之血 {def.cost+level*def.costInc}</small>:null}
        </div>
    }
    return <div>
        <h3>技能与天赋</h3>
        <p>轮回 {s.generation} 次 · 累计击败魔王 {s.maouKills} 次 · {s.maouLevel?'魔王难度 +'+s.maouLevel:'魔王初始难度'} · 背包中有 {s.boxSaveData.bag.things.blood||0} 份魔王之血</p>
        <h4>普通技能</h4>
        {ordinary.length?ordinary.map(skill):<p>还没学会普通技能。可在学院修习，或向商人换取技能书。</p>}
        <h4>转生天赋</h4>
        <p>在地牢入口击败魔王，拾取魔王之血。在转生之石升级一项天赋，魔王难度与封印消耗回到初始值，其他进度保留。</p>
        {talents.map(skill)}
    </div>
}
function Guide(p){
    var g=p.game,s=g.state,w=s.world,events=s.eventSaveData;
    var tech=s.boxSaveData.scienceTable.things;
    var jobs=[
        ['林中生计','在静谧森林采伐树木，带回木头和树皮。','forest',s.placeSaveData.forest.visited],
        ['给我点吃的','在静谧森林帮助流浪汉，得到银溪镇的地图。','forest',events.tramp.experienced],
        ['第一把铁镐','在银溪镇与采矿小分队交谈，解锁矿洞和赤铜岭。','town',events.miner.experienced],
        ['探路人','在制造台制作纸，交给溪流的长者，标记更远的地点。','river',events.map_2.experienced],
        ['另一处家园','建造制造台和科研台，研究材料提纯、勘测营造。带齐材料，到新格子打开「施工」。','',getLength(w.bases)>1],
        ['发动机的轰鸣','从旧车坞取回回收件，抽取原油。研究燃油精炼、内燃机，建造汽车。','oilField',w.vehicles.some(function(v){return v.type==='car';})],
        ['值夜的人','首次进入风向台，记下五座信号台的坐标。','observatory',w.radio.started],
        ['让齿轮转起来','从赤铜岭带回铜矿，研究电工基础和自动控制。在工程工坊制造机器人。','copperRidge',w.robots.length>0],
        ['转生之石','备好魂晶石，在地牢入口打破魔王的封印。','dunguen',s.generation>0],
        ['地牢回响','抵达地牢 121 层或完成暴雪夜班。在地牢入口或退信总局挑战回响，首胜提升门战伤害，第四段解锁魂晶石炼金。','dunguen',ExpGateDuel.level(s)===6],
        ['雪线末班车','带 2 节电池和 4 根铜线前往西北折返站。手记的「雪线末班车」页可追踪车票和站点。','switchyard',!!ExpSnow.ending(s)],
        ['浮灯群岛','在有大箱子的基地研究电工基础，组装拾光号。收集透镜点亮三座灯塔，学会鲸背镇的装箱法。','',!!ExpTide.data(s).wins[2]],
        ['万址之门 · 终局',ExpGate.goal(s),'gatePost',ExpGate.done(s,'gateReady')]
    ];
    function row(j){
        var can=j[2]&&XW.known(s,j[2])&&g.canSave();
        return <div className={'x-entry'+(j[3]?' complete':'')} key={j[0]}>
            {can?<button onClick={xAim.bind(null,g,XA.sites[j[2]])}>定位</button>:null}
            <strong><XIcon name={j[3]?'check':'flag'} size={17}/>{j[0]}</strong><p>{j[1]}</p>
        </div>
    }
    return <div>
        <h4>远征目标</h4>{jobs.map(row)}
        <h4>支线 · 没寄出的信</h4>
        {['postOrchard','postDepot','postPump','postTower'].map(function(id,i){
            var site=['orchard','scrapyard','oilField','observatory'][i];
            return row([XW.siteName(site)+' · '+EVENT_DATA[id].name,EVENT_DATA[id].desc,site,events[id].experienced]);
        })}
        <h4>交通与工业</h4>
        <p>在当前格或沿选中的路线施工，起终点都铺设才能得到整段加成。车可以越野，火车只能沿连续铁轨走，飞机只在两座机场间直飞。换成步行会把载具留在原处。</p>
        <p>在制造台精炼燃油，也可用炼金台调制应急燃料。离开基地前多带整桶燃油，开封的余量会随身携带。</p>
        {['surveying','oilRefining','motorTech','railTech','wiring','automation','aviation'].map(function(id){
            var data=SCIENCE_DATA[id];
            return <div className="x-entry" key={id}><strong>{ITEM_DATA[id].name} · {tech[id]?'已掌握':'前置 '+ITEM_DATA[data.science].name}</strong>
                <p>{ITEM_DATA[id].desc}</p><XCost need={data.require} s={s}/></div>
        })}
    </div>
}
function RadioLog(p){
    var g=p.game,s=g.state,w=s.world,radio=w.radio,n=getLength(radio.fixed);
    function finish(value){
        if(!confirm('选定后，电台将一直使用这个频率。确认选择？'))return;
        if(XW.finishRadio(s,value))g.refreshWorld();
    }
    return <div><h4>长夜电台 · {n} / 5</h4>
        {!radio.started?<p>溪流的长者知道风向台的位置。第二张地图上画着一架生锈的天线。</p>:<div>
            <p>“如果还能听见我，请把这些灯再点亮一次。”</p>
            <p>在五处旧信号台维修设备，找回散落的录音。修复两座后，探索视野永久增加一格。</p>
            {Object.keys(XW.signals).map(function(id){
                var site=XW.signals[id],done=radio.fixed[id];
                return <div className="x-entry" key={id}>
                    <button disabled={!g.canSave()} onClick={xAim.bind(null,g,XA.sites[id])}>定位</button>
                    <strong>{site.name} {xCoord(XA.sites[id])} {done?'· 已修复':''}</strong>
                    {done?<p>{site.text}</p>:<XCost need={site.require} s={s}/>}
                </div>
            })}
            {n===5&&!radio.ending?<div className="x-choice"><p>五段声音交叠在一起。你清了清嗓子，按下话筒，把最后一点电留给……</p>
                <button disabled={!g.canSave()} onClick={finish.bind(null,'atlas')}>测绘频率 · 视野再加两格</button>
                <button disabled={!g.canSave()} onClick={finish.bind(null,'relief')}>守夜频率 · 夜间精神消耗减半</button>
            </div>:null}
            {radio.ending?<div className="x-ending"><h4>天亮以前</h4><p>{radio.ending==='atlas'?'你念出了每一道山口的坐标。第二天，推开帐篷，一行新的脚印踏上了通向山那边的路。探索视野再加两格。':'你决定给夜行的人讲个故事。黎明将至，耳机里传来一声晚安。此后，夜间精神消耗减半。'}</p></div>:null}
        </div>}
    </div>
}

function SurveyBook(p){
    var g=p.game,s=g.state,w=s.world,report=ExpSurvey.progress(w),open=xOpenFinds(w);
    return <div className="x-survey-book">
        <h4>调查 {report.count} / {report.total} 处 · 地貌 {report.terrains.length} / 7</h4>
        <div className="x-biomes">{Object.keys(XA.terrains).map(function(id){
            var t=XA.terrains[id],done=report.terrains.indexOf(id)>=0;
            return <span key={id} className={done?'recorded':''} style={{borderTopColor:t.color}}>
                {done?<XIcon name="check" size={14}/>:null}{t.name}
            </span>;
        })}</div>
        <p>{report.complete?'称号「'+report.title+'」 · 每次调查都会揭开周围半径 7 格的迷雾。':'地图上的金色问号代表野外发现。每种地貌调查一次，即可获得「七境测绘师」称号，此后的调查会揭开更远的迷雾。'}</p>
        <h4>待调查 · {open.length}</h4>
        {open.length?open.map(function(f){
            var biome=XA.terrains[f.event.terrain].name;
            return <div className="x-entry" key={f.key}>
                <button disabled={!g.canSave()} onClick={xAim.bind(null,g,f)}>定位</button>
                <strong>{f.event.name}<small>{biome} {xCoord(f)}</small></strong>
                <p>{f.event.desc}</p>
            </div>;
        }):<p>视野里已经没有问号了，去更远的地方看看。</p>}
        {report.count?<h4>先遣队的散页</h4>:null}
        {report.pages.map(function(page){return <div className="x-entry" key={page.terrain}>
            <strong>{XA.terrains[page.terrain].name} · {page.name}</strong><p>{page.text}</p>
        </div>;})}
        {report.count?<h4>我的调查记录</h4>:null}
        {Object.keys(w.surveys).reverse().map(function(k){
            var pt=xToKey(k),find=ExpSurvey.at(pt.x,pt.y);if(!find||!w.seen[k])return null;
            var ch=find.choices[w.surveys[k]];
            return <div className="x-entry complete" key={k}>
                <button disabled={!g.canSave()} onClick={xAim.bind(null,g,pt)}>定位</button>
                <strong><XIcon name="check" size={16}/>{find.name} {xCoord(pt)} · {ch.name}</strong>
                <p>{ch.result}</p>
            </div>;
        })}
    </div>;
}
function xPostAction(g,action,id){
    if(!g.canSave())return g.notify('请回到地图或基地，结束当前操作。');
    if(action==='cancel'&&!window.confirm('撤销委托会保留所有物资，接单间隔仍从上次接单起算。确认撤销？'))return;
    var result=ExpPost[action](g.state,id);
    if(result.reason)return g.notify(result.reason);
    XW.log(g.state,'远方邮差 · '+result.text);
    g.refreshWorld();
    g.notify(result.text);
}
function xPostTime(hours){
    if(hours<=0)return '0 分钟';
    return hours>=1?xNumber(hours)+' 小时':Math.ceil(hours*60)+' 分钟';
}
function PostBoard(p){
    var g=p.game,s=g.state,info=ExpPost.status(s),active=info.active,ready=g.canSave();
    function jobCard(job){
        var carrying=!!active, goods=Object.keys(job.need)[0];
        return <div className="x-order-card" key={job.id}>
            <div className="x-row-title"><XIcon name="pin" size={17}/><strong>{job.name} {xCoord(job)}</strong>
                <small>{job.stamp}{info.stamps.indexOf(job.id)<0?' · 新邮戳':''}</small>
            </div>
            <p>{job.desc}</p>
            <div className="x-post-rate">
                <span>交付 <b>{xSurveyList(job.need)}</b> · 背包 {s.boxSaveData.bag.things[goods]||0}</span>
                <span>报酬 <b>{xSurveyList(job.give)}</b></span>
                <span>速递加赠 <b>{xSurveyList(job.bonus)}</b></span>
            </div>
            {carrying?<p className={job.expired?'warn':'good'}>{job.expired?'已逾期，可撤销委托':'还剩 '+xPostTime(job.remaining)+(job.isFast?' · 速递还剩 '+xPostTime(job.fastRemaining):' · 普通投递')}</p>:
                <p>限时 {job.hours} 小时 · {job.fastHours} 小时内算速递 · 普通步行约 {xNumber(job.walkHours)} 小时</p>}
            {carrying&&job.reason?<p>{job.reason}</p>:null}
            <div className="x-file-row">
                {carrying?<button className="x-primary" disabled={!ready||!!job.reason} onClick={xPostAction.bind(null,g,'deliver')}>交付物资</button>:
                    <button className="x-primary" disabled={!ready} onClick={xPostAction.bind(null,g,'accept',job.id)}>接下委托</button>}
                <button disabled={!ready} onClick={xAim.bind(null,g,job)}>定位</button>
                {carrying?<button className="x-danger" disabled={!ready} onClick={xPostAction.bind(null,g,'cancel')}>撤销委托</button>:null}
            </div>
        </div>;
    }
    return <div>
        <h4>远方邮差 · 已送达 {info.done} 件 · 速递 {info.fast} 件</h4>
        <p>完成「没寄出的信」后，在任意基地格接单。每隔 72 个游戏小时可以接一单。把材料装进背包，在目的地的地图格交货。</p>
        {active?jobCard(active):info.reason?<p className="warn">{info.reason}{info.cooldown>0?'，还需 '+xPostTime(info.cooldown):'。'}</p>:info.offers.map(jobCard)}
        <h4>集邮册 · {info.stamps.length} / {getLength(XA.sites)}</h4>
        <p>{info.title?'已获得称号「'+info.title+'」。':'收集 '+info.goal+' 个不同邮戳，获得「风雨邮差」称号。'}</p>
        <div className="x-stamps">{info.stamps.map(function(id){return <span key={id}><XIcon name="flag" size={15}/>{ExpPost.stamp(id)}<small>{XW.siteName(id)}</small></span>})}</div>
    </div>;
}
// 物资来源始终从游戏数据表读取，已探访地点才显示准确库存。
var xMaterials=(function(){
    var first=['wood','iron','part','stone','crudeOil','fuel','scrap','copperOre','wire','battery','circuit','paper','water','fruit','bark','saltpeter','gem','gold','feather','rope'];
    return first.concat(Object.keys(ITEM_DATA).filter(function(k){return first.indexOf(k)<0;}))
        .filter(function(k){return ITEM_DATA[k]&&TYPE_DATA[ITEM_DATA[k].type];});
})();
var xMaterialKeywords=(function(){
    var aliases={vodka:'朗姆酒 伏特加',beer:'啤酒',iceAlco:'冰酒',warmAlco:'热酒'};
    var index={};
    xMaterials.forEach(function(k){
        var item=ITEM_DATA[k],wine=k==='alco'||(item.isDrink&&/酒|朗姆/.test(item.name));
        var sea=['pearlFog','shellPlate','whaleAmber','glowKelp','tideSoup','tidePatch','tideLens','shellBoot','whaleCharm'].indexOf(k)>=0;
        index[k]=[item.name,k,TYPE_DATA[item.type].name,aliases[k]||'',wine?'酒类':'',item.isDrink?'饮品':'',sea?'浮灯群岛 航海 船坞':'',k.indexOf('gate')===0?'万址之门 门战 逆址':''].join(' ').toLowerCase();
    });
    return index;
})();
var SupplyGuide=React.createClass({
    getInitialState:function(){return {item:this.props.item||'wood',q:''};},
    choose:function(k){
        this.setState({item:k,q:''});
        this.refs.guide.closest('.x-menu-body').scrollTop=0;
    },
    select:function(k){this.setState({item:k});},
    render:function(){
        var g=this.props.game,s=g.state,w=s.world,q=this.state.q.trim().toLowerCase();
        var ids=xMaterials.filter(function(k){return xMaterialKeywords[k].indexOf(q)>=0;});
        var current=ids.indexOf(this.state.item)>=0?this.state.item:ids[0],can=g.canSave();
        var search=<div>
            <div className="x-find-material">
                <input type="search" value={this.state.q} aria-label="查找物资" placeholder="查找名称或分类，如酒类、武器" onChange={function(e){
                    var value=e.target.value,exact=xMaterials.find(function(k){return ITEM_DATA[k].name===value.trim();});
                    this.setState({q:value,item:exact||this.state.item});
                }.bind(this)}/>
                <select aria-label="选择物资" value={current||''} onChange={function(e){this.select(e.target.value);}.bind(this)}>
                    {ids.length?ids.map(function(k){return <option key={k} value={k}>{ITEM_DATA[k].name}</option>;}):<option value="">没有匹配项</option>}
                </select>
                <small>{ids.length} 项</small>
            </div>
            {q&&ids.length>1&&ids.length<=12?<div className="x-components x-matches">{ids.map(function(k){
                return <button key={k} aria-pressed={current===k} onClick={this.select.bind(null,k)}>{ITEM_DATA[k].name}</button>;
            },this)}</div>:null}
        </div>;
        if(!current)return <div>{search}<p>试试「燃油」「铜」「酒类」或「罗盘」。</p></div>;
        var item=ITEM_DATA[current],located=[],recipes=[],stored=[],hidden=0;
        var choose=this.choose;
        function ingredients(need,key){
            return <div className="x-components" key={key}>{Object.keys(need||{}).map(function(k){
                var text=(ITEM_DATA[k]||STATE_DATA[k]||{name:k}).name+' ×'+need[k];
                return xMaterialKeywords[k]?<button onClick={choose.bind(null,k)} key={k}>{text}</button>:<span key={k}>{text}</span>;
            })}</div>;
        }
        var tips={iron:'铁镐可以采铁。矿洞库存较少时，还可以拆解旧车坞的车轴，或在古老的废墟打机械士兵。',
            reiPart:'地牢战斗和普通宝箱在 71～100 层有 50% 概率额外给 1 颗。101 / 121 / 141 / 151 层起分别额外给 1 / 2 / 3 / 5 颗，钥匙宝箱按双份结算。第四段地牢回响首胜后，炼金台和制作机器人可批量炼制。',
            part:'从银溪镇的垃圾堆起步。废墟也有大量零件，可以节约炼制用的铁。',
            noWeapon:'空手战斗时使用的默认攻击，不占背包格子。',
            water:'基地水井可以取水，冬季结冰时暂停取水。',
            shit:'可在卫生间收集，用于沼气池制肥和提取硝石。',
            fertilizer:'卫生间升级两次后，可向沼气池投料。每天转化每种原料各 1 份，产出肥料并副产硝石。',
            saltpeter:'溪流可徒手捡拾。卫生间升级两次后，沼气池每转化 1 份原料就会在硝石槽存入 1 份硝石。也可向硝石商人购买，或在野外调查中翻找碎石。',
            battery:'电池放入大箱子即可供本基地的机器人使用。给制作机器人添加「电池保供」，给采集机器人添加「电池原料」，可自动采料、拉线和组装。有电网时，电池留作备用。',
            fuel:'研究「营地供电」后，在工程工坊的「电力」页修建燃油发电站。每份燃油能发 12 点电。可给车辆预留燃油，发电站只取本地大箱子里多余的部分。',
            paper:'在科研台研究材料提纯。静谧森林产树皮，溪流可以取水。',
            wood:'开局自带斧头。砍两棵树的木头和树皮就够搭建制造台和床铺。'};
        Object.keys(w.bases).forEach(function(k){
            var b=w.bases[k],n=b.boxes.bigBox.things[current];
            if(!b.buildings.bigBox.own||!n)return;
            stored.push(<div className="x-entry" key={k}>
                <button disabled={!can} onClick={xAim.bind(null,g,b)}>定位</button>
                <strong>{b.name} {xCoord(b)}</strong><p>仓库 · {n} 件</p>
            </div>);
        });
        [['制造台',MAKE_DATA],['炼金台',ALCHEMY_DATA],['秘术台',MAGIC_DATA]].forEach(function(pair){
            var d=pair[1][current];if(!d)return;
            recipes.push(<div className="x-entry" key={pair[0]}>
                <strong>{pair[0]} · 每次 {d.amount||1} 件</strong>
                <p>基础用时 {d.timeNeed} 小时{d.science?' · 需要「'+ITEM_DATA[d.science].name+'」'+(s.boxSaveData.scienceTable.things[d.science]?'（已学）':'（未学）'):''}
                    {d.event&&!s.eventSaveData[d.event].experienced?' · 请完成「'+EVENT_DATA[d.event].name+'」':''}</p>
                {ingredients(d.require)}
            </div>);
        });
        [['alco',ALCO_DATA],['farm',CROP_DATA]].forEach(function(pair){
            var facility=pair[0],farm=facility==='farm';
            Object.keys(pair[1]).forEach(function(k){
                var d=pair[1][k];
                if(d.itemGet!==current)return;
                var n=Math.round(d.itemAmount*(1+(s.skill[facility]||0)*SKILL_DATA[facility].buff));
                var wait=xNumber(d.timeMax/(1+(s.skill.manage||0)*SKILL_DATA.manage.buff));
                recipes.push(<div className="x-entry" key={facility+k}>
                    <strong>{BUILDING_DATA[facility].name} · {d.desc.slice(1,-1)} · 每批 {n} 件</strong>
                    <p>设置 {d.timeNeed} 小时 · {farm?'生长':'发酵'} {wait} 小时{farm?' · 春季生长速度加倍':''} · 冬季暂停</p>
                    {ingredients(d.require)}
                </div>);
            });
        });
        var pairs=ExpFactory.cookingRecipes(current);
        if(pairs.length)recipes.push(<div className="x-entry" key="cooker">
            <strong>炊具 · 每份 1 件</strong>
            <p>基础用时 {COOK_TIME_NEED} 小时{pairs.length>1?' · 以下搭配任选一组':''}</p>
            {pairs.map(ingredients)}
        </div>);
        Object.keys(TRAP_DATA).forEach(function(k){
            var trap=TRAP_DATA[k];
            if(!trap.itemGet[current])return;
            var amount=Math.round(trap.itemGet[current]*(1+0.5*XW.scienceLevel(s,'trapGet')));
            recipes.push(<div className="x-entry" key={'trap'+k}>
                <strong>陷阱 · {trap.desc.slice(1,-1)} · 捕获后可能获得 {amount} 件</strong>
                {trap.science?<p>需要「{ITEM_DATA[trap.science].name}」</p>:null}
                {ingredients(trap.require)}
            </div>);
        });
        Object.keys(PLACE_DATA).forEach(function(id){
            var p=PLACE_DATA[id],ps=s.placeSaveData[id],source=[];
            Object.keys(p.resource||{}).forEach(function(r){
                var node=p.resource[r],amount=node.things[current];
                if(!amount||node.event&&!s.eventSaveData[node.event].experienced)return;
                var need=Object.keys(node.require||{}).filter(function(k){return ITEM_DATA[k];}).map(function(k){return ITEM_DATA[k].name;});
                source.push(node.action+'「'+node.name+'」每次 '+amount*(1+(s.skill.greedy||0)*SKILL_DATA.greedy.buff)+' 件'+
                    (need.length?' · 需要'+need.join('、'):'')+(ps.visited?' · 剩余 '+ps.resource[r].amount+' 次':''));
            });
            if(current==='reiPart'&&ExpGateDuel.echoSite(id)){
                source.push('地牢回响可反复挑战，每次获得 1～8 颗魂晶石，首胜翻倍。');
                if(id==='dunguen')source.push('前往地牢 · 从 71 层开始掉落，101 层起战胜敌人或开启宝箱必得。');
            }
            if(p.gate){
                ExpGate.keys(id).forEach(function(k){
                    var f=MST_DATA[k];
                    if(f.reward[current])source.push('挑战「'+f.name+'」必得 '+f.reward[current]+' 件');
                });
            }
            if(p.snow){
                var guardian=ExpSnow.stations[id].boss;
                var bosses=id==='platformZero'?[guardian,'polarHunt']:[guardian];
                bosses.forEach(function(m){
                    var foe=MST_DATA[m];
                    if(foe&&(foe.reward[current]||foe.chanceGet[current]))source.push((m==='polarHunt'?'结局后挑战':'挑战')+'「'+foe.name+'」'+(foe.reward[current]?'必得':'有几率获得'));
                });
            }
            Object.keys(p.mst||{}).forEach(function(m){
                var enemy=MST_DATA[m];
                if(enemy.reward&&enemy.reward[current]||enemy.chanceGet&&enemy.chanceGet[current])source.push('狩猎「'+enemy.name+'」'+(enemy.reward&&enemy.reward[current]?'可获得':'有几率获得'));
            });
            if(ps.visited&&ps.things&&ps.things[current])source.push('可拾荒 · 尚有 '+ps.things[current]+' 件');
            if(!source.length)return;
            if(!XW.known(s,id)){hidden++;return;}
            var reason=XW.lockReason(s,id),point=XA.sites[id];
            located.push(<div className="x-entry" key={id}>
                <button disabled={!can} onClick={xAim.bind(null,g,point)}>定位</button>
                <strong>{p.name} {xCoord(point)}</strong>
                {reason?<p className="warn">{reason}</p>:null}
                {source.map(function(desc,i){return <p key={i}>{desc}</p>;})}
            </div>);
        });
        var seaSource=({glowKelp:'乘拾光号进入藻林，或完成芦苇浅湾。',pearlFog:'捞起透镜、探索虹贝礁或点亮灯塔。',shellPlate:'从沉帆海峡开始的虹贝礁可以打捞，点亮第二座及以后的灯塔也可获得。',whaleAmber:'点亮长夜冰海或风暴眼的灯塔。'})[current];
        if(seaSource)located.unshift(<div className="x-entry" key="sea"><strong><XIcon name="boat" size={16}/>浮灯群岛</strong>
            <p>{seaSource}在基地遥控打捞船，归港后货物存入出发基地的大箱子。</p></div>);
        return <div className="x-supply" ref="guide">
            {search}
            <h4><ItemArt item={current}/> {item.name} · {TYPE_DATA[item.type].name} · 随身 {s.boxSaveData.bag.things[current]||0} 件</h4>
            <p>{tips[current]||item.desc}</p>
            {!can?<p className="warn">回到地图或基地，才能定位路线。</p>:null}
            {recipes.length?<h4>制作方法</h4>:null}{recipes}
            {stored.length?<h4>基地库存</h4>:null}{stored}
            {located.length||hidden?<h4>野外来源</h4>:null}{located}
            {hidden?<p>还有 {hidden} 处可能的来源，继续寻找地点线索。</p>:null}
        </div>;
    }
});
var Journal=React.createClass({
    getInitialState:function(){
        var g=this.props.game,id=g.catalogItem;
        g.catalogItem=null;
        return {page:id?'supply':'guide',item:id};
    },
    render:function(){
        var g=this.props.game,s=g.state,w=s.world,page=this.state.page;
        return <div>
            <h3>远征手记</h3>
            <div className="x-tabs x-book-tabs">{['guide','supply','gate','tide','snow','survey','radio','post','bases','log'].map(function(id,i){
                return <button key={id} className={page===id?'selected':''} onClick={function(){this.setState({page:id})}.bind(this)}>{['目标','物资','万址之门','浮灯群岛','雪线末班车','七境手札','长夜电台','远方邮差','基地','行程记录'][i]}</button>
            }.bind(this))}</div>
            {page==='guide'?<Guide game={g}/>:null}
            {page==='gate'?<GateBook game={g}/>:null}
            {page==='snow'?<SnowJournal game={g}/>:null}
            {page==='tide'?<TideBook game={g}/>:null}
            {page==='supply'?<SupplyGuide game={g} item={this.state.item}/>:null}
            {page==='survey'?<SurveyBook game={g}/>:null}
            {page==='radio'?<RadioLog game={g}/>:null}
            {page==='post'?<PostBoard game={g}/>:null}
            {page==='bases'?<div>
                <h4>基地一览</h4>
                <p>角色共享已学科技。建筑、升级、大箱子和各类产出都保存在各自的基地。</p>
                {Object.keys(w.bases).map(function(id){
                    var b=w.bases[id],box=b.boxes.bigBox;
                    return <div className="x-entry" key={id}>
                        <button disabled={!g.canSave()} onClick={xAim.bind(null,g,b)}>定位</button>
                        <strong>{b.name} {xCoord(b)}{b.airstrip?' · 有机场':''}</strong>
                        {b.grid?<p><XIcon name="ps" size={15}/> {xGridState(b)} · 蓄电 {b.grid.energy}/{ExpGrid.capacity(b)}{b.grid.solar?' · 光伏':''}{b.grid.generator?' · 燃油发电'+(b.grid.auto?'（自动）':'（手动）'):''}</p>:null}
                        <p>{Object.keys(b.buildings).filter(function(k){return b.buildings[k].own&&k!=='build';}).map(function(k){return BUILDING_DATA[k].name+(b.buildings[k].hint?' !':'')}).join('、')||'待扩建'}</p>
                        {b.buildings.bigBox.own?<p>大箱子 {getLength(box.things)} / {box.size}　{Object.keys(box.things).map(function(k){return ITEM_DATA[k].name+'×'+box.things[k]}).join('　')}</p>:null}
                    </div>;
                })}
            </div>:null}
            {page==='log'?<div>
                <h4>抵达过的地方</h4>
                <p>已勘测 {getLength(w.seen)} / {XA.W*XA.H} 格　探访地点 {Object.keys(s.placeSaveData).filter(function(id){return s.placeSaveData[id].visited}).length} / {getLength(PLACE_DATA)}</p>
                <p>公路 {getLength(w.roads)} 格 · 铁路 {getLength(w.rails)} 格 · 载具 {w.vehicles.length} 辆 · 机器人 {w.robots.length} 台</p>
                <p>地面移动 {w.stats.steps} 格 · 飞行 {w.stats.flights} 次 · 耗时 {xNumber(w.stats.hours)} 小时 · 消耗 {xNumber(w.stats.fuel)} 燃油</p>
                <h4>最近的记录</h4>
                {w.log.length?w.log.map(function(l,i){return <p key={i}>第 {l.day} 天 {xTime(l.hour)}　{l.text}</p>}):<p>把背包收拾好，出门看看吧。</p>}
            </div>:null}
        </div>
    }
});
function xContainerName(id){
    return ({bag:'随身背包',register:'临时物品栏',marshGasTank:'沼气池',saltTray:'硝石槽',shit:'卫生间',cooked:'成品栏'})[id]||
        (BUILDING_DATA[id]&&BUILDING_DATA[id].name)||'物品栏';
}
var TransferPanel=React.createClass({
    getInitialState:function(){return {qty:'1',error:''};},
    choose:function(n){this.setState({qty:String(n),error:''});},
    submit:function(e){
        e.preventDefault();
        var g=this.props.game,t=g.state.transfer,n=Number(this.state.qty);
        if(!t||g.busy)return;
        var error=g.handleExchange(t.id,t.from,n,t.to);
        if(error)return this.setState({error:error});
        g.openMenu('');
        if(t.done)t.done();
        g.notify('已'+(t.to==='bag'?'取出':'放入')+' '+ITEM_DATA[t.id].name+' ×'+n);
    },
    render:function(){
        var g=this.props.game,s=g.state,t=s.transfer,boxes=s.boxSaveData;
        var amount=boxes[t.from].things[t.id]||0,current=boxes[t.to].things[t.id]||0;
        var n=Number(this.state.qty),valid=Number.isSafeInteger(n)&&n>0&&n<=amount;
        var full=g.checkFull(t.to,t.id),action=t.to==='bag'?'取出':'放入';
        var problem=full?xContainerName(t.to)+'已满。':!valid?'请填写 1 到 '+amount+' 的整数。':this.state.error;
        return <div className="x-overlay">
            <section className="x-modal x-transfer" role="dialog" aria-modal="true" aria-label="按数量取放">
                <div className="x-menu-bar"><strong>按数量{action}</strong>
                    <button className="x-close" aria-label="关闭" onClick={this.props.close}><XIcon name="close"/></button>
                </div>
                <form className="x-menu-body" onSubmit={this.submit}>
                    <div className="x-transfer-title"><ItemArt item={t.id}/><strong>{ITEM_DATA[t.id].name}</strong><small>可{action} {amount} 件</small></div>
                    <div className="x-transfer-stock">
                        <div>{xContainerName(t.from)}<b>{amount}{!problem?' → '+(amount-n):''}</b></div>
                        <XIcon name="arrow"/>
                        <div>{xContainerName(t.to)}<b>{current}{!problem?' → '+(current+n):''}</b></div>
                    </div>
                    <div className="x-file-row">
                        <input type="number" autoFocus={true} aria-label="转移数量" min="1" max={amount} step="1" required={true}
                            value={this.state.qty} onFocus={function(e){e.target.select();}} onChange={function(e){this.choose(e.target.value);}.bind(this)}/>
                        <button type="button" onClick={this.choose.bind(null,1)}>1 件</button>
                        <button type="button" onClick={this.choose.bind(null,Math.floor(amount/2))}>一半</button>
                        <button type="button" onClick={this.choose.bind(null,amount)}>全部</button>
                    </div>
                    {problem?<p className="warn" role="alert">{problem}</p>:null}
                    <div className="x-file-row x-transfer-actions">
                        <button type="button" onClick={this.props.close}>取消</button>
                        <button type="submit" className="x-primary" disabled={!!problem}>{'确认'+action}</button>
                    </div>
                </form>
            </section>
        </div>;
    }
});
var DiscardPanel=React.createClass({
    getInitialState:function(){
        var g=this.props.game;
        return {box:g.state.discardBox||'bag',id:g.state.discardId||'',qty:'1',error:''};
    },
    discard:function(){
        var g=this.props.game, s=g.state, b=this.state.box, id=this.state.id, n=Number(this.state.qty);
        var things=s.boxSaveData[b].things;
        if(!id||g.busy||getLength(s.mstState)||s.menuDesc.death)return;
        if(b!=='bag'&&(b!=='bigBox'||s.currentScene!=='home'||!s.buildingSaveData.bigBox.own))return;
        if(!Number.isSafeInteger(n)||n<1||!(things[id]>=n))return this.setState({error:'数量无效，请重新选择。'});
        var name=ITEM_DATA[id].name;
        var whole=things[id]===n,equip=ITEM_DATA[id].equipType;
        if(!window.confirm('确定从'+(b==='bag'?'随身背包':'本地大箱子')+'丢弃 '+name+' ×'+n+'？丢弃后无法取回。'))return;
        things[id]-=n;
        if(whole){
            delete things[id];
            if(b==='bag'){
                if(equip&&s.currentEquip[equip]===id)s.currentEquip[equip]=null;
                s.defaultWeapon=s.defaultWeapon.map(function(k){return k===id?'noWeapon':k;});
            }
            // 原版按物品种类共享耐久。其他基地还有同种物品时保留其磨损。
            if(ITEM_DATA[id].durable&&!s.boxSaveData.bag.things[id]&&!Object.keys(s.world.bases).some(function(k){
                var boxes=s.world.bases[k].boxes;
                return Object.keys(boxes).some(function(key){return boxes[key].things[id]>0;});
            }))s.durableSaveData[id]=0;
        }
        g.setState({boxSaveData:s.boxSaveData,currentEquip:s.currentEquip,durableSaveData:s.durableSaveData,
            defaultWeapon:s.defaultWeapon,detailedItem:'',detailedType:'',showMenu:'',discardId:'',discardBox:''});
        g.notify('已丢弃 '+name+' ×'+n);
    },
    render:function(){
        var g=this.props.game,s=g.state,b=this.state.box,stock=s.boxSaveData[b].things,items=Object.keys(stock);
        var id=this.state.id,n=Number(this.state.qty),data=id&&ITEM_DATA[id],amount=stock[id]||0;
        var valid=amount>0&&Number.isSafeInteger(n)&&n>=1&&n<=amount;
        var equipped=data&&b==='bag'&&data.equipType&&s.currentEquip[data.equipType]===id;
        var warehouse=s.currentScene==='home'&&s.buildingSaveData.bigBox.own;
        var choose=function(k){this.setState({id:k,qty:'1',error:''});}.bind(this);
        var switchBox=function(box){this.setState({box:box,id:'',qty:'1',error:''});}.bind(this);
        return <div className="x-discard">
            <h3>丢弃物品</h3>
            {warehouse?<div className="x-tabs">
                <button className={b==='bag'?'selected':''} onClick={switchBox.bind(null,'bag')}>随身背包</button>
                <button className={b==='bigBox'?'selected':''} onClick={switchBox.bind(null,'bigBox')}>本地大箱子</button>
            </div>:null}
            {items.length?<div className="x-throw-grid">{items.map(function(k){
                return <button key={k} aria-label={ITEM_DATA[k].name} className={id===k?'chosen':''} onClick={choose.bind(null,k)}>
                    <ItemArt item={k}/><span>{ITEM_DATA[k].name}</span><b>×{stock[k]}</b>
                </button>;
            })}</div>:<p>这里没有可以丢弃的物品。</p>}
            {data?<div className="x-throw-select">
                <strong>{data.name} · 持有 {amount}</strong>
                <p>{data.desc}</p>
                {equipped?<p className="warn">已装备，丢掉最后一件将自动卸下。</p>:null}
                {data.type==='quest'?<p className="warn">这是特殊物品，丢弃可能影响任务。</p>:null}
                <div className="x-file-row">
                    <label>数量 <input aria-label="丢弃数量" type="number" min="1" max={amount} step="1" value={this.state.qty}
                        onChange={function(e){this.setState({qty:e.target.value,error:''});}.bind(this)}/></label>
                    <button onClick={function(){this.setState({qty:String(amount)});}.bind(this)}>全部</button>
                    <small>{valid?'丢弃后剩余 '+(amount-n)+' 件':'请填写 1 到 '+amount+' 的整数'}</small>
                </div>
            </div>:<p>选中物品，再填写丢弃数量。</p>}
            {this.state.error?<p className="warn" role="alert">{this.state.error}</p>:null}
            <div className="x-file-row"><button className="x-danger" disabled={!valid} onClick={this.discard}>确认丢弃</button>
                <button onClick={g.openMenu.bind(null,'')}>取消</button></div>
        </div>
    }
});
var ExpMenu=React.createClass({
    componentDidMount:function(){window.addEventListener('keydown',this.keys);},
    componentWillUnmount:function(){window.removeEventListener('keydown',this.keys);},
    keys:function(e){if(e.key==='Escape')this.close();},
    close:function(){
        var g=this.props.game;
        g.openMenu(g.state.menuDesc.death?'custom':'');
    },
    render:function(){
        var g=this.props.game,s=g.state,tab=s.showMenu,dead=s.menuDesc.death;
        if(tab==='transfer'&&s.transfer)return <TransferPanel game={g} close={this.close}/>;
        var panel=tab==='saves'?<SavePanel game={g}/>:tab==='book'?<Journal game={g}/>:tab==='skill'?<SkillPanel game={g}/>:tab==='dev'&&s.dev?<DeveloperPanel game={g}/>:<SettingsPanel game={g}/>;
        if(tab==='discard')panel=<DiscardPanel game={g}/>;
        if(tab==='custom')panel=<div className="x-empty">
            <XIcon name="hp" size={38}/><h3>你死了！</h3><p>第 {s.time.day} 天 · {dead}</p>
            <button onClick={g.download}>读档</button><button onClick={g.init}>重新开始</button>
        </div>;
        return <div className="x-overlay">
            <section className="x-modal" role="dialog" aria-modal="true" aria-label={xTabs[tab]||(tab==='discard'?'丢弃物品':'冒险结束')}>
                <div className="x-menu-bar">
                    {dead?<strong>冒险结束</strong>:Object.keys(xTabs).map(function(k){
                        if(k==='dev'&&!s.dev)return null;
                        return <button key={k} className={tab===k?'selected':''} onClick={g.openMenu.bind(null,k)}><XIcon name={k}/>{xTabs[k]}</button>
                    })}
                    {tab!=='custom'?<button className="x-close" aria-label="关闭" onClick={this.close}><XIcon name="close"/></button>:null}
                </div>
                <div className="x-menu-body" key={tab}>{panel}</div>
            </section>
        </div>
    }
});
*/});
