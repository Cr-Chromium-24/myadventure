// node --test tests/atlas.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function read(file) {
    return fs.readFileSync(path.join(__dirname, '../src', file + '.js'), 'utf8');
}
function atlas() {
    const context = {window: {}};
    vm.runInNewContext(read('expedition-atlas'), context);
    return context.window.ExpAtlas;
}
const A = atlas();
const from = A.start;
const pos = (x, y) => ({x, y});
const key = p => A.key(p.x, p.y);
const close = (a, b) => assert(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b);
function explored() {
    const world = {roads: {}, rails: {}, bases: {}};
    A.reveal(world, from.x, from.y, 60);
    return world;
}

test('地图完整且固定，37 个地点互不重合，五座外环遗迹分属不同地貌', () => {
    const copy = atlas(), types = new Set();
    assert.equal(A.W * A.H, 2989);
    for (let y = 0; y < A.H; y++) {
        for (let x = 0; x < A.W; x++) {
            const id = A.terrain(x, y);
            types.add(id);
            assert.equal(id, copy.terrain(x, y));
            assert(A.terrains[id].cost >= 0.25);
        }
    }
    assert.equal(types.size, 7);
    assert.equal(Object.keys(A.sites).length, 37);
    assert.equal(A.siteAt(from.x, from.y), '');
    const biomes = new Set();
    for (const [id, p] of Object.entries(A.sites)) {
        assert(A.inside(p.x, p.y));
        assert.equal(A.siteAt(p.x, p.y), id);
        if (id.startsWith('signal')) biomes.add(A.terrain(p.x, p.y));
    }
    assert.equal(biomes.size, 5);
});

test('原版单程步行偏差低于 3%，新地点偏差低于 4%，两件加速装备叠乘', () => {
    const world = explored(), data = {};
    vm.runInNewContext(read('data_place'), data);
    const hours = {orchard: 2, scrapyard: 2.5, copperRidge: 3, oilField: 3.5, observatory: 4, crater: 6};
    const original = Object.entries(data.PLACE_DATA).filter(([id]) => !(id in hours));
    assert.equal(original.length, 20);
    for (const [id, place] of original) {
        const p = A.sites[id], out = A.route(world, from, p, 'walk');
        assert(Math.abs(out.hours / place.timeNeed - 1) < 0.03, id + ': ' + out.hours);
        close(A.route(world, p, from, 'walk').hours, out.hours);
        close(A.route(world, from, p, 'walk', 0.25).hours, out.hours * 0.25);
        assert.equal(out.fuel, 0);
    }
    for (const [id, budget] of Object.entries(hours)) {
        assert(Math.abs(A.route(world, from, A.sites[id], 'walk').hours / budget - 1) < 0.04, id);
    }
});

test('开局视野、边界裁剪、重复探索、迷雾绕行和非法坐标', () => {
    const world = {};
    assert.equal(A.reveal(world, 30, 24, 5), 81);
    assert.equal(A.reveal(world, 30, 24, 5), 0);
    assert.equal(A.reveal(world, 0, 0, 2), 6);
    assert.equal(A.reveal(world, -1, 0, 1), 0);
    assert.equal(A.reveal(world, 30, 24, NaN), 0);
    assert.equal(A.reveal(world, 30, 24, 60), A.W * A.H - 87);
    const initial = {};
    A.reveal(initial, 30, 24, 5);
    for (const id of ['forest', 'town', 'river']) {
        const p = A.sites[id];
        assert(initial.seen[key(p)]);
        assert(A.route(initial, from, p, 'walk').path.every(q => initial.seen[key(q)]));
    }
    assert(!initial.seen[key(A.sites.iceberg)]);
    assert(A.route(initial, from, pos(36, 24), 'walk'));
    assert.equal(A.route(initial, from, pos(37, 24), 'car'), null);
    delete initial.seen['31,24'];
    const detour = A.route(initial, from, pos(32, 24), 'walk');
    assert.equal(detour.path.length, 4);
    assert(detour.path.every(q => initial.seen[key(q)]));
    for (const p of [pos(-1, 0), pos(0, 49), pos(61, 3), pos(1.5, 3), pos(null, 1)]) {
        assert(!A.inside(p.x, p.y));
        assert.equal(A.route(world, from, p, 'walk'), null);
    }
    assert.equal(A.route(world, from, from, 'walk').hours, 0);
    assert.equal(A.route(world, from, pos(31, 24), 'walk', -1), null);
    assert.equal(A.route(world, from, pos(31, 24), 'typo'), null);
    assert.equal(A.route(world, pos(60, 0), pos(0, 1), 'walk').path.length, 61);
});

