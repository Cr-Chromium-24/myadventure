// node --test tests/save.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const game = vm.createContext({React: {}, jQuery: {}});
game.window = game;
function source(name) {
    return fs.readFileSync(path.resolve(__dirname, '..', name + '.js'), 'utf8');
}
for (const file of [
    'lib', 'data_item', 'data_studio', 'data_event', 'data_place', 'data_mst', 'data_dungeon',
    'expedition-data', 'expedition-snow', 'data', 'expedition-atlas', 'expedition-factory', 'expedition-robots', 'expedition-world', 'expedition-post', 'expedition-save'
]) vm.runInContext(source('src/' + file), game, {filename: file});
// 直接使用游戏的默认状态，避免测试夹具在升级后与真实开局不一致。
const main = source('src/main').split('var MainComponent = React.createClass({')[1];
const init = main.split('getInitialState:')[1].split('childContextTypes:')[0].trim().replace(/,$/, '');
const fresh = vm.runInContext('(' + init + ')', game);
const {ExpAtlas: A, ExpRobots: R, ExpWorld: W, ExpSave: S} = game;
const start = W.key(A.start), dest = {x: 31, y: 25}, end = W.key(dest);
const read = data => S.restore(S.parse(JSON.stringify(data)), fresh());
const roundTrip = state => read(S.pack(state));

test('原版 Filedata 迁移、补丁及曾走过的步道，原数据不变', () => {
    const raw = source('save/123');
    const sample = S.parse('\ufeff  ' + raw + '; \r\n');
    const pristine = S.restore(sample, fresh());
    assert.equal(pristine.boxSaveData.bag.things.water, 999);
    assert.equal(pristine.skill.lucky, 1000000);
    assert.equal(pristine.placeSaveData.river.resource.gravel.amount, game.PLACE_INIT.river.resource.gravel.amount);
    assert.equal(pristine.placeSaveData.orchard.visited, false);
    assert.equal(pristine.eventSaveData.postOrchard.experienced, false);
    assert.equal(pristine.showMenu, '');
    assert.equal(pristine.progress, 0);
    assert.equal(pristine.settings.autoSave, true);

    sample.placeSaveData.dunguen.visited = true;
    sample.placeSaveData.dunguen.things = {};
    sample.placeSaveData.river.resource.brook.amount = 0;
    sample.buildingSaveData.bigBox.own = true;
    sample.boxSaveData.bigBox.things.iron = 28;
    sample.boxSaveData.cooker.things.seed = 4;
    sample.boxSaveData.register.things.gold = 100;
    sample.coolDownSaveData.shower = 1.25;
    sample.eventSaveData.map_4.experienced = true;
    sample.settings = {save_account: '测试账号', save_pass: '旧版密码'};
    delete sample.robberSaveData;
    delete sample.dungeonSaveData.stairData;
    const before = JSON.stringify(sample), s = S.restore(sample, fresh());
    assert.equal(JSON.stringify(sample), before);
    assert(s.world.seen[W.key(A.sites.dunguen)]);
    assert(A.route(s.world, s.world.pos, A.sites.dunguen, 'walk'));
    assert.equal(Object.keys(s.placeSaveData.dunguen.things).length, 0);
    assert.equal(s.placeSaveData.river.resource.brook.amount, 0);
    assert.equal(s.world.bases[start].boxes.bigBox.things.iron, 28);
    assert.equal(s.boxSaveData.cooker.things.seed, 4);
    assert.equal(s.boxSaveData.register.things.gold, undefined);
    assert.equal(s.coolDownSaveData.shower, 1.25);
    assert.equal(s.eventSaveData.map_4.experienced, true);
    assert.doesNotMatch(JSON.stringify(S.pack(s)), /测试账号|旧版密码|save_pass|save_account/);
    assert.equal(roundTrip(s).skill.lucky, sample.skill.lucky);
});

