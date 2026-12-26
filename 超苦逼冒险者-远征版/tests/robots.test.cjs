// Run with node tests/robots.test.cjs. The game itself has no Node dependency.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const game = vm.createContext({React: {}, jQuery: {}});
game.window = game;
for (const name of [
    'lib', 'data_item', 'data_studio', 'data_event', 'data_place', 'data_mst', 'data_dungeon',
    'expedition-data', 'expedition-snow', 'data', 'expedition-atlas', 'expedition-factory', 'expedition-robots'
]) {
    const file = path.join(__dirname, '../src', name + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), game, {filename: name});
}
game.ExpWorld = {lockReason: (s, id) => s.locked === id ? '地点封锁' : ''};
const {ExpRobots: bots, ExpAtlas: atlas} = game;
const A = '30,24', B = '34,24', C = '37,24';
const place = p => atlas.key(p.x, p.y);
const box = (s, key = A) => s.world.bases[key].boxes.bigBox;
const stock = (s, key) => box(s, key).things;
function fixture() {
    const world = {bases: {}, seen: {}, roads: {}, rails: {}, robots: []};
    atlas.reveal(world, 30, 24, 64);
    const state = {world, placeSaveData: structuredClone(game.PLACE_INIT)};
    for (const key of [A, B, C]) {
        const [x, y] = key.split(',').map(Number);
        world.bases[key] = {
            x, y, name: key, buildings: {bigBox: {own: true}},
            boxes: {bigBox: {size: 16, things: {battery: 1}}}
        };
    }
    for (const site of Object.values(state.placeSaveData)) site.visited = true;
    return state;
}
function robot(s, target, item, home = A) {
    const r = bots.add(s, target.includes(',') ? 'hauler' : 'gatherer', home);
    assert.equal(bots.configure(s, r, target, item), '');
    return r;
}
const cycle = (s, r) => bots.status(s, r).hours;

test('只开放已探索、已进入、未封锁、允许自动采集的原版和新增资源', () => {
    const s = fixture(), r = bots.add(s, 'gatherer', A);
    assert.equal(r.enabled, false);
    assert.ok(bots.setEnabled(s, r, true));
    s.placeSaveData.forest.visited = false;
    delete s.world.seen[place(atlas.sites.river)];
    s.locked = 'mine';
    for (const id of ['forest', 'river', 'mine', 'robberPlace', 'grave', 'ice', 'fire', 'dunguen']) {
        assert.ok(!bots.targets(s, r).includes(id), id);
    }
    for (const [target, item] of [['scrapyard', 'scrap'], ['oilField', 'crudeOil'],
        ['copperRidge', 'copperOre'], ['orchard', 'fruit'], ['town', 'part'], ['rootwood','frostResin'],
        ['brassPit','bellOre'], ['dayGarden','dayBerry'], ['bellFerry','starSand'], ['platformZero','starSand']]) {
        assert.ok(bots.items(s, r, target).includes(item), target);
    }
    for (const [target, item] of [['town', 'gem'], ['town', 'gold'], ['mine', 'iron'],
        ['goblinTown', 'woodStatue'], ['forest', 'wood'], ['river', 'water'], ['grave', 'flower'],
        ['__proto__', 'fruit'], ['orchard', 'constructor']]) assert.ok(bots.configure(s, r, target, item));
    assert.equal(r.enabled, false);
    assert.deepEqual(Object.keys(stock(s)), ['battery']);
});

test('恶魔的宝箱解锁两地四种采集目标，按上限换单并实际扣减资源', () => {
    const s = fixture(), r = bots.add(s, 'gatherer', A);
    const jobs = [['town','gem',10],['town','gold',10],['goblinTown','ironStatue',5],['goblinTown','woodStatue',5]]
        .map(([target,item,limit]) => ({target,item,limit,stop:'optimal'}));
    s.eventSaveData = {denBox:{experienced:false}};
    for (const o of jobs) assert(!bots.items(s,r,o.target).includes(o.item));
    s.eventSaveData.denBox.experienced = true;
    for (const o of jobs) assert(bots.items(s,r,o.target).includes(o.item));
    assert(!bots.items(s,r,'mine').includes('gem'));
    assert.equal(bots.configureOrders(s,r,jobs),'');
    bots.tick(s, jobs.reduce((sum,o) => sum + bots.describe(s,r,o).hours,0));
    assert.equal(r.trips,4);
    for (const {target,item,limit} of jobs) {
        assert.equal(stock(s)[item],limit);
        assert.equal(s.placeSaveData[target].resource[item].amount,game.PLACE_DATA[target].resource[item].initAmount-1);
    }
});

