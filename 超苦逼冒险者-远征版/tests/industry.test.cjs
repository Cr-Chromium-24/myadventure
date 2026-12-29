'use strict';

// Run with node tests/industry.test.cjs. No browser, external packages or player save required.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const game = vm.createContext({jQuery: {}, React: {}});
vm.runInContext('window = this', game);
function load(name) {
    const file = path.join(__dirname, '..', 'src', name + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), game, {filename: file});
}
['lib', 'data_item', 'data_studio', 'data_event', 'data_place', 'data_mst', 'data_dungeon'].forEach(load);
const original = Object.fromEntries(['ITEM_DATA', 'PLACE_DATA', 'SCIENCE_DATA', 'MST_DATA', 'EVENT_DATA']
    .map(key => [key, new Set(Object.keys(game[key]))]));
['expedition-data', 'expedition-snow','expedition-gate-sites','expedition-gate','expedition-gate-duel', 'data', 'expedition-atlas'].forEach(load);

const {ITEM_DATA: items, SCIENCE_DATA: science, PLACE_DATA: sites, PLACE_INIT: initial,
    EVENT_DATA: events, MST_DATA: enemies, BUILDING_DATA: buildings, ExpData: {plans}} = game;
const materials = ['stone', 'scrap', 'copperOre', 'wire', 'crudeOil', 'fuel', 'battery', 'circuit'];
const labs = ['surveying', 'oilRefining', 'motorTech', 'railTech', 'wiring', 'gridTech', 'automation', 'aviation'];
const quests = ['postOrchard', 'postDepot', 'postPump', 'postTower'];
const places = ['orchard', 'scrapyard', 'copperRidge', 'oilField', 'observatory', 'crater'];
function added(key, names) {
    const current = Object.keys(game[key]);
    assert.deepEqual(current.filter(id => !original[key].has(id)).sort(), [...names].sort(), key);
    for (const id of original[key]) assert.ok(game[key][id], 'Missing original ' + id);
}
const snowGoods = ['frostResin','bellOre','dayBerry','starSand','whistle','bellHeart','nightCore','auroraShard',
    'pineBoots','dayWine','switchBlade','ringRifle','sunWand','ferryMail','nightWatch','auroraLantern'];
const seaGoods = ['pearlFog','shellPlate','whaleAmber','tidePatch','glowKelp','tideSoup','tideLens','shellBoot','whaleCharm'];
const gateGoods = ['gateInk','gateFlint','gateDust','gateNib','gateWax','gateGlass','gateStar','gateFoil','gateCell',
    'gateEdge','gateGun','gateRod','gateAxe','gateRifle','gateStaff','gateDawn','gateCoat','gateGlove','gateBand','gateChain','gateBoots'];
const gate = game.ExpGate, gateFoes = Object.keys(gate.foes);
added('ITEM_DATA', materials.concat(labs,snowGoods,seaGoods,gateGoods));
added('SCIENCE_DATA', labs);
added('EVENT_DATA', quests.concat(['snowStart','snowTimber','snowBrass','snowDay','snowChord','snowBell',
    'snowCross','snowStop','snowRide','snowLamp','snowNight'],gateFoes,Object.values(gate.tasks).map(t=>t.flag),
    Array.from(game.ExpGateDuel.echoes,e=>e.flag)));
added('MST_DATA', ['scrapMole','echoWarden','railRat','resinStag','chimeBat','glassMoth','iceOar','ashHound',
    'rootKing','bronzeMaw','sunQueen','bellWhale','lastDriver','polarHunt',...gateFoes]);
places.push(...gate.ids);
places.push('switchyard','rootwood','brassPit','dayGarden','bellFerry','platformZero');
added('PLACE_DATA', places);
assert.deepEqual(Object.keys(plans).sort(),
    ['base', 'road', 'rail', 'car', 'train', 'plane', 'gatherer', 'hauler', 'maker', 'airstrip', 'generator','solar','store'].sort());
assert.equal(game.MAKE_DATA.bullet.amount,3);

