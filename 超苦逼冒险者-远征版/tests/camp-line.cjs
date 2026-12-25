// 在独立浏览器中走完营地流水线示例、编辑工序和存档重读。
const play=require('./play.cjs');
play(async({page,click,idle,snap,assert})=>{
    const draft=page.getByLabel('存档 JSON');
    async function inspect(){
        await click('开发者模式');
        const s=JSON.parse(await draft.inputValue());
        await click('关闭');
        return s;
    }
    await click('设置');await click('开启开发者模式');await click('营地流水线');await click('应用修改');
    await click('机器人');await snap('camp-line');await click('返回');
    await click('床铺');await page.locator('.advan input').first().fill('8');await click('睡觉');await click('返回');
    const state=await inspect(),home=state.world.bases[state.world.active],stock=home.boxes.bigBox.things;
    const {farm,alco,trap}=home.buildings;
    assert.equal(stock.beer,4);
    assert.equal(stock.feather,2);
    assert.equal(stock.seed,15);
    assert.equal(stock.wheat,3);
    assert.equal(stock.water,2);
    assert.equal(home.boxes.marshGasTank.things.shit,4);
    assert(farm.list[0].timeNow>0 && farm.list[0].timeNow<16);
    assert(alco.list[0].timeNow>0 && alco.list[0].timeNow<8);
    assert.equal(trap.list[0].succeed,false);
    console.log('营地自动收取、补种、续酿、留种、补料和布设完成',stock);
    await click('机器人');await snap('camp-after');await click('编辑调度');
    await page.getByLabel('同时占用槽位').first().selectOption('2');
    await click('酿酒制油');await snap('camp-edit');await click('保存调度');
    await click('返回');
    const final=await inspect();
    assert.equal(final.world.robots[0].orders[2].slots,2);
    assert.equal(final.world.robots[0].orders.at(-1).item,'fuel');
    const slot=page.locator('.x-slot').last();
    await click('存档');await click('保存',slot);await page.reload();await idle();
    await click('存档');await click('读取',slot);
    assert.deepEqual(await inspect(),final);
    console.log('多槽位、追加酿酒制油工序、进度重读正常。');
}).catch(e=>{console.error(e);process.exitCode=1});
