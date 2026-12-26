// 在独立浏览器里实际乘车、约战、解谜、重载和领取结局奖励。
const play=require('./play.cjs');
play(async({page,click,button,pick,idle,assert,snap})=>{
    const draft=page.getByLabel('存档 JSON');
    const check=async()=>{await click('开发者模式');const s=JSON.parse(await draft.inputValue());await click('关闭');return s;};
    const drive=async(point,name)=>{
        await pick(point);
        if(await button('汽车前往').count())await click('汽车前往');
        await click('进入'+name);
    };
    const battle=async(name,record=false)=>{
        await click('挑战'+name);
        const beat=page.locator('.snow-beat');
        assert.match(await beat.innerText(),/第 1 回合/);
        if(record){
            await snap('snow-battle');
            await page.locator('.battleTable select').first().selectOption({label:'拳头'});
            await button('攻击').first().click();await idle();
            assert.match(await beat.innerText(),/第 2 回合/);
        }
        for(let i=0;i<4&&await beat.count();i++){
            await button('攻击').last().click();await idle();
        }
        await click('全部拾取');
        if(await button('返回').count())await click('返回');
    };
    await click('设置');await click('开启开发者模式');await click('双基地试驾');await click('揭开迷雾');
    const d=JSON.parse(await draft.inputValue());
    d.boxSaveData.bag.size=44;
    d.boxSaveData.bag.things={testWeapon:1,axe:1,shovel:1,pickaxe:1,battery:2,wire:4,fuel:80};
    d.defaultWeapon=['testWeapon','testWeapon'];
    d.skill.def=100000;d.skill.agile=20000;
    for(const id of Object.keys(d.eventSaveData))if(id.startsWith('snow'))delete d.eventSaveData[id];
    for(const id of ['switchyard','rootwood','brassPit','dayGarden','bellFerry','platformZero'])delete d.placeSaveData[id];
    for(const id of ['switchBlade','ringRifle','sunWand'])delete d.durableSaveData[id];
    await draft.fill(JSON.stringify(d));await click('应用修改');
    await click('远征手记');await click('雪线末班车');await snap('snow-start');
    await click('定位',page.locator('.snow-log .x-entry').filter({hasText:'多出来的乘客'}));
    await page.getByLabel('交通方式').selectOption('car');await click('汽车前往');await click('进入折返站');
    await click('修复售票机 · 1 小时');await snap('snow-station');await click('返回地图');
    await drive('5,11','铜喉矿坑');await click('挑战吞声矿龙');await click('跑路');
    assert(await button('挑战吞声矿龙').count());
    await battle('吞声矿龙',true);await click('返回地图');
    await drive('12,5','白昼温室');await battle('玻璃蜂后');await click('返回地图');
    await drive('4,18','倒生林场');await snap('snow-grove');await battle('倒悬树王');await click('返回地图');
    const mid=await check();
    assert(mid.eventSaveData.snowChord.experienced);
    assert.equal(mid.boxSaveData.bag.things.whistle,6);
    await click('存档');await click('保存',page.locator('.x-slot').last());
    await page.reload();await idle();await click('存档');await click('读取',page.locator('.x-slot').last());
    assert.deepEqual((await check()).eventSaveData,mid.eventSaveData);
    await drive('1,7','沉钟渡');await snap('snow-ferry');
    for(const tone of ['铜铃','木铃','瓷铃'])await click(tone);
    assert.match(await page.locator('.snow-chime').innerText(),/没有回应/);
    for(const tone of ['瓷铃','木铃','铜铃'])await click(tone);
    await battle('渡河巨鲸');await click('返回地图');
    await drive('5,1','零号站台');await battle('无名列车长');await snap('snow-ending');
    await page.locator('.snow-choice button').filter({hasText:'陪煤球留灯'}).click();await click('确认结局');
    await battle('极夜追猎者');await click('返回地图');
    const end=await check();
    assert(end.eventSaveData.snowLamp.experienced&&end.eventSaveData.snowNight.experienced);
    assert.equal(end.boxSaveData.bag.things.auroraShard,1);
    await click('远征手记');await click('雪线末班车');await snap('snow-log');
    await click('物资');await page.getByLabel('查找物资').fill('极光棱晶');
    assert.match(await page.locator('.x-supply').innerText(),/极夜追猎者/);
    console.log('旧档补全、车站、守卫弱点、逃跑、实车路线、重载、引航钟、结局、夜班、手记均通过');
}).catch(e=>{console.error(e);process.exitCode=1});