function checkList(list, allowVitals = false) {
    assert.ok(Object.keys(list).length);
    for (const [id, n] of Object.entries(list)) {
        assert.ok(items[id] || (allowVitals && game.STATE_DATA[id]), 'Unknown item ' + id);
        assert.ok(Number.isInteger(n) && n > 0, 'Invalid count for ' + id);
    }
}
for (const id of materials.concat(snowGoods,seaGoods,gateGoods)) {
    const item = items[id];
    const recipe = game.MAKE_DATA[id] || game.ALCHEMY_DATA[id];
    if (recipe && (snowGoods.includes(id)||gateGoods.includes(id))) {
        assert.ok(events[recipe.event]);
        checkList(recipe.require);
    }
    assert.ok(game.TYPE_DATA[item.type] && item.name && item.desc && item.value > 0, id);
}
for (const id of labs) {
    assert.ok(items[id].name && items[id].desc && science[id].timeNeed > 0, id);
    checkList(science[id].require);
    const visited = new Set();
    for (let cursor = id; cursor; cursor = science[cursor].science) {
        assert.ok(science[cursor] && !visited.has(cursor), 'Broken prerequisite at ' + cursor);
        visited.add(cursor);
    }
    assert.ok(visited.has('meterial'));
}
for (const [name, plan] of Object.entries(plans)) {
    assert.ok(plan.name && plan.desc && labs.includes(plan.science) && plan.hours > 0, name);
    checkList(plan.require);
}
for (const id of places.concat(['river', 'mine', 'ruins'])) {
    const place = sites[id];
    assert.ok(game.ExpAtlas.sites[id] && initial[id] && !initial[id].visited, id);
    if (place.requireEvent) assert.ok(game.EVENT_INIT[place.requireEvent]);
    if (place.science) assert.ok(science[place.science]);
    checkList(place.things);
    for (const [key, node] of Object.entries(place.resource)) {
        assert.ok(node.name && node.action && node.timeNeed > 0 && node.circle > 0 && node.initAmount > 0, key);
        assert.equal(initial[id].resource[key].amount, node.initAmount, key);
        assert.equal(initial[id].resource[key].count, 0, key);
        checkList(node.things);
        checkList(node.require, true);
    }
    for (const [key, state] of Object.entries(place.mst||{})) {
        assert.ok(enemies[key] && state.balancedAmount > 0);
        assert.equal(initial[id].mst[key].amount, state.balancedAmount);
        checkList(enemies[key].reward);
        for (const [drop, probability] of Object.entries(enemies[key].chanceGet || {})) {
            assert.ok(items[drop] && probability > 0 && probability <= 1);
        }
    }
}
for (const [index, id] of quests.entries()) {
    const quest = events[id];
    assert.equal(quest.event, quests[index - 1]);
    assert.ok(quest.expeditionQuest && quest.d_1.length && quest.d_2);
    assert.equal(game.EVENT_INIT[id].experienced, false);
    assert.equal(places.filter(site => sites[site].event?.[id]).length, 1);
    checkList(quest.want);
    checkList(quest.get);
}

// Verify the recipe graph without using any of the optional postal rewards.
const known = new Set(['meterial', 'tool']);
const obtainable = new Set(['pickaxe', 'axe', 'paper', 'part']);
const mapped = new Set(['tramp', 'miner', 'map_1', 'map_2', 'map_3']);
const hasCosts = costs => Object.keys(costs).every(id => obtainable.has(id) || game.STATE_DATA[id]);
let before;
do {
    before = known.size + obtainable.size;
    for (const site of Object.values(sites)) {
        if (site.requireEvent && !mapped.has(site.requireEvent)) continue;
        if (site.science && !known.has(site.science)) continue;
        if (site.season || site.huntDesc?.startsWith('干掉')) continue;
        for (const node of Object.values(site.resource || {})) {
            if (!node.event && hasCosts(node.require)) Object.keys(node.things).forEach(id => obtainable.add(id));
        }
        for (const id of Object.keys(site.mst || {})) {
            Object.keys(enemies[id].reward).forEach(item => obtainable.add(item));
            Object.keys(enemies[id].chanceGet || {}).forEach(item => obtainable.add(item));
        }
    }
    for (const id of labs) {
        if (known.has(science[id].science) && hasCosts(science[id].require)) known.add(id);
    }
    for (const id of materials) {
        const recipe = game.MAKE_DATA[id];
        if (recipe && known.has(recipe.science) && hasCosts(recipe.require)) obtainable.add(id);
    }
} while (known.size + obtainable.size > before);
for (const id of labs) assert.ok(known.has(id), 'Unreachable technology ' + id);
for (const id of materials) assert.ok(obtainable.has(id), 'Unreachable material ' + id);
for (const [id, plan] of Object.entries(plans)) assert.ok(hasCosts(plan.require), 'Unreachable plan ' + id);