test('修路后能选择更快的绕行路径，只有相邻的公路格才能提速，铁路断开不可通行', () => {
    const world = explored(), dest = pos(36, 24);
    const ground = A.route(world, from, dest, 'car');
    world.roads[key(from)] = world.roads[key(dest)] = true;
    assert.equal(A.route(world, from, dest, 'car').hours, ground.hours);
    for (let x = 30; x <= 36; x++) world.roads[A.key(x, 23)] = true;
    const drive = A.route(world, from, dest, 'car', 0.25);
    assert.equal(drive.path.length, 8);
    close(drive.hours, 8 * 0.05);
    close(drive.fuel, 8 * 0.10);
    close(A.route(world, from, dest, 'walk').hours, 8 * 0.18);
    assert(drive.fuel < ground.fuel && drive.hours < ground.hours);
    assert.equal(A.route(world, from, dest, 'train'), null);
    world.rails = {...world.roads};
    const train = A.route(world, from, dest, 'train');
    close(train.hours, 8 * 0.03);
    close(train.fuel, 8 * 0.06);
    delete world.rails['32,23'];
    assert.equal(A.route(world, from, dest, 'train'), null);
});

test('飞行跨过暗区，但只能往返已探索的基地', () => {
    const world = {seen: {}, bases: {}}, dest = pos(39, 36);
    world.seen[key(from)] = world.bases[key(from)] = true;
    world.bases[key(dest)] = true;
    assert.equal(A.route(world, from, dest, 'plane'), null);
    world.seen[key(dest)] = true;
    assert.equal(A.route(world, from, dest, 'walk'), null);
    const flight = A.route(world, from, dest, 'plane');
    assert.equal(flight.path.length, 1);
    assert.equal(key(flight.path[0]), key(dest));
    close(flight.hours, 0.425);
    close(flight.fuel, 2.8);
    delete world.bases[key(from)];
    assert.equal(A.route(world, from, dest, 'plane'), null);
    assert.equal(A.route(world, dest, from, 'plane'), null);
});

test('所有目的地分步与整段同价，路径不越界且朝四方向移动，规划不会改变存档', () => {
    const world = explored();
    for (const p of Object.keys(world.seen)) {
        world.rails[p] = true;
        const [x, y] = p.split(',').map(Number);
        if (x % 5 === 0 || y % 4 === 0) world.roads[p] = true;
    }
    const save = JSON.stringify(world);
    for (const dest of Object.values(A.sites)) {
        for (const mode of ['walk', 'car', 'train']) {
            const all = A.route(world, from, dest, mode, 0.5);
            let p = from, hours = 0, fuel = 0;
            for (const q of all.path) {
                assert(A.inside(q.x, q.y));
                assert.equal(Math.abs(p.x - q.x) + Math.abs(p.y - q.y), 1);
                const step = A.route(world, p, q, mode, 0.5);
                hours += step.hours;
                fuel += step.fuel;
                p = q;
            }
            assert.equal(key(p), key(dest));
            close(all.hours, hours);
            close(all.fuel, fuel);
        }
    }
    assert.equal(JSON.stringify(world), save);
});
