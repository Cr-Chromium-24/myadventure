// node --test tests/post.test.cjs
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = id => fs.readFileSync(path.join(__dirname, '../src', id + '.js'), 'utf8');
const game = vm.createContext({React: {}, jQuery: {}});
game.window = game;
for (const id of ['lib', 'data_item', 'data_studio', 'data_event', 'data_place', 'data_mst',
    'data_dungeon', 'expedition-data', 'expedition-snow', 'data', 'expedition-atlas', 'expedition-survey',
    'expedition-robots', 'expedition-world', 'expedition-post', 'expedition-save']) {
    vm.runInContext(read(id), game, {filename: id});
}
const {ExpAtlas: A, ExpPost: P, ExpWorld: W, ExpSave: Save} = game;
const main = read('main').split('var MainComponent = React.createClass({')[1];
const init = main.split('getInitialState:')[1].split('childContextTypes:')[0].trim().replace(/,$/, '');
const fresh = vm.runInContext('(' + init + ')', game);
const restore = s => Save.restore(Save.parse(JSON.stringify(Save.pack(s))), fresh());
const bag = s => s.boxSaveData.bag;
const coords = ({x, y}) => ({x, y});
function ready() {
    const s = fresh();
    s.season = s.startSeason = 'spring';
    for (const id of ['tramp', 'miner', 'map_1', 'map_2', 'postOrchard', 'postDepot', 'postPump', 'postTower']) {
        s.eventSaveData[id].experienced = true;
    }
    s.boxSaveData.scienceTable.things.surveying = 1;
    s.world.radio.started = true;
    return s;
}
function setTime(s, hours) {
    s.time = {day: Math.floor(hours / 24) + 1, hour: hours % 24};
}
function here(s, p, scene = 'branch') {
    s.currentScene = scene;
    s.world.pos = coords(p);
    s.world.seen[W.key(p)] = true;
}
function reject(s, call, pattern) {
    const before = JSON.stringify(s);
    assert.match(call().reason, pattern);
    assert.equal(JSON.stringify(s), before, '失败操作不扣货，也不消耗接单机会');
}

test('完成家书前不可接单。各基地内外均能接单，无需提前备货，不能任意指定收件人', () => {
    const s = fresh();
    delete s.world.post;
    assert.equal(P.status(s).unlocked, false);
    reject(s, () => P.accept(s, 'swamp'), /没寄出的信/);
    assert.equal(restore(s).world.post.active, null);
    const a = ready(), post = P.status(a);
    assert.equal(post.unlocked, true);
    assert.equal(post.cooldown, 0);
    assert.equal(post.goal, 7);
    const base = {x: 0, y: 0};
    here(a, base);
    reject(a, () => P.accept(a, post.offers[0].id), /基地/);
    a.world.bases[W.key(base)] = W.makeBase(base, '北站');
    for (const scene of ['home', 'branch']) {
        W.mount(a, W.key(base));
        a.currentScene = scene;
        assert.equal(P.status(a).offers.length, 3);
    }
    a.currentScene = 'forest';
    reject(a, () => P.accept(a, 'swamp'), /基地/);
    a.currentScene = 'branch';
    bag(a).things = {};
    reject(a, () => P.accept(a, 'not-an-order'), /清单/);
    const job = P.status(a).offers[0];
    assert.equal(P.accept(a, job.id).reason, '');
    assert.deepEqual({...bag(a).things}, {});
    assert.deepEqual({...a.world.post.active.from}, base);
    reject(a, () => P.accept(a, job.id), /完成或撤销/);
    reject(a, () => P.deliver(a), /抵达/);
    here(a, job);
    reject(a, () => P.deliver(a), /不足/);
});

test('每期订单固定且互不重复。只发往已开放、有坐标线索、至少八格外的站点，预览不揭雾', () => {
    const s = ready(), offered = new Set(), stamps = new Set();
    const ordinary = new Set(['wood', 'iron', 'part', 'stone', 'water', 'bark', 'fruit', 'herb', 'paper', 'scrap']);
    for (const id of Object.keys(A.sites)) {
        assert.ok(P.stamp(id));
        stamps.add(P.stamp(id));
    }
    assert.equal(stamps.size, Object.keys(A.sites).length);
    assert.equal(P.stamp('__proto__'), '');
    for (let period = 0; period < 31; period++) {
        setTime(s, 6 + 72 * period);
        const before = JSON.stringify(s);
        const info = P.status(s);
        assert.deepEqual(P.status(s), info);
        assert.equal(JSON.stringify(s), before);
        assert.equal(new Set(info.offers.map(j => j.id)).size, 3);
        for (const j of info.offers) {
            offered.add(j.id);
            assert.equal(j.id, A.siteAt(j.x, j.y));
            assert.equal(j.name, W.siteName(j.id));
            assert.ok(j.desc && j.stamp === P.stamp(j.id));
            assert.ok(W.known(s, j.id) && !W.lockReason(s, j.id));
            assert.ok(j.distance >= 8 && j.walkHours > j.fastHours && j.hours > j.walkHours);
            assert.equal(j.distance, Math.abs(j.x - A.start.x) + Math.abs(j.y - A.start.y));
            assert.deepEqual(Object.keys(j.bonus), Object.keys(j.give));
            for (const [id, n] of Object.entries({...j.need, ...j.give})) {
                assert.ok(ordinary.has(id) && Number.isInteger(n) && n > 0 && n <= 12);
            }
        }
    }
    assert.ok(offered.size >= 9);
    assert.ok(offered.has('signal1') && !s.world.seen[W.key(A.sites.signal1)]);
    assert.ok(!offered.has('dragon') && !offered.has('iceberg'));
    s.world.radio.started = false;
    for (let i = 0; i < 31; i++) {
        setTime(s, 72 * i);
        assert.ok(P.status(s).offers.every(job => !W.signals[job.id]));
    }
});

