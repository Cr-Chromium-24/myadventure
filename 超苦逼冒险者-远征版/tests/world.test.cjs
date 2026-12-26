// node --test tests/world.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = name => fs.readFileSync(path.join(__dirname, '../src', name + '.js'), 'utf8');
const game = vm.createContext({React: {}, jQuery: {}});
game.window = game;
for (const file of [
    'lib', 'data_item', 'data_studio', 'data_event', 'data_place', 'data_mst', 'data_dungeon',
    'expedition-data', 'expedition-snow', 'data', 'expedition-atlas', 'expedition-robots', 'expedition-world'
]) vm.runInContext(read(file), game, {filename: file});
const {ExpAtlas: A, ExpWorld: W, ExpRobots: R, ExpData: D} = game;
const start = W.key(A.start), east = {x: A.start.x + 1, y: A.start.y};
const bag = s => s.boxSaveData.bag.things;
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' ≠ ' + expected);

// 使用实际开局和计时函数。只代替 React 的状态提交，保证跨日、夜间惩罚和季节切换也经过原代码。
const main = read('main').split('var MainComponent = React.createClass({')[1];
const clock = {};
for (const name of [
    'getInitialState', 'getMaxState', 'getMstCircle', 'getEnveronmentTemperature', 'getSeason',
    'handleDayOver', 'getTimeInNight', 'checkDeath', 'getTempDesc', 'handleDeath', 'addTime', 'afterTime'
]) {
    const source = main.match(new RegExp('^    ' + name + '\\s*:\\s*(function[^]*?^    \\}),', 'm'));
    assert.ok(source, '无法读取主程序中的 ' + name);
    clock[name] = vm.runInContext('(' + source[1] + ')', game, {filename: 'main.' + name});
}
function fresh() {
    const s = clock.getInitialState();
    s.season = s.startSeason = 'spring';
    s.currentScene = 'branch';
    return s;
}
function advance(state, hours, travel) {
    const controller = {...clock, state, setState(changes, callback) {
        Object.assign(state, changes);
        if (callback) callback.call(this);
    }};
    controller.addTime(hours, {travel});
}
function unchanged(s, action) {
    const before = JSON.stringify(s), result = action();
    assert.equal(JSON.stringify(s), before, '预览或失败操作意外修改了世界状态');
    return result;
}
function research(s, ...ids) {
    for (const id of ids) {
        assert.ok(game.SCIENCE_DATA[id], id);
        s.boxSaveData.scienceTable.things[id] = 1;
    }
}
function supply(s, id, count = 1) {
    const cost = (D.plans[id] || W.signals[id]).require;
    for (const [item, quantity] of Object.entries(cost)) {
        bag(s)[item] = (bag(s)[item] || 0) + quantity * count;
    }
}
function build(s, id, to) {
    const preview = unchanged(s, () => W.project(s, id, to));
    assert.equal(preview.reason, '', id + ' · ' + preview.reason);
    const job = W.build(s, id, to);
    assert.equal(job.reason, '');
    assert.deepEqual(job.need, preview.need);
    assert.equal(job.hours, preview.hours);
    return job;
}
function move(s, to, mode = 'walk') {
    const preview = unchanged(s, () => W.trip(s, to, mode));
    assert.equal(preview.reason, '', W.key(to) + ' · ' + preview.reason);
    const result = W.move(s, to, mode);
    assert.equal(result.reason, '');
    assert.equal(W.here(s), W.key(preview.to));
    assert.equal(result.hours, preview.hours);
    assert.equal(result.fuel, preview.fuel);
    return result;
}
function outpost(s, point) {
    const b = W.makeBase(point, '驿站 ' + W.key(point));
    s.world.seen[W.key(point)] = true;
    s.world.bases[W.key(point)] = b;
    return b;
}

