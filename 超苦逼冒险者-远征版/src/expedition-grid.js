// 远征版 · 每个基地独立供电。预览任务只查询电源，实际结算才消耗能源。
(function (global) {
    'use strict';

    const BATCH = 12;

    function fresh() {
        return {
            generator: false, solar: false, store: 0, energy: 0, auto: true,
            reserve: 0, burned: 0, solarMade: 0, used: 0, pump: false
        };
    }

    function count(value) {
        return Number.isSafeInteger(value) && value >= 0 && value <= 1e12;
    }

    function canIncrement(value) {
        return count(value) && value < 1e12;
    }

    function capacity(base) {
        const g = base && base.grid;
        if (!g || (g.generator !== true && g.solar !== true)) return 0;
        return count(g.store) && g.store <= 3 ? 24 * (1 + g.store) : 0;
    }

    // 以刚结束的一小时计，6 点到 7 点的日照在 7 点入账。
    function sun(base, hour, season, beacon) {
        const g = base && base.grid;
        if (!g || g.solar !== true || !Number.isInteger(hour) || hour < 7 || hour > 18) return;
        if (season === 'winter' && !beacon && hour % 2) return;
        if (!count(g.energy) || g.energy >= capacity(base) || !canIncrement(g.solarMade)) return;
        const output = beacon && season !== 'winter' && hour % 3 === 0 ? 2 : 1;
        const made = Math.min(output, capacity(base) - g.energy, 1e12 - g.solarMade);
        g.energy += made;
        g.solarMade += made;
    }

    function generationProblem(base) {
        const g = base && base.grid;
        if (!g || g.generator !== true) return '尚未建造燃油发电站';
        if (!count(g.energy) || g.energy + BATCH > capacity(base)) return '蓄电空间不足 12 点';
        const building = base.buildings && base.buildings.bigBox;
        const box = base.boxes && base.boxes.bigBox;
        if (!building || !building.own || !box || !(box.size > 0) || !box.things) return '本基地需要大箱子';
        const stock = box.things;
        if (!Object.prototype.hasOwnProperty.call(stock, 'fuel') || !count(stock.fuel) || !stock.fuel) {
            return '本基地大箱子里没有可用燃油';
        }
        if (!count(g.reserve) || stock.fuel <= g.reserve) return '剩余燃油已预留';
        if (!canIncrement(g.burned)) return '发电记录已达上限';
        return '';
    }

    function burn(base) {
        const stock = base.boxes.bigBox.things;
        if (--stock.fuel === 0) delete stock.fuel;
        base.grid.energy += BATCH;
        base.grid.burned++;
    }

    function manual(base) {
        const reason = generationProblem(base);
        if (reason) return reason;
        burn(base);
        return '';
    }

    function quote(base) {
        const limit = capacity(base);
        if (!limit) return '';
        const g = base.grid;
        if (!count(g.energy) || g.energy > limit || !canIncrement(g.used)) return '';
        if (g.energy) return 'grid';
        return g.auto === true && !generationProblem(base) ? 'fuel' : '';
    }

    function draw(base) {
        const source = quote(base);
        if (!source) return false;
        if (source === 'fuel') burn(base);
        base.grid.energy--;
        base.grid.used++;
        return true;
    }

    global.ExpGrid = {fresh, capacity, sun, manual, quote, draw, generationProblem};
})(window);
