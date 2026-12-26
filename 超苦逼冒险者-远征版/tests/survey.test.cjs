// node --test tests/survey.test.cjs
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '../src', name + '.js'), 'utf8');
const game = vm.createContext({React: {}, jQuery: {}});
game.window = game;
for (const file of ['lib', 'data_item', 'data_studio', 'data_event', 'data_place', 'data_mst',
    'data_dungeon', 'expedition-data', 'expedition-snow', 'data', 'expedition-atlas', 'expedition-survey',
    'expedition-world', 'expedition-robots', 'expedition-post', 'expedition-save']) {
    vm.runInContext(read(file), game, {filename: file});
}
const {ExpAtlas: A, ExpWorld: W, ExpSurvey: S, ExpSave: Save} = game;
const main = read('main').split('var MainComponent = React.createClass({')[1];
const init = main.split('getInitialState:')[1].split('childContextTypes:')[0].trim().replace(/,$/, '');
const fresh = vm.runInContext('(' + init + ')', game);
const cells = [];
for (let y = 0; y < A.H; y++) {
    for (let x = 0; x < A.W; x++) {
        const event = S.at(x, y);
        if (event) cells.push({x, y, event, key: A.key(x, y)});
    }
}
const near = cells.filter(({x, y}) => Math.hypot(x - A.start.x, y - A.start.y) <= 5);
function visit({x, y, key}, s = fresh()) {
    s.currentScene = 'branch';
    s.world.pos = {x, y};
    s.world.seen[key] = true;
    return s;
}
function reject(s, index, reason) {
    const before = JSON.stringify(s);
    const preview = S.preview(s, index);
    assert.match(preview.reason, reason);
    assert.equal(S.apply(s, index).reason, preview.reason);
    assert.equal(JSON.stringify(s), before, '拒绝调查时不能改变角色、背包、地图或时间');
}

test('地图固定复现，80 处各有独立名称和两个结局，覆盖全部地貌', () => {
    const isolated = vm.createContext({ExpAtlas: A});
    isolated.window = isolated;
    vm.runInContext('Math.random = () => { throw Error("地图不应消耗战斗随机数"); };', isolated);
    vm.runInContext(read('expedition-survey'), isolated);
    assert.equal(cells.length, 80);
    const oldMap = cells.map(c => c.key+':'+c.event.name).join('|');
    assert.equal(require('node:crypto').createHash('sha256').update(oldMap).digest('hex'),
        '46644d7ef46454b2dd207b5a5b2b7ef9d54dc6717eeed85c726fd2290c5b91be');
    assert.equal(new Set(cells.map(c => c.event.name)).size, 80);
    assert.equal(new Set(cells.flatMap(c => c.event.choices.map(q => q.result))).size, 160);
    const counts = {};
    const early = new Set(['water', 'wood', 'stone', 'seed', 'bark', 'herb', 'fruit', 'saltpeter']);
    for (const [i, {x, y, event}] of cells.entries()) {
        assert.equal(JSON.stringify(isolated.ExpSurvey.at(x, y)), JSON.stringify(event));
        assert.equal(event.terrain, A.terrain(x, y));
        assert.ok(event.name && event.desc);
        assert.equal(A.siteAt(x, y), '');
        assert.ok(Math.max(Math.abs(x - A.start.x), Math.abs(y - A.start.y)) > 3);
        for (const p of cells.slice(0, i)) assert.ok(Math.hypot(p.x - x, p.y - y) >= 4);
        counts[event.terrain] = (counts[event.terrain] || 0) + 1;
        assert.equal(event.choices.length, 2);
        assert.ok(event.choices.some(c => !Object.keys(c.need).length), '至少可以徒手调查');
        const [a, b] = event.choices;
        assert.notEqual(a.name, b.name);
        assert.notDeepEqual([a.hours, a.ps, a.need], [b.hours, b.ps, b.need]);
        for (const c of event.choices) {
            assert.ok(c.hours > 0 && c.hours <= 1 && c.ps >= 1 && c.ps <= 5);
            assert.ok(c.name && c.desc && c.result);
            for (const [id, n] of Object.entries({...c.need, ...c.give})) {
                assert.ok(game.ITEM_DATA[id] && game.TYPE_DATA[game.ITEM_DATA[id].type]);
                assert.ok(Number.isInteger(n) && n > 0 && n <= 2);
            }
            assert.ok(Object.keys(c.give).every(id => early.has(id)), '不掉落任务或后期材料');
        }
    }
    for (const id of Object.keys(A.terrains)) assert.ok(counts[id] >= 6);
    assert.deepEqual(near.map(c => c.key), ['34,22', '32,28']);
    assert.equal(S.at('34', 22), null);
    assert.equal(S.at(A.W, 0), null);
    assert.equal(S.at(-1, 0), null);
});

test('从开局徒步抵达调查点。迷雾、错误场景和非法选择不能提前领取', () => {
    for (const cell of near) {
        const s = fresh();
        s.currentScene = 'branch';
        reject(s, 0, /没有调查点/);
        assert.ok(s.world.seen[cell.key]);
        const trip = W.move(s, cell, 'walk');
        assert.ok(!trip.reason && !trip.partial);
        assert.equal(W.here(s), cell.key);
        delete s.world.seen[cell.key];
        reject(s, 0, /探索/);
        s.world.seen[cell.key] = true;
        s.currentScene = 'home';
        reject(s, 0, /世界地图/);
        s.currentScene = 'branch';
        for (const bad of [2, -1, 0.5, '0', '1', true, false, null, NaN, undefined, {}, []]) {
            reject(s, bad, /请选择/);
        }
        delete s.world.surveys;
        assert.equal(S.progress(s.world).count, 0);
        assert.equal(S.apply(s, 0).reason, '');
        assert.equal(s.world.surveys[cell.key], 0);
        reject(s, 1, /已经调查/);
    }
});

