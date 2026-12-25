// 制作机器人只使用所属基地的大箱子。计时、排队、暂停与累计产量由 ExpRobots 负责。
(function (global) {
    'use strict';
    const has = (obj, key) => obj && typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key);
    const goods = id => has(ITEM_DATA, id) && has(TYPE_DATA, ITEM_DATA[id].type);
    const facility = (base, id) => !!(base && has(base.buildings, id) && base.buildings[id].own);
    const maxStock = 1e12; // 与存档中单种物品的数量上限一致。
    const count = (stock, id) => has(stock, id) ? stock[id] : 0;
    const quantity = n => Number.isSafeInteger(n) && n >= 0 && n <= maxStock;

    // 沿用手动炊具从表尾优先匹配的规则。单主料菜固定配水，绝不拿其他库存随意填第二格。
    const dishes = Object.create(null);
    for (const row of COOK_DATA) {
        const [a, b = 'water'] = row.require;
        if (!goods(a) || !goods(b) || a === b) continue;
        for (let i = COOK_DATA.length - 1; i >= 0; i--) {
            const recipe = COOK_DATA[i], ingredients = recipe.require;
            const match = ingredients.length === 1 ? ingredients[0] === a || ingredients[0] === b
                : ingredients.includes(a) && ingredients.includes(b);
            if (!match) continue;
            const pairs = dishes[recipe.name] || (dishes[recipe.name] = []);
            if (!pairs.some(pair => pair[a] && pair[b])) pairs.push({[a]: 1, [b]: 1});
            break;
        }
    }
    const tables = {makeTable: MAKE_DATA, cooker: dishes, alchemyTable: ALCHEMY_DATA, magicTable: MAGIC_DATA};
    const camp = global.ExpFacilities;
    function name(target) {
        if (target === 'power') return '机器人维护';
        if (camp && camp.handles(target)) return camp.name(target);
        return has(tables, target) ? BUILDING_DATA[target].name : '';
    }
    function label(target, item) {
        if (target === 'power') return '电池保供';
        if (camp && camp.handles(target)) return camp.label(target, item);
        return goods(item) ? ITEM_DATA[item].name : '';
    }
    function outputs(target, item) {
        if (target === 'power' && item === 'battery') return ['battery'];
        if (camp && camp.handles(target)) return camp.outputs(target, item);
        return valid(target, item) ? [item] : [];
    }
    function valid(target, item) {
        if (target === 'power') return item === 'battery';
        if (camp && camp.handles(target)) return camp.valid(target, item);
        return !!(has(tables, target) && has(tables[target], item) && goods(item));
    }
    function baseOf(s, r) {
        return has(s.world.bases, r.home) ? s.world.bases[r.home] : null;
    }
    function warehouse(base) {
        const box = facility(base, 'bigBox') && base.boxes && base.boxes.bigBox;
        return box && box.things && Number.isInteger(box.size) && box.size > 0 ? box : null;
    }
    function knowledge(s) {
        return (s.boxSaveData && s.boxSaveData.scienceTable && s.boxSaveData.scienceTable.things) || {};
    }
    function locked(s, base, target, recipe) {
        if (!facility(base, target)) return '本基地尚未建造' + name(target);
        if (recipe.building && !facility(base, recipe.building)) return '本基地还需要' + BUILDING_DATA[recipe.building].name;
        if (recipe.science && !knowledge(s)[recipe.science]) return '请先研究' + ITEM_DATA[recipe.science].name;
        if (recipe.event && !(s.eventSaveData && s.eventSaveData[recipe.event] && s.eventSaveData[recipe.event].experienced)) {
            return '尚未完成前置事件「' + EVENT_DATA[recipe.event].name + '」';
        }
        return '';
    }
    function targets(s, r) {
        const base = baseOf(s, r);
        if (!warehouse(base)) return [];
        const choices = Object.keys(tables).filter(id => facility(base, id)).concat(camp ? camp.targets(s,r) : []);
        if (facility(base,'makeTable') && knowledge(s).wiring) choices.push('power');
        return choices;
    }
    function items(s, r, target) {
        if (target === 'power') return targets(s,r).includes('power') ? ['battery'] : [];
        if (camp && camp.handles(target)) return camp.items(s,r,target);
        const base = baseOf(s, r);
        if (!warehouse(base) || !has(tables, target) || !facility(base, target)) return [];
        return Object.keys(tables[target]).filter(item =>
            valid(target, item) && !locked(s, base, target, tables[target][item]));
    }
    function duration(s, base, target, recipe) {
        if (target === 'cooker') {
            const upgrades = base.boxes.cookerUpdate;
            const level = upgrades ? Object.keys(upgrades.things).length : 0;
            return COOK_TIME_NEED * Math.pow(COOK_SPEED_MUL, level);
        }
        if (target !== 'makeTable') return recipe.timeNeed;
        const tech = knowledge(s);
        const level = Object.keys(tech).filter(id => tech[id] && ITEM_DATA[id] && ITEM_DATA[id].type === 'makeSpeed').length;
        return recipe.timeNeed * Math.pow(MAKE_SPEED_MUL, level);
    }
    function ingredients(pairs, box, item) {
        const stock = box.things;
        const ready = pairs.filter(pair => Object.keys(pair).every(id => stock[id] >= pair[id]));
        // 满箱时优先选能用尽一组材料、空出成品位置的搭配。
        if (!stock[item] && Object.keys(stock).length >= box.size) {
            const freesSlot = ready.find(pair => Object.keys(pair).some(id => stock[id] === pair[id]));
            if (freesSlot) return freesSlot;
        }
        return ready[0] || pairs[0];
    }

    // 预览和交付均重新核对库存。所有变化先写入本批清单，确认整批可入库后再提交。
    function prepare(s, r, order) {
        const info = {reason: '', hours: 0, amount: 0, stock: 0, need: {}};
        const fail = reason => { info.reason = reason; return {info}; };
        const {target, item, limit = 0} = order || {};
        if (!valid(target, item)) return fail('无效的工作台或配方');
        const base = baseOf(s, r), box = warehouse(base);
        if (!box) return fail('所属基地需要大箱子');
        const recipe = tables[target][item], stock = box.things;
        info.hours = duration(s, base, target, recipe);
        info.amount = recipe.amount || 1;
        info.stock = count(stock, item);
        info.need = Object.assign({}, target === 'cooker' ? ingredients(recipe, box, item) : recipe.require);
        const problem = locked(s, base, target, recipe);
        if (problem) return fail(problem);
        if (!Number.isInteger(limit) || limit < 0 || limit > 999999) return fail('库存上限须为 0 到 999999 的整数');
        const charge = global.ExpRobots ? global.ExpRobots.CHARGE : 4;
        if (!Number.isInteger(r.charge) || r.charge < 0 || r.charge > charge) return fail('机器人电量异常');
        if (!quantity(info.stock)) return fail('成品库存数量异常');
        if (limit && info.stock >= limit) return fail('已达库存上限');

        const cost = Object.assign({}, info.need);
        if (!r.charge) {
            // 制作电池也必须先有电，不能把尚未做出的电池当作本批动力。
            if (!quantity(stock.battery) || stock.battery < 1) return fail('所属基地的大箱子缺电池');
            cost.battery = (cost.battery || 0) + 1;
        }
        const next = {};
        for (const [id, n] of Object.entries(cost)) {
            const available = count(stock, id);
            if (!quantity(available)) return fail('原料库存数量异常');
            if (available < n) return fail('原料不足，缺少' + ITEM_DATA[id].name);
            next[id] = available - n;
        }
        if (!info.stock && !Object.values(next).includes(0) && Object.keys(stock).length >= box.size) {
            return fail('所属基地的大箱子已满');
        }
        next[item] = info.stock - (cost[item] || 0) + info.amount;
        if (!quantity(next[item]) || (limit && next[item] > limit)) return fail('整批成品将超出库存上限');
        return {info, stock, next, charge: (r.charge || charge) - 1};
    }
    // 保供只占一个指令位。每次工作只执行一道工序，沿用原配方与本地仓库。
    function powerPlan(s, r, order) {
        const base = baseOf(s, r), box = warehouse(base);
        const info = {reason:'', hours:0, stock:0, amount:0, need:{}, detail:''};
        const fail = reason => ({info:Object.assign(info,{reason})});
        if (!valid(order.target, order.item)) return fail('无效的保供指令');
        if (!box || !facility(base,'makeTable')) return fail('需要本地制造台和大箱子');
        if (!knowledge(s).wiring) return fail('请先研究电工基础');
        const stock = box.things, batteries = count(stock, 'battery');
        const cap = order.limit || 12;
        if (!Number.isSafeInteger(cap) || cap < 2 || cap > 999999) return fail('保供上限至少为 2 节');
        const parts = MAKE_DATA.battery.require;
        const usesCell = !r.charge && batteries > 0;
        const emergency = !r.charge && !batteries;
        info.stock = batteries;
        info.detail = '电池 '+batteries+'/'+cap+' · 铜线 '+count(stock,'wire')+' · 回收件 '+count(stock,'scrap')+' · 硝石 '+count(stock,'saltpeter');
        if (batteries + MAKE_DATA.battery.amount - Number(usesCell) > cap) return fail('储备充足');
        let step = {target:'makeTable', item:'battery'}, action = '组装电池';
        if (count(stock,'saltpeter') < parts.saltpeter) {
            if (!camp || !camp.targets(s,r).includes('marshGasTank')) return fail('缺硝石，可采集或升级卫生间');
            step = {target:'marshGasTank', item:'saltCycle', limit:8};
        } else if (count(stock,'wire') < parts.wire) {
            step = {target:'makeTable', item:'wire'};
            action = '拉制铜线';
        } else if (count(stock,'scrap') < parts.scrap) return fail('缺回收件，可派机器人去旧车坞');
        // 停电时仅保供工序可使用机身发条。一道工序额外花 4 小时，不给其他工作留下免费电量。
        const worker = emergency ? {home:r.home, charge:1} : r;
        const sub = describe(s, worker, step);
        if (step.target === 'marshGasTank') {
            action = sub.kind === 'collect' ? '收硝石' : '沼气池补料';
            if (sub.detail) info.detail += ' · ' + sub.detail;
        }
        const kind = (emergency ? 'spring-' : 'power-') + (sub.kind || step.item);
        Object.assign(info, {hours: sub.hours + (emergency ? 4 : 0), amount:sub.amount, need:sub.need,
            reason:sub.reason, kind, action: (emergency ? '应急发条 · ' : '') + action});
        return {info, worker, step, stage:sub.kind};
    }
    function validPowerKind(kind) {
        return typeof kind === 'string' && /^(power|spring)-(wire|battery|collect|start|saltCycle)$/.test(kind);
    }
    function describe(s, r, order) {
        if (order && order.target === 'power') return powerPlan(s,r,order).info;
        if (camp && order && camp.handles(order.target)) return camp.describe(s,r,order);
        return prepare(s, r, order).info;
    }
    function deliver(s, r, order, kind) {
        if (order && order.target === 'power') {
            const job = powerPlan(s, r, order);
            if (job.info.reason || (kind !== undefined && kind !== job.info.kind)) return 0;
            return deliver(s, job.worker, job.step, job.stage);
        }
        if (camp && order && camp.handles(order.target)) return camp.deliver(s,r,order,kind);
        const batch = prepare(s, r, order);
        if (batch.info.reason) return 0;
        for (const [id, n] of Object.entries(batch.next)) {
            if (n) batch.stock[id] = n;
            else delete batch.stock[id];
        }
        r.charge = batch.charge;
        return batch.info.amount;
    }
    // 物资手记与制作机器人使用同一份经炊具匹配规则校验、去重的配方。
    function cookingRecipes(item) {
        return dishes[item] || [];
    }
    global.ExpFactory = {targets, items, name, label, outputs, describe, deliver, valid, validPowerKind, cookingRecipes};
})(window);
