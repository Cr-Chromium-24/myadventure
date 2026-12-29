// 远征版离线存档。只在这里处理持久数据，UI、浏览器存储和文件读写由调用方负责。
(function (global) {
    'use strict';
    const A = ExpAtlas, W = ExpWorld;
    const VERSION = 1, CELLS = A.W * A.H, MAX_TEXT = 16 * 1024 * 1024;
    const has = (obj, id) => Object.prototype.hasOwnProperty.call(obj, id);
    const keys = Object.keys;

    function check(ok, label) {
        if (!ok) throw new Error('存档无效：' + label);
    }
    function record(v, label) {
        check(v && typeof v === 'object' && !Array.isArray(v), label + '应为对象');
        return v;
    }
    function list(v, label, max) {
        check(Array.isArray(v) && v.length <= max, label + '应为不超过 ' + max + ' 项的列表');
        return v;
    }
    function num(v, label, min = 0, max = 1e12) {
        check(Number.isFinite(v) && v >= min && v <= max, label + '超出范围');
        return v;
    }
    function integer(v, label, min, max) {
        check(Number.isSafeInteger(v), label + '应为整数');
        return num(v, label, min, max);
    }
    function flag(v, label) {
        check(typeof v === 'boolean', label + '应为 true 或 false');
        return v;
    }
    function text(v, label, max = 64) {
        check(typeof v === 'string' && v.trim() && v.length <= max, label + '为空或太长');
        return v;
    }
    function idIn(v, table, label) {
        check(typeof v === 'string' && has(table, v), label + '不存在');
        return v;
    }
    function map(obj, label, fn) {
        const result = {};
        for (const id of keys(record(obj, label))) {
            const value = fn(obj[id], id);
            if (value !== undefined) result[id] = value;
        }
        return result;
    }
    // 依据游戏数据表补齐新增条目。旧存档的空物品栏必须原样保留。
    function fill(obj, defaults, label, fn) {
        for (const id of keys(record(obj, label))) idIn(id, defaults, label + '中的 ' + id);
        return map(defaults, label, (v, k) => fn(has(obj, k) ? obj[k] : v, k));
    }

    // 先验证整个输入树，包括旧档中随后会丢弃的临时字段。不能把任意键合并进游戏对象。
    function inspect(data) {
        let remaining = 1000000;
        function visit(value, depth) {
            check(depth <= 28 && --remaining >= 0, '层级过深或数据量过大');
            if (value === null || typeof value === 'boolean') return;
            if (typeof value === 'number') return check(Number.isFinite(value), '出现非法数字');
            if (typeof value === 'string') return check(value.length <= 4096, '文本过长');
            check(typeof value === 'object', '只接受 JSON 数据');
            const entries = keys(value);
            if (Array.isArray(value)) {
                check(entries.length === value.length && value.length <= CELLS * 3, '列表过长或不完整');
            } else {
                const proto = Object.getPrototypeOf(value);
                check(!proto || !Object.getPrototypeOf(proto), '对象格式不正确');
                check(entries.length <= 10000, '对象过大');
            }
            for (const k of entries) {
                check(k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && k.length <= 96, '包含不允许的字段');
                const own = Object.getOwnPropertyDescriptor(value, k);
                check(has(own, 'value'), '字段必须是普通数据');
                visit(own.value, depth + 1);
            }
        }
        visit(record(data, '根节点'), 0);
        return data;
    }
    function parse(source) {
        check(typeof source === 'string' && source.length <= MAX_TEXT, '请提供不超过 16 MB 的文本存档');
        // 兼容原离线版的包装。只拆掉固定声明和一个可选结尾分号，不运行脚本。
        let input = source.trim();
        const prefix = /^var\s+Filedata\s*=\s*/;
        if (prefix.test(input)) input = input.replace(prefix, '').replace(/;$/, '');
        let data;
        try { data = JSON.parse(input); }
        catch (_) { throw new Error('存档格式错误，请选择远征版 JSON 或原版 Filedata 存档。'); }
        return inspect(data);
    }

    function goods(id, label) {
        idIn(id, ITEM_DATA, label + '中的物品');
        check(has(TYPE_DATA, ITEM_DATA[id].type), label + '中不能放入科技或建筑等级');
        return id;
    }
    function items(raw, label, table, max = 1e12) {
        return map(raw, label, (value, id) => {
            if (table) idIn(id, table, label + '中的 ' + id);
            else goods(id, label + ' ' + id);
            const amount = integer(value, label + '中的 ' + id + ' 数量', 0, max);
            if (amount) return amount;
        });
    }
    function box(raw, id) {
        const data = record(raw, id), def = BOX_INIT[id];
        const table = id === 'scienceTable' ? SCIENCE_DATA : BUILDING_UPDATE_DATA[id];
        return Object.assign({}, def, {
            things: items(data.things, id, table),
            size: integer(data.size, id + ' 容量', 1, 2048)
        });
    }
    function buildings(raw) {
        return fill(raw, BUILDING_INIT, '基地建筑', (v, id) => {
            const def = BUILDING_INIT[id];
            const result = {own: flag(record(v, id).own, id + ' 解锁状态')};
            if (!def.list) return result;
            const table = id === 'farm' ? CROP_DATA : id === 'alco' ? ALCO_DATA : TRAP_DATA;
            result.size = integer(v.size, id + ' 容量', 1, 128);
            result.hint = flag(v.hint, id + ' 收获提示');
            result.list = list(v.list, id + ' 任务', 128).map(entry => {
                const type = idIn(record(entry, id).type, table, id + ' 任务');
                if (id !== 'trap') {
                    return {type, timeNow: num(entry.timeNow, '生产进度'), timeMax: num(entry.timeMax, '生产周期', 0.01)};
                }
                const trap = {type, succeed: flag(entry.succeed, '陷阱状态')};
                if (trap.succeed) {
                    trap.itemGet = idIn(entry.itemGet, table[type].itemGet, '陷阱产物');
                    trap.itemAmount = integer(entry.itemAmount, '陷阱收获数量', 1);
                }
                return trap;
            });
            return result;
        });
    }
    function base(raw, id) {
        const p = point(raw, '基地');
        check(W.key(p) === id, '基地编号与坐标不符');
        const boxes = record(raw.boxes, '基地容器');
        p.name = text(raw.name, '基地名称');
        p.airstrip = flag(raw.airstrip, '机场状态');
        if (has(raw, 'grid')) {
            const input = record(raw.grid, '基地电网');
            const g = p.grid = ExpGrid.fresh();
            for (const key of ['generator','solar','auto','pump']) {
                if (has(input,key)) g[key] = flag(input[key], '电网开关 '+key);
            }
            check(g.generator || g.solar, '基地电网需要至少一座电站');
            g.store = integer(input.store, '蓄电扩建次数', 0, 3);
            g.energy = integer(input.energy, '剩余电量', 0, ExpGrid.capacity(p));
            g.reserve = integer(input.reserve, '发电预留燃油', 0, 999999);
            for (const key of ['burned','solarMade','used']) g[key] = integer(input[key], '电网统计 '+key);
        }
        p.buildings = buildings(raw.buildings);
        p.boxes = {};
        for (const k of W.local) p.boxes[k] = box(has(boxes, k) ? boxes[k] : BOX_INIT[k], k);
        const raid = record(raw.robber, '基地盗贼记录');
        p.robber = {
            lastDate: integer(raid.lastDate, '上次遇袭日期'),
            stoled: items(raid.stoled, '失物'),
            stoledAll: items(raid.stoledAll === undefined ? {} : raid.stoledAll, '历次失物'),
            robber: raid.robber === false || raid.robber === null ? raid.robber : idIn(raid.robber, ROBBER_DATA, '盗贼')
        };
        return p;
    }
    function point(raw, label) {
        record(raw, label);
        check(A.inside(raw.x, raw.y), label + '坐标超出地图或不是整数');
        return {x: raw.x, y: raw.y};
    }
    function grid(raw, label, readValue) {
        return map(raw, label, (v, k) => {
            const [x, y] = k.split(',').map(Number);
            check(A.inside(x, y) && A.key(x, y) === k, label + '坐标不正确');
            if (readValue) return readValue(v);
            if (flag(v, label + '状态')) return true;
        });
    }
    function robots(raw, bases) {
        const ids = new Set();
        return list(raw, '机器人', 512).map(r => {
            const id = integer(record(r, '机器人').id, '机器人编号', 1, 1e9);
            check(!ids.has(id), '机器人编号重复');
            ids.add(id);
            const type = r.type, home = idIn(r.home, bases, '机器人所属基地');
            check(['gatherer','hauler','maker'].includes(type), '机器人类型不正确');
            const enabled = flag(r.enabled, '机器人启用状态');
            function checkTarget(target,item) {
                if (type !== 'maker') goods(item, '机器人');
                if (type === 'hauler') {
                    idIn(target, bases, '运输目的地');
                    check(target !== home, '运输起点与终点不能相同');
                } else if (type === 'maker') {
                    check(ExpFactory.valid(target,item), '无效的制作配方');
                } else {
                    idIn(target, PLACE_DATA, '采集地点');
                    const deposits = PLACE_DATA[target].resource || {};
                    check(keys(deposits).some(k => has(deposits[k].things, item)), '采集地点没有指定资源');
                }
            }
            const count = (n,label) => integer(n === undefined ? 0 : n, label, 0, 999999);
            function order(raw) {
                const o = record(raw, '机器人指令');
                checkTarget(o.target,o.item);
                const stop = o.stop === undefined ? 'none' : o.stop;
                check(['none','optimal','leave'].includes(stop), '未知的采集停止条件');
                const entry = {
                    target:o.target,item:o.item,stop:type === 'gatherer' ? stop : 'none',
                    min:type === 'gatherer' ? count(o.min,'资源点保留次数') : 0,
                    limit:count(o.limit,'目标仓库上限'),
                    reserve:type === 'hauler' ? count(o.reserve,'运输保留量') : 0
                };
                if (type === 'maker' && ['farm','alco','trap'].includes(o.target)) {
                    entry.slots = integer(o.slots === undefined ? 1 : o.slots, '计划占用槽位', 0, 128);
                }
                return entry;
            }
            // 旧版单任务保留原有字段和当前趟次进度。
            const orders = r.orders === undefined ? [] : list(r.orders,'机器人指令',12).map(order);
            const index = orders.length ? integer(r.index === undefined ? 0 : r.index,'执行指令序号',0,orders.length-1) : 0;
            const current = orders[index] || r, target = current.target, item = current.item;
            if (!orders.length && (target !== '' || item !== '' || enabled)) checkTarget(target,item);
            const robot = {
                id, type, home, target, item, enabled,
                elapsed: num(r.elapsed, '机器人进度', 0, 1e6),
                charge: integer(r.charge, '机器人电量', 0, ExpRobots.CHARGE),
                total: integer(r.total, '机器人累计件数'), trips: integer(r.trips, '机器人往返次数')
            };
            if (has(r,'name')) robot.name = text(r.name, '机器人名称', 16).trim();
            if (type === 'hauler') {
                robot.reserve = count(current.reserve,'运输保留量');
            }
            if (orders.length) Object.assign(robot,{orders,index});
            if (type === 'maker' && r.kind !== undefined) {
                check(target === 'power' ? ExpFactory.validPowerKind(r.kind) :
                    ['start','collect'].includes(r.kind) && ExpFacilities.handles(target), '营地作业类型不正确');
                robot.kind = r.kind;
            }
            return robot;
        });
    }
    function clock(raw) {
        const day = integer(record(raw, '时间').day, '天数', 1, 1e9);
        const hour = num(raw.hour, '小时');
        check(hour < 24, '小时必须小于 24');
        return {day, hour};
    }
    function world(raw, scene) {
        const w = record(raw, '世界'), pos = point(w.pos, '当前位置');
        const bases = map(w.bases, '全部基地', base);
        const active = idIn(w.active, bases, '上次进入的基地');
        check(scene !== 'home' || W.key(pos) === active, '基地内的位置与当前基地不一致');
        const vehicles = list(w.vehicles, '载具', 3 * CELLS).map(v => {
            const p = point(v, '载具');
            check(['car', 'train', 'plane'].includes(v.type), '载具类型不正确');
            return {type: v.type, x: p.x, y: p.y};
        });
        const radio = record(w.radio, '长夜电台'), stats = record(w.stats, '旅程统计');
        const units = num(w.tank, '油箱余量') * 1000;
        const tank = Math.round(units) / 1000;
        check(Math.abs(units - Math.round(units)) < 1e-7, '油箱余量最多保留三位小数');
        check(tank < 1, '油箱只记录不足一桶的余量，整桶燃油请放入背包或基地仓库');
        const fixed = map(radio.fixed, '信号站', (v, id) => {
            idIn(id, W.signals, '信号站');
            if (flag(v, '信号站状态')) return true;
        });
        check(['', 'atlas', 'relief'].includes(radio.ending), '电台结局不正确');
        const seen = grid(w.seen, '视野');
        seen[W.key(pos)] = true;
        for (const id of keys(bases)) seen[id] = true;
        return {
            pos, active, mode: idIn(w.mode, W.modes, '交通方式'),
            tank, bases, vehicles, robots: robots(w.robots, bases),
            seen, roads: grid(w.roads, '公路'), rails: grid(w.rails, '铁路'),
            marks: grid(w.marks, '标记', v => text(v, '地图标记')),
            surveys: grid(w.surveys === undefined ? {} : w.surveys, '调查记录', v => integer(v, '调查选择', 0, 1)),
            post: ExpPost.clean(w.post),
            tide: ExpTide.clean(w.tide,bases),
            radio: {started: flag(radio.started, '电台状态'), fixed, ending: radio.ending},
            stats: {
                steps: integer(stats.steps, '累计步数'), hours: num(stats.hours, '旅行时长'),
                fuel: num(stats.fuel, '燃油消耗'), flights: integer(stats.flights, '航班次数')
            },
            log: list(w.log, '远征日志', 60).map(entry =>
                Object.assign(clock(entry), {text: text(entry.text, '日志内容', 512)}))
        };
    }

    function places(raw) {
        return fill(raw, PLACE_INIT, '地点', (v, id) => {
            const def = PLACE_INIT[id], result = {visited: flag(record(v, id).visited, id + ' 探访记录')};
            if (def.things) {
                // 原版拾荒每十件物资多抽取一次，限制散落物总量以免异常存档造成超长循环。
                result.things = items(v.things, id + ' 散落物', null, 100000);
                const total = keys(result.things).reduce((sum, k) => sum + result.things[k], 0);
                check(total <= 100000, id + ' 的散落物过多');
            }
            for (const group of ['resource', 'mst']) {
                if (!def[group]) continue;
                const data = v[group] === undefined ? {} : v[group];
                result[group] = fill(data, def[group], id + ' 的资源或怪物', entry => ({
                    amount: integer(record(entry, id).amount, id + ' 的剩余数量'),
                    count: num(entry.count, id + ' 的再生进度')
                }));
            }
            return result;
        });
    }
    function dungeon(raw) {
        const d = record(raw, '地牢');
        // 每次进地牢会重新生成房间。room.desc 可能直接引用 React 节点，不能序列化。
        return {
            stairCount: integer(d.stairCount, '地牢层数', 1, 10000),
            roomCount: integer(d.roomCount, '地牢房间编号'),
            deepest: integer(d.deepest, '最深记录', 1, 10000),
            stairData: map(d.stairData === undefined ? {} : d.stairData, '地牢探索记录', (v, k) => {
                check(String(+k) === k, '地牢层号格式不正确');
                integer(+k, '地牢层号', 1, 10000);
                return num(v, '地牢探索度');
            })
        };
    }
    // 导入、导出共用白名单。所有容器都重新构造，快照、编辑稿和运行中的世界互不引用。
    function project(s) {
        const currentScene = s.currentScene;
        check(currentScene === 'home' || currentScene === 'branch', '请在基地或地图上保存');
        const boxes = record(s.boxSaveData, '个人容器'), settings = record(s.settings, '设置');
        const camp = record(s.campSaveData, '阵营');
        check([null, 'ice', 'fire'].includes(camp.choice), '阵营选择不正确');
        const currentEquip = map(s.currentEquip, '装备', (v, id) => {
            idIn(id, EQUIP_TYPE_DATA, '装备栏');
            if (v === null) return null;
            goods(v, '装备栏');
            check(ITEM_DATA[v].equipType === id, '装备部位不匹配');
            return v;
        });
        const player = record(s.playerState, '角色状态');
        const playerState = map(PLAYER_STATE_INIT, '角色状态', (_, id) => ({
            // 冰冻药剂等可叠加降温，只有体温允许为负数。
            amount: num(record(player[id], id).amount, '角色 ' + id, id === 'temp' ? -1e12 : 0)
        }));
        const eventSaveData = fill(s.eventSaveData, EVENT_INIT, '事件', (v, id) =>
            map(EVENT_INIT[id], id, (def, k) => {
                const val = record(v, id)[k];
                return typeof def === 'boolean' ? flag(val, id + ' 完成状态') : num(val, id + ' 进度');
            }));
        return {
            schemaVersion: VERSION, currentScene, world: world(s.world, currentScene),
            boxSaveData: {bag: box(boxes.bag, 'bag'), scienceTable: box(boxes.scienceTable, 'scienceTable')},
            settings: {
                sort: flag(settings.sort === undefined ? false : settings.sort, '自动排序'),
                autoSave: flag(settings.autoSave === undefined ? true : settings.autoSave, '自动保存')
            },
            time: clock(s.time), season: idIn(s.season, W.seasons, '季节'),
            startSeason: idIn(s.startSeason, W.seasons, '初始季节'),
            maouLevel: integer(s.maouLevel, '魔王等级'), generation: integer(s.generation, '轮回次数'),
            maouKills: Math.max(s.maouLevel,integer(s.maouKills === undefined ? s.maouLevel : s.maouKills, '累计击败魔王次数')),
            skill: map(s.skill, '技能', (v, id) => {
                idIn(id, SKILL_DATA, '技能 ' + id);
                if (SKILL_DATA[id].one && typeof v === 'boolean') return v;
                return integer(v, id + ' 等级', 0, 1e7);
            }),
            playerState, currentEquip, eventSaveData,
            campSaveData: {choice: camp.choice, picked: flag(camp.picked, '阵营奖励')},
            coolDownSaveData: fill(s.coolDownSaveData, COOL_DOWN_INIT, '行动冷却', (v, k) => num(v, k + ' 冷却')),
            defaultWeapon: list(s.defaultWeapon, '常用武器', 2).map(id => {
                goods(id, '常用武器');
                check(ITEM_DATA[id].type === 'weapon', '常用武器类型不正确');
                return id;
            }),
            durableSaveData: fill(s.durableSaveData, DURABLE_INIT, '耐久度', (v, id) => num(v, id + ' 耐久消耗')),
            tradeSaveData: list(s.tradeSaveData, '商队', 512).map(v => ({
                trade: idIn(record(v, '商人').trade, TRADE_DATA, '商人'),
                time: num(v.time, '商人剩余时间')
            })),
            dungeonSaveData: dungeon(s.dungeonSaveData),
            placeSaveData: places(s.placeSaveData)
        };
    }
    function pack(state) {
        check(!state.isDueling && !keys(state.mstState || {}).length, '请先结束战斗或交易');
        check(state.currentScene === 'home' || state.currentScene === 'branch', '请在基地或地图上保存');
        const w = record(state.world, '世界');
        idIn(w.active, record(w.bases, '基地'), '当前基地');
        W.sync(state);
        return project(state);
    }
    function migrate(old, fresh) {
        const local = record(old.boxSaveData, '旧版物品栏');
        record(record(local.bag, '旧版背包').things, '旧版背包物品');
        const s = Object.assign({}, fresh, old, {
            currentScene: 'home', world: fresh.world,
            boxSaveData: Object.assign({}, fresh.boxSaveData)
        });
        // 只补缺失字段。空背包、已清空的散落物、零库存与失败的陷阱都是有效记录。
        function merge(v, defaults, label) {
            return Object.assign({}, defaults, record(v, label));
        }
        for (const field of ['time', 'playerState', 'campSaveData', 'currentEquip', 'dungeonSaveData', 'robberSaveData']) {
            s[field] = merge(s[field], fresh[field], field);
        }
        if (!has(old, 'season') || !has(old, 'startSeason')) {
            const names = ['spring', 'summer', 'autumn', 'winter'];
            const offset = Math.floor(clock(s.time).day / SEASON_CIRCLE) % 4;
            if (!has(old, 'startSeason') && has(old, 'season')) {
                s.startSeason = names[(names.indexOf(old.season) + 4 - offset) % 4];
            } else {
                s.season = names[(names.indexOf(s.startSeason) + offset) % 4];
            }
        }
        s.defaultWeapon = list(s.defaultWeapon, '常用武器', 2).map(v => v === null ? 'noWeapon' : v);
        s.tradeSaveData = list(s.tradeSaveData, '商队', 512).map(v => {
            const id = idIn(record(v, '商人').trade, TRADE_DATA, '商人');
            return Object.assign({time: TRADE_DATA[id].time}, v);
        });
        for (const id of ['bag', 'scienceTable', ...W.local]) {
            if (!has(local, id)) continue;
            const entry = merge(local[id], BOX_INIT[id], id);
            if (!has(local[id], 'things')) entry.things = {};
            s.boxSaveData[id] = entry;
        }
        if (!has(local.bag, 'size')) {
            const tech = record(s.boxSaveData.scienceTable.things, '科技');
            s.boxSaveData.bag.size = BAG_BASE_SIZE + keys(tech).filter(k =>
                tech[k] && has(SCIENCE_DATA, k) && ITEM_DATA[k].type === 'bagSizeBonus').length;
        }
        if (local.bigBox && !has(local.bigBox, 'size')) {
            const upgrades = record(s.boxSaveData.bigBoxUpdate.things, '仓库扩建');
            s.boxSaveData.bigBox.size = BIG_BOX_BASE_SIZE + 4 * keys(upgrades).filter(k => upgrades[k]).length;
        }
        s.buildingSaveData = fill(old.buildingSaveData, BUILDING_INIT, '旧版建筑', (v, id) => {
            const building = merge(v, BUILDING_INIT[id], id);
            if (!BUILDING_INIT[id].list) return building;
            const table = id === 'farm' ? CROP_DATA : id === 'alco' ? ALCO_DATA : TRAP_DATA;
            building.list = list(building.list, id + ' 任务', 128).map(entry => {
                const type = idIn(record(entry, id).type, table, id + ' 任务');
                if (id !== 'trap') return merge(entry, {timeMax: table[type].timeMax, timeNow: 0}, id);
                const trap = merge(entry, {succeed: !!entry.itemGet}, id);
                if (trap.succeed && !has(trap, 'itemAmount')) {
                    const loot = table[type].itemGet;
                    trap.itemAmount = loot[idIn(trap.itemGet, loot, '陷阱产物')];
                }
                return trap;
            });
            return building;
        });
        s.eventSaveData = fill(s.eventSaveData, EVENT_INIT, '事件', (v, id) => merge(v, EVENT_INIT[id], id));
        s.placeSaveData = fill(s.placeSaveData, PLACE_INIT, '地点', (v, id) => {
            const p = merge(v, {visited: false, things: {}}, id);
            for (const group of ['resource', 'mst']) {
                const defs = PLACE_INIT[id][group];
                if (!defs || !has(p, group)) continue;
                p[group] = fill(p[group], defs, id, (entry, k) => merge(entry, defs[k], k));
            }
            return p;
        });
        W.sync(s);
        return s;
    }
    function revealVisited(s) {
        // 从旧版的地点列表迁入网格时补出曾走过的步道，远处的已访问地点也能直接寻路。
        const start = s.world.pos, known = {};
        A.reveal(known, start.x, start.y, A.W + A.H);
        for (const id of keys(s.placeSaveData)) {
            if (!s.placeSaveData[id].visited || !A.sites[id]) continue;
            for (const cell of A.route(known, start, A.sites[id], 'walk').path) {
                A.reveal(s.world, cell.x, cell.y, 2);
            }
        }
    }
    function restore(data, fresh) {
        inspect(data);
        const legacy = !has(data, 'world') && !has(data, 'schemaVersion');
        check(legacy || data.schemaVersion === VERSION, '存档版本不受支持');
        record(data.playerState, '角色状态');
        record(data.time, '游戏时间');
        // fresh 由游戏本身创建。只继承它的界面初始值，不使用存档里的任何 UI 字段。
        const s = JSON.parse(JSON.stringify(fresh));
        const saved = project(legacy ? migrate(data, s) : data);
        delete saved.schemaVersion;
        Object.assign(s, saved);
        s.boxSaveData.register = clone(BOX_INIT.register);
        W.mount(s, s.world.active);
        if (legacy) revealVisited(s);
        return s;
    }

    global.ExpSave = {pack, parse, restore};
})(window);
