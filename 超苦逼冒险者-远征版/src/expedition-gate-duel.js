// 门战只使用确定性规则。按钮预览和实战共用同一套回合结算。
(function (root) {
    'use strict';
    const Q = ExpGate;
    // 地牢回响复用原敌人和武器。一次性进度走事件表，不需要在旧存档中重建地牢。
    const echoes = [
        ['degeneratePaladin',121,1,'pphph','phphv','遇到断锚就折返，平时用牵引攒能。'],
        ['chimera',131,2,'ppshp','psphp','封缄前留好 3 能，用贯穿打断。'],
        ['chaos',141,3,'pdshp','hdpsv','汲电时用牵引，一次能充 3 格。'],
        ['ethereal',151,4,'pehps','depsh','看到复写，换一种动作。首胜解锁魂晶石炼金。'],
        ['guard',151,5,'hpdsv','shpepv','空门时敌人不反击，贯穿还能降低偏移。'],
        ['stardustFish',151,8,'dhpsve','pshdpev','留意回声，同一动作连用会增加偏移。']
    ].map(([key,floor,amount,opening,fury,tip],i)=>{
        const flag='dungeonEcho'+(i+1);
        EVENT_DATA[flag]={name:'地牢回响 · '+MST_DATA[key].name};
        return {key,flag,floor,amount,opening,fury,tip,rank:0,law:i===5?'echo':'',index:i};
    });
    ALCHEMY_DATA.reiPart={event:echoes[3].flag,timeNeed:3,amount:2,require:{starSand:3,bellOre:4,saltpeter:6}};
    const info = key => Q.foes[key] || echoes.find(e=>e.key===key);
    const level = s => echoes.filter(e=>Q.done(s,e.flag)).length;
    const nextEcho = s => echoes.find(e=>!Q.done(s,e.flag)) || echoes[echoes.length-1];
    const echoSite = id => id==='dunguen' || id==='gatePost';
    function echoLock(s,e) {
        if (s.dungeonSaveData.deepest<e.floor && !Q.done(s,'snowNight'))
            return '抵达地牢 '+e.floor+' 层，或完成暴雪夜班。';
        const prior=echoes[e.index-1];
        if (prior && !Q.done(s,prior.flag)) return '先击败上一段回响的'+MST_DATA[prior.key].name+'。';
        return '';
    }
    function available(s,key) {
        const f=info(key);
        if (!f) return false;
        if (!f.flag) return Q.available(s,key);
        const id=s.currentScene,p=s.world.pos;
        return echoSite(id) && ExpAtlas.siteAt(p.x,p.y)===id && !ExpWorld.lockReason(s,id) && !echoLock(s,f);
    }
    function echoReward(s,e) {
        return e.amount*(Q.done(s,e.flag)?1:2);
    }
    function winEcho(s,key) {
        const e=info(key);
        if (!e || !e.flag || !available(s,key)) return null;
        const reward={reiPart:echoReward(s,e)};
        if (!Q.done(s,e.flag)) {
            s.eventSaveData[e.flag].experienced=true;
            ExpWorld.log(s,EVENT_DATA[e.flag].name+' · 共鸣提升至 '+level(s)+' 阶');
        }
        return reward;
    }
    // 每份地牢战利品的额外魂晶期望。钥匙宝箱先算双份，再处理不足一颗的尾数。
    function crystals(floor) {
        return floor>=151?5:floor>=141?3:floor>=121?2:floor>=101?1:floor>=71?0.5:0;
    }
    function addCrystals(loot,floor,copies=1,random=Math.random) {
        const result=copies===1?loot:cloneMul(loot,copies);
        const expected=(crystals(floor)+(loot.reiPart||0)/2)*copies;
        const count=Math.floor(expected)+(expected%1!==0 && random()<0.5?1:0);
        if (count) result.reiPart=count;
        else delete result.reiPart;
        return result;
    }
    // 各阶为总倍率。只衰减超过 1 倍的部分，未参与回响的旧档不受影响。
    const multipliers = [1,1.5,2,2.5,3,3.5,4.5];
    const reduction = 0.03;
    function resonance(s,f) {
        const n=level(s);
        const scale=Q.letters.includes(f.key)?0.25:
            f.id==='gateMirror'||f.id==='gateArch'?0.5:
            f.id==='gateForge'||f.id==='gateSpine'?0.75:1;
        return {level:n,damage:1+(multipliers[n]-1)*scale,defense:1-reduction*n};
    }
    const moves = {
        p:['探路','反击较轻，适合牵引蓄能。'],
        h:['断锚','重击。用折返弹回伤害，否则偏移 +38。'],
        s:['封缄','贯穿可打断。否则只造成一成伤害，偏移 +30。'],
        d:['汲电','牵引夺回电流。否则失去 2 格能量，偏移 +15。'],
        e:['复写','与上一回合动作相同，伤害减半且偏移 +28。'],
        v:['空门','无反击。贯穿额外增伤 35%，消除 10 点偏移。']
    };
    const laws = {
        echo:'回声 · 连用相同动作额外偏移 13',
        stone:'石心 · 回合末能量耗尽时偏移 +16',
        rush:'催命 · 缩短 5 回合，半血后反击翻倍',
        toll:'漏刻 · 每逢第 3 回合，行动后流失 1 格能量',
        veil:'深幕 · 每回合偏移 +2，折返挡下断锚时消除 12 点'
    };
    const actions = {draw:'牵引',guard:'折返',burst:'贯穿'};
    // 指定回合签收一枚印，其他回合可以自由调度。两阶段共享进度。
    const seals = {
        h:['断锚','guard'],s:['封缄','burst'],d:['汲电','draw'],v:['空门','burst'],
        e:['复写','guard'],p:['探路','draw']
    };
    const orders = {
        gateAtlasShadow:'hs',gateNoonShadow:'dh',gateNameShadow:'se',
        gateForgeWon:'ehs',gateSpineWon:'sdh',gateMirrorWon:'hes',
        gateArchWon:'dhsd',gateArchShadow:'hsdeh',
        gateLetter1:'hhv',gateLetter2:'ssd',gateLetter3:'dhdv',
        gateLetter4:'ehse',gateLetter5:'vsvd',gateLetter6:'shdev',
        gateLetter7:'deshd',gateLetter8:'hvsdev',gateLetter9:'shdevsh'
    };
    const equipped = (s,k) => Object.values(s.currentEquip).includes(k);
    const has = (f,k) => f.law.split(' ').includes(k);
    const segments = f => f.flag?6+Math.floor(f.index/2):10+Math.min(16,f.rank);
    function limit(s,f) {
        return (f.flag?26:2*segments(f)+3)-(has(f,'rush')?5:0)+(equipped(s,'gateBand')?2:0);
    }
    function start(s,key) {
        return {key,turn:0,hp:MST_DATA[key].maxHp,power:equipped(s,'gateGlove')?5:3,
            drift:0,phase:0,step:0,last:'',fired:false,used:false,signed:0};
    }
    function upcoming(v,i) {
        const f = info(v.key), pattern = v.phase ? f.fury : f.opening;
        return pattern[(v.step+i)%pattern.length];
    }
    function price(s,v,a) {
        if (a==='draw') return -2;
        if (a==='guard') return 1;
        return !v.fired && equipped(s,'gateBoots') ? 2 : 3;
    }
    // 先按原游戏计算护甲、技能、轮回和精神。射程差改为稳定增减伤。
    function maxLife(s) {
        return Math.round(MAX_STATE*(1+(s.skill.physique||0)*SKILL_DATA.physique.buff));
    }
    function profile(s,f,damage,counter,range,control,weapon) {
        const bonus = 1 + Q.marks(s)*0.25 + Q.shadows(s)*0.04;
        const boost=resonance(s,f);
        const hp=MST_DATA[f.key].maxHp;
        let raw = damage * (1+range*0.22) * bonus * boost.damage;
        let incoming=counter*(1-range*0.2)*(1-Math.min(1,control)*0.25)*boost.defense;
        // 练习中的保护只作用于招式结算前。正常门战仍需实打实的武器、护甲和共鸣。
        if (f.flag) {
            if (weapon && weapon!=='noWeapon' && damage>0) raw=Math.max(raw,hp*0.04);
            incoming=Math.min(incoming,maxLife(s)*0.05);
        }
        return {raw,base:Math.min(raw,hp/segments(f)),counter:Math.ceil(incoming)};
    }
    function inject(s,v) {
        if (v.used || v.end || !s.boxSaveData.bag.things.gateCell) return null;
        return {...v,used:true,power:Math.min(6,v.power+3),drift:Math.max(0,v.drift-24)};
    }
    function step(s,v,a,stats) {
        const f = info(v.key), mst = MST_DATA[v.key], move = upcoming(v,0);
        const cost = price(s,v,a);
        if (v.end || !actions[a] || cost>v.power) return null;
        const guard = a==='guard', burst = a==='burst', repeat = a===v.last;
        let power = Math.min(6,v.power-cost);
        let shift = 3 + (f.rank>=8 ? 1 : 0) + (has(f,'veil')?2:0) - (equipped(s,'gateCoat')?1:0);
        let mult = guard ? 0.65 : burst ? 2.25 : 1;
        let counter = guard ? 0.045 : burst ? 0.65 : 1;
        if (move==='p') counter *= 0.5;
        if (move==='h') {
            if (guard) {
                mult = 1.35;
                shift -= has(f,'veil')?12:5;
                if (equipped(s,'gateChain')) power+=2;
            } else {
                counter *= 2.8;
                shift += 38;
            }
        }
        if (move==='s') {
            if (burst) {shift-=6;counter=0;}
            else {shift+=30;mult*=0.1;}
        }
        if (move==='d') {
            if (a==='draw') power++;
            else {power-=2;shift+=15;}
        }
        if (move==='e' && repeat) {mult*=0.5;shift+=28;}
        if (move==='v') {
            counter=0;
            if(burst){mult*=1.35;shift-=10;}
        }
        if (repeat && has(f,'echo')) shift+=13;
        if (v.phase && has(f,'rush')) counter*=2;
        if (has(f,'toll') && (v.turn+1)%3===0) power--;
        power = Math.min(6,Math.max(0,power));
        if (!power && has(f,'stone')) shift+=16;
        const drift = Math.max(0,v.drift+shift);
        const order = orders[v.key] || '';
        const signed = v.signed + (order[v.signed]===move && seals[move][1]===a ? 1 : 0);
        const dealt = Math.min(v.hp-(signed<order.length?1:0),Math.ceil(stats.base*mult));
        const hp = v.hp-dealt,turn = v.turn+1;
        const change = !v.phase && hp>0 && hp<=mst.maxHp/2;
        const end = drift>=100 ? '偏移失控' : !hp ? '胜利' : turn>=limit(s,f) ? '时限已过' : '';
        // 判错重击与封缄会直接扯伤返航索，遗忘之靴叠至极高轮回仍需读招。
        const wound = move==='h'&&!guard ? 22 : move==='s'&&!burst ? 15 : 0;
        const taken = Math.ceil(stats.counter*counter)+Math.ceil(maxLife(s)*wound/100);
        return {key:v.key,turn,hp,power,drift,last:a,used:v.used,fired:v.fired||burst,signed,
            phase:change?1:v.phase,step:change?0:v.step+1,change,end,dealt,taken:hp?taken:0};
    }
    root.ExpGateDuel = {moves,laws,actions,seals,orders,segments,limit,start,upcoming,price,profile,inject,step,
        echoes,info,level,nextEcho,echoSite,echoLock,available,echoReward,winEcho,crystals,addCrystals,resonance,multipliers,reduction};
})(window);