test('只保留持久字段，快照、输入、开局模板和恢复后的对象互相独立', () => {
    const s = fresh();
    const circular = {label: '临时弹框'};
    circular.node = circular;
    Object.assign(s, {dev: true, wind: circular, msgList: [circular], menuDesc: circular, saveData: circular});
    Object.assign(s.dungeonSaveData, {room: {desc: circular}, deepest: 17, stairData: {1: 12.5, 17: 3}});
    Object.assign(s.settings, {sort: true, autoSave: false, save_account: '名字', save_pass: '口令'});
    s.boxSaveData.register.things.gold = 55;
    s.settings.dev = true;
    s.boxSaveData.bag.things.shoe = 1;
    s.currentEquip.foot = 'shoe';
    s.defaultWeapon = ['noWeapon', 'axe'];
    s.coolDownSaveData.shit = 25.25;
    s.tradeSaveData[0].time = 8.75;
    s.skill = {blood: true, melee: 7};
    s.campSaveData.choice = 'ice';
    s.generation = 3;
    s.maouLevel = 4;
    s.playerState.temp.amount = -36.5;
    const saved = S.pack(s);
    assert.deepEqual(Object.keys(saved.boxSaveData).sort(), ['bag', 'scienceTable']);
    assert.deepEqual(Object.keys(saved.settings).sort(), ['autoSave', 'sort']);
    assert.doesNotMatch(JSON.stringify(saved), /临时弹框|口令|save_pass|"register"|"dev"|"buildingSaveData"|"robberSaveData"/);
    s.boxSaveData.bag.things.water = 600;
    s.world.bases[start].name = '不应改动快照';
    assert.equal(saved.boxSaveData.bag.things.water, 2);
    saved.dev = true;
    saved.settings.save_pass = '不导入';
    saved.boxSaveData.bag.things.circuit = 6;
    saved.world.bases[start].name = '港口站';
    const template = fresh(), result = S.restore(saved, template);
    assert.equal(result.dev, false);
    assert.equal(result.settings.autoSave, false);
    assert.equal(result.settings.sort, true);
    assert.equal(result.settings.save_pass, undefined);
    assert.equal(result.boxSaveData.bag.things.circuit, 6);
    assert.equal(result.currentEquip.foot, 'shoe');
    assert.equal(result.dungeonSaveData.room, undefined);
    assert.equal(result.dungeonSaveData.stairData[1], 12.5);
    assert.equal(result.playerState.temp.amount, -36.5);
    assert.equal(result.coolDownSaveData.shit, 25.25);
    assert.equal(result.tradeSaveData[0].time, 8.75);
    assert.equal(result.maouLevel, 4);
    assert.equal(result.generation, 3);
    assert.equal(result.skill.blood, true);
    assert.equal(result.campSaveData.choice, 'ice');
    result.boxSaveData.bag.things.water = 42;
    result.world.bases[start].name = '改名';
    assert.equal(saved.boxSaveData.bag.things.water, 2);
    assert.equal(template.boxSaveData.bag.things.water, 2);
    assert.equal(saved.world.bases[start].name, '港口站');
    assert.notEqual(template.world.bases[start].name, '改名');
});

function expedition() {
    const s = fresh(), w = s.world;
    s.currentScene = 'branch';
    s.boxSaveData.scienceTable.things.automation = 1;
    s.placeSaveData.forest.visited = true;
    w.bases[end] = W.makeBase(dest, '东岸营地');
    for (const b of Object.values(w.bases)) {
        b.buildings.bigBox.own = true;
        b.boxes.bigBox.things.battery = 4;
        b.airstrip = true;
    }
    s.boxSaveData.bigBox.things.iron = 16;
    w.bases[end].robber.stoledAll.bread = 2;
    w.vehicles.push({type: 'plane', ...A.start}, {type: 'car', ...dest});
    w.roads[start] = w.rails[start] = true;
    w.vehicles.push({type: 'train', ...A.start});
    w.marks['0,0'] = '北岭';
    w.radio = {started: true, fixed: {signal1: true}, ending: ''};
    w.tank = 0.125;
    W.log(s, '沿溪出发');
    const gather = R.add(s, 'gatherer', start), haul = R.add(s, 'hauler', start);
    assert.equal(R.configure(s, gather, 'forest', 'wood'), '');
    assert.equal(R.configure(s, haul, end, 'iron'), '');
    R.add(s, 'hauler', end);
    W.tick(s, 1.125);
    assert(!W.move(s, dest, 'walk').reason);
    assert.equal(W.enter(s, 'base'), '');
    // 模拟原组件整体替换当前容器，导出时必须先同步。
    s.boxSaveData.bigBox = {things: {gold: 3, battery: 4}, size: 20};
    s.boxSaveData.bigBoxUpdate.things.bigBoxSize_1 = 1;
    s.buildingSaveData.farm.own = true;
    s.buildingSaveData.farm.list.push({type: 'wheatCrop', timeMax: 24, timeNow: 1.5});
    s.buildingSaveData.trap.own = true;
    s.buildingSaveData.trap.list.push({type: 'meatTrap', succeed: true, itemGet: 'teeth', itemAmount: 2});
    return s;
}