test('当天临近午夜接单，撤销后仍须等满 72 小时。过期可无损撤单', () => {
    let s = ready();
    setTime(s, 23.875);
    const first = P.status(s).offers[0];
    assert.equal(P.accept(s, first.id).reason, '');
    assert.equal(P.cancel(s).reason, '');
    reject(s, () => P.cancel(s), /没有/);
    s = restore(s);
    setTime(s, 95.874);
    reject(s, () => P.accept(s, first.id), /三天/);
    setTime(s, 95.875);
    const next = P.status(s).offers[0];
    assert.equal(P.accept(s, next.id).reason, '');
    here(s, next);
    bag(s).things = {...next.need};
    const before = JSON.stringify(bag(s));
    setTime(s, 95.875 + next.hours + 0.001);
    assert.ok(P.status(s).active.expired);
    reject(s, () => P.deliver(s), /逾期/);
    assert.equal(P.cancel(s).reason, '');
    assert.equal(JSON.stringify(bag(s)), before);
    assert.equal(P.status(s).done, 0);
    assert.ok(P.status(s).cooldown > 0);
});

test('冰川只在冬季且能留足投递时间时发单，途中失去开放条件则拒绝交付', () => {
    const s = ready(), p = A.sites.iceberg;
    const station = W.makeBase(p, '冰川站');
    s.world.bases[W.key(p)] = station;
    W.atBase(s).airstrip = station.airstrip = true;
    assert.ok(!P.status(s).offers.some(j => j.id === 'iceberg'));
    s.season = 'winter';
    const job = P.status(s).offers[0];
    assert.equal(job.id, 'iceberg');
    s.time = {day: game.SEASON_CIRCLE - 1, hour: 23};
    assert.ok(!P.status(s).offers.some(j => j.id === 'iceberg'));
    s.time.hour = 0;
    assert.equal(P.accept(s, job.id).reason, '');
    here(s, job);
    bag(s).things = {...job.need};
    s.season = 'spring';
    reject(s, () => P.deliver(s), /冬季/);
});

test('从初始视野向未揭雾目标分段徒步，途中转存再读仍能在普通时限内抵达', () => {
    const pool = new Map();
    const template = ready();
    for (let i = 0; i < 31; i++) {
        setTime(template, i * 72 + 6);
        for (const job of P.status(template).offers) pool.set(job.id, {job, i});
    }
    for (const {job, i} of pool.values()) {
        let s = ready();
        s.currentScene = 'branch';
        let elapsed = i * 72 + 6;
        setTime(s, elapsed);
        bag(s).things = {...job.need};
        assert.equal(P.accept(s, job.id).reason, '');
        s = restore(s);
        assert.equal(P.status(s).active.remaining, job.hours);
        let legs = 0;
        while (W.here(s) !== W.key(job)) {
            const trip = W.move(s, job, 'walk');
            assert.ok(!trip.reason && ++legs < 60, job.name + ' ' + trip.reason);
            elapsed += trip.hours;
            setTime(s, elapsed);
        }
        const active = P.status(s).active;
        assert.equal(active.isFast, false);
        assert.equal(active.expired, false, job.name);
        assert.equal(P.deliver(s).reason, '');
        assert.deepEqual({...bag(s).things}, {...job.give});
        assert.deepEqual([...P.status(s).stamps], [job.id]);
        assert.equal(P.status(s).fast, 0);
        reject(s, () => P.deliver(s), /没有/);
    }
});