test('消耗真实资源和电池并自动待机，保留每日刷新计数', () => {
    const s = fixture(), r = robot(s, 'forest', 'wood'), tree = s.placeSaveData.forest.resource.tree;
    const h = cycle(s, r);
    tree.count = 0.7;
    bots.tick(s, 5 * h);
    assert.equal(r.trips, 4);
    assert.equal(r.total, 20);
    assert.equal(tree.amount, 26);
    assert.equal(tree.count, 0.7);
    assert.deepEqual(stock(s), {wood: 20});
    assert.match(bots.status(s, r).reason, /电池/);
    stock(s).battery = 1;
    tree.amount = 1;
    bots.tick(s, 2 * h);
    assert.equal(tree.amount, 0);
    assert.equal(r.charge, 3);
    assert.match(bots.status(s, r).reason, /资源耗尽/);
    tree.amount++;
    bots.tick(s, h);
    assert.equal(r.total, 30);
    assert.equal(r.charge, 2);
});

test('暂停、读档和临时封锁都保留进度，改派才清零', () => {
    const s = fixture(), r = robot(s, 'forest', 'wood'), h = cycle(s, r);
    bots.tick(s, h / 2);
    assert.equal(bots.setEnabled(s, r, false), '');
    bots.tick(s, 50);
    assert.equal(bots.status(s, r).progress, 0.5);
    const loaded = JSON.parse(JSON.stringify(s)), restored = loaded.world.robots[0];
    assert.equal(bots.setEnabled(loaded, restored, true), '');
    loaded.locked = 'forest';
    bots.tick(loaded, 30);
    assert.equal(bots.status(loaded, restored).reason, '地点封锁');
    loaded.locked = '';
    bots.tick(loaded, h);
    assert.equal(restored.total, 5);
    assert.equal(bots.configure(loaded, restored, 'forest', 'wood'), '');
    assert.ok(Math.abs(restored.elapsed - h / 2) < 1e-8);
    assert.equal(bots.configure(loaded, restored, 'forest', 'herb'), '');
    assert.equal(restored.elapsed, 0);
    assert.equal(restored.charge, 3);
});

test('多台同时争抢最后一份资源或一节电池不会超采或透支', () => {
    for (const quantity of [1, 100]) {
        const s = fixture(), tree = s.placeSaveData.forest.resource.tree;
        tree.amount = quantity;
        stock(s).battery = quantity === 1 ? 2 : 1;
        const a = robot(s, 'forest', 'wood'), b = robot(s, 'forest', 'wood');
        bots.tick(s, cycle(s, a) * 2);
        const trips = Math.min(quantity, 2);
        assert.equal(tree.amount, quantity - trips);
        assert.equal(stock(s).wood, 5 * trips);
        assert.equal(a.total + b.total, 5 * trips);
        assert.equal(stock(s).battery || 0, quantity === 1 ? 1 : 0);
    }
});

test('只在完整交货后扣款，箱满时停机，但相同物品可合并', () => {
    const s = fixture(), r = robot(s, B, 'iron'), h = cycle(s, r);
    stock(s).iron = 11;
    assert.ok(bots.configure(s, r, A, 'iron'));
    assert.equal(r.target, B);
    bots.tick(s, h / 2);
    box(s, B).size = 1;
    bots.tick(s, h);
    assert.equal(r.elapsed, h / 2);
    assert.deepEqual(stock(s), {iron: 11, battery: 1});
    assert.match(bots.status(s, r).reason, /已满/);
    box(s, B).things = {iron: 3};
    bots.tick(s, h / 2);
    assert.equal(stock(s, B).iron, 11);
    assert.deepEqual(stock(s), {iron: 3});
    bots.tick(s, h);
    assert.equal(stock(s, B).iron, 14);
    assert.deepEqual(stock(s), {});
    assert.match(bots.status(s, r).reason, /补货/);
});

