var expeditionMap=Text(function(){/*
function xCoord(p){return '('+p.x+', '+p.y+')';}
// 只列出已揭开迷雾的调查点。固定坐标索引不进存档。
var xFinds=[];
for(var sy=0;sy<XA.H;sy++)for(var sx=0;sx<XA.W;sx++){
    var found=ExpSurvey.at(sx,sy);
    if(found)xFinds.push({x:sx,y:sy,key:XA.key(sx,sy),event:found});
}
function xOpenFinds(w){
    var dist=function(p){return Math.abs(p.x-w.pos.x)+Math.abs(p.y-w.pos.y);};
    return xFinds.filter(function(p){return w.seen[p.key]&&w.surveys[p.key]===undefined;})
        .sort(function(a,b){return dist(a)-dist(b);});
}
function xSurveyList(items){
    return Object.keys(items).map(function(id){return ITEM_DATA[id].name+' ×'+items[id];}).join('、');
}
var SurveyView=React.createClass({
    contextTypes:gameContext,
    getInitialState:function(){return {result:null};},
    choose:function(i){
        var g=this.context.game,s=g.state,w=s.world;
        if(g.busy)return;
        var price=ExpSurvey.preview(s,i);
        if(price.reason)return g.notify(price.reason);
        g.useTime(function(){
            var result=ExpSurvey.apply(g.state,i);
            if(result.reason)return g.notify(result.reason);
            var place=ExpSurvey.at(w.pos.x,w.pos.y);
            XW.log(g.state,place.name+' · '+result.choice.name+' '+result.text);
            this.setState({result:result});
            g.refreshWorld();
        }.bind(this),price.hours);
    },
    render:function(){
        var g=this.context.game,s=g.state,w=s.world,p=w.pos,k=XW.here(s);
        var find=ExpSurvey.at(p.x,p.y),record=w.surveys[k],done=record!==undefined;
        var terrain=XA.terrains[find.terrain],selected=find.choices[record],result=this.state.result;
        return <div className="x-workshop x-survey">
            <div className="x-subhead">
                <button onClick={g.callWindow.bind(null,null)}><XIcon name="back" size={16}/>返回地图</button>
                <strong>七境手札</strong><small>{terrain.name} {xCoord(p)}</small>
            </div>
            <div className="x-work-body">
                <div className="x-survey-head"><small><XIcon name="book" size={16}/> {done?'调查记录':'野外发现'}</small>
                    <h3>{find.name}</h3><p>{find.desc}</p>
                </div>
                {done?<div className="x-entry">
                    <strong><XIcon name="check" size={17}/>{selected.name}</strong>
                    <p>{result?result.text:selected.result}</p>
                    <p>这次选择已记入「远征手记」的「七境手札」。</p>
                </div>:<div>
                    <p className="x-note">只能选择一次。消耗和收获均从背包结算。</p>
                    {find.choices.map(function(ch,i){
                        var price=ExpSurvey.preview(s,i);
                        return <div key={i} className="x-project x-option">
                            <div><strong>{ch.name}</strong><small>{xNumber(ch.hours)} 小时 · 体力 {ch.ps}</small>
                                <p>{ch.desc}</p>
                                {getLength(ch.need)?<p>消耗 {xSurveyList(ch.need)}</p>:null}
                                {getLength(ch.give)?<p className="x-loot">获得 {xSurveyList(ch.give)}</p>:null}
                            </div>
                            <div><button className="x-primary" disabled={!!price.reason} onClick={this.choose.bind(null,i)}>{ch.name}</button>
                                {price.reason?<span className="x-why warn">{price.reason}</span>:null}</div>
                        </div>;
                    }.bind(this))}
                </div>}
            </div>
        </div>
    }
});
function xSurvey(g){g.callWindow(<SurveyView/>);}
function xLabel(s,p){
    var w=s.world,k=XW.key(p),id=XA.siteAt(p.x,p.y);
    if(w.bases[k])return w.bases[k].name;
    if(id&&XW.known(s,id))return XW.siteName(id);
    if(!w.seen[k])return '未探索';
    var event=ExpSurvey.at(p.x,p.y);
    if(event)return event.name+(w.surveys[k]!==undefined?' · 已调查':'');
    return w.marks[k]||XA.terrains[XA.terrain(p.x,p.y)].name;
}
function xToKey(k){var v=k.split(',');return {x:Number(v[0]),y:Number(v[1])};}
function xAim(game,point){
    if(!game.canSave())return game.notify('请结束当前操作，回到地图或基地。');
    game.navTarget={x:point.x,y:point.y};
    if(game.state.currentScene==='home'&&game.state.settings.autoSave)game.upload(true);
    game.setState({currentScene:'branch',showMenu:'',wind:null},function(){
        if(game.mapView)game.mapView.focusTarget(point);
    });
}
function SiteSelect(p){
    var s=p.game.state, w=s.world;
    var sites=Object.keys(XA.sites).filter(function(id){return XW.known(s,id);});
    var marks=Object.keys(w.marks),finds=xOpenFinds(w);
    return <select aria-label="选择地图目标" className="x-select-site" value="" onChange={function(e){
        if(e.target.value)p.go(xToKey(e.target.value));
    }}>
        <option value="">定位地点、基地或发现</option>
        <optgroup label="我的基地">{Object.keys(w.bases).map(function(k){
            var b=w.bases[k];return <option key={k} value={k}>{b.name} {xCoord(b)}{b.airstrip?' · 机场':''}</option>
        })}</optgroup>
        <optgroup label="地点与线索">{sites.map(function(id){
            var d=XA.sites[id];return <option key={id} value={XW.key(d)}>{XW.siteName(id)} {xCoord(d)}{XW.lockReason(s,id)?' · 未开放':''}</option>
        })}</optgroup>
        {finds.length?<optgroup label="待调查的发现">{finds.map(function(f){
            return <option value={f.key} key={f.key}>{f.event.name} {xCoord(f)}</option>
        })}</optgroup>:null}
        {w.vehicles.length?<optgroup label="载具停放处">{w.vehicles.map(function(v,i){
            return <option key={i} value={XW.key(v)}>{XW.modes[v.type]} {xCoord(v)}</option>
        })}</optgroup>:null}
        {marks.length?<optgroup label="我的标记">{marks.map(function(k){return <option key={k} value={k}>{w.marks[k]} ({k})</option>})}</optgroup>:null}
    </select>
}
function xTrip(g,target){
    var s=g.state, r=XW.trip(s,target,s.world.mode);
    if(!r.hours)return r;
    var h=s.time.hour+r.hours,days=Math.floor((h+1e-9)/24);
    r.arrival={day:s.time.day+days,hour:Math.max(0,h-days*24)};
    var after=g.afterTime(r.hours,{travel:true},r.arrival.day);
    r.full=Math.ceil(after.full.amount);
    r.moist=Math.ceil(after.moist.amount);
    r.hp=Math.ceil(after.hp.amount);
    r.cold=Math.ceil(s.playerState.hp.amount)-r.hp;
    if(!r.reason){
        if(r.moist<=0)r.reason='途中会脱水，请补充水分';
        else if(r.full<=0)r.reason='途中会挨饿，请先吃点东西';
        else if(r.hp<=0)r.reason='严寒致命，请先取暖或恢复体力';
    }
    return r;
}
function RouteInfo(p){
    var g=p.game,s=g.state,w=s.world,t=p.target,k=XW.key(t),current=k===XW.here(s);
    var id=XA.siteAt(t.x,t.y),seen=w.seen[k],base=w.bases[k],r=p.route;
    if(!XW.known(s,id))id='';
    var lock=id&&XW.lockReason(s,id), place=PLACE_DATA[id];
    var yields={},vehicles=w.vehicles.filter(function(v){return XW.key(v)===k;});
    if(place && !lock && seen)Object.keys(place.resource||{}).forEach(function(r){
        var data=place.resource[r];
        if(data.event&&!s.eventSaveData[data.event].experienced)return;
        for(var item in data.things)yields[item]=true;
    });
    var terrain=seen?XA.terrains[XA.terrain(t.x,t.y)].name:'迷雾';
    var find=seen&&ExpSurvey.at(t.x,t.y),recorded=w.surveys[k]!==undefined;
    var post=w.post&&w.post.active?ExpPost.status(s).active:null;
    var destination=post&&post.id===id;
    var isSignal=!!XW.signals[id], job=isSignal && XW.project(s,id), fixed=w.radio.fixed[id];
    return <div className="x-route">
        <div className="x-route-title"><small>{current?'当前位置':'选中目标'} {xCoord(t)}</small>
            {seen?<button title={w.marks[k]?'删除标记':'添加标记'} className={w.marks[k]?'marked':''} onClick={p.mark}><XIcon name="flag" size={17}/></button>:null}
        </div>
        <h3>{xLabel(s,t)}</h3>
        <p>{terrain}{w.roads[k]?' · 公路':''}{w.rails[k]?' · 铁路':''}{base&&base.airstrip?' · 机场':''}
            {vehicles.map(function(v,i){return <span key={i}> · {XW.modes[v.type]}</span>})}</p>
        {base&&id?<b>{XW.siteName(id)}</b>:null}
        {find?<p className="x-yields">{base?find.name+' · ':''}{recorded?'七境手札已收录':'野外发现 · 抵达后可调查'}</p>:null}
        {w.marks[k]?<small>标记 · {w.marks[k]}</small>:null}
        {lock?<p className="warn"><XIcon name="lock" size={14}/>{lock}</p>:null}
        {place&&place.snow&&!lock?<p className="warn">雪线末班车 · {id==='switchyard'&&!XS.done(s,'snowStart')?'带电池 2、铜线 4':'高危区域'}<br/>战斗自选，可安全采集。</p>:null}
        {getLength(yields)?<p className="x-yields">{Object.keys(yields).slice(0,6).map(function(x){return ITEM_DATA[x].name}).join('、')}</p>:null}
        {destination?<div className="x-delivery">
            <strong>邮差委托 · {post.expired?'已逾期':'剩 '+xPostTime(post.remaining)}</strong>
            <p>{xSurveyList(post.need)}{post.isFast?' · 速递中':''}</p>
            {current?<div><button className="x-primary" disabled={!!post.reason} onClick={xPostAction.bind(null,g,'deliver')}>交付物资</button>
                {post.reason?<p className="warn">{post.reason}</p>:null}</div>:null}
        </div>:null}
        {current?<div className="x-arrived">
            {base?<button className="x-primary" onClick={p.enter.bind(null,'base')}><XIcon name="home"/>进入基地</button>:null}
            {place?<button className="x-primary" disabled={!!lock} onClick={p.enter.bind(null,'place')}>{'进入'+place.name}</button>:null}
            {find?<button className={recorded?'':'x-primary'} onClick={xSurvey.bind(null,g)}><XIcon name="book" size={16}/>{recorded?'回看调查记录':'调查'+find.name}</button>:null}
            {isSignal&&!lock?(fixed?<p>{XW.signals[id].text}</p>:<div>
                <XCost need={job.need} s={s} game={g}/><small>{job.reason}</small>
                <button disabled={!!job.reason} className="x-primary" onClick={xConstruct.bind(null,g,id,t,null)}>修复信号台 · 3 小时</button>
            </div>):null}
            {!base&&!isSignal?<button onClick={p.works}>在此建立基地</button>:null}
            {base?<button onClick={xWorkshop.bind(null,g,'motor')}>工程工坊</button>:null}
            {!place&&!base&&!isSignal&&!find?<small>选中其他格子以预览路线。</small>:null}
        </div>:<div className="x-travel">
            {r.partial?<p>前方有雾，先探至 {xCoord(r.to)}。</p>:null}
            {r.path.length?<div className="x-estimate"><strong>{r.mode==='plane'?'直飞':r.path.length+' 格'}</strong><span>{xNumber(r.hours)} 小时</span>{r.fuel?<span>耗油 {r.fuel}{s.eventSaveData.snowRide.experienced?' · 已省 20%':''}</span>:null}</div>:null}
            {r.arrival?<div className="x-arrival">
                <div>预计第 {r.arrival.day} 天 {xTime(r.arrival.hour)} 抵达</div>
                <span className={r.full<=12?'warn':''}><XIcon name="full" size={14}/>满腹 {Math.max(0,r.full)}</span>
                <span className={r.moist<=12?'warn':''}><XIcon name="moist" size={14}/>水分 {Math.max(0,r.moist)}</span>
                {r.cold>0?<div className="warn">严寒将扣除约 {r.cold} 点生命</div>:null}
                {!r.reason&&(r.full<=12||r.moist<=12)?<div className="warn">余量偏低，别忘了备好回程补给。</div>:null}
            </div>:null}
            {r.reason?<p className="warn">{r.reason}</p>:null}
            <button className="x-primary" disabled={!!r.reason} onClick={p.move}>{r.partial?'向此探索':XW.modes[w.mode]+'前往'}<XIcon name="arrow" size={16}/></button>
        </div>}
        {post&&!destination?<button className="x-market x-delivery-link" onClick={p.go.bind(null,post)}>
            <XIcon name="flag" size={15}/>{'送往'+post.name+(post.expired?' · 逾期':' · '+xPostTime(post.remaining))}
        </button>:null}
    </div>
}

var ExpMap=React.createClass({
    contextTypes:gameContext,
    getInitialState:function(){
        var g=this.context.game,w=g.state.world;
        return {center:w.pos,target:g.navTarget||w.pos,hover:null,full:false,size:42,tab:'go'};
    },
    componentDidMount:function(){
        var g=this.context.game;
        g.mapView=this;g.navTarget=null;
        window.addEventListener('keydown',this.keys);
        var c=this.refs.canvas;
        c.addEventListener('pointerdown',this.down);
        c.addEventListener('pointermove',this.pointer);
        c.addEventListener('pointerup',this.up);
        c.addEventListener('pointercancel',this.cancel);
        c.addEventListener('wheel',this.wheel,{passive:false});
        this.observer=new ResizeObserver(this.paint);
        this.observer.observe(c);
        if(c.clientWidth<420)this.setState({size:32});
        this.paint();
    },
    componentWillUnmount:function(){
        this.context.game.mapView=null;
        this.observer.disconnect();
        window.removeEventListener('keydown',this.keys);
        var c=this.refs.canvas;
        c.removeEventListener('pointerdown',this.down);
        c.removeEventListener('pointermove',this.pointer);
        c.removeEventListener('pointerup',this.up);
        c.removeEventListener('pointercancel',this.cancel);
        c.removeEventListener('wheel',this.wheel);
    },
    componentDidUpdate:function(){this.paint();},
    paint:function(){
        var g=this.context.game;
        if(!this.refs.canvas)return;
        ExpDrawing.draw(this.refs.canvas,g.state,this.state,g.journey||this.preview,g.journey?g.state.progress:0);
    },
    blocked:function(){var g=this.context.game;return g.busy||!!g.state.showMenu||!!g.state.wind;},
    down:function(e){
        if(this.blocked()||e.button!==0)return;
        this.drag={x:e.clientX,y:e.clientY,from:this.state.center,moved:false};
        this.refs.canvas.setPointerCapture(e.pointerId);
    },
    point:function(e){return ExpDrawing.locate(this.refs.canvas,this.context.game.state.world,this.state,e.clientX,e.clientY);},
    pointer:function(e){
        if(this.blocked())return;
        if(this.drag&&!this.state.full){
            var d=this.drag,dx=d.x-e.clientX,dy=d.y-e.clientY;
            if(Math.abs(dx)+Math.abs(dy)>5 || d.moved) {
                d.moved=true;
                var x=Math.max(0,Math.min(XA.W-1,d.from.x+dx/this.state.size));
                var y=Math.max(0,Math.min(XA.H-1,d.from.y+dy/this.state.size));
                this.setState({center:{x:x,y:y},hover:null}); return;
            }
        }
        var pt=this.point(e), old=this.state.hover;
        if(pt&&(!old||XW.key(pt)!==XW.key(old)))this.setState({hover:pt});
    },
    cancel:function(){this.drag=null;},
    up:function(e){
        if(!this.drag || this.blocked())return;
        var d=this.drag;
        this.drag=null;
        var pt=this.point(e);
        if(!pt||d.moved)return;
        if(!this.state.full && this.state.tab==='go' && XW.key(pt)===XW.key(this.state.target) && XW.key(pt)!==XW.here(this.context.game.state))this.move();
        else if(this.state.full&&XW.key(pt)===XW.key(this.state.target))this.setState({center:pt,full:false,hover:null});
        else if(this.state.full)this.setState({target:pt});
        else this.setState({target:pt});
    },
    wheel:function(e){if(this.blocked()||e.ctrlKey)return;e.preventDefault();this.zoom(e.deltaY<0?1:-1);},
    zoom:function(dir){
        var size=this.state.full?22:Math.max(22,Math.min(62,this.state.size+dir*10));
        this.setState({size:size,full:false,center:this.state.full?this.state.target:this.state.center,hover:null});
    },
    focusTarget:function(t){
        var w=this.context.game.state.world;
        var wide=Math.abs(t.x-w.pos.x)>5 || Math.abs(t.y-w.pos.y)>4;
        this.setState({target:t,center:w.pos,full:wide,hover:null});
    },
    center:function(){
        var pos=this.context.game.state.world.pos;
        this.setState({center:pos,target:pos,hover:null,full:false});
    },
    setMode:function(e){
        var g=this.context.game,m=e.target.value;
        if(m!=='walk'&&!XW.parked(g.state.world,m))return;
        g.state.world.mode=m;
        g.refreshWorld();
    },
    step:function(dx,dy){
        if(this.blocked())return;
        var g=this.context.game,w=g.state.world,pt={x:w.pos.x+dx,y:w.pos.y+dy};
        if(!XA.inside(pt.x,pt.y))return g.notify('已到地图边界。');
        this.setState({target:pt,tab:'go',full:false},this.move);
    },
    keys:function(e){
        if(this.blocked()||e.altKey||e.ctrlKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
        var key=e.key.toLowerCase();
        var dir=({w:[0,-1],a:[-1,0],s:[0,1],d:[1,0],arrowup:[0,-1],arrowleft:[-1,0],arrowdown:[0,1],arrowright:[1,0]})[key];
        if(dir){e.preventDefault();this.step(dir[0],dir[1]);}
        if(key==='escape')this.center();
        if(key==='enter' && e.target.tagName!=='BUTTON' && !e.repeat){
            e.preventDefault();
            var s=this.context.game.state;
            if(XW.key(this.state.target)!==XW.here(s))this.move();
            else if(!XW.atBase(s)&&ExpSurvey.at(s.world.pos.x,s.world.pos.y))xSurvey(this.context.game);
            else this.enter(XW.atBase(s)?'base':'place');
        }
    },
    enter:function(kind){
        var g=this.context.game;
        var reason=XW.enter(g.state,kind);
        if(reason)return g.notify(reason);
        g.AudioEngine.playEffect(kind==='base'?'door_closed':'door');
        g.refreshWorld();
    },
    move:function(){
        if(this.blocked())return;
        var g=this.context.game,s=g.state,w=s.world,to=this.state.target;
        var trip=xTrip(g,to);
        if(trip.reason)return g.notify(trip.reason);
        g.useTime(function(){
            var result=XW.move(g.state,to,w.mode);
            if(result.reason)return g.notify(result.reason);
            this.setState({center:w.pos,full:false,tab:'go',hover:null,target:result.partial?to:w.pos});
            g.refreshWorld();
        }.bind(this),trip.hours,{travel:trip});
    },
    mark:function(){
        var g=this.context.game,w=g.state.world,k=XW.key(this.state.target);
        if(w.marks[k])delete w.marks[k];
        else {
            var name=window.prompt('给这个标记起名（最多 16 字）','路标 '+(Object.keys(w.marks).length+1));
            if(!name||!name.trim())return;
            w.marks[k]=name.trim().slice(0,16);
        }
        g.refreshWorld();
    },

    render:function(){
        var g=this.context.game,s=g.state,w=s.world,t=this.state.target,tab=this.state.tab;
        var current=XW.key(t)===XW.here(s), hover=this.state.hover||t;
        var r=xTrip(g,t);
        var road=tab==='works'&&!current?XW.project(s,'road',t):null;
        this.preview=road&&road.line?{path:road.line.slice(1)}:r;
        var setTab=function(k){this.setState({tab:k});}.bind(this);
        return <div className="x-map">
            <div className="x-atlas">
                <div className="x-mapbar">
                    <span>{xCoord(hover)}　{xLabel(s,hover)}</span>
                    <button title="缩小" onClick={this.zoom.bind(null,-1)}><XIcon size={16} name="minus"/></button>
                    <button title="放大" onClick={this.zoom.bind(null,1)}><XIcon size={16} name="plus"/></button>
                    <button title="回到角色" onClick={this.center}><XIcon size={16} name="target"/></button>
                    <button onClick={function(){this.setState({full:!this.state.full,center:t,hover:null})}.bind(this)}>{this.state.full?'局部':'全图'}</button>
                </div>
                <canvas ref="canvas" aria-label="世界网格地图，点格预览，方向键移动" onMouseLeave={function(){this.setState({hover:null});}.bind(this)}></canvas>
                {this.state.full?<div className="x-help x-legend"><span>● 角色</span><span>■ 基地</span><span>■ 地点</span><span>■ 载具</span>点选后再点放大</div>:
                    <div className="x-help">点格预览 · 再点前往 · 拖动平移 · WASD 移动 · <b>？</b> 调查</div>}
            </div>
            <div className="x-route-panel">
                <div className="x-tabs">{['go','works'].map(function(v,i){
                    return <button key={v} onClick={setTab.bind(null,v)} className={tab===v?'selected':''}>{['行程','施工'][i]}</button>;
                })}</div>
                <SiteSelect game={g} go={this.focusTarget}/>
                {tab==='go'?<div>
                    <div className="x-vehicle">
                        <XIcon name={w.mode}/><select aria-label="交通方式" value={w.mode} onChange={this.setMode}>
                            {Object.keys(XW.modes).map(function(m){
                                var disabled=m!=='walk'&&!XW.parked(w,m);
                                return <option key={m} value={m} disabled={disabled}>{XW.modes[m]}{disabled?' · 未停靠':''}</option>
                            })}
                        </select><span title="随身余油、背包及脚下基地的燃油"><XIcon name="fuel" size={14}/>{XW.fuel(s)}</span>
                    </div>
                    <RouteInfo game={g} target={t} route={r} go={this.focusTarget} move={this.move} enter={this.enter} works={setTab.bind(null,'works')} mark={this.mark}/>
                    {s.eventSaveData.trade.experienced?<button className="x-market" onClick={function(){g.callWindow(<div><TradeListComponent/><div><BtnBack/></div></div>)}}><XIcon name="market" size={16}/>集市 · {s.tradeSaveData.length}</button>:null}
                </div>:<div className="x-roadwork">
                    <small>{current?'在脚下施工。选其他格可沿线铺路。':'从脚下铺至 '+xCoord(t)+'，含起终点。'}</small>
                    {!current?<button onClick={this.center}>只修脚下</button>:null}
                    {current&&!XW.atBase(s)?<ProjectRow game={g} id="base" done={setTab.bind(null,'go')}/>:null}
                    {['road','rail'].map(function(id){return <ProjectRow game={g} key={id} id={id} to={t}/>})}
                </div>}
            </div>
        </div>
    }
});
*/});
