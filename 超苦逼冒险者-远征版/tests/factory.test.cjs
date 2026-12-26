// node --test tests/factory.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = id => fs.readFileSync(path.join(__dirname, '../src', id + '.js'), 'utf8');
const game = vm.createContext({React: {}, jQuery: {}});
game.window = game;
for (const id of ['lib', 'data_item', 'data_studio', 'data_event', 'data_place', 'data_mst',
    'data_dungeon', 'expedition-data', 'expedition-snow', 'data', 'expedition-factory']) {
    vm.runInContext(read(id), game, {filename: id});
}
const F = game.ExpFactory;
const stations = ['makeTable', 'cooker', 'alchemyTable', 'magicTable'];
const order = (target, item, limit = 0) => ({target, item, limit});
function fixture() {
    const base = {buildings: structuredClone(game.BUILDING_INIT), boxes: structuredClone(game.BOX_INIT)};
    const box = base.boxes.bigBox;
    base.buildings.bigBox.own = true;
    for (const station of stations) base.buildings[station].own = true;
    const other = structuredClone(base);
    const s = {
        world: {bases: {'30,24': other, '4,5': base}, active: '30,24'},
        buildingSaveData: other.buildings, boxSaveData: other.boxes,
        eventSaveData: structuredClone(game.EVENT_INIT)
    };
    const r = {type: 'maker', home: '4,5', charge: 0, trips: 7, total: 11, elapsed: 0.25};
    return {s, r, base, box, tech: s.boxSaveData.scienceTable.things};
}
function blocked(s, r, job, reason) {
    const before = JSON.stringify([s, r]);
    assert.match(F.describe(s, r, job).reason, reason);
    assert.equal(F.deliver(s, r, job), 0);
    assert.equal(JSON.stringify([s, r]), before, '失败不能消耗材料、电量或改动进度');
}

test('所属基地的设施、共享科技及事件分别解锁配方，拒绝错台配方和非物品', () => {
    const {s, r, base, box, tech} = fixture();
    assert.deepEqual([...F.targets(s, r)], stations);
    assert.deepEqual(stations.map(F.name), ['制造台', '炊具', '炼金台', '秘术台']);
    assert.ok(F.valid('makeTable', 'fuel') && F.valid('alchemyTable', 'fuel'));
    for (const [target, item] of [['scienceTable', 'tool'], ['makeTable', 'bread'],
        ['cooker', 'constructor'], ['magicTable', '__proto__'], ['toString', 'axe']]) {
        assert.equal(F.valid(target, item), false);
        blocked(s, r, order(target, item), /配方/);
    }
    base.buildings.makeTable.own = false;
    assert.ok(!F.targets(s, r).includes('makeTable'));
    assert.equal(F.items(s, r, 'makeTable').length, 0);
    blocked(s, r, order('makeTable', 'knife'), /制造台/);
    base.buildings.makeTable.own = true;
    box.things = {battery: 1, powder: 1, iron: 1};
    assert.ok(!F.items(s, r, 'makeTable').includes('bullet'));
    blocked(s, r, order('makeTable', 'bullet'), /研究/);
    tech.smith_1 = 1;
    assert.ok(F.items(s, r, 'makeTable').includes('bullet'));
    blocked(s, r, order('magicTable', 'ghostStaff'), /事件/);
    s.eventSaveData.fireTownEvent_1.experienced = true;
    assert.ok(F.items(s, r, 'magicTable').includes('ghostStaff'));
    base.buildings.bigBox.own = false;
    assert.equal(F.targets(s, r).length, 0);
    blocked(s, r, order('makeTable', 'bullet'), /大箱子/);
});

test('所有制造、炼金及秘术配方按原用料和整批产量出货，预览不改库存', () => {
    const {s, r, box, tech} = fixture();
    for (const id of Object.keys(game.SCIENCE_DATA)) tech[id] = 1;
    for (const evt of Object.values(s.eventSaveData)) evt.experienced = true;
    for (const [target, table] of [['makeTable', game.MAKE_DATA], ['alchemyTable', game.ALCHEMY_DATA],
        ['magicTable', game.MAGIC_DATA]]) {
        const visible = F.items(s, r, target);
        for (const [item, recipe] of Object.entries(table)) {
            assert.ok(visible.includes(item), target + ' / ' + item);
            const job = order(target, item);
            box.things = {...recipe.require, battery: 1};
            r.charge = 0;
            const before = JSON.stringify([s, r]);
            const result = F.describe(s, r, job);
            assert.equal(result.reason, '', item);
            assert.equal(JSON.stringify([s, r]), before);
            assert.deepEqual({...result.need}, {...recipe.require});
            assert.equal(result.amount, recipe.amount || 1);
            // 组装电池时，启动所需的那一节电池也属于本批前的成品库存。
            assert.equal(result.stock, box.things[item] || 0);
            const speed = target === 'makeTable' ? Math.pow(game.MAKE_SPEED_MUL, 5) : 1;
            assert.equal(result.hours, recipe.timeNeed * speed);
            const stock = box.things;
            assert.equal(F.deliver(s, r, job), result.amount);
            assert.deepEqual(stock, {[item]: result.amount});
            assert.equal(r.charge, 3);
        }
    }
});

