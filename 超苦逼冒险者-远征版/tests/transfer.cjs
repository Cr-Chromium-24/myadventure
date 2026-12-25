// 在独立浏览器中验证双向按量取放和原有的快捷操作。
const play=require('./play.cjs');
play(async({page,click,button,snap,assert})=>{
    await click('设置');await click('开启开发者模式');await click('双基地试驾');await click('应用修改');
    await click('大箱子');
    const qty=page.getByLabel('转移数量'), dialog=page.getByRole('dialog',{name:'按数量取放'});
    const wood=page.locator('.bigBox .art-wood');
    await click('按数量取出木头');
    for(const v of ['0','49','1.5']){
        await qty.fill(v);
        assert(await button('确认取出').isDisabled());
    }
    await qty.fill('17');
    await snap('transfer');
    await qty.press('Enter');
    await dialog.waitFor({state:'hidden'});
    assert.equal(await button('按数量取出木头').innerText(),'31');
    assert.equal(await button('按数量放入木头').innerText(),'17');
    await click('按数量放入木头');await click('一半');
    assert.equal(await qty.inputValue(),'8');
    await click('确认放入');
    await wood.click({modifiers:['Alt']});
    await click('全部');assert.equal(await qty.inputValue(),'39');
    await qty.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.equal(await button('按数量放入木头').innerText(),'9');
    await wood.click({modifiers:['Control']});
    assert.equal(await button('按数量放入木头').innerText(),'19');
    await wood.click();
    assert.equal(await button('按数量放入木头').innerText(),'48');
    await click('按数量放入木头');await qty.fill('30');await click('确认放入');
    await click('返回');await click('井');
    await click('按数量取出水');await qty.fill('3');await click('确认取出');
    await click('返回');await click('开发者模式');
    const d=JSON.parse(await page.getByLabel('存档 JSON').inputValue());
    const boxes=d.world.bases[d.world.active].boxes;
    assert.deepEqual([d.boxSaveData.bag.things.wood,boxes.bigBox.things.wood],[18,30]);
    assert.deepEqual([d.boxSaveData.bag.things.water,boxes.well.things.water],[11,7]);
    console.log('指定取出、对半放回、取消、Ctrl 快捷转移、整组转移和水井取水通过。');
}).catch(e=>{console.error(e);process.exitCode=1});
