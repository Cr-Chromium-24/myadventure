// 远征世界。游戏逻辑不依赖 React，同一组规则用于预览、执行、导入和测试。
(function (global) {
    'use strict';
    const A = ExpAtlas;
    const key = point => A.key(point.x, point.y);
    const copyPoint = point => ({x: point.x, y: point.y});
    const here = state => key(state.world.pos);
    const atBase = state => state.world.bases[here(state)];
    const modes = {walk:'步行', car:'汽车', train:'火车', plane:'飞机'};
    const personal = ['bag', 'scienceTable', 'register'];
    const local = Object.keys(BOX_INIT).filter(id => !personal.includes(id));
    const seasons = {spring:'春', summer:'夏', autumn:'秋', winter:'冬'};
    const signals = {
        signal1: {name:'雪线哨塔', require:{wire:3, battery:1, wood:6}, text:'“北线呼叫。最后一班车已过冰河。再添一把柴，别让山口的灯熄灭。”'},
        signal2: {name:'断峰中继站', require:{wire:3, part:4, iron:5}, text:'“山道塌了。我们把铁轨一根一根抬过山脊。等车到了，你会听见我的哨子。”'},
        signal3: {name:'风蚀灯标', require:{circuit:1, scrap:3, fuel:2}, text:'“油快见底了。塔顶的镜子还能把日光送出很远。见到三道闪光，请向西走。”'},
        signal4: {name:'苇海浮台', require:{battery:2, wood:8, rope:2}, text:'“浮桥冲走了，孩子们已经上船。今夜请不要转台。我们跟着你的歌声回家。”'},
        signal5: {name:'林间收讯亭', require:{circuit:1, wire:2, part:6}, text:'“没有人留在车站了。我把所有录音都寄存在这里。听见的人，请替我们回答。”'}
    };
    const clues = {
        tramp:'在静谧森林帮助流浪者', miner:'在银溪镇与采矿小分队交谈',
        map_1:'给溪流的长者送去第一批纸', map_2:'请溪流的长者标注湿地',
        map_3:'请溪流的长者标注战争营地', map_4:'请溪流的长者标注地牢',
        police_1:'将线索交给赏金猎人', robberQuestGet:'在银溪镇接下剿匪委托',
        spiderQuestGet:'在银溪镇接下蜘蛛委托', dragonQuestGet:'在银溪镇接下猎龙委托',
        dragonQuest:'完成猎龙委托', goblin:'在湿地帮助地精'
    };
    const siteName = id => (PLACE_DATA[id] || signals[id] || {}).name || '';
    function lockReason(s, id) {
        if (signals[id]) return s.world.radio.started ? '' : '先去风向台收听旧频率';
        const place = PLACE_DATA[id];
        if (!place) return '未知地点';
        const event = place.requireEvent;
        if (event && !(s.eventSaveData[event] || {}).experienced) {
            return clues[event] || '完成前置事件「' + EVENT_DATA[event].name + '」';
        }
        if (place.science && !s.boxSaveData.scienceTable.things[place.science]) {
            return '先研究「' + ITEM_DATA[place.science].name + '」';
        }
        if (place.season && s.season !== place.season) return '只在' + seasons[place.season] + '季开放';
        return '';
    }
    // 获得坐标只会标记目标。地形仍要亲自走到附近才能揭晓。
    function known(s, id) {
        const p = A.sites[id], data = PLACE_DATA[id];
        return !!p && (s.world.seen[key(p)] || (signals[id] && s.world.radio.started) ||
            (data && (s.placeSaveData[id].visited || (!lockReason(s,id) &&
                (data.requireEvent || data.science || data.season || id === 'orchard' || id === 'switchyard')))));
    }

    function makeBase(p, name, old) {
        const boxes = {};
        local.forEach(id => { boxes[id] = (old && old.boxSaveData[id]) || clone(BOX_INIT[id]); });
        return {
            x:p.x, y:p.y, name, boxes,
            buildings: old ? old.buildingSaveData : clone(BUILDING_INIT),
            robber: old ? old.robberSaveData : clone(ROBBER_INIT),
            airstrip:false
        };
    }
    // 原版组件仍读写 boxSaveData / buildingSaveData。只投影当前基地的本地字段，
    // 背包、临时拾取栏、已学科技归角色所有，永远不复制到基地。
    function mount(s, id) {
        const base = s.world.bases[id];
        s.world.active = id;
        local.forEach(k => { s.boxSaveData[k] = base.boxes[k]; });
        s.buildingSaveData = base.buildings;
        s.robberSaveData = base.robber;
    }
    function sync(s) {
        const base = s.world.bases[s.world.active];
        local.forEach(k => { base.boxes[k] = s.boxSaveData[k]; });
        base.buildings = s.buildingSaveData;
        base.robber = s.robberSaveData;
    }
    function init(s) {
        const p = A.start, id = key(p);
        s.world = {
            pos:copyPoint(p), active:id, mode:'walk', tank:0,
            seen:{}, roads:{}, rails:{}, bases:{}, vehicles:[], robots:[],
            radio:{started:false, fixed:{}, ending:''},
            stats:{steps:0, hours:0, fuel:0, flights:0},
            marks:{}, surveys:{}, log:[]
        };
        s.world.bases[id] = makeBase(p, '松风营地', s);
        A.reveal(s.world,p.x,p.y,5);
        mount(s,id);
        return s;
    }
    function log(s, message) {
        s.world.log.unshift({day:s.time.day, hour:s.time.hour, text:message});
        s.world.log.length = Math.min(60, s.world.log.length);
    }
    function enter(s, kind) {
        const w = s.world, p = w.pos, id = A.siteAt(p.x,p.y);
        if (kind === 'base') {
            if (!atBase(s)) return '此处还没有基地';
            sync(s);
            mount(s,here(s));
            s.currentScene = 'home';
        } else {
            if (!PLACE_DATA[id]) return '这里没有可进入的地点';
            const error = lockReason(s,id);
            if (error) return error;
            if (!s.placeSaveData[id].visited) log(s,'初访' + siteName(id));
            s.placeSaveData[id].visited = true;
            s.currentScene = id;
            if (id === 'observatory' && !w.radio.started) {
                w.radio.started = true;
                log(s,'长夜电台 · 收到五处旧信号台的坐标。');
            }
        }
        s.currentBox = '';
        s.wind = null;
        return '';
    }
    function recall(s) {
        s.world.pos = copyPoint(s.world.bases[s.world.active]);
        s.world.mode = 'walk';
        enter(s,'base');
    }
    function rebirth(s, id) {
        const talent = SKILL_DATA[id];
        if (!talent || !talent.isTalent) return '无效天赋';
        const level = s.skill[id] || 0;
        const price = talent.cost + talent.costInc * level;
        const bag = s.boxSaveData.bag.things;
        if (!(bag.blood >= price)) return '背包里的魔王之血不足';
        bag.blood -= price;
        if (!bag.blood) delete bag.blood;
        s.skill[id] = level + 1;
        s.generation++;
        s.maouKills = Math.max(s.maouKills || 0, s.maouLevel || 0);
        s.maouLevel = 0;
        return '';
    }
    function localStore(s) {
        const base = atBase(s);
        return base && base.buildings.bigBox.own ? base.boxes.bigBox.things : null;
    }
    function stock(s) {
        return together(s.boxSaveData.bag.things, localStore(s) || {});
    }
    function spend(s, need) {
        const bag = s.boxSaveData.bag.things, store = localStore(s), all = stock(s);
        if (Object.keys(need).some(id => !(all[id] >= need[id]))) return false;
        for (const id in need) {
            const used = Math.min(bag[id] || 0,need[id]), rest = need[id] - used;
            if (used && !(bag[id] -= used)) delete bag[id];
            if (rest && !(store[id] -= rest)) delete store[id];
        }
        return true;
    }
    function fuel(s) {
        return Math.round((s.world.tank + (stock(s).fuel || 0)) * 1000) / 1000;
    }
    function parked(w,type,p) {
        return w.vehicles.find(v => v.type === type && key(v) === key(p || w.pos));
    }
    function factor(s) {
        return Object.values(s.currentEquip).reduce((k,id) => k * ((ITEM_DATA[id]||{}).moveFaster || 1), 1);
    }
    // 选中远处的迷雾：只走到已勘测范围中离目标最近的边界，避免穿越暗区。
    function frontier(w,to) {
        let point = w.pos;
        let best = Infinity;
        Object.keys(w.seen).forEach(k => {
            const xy = k.split(',').map(Number);
            const score = Math.hypot(to.x-xy[0],to.y-xy[1]) + Math.hypot(xy[0]-w.pos.x,xy[1]-w.pos.y)*0.01;
            if (score < best) { best = score; point = {x:xy[0],y:xy[1]}; }
        });
        return point;
    }
    function trip(s, to, mode) {
        const w = s.world, from = w.pos;
        const fail = reason => ({reason,path:[],hours:0,fuel:0});
        if (!to || !A.inside(to.x,to.y)) return fail('已到地图边界');
        if (key(from) === key(to)) return fail('已在此处');
        if (mode !== 'walk' && !parked(w,mode)) return fail('当前位置没有' + modes[mode]);
        if (mode === 'plane' && !(atBase(s) && atBase(s).airstrip && w.bases[key(to)] && w.bases[key(to)].airstrip)) {
            return fail('飞机只能在两座有机场的基地间飞行');
        }
        let dest = to;
        const unknown = !w.seen[key(to)];
        if (unknown && ['walk','car'].includes(mode) && Math.abs(from.x-to.x)+Math.abs(from.y-to.y)>1) {
            dest = frontier(w,to);
            if (Math.hypot(dest.x-to.x,dest.y-to.y) <= 1) dest = to;
        }
        const r = A.route(w,from,dest,mode,factor(s));
        if (!r) return fail(mode === 'train' ? '两地之间需要连续铁轨，起终点都要铺设' : '这条路线尚未连通');
        if (!r.path.length) return fail('请先从附近探索');
        r.partial = key(dest) !== key(to);
        r.to = dest;
        r.mode = mode;
        if (r.fuel && s.eventSaveData.snowRide && s.eventSaveData.snowRide.experienced) {
            r.fuel = Math.round(r.fuel * 800) / 1000;
        }
        r.reason = r.fuel > fuel(s) ? '燃油不足，补充燃油或改为步行' :
            survivalWarning(s,r.hours);
        return r;
    }
    function survivalWarning(s,hours) {
        if (s.playerState.full.amount <= hours * FULL_DESC_PER_HOUR) return '时间太长，请先补充食物';
        if (s.playerState.moist.amount <= hours * MOIST_DESC_PER_HOUR) return '时间太长，请先喝水';
        return '';
    }
    function radius(s) {
        const w = s.world;
        return 3 + (s.currentEquip.hand === 'compass' || s.currentEquip.neck === 'compass' ? 1 : 0)
            + (Object.keys(w.radio.fixed).length >= 2 ? 1 : 0) + (w.radio.ending === 'atlas' ? 2 : 0);
    }
    function move(s,to,mode) {
        const w = s.world, ride = parked(w,mode), r = trip(s,to,mode);
        if (r.reason) return r;
        const cans = Math.max(0,Math.ceil((Math.round(1000*r.fuel)-Math.round(1000*w.tank))/1000));
        if (cans > 0 && !spend(s,{fuel:cans})) { r.reason = '燃油不足'; return r; }
        w.tank = Math.round((w.tank+cans-r.fuel)*1000)/1000;
        if (ride) Object.assign(ride, copyPoint(r.to));
        w.pos = copyPoint(r.to);
        w.mode = mode;
        let revealed = 0;
        for (const cell of r.path) revealed += A.reveal(w,cell.x,cell.y,radius(s));
        r.revealed = revealed;
        w.stats.steps += mode === 'plane' ? 0 : r.path.length;
        w.stats.hours = Math.round((w.stats.hours+r.hours)*1e8)/1e8;
        w.stats.fuel = Math.round((w.stats.fuel+r.fuel)*1000)/1000;
        if (mode === 'plane') w.stats.flights++;
        if (r.path.length > 1 || ride) log(s, modes[mode] + '前往 (' + key(w.pos) + ')，耗时 ' + +r.hours.toFixed(2) + ' 小时' + (r.fuel?'，耗油 '+r.fuel:''));
        return r;
    }

    function project(s,id,to) {
        const w = s.world, base = atBase(s), spec = ExpData.plans[id] || signals[id];
        const line = id === 'road' || id === 'rail';
        const hereOnly = !to || key(to) === here(s);
        const field = id === 'base' || line || signals[id];
        const robot = ['hauler','gatherer','maker'].includes(id);
        const electrical = ['generator','solar','store'].includes(id);
        if (!spec) return {reason:'工程不存在'};
        const result = {id, name:spec.name, path:[w.pos], hours:spec.hours || 3, need:spec.require};
        let error = '';
        if (line) {
            const map = w[id+'s'];
            const path = hereOnly ? {path:[]} : (w.seen[key(to)] && A.route(w,w.pos,to,'walk',1));
            if (!path) error = '只能沿已探索的路线施工';
            else {
                result.line = [w.pos].concat(path.path);
                result.path = result.line.filter(cell => !map[key(cell)]);
                result.hours *= result.path.length;
                result.need = result.path.length ? cloneMul(spec.require,result.path.length) : {};
                if (!result.path.length) error = '这段路已铺设';
            }
        }
        if (signals[id]) {
            if (key(A.sites[id]) !== here(s)) error = '抵达信号台后才能维修';
            else if (w.radio.fixed[id]) error = '此站已恢复';
            else error = lockReason(s,id);
        }
        if (id === 'base' && base) error = '此处已有基地';
        if (!field) {
            if (!base) error = '请前往一座基地';
            else if (id === 'airstrip' && base.airstrip) error = '机场已竣工';
            else if (id === 'store' && !base.grid) error = '先建造一座电站';
            else if (id === 'store' && base.grid.store >= 3) error = '蓄电容量已达上限';
            else if (electrical && id !== 'store' && base.grid && base.grid[id]) error = '本基地已有'+spec.name;
            else if (parked(w,id)) error = '此处已有' + spec.name;
            else if (!base.buildings.makeTable.own && id !== 'airstrip') error = '本基地需要制造台';
            else if ((robot || electrical) && !base.buildings.bigBox.own) error = '本基地需要大箱子';
            else if (robot && w.robots.length >= 512) error = '机器人已达到 512 台的上限';
            else if (id === 'plane' && !base.airstrip) error = '先在此处修建机场';
            else if (id === 'train' && !w.rails[here(s)]) error = '先在脚下铺设铁路';
        }
        if (spec.science && !s.boxSaveData.scienceTable.things[spec.science]) {
            error = '科研台研究「' + ITEM_DATA[spec.science].name + '」后解锁';
        }
        const have = stock(s);
        if (!error && Object.keys(result.need).some(k => !(have[k] >= result.need[k]))) error = '材料不足';
        result.reason = error || survivalWarning(s,result.hours);
        return result;
    }
    function build(s,id,to,work) {
        const job = project(s,id,to);
        if (job.reason) return job;
        const w = s.world, p = w.pos;
        if (!spend(s,job.need)) { job.reason = '材料不足'; return job; }
        switch(id) {
            case 'base':
                w.bases[here(s)] = makeBase(p,'前哨 ' + (Object.keys(w.bases).length+1));
                // 新营地从建成日开始计算防盗间隔，同时享受原版的开局保护。
                w.bases[here(s)].robber.lastDate = Math.max(ROBBER_INIT.lastDate,s.time.day);
                break;
            case 'road': case 'rail':
                job.path.forEach(point => { w[id+'s'][key(point)] = true; });
                break;
            case 'generator': case 'solar': case 'store': {
                const base = atBase(s);
                // 材料开工时扣除。施工期间只用旧设施，竣工后才接通新电源。
                const connect = () => {
                    const grid = base.grid || (base.grid = ExpGrid.fresh());
                    if (id === 'store') grid.store++;
                    else grid[id] = true;
                };
                if (work) work.onComplete = connect;
                else connect();
                break;
            }
            case 'airstrip': atBase(s).airstrip = true; break;
            case 'car': case 'train': case 'plane':
                w.vehicles.push({type:id,x:p.x,y:p.y});
                break;
            case 'gatherer': case 'hauler': case 'maker':
                ExpRobots.add(s,id,here(s));
                break;
            default:
                w.radio.fixed[id] = true;
                A.reveal(w,p.x,p.y,6);
                break;
        }
        log(s, (signals[id] ? '修复' : '建成') + job.name + ' (' + here(s) + ')' +
            (job.line ? ' · '+job.path.length+' 格' : ''));
        return job;
    }
    function finishRadio(s,ending) {
        const radio = s.world.radio;
        if (Object.keys(radio.fixed).length !== 5 || radio.ending || !['atlas','relief'].includes(ending)) return false;
        radio.ending = ending;
        A.reveal(s.world,s.world.pos.x,s.world.pos.y,radius(s));
        log(s,ending === 'atlas' ? '长夜电台 · 测绘频率。五座塔重新连成星图。' : '长夜电台 · 守夜频率。再没有人独自穿过长夜。');
        return true;
    }
    function scienceLevel(s,type) {
        return Object.keys(s.boxSaveData.scienceTable.things).filter(id => ITEM_DATA[id].type === type).length;
    }
    // 成熟也是一个调度时刻。跨过该时刻时可立即收获、补种，剩余时间归新批次。
    function tick(s,hours,now = s.time.hour) {
        if (!Number.isFinite(hours) || hours <= 0) return;
        const bases = Object.values(s.world.bases);
        const panels = bases.filter(b => b.grid && b.grid.solar);
        if (s.season === 'winter' && !panels.length) return ExpRobots.tick(s,hours);
        const scale = 1 + (s.skill.manage || 0) * SKILL_DATA.manage.buff;
        const plots = [];
        if (s.season !== 'winter') for (const b of bases) {
            plots.push({work:b.buildings.farm, rate:s.season === 'spring' ? 2 : 1});
            plots.push({work:b.buildings.alco, rate:1});
        }
        // 和收获共用游戏时钟。长途旅行或睡眠中，机组也能在日照恢复时唤醒。
        let nextHour = Math.floor(now + 1e-9) + 1;
        const clock = {
            next() {
                let remaining = panels.length ? nextHour - now : Infinity;
                for (const {work,rate} of plots) for (const e of work.list) {
                    const dt = (e.timeMax / scale - e.timeNow) / rate;
                    if (dt > 0 && dt < remaining) remaining = dt;
                }
                return remaining;
            },
            advance(dt) {
                now += dt;
                if (panels.length) while (nextHour <= now + 1e-9) {
                    const beacon = s.eventSaveData.snowLamp && s.eventSaveData.snowLamp.experienced;
                    for (const base of panels) ExpGrid.sun(base,nextHour % 24,s.season,beacon);
                    nextHour++;
                }
                for (const {work,rate} of plots) for (const e of work.list) {
                    const max = e.timeMax / scale;
                    e.timeNow += dt * rate;
                    if (e.timeNow + 1e-9 >= max) {
                        e.timeNow = Math.max(e.timeNow,max);
                        work.hint = true;
                    }
                }
            }
        };
        const monitorsPlots = s.world.robots.some(r => r.type === 'maker' && r.enabled &&
            ExpRobots.orders(r).some(o => o.target === 'farm' || o.target === 'alco'));
        const timed = monitorsPlots || panels.length;
        if (!timed) clock.advance(hours);
        ExpRobots.tick(s,hours,timed ? clock : null);
    }
    function dayOver(s,day) {
        const scale = 1 + (s.skill.manage || 0) * SKILL_DATA.manage.buff;
        const trapBonus = 1 + 0.5 * scienceLevel(s,'trapChance');
        const locks = scienceLevel(s,'lockUpdate');
        const theft = STOLE * Math.pow(0.9,scienceLevel(s,'securityBox'));
        for (const b of Object.values(s.world.bases)) {
            const boxes = b.boxes, buildings = b.buildings;
            const tank = boxes.marshGasTank.things;
            const tray = boxes.saltTray.things, upgrades = boxes.toiletUpdate.things;
            const recover = buildings.toilet.own && upgrades.showerPlace && upgrades.marshGasTank;
            for (const id of Object.keys(tank)) {
                if (id === 'fertilizer') continue;
                // 产物独立收存。经营手腕只加成原有的肥料，不能把投入的硝石反复提取。
                if (recover && id !== 'saltpeter' && (tray.saltpeter || 0) < 1e12) {
                    tray.saltpeter = (tray.saltpeter || 0) + 1;
                }
                if (--tank[id] <= 0) delete tank[id];
                tank.fertilizer = (tank.fertilizer || 0) + scale;
            }
            if (buildings.well.own) {
                const well = boxes.well.things;
                well.water = (well.water || 0) + scale * (3 + Object.keys(boxes.wellUpdate.things).length);
                if (s.season !== 'winter' && b.grid && b.grid.pump && well.water <= 1e12 - 6 && ExpGrid.draw(b)) well.water += 6;
            }
            function catchOne(t) {
                const data = TRAP_DATA[t.type];
                t.itemGet = getRandom(data.itemGet).attr;
                t.itemAmount = data.itemGet[t.itemGet];
                t.succeed = true;
                buildings.trap.hint = true;
            }
            for (const t of buildings.trap.list) {
                if (!t.succeed && Math.random() < TRAP_DATA[t.type].chance * trapBonus) catchOne(t);
            }
            // 防盗由各自的陷阱和上次遇袭日决定，玩家留守的基地可幸免。
            const raid = b.robber;
            if (day - raid.lastDate <= ROBBER_DAY + locks + Math.random()*3 - Math.random()*3) continue;
            raid.lastDate = day;
            if (s.currentScene === 'home' && key(b) === s.world.active) continue;
            const trap = buildings.trap.list.find(t => !t.succeed && t.type === 'antiRogue');
            if (trap) { catchOne(trap); continue; }
            const lost = {};
            for (const id of ['bigBox','cooker','well','marshGasTank']) {
                if (id === 'well' && !buildings.well.own) continue;
                const contents = boxes[id].things;
                for (const item in contents) {
                    if (!['food','cooked','met'].includes(ITEM_DATA[item].type)) continue;
                    const n = Math.round(theft * Math.sqrt(contents[item]) * (0.5+Math.random()));
                    if (!n) continue;
                    lost[item] = (lost[item] || 0)+n;
                    if ((contents[item] -= n) <= 0) delete contents[item];
                }
            }
            if (Object.keys(lost).length) {
                addTo(raid.stoled,lost);
                addTo(raid.stoledAll,lost);
                log(s,b.name + '遭到盗贼袭击，回基地查看损失。');
            }
        }
    }
    global.ExpWorld = {init, makeBase, sync, mount, local, personal, here, key, atBase, enter, recall,
        siteName, known, lockReason, seasons, modes, signals, radius, parked, stock, spend, fuel,
        move, trip, project, build, rebirth, dayOver, tick, log, finishRadio, scienceLevel};
})(window);