test('从初始视野逐段探路，不抄近道穿雾，罗盘和疾行靴只加快步行', () => {
    const s = fresh(), w = s.world, target = A.sites.dunguen;
    assert.equal(Object.keys(w.seen).length, 81);
    assert.ok(!W.known(s, 'dunguen'));
    s.eventSaveData.map_4.experienced = true;
    assert.ok(W.known(s, 'dunguen'));
    assert.ok(!w.seen[W.key(target)]);
    const first = W.trip(s, target, 'walk');
    assert.ok(first.partial);
    s.currentEquip.hand = 'compass';
    s.currentEquip.foot = 'fastShoe';
    assert.equal(W.radius(s), 4);
    close(W.trip(s, target, 'walk').hours, first.hours / 4);
    let hours = 0, steps = 0;
    for (let n = 0; n < 12 && W.here(s) !== W.key(target); n++) {
        const visible = new Set(Object.keys(w.seen));
        const r = move(s, target);
        assert.ok(r.path.slice(0, -1).every(p => visible.has(W.key(p))));
        assert.equal(Object.keys(w.seen).length, visible.size + r.revealed);
        if (r.partial) assert.ok(r.revealed > 0);
        hours += r.hours;
        steps += r.path.length;
    }
    assert.equal(W.here(s), W.key(target));
    assert.equal(s.placeSaveData.dunguen.visited, false);
    assert.equal(W.enter(s, 'place'), '');
    assert.equal(s.currentScene, 'dunguen');
    assert.equal(w.stats.steps, steps);
    close(w.stats.hours, hours);
    assert.equal(w.stats.fuel, 0);
});

test('原版二十处和新增十二处地点都能从新档徒步抵达，保留各自的开放条件', () => {
    const places = Object.entries(game.PLACE_DATA);
    assert.equal(places.length, 32);
    for (const [id, def] of places) {
        const s = fresh(), target = A.sites[id];
        assert.equal(W.siteName(id), def.name);
        // 不开启全图或传送。持续点选目标，验证迷雾边缘不会导致角色困在原地。
        for (let step = 0; step < 24 && W.here(s) !== W.key(target); step++) {
            const result = W.move(s, target, 'walk');
            assert.equal(result.reason, '', id);
        }
        assert.equal(W.here(s), W.key(target), id);
        assert.ok(W.known(s, id));
        if (def.requireEvent || def.science || def.season) {
            assert.ok(unchanged(s, () => W.enter(s, 'place')), id);
            if (def.requireEvent) s.eventSaveData[def.requireEvent].experienced = true;
            if (def.science) research(s, def.science);
            if (def.season) s.season = def.season;
        }
        assert.equal(W.enter(s, 'place'), '', id);
        assert.equal(s.currentScene, id);
        assert.equal(s.placeSaveData[id].visited, true);
    }
});

test('越界、原地、无车、饥渴和材料不足时，不消耗进度、材料或燃油', () => {
    const s = fresh();
    for (const dest of [null, A.start, {x: -1, y: 0}, {x: 1.5, y: 0}, {x: 0, y: A.H}]) {
        assert.ok(unchanged(s, () => W.move(s, dest, 'walk')).reason);
    }
    for (const mode of ['car', 'train', 'plane']) {
        assert.ok(unchanged(s, () => W.move(s, east, mode)).reason);
    }
    assert.ok(unchanged(s, () => W.enter(s, 'place')));
    assert.ok(unchanged(s, () => W.build(s, 'missing')).reason);
    const hours = W.trip(s, east, 'walk').hours;
    s.playerState.full.amount = hours * game.FULL_DESC_PER_HOUR;
    assert.match(unchanged(s, () => W.move(s, east, 'walk')).reason, /食物/);
    s.playerState.full.amount = 100;
    research(s, 'surveying');
    supply(s, 'road');
    s.playerState.moist.amount = D.plans.road.hours * game.MOIST_DESC_PER_HOUR;
    assert.match(unchanged(s, () => W.build(s, 'road')).reason, /水/);
    s.playerState.moist.amount = 100;
    bag(s).stone--;
    assert.match(unchanged(s, () => W.build(s, 'road')).reason, /材料/);
    assert.match(unchanged(s, () => W.build(s, 'road', A.sites.iceberg)).reason, /探索/);
});

