// 用一份不含新字段的临时存档实际驾车、拾取、挑战、撤退、校准。浏览器与玩家档案隔离。
const play=require('./play.cjs');
play(async({page,button,click,idle,snap,assert})=>{
    await click('设置');await click('开启开发者模式');await click('双基地试驾');await click('揭开迷雾');
    const draft=page.getByLabel('存档 JSON'),d=JSON.parse(await draft.inputValue());
    for(const group of [d.placeSaveData,d.eventSaveData,d.durableSaveData]){
        for(const k of Object.keys(group))if(k.startsWith('gate'))delete group[k];
    }
    d.eventSaveData.snowNight.experienced=true;
    d.generation=34;
    Object.assign(d.skill,{melee:145,def:110,agile:145,fighter:15,physique:10,durable:5});
    for(const k of ['hp','full','moist'])d.playerState[k].amount=1100;
    for(const k of ['ps','san'])d.playerState[k].amount=600;
    d.currentEquip={foot:'forgetShoe',hand:'forgetClaw',neck:'nightWatch',body:'ferryMail',head:'auroraLantern'};
    d.boxSaveData.bag.size=36;
    d.boxSaveData.bag.things={fuel:120,nightmare:1,forgetShoe:1,forgetClaw:1,nightWatch:1,ferryMail:1,auroraLantern:1,
        gateCell:2,gateFoil:8,gateWax:4,auroraShard:1};
    d.defaultWeapon=['nightmare','nightmare'];
    await draft.fill(JSON.stringify(d));await click('应用修改');
    await click('远征手记');await click('万址之门');
    await click('退信总局 (55, 21)',page.locator('.gate-nav'));
    await page.getByLabel('交通方式').selectOption('car');
    await click('汽车前往');await click('进入退信总局');await snap('gate-post');
    await click('挑战食邮鸦群');await click('稳相针 ×2');await click('撤退');
    await click('挑战食邮鸦群');await snap('gate-duel');
    for(const a of ['牵引','折返','牵引','贯穿','牵引','折返','贯穿'])await click(a);
    await click('全部拾取');if(await button('返回').count())await click('返回');
    await click('挑战删址官');
    for(let i=0;i<18&&await page.locator('.gate-duel').count();i++){
        const current=await page.locator('.gate-intent span').first().innerText();
        const power=Number((await page.locator('.gate-pulse').innerText()).match(/能量\s*(\d)/)[1]);
        await click(current.includes('断锚')&&power?'折返':current.includes('封缄')&&power>=3?'贯穿':power>=6?'贯穿':'牵引');
    }
    await click('全部拾取');if(await button('返回').count())await click('返回');
    await click('返回地图');await click('远征手记');await click('万址之门');await snap('gate-book');
    assert.match(await page.locator('.gate-log').innerText(),/白夜天文台/);
    assert.equal(await page.locator('.gate-nav button').count(),3);
    assert.match(await page.locator('.gate-log').innerText(),/门箔还需制作 5 批/);
    await click('物资');await page.getByLabel('查找物资').fill('万址之门');
    const choose=page.getByLabel('选择物资');
    assert.equal(await choose.locator('option').count(),21);
    await choose.selectOption('gateWax');
    assert.match(await page.locator('.x-supply').innerText(),/删址官/);
    await choose.selectOption('gateFoil');
    assert.match(await page.locator('.x-supply').innerText(),/每次 4 件/);
    await click('关闭');await click('开发者模式');
    const after=JSON.parse(await draft.inputValue());
    assert.equal(after.boxSaveData.bag.things.gateCell,1);
    assert.equal(after.boxSaveData.bag.things.gateNib,3);
    assert.equal(after.boxSaveData.bag.things.gateWax,7);
    assert(after.eventSaveData.gateOpen.experienced);
    assert.equal(after.durableSaveData.nightmare>10,true);
    for(const k of ['gateLand','gateTime','gateSoul'])after.eventSaveData[k].experienced=true;
    await draft.fill(JSON.stringify(after));await click('应用修改');await click('进入退信总局');
    const dials=page.locator('.gate-dials button');
    for(const i of [1,1,1,1,2,2])await dials.nth(i).click();
    await snap('gate-dials');
    await click('拼合三标');
    await click('返回地图');await click('开发者模式');
    const joined=JSON.parse(await draft.inputValue());
    assert(joined.eventSaveData.gateJoined.experienced);
    assert.equal(joined.boxSaveData.bag.things.gateFoil,undefined);
    // 验证最末封信在满配下也要逐枚签收，通关不会把人送走。
    joined.world.pos={x:0,y:42};
    for(const id of Object.keys(joined.eventSaveData))if(id.startsWith('gate')&&id!=='gateLetter9')joined.eventSaveData[id].experienced=true;
    joined.generation=80;Object.assign(joined.skill,{melee:320,agile:320,fighter:26});
    joined.currentEquip={foot:'gateBoots',hand:'gateGlove',neck:'gateChain',body:'gateCoat',head:'gateBand'};
    joined.defaultWeapon=['gateAxe','gateAxe'];
    for(const id of ['gateAxe',...Object.values(joined.currentEquip)])joined.boxSaveData.bag.things[id]=1;
    await draft.fill(JSON.stringify(joined));await click('应用修改');await click('进入万址之门');
    await click('挑战寄信的你');
    const keys={b:'贯穿',d:'牵引',g:'折返'};
    for(const a of 'bdgdgbgbdgddbgdbgddbg'){
        if(await page.locator('.gate-seals .signed').count()===0)await snap('gate-letter');
        await click(keys[a]);
    }
    assert.match(await page.locator('.gate-log').innerText(),/第十封信/);
    await click('全部拾取');if(await button('返回').count())await click('返回');
    await click('返回地图');await click('开发者模式');
    const end=JSON.parse(await draft.inputValue());
    assert(end.eventSaveData.gateReady.experienced&&end.eventSaveData.gateLetter9.experienced);
    assert.deepEqual(end.world.pos,{x:0,y:42});
    assert.equal(end.boxSaveData.bag.things.gateStar,2);
    console.log('旧档、手记定位、实车到站、门战、耗材、战利品、三环校准、末封签收与门环待机通过');
}).catch(e=>{console.error(e);process.exitCode=1});