test('多基地投影、自动化进度、载具和地图往返不变，出门时不回传', () => {
    const s = expedition(), packed = S.pack(s);
    const restored = read(packed);
    assert.equal(JSON.stringify(S.pack(restored)), JSON.stringify(packed));
    const w = restored.world;
    assert.equal(w.active, end);
    assert.equal(restored.currentScene, 'home');
    assert.equal(restored.boxSaveData.bigBox, w.bases[end].boxes.bigBox);
    assert.equal(restored.buildingSaveData, w.bases[end].buildings);
    assert.equal(restored.robberSaveData, w.bases[end].robber);
    assert.equal(restored.boxSaveData.bigBox.things.gold, 3);
    assert.equal(w.bases[start].boxes.bigBox.things.iron, 16);
    assert.equal(w.robots[0].elapsed, 1.125);
    W.tick(restored, 5);
    assert(w.robots[0].total > 0);
    assert.equal(w.robots[1].total, 16);
    assert.equal(restored.boxSaveData.bigBox.things.iron, 16);
    restored.currentScene = 'branch';
    assert(!W.move(restored, A.sites.forest, 'walk').reason);
    const again = roundTrip(restored);
    assert.equal(again.currentScene, 'branch');
    assert.equal(W.here(again), W.key(A.sites.forest));
    assert.equal(again.world.active, end);
    W.recall(again);
    assert.equal(W.here(again), end);
    assert.equal(again.boxSaveData.bigBox.things.gold, 3);
    assert.equal(again.buildingSaveData.farm.list[0].timeNow, restored.buildingSaveData.farm.list[0].timeNow);
});

test('首座基地和其他基地同权，原始坐标不是必要条件', () => {
    const saved = S.pack(expedition());
    saved.world.robots = [];
    saved.world.vehicles = [];
    delete saved.world.bases[start];
    const s = read(saved);
    assert.equal(W.here(s), end);
    assert.equal(Object.keys(s.world.bases).length, 1);
    assert.equal(s.boxSaveData.bigBox.things.gold, 3);
});

test('调查记录保留零号选项和边界坐标，旧档自动补空表，拒绝无效选项', () => {
    const s = fresh();
    s.world.surveys = {'1,2': 0, '60,48': 1};
    const saved = S.pack(s);
    s.world.surveys['1,2'] = 1;
    assert.deepEqual({...read(saved).world.surveys}, {'1,2': 0, '60,48': 1});
    const all = {};
    for (let i = 0; i < 80; i++) all[A.key(i % 10, Math.floor(i / 10))] = i % 2;
    s.world.surveys = all;
    assert.deepEqual({...roundTrip(s).world.surveys}, all);
    delete saved.world.surveys;
    assert.deepEqual({...read(saved).world.surveys}, {});
    assert.deepEqual({...S.restore(S.parse(source('save/123')), fresh()).world.surveys}, {});
    for (const surveys of [null, [], {'61,0': 0}, {'0,-1': 1}, {'01,2': 1}, {'1,2': false},
        {'1,2': -1}, {'1,2': 2}, {'1,2': 0.5}, {'1,2': '1'}]) {
        saved.world.surveys = surveys;
        assert.throws(() => read(saved), /调查/);
    }
});

test('运输机器人专属保留量支持新旧存档，采集机器人不追加字段', () => {
    const s = expedition(), [gather, haul, idle] = s.world.robots;
    gather.reserve = 42;
    haul.reserve = 11;
    idle.reserve = 999999;
    const saved = S.pack(s);
    assert.deepEqual(Array.from(saved.world.robots, r => r.reserve), [undefined, 11, 999999]);
    const loaded = read(saved);
    assert.deepEqual(Array.from(loaded.world.robots, r => r.reserve), [undefined, 11, 999999]);
    assert.equal('reserve' in loaded.world.robots[0], false);
    delete saved.world.robots[1].reserve;
    assert.equal(read(saved).world.robots[1].reserve, 0);
    for (const value of [-1, 0.5, 1000000, '1', false, null]) {
        saved.world.robots[1].reserve = value;
        assert.throws(() => read(saved), /保留量/);
    }
});