test('炊具每次扣两种真实食材，所有搭配与手动炊具产物相同，按所属基地升级加速', () => {
    const {s, r, base, box} = fixture();
    const source = read('main').match(/^    getCookResult:(function[^]*?^    \}),/m);
    assert.ok(source);
    const cook = vm.runInContext('(' + source[1] + ')', game);
    const names = new Set(F.items(s, r, 'cooker'));
    base.boxes.cookerUpdate.things = {cooker_1: 1, cooker_2: 1};
    for (const row of game.COOK_DATA) {
        const [a, b = 'water'] = row.require;
        if (!game.ITEM_DATA[a] || !game.ITEM_DATA[b]) continue; // 原表留有废弃的面粉配方。
        const ingredients = {[a]: 1, [b]: 1};
        const result = cook.call({context: {boxSaveData: {cooker: {things: ingredients}}}});
        assert.ok(result && names.has(result), row.name);
        const job = order('cooker', result);
        r.charge = 0;
        box.things = {...ingredients, battery: 1};
        const report = F.describe(s, r, job);
        assert.deepEqual({...report.need}, ingredients);
        assert.equal(report.hours, game.COOK_TIME_NEED * Math.pow(game.COOK_SPEED_MUL, 2));
        assert.equal(F.deliver(s, r, job), 1);
        assert.deepEqual(box.things, {[result]: 1});
    }
    box.things = {dragonScale: 1, gold: 400, battery: 1};
    blocked(s, r, order('cooker', 'dragonScaleSoap'), /原料不足/);
    box.size = 4;
    box.things = {flower: 3, seed: 2, veg: 1, battery: 2};
    assert.equal(F.deliver(s, r, order('cooker', 'salad')), 1);
    assert.equal(box.things.veg, undefined, '满箱时要优先选择能腾出一格的搭配');
});

test('子弹一次三发，库存上限不可截断批次。只消耗所属基地库存，每四批用一节电池', () => {
    const {s, r, box, tech} = fixture();
    tech.smith_1 = 1;
    box.things = {battery: 1, powder: 5, iron: 5};
    s.boxSaveData.bag.things.iron = 100;
    s.boxSaveData.bigBox.things = {battery: 20, powder: 10};
    const player = JSON.stringify(s.boxSaveData);
    const job = order('makeTable', 'bullet', 11);
    for (let i = 0; i < 3; i++) assert.equal(F.deliver(s, r, job), 3);
    assert.equal(box.things.bullet, 9);
    blocked(s, r, job, /上限/);
    job.limit = 12;
    assert.equal(F.deliver(s, r, job), 3);
    assert.equal(r.charge, 0);
    blocked(s, r, job, /上限/);
    job.limit = 0;
    blocked(s, r, job, /电池/);
    assert.deepEqual(box.things, {bullet: 12, powder: 1, iron: 1});
    assert.deepEqual([r.elapsed, r.trips, r.total], [0.25, 7, 11]);
    assert.equal(JSON.stringify(s.boxSaveData), player);
});

test('造电池不能用未来的产物付本批电费，达到净库存上限后停产', () => {
    const {s, r, box, tech} = fixture();
    const job = order('makeTable', 'battery', 2);
    tech.wiring = 1;
    box.things = {wire: 4, scrap: 2, saltpeter: 2};
    blocked(s, r, job, /电池/);
    box.things.battery = 1;
    assert.equal(F.deliver(s, r, job), 2);
    assert.deepEqual(box.things, {wire: 2, scrap: 1, saltpeter: 1, battery: 2});
    blocked(s, r, job, /上限/);
    job.limit = 0;
    assert.equal(F.deliver(s, r, job), 2);
    assert.deepEqual(box.things, {battery: 4});
    blocked(s, r, job, /原料不足/);
});

test('满箱时核算材料和电池腾出的格子，同期竞争在交付前复查，异常状态不结算', () => {
    const {s, r, box} = fixture();
    const job = order('makeTable', 'knife');
    box.size = 2;
    box.things = {battery: 2, iron: 4};
    blocked(s, r, job, /已满/);
    box.things.battery = 1;
    const second = {...r, charge: 1};
    assert.equal(F.describe(s, r, job).reason, '');
    assert.equal(F.deliver(s, r, job), 1);
    assert.deepEqual(box.things, {iron: 1, knife: 1});
    blocked(s, second, job, /原料不足/);
    box.things.iron = 3;
    for (const limit of [1.5, -1, NaN, '3', 1000000]) blocked(s, r, {...job, limit}, /上限/);
    for (const charge of [-1, 0.5, 5, Infinity]) blocked(s, {...r, charge}, job, /电量/);
    box.things.knife = 1e12;
    blocked(s, r, job, /上限/);
    box.things.knife = 1;
    box.things.iron = NaN;
    blocked(s, r, job, /库存数量异常/);
});
