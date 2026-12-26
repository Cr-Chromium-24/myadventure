// 远征版 · 基地自动化。机器人只在游戏时间推进时工作，存档仅保存指令和进度。
(function (global) {
    'use strict';

    const CHARGE = 4;   // 一节电池支持的往返次数
    const CAPACITY = 8; // 一趟运输的最大件数
    const MAX_RESERVE = 999999;
    const MAX_ORDERS = 12;
    const MAX_SLOTS = 128;
    const EPSILON = 1e-9;
    const materials = new Set([
        'wood', 'bark', 'fruit', 'herb', 'wheat', 'part', 'water', 'flower', 'seed',
        'iron', 'saltpeter', 'carrot', 'hay', 'fertilizer', 'fish', 'veg',
        'stone', 'copperOre', 'crudeOil', 'scrap', 'frostResin', 'bellOre', 'dayBerry', 'starSand'
    ]);
    const tools = new Set(['ps', 'axe', 'pickaxe', 'shovel', 'hoe']);
    const denBoxResources = new Set(['town:gold', 'town:gem', 'goblinTown:ironStatue', 'goblinTown:woodStatue']);

    function lookup(table, id) {
        return table && Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null;
    }
    function warehouse(base) {
        if (!base || !base.buildings || !base.buildings.bigBox || !base.buildings.bigBox.own) return null;
        const box = base.boxes && base.boxes.bigBox;
        return box && box.things && box.size > 0 ? box : null;
    }
    function known(world, point) {
        return point && lookup(world.seen, ExpAtlas.key(point.x, point.y));
    }
    function goods(item) {
        // 仓库只运送真实物品，科技和建筑等级不能作为货物。
        const data = lookup(ITEM_DATA, item);
        return data && lookup(TYPE_DATA, data.type);
    }
    function quantity(value) {
        return Number.isSafeInteger(value) && value >= 0 && value <= 1e12;
    }
    function siteProblem(state, id) {
        const place = lookup(PLACE_DATA, id);
        const save = lookup(state.placeSaveData, id);
        if (!place || !place.resource || !save || !save.resource) return '这里没有可采集的资源';
        if (!save.visited || !known(state.world, lookup(ExpAtlas.sites, id))) return '请先探索并进入该地点';
        return ExpWorld.lockReason(state, id);
    }
    function deposits(state, id) {
        // 这四个资源点与手动采集同步解锁，机器人不会替玩家触发宝箱事件。
        const denBox = lookup(state.eventSaveData, 'denBox');
        const resources = PLACE_DATA[id].resource;
        const saved = state.placeSaveData[id].resource;
        const result = {};
        for (const key of Object.keys(resources)) {
            const source = resources[key];
            const stock = lookup(saved, key);
            const special = source.event === 'denBox' && denBox && denBox.experienced &&
                denBoxResources.has(id + ':' + key);
            if (!stock || source.requireEvent || source.science ||
                (!special && (source.event || /偷窃|掠夺|调查/.test(source.action))) ||
                Object.keys(source.require || {}).some(id => !tools.has(id))) continue;
            const products = Object.keys(source.things || {});
            // 例如墓碑同时产出金币和花朵，不可借采花之名自动盗墓。
            if (!products.every(item => goods(item) && (special ? item === key : materials.has(item)))) continue;
            for (const item of products) {
                const amount = Math.floor(source.things[item]);
                // 固定使用产量最高的资源点。旧底盘耗尽后，不自动拆掉留给采铁的车轴。
                if (amount > 0 && (!result[item] || amount > result[item].amount)) {
                    // 原 getMstCircle 在半数前递增、之后递减，前半段另有 0.1 增长。
                    // 总次数为奇数时，两侧的比例相同，向下取整的一边恢复更快。
                    const optimal = Math.floor(source.initAmount / 2);
                    result[item] = {stock, amount, time: source.timeNeed, optimal};
                }
            }
        }
        return result;
    }
    function orderOf(input) {
        const {target = '', item = '', stop = 'none', min = 0, limit = 0, reserve = 0, slots = 1} = input || {};
        const order = {target, item, stop, min, limit, reserve};
        if (target === 'farm' || target === 'alco' || target === 'trap') order.slots = slots;
        return order;
    }

    // 复制每一项，避免在配置界面编辑时改动正运行的任务。旧档只存一条路线。
    function orders(r) {
        if (Array.isArray(r.orders) && r.orders.length) return Array.from(r.orders, orderOf);
        if (!r.target && !r.item) return [];
        return [orderOf({target: r.target, item: r.item, reserve: r.type === 'hauler' ? r.reserve : 0})];
    }

    function targets(state, robot) {
        const world = state.world;
        if (robot.type === 'maker') return global.ExpFactory.targets(state, robot);
        if (robot.type === 'hauler') {
            return Object.keys(world.bases).filter(id =>
                id !== robot.home && warehouse(world.bases[id]) && known(world, world.bases[id]));
        }
        return Object.keys(ExpAtlas.sites).filter(id =>
            !siteProblem(state, id) && Object.keys(deposits(state, id)).length > 0);
    }
    function items(state, robot, target) {
        if (robot.type === 'maker') return global.ExpFactory.items(state, robot, target);
        if (robot.type === 'gatherer') {
            return siteProblem(state, target) ? [] : Object.keys(deposits(state, target));
        }
        const box = warehouse(lookup(state.world.bases, robot.home));
        if (!box) return [];
        // 支持提前订货：上游采集、制作和运输队列中的所有产物均可选择。
        const result = new Set(Object.keys(box.things));
        for (const other of state.world.robots) {
            for (const order of orders(other)) {
                const output = other.type === 'hauler' ? order.target : other.home;
                if (other !== robot && output !== robot.home) continue;
                if (other.type === 'maker') {
                    for (const id of global.ExpFactory.outputs(order.target, order.item)) result.add(id);
                } else result.add(order.item);
            }
        }
        return Array.from(result).filter(goods);
    }
    function add(state, type, homeKey) {
        const world = state.world;
        if (!['gatherer', 'hauler', 'maker'].includes(type) || !lookup(world.bases, homeKey)) return null;
        const robots = world.robots || (world.robots = []);
        const id = robots.reduce((n, r) => Number.isSafeInteger(r.id) ? Math.max(n, r.id) : n, 0) + 1;
        const robot = {
            id, type, home: homeKey, target: '', item: '', enabled: false,
            elapsed: 0, charge: 0, total: 0, trips: 0
        };
        if (type === 'hauler') robot.reserve = 0;
        robots.push(robot);
        return robot;
    }

    // 游戏内探索与铺路只会增添格子。读档或整体编辑会替换地图对象。
    // 同一轮结算的所有订单共用时长表。交货时只重新检查库存，不重复寻路。
    const routeCache = new WeakMap();
    function travelTime(world, from, to, batch) {
        const a = ExpAtlas.key(from.x, from.y), b = ExpAtlas.key(to.x, to.y);
        if (a === b) return 0;
        if (!batch.times) {
            const {seen, roads, rails} = world;
            const size = [seen, roads, rails].map(map => Object.keys(map || {}).length).join('/');
            let saved = routeCache.get(world);
            if (!saved || saved.seen !== seen || saved.roads !== roads || saved.rails !== rails || saved.size !== size) {
                saved = {seen, roads, rails, size, times: new Map()};
                routeCache.set(world, saved);
            }
            batch.times = saved.times;
        }
        const pair = a < b ? a + '/' + b : b + '/' + a;
        if (!batch.times.has(pair)) {
            const ground = ExpAtlas.route(world, from, to, 'walk', 1);
            const rail = lookup(world.rails, a) && lookup(world.rails, b) && ExpAtlas.route(world, from, to, 'train', 1);
            batch.times.set(pair, ground ? (rail ? Math.min(ground.hours, rail.hours * 3) : ground.hours) : Infinity);
        }
        return batch.times.get(pair);
    }

    function validCount(n) {
        return Number.isInteger(n) && n >= 0 && n <= MAX_RESERVE;
    }

    // 固定条件在生成任务时检查，临时缺料、达到库存上限等在每次调度时动态检查。
    function plan(state, robot, order, batch) {
        const {target, item, stop, min, limit, reserve} = order;
        const world = state.world, home = lookup(world.bases, robot.home);
        const source = warehouse(home);
        if (!source) return {reason: '请先在出发基地建造大箱子'};
        if (!target || !item) return {reason: '待分配任务'};
        if (typeof target !== 'string' || typeof item !== 'string' ||
            (robot.type !== 'maker' && !goods(item))) return {reason: '地点或物品无效'};
        if (!validCount(limit)) return {reason: '库存上限须为 0 到 ' + MAX_RESERVE + ' 的整数'};
        if (!validCount(reserve) || (robot.type !== 'hauler' && reserve)) return {reason: '运输保留量须为 0 到 ' + MAX_RESERVE + ' 的整数'};
        if (!['none', 'optimal', 'leave'].includes(stop) || !validCount(min) ||
            (robot.type !== 'gatherer' && (stop !== 'none' || min))) return {reason: '采集停止条件无效'};
        if (!Number.isFinite(robot.elapsed) || robot.elapsed < 0 ||
            !Number.isInteger(robot.charge) || robot.charge < 0 || robot.charge > CHARGE) {
            return {reason: '进度或电量异常，请检查存档'};
        }
        let point, destination, node;
        if (robot.type === 'maker') {
            if (!global.ExpFactory || !global.ExpFactory.valid(target, item)) return {reason: '无效的工作台或配方'};
            if (target === 'power' && limit === 1) return {reason: '电池按整批生产，请将上限设为至少 2 节'};
            if (order.slots !== undefined && (!Number.isInteger(order.slots) || order.slots < 0 || order.slots > MAX_SLOTS)) {
                return {reason: '使用栏位须为 0 到 ' + MAX_SLOTS + ' 的整数'};
            }
            return {maker: true};
        } else if (robot.type === 'gatherer') {
            const reason = siteProblem(state, target);
            if (reason) return {reason};
            node = lookup(deposits(state, target), item);
            if (!node) return {reason: '该地点无法自动采集此物品'};
            destination = source;
            point = ExpAtlas.sites[target];
        } else if (robot.type === 'hauler') {
            point = lookup(world.bases, target);
            destination = warehouse(point);
            if (!destination) return {reason: '目的基地需要大箱子'};
            if (target === robot.home || destination.things === source.things) return {reason: '请选择另一座基地'};
        } else {
            return {reason: '机器人型号无效'};
        }
        if (!known(world, home) || !known(world, point)) return {reason: '路线尚未探索'};
        const travel = travelTime(world, home, point, batch);
        if (!Number.isFinite(travel)) return {reason: '路线尚未连通'};
        return {source, destination, node, hours: 1 + 2 * travel + (node ? 1.5 * node.time : 0)};
    }

    function prepare(state, robot, list, batch = {}) {
        return list.map((order, index) => ({
            state, robot, order, index, ...plan(state, robot, order, batch)
        }));
    }

    function powerSource(task) {
        const base = task.state.world.bases[task.robot.home];
        return base && base.grid ? global.ExpGrid.quote(base) : '';
    }
    // 电网只负责本次动作，保留机身内尚未用尽的电池。
    function worker(robot, grid) {
        return grid ? {home:robot.home, charge:1} : robot;
    }
    function inspect(task) {
        const {state, robot, order, source, destination, node} = task;
        const info = {reason: task.reason || '', hours: task.hours || 0, amount: 0,
            stock: 0, remaining: 0, optimal: 0, minimum: 0};
        if (task.reason) return info;
        const grid = powerSource(task);
        if (task.maker) return Object.assign(info, global.ExpFactory.describe(state, worker(robot,grid), order));
        const fail = reason => { info.reason = reason; return info; };
        const {item, stop, min, limit, reserve} = order;
        const recharge = !grid && robot.charge === 0;
        const batteries = source.things.battery || 0;
        info.stock = destination.things[item] || 0;
        if (node) {
            info.amount = node.amount;
            info.remaining = node.stock.amount;
            info.optimal = node.optimal;
            info.minimum = stop === 'optimal' ? node.optimal : stop === 'leave' ? min : 0;
        }
        if (!quantity(info.stock)) return fail('收货数量异常，请检查存档');
        if (limit && info.stock >= limit) return fail('已达库存上限');
        if (recharge && (!quantity(batteries) || batteries < 1)) return fail('出发基地的大箱子缺电池');
        if (node) {
            if (!quantity(info.remaining) || info.remaining < 1) return fail('资源耗尽，等待自然恢复');
            if (info.remaining <= info.minimum) return fail('保留 ' + info.minimum + ' 次，等待资源恢复');
            if (limit && info.stock + info.amount > limit) return fail('整批采集将超出库存上限');
        } else {
            const stock = source.things[item] || 0;
            if (!quantity(stock)) return fail('出货数量异常，请检查存档');
            const power = (recharge && item === 'battery') || (grid === 'fuel' && item === 'fuel') ? 1 : 0;
            const surplus = Math.floor(stock) - reserve - power;
            if (surplus < 1) {
                const keep = reserve ? '保留 ' + reserve + ' 件，' : '';
                const energy = power ? (item === 'fuel' ? '另需 1 份燃油发电，' : '另需 1 节供电，') : '';
                return fail(keep + energy + '等待补货');
            }
            info.amount = Math.min(CAPACITY, surplus, limit ? limit - info.stock : CAPACITY);
        }
        if (info.stock + info.amount > 1e12) return fail('收货数量异常，请检查存档');
        const freesSlot = source === destination &&
            ((recharge && batteries === 1) || (grid === 'fuel' && source.things.fuel === 1));
        if (!info.stock && !freesSlot && Object.keys(destination.things).length >= destination.size) {
            return fail(node ? '出发基地的大箱子已满' : '目的基地的大箱子已满');
        }
        return info;
    }

    function describe(state, robot, raw) {
        return inspect(prepare(state, robot, [orderOf(raw)])[0]);
    }

    // 按每件耗时选择已探访的补给点。小批次轮换，避免第一种材料占满首节电池。
    function supplyOrders(state, robot, type = 'battery') {
        if (robot.type !== 'gatherer') return [];
        const needed = type === 'fuel' ? ['crudeOil','wood'] : ['scrap','copperOre','saltpeter'];
        const choices = {}, batch = {};
        for (const target of targets(state, robot)) {
            for (const item of items(state, robot, target)) {
                if (!needed.includes(item)) continue;
                const order = orderOf({target, item, stop:'optimal'});
                const task = plan(state, robot, order, batch);
                if (task.reason) continue;
                const {amount, stock, optimal} = task.node;
                const cost = task.hours / amount + (stock.amount <= optimal ? 1000 : 0);
                if (!choices[item] || cost < choices[item].cost) {
                    order.limit = amount + Math.max(amount, 2) - 1;
                    choices[item] = {cost, order};
                }
            }
        }
        return needed.filter(k => choices[k]).map(k => choices[k].order);
    }

    function sameRoute(robot, task) {
        return robot.target === task.order.target && robot.item === task.order.item &&
            (robot.index === undefined ? 0 : robot.index) === task.index;
    }

    // 已出发的订单优先跑完一趟。若它途中受阻，可换到另一条路线，但不能转移进度。
    function select(robot, tasks) {
        const current = tasks[robot.index || 0];
        const ongoing = current && sameRoute(robot, current) && (robot.elapsed > 0 || !robot.enabled);
        // 电量告急时在上一批结束后优先维护，不截断已投入的工时。
        if (robot.enabled && !ongoing && robot.type === 'maker') {
            const power = tasks.find(t => t.order.target === 'power');
            if (power) {
                const supply = inspect(power);
                if (!supply.reason && supply.stock <= 2) return {task:power, info:supply};
            }
        }
        let first = ongoing ? current : tasks[0];
        let info = inspect(first);
        // 本趟动作已被成熟或手动收获打断，新动作须从队首重新排队。
        if (robot.enabled && first !== tasks[0] && info.kind && robot.kind !== info.kind) {
            first = tasks[0];
            info = inspect(first);
        }
        if (!info.reason || !robot.enabled) return {task: first, info};
        for (const task of tasks) {
            if (task === first) continue;
            const next = inspect(task);
            if (!next.reason) return {task, info: next};
        }
        return {task: first, info};
    }
    function assign(robot, {task, info}) {
        const same = sameRoute(robot, task);
        // 缺仓库等临时故障可能无法识别动作。仅保留原订单原动作的进度。
        const kind = info.kind || (same && info.reason ? robot.kind : undefined);
        if (!same || robot.kind !== kind) robot.elapsed = 0;
        if (kind) robot.kind = kind;
        else if (robot.kind !== undefined) delete robot.kind;
        if (robot.orders) robot.index = task.index;
        robot.target = task.order.target;
        robot.item = task.order.item;
        if (robot.type === 'hauler') robot.reserve = task.order.reserve;
    }

    function configureOrders(state, robot, input) {
        if (!Array.isArray(input) || !input.length || input.length > MAX_ORDERS) {
            return '请配置 1 到 ' + MAX_ORDERS + ' 条指令';
        }
        const list = Array.from(input, orderOf);
        const tasks = prepare(state, robot, list);
        for (const task of tasks) {
            if (task.reason) return '第 ' + (task.index + 1) + ' 项：' + task.reason;
        }
        const old = orders(robot);
        const same = old.length === list.length && old.every((o, i) => o.target === list[i].target && o.item === list[i].item);
        if (!same) robot.enabled = true;
        robot.orders = list;
        assign(robot, select(robot, tasks));
        return '';
    }

    // 兼容旧版直接指定单条路线的调用和存档。
    function configure(state, robot, target, item, reserve) {
        const keep = reserve === undefined ? robot.reserve : reserve;
        const cmd = orderOf({target, item, reserve: robot.type === 'hauler' ? keep : 0});
        const task = prepare(state, robot, [cmd])[0];
        if (task.reason) return task.reason;
        const reroute = !sameRoute(robot, task);
        if (reroute || robot.type !== 'hauler' || reserve === undefined) robot.enabled = true;
        assign(robot, {task, info: inspect(task)});
        delete robot.orders;
        delete robot.index;
        return '';
    }
    function setEnabled(state, robot, enabled) {
        if (enabled) {
            const tasks = prepare(state, robot, orders(robot));
            if (!tasks.length) return '待分配任务';
            if (tasks.every(t => t.reason)) return tasks[0].reason;
            robot.enabled = true;
            assign(robot, select(robot, tasks));
        } else robot.enabled = false;
        return '';
    }

    function take(box, item, amount) {
        box.things[item] -= amount;
        if (box.things[item] === 0) delete box.things[item];
    }

    // 同时到达的机器人依次重验库存与上限。工坊自行扣除原料和电池，此处只做一次统计。
    function deliver(task, kind) {
        const {state, robot, order, source, destination, node} = task;
        robot.elapsed = 0;
        let amount;
        const grid = powerSource(task), base = state.world.bases[robot.home];
        if (task.maker) {
            amount = global.ExpFactory.deliver(state, worker(robot,grid), order, kind);
            if (!amount) return;
            if (grid) global.ExpGrid.draw(base);
        } else {
            const cargo = inspect(task);
            if (cargo.reason) return;
            amount = cargo.amount;
            if (grid) {
                if (!global.ExpGrid.draw(base)) return;
            } else {
                if (!robot.charge) {
                    take(source, 'battery', 1);
                    robot.charge = CHARGE;
                }
                robot.charge--;
            }
            if (node) node.stock.amount--;
            else take(source, order.item, amount);
            destination.things[order.item] = cargo.stock + amount;
        }
        // 播种、投料、放置诱饵等开工动作消耗一趟电量，但此时还没有产物。
        if (amount > 0) robot.total += amount;
        robot.trips++;
    }

    function status(state, robot) {
        const tasks = prepare(state, robot, orders(robot));
        if (!tasks.length) {
            return {label: '待分配任务', reason: '待分配任务', running: false,
                index: -1, target: '', item: '', hours: 0, amount: 0, progress: 0};
        }
        const {task, info} = select(robot, tasks);
        const reason = !robot.enabled ? '已暂停' : info.reason;
        const active = {gatherer: '采集中', hauler: '运输中', maker: '制作中'};
        return {
            label: reason || info.action || active[robot.type],
            reason, running: !!robot.enabled && !reason,
            index: task.index, target: task.order.target, item: task.order.item,
            hours: info.hours,
            ...(info.kind ? {kind: info.kind, action: info.action, detail: info.detail} : {}),
            progress: info.hours && sameRoute(robot, task) && robot.kind === info.kind ?
                Math.min(1, robot.elapsed / info.hours) : 0,
            amount: info.reason ? 0 : info.amount
        };
    }

    function tick(state, hours, clock) {
        if (!Number.isFinite(hours) || hours <= 0 || !state.world) return;
        const batch = {};
        const queues = (state.world.robots || []).filter(r => r.enabled).map(r => ({
            robot: r, tasks: prepare(state, r, orders(r), batch)
        }));
        if (!queues.length) {
            if (clock) clock.advance(hours);
            return;
        }
        // 所有机器与生产设施共用一条时间线。即使机器人都在等待，成熟也会重新触发调度。
        while (true) {
            const active = [];
            let step = hours;
            for (const {robot, tasks} of queues) {
                if (!tasks.length) continue;
                const selected = select(robot, tasks);
                assign(robot, selected);
                const {task, info} = selected;
                if (info.reason || !Number.isFinite(info.hours) || info.hours <= 0) continue;
                active.push({task, duration: info.hours, kind: info.kind});
                step = Math.min(step, Math.max(0, info.hours - robot.elapsed));
            }
            if (hours <= EPSILON) {
                if (clock && hours > 0) clock.advance(hours);
                break;
            }
            const next = clock ? clock.next() : Infinity;
            const maturity = next > 0 ? Math.max(EPSILON, next) : Infinity;
            step = Math.min(step, maturity);
            hours -= step;
            // 先让原有作物成熟，再按刚才规划的动作交付，不能把播种工时当成收获工时。
            if (clock && step > 0) clock.advance(step);
            let completed = false;
            for (const {task, duration, kind} of active) {
                task.robot.elapsed += step;
                if (task.robot.elapsed + EPSILON >= duration) {
                    deliver(task, kind);
                    completed = true;
                }
            }
            if (!completed && step < maturity) break;
        }
    }

    global.ExpRobots = {CHARGE, CAPACITY, MAX_RESERVE, MAX_ORDERS, MAX_SLOTS, add, targets, items,
        configure, configureOrders, orders, describe, supplyOrders, setEnabled, status, tick};
})(window);