test('发运电池必须留出本轮用电，采集可用刚消耗的电池槽位', () => {
    const s = fixture(), r = robot(s, B, 'battery'), h = cycle(s, r);
    bots.tick(s, 2 * h);
    assert.equal(stock(s).battery, 1);
    assert.equal(r.trips, 0);
    stock(s).battery = 9;
    bots.tick(s, h);
    assert.equal(r.total, 8);
    assert.equal(stock(s, B).battery, 9);
    assert.deepEqual(stock(s), {});
    box(s, C).size = 1;
    const g = robot(s, 'mine', 'iron', C);
    bots.tick(s, cycle(s, g));
    assert.deepEqual(stock(s, C), {iron: 5});
});

test('采集和多段运输共享时间线，一次长睡眠与分步推进的结果一致', () => {
    const s = fixture();
    stock(s).battery = 2;
    const g = robot(s, 'forest', 'wood');
    const t = bots.add(s, 'hauler', A);
    assert.ok(bots.items(s, t, B).includes('wood'));
    assert.equal(bots.configure(s, t, B, 'wood'), '');
    const relay = robot(s, C, 'wood', B);
    const first = cycle(s, g) + cycle(s, t) + cycle(s, relay);
    const stepped = structuredClone(s);
    bots.tick(s, first - 0.01);
    assert.equal(stock(s, C).wood, undefined);
    bots.tick(s, 0.01);
    assert.equal(stock(s, C).wood, 5);
    bots.tick(s, 36 - first);
    for (let i = 0; i < 360; i++) bots.tick(stepped, 0.1);
    assert.deepEqual(structuredClone(s), stepped);
    assert.equal([A, B, C].reduce((n, id) => n + (stock(s, id).wood || 0), 0), g.total);
});

test('迷雾阻断任务，连续公路和铁路缩短工时，拆除仓库则停止工作', () => {
    const s = fixture(), r = robot(s, B, 'water');
    stock(s).water = 10;
    const normal = cycle(s, r);
    for (let x = 30; x <= 34; x++) s.world.roads[atlas.key(x, 24)] = true;
    const road = cycle(s, r);
    assert.ok(normal > road);
    s.world.rails = {...s.world.roads};
    assert.ok(road > cycle(s, r));
    s.world.seen = {[A]: true, [B]: true};
    bots.tick(s, normal * 2);
    assert.match(bots.status(s, r).reason, /未连通/);
    assert.equal(r.trips, 0);
    atlas.reveal(s.world, 30, 24, 10);
    s.world.bases[B].buildings.bigBox.own = false;
    assert.ok(!bots.targets(s, r).includes(B));
    bots.tick(s, normal * 2);
    assert.equal(r.trips, 0);
});

test('旧底盘耗尽时保留车轴给采铁机器人，避免误拆其他矿点', () => {
    const s = fixture();
    const resources = s.placeSaveData.scrapyard.resource;
    const original = resources.axle.amount;
    resources.chassis.amount = 1;
    const r = robot(s, 'scrapyard', 'scrap');
    bots.tick(s, cycle(s, r) * 2);
    bots.tick(s, cycle(s, r));
    assert.equal(resources.chassis.amount, 0);
    assert.equal(resources.axle.amount, original);
    assert.equal(r.total, 4);
    assert.equal(bots.configure(s, r, 'scrapyard', 'iron'), '');
    bots.tick(s, cycle(s, r));
    assert.equal(resources.axle.amount, original - 1);
    assert.equal(stock(s).iron, 3);
});

test('开发者修改的异常数量和进度不影响其他机器，也不会溢出或增发货物', () => {
    const s = fixture();
    const bad = robot(s, 'forest', 'wood');
    const overflow = robot(s, C, 'stone', B);
    const ok = robot(s, 'mine', 'iron');
    bad.elapsed = 'broken';
    stock(s, B).stone = 5;
    stock(s, C).stone = Number.MAX_SAFE_INTEGER;
    bots.tick(s, cycle(s, ok));
    assert.equal(ok.total, 5);
    assert.match(bots.status(s, bad).reason, /异常/);
    assert.match(bots.status(s, overflow).reason, /异常/);
    assert.deepEqual(stock(s, B), {battery: 1, stone: 5});
    assert.equal(stock(s, C).stone, Number.MAX_SAFE_INTEGER);
});