test('铺路联合背包和脚下仓库，按新铺格子收费，野外不能远程动用旧基地库存', () => {
    const s = fresh(), home = W.atBase(s), box = home.boxes.bigBox.things;
    const town = A.sites.town, next = {x: town.x + 1, y: town.y};
    assert.match(unchanged(s, () => W.build(s, 'road', town)).reason, /科研/);
    research(s, 'surveying', 'railTech');
    Object.assign(bag(s), {wood: 1, stone: 4});
    Object.assign(box, {wood: 5, stone: 1});
    assert.equal(W.stock(s).wood, 1);
    home.buildings.bigBox.own = true;
    assert.equal(W.stock(s).wood, 6);
    assert.match(unchanged(s, () => W.build(s, 'road', town)).reason, /材料/);
    box.stone++;
    const first = build(s, 'road', town);
    assert.equal(first.path.length, 3);
    assert.equal(first.hours, D.plans.road.hours * 3);
    assert.deepEqual(Object.keys(s.world.roads), [start, W.key(east), W.key(town)]);
    assert.equal(bag(s).wood, undefined);
    assert.equal(bag(s).stone, undefined);
    assert.equal(Object.keys(box).length, 0);
    assert.ok(unchanged(s, () => W.build(s, 'road', town)).reason);
    Object.assign(box, {wood: 12, stone: 12, iron: 12});
    const extra = build(s, 'road', next);
    assert.equal(extra.line.length, 4);
    assert.equal(extra.path.length, 1);
    assert.deepEqual(structuredClone(extra.need), {wood: 2, stone: 2});
    assert.equal(build(s, 'rail', town).path.length, 3);
    assert.deepEqual(structuredClone(box), {wood: 7, stone: 10, iron: 6});
    move(s, next);
    assert.equal(s.world.active, start);
    assert.equal(W.stock(s).wood, undefined);
    assert.match(unchanged(s, () => W.build(s, 'rail')).reason, /材料/);
    const dock = outpost(s, next);
    dock.buildings.bigBox.own = true;
    Object.assign(dock.boxes.bigBox.things, {iron: 2, wood: 1});
    build(s, 'rail');
    assert.deepEqual(Object.keys(dock.boxes.bigBox.things), []);
    assert.equal(box.iron, 6);
});

test('初始和新基地从相同设施起步，进出仅切换本地容器、设施、盗贼记录', () => {
    const s = fresh(), w = s.world, original = W.atBase(s);
    const shared = W.personal.map(id => s.boxSaveData[id]);
    research(s, 'surveying');
    assert.ok(unchanged(s, () => W.build(s, 'base')).reason);
    move(s, east);
    assert.ok(unchanged(s, () => W.enter(s, 'base')));
    supply(s, 'base');
    build(s, 'base');
    const other = W.atBase(s);
    assert.deepEqual(other.boxes, original.boxes);
    assert.deepEqual(other.buildings, original.buildings);
    assert.deepEqual(other.robber, original.robber);
    assert.deepEqual(Object.keys(other.buildings).filter(id => other.buildings[id].own), ['build']);
    for (const id of W.local) {
        assert.notEqual(other.boxes[id], original.boxes[id]);
        assert.notEqual(other.boxes[id].things, original.boxes[id].things);
    }
    for (const id of W.personal) assert.ok(!(id in other.boxes));
    // 模拟原版组件整体替换容器。进入别处时先同步旧基地，再投影新基地。
    s.boxSaveData.bigBox = {size: 20, things: {wood: 17}};
    s.buildingSaveData.bigBox.own = true;
    s.robberSaveData.stoled.iron = 3;
    assert.equal(W.enter(s, 'base'), '');
    assert.equal(original.boxes.bigBox.things.wood, 17);
    assert.equal(s.boxSaveData.bigBox, other.boxes.bigBox);
    assert.equal(s.buildingSaveData, other.buildings);
    assert.equal(s.robberSaveData, other.robber);
    assert.equal(s.buildingSaveData.bigBox.own, false);
    assert.equal(s.robberSaveData.stoled.iron, undefined);
    s.buildingSaveData.farm.own = true;
    s.buildingSaveData.farm.list.push({type: 'wheatCrop', timeNow: 2, timeMax: 96});
    s.boxSaveData.cooker.things.fruit = 3;
    research(s, 'wiring');
    s.currentScene = 'branch';
    move(s, A.start);
    assert.equal(W.enter(s, 'base'), '');
    assert.equal(s.boxSaveData.bigBox.things.wood, 17);
    assert.equal(s.boxSaveData.cooker.things.fruit, undefined);
    assert.equal(s.buildingSaveData.farm.list.length, 0);
    assert.equal(s.robberSaveData.stoled.iron, 3);
    assert.equal(s.boxSaveData.scienceTable.things.wiring, 1);
    W.personal.forEach((id, i) => assert.equal(s.boxSaveData[id], shared[i]));
    const another = fresh();
    assert.deepEqual(W.atBase(another).buildings, game.BUILDING_INIT);
    assert.equal(W.atBase(another).boxes.bigBox.things.wood, undefined);
});