// Compare the sale value of every batch to the inputs, using vanilla getValue semantics here.
function value(id) {
    const item = items[id];
    if (item.value) return item.value;
    if (item.effect) return Object.values(item.effect).reduce((total, n) => total + Math.max(0, n), 0);
    return cost(game.MAKE_DATA[id].require);
}
function cost(list) {
    return Object.entries(list).reduce((total, [id, n]) => total + value(id) * n, 0);
}
for (const table of [game.MAKE_DATA, game.ALCHEMY_DATA]) {
    for (const id of materials.filter(id => table[id])) {
        const recipe = table[id];
        checkList(recipe.require);
        assert.ok(recipe.timeNeed > 0 && recipe.science && known.has(recipe.science));
        assert.ok(value(id) * (recipe.amount || 1) <= cost(recipe.require), 'Inflated sale value ' + id);
    }
}
assert.equal(game.MAKE_DATA.fuel.amount, 3);
assert.equal(game.MAKE_DATA.battery.amount, 2);
assert.equal(game.ALCHEMY_DATA.fuel.require.alco, 1);

// Finite-stock material ledger from a fresh bag to a second base, road and working car.
// Travel, meals and sleep are excluded. No trades, random loot, seasonal regrowth or postal quests.
const bag = {...game.BOX_INIT.bag.things};
const used = {};
const techniques = new Set();
const constructed = new Set();
const stock = structuredClone(initial);
function spend(id, n) {
    assert.ok(bag[id] >= n, 'Insufficient ' + id);
    bag[id] -= n;
}
function gather(place, key, times) {
    const node = sites[place].resource[key];
    const pile = stock[place].resource[key];
    assert.ok(pile.amount >= times);
    pile.amount -= times;
    for (const [id, n] of Object.entries(node.require)) {
        if (game.STATE_DATA[id]) continue;
        const durability = items[id].durable;
        assert.ok(durability > 0);
        const wear = (used[id] || 0) + n * times;
        spend(id, Math.floor(wear / durability));
        used[id] = wear % durability;
        if (used[id]) assert.ok(bag[id]);
    }
    for (const [id, n] of Object.entries(node.things)) bag[id] = (bag[id] || 0) + n * times;
}
function pay(definition, n = 1) {
    if (definition.science) assert.ok(techniques.has(definition.science), definition.science);
    if (definition.building) assert.ok(constructed.has(definition.building), definition.building);
    for (const [id, amount] of Object.entries(definition.require)) spend(id, amount * n);
}
function craft(id, n) {
    assert.ok(constructed.has('makeTable'));
    pay(game.MAKE_DATA[id], n);
    bag[id] = (bag[id] || 0) + (game.MAKE_DATA[id].amount || 1) * n;
}
function study(id) {
    assert.ok(constructed.has('scienceTable'));
    pay(science[id]);
    techniques.add(id);
}
gather('forest', 'fruitCluster', 3);
assert.ok(value('fruit') * 8 > 50);
spend('fruit', 8); // tramp
gather('forest', 'tree', 16);
gather('town', 'part', 10);
bag.pickaxe = 1; // miner
for (const id of ['makeTable', 'scienceTable', 'bigBox', 'sleepPlace']) {
    pay(buildings[id]);
    constructed.add(id);
}
study('meterial');
study('tool');
craft('paper', 1);
study('surveying');
gather('river', 'gravel', 3);
gather('mine', 'ironMine', 8);
craft('pickaxe', 1);
gather('mine', 'ironMine', 9);
craft('part', 17);
pay(plans.base);
pay(plans.road);
gather('oilField', 'pump', 2);
gather('scrapyard', 'chassis', 4);
study('oilRefining');
craft('fuel', 2);
study('motorTech');
pay(plans.car);
assert.equal(bag.fuel, 4);
console.log('Industry OK: 8 technologies, 8 materials, 13 plans, 6 sites and 4 postal quests.');
console.log('Starter ledger OK: 2 bases, 1 road tile, 1 car with 4 fuel left, no regrowth or trading.');