test('运输保留量默认为零，兼容旧档，留存值无效时拒绝整次改派', () => {
    const s = fixture(), r = robot(s, B, 'iron');
    assert.equal(r.reserve, 0);
    assert.equal(bots.MAX_RESERVE, 999999);
    assert.equal(Object.hasOwn(bots.add(s, 'gatherer', A), 'reserve'), false);
    delete r.reserve; // 模拟升级前的机器人记录
    stock(s).iron = 3;
    bots.tick(s, cycle(s, r));
    assert.equal(stock(s, B).iron, 3);
    assert.equal(stock(s).iron, undefined);
    stock(s).iron = 1000000;
    assert.equal(bots.configure(s, r, B, 'iron', 999999), '');
    assert.equal(bots.status(s, r).amount, 1);
    bots.tick(s, cycle(s, r) / 2);
    const before = JSON.stringify(s);
    for (const invalid of [-1, 0.5, 1000000, Infinity, NaN, null, '5', true]) {
        assert.match(bots.configure(s, r, C, 'wood', invalid), /保留量/);
        assert.equal(JSON.stringify(s), before);
    }
    assert.equal(bots.configure(s, r, C, 'iron'), '');
    assert.equal(r.reserve, 999999);
    r.reserve = -1;
    assert.match(bots.status(s, r).reason, /保留量/);
    bots.tick(s, 100);
    assert.equal(stock(s, C).iron, undefined);
    assert.equal(bots.configure(s, r, C, 'iron', 0), '');
    assert.equal(bots.status(s, r).amount, bots.CAPACITY);
});

test('保留量限制每次实际发运，只运余量，下一批产出到库后自动恢复', () => {
    const s = fixture();
    stock(s).battery = 2;
    const gather = robot(s, 'forest', 'wood'), haul = bots.add(s, 'hauler', A);
    assert.equal(bots.configure(s, haul, B, 'wood', 5), '');
    const g = cycle(s, gather), h = cycle(s, haul);
    bots.tick(s, g);
    assert.equal(stock(s).wood, 5);
    assert.match(bots.status(s, haul).label, /保留 5 件.*补货/);
    assert.equal(haul.enabled, true);
    assert.equal(haul.elapsed, 0);
    assert.equal(stock(s).battery, 1);
    bots.tick(s, g);
    assert.equal(bots.status(s, haul).amount, 5);
    bots.tick(s, h);
    assert.equal(stock(s, B).wood, 5);
    assert.equal(stock(s).wood, 5);
    assert.equal(haul.charge, 3);
    assert.equal(gather.total, 10);
});

test('发运电池时分别扣除动力与留存，已有电量的三趟无需额外扣电', () => {
    const s = fixture(), r = bots.add(s, 'hauler', A);
    stock(s).battery = 4;
    assert.equal(bots.configure(s, r, B, 'battery', 3), '');
    const h = cycle(s, r);
    assert.match(bots.status(s, r).label, /保留 3 件.*供电/);
    bots.tick(s, h * 2);
    assert.equal(stock(s).battery, 4);
    assert.equal(r.trips, 0);
    for (let trip = 1; trip <= 4; trip++) {
        stock(s).battery++;
        assert.equal(bots.status(s, r).amount, 1);
        bots.tick(s, h);
        assert.equal(stock(s).battery, 3);
        assert.equal(stock(s, B).battery, 1 + trip);
        assert.equal(r.charge, 4 - trip);
    }
    stock(s).battery++;
    bots.tick(s, h);
    assert.equal(r.trips, 4);
    stock(s).battery += 8;
    bots.tick(s, h);
    assert.equal(r.total, 12);
    assert.equal(stock(s).battery, 3);
    assert.equal(stock(s, B).battery, 13);
});

