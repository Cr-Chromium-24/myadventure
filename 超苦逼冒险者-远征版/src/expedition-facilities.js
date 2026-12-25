// 农田、酿酒桶和陷阱沿用手动操作的槽位。成熟、捕获、产水和制肥由世界时钟推进。
(function (global) {
    'use strict';
    const tables = {farm: CROP_DATA, alco: ALCO_DATA, trap: TRAP_DATA};
    const supplies = {well: ['water'], toilet: ['shit'], marshGasTank: ['collect', 'saltpeter', 'saltCycle', 'shit', 'hay', 'fruit', 'veg', 'seed', 'wheat']};
    const feedLimit = 4, maxStock = 1e12;
    const has = (obj, id) => !!obj && typeof id === 'string' && Object.prototype.hasOwnProperty.call(obj, id);
    const count = (obj, id) => has(obj, id) ? obj[id] : 0;
    const quantity = n => Number.isSafeInteger(n) && n >= 0 && n <= maxStock;
    const owns = (base, id) => !!(base && has(base.buildings, id) && base.buildings[id].own);
    const things = (base, id) => base.boxes[id] && base.boxes[id].things;
    const skill = (s, id) => 1 + count(s.skill, id) * SKILL_DATA[id].buff;
    const tech = s => (s.boxSaveData && s.boxSaveData.scienceTable && s.boxSaveData.scienceTable.things) || {};
    function level(s, type) {
        const learned = tech(s);
        return Object.keys(learned).filter(id => learned[id] && has(ITEM_DATA, id) && ITEM_DATA[id].type === type).length;
    }
    function baseOf(s, r) {
        const bases = s.world && s.world.bases;
        const base = has(bases, r.home) && bases[r.home];
        const box = owns(base, 'bigBox') && base.boxes && base.boxes.bigBox;
        return box && box.things && Number.isInteger(box.size) && box.size > 0 ? base : null;
    }
    function handles(target) {
        return has(tables, target) || has(supplies, target);
    }
    function valid(target, item) {
        if (has(tables, target)) return item === 'collect' || has(tables[target], item);
        return has(supplies, target) && supplies[target].includes(item);
    }
    function name(target) {
        if (target === 'marshGasTank') return '沼气池';
        return handles(target) ? BUILDING_DATA[target].name : '';
    }
    function built(base, target) {
        if (target !== 'marshGasTank') return owns(base, target);
        const upgrades = things(base, 'toiletUpdate');
        return !!(owns(base, 'toilet') && upgrades && upgrades.showerPlace && upgrades.marshGasTank);
    }
    function targets(s, r) {
        const base = baseOf(s, r);
        return base ? Object.keys(tables).concat(Object.keys(supplies)).filter(id => built(base, id)) : [];
    }
    function items(s, r, target) {
        const base = baseOf(s, r);
        if (!base || !handles(target) || !built(base, target)) return [];
        if (has(supplies, target)) return supplies[target].slice();
        const table = tables[target];
        return ['collect'].concat(Object.keys(table).filter(id => !table[id].science || tech(s)[table[id].science]));
    }
    function label(target, item) {
        if (!valid(target, item)) return '';
        if (target === 'well') return '提取井水';
        if (target === 'toilet') return '收集粪便';
        if (target === 'marshGasTank' && item === 'saltpeter') return '只收硝石';
        if (target === 'marshGasTank' && item === 'saltCycle') return '收硝石并补粪';
        if (target === 'marshGasTank') return item === 'collect' ? '只收肥料' : ITEM_DATA[item].name + '制肥';
        if (item === 'collect') return '只收获';
        const recipe = tables[target][item];
        if (target === 'trap') return item === 'antiRogue' ? '防盗陷阱' : ITEM_DATA[Object.keys(recipe.require)[0]].name + '诱饵';
        if (target === 'farm') return recipe.desc.slice(1, -1) + ' · 循环种植';
        return ITEM_DATA[Object.keys(recipe.require)[0]].name + ' → ' + ITEM_DATA[recipe.itemGet].name;
    }
    function outputs(target, item) {
        if (!valid(target, item)) return [];
        if (target === 'marshGasTank') return [item === 'saltpeter' || item === 'saltCycle' ? 'saltpeter' : 'fertilizer'];
        if (has(supplies, target)) return [item];
        const table = tables[target];
        const recipes = item === 'collect' ? Object.values(table) : [table[item]];
        const ids = new Set();
        for (const recipe of recipes) {
            if (target === 'trap') Object.keys(recipe.itemGet).forEach(id => ids.add(id));
            else ids.add(recipe.itemGet);
        }
        return Array.from(ids);
    }

    // 在临时清单上扣原料和电池，用腾出的格子接收成品。开工只检查预计产物，不提前入库。
    function checkBox(job, products) {
        const {r, info, box, limit} = job, stock = box.things;
        const cost = Object.assign({}, info.need), next = {};
        if (!r.charge) cost.battery = (cost.battery || 0) + 1;
        let space = box.size - Object.keys(stock).length;
        for (const [id, n] of Object.entries(cost)) {
            const have = count(stock, id);
            if (!quantity(have) || !quantity(n)) return '原料库存数量异常';
            if (have < n) return id === 'battery' ? '所属基地的大箱子缺电池' : '原料不足，缺少' + ITEM_DATA[id].name;
            next[id] = have - n;
            if (!next[id]) space++;
        }
        // 随机陷阱只要存在可入库的结果即可布置，捕获后再按实际掉落检查。
        let reason = '所属基地的大箱子已满';
        for (const [id, n] of Object.entries(products)) {
            const have = has(next, id) ? next[id] : count(stock, id);
            if (!quantity(have) || !quantity(n) || have + n > maxStock) return '成品库存数量异常';
            if (limit && have + n > limit) {
                reason = have >= limit ? '已达库存上限' : '整批产物将超出库存上限';
                continue;
            }
            if (!have && space <= 0) continue;
            if (info.kind === 'collect') next[id] = have + n;
            job.next = next;
            return '';
        }
        return reason;
    }
    function collect(job, id, amount, action) {
        const {info, box} = job;
        Object.assign(info, {kind: 'collect', action, amount, hours: 0.25, stock: count(box.things, id)});
        if (!quantity(amount) || !amount) return '收获数量异常';
        return checkBox(job, {[id]: amount});
    }
    function remove(stock, id, n) {
        if (n && !(stock[id] -= n)) delete stock[id];
    }

    function batches(job) {
        const {s, base, target, item, slots, box, info} = job;
        const table = tables[target], recipe = table[item], work = base.buildings[target];
        const list = work.list, size = 2 + level(s, target + 'SizeBonus');
        if (!Array.isArray(list) || list.some(e => !e || !has(table, e.type))) return '生产队列异常';
        if (recipe && recipe.science && !tech(s)[recipe.science]) return '请先研究' + ITEM_DATA[recipe.science].name;
        const trap = target === 'trap', manage = skill(s, 'manage');
        const bonus = trap ? 1 + 0.5 * level(s, 'trapGet') : skill(s, target);
        const amount = n => Math.round(n * bonus);
        const delay = e => (e.timeMax || table[e.type].timeMax) / manage - (e.timeNow || 0);
        const ready = e => trap ? e.succeed : delay(e) <= 0;
        const matching = item === 'collect' ? list : list.filter(e => e.type === item);
        const ripe = matching.filter(ready);
        info.detail = '占用 ' + list.length + '/' + size + ' 格 · 可收 ' + ripe.length + ' 批';
        if (ripe.length) {
            // 一种收获超限时，仍可收取其他成熟作物或猎物。
            let blocked;
            for (const entry of ripe) {
                const data = table[entry.type];
                if (trap && !has(data.itemGet, entry.itemGet)) return '陷阱产物异常';
                const id = trap ? entry.itemGet : data.itemGet;
                const n = amount(trap ? (entry.itemAmount === undefined ? data.itemGet[id] : entry.itemAmount) : data.itemAmount);
                blocked = collect(job, id, n, '收获');
                if (blocked) continue;
                info.detail += ' · ' + ITEM_DATA[id].name + ' ×' + n;
                job.commit = () => {
                    list.splice(list.indexOf(entry), 1);
                    work.size = size;
                    work.hint = list.some(ready);
                };
                return '';
            }
            return blocked;
        }

        const winter = !trap && s.season === 'winter';
        const speed = target === 'farm' && s.season === 'spring' ? 2 : 1;
        if (matching.length && !trap && !winter) {
            info.detail += ' · 约 ' + Math.ceil(Math.min(...matching.map(delay)) / speed * 10) / 10 + ' 小时后可收';
        }
        if (!recipe) return trap ? '等待捕获' : winter ? '冬季暂停生长和发酵' : '等待成熟';
        info.action = {farm: '播种', alco: '酿造', trap: '布置陷阱'}[target];
        info.hours = recipe.timeNeed || 1;
        info.need = Object.assign({}, recipe.require);
        const products = {};
        if (trap) {
            const chance = Math.min(100, Math.round(100 * recipe.chance * (1 + 0.5 * level(s, 'trapChance'))));
            info.detail += chance ? ' · 每日捕获率 ' + chance + '%' : ' · 防盗触发';
            for (const [id, n] of Object.entries(recipe.itemGet)) products[id] = amount(n);
        } else {
            const id = recipe.itemGet;
            info.amount = amount(recipe.itemAmount);
            info.stock = count(box.things, id);
            info.detail += ' · 每批' + ITEM_DATA[id].name + ' ×' + info.amount;
            // 两个纯化配方都产酒精，需一起计算已在生产的数量，包含手动开工的批次。
            products[id] = info.amount;
            for (const e of list) if (table[e.type].itemGet === id) products[id] += amount(table[e.type].itemAmount);
        }
        if (winter) return '冬季只收获，不开工';
        if (slots && matching.length >= slots) return trap ? '等待捕获' : '等待成熟';
        if (list.length >= size) return name(target) + '暂无空位';
        info.kind = 'start';
        const blocked = checkBox(job, products);
        if (blocked) return blocked;
        job.commit = () => {
            work.size = size;
            list.push(trap ? {type: item, succeed: false} : {type: item, timeMax: recipe.timeMax, timeNow: 0});
        };
        return '';
    }

    function containers(job) {
        const {s, base, target, info, box, limit} = job;
        const tank = target === 'marshGasTank', well = target === 'well';
        const salt = tank && (job.item === 'saltpeter' || job.item === 'saltCycle');
        const item = job.item === 'saltCycle' ? 'shit' : job.item;
        const source = base.boxes[salt ? 'saltTray' : target === 'toilet' ? 'shit' : target];
        if (!source || !source.things) return '设施容器不存在';
        const id = salt ? 'saltpeter' : tank ? 'fertilizer' : item, available = count(source.things, id);
        info.stock = count(box.things, id);
        if (!quantity(available) || !quantity(info.stock)) return '库存数量异常';
        info.detail = name(target) + ' · ' + ITEM_DATA[id].name + ' ×' + available;
        if (well && s.season === 'winter') return '冬季井水结冰';
        if (limit && info.stock >= limit) return '已达库存上限';
        if (available) {
            const n = Math.min(8, available, limit ? limit - info.stock : Infinity);
            const blocked = collect(job, id, n, well ? '提水' : salt ? '收硝石' : tank ? '收肥' : '收集粪便');
            if (blocked) return blocked;
            job.commit = () => remove(source.things, id, n);
            return '';
        }
        if (!tank) return well ? '等待井水补充' : '等待卫生间产生粪便';
        if (item === 'collect') return '等待肥料';
        if (item === 'saltpeter') return '等待硝石';

        // 每种料每天消耗一份，至少留出一格给肥料。计入玩家已投放的所有原料。
        const vat = base.boxes.marshGasTank;
        const pool = vat.things, current = count(pool, item), scale = salt ? 1 : skill(s, 'manage');
        const materials = Object.keys(pool).filter(k => k !== 'fertilizer');
        info.detail = '池中' + ITEM_DATA[item].name + ' ×' + current + (salt ? ' · 每份产硝石 1' : ' · 每份产肥 ' + scale);
        if (materials.some(k => !quantity(pool[k]))) return '沼气池数量异常';
        if (current >= feedLimit) return '已备足原料，等待转化';
        if (materials.length + (current ? 0 : 1) >= vat.size) return '沼气池需为肥料留一格';
        const pending = materials.reduce((sum, k) => sum + (salt && k === 'saltpeter' ? 0 : pool[k]), 0);
        const capacity = Math.floor(((limit || maxStock) - info.stock) / scale) - pending;
        if (capacity < 1) return '在产' + ITEM_DATA[id].name + '将达到库存上限';
        const toilet = things(base, 'shit');
        const local = item === 'shit' ? count(toilet, item) : 0, stored = count(box.things, item);
        if (!quantity(local) || !quantity(stored)) return '原料数量异常';
        const n = Math.min(feedLimit - current, capacity, local + stored);
        if (!n) return salt && pending ? '等待池中原料转化' : '缺少' + ITEM_DATA[item].name + '，等待补料';
        const direct = Math.min(n, local);
        if (n > direct) info.need[item] = n - direct;
        Object.assign(info, {kind: 'start', hours: 0.25, action: '补料', amount: n * scale});
        info.detail += ' · 补入 ' + n + ' 份';
        const blocked = checkBox(job, {[id]: (pending + n) * scale});
        if (blocked) return blocked;
        job.commit = () => {
            remove(toilet, item, direct);
            pool[item] = current + n;
        };
        return '';
    }

    function prepare(s, r, order) {
        const {target, item, slots = 1, limit = 0} = order || {};
        const info = {reason: '', hours: 0, amount: 0, stock: 0, need: {}, action: '', detail: '', kind: ''};
        const fail = reason => { info.reason = reason; return {info}; };
        if (!valid(target, item)) return fail('无效的设施或配方');
        const base = baseOf(s, r);
        if (!base) return fail('所属基地需要大箱子');
        if (!built(base, target)) return fail(target === 'marshGasTank' ? '卫生间需升至 2 级' : '本基地尚未建造' + name(target));
        if (!Number.isInteger(limit) || limit < 0 || limit > 999999) return fail('库存上限须为 0 到 999999 的整数');
        if (!Number.isSafeInteger(slots) || slots < 0 || slots > 128) return fail('在产批数须为 0 到 128 的整数');
        const charge = global.ExpRobots ? global.ExpRobots.CHARGE : 4;
        if (!Number.isInteger(r.charge) || r.charge < 0 || r.charge > charge) return fail('机器人电量异常');
        const job = {s, r, base, box: base.boxes.bigBox, target, item, slots, limit, info, charge: (r.charge || charge) - 1};
        info.reason = has(tables, target) ? batches(job) : containers(job);
        return job;
    }
    function describe(s, r, order) {
        return prepare(s, r, order).info;
    }
    function deliver(s, r, order, kind) {
        // 另一台机器人或玩家可能先完成同一操作。重新检查，不能用收获进度直接开工。
        const job = prepare(s, r, order);
        if (job.info.reason || (kind !== undefined && job.info.kind !== kind)) return 0;
        for (const [id, n] of Object.entries(job.next)) {
            if (n) job.box.things[id] = n;
            else delete job.box.things[id];
        }
        job.commit();
        r.charge = job.charge;
        return job.info.kind === 'collect' ? job.info.amount : -1;
    }
    global.ExpFacilities = {handles, valid, name, targets, items, label, outputs, describe, deliver};
})(window);