test('银溪镇和同格基地有独立入口，基地不绕开事件、科技或季节条件', () => {
    const s = fresh();
    research(s, 'surveying');
    move(s, A.sites.town);
    supply(s, 'base');
    build(s, 'base');
    assert.match(unchanged(s, () => W.enter(s, 'place')), /流浪/);
    assert.equal(W.enter(s, 'base'), '');
    assert.equal(s.currentScene, 'home');
    assert.equal(s.placeSaveData.town.visited, false);
    s.currentScene = 'branch';
    s.eventSaveData.tramp.experienced = true;
    s.currentBox = 'register';
    s.wind = {title: '临时窗口'};
    assert.equal(W.enter(s, 'place'), '');
    assert.equal(s.currentScene, 'town');
    assert.equal(s.currentBox, '');
    assert.equal(s.wind, null);
    assert.equal(s.placeSaveData.town.visited, true);
    s.currentScene = 'branch';
    const length = s.world.log.length;
    assert.equal(W.enter(s, 'place'), '');
    assert.equal(s.world.log.length, length);
    assert.match(W.lockReason(s, 'upgradePlace'), /研究/);
    research(s, 'upgradePlace');
    assert.equal(W.lockReason(s, 'upgradePlace'), '');
    assert.match(W.lockReason(s, 'iceberg'), /冬季/);
    s.season = 'winter';
    assert.equal(W.lockReason(s, 'iceberg'), '');
    W.recall(s);
    assert.equal(W.here(s), W.key(A.sites.town));
    assert.equal(s.currentScene, 'home');
});

test('汽车停在下车处，步行、召回和切换交通方式不会搬运汽车', () => {
    const s = fresh(), w = s.world;
    research(s, 'motorTech');
    supply(s, 'car');
    assert.match(unchanged(s, () => W.build(s, 'car')).reason, /制造台/);
    s.buildingSaveData.makeTable.own = true;
    build(s, 'car');
    const car = W.parked(w, 'car');
    assert.ok(car);
    assert.ok(unchanged(s, () => W.build(s, 'car')).reason);
    assert.match(unchanged(s, () => W.move(s, east, 'car')).reason, /燃油/);
    bag(s).fuel = 1;
    const before = W.trip(s, east, 'car');
    s.currentEquip.foot = 'fastShoe';
    s.currentEquip.hand = 'compass';
    const r = move(s, east, 'car');
    close(r.hours, before.hours);
    close(r.fuel, before.fuel);
    assert.equal(w.mode, 'car');
    assert.equal(W.parked(w, 'car'), car);
    assert.equal(bag(s).fuel, undefined);
    close(w.tank, 1 - r.fuel);
    move(s, A.sites.town);
    assert.equal(W.parked(w, 'car'), undefined);
    assert.equal(W.parked(w, 'car', east), car);
    assert.ok(unchanged(s, () => W.move(s, east, 'car')).reason);
    move(s, east);
    move(s, A.sites.town, 'car');
    W.recall(s);
    assert.equal(W.here(s), start);
    assert.equal(w.mode, 'walk');
    assert.equal(W.parked(w, 'car', A.sites.town), car);
    close(w.stats.fuel + w.tank, 1);
});