test('途中调整留存、暂停读档和改道都不会提前入库或重复计费', () => {
    const s = fixture(), r = robot(s, B, 'stone'), h = cycle(s, r);
    stock(s).stone = 10;
    bots.tick(s, h / 2);
    assert.equal(bots.configure(s, r, B, 'stone', 10), '');
    bots.tick(s, h * 3);
    assert.equal(r.elapsed, h / 2);
    assert.equal(bots.setEnabled(s, r, false), '');
    assert.equal(bots.configure(s, r, B, 'stone', 7), '');
    assert.equal(r.enabled, false);
    const saved = JSON.parse(JSON.stringify(s)), loaded = saved.world.robots[0];
    bots.tick(saved, 50);
    assert.deepEqual(stock(saved), {stone: 10, battery: 1});
    assert.equal(bots.setEnabled(saved, loaded, true), '');
    bots.tick(saved, h / 2);
    assert.deepEqual(stock(saved), {stone: 7});
    assert.equal(stock(saved, B).stone, 3);
    assert.equal(loaded.charge, 3);
    stock(saved).stone += 4;
    bots.tick(saved, h * 0.9);
    assert.equal(bots.configure(saved, loaded, C, 'stone', 8), '');
    assert.equal(loaded.elapsed, 0);
    assert.equal(loaded.charge, 3);
    const next = cycle(saved, loaded);
    bots.tick(saved, next / 2);
    assert.equal(stock(saved, C).stone, undefined);
    assert.equal(bots.configure(saved, loaded, C, 'stone', 8), '');
    bots.tick(saved, next / 2);
    assert.equal(stock(saved, C).stone, 3);
    assert.equal(stock(saved, B).stone, 3);
    assert.equal(stock(saved).stone, 8);
    assert.equal(loaded.total, 6);
    assert.equal(loaded.charge, 2);
});

test('同批运输机器人依次核对剩余库存，不重复搬走保留的物资', () => {
    const s = fixture();
    Object.assign(stock(s), {battery: 2, scrap: 15});
    const fleet = [robot(s, B, 'scrap'), robot(s, B, 'scrap')];
    for (const r of fleet) assert.equal(bots.configure(s, r, B, 'scrap', 5), '');
    bots.tick(s, cycle(s, fleet[0]) * 3);
    assert.deepEqual(stock(s), {scrap: 5});
    assert.equal(stock(s, B).scrap, 10);
    assert.deepEqual(fleet.map(r => r.total).sort(), [2, 8]);
    assert.ok(fleet.every(r => r.trips === 1 && !bots.status(s, r).running));
});

const order = (target, item, options) => ({target, item, ...options});
function queue(s, type, list, home = A) {
    const r = bots.add(s, type, home);
    assert.equal(bots.configureOrders(s, r, list), '');
    return r;
}

test('旧单目标中途升级为多条指令，保留行程，草稿和非法指令均不污染运行状态', () => {
    const s = fixture(), r = robot(s, 'forest', 'wood'), h = cycle(s, r);
    bots.tick(s, h / 2);
    const draft = bots.orders(r);
    assert.deepEqual(structuredClone(draft), [
        {target: 'forest', item: 'wood', stop: 'none', min: 0, limit: 0, reserve: 0}
    ]);
    draft[0].stop = 'optimal';
    draft.push(order('river', 'water'));
    assert.equal(bots.configureOrders(s, r, draft), '');
    draft[1].target = 'mine';
    bots.orders(r)[0].min = 20;
    assert.equal(r.orders[1].target, 'river');
    assert.equal(r.orders[0].min, 0);
    assert.equal(r.elapsed, h / 2);
    const before = JSON.stringify(s);
    for (const bad of [[], Array(13).fill(r.orders[0]), [r.orders[0], null],
        [order('forest', 'wood', {stop: 'bad'})], [order('forest', 'wood', {min: 1.5})],
        [order('forest', 'wood', {limit: -1})], [order('forest', 'wood', {limit: 1000000})],
        [r.orders[0], order('town', 'gold')]]) {
        assert.ok(bots.configureOrders(s, r, bad));
        assert.equal(JSON.stringify(s), before);
    }
    const loaded = JSON.parse(before), restored = loaded.world.robots[0];
    bots.tick(loaded, h / 2);
    assert.equal(stock(loaded).wood, 5);
    assert.equal(restored.trips, 1);
    assert.equal(bots.configureOrders(loaded, restored, Array(12).fill(draft[0])), '');
    assert.equal(restored.orders.length, bots.MAX_ORDERS);
});

