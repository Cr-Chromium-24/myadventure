var gateUI=Text(function(){/*
var XQ=ExpGate, XD=ExpGateDuel;
function gateNum(n){
    if(n>=1000000000000)return xNumber(n/1000000000000)+'万亿';
    if(n>=100000000)return xNumber(n/100000000)+'亿';
    if(n>=10000)return xNumber(n/10000)+'万';
    return String(Math.round(n));
}
function gateLaws(k){
    return XD.info(k).law.split(' ').map(function(l){return XD.laws[l];}).join('　');
}
function GateSeals(p){
    var sequence=XD.orders[p.enemy],index=p.v?p.v.signed:0,all=index===sequence.length;
    return <div className="gate-seals">
        <small>{all?'已签收':'依次签收'} {index}/{sequence.length}</small>
        {sequence.split('').map(function(k,i){
            var m=XD.seals[k];
            return <span key={i} className={i<index?'signed':i===index?'due':''}>{(i<index?'✓ ':'')+m[0]+'·'+XD.actions[m[1]]}</span>;
        })}
        {!all?<small>对准敌招出招，允许间隔。未签完时敌方保留 1 点生命。</small>:null}
    </div>;
}
function GateBanner(p){
    var s=p.s;
    return <div className="gate-banner">
        <small>万 址 之 门　 /　{p.label||'终局远征'}</small>
        <h4>{p.title}</h4>
        <span>三标 {XQ.marks(s)}/3　逆址 {XQ.shadows(s)}/14　死信 {XQ.depth(s)}/9</span>
    </div>;
}
function GateRules(p){
    return <details className="gate-rules">
        <summary>门战指南 · 能量、偏移与装备</summary>
        <p>每次出击消耗 1 小时。选择背包里的武器，再选动作。牵引充 2 能，折返耗 1 能抵挡反击，贯穿耗 3 能造成 2.25 倍伤害。留意接下来三招，敌人半血时换招。每次行动都消耗武器耐久和相应弹药、体力或精神。</p>
        <p>限时内击倒敌人，偏移不可达到 100，最后一击也算。没挡下断锚或没打断封缄，反击会额外扣除生命上限的 22% 或 15%。迷失或力竭会被救回本站，消耗不返还。可随时撤离。稳相针每战可用一次，降低 24 偏移并充 3 能。</p>
        <p>每枚三标增伤 25%，每个不同的逆址首胜增伤 4%。敌方分层护甲限制单次基础伤害，动作倍率在限制之后计算。射程改为稳定增减伤。回响与门战中，冻结、恐惧、格挡折算为减伤，诅咒按最多 1 万生命计算，死灵法杖最多计入 1000 具尸体，吸取每项每击最多回复上限的 2%。</p>
        <p>建议带上遗忘之靴、轮回增伤装备和高阶武器。伤害不足时先挑战地牢回响，取得独立增伤。原有食物、药剂仍可使用。</p>
    </details>;
}
function GateBook(p){
    var g=p.game,s=g.state,ready=XQ.done(s,'gateReady'),start=XQ.done(s,'snowNight');
    var supplies=XQ.supplies(s);
    function entry(id){
        var place=PLACE_DATA[id],node=XQ.sites[id],ok=XQ.clear(s,id),reason=XW.lockReason(s,id);
        var task=XQ.tasks[id],visited=s.placeSaveData[id].visited,guard=XQ.done(s,id+'Guard'),shadow=XQ.done(s,id+'Shadow');
        var pos=XA.sites[id],k=XQ.won(id);
        return <div className={'x-entry gate-entry'+(ok?' complete':'')} key={id}>
            <button disabled={!!reason||!g.canSave()} onClick={xAim.bind(null,g,pos)}>定位</button>
            <strong><XIcon name={ok?'check':reason?'lock':'pin'} size={15}/>{place.name} {XW.known(s,id)?xCoord(pos):''} · {node.title}</strong>
            {reason?<p>{reason}</p>:<p>{guard?'✓ ':'○ '}{MST_DATA[id+'Guard'].name}　{ok?'✓ ':'○ '}{MST_DATA[k].name}　{shadow?'✓ ':'○ '}逆址 · {MST_DATA[id+'Shadow'].name}</p>}
            {task&&!XQ.done(s,task.flag)?<div><small>{task.label} · {task.hours} 小时　{XQ.barrier(s,id)}</small>
                <XCost s={s} need={task.need} bagOnly={true}/></div>:null}
            {XQ.unlocks[k]?<small className={ok?'good':''}>攻克后可造 · {XQ.unlocks[k]}</small>:null}
            {visited?<details><summary>沿途信件</summary><p>{node.story}</p>{ok?<p>{node.after}</p>:null}
                {task&&XQ.done(s,task.flag)?<p>{task.story}</p>:null}</details>:null}
        </div>;
    }
    return <div className="gate-log">
        <GateBanner s={s} title={ready?'寄往明天':start?'一封退信':'收件人不详'}/>
        <p className="gate-guide">{XQ.goal(s)}</p>
        {start?<div className="gate-nav">{XQ.targets(s).map(function(id){
            var pos=XA.sites[id];
            return <button key={id} disabled={!g.canSave()||!!XW.lockReason(s,id)} onClick={xAim.bind(null,g,pos)}>
                <XIcon name="pin" size={15}/>{PLACE_DATA[id].name+' '+xCoord(pos)}</button>;
        })}{!g.canSave()?<small>回到基地或地图后可定位。</small>:null}</div>:null}
        <EchoGuide game={g}/>
        {XQ.clear(s,'gatePost')&&!ready?<details className="gate-rules">
            <summary>剩余工程总用料 · 门箔还需制作 {supplies.batches} 批</summary>
            <p>含三条邮路压印和门环工程，完工后自动扣除。不计装备、稳相针。数字为随身数量 / 所需数量。</p>
            <XCost s={s} need={supplies.need} bagOnly={true}/>
            {supplies.batches?<div><b>若自行制作缺少的门箔，合计备齐以下原料</b>
                <XCost s={s} need={supplies.raw} bagOnly={true}/></div>:null}
            <p>在「物资」搜索万址之门，可查全部新物品与配方。机器人可从探访过的地点采集界墨、时尘和锚岩。</p>
        </details>:null}
        <GateRules/>
        {!start?<div className="x-entry">
            <button disabled={!g.canSave()} onClick={xAim.bind(null,g,XA.sites[XQ.done(s,'snowCross')?'platformZero':'switchyard'])}>定位雪线</button>
            <strong>雪线末班车 · 暴雪夜班之后</strong><p>新敌人的最低等效生命为 3.6 亿，基础攻击 124 万。准备好高轮回装备，先在手记的「雪线末班车」里追踪前置任务。</p>
        </div>:null}
        {start?entry('gatePost'):null}
        {XQ.clear(s,'gatePost')?<div>
            <div className="gate-marks">{XQ.routes.map(function(r,i){
                return <b key={r.stamp} className={XQ.done(s,r.stamp)?'lit':''}>{XQ.done(s,r.stamp)?'◆':'◇'} {r.label}<small>{XQ.unlocks[r.stamp]}</small></b>;
            })}</div>
            <p>地标解锁近战武器，时标解锁火器，名标解锁法杖。在制造台打造武器和门箔，在炼金台调配稳相针。各站可以复战，施工只用随身材料。</p>
            {XQ.routes.map(function(r){return <div key={r.stamp}><h4>{r.label}线 · {r.clue}</h4>{r.path.map(entry)}</div>;})}
        </div>:null}
        {XQ.done(s,'gateJoined')?<div><h4>终程 · 返航索</h4>{XQ.tail.map(entry)}</div>:null}
        {ready?<div><h4>万址之门 · 九封死信</h4><p>本地门环已通电。目的地尚未接入，无法跨维度通行。第 3 封和第 9 封分别解锁无重力行靴、第十封信。</p>
            {XQ.letters.map(function(k,i){return XQ.done(s,k)?<div className="x-entry complete" key={k}>
                <strong>第 {i+1} 封 · {MST_DATA[k].name}</strong><p>{XQ.stories[i]}</p></div>:null;})}
        </div>:null}
    </div>;
}
var GateTask=React.createClass({
    getInitialState:function(){return {dials:[0,0,0]};},
    install:function(){
        var g=this.props.game,t=this.props.task,dials=this.state.dials;
        if(!XQ.install(g.state,t.id,dials))return;
        g.useTime(function(){g.AudioEngine.playEffect('bell');g.refreshWorld();},t.hours);
    },
    render:function(){
        var g=this.props.game,s=g.state,t=this.props.task,dials=this.state.dials;
        var why=XQ.barrier(s,t.id),ok=XQ.done(s,t.flag);
        if(ok)return <div className="gate-guide"><b>✓ {t.label}</b>　{t.story}
            {XQ.unlocks[t.flag]?<p>制造台解锁 · {XQ.unlocks[t.flag]}</p>:null}</div>;
        return <div className="gate-task"><b>{t.label} · {t.hours} 小时</b>
            <XCost need={t.need} s={s} game={g} bagOnly={true}/>
            {why?<span className="warn">{why}</span>:<div>
                {t.dials?<div className="gate-dials">
                    <p>校准三环 · 点一环，它和右侧一环各进一格。4 后回到 0，最右会带动最左。</p>
                    {t.dials.map(function(target,i){
                        return <button key={i} className={dials[i]===target?'correct':''} onClick={function(){this.setState({dials:XQ.turn(dials,i)});}.bind(this)}>
                            {['地','时','名'][i]}环　{dials[i]} → {target}</button>;
                    }.bind(this))}
                    <button onClick={function(){this.setState(this.getInitialState());}.bind(this)}>归零</button>
                </div>:null}
                <button className="x-primary" disabled={!XQ.stocked(s,t)||!XQ.aligned(t,dials)} onClick={this.install}>{t.label}</button>
                {!XQ.stocked(s,t)?<small> 请备齐随身材料</small>:null}
            </div>}
        </div>;
    }
});
function echoNotes(s){
    var n=XD.level(s),res=XD.resonance(s,XD.echoes[0]);
    return '共鸣 '+n+'/6　邮路伤害 ×'+res.damage+'　反击减免 '+Number(((1-res.defense)*100).toFixed(1))+'%';
}
function echoSummary(s){
    var defs=['gatePostGuard','gateForgeGuard','gateMirrorGuard','gateLetter1'];
    return defs.map(function(k,i){return ['回响、总局和三线','船坞与索桥','反面海与门前','九封死信'][i]+' ×'+xNumber(XD.resonance(s,XQ.foes[k]).damage);}).join('　');
}
function EchoGuide(p){
    var g=p.game,s=g.state,here=s.currentScene,level=XD.level(s);
    var site=XW.known(s,'gatePost')&&!XW.lockReason(s,'gatePost')?'gatePost':'dunguen';
    return <div className="gate-guide">
        <b>地牢回响 · {echoNotes(s)}</b>
        <p>在地牢入口或退信总局进行六场练习。独立增伤作用于招式和分层护甲之前，转生永久保留。地牢和雪线的普通战斗不受影响。</p>
        <small>{echoSummary(s)}</small>
        {level<6?<p>{XD.echoLock(s,XD.nextEcho(s))||'下一段 · '+MST_DATA[XD.nextEcho(s).key].name}　{level<4?'第四段首胜可炼魂晶石。':'已解锁魂晶石炼金。'}</p>:null}
        {!XD.echoSite(here)&&g.canSave()&&XW.known(s,site)?<button onClick={xAim.bind(null,g,XA.sites[site])}>定位{PLACE_DATA[site].name}</button>:null}
    </div>;
}
function startGateFight(g,k){
    if(!XD.available(g.state,k))return;
    g.useTime(function(){
        if(XD.available(g.state,k))g.callWindow(<BattleComponent mst={k} raid={g} mstState={XD.info(k).flag?{echo:true}:null}/>);
    },1);
}
var DungeonEcho=React.createClass({
    getInitialState:function(){return {index:XD.nextEcho(this.props.game.state).index};},
    render:function(){
        var g=this.props.game,s=g.state,level=XD.level(s),e=XD.echoes[this.state.index],m=MST_DATA[e.key];
        var locked=XD.echoLock(s,e),won=XQ.done(s,e.flag),ready=!XD.echoLock(s,XD.echoes[0]);
        return <details className="echo-panel" open={ready&&level<6}>
            <summary>地牢回响　{echoNotes(s)}</summary>
            <div className="echo-body">
                <p>回响、退信总局和三条邮路的伤害倍率逐阶提升至 {XD.multipliers.slice(1).join(' / ')} 倍。每阶减少 {XD.reduction*100}% 普通反击伤害。每战 1 小时，复战可再拿魂晶石。</p>
                <div className="echo-track">
                    {XD.echoes.map(function(node,i){
                        var ok=XQ.done(s,node.flag);
                        return <button key={node.flag} aria-pressed={e===node} className={ok?'lit':''}
                            onClick={function(){this.setState({index:i});}.bind(this)}>
                            <b>{(ok?'✓ ':'')+'第 '+(i+1)+' 段'}</b><small>{MST_DATA[node.key].name}</small>
                        </button>;
                    }.bind(this))}
                </div>
                <div className="echo-foe">
                    <div><strong>{m.name}</strong>　{won?'复战':'首胜'} · 魂晶石 ×{XD.echoReward(s,e)}
                        <p>{e.tip}</p></div>
                    {locked?<b className="warn">{locked}</b>:
                        <button className="x-primary" onClick={startGateFight.bind(null,g,e.key)}>{(won?'再战':'挑战')+m.name+'回响'}</button>}
                </div>
                <small>{level>=4?'魂晶石炼金已解锁，可交给制作机器人。':'第四段首胜解锁魂晶石炼金。'} 背包有 {s.boxSaveData.bag.things.reiPart||0} 颗。</small>
                <details className="gate-rules"><summary>练习保护与共鸣倍率</summary>
                    <p>仅限回响练习。武器有伤害时，基础伤害至少为敌人生命上限的 4%，普通反击至多为自己生命上限的 5%，再计算招式。空手不享受伤害保底。半血换招，偏移达到 100 则失败。</p>
                    <p>六段依次开放，地牢最深记录达到 121、131、141、151 层可逐段解锁，最后三段都在 151 层。完成暴雪夜班可免除层数要求。进度两地共享。</p>
                    <p>{echoSummary(s)}。增伤与技能、装备、印记相乘。护甲仍限制单次基础伤害，错招额外扣血不受共鸣减免。</p>
                </details>
            </div>
        </details>;
    }
});
var GateSite=React.createClass({
    getInitialState:function(){return {enemy:'',letter:''};},
    sheet:function(k){
        var g=this.props.game,s=g.state,m=MST_DATA[k],f=XQ.foes[k],lock=XQ.lock(s,k);
        return <div className="gate-sheet">
            <div><strong>{m.name}</strong>　<span>{XD.limit(s,f)} 回合 · 半血变招</span>
                <p>等效生命 {gateNum(m.maxHp*m.hpMul)}　基础攻击 {gateNum(m.damage)}　射程 {m.range}</p>
                {XD.level(s)?<small>共鸣增伤 ×{xNumber(XD.resonance(s,f).damage)}　</small>:null}
                {f.law?<p className="gate-red">{gateLaws(k)}</p>:null}
                {XD.orders[k]?<GateSeals enemy={k}/>:null}
                <small>必得 {Object.keys(m.reward).map(function(i){return ITEM_DATA[i].name+' ×'+m.reward[i];}).join('、')}</small>
            </div>
            {lock?<small>{lock}</small>:<button className="gate-challenge" onClick={startGateFight.bind(null,g,k)}>{(XQ.done(s,k)?'再战':'挑战')+m.name}</button>}
        </div>;
    },
    render:function(){
        var g=this.props.game,s=g.state,id=this.props.id,node=XQ.sites[id],t=XQ.tasks[id],k=XQ.won(id);
        var ok=XQ.clear(s,id),ready=XQ.done(s,'gateReady'),keys=XQ.keys(id).slice(0,3),flag=XQ.done(s,id+'Guard');
        var selected=this.state.enemy||(!flag?keys[0]:!ok?keys[1]:keys[2]);
        var letter=this.state.letter||XQ.letters[Math.min(8,XQ.depth(s))];
        return <div className="gate-site">
            <GateBanner s={s} label={PLACE_DATA[id].name} title={node.title}/>
            <p>{ok?node.after:node.story}</p>
            {id==='gatePost'?<DungeonEcho game={g}/>:null}
            {XQ.unlocks[k]&&ok?<p className="good">已解锁 · {XQ.unlocks[k]}</p>:null}
            <div className="gate-tabs">{keys.map(function(key,i){
                return <button key={key} aria-pressed={selected===key} onClick={function(){this.setState({enemy:key});}.bind(this)}>
                    {XQ.done(s,key)?'✓ ':''}{['守路者','首领','逆址'][i]}</button>;
            }.bind(this))}<small>每战 1 小时</small></div>
            {this.sheet(selected)}
            {t&&(id!=='gatePost'||ok)?<GateTask game={g} task={t}/>:null}
            {id==='gateArch'&&ready?<div className="gate-letters">
                <b>死信箱　</b><select aria-label="选择死信" value={letter} onChange={function(e){this.setState({letter:e.target.value});}.bind(this)}>
                    {XQ.letters.map(function(key,i){return <option key={key} value={key}>{(XQ.done(s,key)?'✓ ':'')+'第 '+(i+1)+' 封 · '+MST_DATA[key].name}</option>;})}
                </select>
                {this.sheet(letter)}
                {XQ.done(s,letter)?<p>{XQ.stories[XQ.letters.indexOf(letter)]}</p>:null}
            </div>:null}
            <GateRules/>
            <p className="gate-guide">{XQ.goal(s)}</p>
        </div>;
    }
});
function gateWeapons(s){
    var bag=s.boxSaveData.bag.things;
    return Object.keys(bag).filter(function(k){return ITEM_DATA[k].type==='weapon'&&bag[k]>0;}).concat('noWeapon');
}
function gateWeapon(s,id){
    var list=gateWeapons(s);
    if(list.indexOf(id)>=0)return id;
    return s.defaultWeapon.filter(function(k){return k!=='noWeapon'&&list.indexOf(k)>=0;})[0]||list[0];
}
function gateReport(g,k){
    var s=g.state,m=MST_DATA[k],f=XD.info(k),i=XQ.letters.indexOf(k),first=!XQ.done(s,f.flag||k);
    var reward=f.flag?XD.winEcho(s,k):XQ.win(s,k)?clone(m.reward):null;
    if(!reward)return;
    var rec={};
    if(s.skill.blood)rec.hp=g.getMaxState('hp')*SKILL_DATA.blood.buff;
    if(s.skill.absorb)rec.san=g.getMaxState('san')*SKILL_DATA.absorb.buff;
    g.playerStateChange(rec);
    g.callWindow(<div className="gate-log">
        <GateBanner s={s} title={m.name} label={f.flag?'地牢回响':first?'首次击败':'战斗胜利'}/>
        {f.flag?<p className="gate-guide">{first?'首胜 · ':''}{echoNotes(s)}{first&&f.index===3?'　炼金台解锁魂晶石。':''}</p>:null}
        {i>=0?<p>{XQ.stories[i]}</p>:null}
        {first&&XQ.unlocks[k]?<p className="good">新配方 · {XQ.unlocks[k]}</p>:null}
        {first&&k===f.id+'Shadow'?<p className="good">收下逆址印记。门战基础伤害永久增加 4%。</p>:null}
        <RegisterComponent itemList={reward}/>
    </div>);
}
var GateDuel=React.createClass({
    getInitialState:function(){
        var s=this.props.game.state;
        return {v:XD.start(s,this.props.foe),weapon:gateWeapon(s),note:''};
    },
    prep:function(){
        var g=this.props.game,s=g.state,b=this.props.battle,v=this.state.v,bag=s.boxSaveData.bag.things;
        var w=gateWeapon(s,this.state.weapon),item=ITEM_DATA[w],req=b.getRequire(w),f=XD.info(v.key);
        var control=(item.frozen||0)+(item.fear||0)+(item.block||0);
        Object.keys(s.currentEquip).forEach(function(slot){
            var equip=ITEM_DATA[s.currentEquip[slot]];
            if(equip)control+=equip.frozenArm||0;
        });
        var stats=XD.profile(s,f,b.getPlayerDamage(w),b.getMstDamage(MST_DATA[f.key].damage),b.getChance(w),control,w);
        var short=!g.checkHaveResourceAll(req)||(req.hp||0)>=s.playerState.hp.amount||(item.bullet&&!bag[item.bullet]);
        return {w:w,item:item,req:req,stats:stats,short:!!short};
    },
    inject:function(){
        var g=this.props.game,next=XD.inject(g.state,this.state.v);
        if(!next)return;
        g.useItem({gateCell:1});
        this.setState({v:next,note:'稳相针生效。偏移降低 24，能量补充 3 格。'});
    },
    leave:function(){this.props.game.callWindow(null);},
    act:function(a){
        var g=this.props.game,s=g.state,v=this.state.v,p=this.prep();
        if(g.busy||p.short||!XD.available(s,v.key))return;
        var next=XD.step(s,v,a,p.stats);
        if(!next)return;
        g.playerStateUse(p.req);
        g.durableChange(o(p.w,1));
        if(p.item.bullet)g.useItem(o(p.item.bullet,1));
        var effects={};
        [p.w].concat(Object.keys(s.currentEquip).map(function(slot){return s.currentEquip[slot];})).forEach(function(id){
            var buff=(ITEM_DATA[id]||{}).dmgTo;
            if(!buff)return;
            effects[buff.target]=Math.min((effects[buff.target]||0)+buff.buff*next.dealt,g.getMaxState(buff.target)*0.02);
        });
        if(p.w==='fireStaff')effects.temp=Math.min(10,50-s.playerState.temp.amount);
        g.playerStateChange(effects);
        var hp=s.playerState.hp.amount;
        if(next.taken>=hp)next.end='力竭';
        if(next.taken)g.playerStateChange({hp:-Math.min(Math.max(0,hp-1),next.taken)});
        if(next.end==='胜利'){gateReport(g,v.key);return;}
        g.mstStateChange({hp:-next.dealt});
        var note=XD.actions[a]+'造成 '+gateNum(next.dealt)+' 伤害，受击 '+gateNum(next.taken)+'。'+(next.signed>v.signed?'签收成功。':'')+(next.change?'敌人半血，招式已切换。':'');
        this.setState({v:next,note:note});
    },
    render:function(){
        var g=this.props.game,s=g.state,v=this.state.v,m=MST_DATA[v.key],f=XD.info(v.key),bag=s.boxSaveData.bag.things;
        if(!s.mstState.maxHp)return <div>架设返航索…</div>;
        if(v.end)return <div className="gate-log">
            <GateBanner s={s} label={m.name} title={v.end}/>
            <p>第 {v.turn} 回合，敌方剩余 {Math.ceil(v.hp/m.maxHp*100)}% 生命。{this.state.note}</p>
            <p>{v.end==='力竭'?'返航索保住了你的性命。先疗伤，再提升防御或换上遗忘之靴。':v.end==='偏移失控'?'注意断锚和封缄，提前蓄力，必要时使用稳相针。':'试着在空门回合使用贯穿，或提高轮回增伤、战斗专家和武器技能。'}</p>
            {!f.flag&&XD.level(s)<6?<p className="gate-guide">去地牢入口或退信总局挑战地牢回响。下一段首胜能提升门战伤害、减少反击。</p>:null}
            <button className="x-primary" onClick={this.leave}>撤回本站</button>
        </div>;
        var p=this.prep(),move=XD.moves[XD.upcoming(v,0)],hp=s.playerState.hp.amount;
        var req=Object.keys(p.req).map(function(k){return STATE_DATA[k].name+' '+p.req[k];});
        if(p.item.bullet)req.push(ITEM_DATA[p.item.bullet].name+' '+(bag[p.item.bullet]||0)+' 发');
        var width=(100*v.hp/m.maxHp)+'%';
        return <div className="gate-duel">
            <div className="gate-enemy"><div><small>{v.phase?'第二阶段':'第一阶段'}　/　第 {v.turn+1} 回合，共 {XD.limit(s,f)} 回合</small>
                <h4>{f.flag?'回响 · ':''}{m.name}<span className="gate-life">{gateNum(v.hp)} / {gateNum(m.maxHp)}　共鸣 ×{xNumber(XD.resonance(s,f).damage)}</span></h4></div>
                <button onClick={this.leave}>撤退</button>
                <i><em style={{width:width}}></em></i>
            </div>
            <div className="gate-pulse"><b>生命 {gateNum(hp)}</b><b>能量 {v.power}/6</b>
                <b className={v.drift>=65?'gate-red':''}>偏移 {v.drift}/100</b>
                <span>上招 · {XD.actions[v.last]||'无'}</span></div>
            <div className="gate-intent"><div>
                {[0,1,2,3].map(function(i){
                    var move=XD.moves[XD.upcoming(v,i)];
                    return <span title={move[1]} key={i}>{i?' → ':'本回合　'}<b>{move[0]}</b></span>;
                })}</div>
                <p>{move[1]}</p>
                {f.law?<small className="gate-red">{gateLaws(v.key)}</small>:null}
                {XD.orders[v.key]?<GateSeals enemy={v.key} v={v}/>:null}
            </div>
            <div className="gate-tool">
                <select aria-label="门战武器" value={p.w} onChange={function(e){this.setState({weapon:e.target.value});}.bind(this)}>
                    {gateWeapons(s).map(function(id){return <option key={id} value={id}>{ITEM_DATA[id].name}</option>;})}
                </select>
                <span>{req.join(' · ')}{p.short?'　补给不足':''}</span>
                <button disabled={!XD.inject(s,v)} onClick={this.inject} title="降低 24 偏移，增加 3 能，不占回合">{v.used?'已用稳相针':'稳相针 ×'+(bag.gateCell||0)}</button>
            </div>
            <div className="gate-acts">
                {Object.keys(XD.actions).map(function(a){
                    var n=XD.step(s,v,a,p.stats),price=XD.price(s,v,a),loss=n&&n.taken>=hp-(p.req.hp||0);
                    return <button key={a} className={'gate-'+a} disabled={p.short||!n} onClick={this.act.bind(null,a)}
                        aria-label={XD.actions[a]}>
                        <strong>{XD.actions[a]} <small>{price<0?'+':''}{-price} 能</small></strong>
                        {n?<div>
                            <b>伤害 {gateNum(n.dealt)}</b>
                            <span className={loss?'gate-red':''}>受击 {gateNum(n.taken)}</span>
                            <span className={n.drift>v.drift+10?'gate-red':''}>偏移 → {n.drift}　能量 → {n.power}</span>
                            {n.end||loss?<em className={n.end==='胜利'?'good':'gate-red'}>{loss?'可能力竭':n.end}</em>:n.signed>v.signed?<em className="good">✓ 可签收</em>:null}
                        </div>:<span>能量不足</span>}
                    </button>;
                }.bind(this))}
            </div>
            <div className="gate-foot">{this.state.note||'预览已计入护甲和动作倍率。偏移达到 100 则挑战失败。'}</div>
            {p.stats.raw<m.maxHp/XD.limit(s,f)*0.55?<small className="gate-red">{!f.flag&&XD.level(s)<6?'伤害不足。建议先去地牢入口或退信总局提升回响共鸣。':'当前伤害不足，建议更换武器或提升轮回、战斗技能。'}</small>:null}
            <GateRules/>
        </div>;
    }
});
*/});
