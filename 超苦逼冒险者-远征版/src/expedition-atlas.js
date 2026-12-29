// 远征版 · 地图、视野和交通。地形由固定种子生成，存档只需保存探索和建设记录。
(function (global) {
    'use strict';

    const W = 61, H = 49;
    const start = {x: 30, y: 24};
    const sites = {
        town:         {x: 32, y: 24},
        upgradePlace: {x: 32, y: 22},
        forest:       {x: 27, y: 23},
        river:        {x: 34, y: 27},
        robberPlace:  {x: 30, y: 28},
        den:          {x: 27, y: 27},
        mine:         {x: 34, y: 20},
        mountain:     {x: 28, y: 15},
        spiderPlace:  {x: 24, y: 22},
        blackForest:  {x: 20, y: 25},
        iceberg:      {x: 32, y:  9},
        swamp:        {x: 34, y: 30},
        goblinTown:   {x: 38, y: 30},
        grave:        {x: 23, y: 32},
        ice:          {x: 23, y: 16},
        fire:         {x: 39, y: 19},
        ruins:        {x: 42, y: 26},
        dragon:       {x: 32, y: 12},
        gulf:         {x: 30, y: 37},
        dunguen:      {x: 14, y: 26},
        orchard:      {x: 28, y: 30},
        scrapyard:    {x: 38, y: 25},
        copperRidge:  {x: 25, y: 18},
        oilField:     {x: 41, y: 23},
        observatory:  {x: 26, y: 34},
        crater:       {x: 49, y: 26},
        signal1:      {x: 16, y:  3},
        signal2:      {x: 53, y: 10},
        signal3:      {x: 56, y: 37},
        signal4:      {x: 23, y: 44},
        signal5:      {x:  4, y: 23}
    };
    // 七境手札的随机序列依赖最初这批地点。雪线和万址之门均避开原有调查点。
    const surveyAnchors = Object.values(sites);
    Object.assign(sites, {
        switchyard:   {x:12, y:12},
        rootwood:     {x: 4, y:18},
        brassPit:     {x: 5, y:11},
        dayGarden:    {x:12, y: 5},
        bellFerry:    {x: 1, y: 7},
        platformZero: {x: 5, y: 1},
        gatePost:     {x:55, y:21},
        gateSalt:     {x:48, y:15},
        gateNeedle:   {x:48, y: 6},
        gateAtlas:    {x:55, y: 2},
        gateDial:     {x:15, y:36},
        gatePendulum: {x: 8, y:41},
        gateNoon:     {x: 2, y:47},
        gateChoir:    {x:46, y:35},
        gateMask:     {x:50, y:42},
        gateName:     {x:54, y:47},
        gateForge:    {x:16, y:30},
        gateSpine:    {x: 7, y:33},
        gateMirror:   {x: 4, y:37},
        gateArch:     {x: 0, y:42}
    });
    const terrains = {
        plain:  {name: '草原', color: '#ced298', cost: 0.25},
        forest: {name: '林地', color: '#78a482', cost: 0.30},
        ridge:  {name: '山地', color: '#af9c89', cost: 0.36},
        river:  {name: '浅滩', color: '#79b8c8', cost: 0.42},
        marsh:  {name: '湿地', color: '#96b9a2', cost: 0.35},
        snow:   {name: '雪原', color: '#dce5e0', cost: 0.33},
        waste:  {name: '荒地', color: '#d8b17c', cost: 0.29}
    };

    function inside(x, y) {
        return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < W && y >= 0 && y < H;
    }
    function key(x, y) { return x + ',' + y; }
    const locations = Object.create(null);
    Object.keys(sites).forEach(function (id) {
        const p = sites[id];
        locations[key(p.x, p.y)] = id;
    });
    function siteAt(x, y) { return locations[key(x, y)] || ''; }

    // 山脊与水系沿折线延伸，平滑噪声形成不规则的林缘、雪线和湿地。
    const ridges = [
        [[0, 12], [10, 9], [17, 12], [23, 16], [25, 18]],
        [[30, 11], [35, 16], [34, 21]],
        [[35, 17], [40, 15], [47, 17], [53, 10], [60, 9]],
        [[0, 36], [7, 34], [17, 28], [23, 32], [27, 35], [30, 42], [36, 48]],
        [[60, 32], [54, 31], [49, 34], [48, 40], [45, 44]]
    ];
    const streams = [
        [[42, 0], [40, 6], [39, 11], [37, 17], [37, 22], [34, 27],
            [33, 29], [32, 32], [30, 37], [32, 40], [39, 45], [43, 48]],
        [[33, 27], [34, 26]],
        [[0, 6], [5, 9], [9, 14], [9, 17], [13, 20], [15, 24],
            [15, 28], [21, 34], [23, 37], [27, 38], [30, 37]]
    ];
    function nearLine(lines, x, y, width) {
        for (let s = 0; s < lines.length; s++) {
            const line = lines[s];
            for (let i = 1; i < line.length; i++) {
                const a = line[i - 1], b = line[i];
                const dx = b[0] - a[0], dy = b[1] - a[1];
                const u = x - a[0], v = y - a[1];
                const t = Math.max(0, Math.min(1, (u * dx + v * dy) / (dx * dx + dy * dy)));
                if ((u - t * dx) ** 2 + (v - t * dy) ** 2 <= width * width) return true;
            }
        }
        return false;
    }
    let seed = 321994;
    const noise = new Float64Array(W * H);
    for (let i = 0; i < noise.length; i++) {
        seed = seed * 16807 % 2147483647;
        noise[i] = seed / 2147483647 - 0.5;
    }
    function wave(x, y, span) {
        const p = Math.floor(x / span) + W * Math.floor(y / span);
        const u = x % span / span, v = y % span / span;
        const top = noise[p] * (1 - u) + noise[p + 1] * u;
        const bottom = noise[p + W] * (1 - u) + noise[p + W + 1] * u;
        return top * (1 - v) + bottom * v;
    }
    function landform(x, y) {
        const d = wave(x, y, 5) + 0.55 * wave(x, y, 2) + 0.2 * noise[x + W * y];
        const inRegion = (cx, cy, rx, ry) =>
            ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 + d;
        if (nearLine(streams, x, y, 0.84 + 0.16 * d)) return 'river';
        if (nearLine(ridges, x, y, 1.48 + 1.55 * d)) return 'ridge';
        if (y < 11 + 1.8 * Math.sin(x / 4) + 5 * d || inRegion(27, 13, 7, 4)) return 'snow';
        if (inRegion(35, 32, 5, 4) || inRegion(24, 43, 10, 5) || inRegion(8, 16, 4, 4)) return 'marsh';
        if (inRegion(17, 23, 11.5, 5.5) || inRegion(3, 24, 7, 10) || inRegion(25, 30, 5, 2) ||
            inRegion(45, 9, 5, 6) || inRegion(8, 46, 6, 5) || inRegion(43, 40, 4, 9)) return 'forest';
        if (x > 37 + d * 8 && y > 16 || inRegion(8, 38, 10, 4)) return 'waste';
        return 'plain';
    }
    const keys = [], land = [], costs = [];
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const type = landform(x, y);
            keys.push(key(x, y));
            land.push(type);
            costs.push(Math.round(terrains[type].cost * 100));
        }
    }
    function terrain(x, y) { return inside(x, y) ? land[x + W * y] : ''; }
    function reveal(world, x, y, radius) {
        if (!inside(x, y) || !Number.isFinite(radius) || radius < 0) return 0;
        const seen = world.seen || (world.seen = {});
        let count = 0;
        const r = Math.floor(radius);
        for (let j = Math.max(0, y - r); j <= Math.min(y + r, H - 1); j++) {
            for (let i = Math.max(0, x - r); i <= Math.min(x + r, W - 1); i++) {
                if ((i - x) ** 2 + (j - y) ** 2 > radius * radius) continue;
                const k = key(i, j);
                if (seen[k]) continue;
                seen[k] = true;
                count++;
            }
        }
        return count;
    }

    // A* 优先队列。时间相同时优先省油，再优先接近终点。
    function before(a, b) {
        if (a.eta !== b.eta) return a.eta < b.eta;
        if (a.oil !== b.oil) return a.oil < b.oil;
        return a.dist < b.dist;
    }
    function push(heap, item) {
        let i = heap.length;
        while (i > 0) {
            const parent = (i - 1) >> 1;
            if (!before(item, heap[parent])) break;
            heap[i] = heap[parent];
            i = parent;
        }
        heap[i] = item;
    }
    function pop(heap) {
        const first = heap[0], last = heap.pop();
        if (heap.length) {
            let i = 0;
            while (i * 2 + 1 < heap.length) {
                let child = i * 2 + 1;
                if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
                if (!before(heap[child], last)) break;
                heap[i] = heap[child];
                i = child;
            }
            heap[i] = last;
        }
        return first;
    }

    function route(world, from, to, mode, walkFactor) {
        if (!from || !to || !inside(from.x, from.y) || !inside(to.x, to.y)) return null;
        if (mode !== 'walk' && mode !== 'car' && mode !== 'train' && mode !== 'plane') return null;
        const factor = mode === 'walk' && walkFactor !== undefined ? walkFactor : 1;
        if (!Number.isFinite(factor) || factor <= 0) return null;
        const source = from.x + W * from.y, target = to.x + W * to.y;
        const seen = world.seen || {}, roads = world.roads || {}, rails = world.rails || {};
        if (source === target) return {path: [], hours: 0, fuel: 0};
        if (mode === 'plane') {
            const bases = world.bases || {};
            if (!seen[keys[source]] || !seen[keys[target]] || !bases[keys[source]] || !bases[keys[target]]) return null;
            const distance = Math.hypot(to.x - from.x, to.y - from.y);
            return {
                path: [{x: to.x, y: to.y}],
                hours: Math.round(200 + 15 * distance) / 1000,
                fuel: Math.round(1000 + 120 * distance) / 1000
            };
        }
        if (mode === 'train' && (!rails[keys[source]] || !rails[keys[target]])) return null;

        // 每步用起终地形的平均成本，来回对称。单位为 1/400 小时和 1/1000 燃油。
        const minTime = mode === 'walk' ? 72 : mode === 'car' ? 20 : 12;
        const minFuel = mode === 'walk' ? 0 : mode === 'car' ? 100 : 60;
        const heap = [], best = [];
        function offer(i, time, fuel, prev) {
            const old = best[i];
            if (old && (old.time < time || (old.time === time && old.fuel <= fuel))) return;
            const dist = Math.abs(i % W - to.x) + Math.abs(Math.floor(i / W) - to.y);
            const item = {i, time, fuel, prev, dist, eta: time + dist * minTime, oil: fuel + dist * minFuel};
            best[i] = item;
            push(heap, item);
        }
        function step(a, i) {
            const k = keys[i], p = keys[a.i];
            if (i !== target && !seen[k]) return; // 路段不得穿雾，允许终点落在雾的边界。
            if (mode === 'train') {
                if (rails[k]) offer(i, a.time + 12, a.fuel + 60, a);
                return;
            }
            const paved = roads[p] && roads[k];
            const cost = costs[a.i] + costs[i];
            if (mode === 'car') offer(i, a.time + (paved ? 20 : cost), a.fuel + (paved ? 100 : 4 * cost), a);
            else offer(i, a.time + (paved ? 72 : 2 * cost), 0, a);
        }
        offer(source, 0, 0, null);
        while (heap.length) {
            const a = pop(heap);
            if (best[a.i] !== a) continue;
            if (a.i === target) {
                const path = [];
                for (let b = a; b.prev; b = b.prev) path.push({x: b.i % W, y: Math.floor(b.i / W)});
                return {path: path.reverse(), hours: a.time / 400 * factor, fuel: a.fuel / 1000};
            }
            if (a.i % W > 0) step(a, a.i - 1);
            if (a.i % W < W - 1) step(a, a.i + 1);
            if (a.i >= W) step(a, a.i - W);
            if (a.i < W * (H - 1)) step(a, a.i + W);
        }
        return null;
    }

    global.ExpAtlas = {W, H, start, sites, surveyAnchors, terrains, key, inside, siteAt, terrain, reveal, route};
})(window);