test('最优余量与原版逐点枚举的再生速度峰值相符，奇数采集点取较低的半数', () => {
    const s = fixture(), r = bots.add(s, 'gatherer', A);
    const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8');
    const fn = main.match(/getMstCircle:\s*(function[^]*?^    \}),/m)[1];
    const speed = vm.runInContext('(' + fn + ')', game);
    for (const [target, item, deposit] of [['forest', 'wood', 'tree'], ['river', 'wood', 'tree'],
        ['mine', 'iron', 'ironMine'], ['scrapyard', 'scrap', 'chassis']]) {
        const {initAmount, circle} = game.PLACE_DATA[target].resource[deposit];
        const rates = Array.from({length: initAmount + 1}, (_, n) => speed(n, initAmount, circle));
        const detail = bots.describe(s, r, order(target, item, {stop: 'optimal'}));
        assert.equal(detail.optimal, rates.indexOf(Math.max(...rates)));
        assert.equal(detail.minimum, detail.optimal);
        assert.equal(detail.remaining, initAmount);
        assert.equal(detail.stock, 0);
        assert.equal(detail.reason, '');
    }
});

test('按优先级采集，预留次数和成品整批上限都有效，高优先级恢复后先完成本趟', () => {
    const s = fixture(), tree = s.placeSaveData.forest.resource.tree;
    const brook = s.placeSaveData.river.resource.brook;
    tree.amount = 16;
    brook.amount = 5;
    const list = [order('forest', 'wood', {stop: 'optimal', limit: 10}),
        order('river', 'water', {stop: 'leave', min: 4, limit: 4})];
    const r = queue(s, 'gatherer', list);
    const [wood, water] = list.map(o => bots.describe(s, r, o));
    assert.equal(wood.minimum, 15);
    assert.equal(water.minimum, 4);
    bots.tick(s, wood.hours);
    assert.equal(tree.amount, 15);
    assert.equal(r.index, 1);
    assert.equal(r.target, 'river');
    bots.tick(s, water.hours / 2);
    tree.amount++;
    assert.equal(bots.status(s, r).index, 1);
    bots.tick(s, water.hours / 2);
    assert.equal(brook.amount, 4);
    assert.equal(r.index, 0);
    bots.tick(s, wood.hours);
    assert.deepEqual(stock(s), {wood: 10, water: 4});
    tree.amount++;
    stock(s).wood = 7;
    assert.match(bots.describe(s, r, list[0]).reason, /上限/);
    assert.equal(bots.status(s, r).running, false);
    bots.tick(s, 50);
    assert.equal(r.trips, 3);
    assert.equal(r.charge, 1);
    stock(s).wood = 5;
    bots.tick(s, wood.hours);
    assert.equal(stock(s).wood, 10);
    assert.equal(r.trips, 4);
    assert.equal(tree.amount, 15);
});

test('运输按两端可用余量装货，途中目的仓满时换单，未完成的时间不能抵下一趟', () => {
    const s = fixture();
    Object.assign(stock(s), {iron: 16, wood: 7});
    stock(s, B).iron = 4;
    stock(s, C).wood = 3;
    const list = [order(B, 'iron', {reserve: 5, limit: 7}), order(C, 'wood', {reserve: 2, limit: 8})];
    const r = queue(s, 'hauler', list);
    const [iron, wood] = list.map(o => bots.describe(s, r, o));
    assert.equal(iron.stock, 4);
    assert.equal(iron.amount, 3);
    assert.equal(wood.amount, 5);
    bots.tick(s, iron.hours + wood.hours / 2);
    assert.deepEqual([r.index, r.target, r.item, r.reserve], [1, C, 'wood', 2]);
    assert.equal(stock(s, B).iron, 7);
    stock(s, C).wood = 8;
    stock(s, B).iron = 5;
    const status = bots.status(s, r);
    assert.deepEqual([status.index, status.target, status.item, status.progress], [0, B, 'iron', 0]);
    bots.tick(s, iron.hours / 2);
    assert.equal(r.trips, 1);
    assert.equal(r.reserve, 5);
    bots.tick(s, iron.hours / 2);
    assert.equal(r.total, 5);
    assert.equal(r.charge, 2);
    assert.equal(stock(s).wood, 7);
    assert.equal(stock(s).iron, 11);
    assert.equal(stock(s, B).iron, 7);
});

