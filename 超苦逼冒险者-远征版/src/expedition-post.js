// 远方邮差。委托以接单原点、收件地和游戏时刻为准，不把奖励或倒计时写进存档。
(function (global) {
    'use strict';
    const A = ExpAtlas, W = ExpWorld;
    const PERIOD = 72, GOAL = 7, TITLE = '风雨邮差';
    const has = (obj, id) => Object.prototype.hasOwnProperty.call(obj, id);
    // 在绝对时刻上消除浮点尾差，避免多次卡着冷却终点接单时逐次提前。
    const rounded = hours => Math.round(hours * 1e6) / 1e6;
    const now = s => rounded((s.time.day - 1) * 24 + s.time.hour);
    const distance = (p, id) => Math.abs(p.x - A.sites[id].x) + Math.abs(p.y - A.sites[id].y);

    // 邮戳图案、来信摘要、所需物资。每封来信只占一种货格。
    const letters = {
        town: ['银铃', '钟楼换梁，木匠正等最后几块木料。', 'wood'],
        upgradePlace: ['羽毛笔', '新生入学，请捎一张纸来印课表。', 'paper'],
        forest: ['睡鸮', '护林人扭了脚，需要药草敷伤。', 'herb'],
        river: ['双桨', '渡船的绞盘卡住了，船工想换几枚齿轮。', 'part'],
        robberPlace: ['蒙面客', '贼窝外蹲守的赏金猎人喝完了水。', 'water'],
        den: ['提灯', '巡夜人想在地道口垒一道矮墙。', 'stone'],
        mine: ['双镐', '坑道里缺木撑，工头已经让大家停工。', 'wood'],
        mountain: ['白角', '猎人想尝尝今年的第一批浆果。', 'fruit'],
        spiderPlace: ['蛛网', '解救被困的人要备些外敷的药草。', 'herb'],
        blackForest: ['夜枝', '林边小屋的屋顶漏雨，急需树皮。', 'bark'],
        iceberg: ['冰帆', '冰川观测队需要铁块给雪橇加固。', 'iron'],
        swamp: ['芦花', '酒仙新开了一坛酒，正缺浆果调味。', 'fruit'],
        goblinTown: ['扳手', '地精工匠想用铁块打一套新扳手。', 'iron'],
        grave: ['石烛', '守墓人想在门前铺一段不积水的小径。', 'stone'],
        ice: ['骨笛', '氏族的医师想试试南方的药草。', 'herb'],
        fire: ['火羽', '学徒练习控火，水桶总得装满。', 'water'],
        ruins: ['断柱', '碑文快看不清了，抄写员想留一份拓本。', 'paper'],
        dragon: ['龙翼', '谷口的哨兵需要木头修瞭望梯。', 'wood'],
        gulf: ['海螺', '海员明早起航，想带些新鲜浆果。', 'fruit'],
        dunguen: ['石门', '地牢向导在给入口的吊索换轮轴。', 'part'],
        orchard: ['果篮', '守园人给新树苗搭棚，需要树皮遮阳。', 'bark'],
        scrapyard: ['车轮', '修车匠想给第一辆邮车补一块铁板。', 'iron'],
        copperRidge: ['红峰', '山顶没有泉眼，采矿队需要饮水。', 'water'],
        oilField: ['油滴', '泵工听见了异响，想留些备用零件。', 'part'],
        observatory: ['风标', '值夜员把空白纸都写成了家书。', 'paper'],
        crater: ['流星', '观星人需要树皮暂时补好帐篷。', 'bark'],
        signal1: ['雪灯', '雪线哨塔今晚还得守一夜，柴快烧完了。', 'wood'],
        signal2: ['铁哨', '中继站旁的碎石坡要加固，缺几块石料。', 'stone'],
        signal3: ['日镜', '灯标的镜架松动了，送些零件可好？', 'part'],
        signal4: ['苇舟', '浮台的孩子们想用浆果给帆布染色。', 'fruit'],
        signal5: ['松针', '收讯亭要把昨夜的留言抄给旅人。', 'paper'],
        switchyard: ['道岔', '售票机在空白处打了一整夜的孔，换卷纸吧。', 'paper'],
        rootwood: ['年轮', '林场的工人给冻伤的手敷药，差几片药草。', 'herb'],
        brassPit: ['矿灯', '升降笼的护栏松了，井口等着铆铁。', 'iron'],
        dayGarden: ['暖棚', '温室的苗圃要补一层保温树皮。', 'bark'],
        bellFerry: ['渡钟', '敲钟的木槌裂了，船工想自己削一个。', 'wood'],
        platformZero: ['爪印', '巡道员要修一盏挂在低处的小灯。', 'part'],
        gatePost: ['折角', '退信太多，分拣员想钉个带盖的邮箱。', 'wood'],
        gateSalt: ['盐花', '拓碑工舔了舔手上的盐，已经连喝了三壶水。', 'water'],
        gateNeedle: ['指北针', '守塔人要给指针添块配重，免得大风一刮就转。', 'iron'],
        gateAtlas: ['等高线', '孩子们想给各家的屋顶画一张地图，方便鸟儿认路。', 'paper'],
        gateDial: ['日晷', '石匠在给院里的日晷补上缺的那一角。', 'stone'],
        gatePendulum: ['摆锤', '井口的摇柄缺了枚齿轮，摇两圈就得倒转一圈。', 'part'],
        gateNoon: ['双日', '白夜太亮，观星人想熬碗安神汤睡个好觉。', 'herb'],
        gateChoir: ['空椅', '散场后乐队要聚餐，菜单上还缺一盘水果。', 'fruit'],
        gateMask: ['半面', '蜡匠要在面具匣里垫几层树皮，免得颠坏鼻尖。', 'bark'],
        gateName: ['落款', '刻字师想给每一位新生儿留一张名字的拓片。', 'paper'],
        gateForge: ['铸勺', '船匠手上烫了个泡，想找点药草敷一敷。', 'herb'],
        gateSpine: ['索结', '换索工想在半山钉几块踏板，给脚短的小狗落脚。', 'wood'],
        gateMirror: ['倒帆', '有人要往海里打水漂，看水下的帆船会不会晃。', 'stone'],
        gateArch: ['门环', '守门人给远客备了壶茶，等一捧浆果做茶点。', 'fruit']
    };
    // 每项依次是交付量、报酬、基础数量、每档里程增量、速递加成。
    const rates = {
        wood: [5, 'iron', 5, 1, 2], stone: [6, 'part', 3, 1, 1],
        water: [2, 'part', 3, 1, 1], fruit: [3, 'iron', 6, 1, 2],
        herb: [3, 'part', 3, 1, 1], bark: [4, 'scrap', 6, 2, 2],
        paper: [1, 'iron', 5, 1, 2], iron: [3, 'wood', 8, 2, 2],
        part: [2, 'iron', 6, 1, 2]
    };
    const ids = Object.keys(letters);
    const valid = id => typeof id === 'string' && has(letters, id) && has(A.sites, id);
    const stamp = id => valid(id) ? letters[id][0] : '';

    function clean(raw) {
        const check = (ok, text) => { if (!ok) throw new Error('远方邮差存档无效，' + text); };
        const object = v => v && typeof v === 'object' && !Array.isArray(v);
        if (raw === undefined) return {last: null, active: null, done: 0, fast: 0, stamps: {}};
        check(object(raw), '需要委托记录');
        const {last, done, fast} = raw;
        check(last === null || (Number.isFinite(last) && last >= 0 && last <= 24e9), '接单时刻超出范围');
        check(Number.isSafeInteger(done) && done >= 0 && Number.isSafeInteger(fast) &&
            fast >= 0 && fast <= done, '投递次数不正确');
        const stamps = {};
        check(object(raw.stamps), '缺少邮戳记录');
        for (const id of Object.keys(raw.stamps)) {
            check(valid(id) && raw.stamps[id] === true, '邮戳记录不正确');
            stamps[id] = true;
        }
        const count = Object.keys(stamps).length;
        check(count <= done && (!done || count > 0), '邮戳与投递次数不符');
        let active = null;
        if (raw.active !== null) {
            check(object(raw.active), '需要在途委托');
            const {target, from} = raw.active;
            check(valid(target), '收件地不存在');
            check(object(from) && A.inside(from.x, from.y) && distance(from, target) >= 8, '发件地与距离不正确');
            active = {from: {x: from.x, y: from.y}, target};
        }
        const possible = last === null ? 0 : 1 + Math.floor((last + 1e-6) / PERIOD);
        check(done + Number(!!active) <= possible, '投递次数与接单时刻不符');
        return {last, active, done, fast, stamps};
    }

    // 内部估算使用无道路、无装备的步行路线，与玩家的视野和路网完全分离。
    const benchmark = {seen: {}}, estimates = new Map();
    A.reveal(benchmark, A.start.x, A.start.y, A.W + A.H);
    function order(from, id) {
        const key = W.key(from) + '/' + id, {x, y} = A.sites[id];
        if (!estimates.has(key)) estimates.set(key, A.route(benchmark, from, {x, y}, 'walk', 1).hours);
        const walkHours = estimates.get(key), d = distance(from, id);
        const [seal, desc, cargo] = letters[id];
        const [n, item, base, step, extra] = rates[cargo];
        const tier = d < 16 ? 0 : d < 32 ? 1 : 2;
        return {
            id, x, y, name: W.siteName(id), stamp: seal, desc, distance: d, walkHours,
            hours: Math.ceil(3 + walkHours * 1.4 + d * 0.05), fastHours: Math.floor(walkHours * 4.5) / 10,
            need: {[cargo]: n}, give: {[item]: base + step * tier}, bonus: {[item]: extra}
        };
    }
    function offers(s, post) {
        const w = s.world, from = w.pos, origin = W.atBase(s);
        const offset = (Math.floor(now(s) / PERIOD) * 7 + from.x * 5 + from.y * 11) % ids.length;
        const pool = ids.slice(offset).concat(ids.slice(0, offset)).filter(id => {
            if (distance(from, id) < 8 || W.lockReason(s, id) || !W.known(s, id)) return false;
            // 换季就封路的冰川，只在仍能留出完整时限时发单。
            if (PLACE_DATA[id] && PLACE_DATA[id].season) {
                const left = (SEASON_CIRCLE - s.time.day % SEASON_CIRCLE) * 24 - s.time.hour;
                return left > order(from, id).hours;
            }
            return true;
        });
        if (pool.length < 2) return [];
        const picks = [];
        function take(predicate) {
            const options = pool.filter(predicate);
            const id = options.find(id => !post.stamps[id]) || options[0];
            if (!id) return;
            picks.push(order(from, id));
            pool.splice(pool.indexOf(id), 1);
        }
        // 已铺好的线路可以反复运营，同时保留未集邮戳和长途订单的机会。
        take(id => {
            const to = A.sites[id], k = W.key(to);
            return (origin.airstrip && w.bases[k] && w.bases[k].airstrip) ||
                (w.rails[W.here(s)] && w.rails[k] && A.route(w, from, to, 'train'));
        });
        take(id => !post.stamps[id]);
        take(id => distance(from, id) >= 24 || W.signals[id]);
        while (picks.length < 3 && pool.length) take(() => true);
        return picks;
    }

    function payment(s, job) {
        if (!job) return {reason: '没有在途委托'};
        if (job.expired) return {reason: '投递已逾期，可无损撤单'};
        if (s.currentScene !== 'branch' || W.here(s) !== W.key(job) || !s.world.seen[W.key(job)]) {
            return {reason: '请抵达' + job.name + '所在格，在地图上交货'};
        }
        const locked = W.lockReason(s, job.id);
        if (locked) return {reason: locked};
        const bag = s.boxSaveData.bag, items = Object.assign({}, bag.things);
        for (const [id, count] of Object.entries(job.need)) {
            if (!(items[id] >= count)) return {reason: '背包里的' + ITEM_DATA[id].name + '不足'};
            if ((items[id] -= count) === 0) delete items[id];
        }
        for (const [id, count] of Object.entries(job.give)) {
            items[id] = (items[id] || 0) + count + (job.isFast ? job.bonus[id] : 0);
            if (items[id] > 1e12) return {reason: '背包中的报酬已达数量上限'};
        }
        if (Object.keys(items).length > Math.max(bag.size, Object.keys(bag.things).length)) {
            return {reason: '背包空间不足，请给报酬留一个空位'};
        }
        return {reason: '', items};
    }
    function status(s) {
        const post = clean(s.world.post), stamps = Object.keys(post.stamps);
        const unlocked = !!(s.eventSaveData.postTower && s.eventSaveData.postTower.experienced);
        const elapsed = post.last === null ? PERIOD : rounded(now(s) - rounded(post.last));
        const cooldown = Math.max(0, rounded(PERIOD - elapsed));
        const locked = !unlocked ? '请先完成「没寄出的信」并在风向台回电' : '';
        let active = null;
        if (post.active) {
            active = order(post.active.from, post.active.target);
            active.remaining = Math.max(0, rounded(active.hours - elapsed));
            active.fastRemaining = Math.max(0, rounded(active.fastHours - elapsed));
            active.expired = elapsed > active.hours;
            active.isFast = elapsed >= 0 && elapsed <= active.fastHours;
            active.reason = locked || (elapsed < 0 ? '还未到接单时刻' : payment(s, active).reason);
        }
        let reason = locked;
        if (!reason && active) reason = '请先完成或撤销当前委托';
        if (!reason && cooldown) reason = '距上次接单还不满三天';
        if (!reason && (!W.atBase(s) || !['home', 'branch'].includes(s.currentScene))) reason = '请在任意基地格接单';
        const list = reason ? [] : offers(s, post);
        if (!reason && !list.length) reason = '可投递的地点太少，请继续探索';
        return {unlocked, reason, active, offers: list, cooldown, done: post.done, fast: post.fast,
            stamps, title: stamps.length >= GOAL ? TITLE : '', goal: GOAL};
    }
    function accept(s, id) {
        const info = status(s), job = info.offers.find(job => job.id === id);
        if (!job) return {reason: info.reason || '该委托已不在本期清单中', text: ''};
        const {x, y} = s.world.pos;
        s.world.post = Object.assign(clean(s.world.post), {last: now(s), active: {from: {x, y}, target: id}});
        return {reason: '', text: '已接单，' + job.hours + ' 小时内送至' + job.name + '。'};
    }
    function cancel(s) {
        const post = clean(s.world.post);
        if (!post.active) return {reason: '没有在途委托', text: ''};
        post.active = null;
        s.world.post = post;
        return {reason: '', text: '委托已撤销，物资保留，接单间隔不变。'};
    }
    function deliver(s) {
        const job = status(s).active;
        if (!job || job.reason) return {reason: job ? job.reason : '没有在途委托', text: ''};
        const post = clean(s.world.post), first = !post.stamps[job.id];
        const [id, amount] = Object.entries(job.give)[0];
        s.boxSaveData.bag.things = payment(s, job).items;
        post.done++;
        if (job.isFast) post.fast++;
        post.stamps[job.id] = true;
        post.active = null;
        s.world.post = post;
        let text = job.name + (job.isFast ? '速递' : '投递') + '完成，获得' + ITEM_DATA[id].name +
            ' ×' + (amount + (job.isFast ? job.bonus[id] : 0)) + '。';
        if (first) text += ' 收集邮戳「' + job.stamp + '」。';
        if (first && Object.keys(post.stamps).length === GOAL) text += ' 获得称号「' + TITLE + '」。';
        return {reason: '', text};
    }

    global.ExpPost = {status, accept, deliver, cancel, clean, stamp};
})(window);