test('同一桶油可在公路分十次使用，恰好耗尽后停驶，跌破千分位时不透支', () => {
    const s = fresh(), w = s.world, end = {x: 40, y: 24};
    research(s, 'motorTech', 'surveying');
    s.buildingSaveData.makeTable.own = true;
    s.buildingSaveData.bigBox.own = true;
    supply(s, 'car');
    build(s, 'car');
    A.reveal(w, 35, 24, 6);
    supply(s, 'road', 11);
    build(s, 'road', end);
    s.boxSaveData.bigBox.things.fuel = 2;
    const direct = W.trip(s, end, 'car');
    assert.equal(direct.fuel, 1);
    for (let i = 1; i <= 10; i++) {
        move(s, {x: 30 + i, y: 24}, 'car');
        close(W.fuel(s), 1 - i / 10);
        assert.ok(w.tank >= 0 && w.tank < 1);
    }
    assert.equal(w.tank, 0);
    close(w.stats.hours, direct.hours);
    close(w.stats.fuel, direct.fuel);
    assert.equal(s.boxSaveData.bigBox.things.fuel, 1);
    w.tank = 0.999;
    assert.match(unchanged(s, () => W.move(s, A.start, 'car')).reason, /燃油/);
    bag(s).fuel = 1;
    move(s, A.start, 'car');
    assert.equal(w.tank, 0.999);
    assert.equal(W.fuel(s), 1.999);
});

test('火车必须在轨上制造，缺一格便无法通车，补齐后双向运营', () => {
    const s = fresh(), w = s.world, end = A.sites.town;
    research(s, 'railTech');
    s.buildingSaveData.makeTable.own = true;
    supply(s, 'train');
    assert.match(unchanged(s, () => W.build(s, 'train')).reason, /铁路/);
    supply(s, 'rail', 3);
    build(s, 'rail');
    build(s, 'train');
    move(s, end);
    build(s, 'rail');
    move(s, A.start);
    bag(s).fuel = 1;
    assert.match(unchanged(s, () => W.move(s, end, 'train')).reason, /连续/);
    assert.equal(build(s, 'rail', end).path.length, 1);
    const out = move(s, end, 'train');
    assert.equal(W.parked(w, 'train', A.start), undefined);
    assert.equal(W.parked(w, 'train'), w.vehicles[0]);
    const back = move(s, A.start, 'train');
    close(out.hours, back.hours);
    close(out.fuel, back.fuel);
    close(w.stats.fuel + w.tank, 1);
    assert.equal(w.stats.steps, 8);
});

test('飞机要有两座机场，跨雾飞行只揭示降落点周边，背包与起飞机场合供燃油', () => {
    const s = fresh(), w = s.world, destination = {x: 39, y: 36};
    const origin = W.atBase(s), other = outpost(s, destination);
    research(s, 'aviation', 'motorTech');
    origin.buildings.makeTable.own = origin.buildings.bigBox.own = true;
    supply(s, 'plane');
    assert.match(unchanged(s, () => W.build(s, 'plane')).reason, /机场/);
    supply(s, 'airstrip');
    build(s, 'airstrip');
    assert.ok(unchanged(s, () => W.build(s, 'airstrip')).reason);
    build(s, 'plane');
    supply(s, 'car');
    build(s, 'car');
    assert.match(unchanged(s, () => W.move(s, destination, 'plane')).reason, /机场/);
    other.airstrip = true;
    assert.match(unchanged(s, () => W.move(s, destination, 'plane')).reason, /燃油/);
    bag(s).fuel = 1;
    origin.boxes.bigBox.things.fuel = 2;
    assert.ok(unchanged(s, () => W.move(s, destination, 'walk')).reason);
    const flight = move(s, destination, 'plane');
    assert.equal(W.parked(w, 'car', A.start).type, 'car');
    assert.equal(W.parked(w, 'plane').type, 'plane');
    assert.equal(w.stats.flights, 1);
    assert.equal(w.stats.steps, 0);
    close(flight.fuel, 2.8);
    close(W.fuel(s), 0.2);
    assert.equal(bag(s).fuel, undefined);
    assert.equal(origin.boxes.bigBox.things.fuel, undefined);
    assert.ok(!w.seen['35,30']);
    assert.ok(w.seen['39,35']);
    assert.equal(W.enter(s, 'base'), '');
    assert.equal(w.active, W.key(destination));
});