test('油箱以千分之一桶为最小单位，消除浮点尾差并拒绝可进位至整桶的编辑', () => {
    const saved = S.pack(fresh());
    for (const [value, expected] of [[0, 0], [0.001, 0.001], [0.1 + 0.2, 0.3], [0.999, 0.999]]) {
        saved.world.tank = value;
        assert.equal(read(saved).world.tank, expected);
    }
    for (const value of [0.0001, 0.9988, 0.9999, 1 - Number.EPSILON, 1]) {
        saved.world.tank = value;
        assert.throws(() => read(saved), /油箱/);
    }
});

test('旧版档案可补齐嵌套字段，不恢复已消耗的物品，不掩盖损坏数据', () => {
    const d = S.parse(source('save/123'));
    d.time = {day: 18, hour: 6};
    d.season = 'summer';
    delete d.startSeason;
    delete d.playerState.temp;
    delete d.durableSaveData.axe;
    delete d.boxSaveData.bag.size;
    d.boxSaveData.scienceTable.things.bagSize_1 = 1;
    d.boxSaveData.bigBox = {things: {iron: 2}};
    d.boxSaveData.bigBoxUpdate.things.bigBoxSize_1 = 1;
    d.boxSaveData.well = {size: 1};
    d.eventSaveData.tramp = {foodGot: 13.5};
    d.eventSaveData.miner = {};
    d.placeSaveData.forest = {resource: {tree: {amount: 0}}};
    d.robberSaveData = {stoled: {meat: 1}};
    d.campSaveData = {choice: 'fire'};
    d.dungeonSaveData = {deepest: 37};
    d.defaultWeapon = [null, 'axe'];
    d.tradeSaveData = [{trade: 'iron'}];
    d.buildingSaveData.farm = {own: true, list: [{type: 'wheatCrop', timeNow: 3.5}]};
    d.buildingSaveData.trap = {own: true, list: [{type: 'antiRogue', itemGet: 'humanMeat'}, {type: 'fruitTrap'}]};
    const s = roundTrip(S.restore(d, fresh()));
    assert.equal(s.startSeason, 'spring');
    assert.equal(s.playerState.temp.amount, 0);
    assert.equal(s.durableSaveData.axe, 0);
    assert.equal(s.boxSaveData.bag.size, game.BAG_BASE_SIZE + 1);
    assert.equal(s.boxSaveData.bigBox.size, game.BIG_BOX_BASE_SIZE + 4);
    assert.equal(s.boxSaveData.bigBox.things.iron, 2);
    assert.deepEqual({...s.boxSaveData.well.things}, {});
    assert.equal(s.eventSaveData.tramp.foodGot, 13.5);
    assert.equal(s.eventSaveData.tramp.experienced, false);
    assert.equal(s.eventSaveData.miner.experienced, false);
    assert.equal(s.placeSaveData.forest.visited, false);
    assert.deepEqual({...s.placeSaveData.forest.things}, {});
    assert.deepEqual({...s.placeSaveData.forest.resource.tree}, {amount: 0, count: 0});
    assert.equal(s.robberSaveData.stoled.meat, 1);
    assert.equal(s.robberSaveData.robber, false);
    assert.equal(s.campSaveData.picked, false);
    assert.equal(s.campSaveData.choice, 'fire');
    assert.equal(s.dungeonSaveData.deepest, 37);
    assert.equal(s.dungeonSaveData.stairCount, 1);
    assert.deepEqual([...s.defaultWeapon], ['noWeapon', 'axe']);
    assert.equal(s.tradeSaveData[0].time, game.TRADE_DATA.iron.time);
    assert.equal(s.buildingSaveData.farm.list[0].timeMax, game.CROP_DATA.wheatCrop.timeMax);
    assert.equal(s.buildingSaveData.trap.list[0].itemAmount, game.TRAP_DATA.antiRogue.itemGet.humanMeat);
    assert.equal(s.buildingSaveData.trap.list[1].succeed, false);
    for (const edit of [
        v => {v.placeSaveData.forest.resource.tree.amount = -1;},
        v => {v.buildingSaveData.trap.list[0].itemGet = 'fake';},
        v => {v.playerState.hp = null;},
        v => {delete v.boxSaveData.bag.things;},
        v => {v.eventSaveData.tramp.foodGot = -1;},
        v => {v.tradeSaveData[0].trade = 'constructor';},
        v => {v.currentEquip.hand = [];},
        v => {v.dungeonSaveData.deepest = 0;}
    ]) {
        const bad = structuredClone(d);
        edit(bad);
        assert.throws(() => S.restore(bad, fresh()), /存档/);
    }
});

