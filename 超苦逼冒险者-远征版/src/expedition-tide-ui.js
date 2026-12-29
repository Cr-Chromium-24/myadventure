var tideUI = Text(function(){/*
var Sea=ExpTide;
function openTide(g){
    g.openMenu('');
    g.callWindow(<TideDesk/>);
}
function TideBanner(p){
    return <div className="sea-banner">
        <small><XIcon name="boat" size={16}/> 拾光号　·　浮灯群岛</small>
        <h4>{p.title}</h4>
        <span>{p.sub}</span>
    </div>;
}
function TideBook(p){
    var g=p.game,s=g.state,t=Sea.data(s),active=t.active,from=active&&s.world.bases[active.home];
    var ready=g.canSave()&&s.currentScene==='home'&&(!active||active.home===XW.here(s));
    var count=t.wins.slice(0,3).filter(Boolean).length;
    return <div className="sea-log">
        <TideBanner title={count===3?'鲸背镇的引航员':'海上漂来的声音'} sub={'灯塔 '+count+' / 3　·　出航 '+t.serial+' 次'}/>
        <p>一只装着天线的木瓶漂到了岸边。“你好，我们的镇子走丢了。我们还在镇子里。”</p>
        <p>研究「电工基础」，在有大箱子的基地组装遥控打捞船。逐段选航线，打捞金色透镜，点亮三座灯塔。鲸背镇的装箱法能让所有运输机器人每趟多运 4 件。</p>
        <p>在手记的「物资」页搜索「群岛」，可查阅九种海上物资、装备和食谱。</p>
        {active?<p className="snow-guide">{'拾光号停在'+Sea.zones[active.zone].name+'，请在'+from.name+'继续领航。'}</p>:null}
        {p.desk?null:ready?<button className="x-primary" onClick={openTide.bind(null,g)}>{active?'继续领航':'打开船坞'}</button>:
            <button disabled={!g.canSave()} onClick={xAim.bind(null,g,from||s.world.bases[s.world.active])}>定位{active?'出发基地':'最近驻地'}</button>}
        {s.placeSaveData.gulf.visited?<p className="good">藏宝湾已校准潮汐表，每次出航多 1 点船电。</p>:
            <p>额外线索 · 完成猎龙委托，亲自进入藏宝湾，水手会帮你校准潮汐表。</p>}
        {Object.keys(t.stores).map(function(k){
            return <p key={k} className="warn">{s.world.bases[k].name} 码头待领 · {Sea.contents(t.stores[k])}</p>;
        })}
        <h4>引航记录　·　风暴眼最高分 {t.best}</h4>
        {Sea.zones.map(function(zone,z){
            return <div className="x-entry" key={z}>
                <strong>{zone.name} · {t.wins[z]?'点亮 '+t.wins[z]+' 次':Sea.unlocked(t,z)?'待点亮':'未开放'}</strong>
                <p>{t.wins[z]?zone.story:zone.desc}</p>
            </div>;
        })}
        <h4>海上来电　·　{Object.keys(t.found).length} / 16</h4>
        {Object.keys(t.found).length?Object.keys(t.found).sort().map(function(k){
            var z=+k[0],q=ExpIslands.get(z,+k[1]);
            return <div className="x-entry" key={k}><strong>{q.title} · {Sea.zones[z].name}</strong><p>{q.desc}</p>
                {q.choices.map(function(ch,i){return t.found[k]&(1<<i)?<p key={i}><b>{ch.name}</b>　{ch.text}</p>:null;})}
            </div>;
        }):<p>在海图上前往有天线的航点，回应无线电。再次遇见同一呼叫可以选另一种做法。</p>}
    </div>;
}
var seaIcon={start:'boat',light:'flag',lens:'sun',port:'build',wreck:'bigBox',flow:'ps',grove:'farm',radio:'radio',reef:'magicTable'};
var seaHints={lens:'顺潮不伤船，逆潮会擦伤。捞取透镜还能获得雾珠。',port:'修复 2 点船体。',wreck:'绞盘需 2 电，可打捞工业材料。',flow:'不用电，顺流发电 1 点。',grove:'打捞月光藻和生鱼。',radio:'收到无线电呼叫，抵达后可二选一。',reef:'涨潮损失 1 点船体，退潮损失 2 点。',light:'到达即归港，透镜足够才能点亮灯塔。',start:'这是拾光号的出发点。'};
function tideLabel(node){
    return Sea.names[node.kind]+(node.kind==='lens'?(node.high?' ↑':' ↓'):'');
}
function seaChanges(q){
    var parts=[];
    if(q.effect)parts.push(q.effect);
    if(q.shield!==undefined)parts.push(q.shield?'获得护板':'消耗护板');
    if(q.hull)parts.push('船体 '+(q.hull>0?'+':'')+q.hull);
    if(q.charge)parts.push('船电 '+(q.charge>0?'+':'')+q.charge);
    if(Object.keys(q.loot).length)parts.push(Sea.contents(q.loot));
    return parts.join(' · ')||'无额外变化';
}
function TideMap(p){
    var v=p.v,cols=v.map.length,now=v.path.length-1,links=[],buttons=[],track=['北','中','南'];
    var px=function(x){return 5.8+88.4*x/(cols-1);},py=function(y){return 18+32*y;};
    v.map.forEach(function(col,x){
        col.forEach(function(n,y){
            if(!n)return;
            var on=v.path[x]===y,here=on&&x===now,open=x===now+1&&Math.abs(v.path[now]-y)<=1&&!v.pending;
            if(x) v.map[x-1].forEach(function(prev,k){
                if(!prev||Math.abs(k-y)>1)return;
                var lit=v.path[x-1]===k&&(on||open);
                links.push(<line key={x+'-'+k+'-'+y} x1={px(x-1)+'%'} y1={py(k)+'%'} x2={px(x)+'%'} y2={py(y)+'%'}
                    stroke={lit?'#f4c97a':'#92c7c5'} opacity={lit?1:0.42} strokeWidth={lit?2.3:1.1} strokeDasharray={lit&&on?'':'4,4'}/>);
            });
            var hint=tideLabel(n)+' · '+seaHints[n.kind];
            buttons.push(<button type="button" key={x+'-'+y} aria-label={'第'+x+'段'+track[y]+'线 '+tideLabel(n)} title={hint}
                className={'sea-node sn-'+n.kind+(on?' sailed':'')+(open?' reachable':'')+(here?' aboard':'')}
                style={{left:px(x)+'%',top:py(y)+'%'}} onClick={open?p.go.bind(null,'move',y):p.info.bind(null,hint)}>
                <XIcon name={here?'boat':seaIcon[n.kind]} size={19}/>
                <small>{here?'拾光号':tideLabel(n)}</small>
            </button>);
        });
    });
    return <div className={'sea-chart sea-zone-'+v.zone}>
        <svg width="100%" height="100%" aria-hidden="true">{links}</svg>
        {buttons}
    </div>;
}
function TideStatus(p){
    var v=p.v,seg=Sea.zones[v.zone];
    return <div className="sea-meters">
        <strong>{seg.name} · {v.path.length-1}/{seg.steps}</strong>
        <b className={v.hull<3?'warn':''}>船体 {v.hull}/{v.max.hull}</b>
        <b className={v.charge<3?'warn':''}>船电 {v.charge}/{v.max.charge}</b>
        <b className="sea-gold">透镜 {v.lenses}/{seg.goal}</b>
        <b>{v.high?'↑ 涨潮':'↓ 退潮'}</b>
    </div>;
}
function TideBoard(p){
    var t=p.t,v=p.v,g=p.game,s=g.state,seg=Sea.zones[v.zone],a=t.active;
    var x=v.path.length,y=v.path[x-1],track=['北','中','南'],choices=[];
    function button(key,cmd,label,icon,important){
        var q=Sea.step(t,v,cmd);
        return <button key={key} className={'sea-route'+(important?' to-lens':'')} disabled={!!q.reason}
            onClick={p.act.bind(null,'move',cmd)}>
            <b><XIcon name={icon} size={17}/> {label}</b>
            <span>{q.reason||seaChanges(q)}</span>
        </button>;
    }
    if(v.pending){
        v.pending.choices.forEach(function(ch,i){choices.push(button(i,i?'b':'a',ch.name,i?'flag':'radio',false));});
    }else{
        v.map[x].forEach(function(node,i){
            if(!node||Math.abs(y-i)>1)return;
            var dest=node.kind==='light';
            var label=dest?(v.lenses>=seg.goal?'点亮灯塔并归港':'直接归港 · 透镜不足'):track[i]+'线 · '+tideLabel(node);
            choices.push(button(i,i,label,seaIcon[node.kind],node.kind==='lens'||dest));
        });
    }
    var patch=Sea.check(s,'move','patch'),wait=Sea.check(s,'move','wait');
    return <div className="sea-playing">
        <TideStatus v={v}/>
        <TideMap v={v} info={p.info} go={p.act}/>
        <p className="sea-message" aria-live="polite">{p.hint||v.note}</p>
        {v.pending?<p className="sea-question"><b>{v.pending.title}</b>　{v.pending.desc}</p>:null}
        <div className="sea-choices">{choices}</div>
        {!v.pending?<div className="sea-maneuvers">
            <button disabled={!!wait.reason} title={wait.reason||'原地切换潮位，耗时半小时'} onClick={p.act.bind(null,'move','wait')}>{v.held?'已等潮':'等潮 · '+wait.cost+' 电'}</button>
            <button disabled={!!patch.reason} title={patch.reason||'消耗 1 份船用补片修复 2 点船体'} onClick={p.act.bind(null,'move','patch')}>{v.patch?'已修补':'修补 · 补片 '+(XW.stock(s).tidePatch||0)}</button>
            <small>{v.shield?'已装护板 · ':''}{seg.rule}</small>
        </div>:null}
        <div className="sea-freight"><small>货舱 · {Sea.contents(v.loot)||'空'} </small>
            <button className="x-danger" onClick={p.rescue}>呼叫救援</button></div>
        <small>每段半小时，涨退潮交替。返回基地可暂停、存档，之后在{g.state.world.bases[a.home].name}继续。</small>
    </div>;
}
function TideDepot(p){
    var s=p.game.state,store=p.t.stores[XW.here(s)];
    return <div className="sea-depot"><b>码头待领</b>　{Sea.contents(store)}
        <p>大箱子已满，剩余货物在此保管。腾出空位后可以继续领取。</p>
        <button onClick={p.act.bind(null,'claim',null)}>移入大箱子</button>
        <button onClick={p.act.bind(null,'take',null)}>装入背包</button>
    </div>;
}
function TidePlans(p){
    var s=p.game.state,t=p.t,boat=t.parts.boat;
    return <div>
        <TideBanner title={boat?'改装船坞':'给漂流瓶回信'} sub={boat?'改装永久保留　·　所有基地共用':'一只木瓶靠了岸，瓶塞上装着天线。'}/>
        {!boat?<p>“你好，我们的镇子走丢了。我们还在镇子里。”　将小船接上无线电，从基地遥控它去点亮三座灯塔。</p>:null}
        {(boat?['hull','cell','vane','net']:['boat']).map(function(id){
            var q=Sea.plans[id],owned=t.parts[id],job=Sea.check(s,'build',id);
            return <div className="x-project" key={id}>
                <div><strong>{q.name}</strong><small>{owned?'已装配':q.hours+' 小时'}</small><p>{q.desc}</p>
                    {!owned?<XCost need={q.need} s={s} game={p.game}/>:null}</div>
                {owned?<XIcon name="check"/>:<div>{job.reason?<span className="x-why">{job.reason}</span>:null}
                    <button className="x-primary" disabled={!!job.reason} onClick={p.act.bind(null,'build',id)}>{(boat?'安装':'组装')+q.name}</button></div>}
            </div>;
        })}
        <p className="x-note">需电工基础和本地大箱子。材料先取背包，再取本地大箱子。制作机器人可以用「船坞备料」补充铜线、电池和船用补片。</p>
    </div>;
}
function TideLaunch(p){
    var s=p.game.state,t=p.t,z=p.zone,seg=Sea.zones[z],job=Sea.check(s,'launch',z);
    var max=Sea.limits(t,s.placeSaveData.gulf.visited);
    return <div>
        <TideBanner title={seg.name} sub={'航程 '+seg.steps+' 段　·　需要 '+seg.goal+' 枚透镜'}/>
        <div className="sea-zones">{Sea.zones.map(function(q,i){
            var ok=Sea.unlocked(t,i);
            return <button aria-pressed={i===z} disabled={!ok} key={i} title={ok?q.desc:'需点亮上一座灯塔'} onClick={p.select.bind(null,i)}>
                <XIcon name={!ok?'lock':t.wins[i]?'check':'flag'} size={15}/>{q.name}</button>;
        })}</div>
        <p>{seg.desc}　<b>{seg.rule}</b></p>
        <p className="sea-prize">点灯奖励　{Sea.contents(seg.prize)}{z===2?'　·　所有运输机器人载量升至 12 件':''}</p>
        {z===3?<p>本航线有四枚透镜，收集三枚即可点灯。每枚透镜 100 分，剩余船体每点 10 分、电量每点 5 分，货物每件 1 分。纪录 {t.best} 分。</p>:null}
        <div className="x-project">
            <div><strong>船体 {max.hull}　船电 {max.charge}</strong>
                <small>准备 0.5 小时</small>
                <XCost need={job.need} s={s} game={p.game}/>
                <p>{job.grid?'从营地蓄电池取 4 点电。':'蓄电不足 4 点，用 1 节电池供电。'}</p>
            </div>
            <div>{job.reason?<span className="x-why">{job.reason}</span>:null}
                <button className="x-primary" disabled={!!job.reason} onClick={p.act.bind(null,'launch',z)}>出航</button></div>
        </div>
        <p className="x-note">向右选择相邻航点，优先打捞金色透镜。船损可以用补片修理一次。归港货物自动入库，途中遇险可呼叫救援，保留每种货物的一半，向下取整。</p>
    </div>;
}
function TideReport(p){
    var r=p.report,z=Sea.zones[r.zone];
    var title=r.rescued?'救援船已经靠岸':r.lit?z.name+' · 灯塔亮了':'平安归港';
    return <div className="sea-report">
        <TideBanner title={title} sub={'本航次打捞透镜 '+r.lenses+' / '+z.goal}/>
        {r.lit?<p>{z.story}</p>:<p>{r.rescued?'救援队带回了拾光号和半数货物，船体会在下一航次恢复。':'货物已送回本地。下次记得在抵达前捞够透镜。'}</p>}
        {r.first&&r.zone<3?<p className="sea-prize">{'新航线 · '+Sea.zones[r.zone+1].name}{r.zone===2?'　所有运输机器人每趟可运 12 件。':''}</p>:null}
        {r.lit&&r.zone===3?<p className="sea-prize">本次得分 {r.points}　·　最高 {p.t.best}</p>:null}
        <p><b>返航货物</b>　{Sea.contents(r.loot)||'空舱'}</p>
        <p>已优先放入本地大箱子。{r.first?'这段故事已记入远征手记。':''}</p>
        {r.lit?<p className="good">{['在船坞用雾珠加固船壳，或将月光藻和生鱼放进炊具煮汤。','带上虹贝甲片和雾珠，去制造台制作虹贝轻履。','两块鲸蜡琥珀可制成鲸歌吊坠，佩戴后持续恢复生命和体力。','回到船坞装上拢雾网，每枚透镜都能多带回一颗雾珠。'][r.zone]}</p>:null}
        <button className="x-primary" onClick={p.close}>返回选航</button>
    </div>;
}
var TideDesk=React.createClass({
    contextTypes:gameContext,
    getInitialState:function(){
        var t=Sea.data(this.context.game.state);
        return {page:'sea',zone:t.active?t.active.zone:t.wins.slice(0,3).filter(Boolean).length,report:null,hint:''};
    },
    tab:function(page){this.setState({page:page,hint:''});},
    rescue:function(){
        if(confirm('现在返航将由救援船拖回，每种货物只保留一半，向下取整。确定呼叫救援吗？'))this.act('return',null);
    },
    act:function(kind,value){
        var g=this.context.game,s=g.state;
        var q=Sea.check(s,kind,value);
        if(q.reason)return g.notify(q.reason);
        if(q.hours){
            var after=g.afterTime(q.hours,{},s.time.day+Math.floor((s.time.hour+q.hours)/24));
            if(after.hp.amount<=0||after.moist.amount<=0||after.full.amount<=0)return g.notify('此操作可能危及生命，请先补充食物、水分或取暖。');
        }
        g.useTime(function(){
            var outcome=Sea.act(g.state,kind,value);
            if(outcome.reason)return g.notify(outcome.reason);
            var next={hint:''};
            if(outcome.report){
                next.report=outcome.report;
                if(outcome.report.first)next.zone=Math.min(3,outcome.report.zone+1);
            }
            if(kind==='build'){
                g.AudioEngine.playEffect('build');
                if(value==='boat')next.page='sea';
            }else if(kind==='launch'||outcome.report)g.AudioEngine.playEffect('bell');
            if((kind==='claim'||kind==='take'||kind==='build')&&outcome.note)g.notify(outcome.note);
            this.setState(next);
            g.refreshWorld();
        }.bind(this),q.hours);
    },
    render:function(){
        var g=this.context.game,s=g.state,t=Sea.data(s),a=t.active,page=this.state.page,here=XW.here(s);
        var boat=t.parts.boat,report=this.state.report,local=!a||a.home===here;
        var content,mode=page==='sea'&&!boat?'yard':page;
        if(mode==='book')content=<TideBook game={g} desk={true}/>;
        else if(mode==='yard')content=<TidePlans game={g} t={t} act={this.act}/>;
        else if(!local)content=<div className="x-empty"><XIcon name="radio" size={36}/><h4>等待接管</h4>
            <p>拾光号从「{s.world.bases[a.home].name}」出发。回到该基地 {a.home} 继续领航。</p></div>;
        else if(a)content=<TideBoard game={g} t={t} v={Sea.replay(t)} act={this.act} rescue={this.rescue}
            hint={this.state.hint} info={function(hint){this.setState({hint:hint});}.bind(this)}/>;
        else if(report)content=<TideReport report={report} t={t} close={function(){this.setState({report:null});}.bind(this)}/>;
        else content=<TideLaunch game={g} zone={this.state.zone} t={t} act={this.act}
            select={function(zone){this.setState({zone:zone});}.bind(this)}/>;
        return <div className="x-workshop sea-desk">
            <div className="x-subhead">
                <button onClick={g.callWindow.bind(null,null)}><XIcon name="back" size={15}/>返回</button>
                <strong>浮灯群岛</strong>
                <div className="sea-tabs">{['sea','yard','book'].map(function(id,i){
                    return <button key={id} disabled={id==='sea'&&!boat} aria-pressed={id===mode}
                        onClick={this.tab.bind(null,id)}>{[a?'领航':'选航','船坞','航海志'][i]}</button>;
                }.bind(this))}</div>
            </div>
            <div className="x-work-body" key={mode+(a?'active':report?'report':'dock')}>
                {mode==='sea'&&t.stores[here]?<TideDepot game={g} t={t} act={this.act}/>:null}
                {content}
            </div>
        </div>;
    }
});
*/});
