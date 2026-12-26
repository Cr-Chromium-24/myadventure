// 物资手记只读查询，覆盖酒类、可替换配方和跳转到原料。
const play=require('./play.cjs');
play(async({page,click,assert,snap})=>{
    await click('远征手记');await click('物资');
    const search=page.getByLabel('查找物资'),choose=page.getByLabel('选择物资');
    const guide=page.locator('.x-supply'),entries=guide.locator('.x-entry');
    const ids=await choose.locator('option').evaluateAll(options=>options.map(o=>o.value));
    assert.equal(new Set(ids).size,ids.length);
    for(const id of ['bread','veg','fruitAlco','alco','beer','iceAlco','farmUpgrade','blood','hotWater'])assert(ids.includes(id));
    console.log('物资目录共',ids.length,'项');
    await search.fill('酒类');
    assert.deepEqual((await choose.locator('option').allTextContents()).sort(),
        ['麦酒','果酒','温酒','鸡尾酒','极烈朗姆','冰镇酒','酒精','昼莓酒'].sort());
    for(const [name,n] of [['极烈朗姆',1],['鸡尾酒',1],['冰镇酒',3],['温酒',3],['果酒',4]]){
        await click(name,guide.locator('.x-matches'));
        assert.equal(await entries.filter({hasText:'炊具'}).locator('.x-components').count(),n);
    }
    assert.match(await guide.innerText(),/浆果 ×6/);
    await snap('supply-wine');
    await choose.selectOption('alco');
    assert.equal(await entries.filter({hasText:'纯化'}).count(),2);
    await click('麦酒 ×4',guide);
    assert.match(await guide.innerText(),/小麦 ×6/);
    await click('小麦 ×6',guide);
    assert.match(await guide.innerText(),/农田/);
    await search.fill('朗姆酒');
    assert.equal(await choose.inputValue(),'vodka');
    await search.fill('酒');
    assert.equal(await choose.locator('option[value="vodka"]').count(),1);
    console.log('酒类筛选、烹饪、酿造、纯化和原料跳转正常');
}).catch(e=>{console.error(e);process.exitCode=1});