test('工程工坊建造的采集机器人可在离营后工作，运输机器人需要另一座仓库', () => {
    const s = fresh(), home = W.atBase(s);
    research(s, 'automation');
    supply(s, 'gatherer');
    assert.match(unchanged(s, () => W.build(s, 'gatherer')).reason, /制造台/);
    home.buildings.makeTable.own = true;
    assert.match(unchanged(s, () => W.build(s, 'gatherer')).reason, /大箱子/);
    home.buildings.bigBox.own = true;
    build(s, 'gatherer');
    supply(s, 'hauler');
    build(s, 'hauler');
    const [g, h] = s.world.robots;
    assert.equal(g.home, start);
    assert.equal(h.home, start);
    assert.ok(R.configure(s, g, 'forest', 'wood'));
    move(s, A.sites.forest);
    assert.equal(W.enter(s, 'place'), '');
    assert.equal(R.configure(s, g, 'forest', 'wood'), '');
    const end = outpost(s, east);
    assert.ok(R.configure(s, h, W.key(east), 'wood'));
    end.buildings.bigBox.own = true;
    assert.equal(R.configure(s, h, W.key(east), 'wood'), '');
    home.boxes.bigBox.things.battery = 2;
    const delay = R.status(s, g).hours + R.status(s, h).hours;
    advance(s, delay);
    assert.equal(g.total, 5);
    assert.equal(h.total, 5);
    assert.equal(end.boxes.bigBox.things.wood, 5);
    assert.equal(home.boxes.bigBox.things.wood, undefined);
    assert.equal(bag(s).wood, undefined);
    close(s.time.hour, 6 + delay);
    assert.equal(s.currentScene, 'forest');
});

test('实际移动跨日，按时推进饥渴、冷却、农田、酒桶和两座基地的日结', () => {
    const s = fresh(), home = W.atBase(s), remote = outpost(s, east);
    s.time = {day: game.SEASON_CIRCLE - 1, hour: 23.75};
    s.skill.manage = 1;
    s.coolDownSaveData.shower = 1;
    for (const b of [home, remote]) {
        const {farm, alco, well} = b.buildings;
        farm.own = alco.own = well.own = true;
        farm.list.push({type: 'wheatCrop', timeMax: 96, timeNow: 47});
        alco.list.push({type: 'beer', timeMax: 72, timeNow: 34});
        Object.assign(b.boxes.marshGasTank.things, {shit: 1, fertilizer: 4});
    }
    remote.boxes.wellUpdate.things.wellDig_1 = 1;
    for (const invalid of [0, -2, NaN, Infinity]) unchanged(s, () => W.tick(s, invalid));
    const r = move(s, A.sites.forest);
    advance(s, r.hours, r);
    assert.equal(s.time.day, game.SEASON_CIRCLE);
    assert.equal(s.season, 'summer');
    close(s.time.hour, r.hours - 0.25);
    close(s.coolDownSaveData.shower, Math.max(0, 1 - r.hours));
    close(s.playerState.full.amount, 100 - game.FULL_DESC_PER_HOUR * r.hours);
    close(s.playerState.moist.amount, 100 - game.MOIST_DESC_PER_HOUR * r.hours);
    for (const b of [home, remote]) {
        const {farm, alco} = b.buildings;
        close(farm.list[0].timeNow, 47 + 0.25 * 2 + (r.hours - 0.25));
        assert.equal(farm.hint, true);
        close(alco.list[0].timeNow, 34 + r.hours);
        assert.equal(alco.hint, false);
        assert.deepEqual(structuredClone(b.boxes.marshGasTank.things), {fertilizer: 6});
    }
    assert.equal(home.boxes.well.things.water, 16);
    assert.equal(remote.boxes.well.things.water, 18);
    s.season = 'winter';
    unchanged(s, () => W.tick(s, 24));
    s.season = 'autumn';
    W.tick(s, 2);
    assert.equal(home.buildings.alco.hint, true);
    assert.equal(remote.buildings.alco.hint, true);
});