test('双武器快捷栏允许空手与重复武器，保留全部物品、技能、装备和耐久消耗', () => {
    const s = fresh(), weapons = [];
    for (const [id, item] of Object.entries(game.ITEM_DATA)) {
        if (item.type === 'weapon') weapons.push(id);
        if (item.equipType) s.currentEquip[item.equipType] = id;
        if (item.durable) s.durableSaveData[id] = item.durable - 1;
        if (item.type === 'special') {
            assert(game.SKILL_DATA[item.upgrade], id);
            s.skill[item.upgrade] = (s.skill[item.upgrade] || 0) + 1;
        }
        if (game.TYPE_DATA[item.type] && id !== 'noWeapon') s.boxSaveData.bag.things[id] = 2;
    }
    for (const id of Object.keys(game.SCIENCE_DATA)) s.boxSaveData.scienceTable.things[id] = 1;
    for (const [kind, table] of Object.entries(game.BUILDING_UPDATE_DATA)) {
        for (const id of Object.keys(table)) s.boxSaveData[kind].things[id] = 1;
    }
    s.playerState.temp.amount = game.ITEM_DATA.icePotion.effect.temp * 32;
    const pairs = [['noWeapon', 'noWeapon'], ['axe', 'axe']];
    for (let i = 0; i < weapons.length; i += 2) pairs.push(weapons.slice(i, i + 2));
    for (const pair of pairs) {
        s.defaultWeapon = pair;
        const result = roundTrip(s);
        assert.deepEqual([...result.defaultWeapon], pair);
        assert.deepEqual(result.durableSaveData, s.durableSaveData);
        assert.deepEqual(result.currentEquip, s.currentEquip);
        assert.deepEqual(result.skill, s.skill);
        assert.deepEqual(result.boxSaveData.bag.things, s.boxSaveData.bag.things);
        assert.deepEqual(result.boxSaveData.scienceTable.things, s.boxSaveData.scienceTable.things);
        assert.equal(result.playerState.temp.amount, s.playerState.temp.amount);
    }
});

test('阵营技能、任务状态、商人、生产与所有陷阱收获在读档后继续使用', () => {
    for (const [choice, skill] of [['ice', 'blood'], ['fire', 'absorb']]) {
        const s = fresh();
        s.campSaveData.choice = choice;
        s.campSaveData.picked = true;
        s.skill[skill] = true;
        for (const [id, e] of Object.entries(game.EVENT_DATA)) {
            if (e.skill) s.skill[e.skill] = 4;
            s.eventSaveData[id].experienced = true;
            for (const item of Object.keys(e.get || {})) s.boxSaveData.bag.things[item] = 1;
        }
        s.eventSaveData.tramp.foodGot = 74.5;
        s.eventSaveData.townEvent.level = 2;
        s.tradeSaveData = Object.keys(game.TRADE_DATA)
            .filter(id => game.TRADE_DATA[id].type !== 'dungeon')
            .map(trade => ({trade, time: game.TRADE_DATA[trade].time - 0.125}));
        const b = s.buildingSaveData;
        b.trap.own = true;
        for (const [type, def] of Object.entries(game.TRAP_DATA)) {
            b.trap.list.push({type, succeed: false});
            for (const [itemGet, itemAmount] of Object.entries(def.itemGet)) {
                b.trap.list.push({type, itemGet, itemAmount, succeed: true});
            }
        }
        for (const [kind, recipes] of Object.entries({farm: game.CROP_DATA, alco: game.ALCO_DATA})) {
            b[kind].own = true;
            for (const [type, def] of Object.entries(recipes)) {
                b[kind].list.push({type, timeNow: 3, timeMax: def.timeMax});
            }
        }
        const restored = roundTrip(s);
        for (const field of ['campSaveData', 'skill', 'eventSaveData', 'tradeSaveData', 'buildingSaveData']) {
            assert.deepEqual(structuredClone(restored[field]), structuredClone(s[field]), field);
        }
        W.tick(restored, 5);
        W.dayOver(restored, 2);
        const after = roundTrip(restored);
        assert.equal(after.skill[skill], true);
        assert.equal(after.buildingSaveData.alco.list[0].timeNow, 8);
        assert.equal(after.eventSaveData.postTower.experienced, true);
    }
});

