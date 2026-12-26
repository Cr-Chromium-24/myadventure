var snowUI = Text(function(){/*
var XS=ExpSnow;
function SnowBeat(p){
    var beat=XS.phase(p.id,p.step);
    return <div className="snow-beat">
        <strong>{'第 '+(p.step+1)+' 回合 · '+beat.name}</strong>
        <span>用<b>{beat.style}</b>增伤 50%，反击伤害减半</span>
        <small>下一回合 · {beat.next}</small>
    </div>;
}
function SnowBanner(p){
    return <div className="snow-banner">
        <small><XIcon name="train" size={16}/> 雪线末班车　·　车票 {XS.tickets(p.s).length}/3</small>
        <h4>{p.title}</h4>
    </div>;
}
function SnowTickets(p){
    return <div className="snow-tickets">{XS.branches.map(function(id){
        var node=XS.stations[id],ok=XS.done(p.s,node.flag);
        return <div key={id} className={ok?'punched':''}>
            <b>{ok?'0'+node.ticket:'··'}</b>
            <span>{XW.siteName(id)}<small>{ok?node.tone:'待剪票'}</small></span>
        </div>;
    })}</div>;
}
function snowNext(s){
    if(!XS.done(s,'snowStart'))return '携带 2 节电池、4 根铜线，到折返站修复售票机。建议带上斧头、铁镐和铲子。';
    if(!XS.done(s,'snowChord'))return '任意顺序击败三站守卫，车票自动记入手记。途中可在附近建基地补给。';
    if(!XS.done(s,'snowBell'))return '去沉钟渡，按三张车票上的线索敲响引航钟。';
    if(!XS.done(s,'snowCross'))return '沉钟渡传来鲸声。击败渡河巨鲸，寻找第三十七位乘客。';
    if(!XS.done(s,'snowStop'))return '带上剪票钳，去零号站台挑战无名列车长。';
    if(!XS.ending(s))return '回到零号站台，决定煤球的去向。';
    if(!XS.done(s,'snowNight'))return '零号站台开放暴雪夜班。挑战极夜追猎者，取得极光棱晶。';
    return '暴雪夜班已完成。制造台可打造巡夜灯，各站守卫仍可反复挑战。';
}
function SnowJournal(p){
    var g=p.game,s=g.state,finale=XS.endings[XS.ending(s)];
    return <div className="snow-log">
        <SnowBanner s={s} title={finale?finale.title:'第三十七位乘客'}/>
        <p className="snow-guide">{snowNext(s)}</p>
        {!XS.done(s,'snowStart')?<p>三十七人上车，三十六人下车。西北雪线有一班车，每晚都要回来找人。沿线可以安全采集，狩猎约相当于地牢 96～138 层，守卫约 125～160 层。</p>:null}
        {finale?<div className="x-ending"><p>{finale.story}</p><strong>{finale.perk}</strong></div>:null}
        <SnowTickets s={s}/>
        {!g.canSave()?<small>回到基地或地图后，可定位各站。</small>:null}
        {Object.keys(XS.stations).map(function(id){
            var node=XS.stations[id],done=XS.done(s,node.flag),place=PLACE_DATA[id];
            if(!XW.known(s,id))return null;
            var pos=XA.sites[id],foe=MST_DATA[node.boss],lock=XW.lockReason(s,id);
            return <div key={id} className={'x-entry'+(done?' complete':'')}>
                <button disabled={!g.canSave()} onClick={xAim.bind(null,g,pos)}>定位</button>
                <strong><XIcon name={done?'check':'pin'} size={16}/>{place.name} {xCoord(pos)} · {node.title}</strong>
                {lock?<p className="warn">{lock}</p>:foe?<p>{foe.name} · 约地牢 {foe.floor} 层　{done?'已击败':'尚未击败'}</p>:
                    done?null:<div><small>背包内</small><XCost need={XS.need} s={s} game={g} bagOnly={true}/></div>}
                {s.placeSaveData[id].visited?<p>{node.story}</p>:null}
                {done?<p>{node.after}</p>:null}
                {done?<small className="good">{id==='platformZero'&&finale?'制造台解锁夜车怀表。':node.unlock}</small>:null}
            </div>;
        })}
    </div>;
}
var SnowSite=React.createClass({
    getInitialState:function(){return {notes:[],miss:false,choice:''};},
    repair:function(){
        var g=this.props.game;
        g.useTime(function(){
            if(XS.repair(g.state)){
                g.AudioEngine.playEffect('bell');
                g.refreshWorld();
            }
        },1);
    },
    ring:function(id){
        var g=this.props.game,notes=this.state.notes.concat(id);
        g.AudioEngine.playEffect('bell');
        if(notes.length<3)return this.setState({notes:notes,miss:false});
        var correct=XS.ring(g.state,notes);
        this.setState({miss:!correct,notes:[]});
        if(correct)g.refreshWorld();
    },
    fight:function(boss){
        var g=this.props.game,id=this.props.id;
        if(!XS.available(g.state,id,boss))return;
        g.useTime(function(){
            g.callWindow(<BattleComponent mst={boss} onVictory={function(){XS.win(g.state,id,boss);}}/>);
        },0.5);
    },
    finish:function(){
        var g=this.props.game;
        if(XS.finish(g.state,this.state.choice)){
            g.AudioEngine.playEffect('bell');
            g.refreshWorld();
        }
    },
    render:function(){
        var g=this.props.game,s=g.state,id=this.props.id,node=XS.stations[id],done=XS.done(s,node.flag);
        var end=XS.ending(s),finale=XS.endings[end],choice=this.state.choice;
        var tied=id==='bellFerry'&&!XS.done(s,'snowBell'),last=id==='platformZero';
        var ambush=MST_DATA[Object.keys(PLACE_DATA[id].mst)[0]];
        var notes=this.state.notes;
        function duel(boss,cleared){
            var enemy=MST_DATA[boss],beat=XS.phase(boss,0),night=boss==='polarHunt';
            var reward=Object.keys(enemy.reward).filter(function(k){return k!=='gold';}).map(function(k){
                return ITEM_DATA[k].name+' ×'+enemy.reward[k];
            }).join('、');
            return <div className="snow-duel">
                <div><strong>{night?'暴雪夜班':'守卫'} · {enemy.name}</strong> <span className="snow-floor">约地牢 {enemy.floor} 层</span>
                    <p>生命 {enemy.maxHp} · 护甲使伤害降至 1/{enemy.hpMul} · 基础攻击 {enemy.damage}</p>
                    <small>首回合弱点为{beat.style}，可随时跑路。必掉{reward}。</small>
                </div>
                <button className="x-danger" onClick={this.fight.bind(null,boss)}>{(cleared?'再战':'挑战')+enemy.name}</button>
            </div>;
        }
        return <div className="snow-site">
            <SnowBanner s={s} title={last&&end?finale.title:node.title}/>
            <p>{last&&end?finale.story:done?node.after:node.story}</p>
            {done?<p className="good">{last&&end?finale.perk:node.unlock}</p>:null}
            {id==='switchyard'&&!done?<div className="snow-repair">
                <XCost need={XS.need} s={s} game={g}/>
                <button className="x-primary" disabled={!Object.keys(XS.need).every(function(k){return XW.stock(s)[k]>=XS.need[k];})}
                    onClick={this.repair}>修复售票机 · 1 小时</button>
            </div>:null}
            {id==='switchyard'&&done||node.ticket||tied?<SnowTickets s={s}/>:null}
            {done&&!last?<p className="snow-guide">{snowNext(s)}</p>:null}
            {tied?<div className="snow-chime">
                {XS.branches.map(function(k){
                    return <button key={k} disabled={notes.indexOf(k)>=0} onClick={this.ring.bind(null,k)}>{XS.stations[k].tone}</button>;
                }.bind(this))}
                <span>{notes.map(function(k){return XS.stations[k].tone;}).join(' → ')||'等待敲铃'}</span>
                <button disabled={!notes.length} onClick={function(){this.setState({notes:[]});}.bind(this)}>重来</button>
                {this.state.miss?<span className="warn">冰面没有回应。先敲 01 号票上的铃。</span>:null}
            </div>:null}
            {id==='bellFerry'&&!tied&&!done?<p className="good">冰层开裂，鲸背露出水面。现在可以挑战渡河巨鲸。</p>:null}
            {last&&done&&!end?<div className="snow-choice">
                {Object.keys(XS.endings).map(function(k){
                    return <button key={k} aria-pressed={choice===k} onClick={function(){this.setState({choice:k});}.bind(this)}>
                        <b>{XS.endings[k].title}</b><span>{XS.endings[k].perk}</span>
                    </button>;
                }.bind(this))}
                <div><small>两条路线均开启暴雪夜班，确认后永久生效。</small>
                    <button className="x-primary" disabled={!choice} onClick={this.finish}>确认结局</button></div>
            </div>:null}
            {last&&end?<div>
                <p>{XS.done(s,'snowNight')?'暴雪停了。爪印里盛满微光，制造台已解锁巡夜灯。':'暴雪夜班 · 列车驶远了，雪原上还有一道并行的影子。它走过的地方，铁轨寸寸消失。'}</p>
                {duel.call(this,'polarHunt',XS.done(s,'snowNight'))}
            </div>:null}
            {node.boss&&!tied?duel.call(this,node.boss,done):null}
            <small>采集安全　·　狩猎「{ambush.name}」约地牢 {ambush.floor} 层　·　{node.boss?'约战与':''}狩猎耗时半小时</small>
        </div>;
    }
});
*/});