test('盗贼只袭击无人留守、未布防的基地，防盗陷阱和普通陷阱各自结算', () => {
    const s = fresh(), initial = W.atBase(s), occupied = outpost(s, east);
    const guarded = outpost(s, A.sites.town);
    for (const b of [initial, occupied, guarded]) {
        b.buildings.bigBox.own = true;
        b.boxes.bigBox.things.wood = 100;
    }
    guarded.buildings.trap.own = true;
    guarded.buildings.trap.list.push({type: 'antiRogue', succeed: false}, {type: 'meatTrap', succeed: false});
    move(s, east);
    assert.equal(W.enter(s, 'base'), '');
    const math = vm.runInContext('Math', game), random = math.random;
    try {
        math.random = () => 0.1;
        W.dayOver(s, 100);
    } finally {
        math.random = random;
    }
    assert.equal(occupied.boxes.bigBox.things.wood, 100);
    assert.equal(guarded.boxes.bigBox.things.wood, 100);
    const [anti, meat] = guarded.buildings.trap.list;
    assert.ok(anti.succeed && meat.succeed);
    assert.equal(anti.itemGet, 'humanMeat');
    assert.equal(guarded.buildings.trap.hint, true);
    const loss = initial.robber.stoled.wood;
    assert.ok(loss > 0);
    assert.equal(initial.boxes.bigBox.things.wood + loss, 100);
    assert.equal(initial.robber.stoledAll.wood, loss);
    assert.equal(s.robberSaveData, occupied.robber);
    assert.equal(s.robberSaveData.stoled.wood, undefined);
    assert.ok(s.world.log[0].text.includes(initial.name));
});

test('七项天赋每次只扣本级所需魔王之血、提高该天赋并记录轮回次数', () => {
    const s = fresh(), w = s.world;
    Object.assign(s, {maouLevel: 8, generation: 4, skill: {melee: 42, magic: 6, blood: true, farm: 8}});
    s.currentEquip.hand = 'compass';
    s.eventSaveData.map_4.experienced = true;
    s.dungeonSaveData.deepest = 67;
    s.dungeonSaveData.stairData[66] = 21;
    s.time = {day: 151, hour: 17.25};
    s.playerState.hp.amount = 32;
    s.durableSaveData.axe = 7;
    s.boxSaveData.bigBox.things.blood = 50;
    s.buildingSaveData.bigBox.own = true;
    outpost(s, east).boxes.bigBox.things.scrap = 14;
    w.vehicles.push({type: 'car', ...east});
    w.radio.started = true;
    w.radio.fixed.signal1 = true;
    w.roads[start] = true;
    R.add(s, 'gatherer', start);
    research(s, 'surveying', 'motorTech');
    assert.ok(unchanged(s, () => W.rebirth(s, 'melee')));
    assert.ok(unchanged(s, () => W.rebirth(s, 'unknown')));
    const talents = Object.keys(game.SKILL_DATA).filter(id => game.SKILL_DATA[id].isTalent);
    assert.equal(talents.length, 7);
    for (const id of talents) {
        const data = game.SKILL_DATA[id];
        for (let level = 0; level < 3; level++) {
            const cost = data.cost + level * data.costInc;
            bag(s).blood = cost - 1;
            assert.match(unchanged(s, () => W.rebirth(s, id)), /魔王之血/);
            bag(s).blood = cost + level;
            const expected = structuredClone(s);
            if (level) bag(expected).blood = level;
            else delete bag(expected).blood;
            expected.generation++;
            expected.maouKills = Math.max(expected.maouKills,expected.maouLevel);
            expected.maouLevel = 0;
            expected.skill[id] = level + 1;
            assert.equal(W.rebirth(s, id), '');
            assert.deepEqual(structuredClone(s), expected);
            assert.equal(s.world, w);
        }
    }
});