test('解析器不运行代码，拒绝原型字段、非有限值、递归和非 JSON 数据', () => {
    game.executed = false;
    for (const bad of [
        'var Filedata={};executed=true', 'var Filedata=(executed=true)', 'window.Filedata={}',
        '<script>executed=true</script>', '{"a":{"__proto__":{"bad":true}}}', '{"constructor":1}',
        '{"x":[{"prototype":true}]}', '{"x":1e999}', 'null', '{}{}', '[]',
        '{"a":'.repeat(40) + '0' + '}'.repeat(40)
    ]) assert.throws(() => S.parse(bad), /存档/);
    assert.equal(game.executed, false);
    assert.equal({}.bad, undefined);
    const withGetter = S.pack(fresh());
    Object.defineProperty(withGetter, 'trap', {get() {game.executed = true;}, enumerable: true});
    assert.throws(() => S.restore(withGetter, fresh()), /存档/);
    assert.equal(game.executed, false);
});

test('无效编辑不污染当前运行状态，危险场景不可存档', () => {
    const live = expedition(), source = S.pack(live), before = JSON.stringify(live);
    const mutations = [
        d => {d.schemaVersion = 100;}, d => {delete d.world;}, d => {d.currentScene = 'forest';},
        d => {d.time.hour = 24;}, d => {d.time.day = -1;}, d => {d.playerState.hp.amount = -0.01;},
        d => {d.season = 'rain';}, d => {d.defaultWeapon = ['wood'];}, d => {d.currentEquip.hand = 'shoe';},
        d => {d.skill.fake = 1;}, d => {d.boxSaveData.bag.things.wood = -2;},
        d => {d.boxSaveData.bag.size = 1e9;}, d => {d.boxSaveData.bag.things.automation = 3;},
        d => {d.boxSaveData.scienceTable.things.fuel = 1;}, d => {d.placeSaveData.mine.resource.mine = {};},
        d => {d.placeSaveData.town.things.wood = 1e9;}, d => {d.dungeonSaveData.stairData['9999999999'] = 1;},
        d => {d.world.active = '9,0';}, d => {d.world.pos = {x: 3, y: 7};}, d => {d.world.pos.x = -1;},
        d => {d.world.tank = 1;}, d => {d.world.tank = -0.25;},
        d => {d.world.vehicles[0].x = 61;}, d => {d.world.roads['01,0'] = true;},
        d => {d.world.seen['0,49'] = true;}, d => {d.world.bases[end].x = 3;},
        d => {d.world.bases[end].buildings.trap.list[0].type = 'fake';},
        d => {d.world.bases[end].buildings.farm.list = Array(200).fill(0);},
        d => {d.world.radio.fixed.signal8 = true;}, d => {d.world.robots[0].charge = R.CHARGE + 1;},
        d => {d.world.robots[0].elapsed = -1;}, d => {d.world.robots[0].target = 'fake';},
        d => {d.world.robots[0].type = 'smith';}, d => {d.world.robots[1].id = 1;},
        d => {d.world.robots[1].home = end;}, d => {d.world.robots = Array(1024).fill(0);}
    ];
    for (const modify of mutations) {
        const bad = structuredClone(source);
        modify(bad);
        assert.throws(() => S.restore(bad, live), /存档/, String(modify));
        assert.equal(JSON.stringify(live), before);
    }
    assert.throws(() => S.pack({...live, currentScene: 'dungeon'}), /地图/);
    assert.throws(() => S.pack({...live, mstState: {hp: 1}}), /战斗/);
    assert.throws(() => S.pack({...live, isDueling: true}), /交易/);
});
