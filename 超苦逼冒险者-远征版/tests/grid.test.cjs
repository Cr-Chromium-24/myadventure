'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const game = {window: {}};
const file = path.join(__dirname, '../src/expedition-grid.js');
vm.runInNewContext(fs.readFileSync(file, 'utf8'), game, {filename: file});
const grid = game.window.ExpGrid;

function base(settings, fuel = 2) {
    return {
        grid: Object.assign(grid.fresh(), settings),
        buildings: {bigBox: {own: true}},
        boxes: {bigBox: {size: 16, things: {fuel}}, bag: {things: {fuel: 50}}}
    };
}

test('旧基地和未建电站的基地无法供电，查询和结算不改动存档', () => {
    const legacy = base();
    delete legacy.grid;
    for (const b of [undefined, null, legacy, base(), base({store: 3, energy: 4})]) {
        const before = structuredClone(b);
        assert.equal(grid.capacity(b), 0);
        grid.sun(b, 12, 'summer');
        assert.equal(grid.quote(b), '');
        assert.equal(grid.draw(b), false);
        assert.match(grid.manual(b), /发电站/);
        assert.deepEqual(structuredClone(b), before);
    }
});

test('任一电源启用同一套蓄电容量，最多扩建三次', () => {
    for (const source of [{generator: true}, {solar: true}, {generator: true, solar: true}]) {
        for (let store = 0; store <= 3; store++) {
            assert.equal(grid.capacity(base({...source, store})), 24 + store * 24);
        }
    }
});

test('太阳能在 7 到 18 点入账，冬季只计偶数整点，溢出不计入发电量', () => {
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
        const b = base({solar: true});
        for (let hour = 0; hour < 24; hour += 0.5) {
            grid.sun(b, hour, season);
            const elapsed = Math.min(12, Math.max(0, Math.floor(hour) - 6));
            assert.equal(b.grid.energy, season === 'winter' ? Math.floor(elapsed / 2) : elapsed);
        }
        assert.equal(b.grid.solarMade, b.grid.energy);
    }
    const b = base({solar: true, energy: 23});
    grid.sun(b, 7, 'spring');
    grid.sun(b, 8, 'spring');
    assert.deepEqual([b.grid.energy, b.grid.solarMade], [24, 1]);
    assert.equal(grid.draw(b), true);
    grid.sun(b, 9, 'spring');
    assert.deepEqual([b.grid.energy, b.grid.solarMade], [24, 2]);
    assert.match(grid.manual(b), /发电站/);
});

test('手动发电可关闭自动模式，需整批空间且遵守燃油预留', () => {
    const b = base({generator: true, auto: false, energy: 13, reserve: 1});
    assert.match(grid.manual(b), /12/);
    assert.equal(grid.draw(b), true);
    assert.equal(grid.manual(b), '');
    assert.deepEqual([b.grid.energy, b.grid.burned, b.boxes.bigBox.things.fuel], [24, 1, 1]);
    for (let n = 0; n < 24; n++) assert.equal(grid.draw(b), true);
    assert.match(grid.manual(b), /预留/);
    b.grid.reserve = 0;
    assert.equal(grid.quote(b), '');
    assert.equal(grid.draw(b), false);
    assert.equal(grid.manual(b), '');
    assert.deepEqual(b.boxes.bigBox.things, {});
    assert.equal(b.boxes.bag.things.fuel, 50);
});

test('预览无副作用，存电优先，每次取电复核库存，基地间相互独立', () => {
    const b = base({generator: true, solar: true, reserve: 1});
    const other = base({generator: true});
    const before = structuredClone(b);
    assert.equal(grid.quote(b), 'fuel');
    assert.equal(grid.quote(b), 'fuel');
    assert.deepEqual(structuredClone(b), before);
    grid.sun(b, 8, 'winter');
    assert.equal(grid.quote(b), 'grid');
    assert.equal(grid.draw(b), true);
    assert.equal(b.grid.burned, 0);
    assert.equal(grid.quote(b), 'fuel');
    b.boxes.bigBox.things.fuel = 1;
    assert.equal(grid.draw(b), false);
    b.boxes.bigBox.things.fuel = 2;
    for (let n = 0; n < 12; n++) {
        assert.equal(grid.draw(b), true);
        assert.equal(b.grid.energy, 11 - n);
    }
    assert.equal(grid.draw(b), false);
    assert.deepEqual([b.grid.burned, b.grid.used, b.boxes.bigBox.things.fuel], [1, 13, 1]);
    assert.deepEqual([other.grid.energy, other.grid.burned, other.boxes.bigBox.things.fuel], [0, 0, 2]);
});

test('未建仓库、库存异常或燃油不足时无法发电，不扣背包', () => {
    const empty = base({generator: true});
    empty.buildings.bigBox.own = false;
    const gone = base({generator: true});
    delete gone.boxes.bigBox;
    const bad = [0, -1, 0.5, NaN, Infinity, 1e12 + 1, '2', null].map(fuel => base({generator: true}, fuel));
    for (const b of [empty, gone, ...bad, base({generator: true, reserve: -1})]) {
        const before = structuredClone(b);
        assert.equal(grid.quote(b), '');
        assert.ok(grid.manual(b));
        assert.equal(grid.draw(b), false);
        assert.deepEqual(structuredClone(b), before);
    }
});