test('风向台标注五处坐标，不自动揭雾。抵达后逐座维修，获得永久视野或守夜效果', () => {
    const s = fresh(), radio = s.world.radio;
    const ids = Object.keys(W.signals);
    assert.equal(ids.length, 5);
    const reach = id => {
        const p = A.sites[id];
        for (let i = 0; i < 32 && W.here(s) !== W.key(p); i++) move(s, p);
        assert.equal(W.here(s), W.key(p));
    };
    assert.ok(!W.known(s, ids[0]));
    assert.match(W.lockReason(s, ids[0]), /风向台/);
    reach('observatory');
    assert.ok(unchanged(s, () => W.enter(s, 'place')));
    s.eventSaveData.map_2.experienced = true;
    const seen = Object.keys(s.world.seen).length;
    assert.equal(W.enter(s, 'place'), '');
    assert.ok(radio.started);
    assert.ok(ids.every(id => W.known(s, id)));
    assert.equal(Object.keys(s.world.seen).length, seen);
    s.currentScene = 'branch';
    assert.match(unchanged(s, () => W.build(s, ids[0])).reason, /抵达/);
    for (const [i, id] of ids.entries()) {
        assert.equal(unchanged(s, () => W.finishRadio(s, 'atlas')), false);
        reach(id);
        assert.match(unchanged(s, () => W.build(s, id)).reason, /材料/);
        const before = structuredClone(bag(s));
        supply(s, id);
        assert.equal(build(s, id).hours, 3);
        assert.deepEqual(structuredClone(bag(s)), before);
        assert.equal(radio.fixed[id], true);
        assert.equal(Object.keys(radio.fixed).length, i + 1);
        assert.equal(W.radius(s), i < 1 ? 3 : 4);
        assert.ok(unchanged(s, () => W.build(s, id)).reason);
    }
    assert.equal(unchanged(s, () => W.finishRadio(s, 'unknown')), false);
    const keeper = structuredClone(s);
    assert.equal(W.finishRadio(s, 'atlas'), true);
    assert.equal(W.finishRadio(keeper, 'relief'), true);
    assert.equal(W.radius(s), 6);
    assert.equal(W.radius(keeper), 4);
    assert.equal(unchanged(s, () => W.finishRadio(s, 'relief')), false);
    assert.equal(unchanged(keeper, () => W.finishRadio(keeper, 'atlas')), false);
    for (const state of [s, keeper]) {
        state.time.hour = 22;
        state.playerState.san.amount = 80;
        advance(state, 1.5, {mode: 'walk'});
    }
    // 主计时器还会根据总状态微调精神，允许少量反馈差异。
    const saved = keeper.playerState.san.amount - s.playerState.san.amount;
    assert.ok(Math.abs(saved - game.SAN_DESC_PER_HOUR * 1.5 / 2) < 0.02);
});

test('远征日志按时间倒序保留最近六十项', () => {
    const s = fresh();
    for (let day = 1; day <= 72; day++) {
        s.time.day = day;
        W.log(s, '沿途记录 ' + day);
    }
    assert.equal(s.world.log.length, 60);
    assert.equal(s.world.log[0].text, '沿途记录 72');
    assert.equal(s.world.log[59].day, 13);
});