test('铁路和双机场的线路会出现，乘车或飞机真实耗油，并兑现速递加成', () => {
    for (const mode of ['train', 'plane']) {
        const s = ready(), w = s.world, dest = A.sites.signal3;
        w.bases[W.key(dest)] = W.makeBase(dest, '灯塔站');
        w.seen[W.key(dest)] = true;
        w.vehicles.push({...w.pos, type: mode});
        if (mode === 'train') {
            A.reveal(w, w.pos.x, w.pos.y, 100);
            const path = A.route(w, w.pos, dest, 'walk').path;
            for (const p of [w.pos, ...path]) w.rails[W.key(p)] = true;
        } else {
            W.atBase(s).airstrip = true;
            w.bases[W.key(dest)].airstrip = true;
        }
        const job = P.status(s).offers[0];
        assert.equal(job.id, 'signal3');
        bag(s).things = {...job.need, fuel: 15};
        assert.equal(P.accept(s, job.id).reason, '');
        s.currentScene = 'branch';
        const trip = W.move(s, dest, mode);
        assert.ok(!trip.reason && trip.fuel > 0 && trip.hours < job.fastHours);
        setTime(s, 6 + trip.hours);
        assert.ok(P.status(s).active.isFast);
        assert.match(P.deliver(s).text, /速递/);
        const item = Object.keys(job.give)[0];
        assert.equal(bag(s).things[item], job.give[item] + job.bonus[item]);
        assert.ok(bag(s).things.fuel < 15);
        assert.equal(restore(s).world.post.fast, 1);
    }
});

test('只从目的地的地图格交背包货，满包检查扣货后的格数，时限边界含等号', () => {
    const s = ready(), job = P.status(s).offers[0];
    assert.equal(P.accept(s, job.id).reason, '');
    here(s, job, 'home');
    s.world.bases[W.key(job)] = W.makeBase(job, '收件站');
    W.mount(s, W.key(job));
    s.buildingSaveData.bigBox.own = true;
    s.boxSaveData.bigBox.things = {...job.need};
    const [cargo, n] = Object.entries(job.need)[0];
    bag(s).things = {};
    reject(s, () => P.deliver(s), /地图/);
    s.currentScene = 'branch';
    reject(s, () => P.deliver(s), /不足/);
    bag(s).size = 1;
    bag(s).things[cargo] = n + 1;
    reject(s, () => P.deliver(s), /空间/);
    setTime(s, 6 + job.fastHours);
    assert.ok(P.status(s).active.isFast);
    setTime(s, 6 + job.hours);
    assert.equal(P.status(s).active.expired, false);
    bag(s).things[cargo] = n;
    assert.equal(P.deliver(s).reason, '');
    assert.deepEqual({...bag(s).things}, {...job.give});
    assert.deepEqual({...s.boxSaveData.bigBox.things}, {...job.need});
});

test('只按不同收件地计算邮戳，七枚授予称号，重复线路不重复授予', () => {
    let s = ready();
    for (let i = 0; i <= 7; i++) {
        here(s, A.start);
        setTime(s, 72 * i + 6);
        if (i === 7) {
            // 首次邮戳的线路通航后可重复运营，即使尚有许多未收集的邮戳。
            const destination = A.sites[P.status(s).stamps[0]];
            const depot = W.makeBase(destination, '回程站');
            depot.airstrip = W.atBase(s).airstrip = true;
            s.world.bases[W.key(destination)] = depot;
        }
        const info = P.status(s);
        const job = info.offers.find(j => i === 7 ? info.stamps.includes(j.id) : !info.stamps.includes(j.id));
        assert.ok(job);
        assert.equal(P.accept(s, job.id).reason, '');
        here(s, job);
        bag(s).things = {...job.need};
        const result = P.deliver(s);
        assert.equal(result.reason, '');
        assert.equal(result.text.includes('获得称号'), i === 6);
        s = restore(s);
        assert.equal(P.status(s).done, i + 1);
        assert.equal(P.status(s).stamps.length, Math.min(i + 1, 7));
        assert.equal(P.status(s).title, i >= 6 ? '风雨邮差' : '');
    }
});

test('存档保留接单原点，忽略伪造酬金，拒绝错误字段、近距离目标和无效邮戳', () => {
    const a = P.clean(), b = P.clean();
    a.stamps.mine = true;
    assert.equal(b.stamps.mine, undefined);
    const s = ready(), job = P.status(s).offers[0];
    P.accept(s, job.id);
    const p = structuredClone(s.world.post);
    p.active.give = {blood: 999};
    const cleaned = P.clean(p);
    assert.equal(cleaned.active.give, undefined);
    assert.equal(cleaned.active.target, job.id);
    assert.notEqual(cleaned.active.from, p.active.from);
    p.active.from.x = 0;
    assert.equal(cleaned.active.from.x, A.start.x);
    for (const v of [null, [], 1, {...b, active: {}}, {...b, active: p.active}, {...b, fast: 1},
        {...b, done: 1}, {...b, last: -1}, {...b, last: NaN}, {...b, last: '23'},
        {...b, done: 1, last: 10, stamps: {swamp: 1}}, {...b, stamps: {bogus: true}},
        {...b, last: 1, active: {target: '__proto__', from: A.start}},
        {...b, last: 1, active: {target: 'town', from: A.start}},
        {...b, last: 1, active: {target: 'swamp', from: {x: 61, y: 22}}}]) {
        assert.throws(() => P.clean(v), /邮差/);
    }
});