test('160 个选择逐一核对收支。预览无副作用，业务层不重复推进时间，调查后不可重选', () => {
    for (const cell of cells) {
        for (const [index, choice] of cell.event.choices.entries()) {
            const s = visit(cell);
            const bag = s.boxSaveData.bag;
            bag.things = {...choice.need};
            const before = JSON.stringify(s);
            const preview = S.preview(s, index);
            assert.equal(JSON.stringify(s), before);
            assert.equal(preview.reason, '');
            assert.equal(preview.newTerrain, true);
            assert.equal(preview.completes, false);
            const time = {...s.time}, ps = s.playerState.ps.amount;
            const result = S.apply(s, index);
            assert.equal(result.reason, '');
            assert.equal(result.hours, choice.hours);
            assert.equal(result.hours, preview.hours);
            assert.ok(result.text.includes(choice.result));
            assert.equal(result.revealed, 0);
            assert.deepEqual({...s.time}, time);
            assert.equal(s.playerState.ps.amount, ps - choice.ps);
            assert.deepEqual({...bag.things}, {...choice.give});
            assert.deepEqual({...s.world.surveys}, {[cell.key]: index});
            reject(s, index, /已经调查/);
            reject(s, 1 - index, /已经调查/);
        }
    }
});

test('只从背包结算，先扣材料再算格数。满包允许同类叠放，状态变化后重新校验', () => {
    const stone = visit(near[0]);
    const bag = stone.boxSaveData.bag;
    bag.size = 1;
    bag.things = {stone: 1};
    assert.equal(S.preview(stone, 1).reason, '');
    bag.things = {water: 1};
    reject(stone, 1, /空间不足/);
    bag.things = {stone: 1e12};
    reject(stone, 1, /上限/);
    bag.things = {stone: 1};
    assert.equal(S.apply(stone, 1).reason, '');
    assert.equal(bag.things.stone, 3);

    const wet = cells.find(c => c.event.choices.some(q => q.need.water));
    const option = wet.event.choices.findIndex(q => q.need.water);
    const s = visit(wet);
    s.world.bases[wet.key] = W.makeBase(wet, '调查营地');
    W.mount(s, wet.key);
    s.buildingSaveData.bigBox.own = true;
    s.boxSaveData.bigBox.things = {water: 50};
    s.boxSaveData.bag = {things: {}, size: 1};
    reject(s, option, /缺少/);
    s.boxSaveData.bag.things.water = 2;
    reject(s, option, /空间不足/);
    s.boxSaveData.bag.things.water = 1;
    assert.equal(S.apply(s, option).reason, '');
    assert.deepEqual({...s.boxSaveData.bag.things}, {stone: 2});
    assert.equal(s.boxSaveData.bigBox.things.water, 50);
});

test('调查保护生命、体力、饥渴和冷热边界，计入蛮力腰带消耗', () => {
    for (const [changes, reason] of [
        [{hp: 0}, /生命/], [{ps: 4}, /体力/], [{moist: 1}, /水分/], [{full: 1}, /食物/],
        [{temp: 40, moist: 3}, /水分/], [{temp: -40, ps: 5, hp: 2}, /取暖/]
    ]) {
        const s = visit(near[0]);
        for (const [id, amount] of Object.entries(changes)) s.playerState[id].amount = amount;
        reject(s, 1, reason);
    }
    const s = visit(near[0]);
    s.currentEquip.body = 'forceBelt';
    s.playerState.full.amount = 3;
    reject(s, 1, /食物/);
    s.currentEquip.body = null;
    s.playerState.ps.amount = 5;
    assert.equal(S.apply(s, 1).reason, '');
    assert.equal(s.playerState.ps.amount, 0);
});

test('七页只按地貌解锁，最后一页起勘明半径七格，全部 80 处记录跨存档有效', () => {
    const s = fresh();
    const world = s.world;
    const group = Object.keys(A.terrains).map(id => cells.find(c => c.event.terrain === id));
    const order = [...group, ...cells.filter(c => !group.includes(c))];
    for (const [i, cell] of order.entries()) {
        visit(cell, s);
        const index = i % 2;
        s.playerState.ps.amount = 100;
        s.boxSaveData.bag.things = {...cell.event.choices[index].need};
        const expected = {seen: {...world.seen}};
        const reveal = i >= 6 ? A.reveal(expected, cell.x, cell.y, 7) : 0;
        const result = S.apply(s, index);
        assert.equal(result.reason, '');
        assert.equal(result.newTerrain, i < 7);
        assert.equal(result.completes, i === 6);
        assert.equal(result.revealed, reveal);
        assert.deepEqual({...world.seen}, expected.seen);
        const p = S.progress(world);
        assert.equal(p.count, i + 1);
        assert.equal(p.complete, i >= 6);
        assert.equal(p.pages.length, Math.min(7, i + 1));
        assert.ok(p.pages.every(page => p.terrains.includes(page.terrain) && page.name && page.text));
        assert.equal(p.title, i < 6 ? '' : '七境测绘师');
        if (i === 6) assert.ok(reveal > 0 && result.text.includes(p.title));
    }
    const restored = Save.restore(Save.parse(JSON.stringify(Save.pack(s))), fresh());
    assert.deepEqual(S.progress(restored.world), S.progress(world));
    assert.deepEqual({...restored.world.surveys}, {...world.surveys});
    for (const cell of cells) reject(visit(cell, restored), 0, /已经调查/);
    assert.equal(S.progress({surveys: {'30,24': 1, '32,28': false, '34,22': 0}}).count, 1);
});