test('并发交付时复核野外最低余量和仓库上限，第二台不能瞬间交付后备指令', () => {
    const s = fixture(), tree = s.placeSaveData.forest.resource.tree;
    tree.amount = 16;
    stock(s).battery = 2;
    const list = [order('forest', 'wood', {stop: 'optimal'}), order('river', 'water', {limit: 4})];
    const a = queue(s, 'gatherer', list), b = queue(s, 'gatherer', list);
    bots.tick(s, cycle(s, a));
    assert.equal(tree.amount, 15);
    assert.equal(stock(s).wood, 5);
    assert.equal(stock(s).water, undefined);
    assert.equal(b.elapsed, 0);
    assert.equal(a.trips + b.trips, 1);
    bots.tick(s, cycle(s, b) * 2);
    assert.equal(stock(s).water, 4);
    assert.equal(a.trips + b.trips, 2);
    assert.equal(a.total + b.total, 9);
});

test('制作机器人在制造台和炊具之间切换，工坊只扣一次原料和电池', () => {
    const s = fixture();
    Object.assign(s.world.bases[A].buildings, {makeTable: {own: true}, cooker: {own: true}});
    Object.assign(stock(s), {iron: 3, wood: 4, wheat: 1, water: 1});
    const r = queue(s, 'maker', [order('makeTable', 'axe', {limit: 1}),
        order('makeTable', 'knife', {limit: 1}), order('cooker', 'bread', {limit: 1})]);
    assert.ok(bots.targets(s, r).includes('cooker'));
    assert.ok(bots.items(s, r, 'makeTable').includes('knife'));
    assert.equal(r.index, 1);
    assert.equal(bots.describe(s, r, r.orders[0]).need.iron, 4);
    bots.tick(s, 3);
    assert.equal(stock(s).knife, 1);
    assert.equal(r.charge, 3);
    assert.equal(r.index, 2);
    bots.tick(s, 0.5);
    assert.equal(stock(s).bread, 1);
    assert.equal(bots.status(s, r).running, false);
    stock(s).iron = 4;
    bots.tick(s, 10);
    assert.deepEqual(stock(s), {knife: 1, bread: 1, axe: 1});
    assert.deepEqual([r.charge, r.total, r.trips], [1, 3, 3]);
});

test('采矿、制作、运货接力共享时钟，按总时长和分段推进结果一致', () => {
    const s = fixture();
    s.world.bases[A].buildings.makeTable = {own: true};
    stock(s).battery = 3;
    const gather = queue(s, 'gatherer', [order('mine', 'iron', {limit: 5})]);
    const maker = queue(s, 'maker', [order('makeTable', 'axe'), order('makeTable', 'knife', {limit: 1})]);
    const hauler = queue(s, 'hauler', [order(B, 'knife', {limit: 1})]);
    assert.ok(bots.items(s, hauler, B).includes('axe'));
    const duration = cycle(s, gather) + bots.describe(s, maker, maker.orders[1]).hours + cycle(s, hauler);
    const stepped = structuredClone(s);
    bots.tick(s, duration - 0.01);
    assert.equal(stock(s, B).knife, undefined);
    bots.tick(s, 0.01);
    for (let i = 0; i < 20; i++) bots.tick(stepped, duration / 20);
    assert.deepEqual(structuredClone(s), stepped);
    assert.deepEqual(stock(s), {iron: 2});
    assert.equal(stock(s, B).knife, 1);
    assert.ok(s.world.robots.every(r => r.trips === 1 && r.charge === 3));
});

test('同一线路多指令及多台机器共用寻路结果，铺路后才重算耗时', () => {
    const s = fixture(), original = atlas.route;
    let calls = 0;
    atlas.route = (...args) => { calls++; return original(...args); };
    try {
        const list = [order(B, 'iron'), order(B, 'water'), order(B, 'wood')];
        stock(s).wood = 80;
        stock(s).battery = 4;
        const a = queue(s, 'hauler', list);
        queue(s, 'hauler', list);
        const initial = cycle(s, a);
        bots.tick(s, 24);
        assert.equal(calls, 1);
        for (let x = 30; x <= 34; x++) s.world.roads[atlas.key(x, 24)] = true;
        assert.ok(cycle(s, a) < initial);
        assert.equal(calls, 2);
    } finally {
        atlas.route = original;
    }
});
