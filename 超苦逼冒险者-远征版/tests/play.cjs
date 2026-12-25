// 用隔离的临时浏览器配置测试本地游戏。运行 node tests/play.cjs，需要 Playwright 和 Edge。
const path = require('path'), fs = require('fs'), url = require('url'), assert=require('node:assert/strict');
const {chromium} = require(require.resolve('playwright',{paths:[__dirname,path.dirname(process.execPath)]}));
const entry=url.pathToFileURL(path.resolve(__dirname,'../超苦逼冒险者-远征版.html')).href;
const out=process.env.EXP_TEST_OUT||path.join(require('os').tmpdir(),'expedition-tests');
async function play(work){
    fs.mkdirSync(out,{recursive:true});
    const browser=await chromium.launch({channel:process.env.EXP_BROWSER||'msedge',headless:true});
    const page=await browser.newPage({viewport:{width:1366,height:820}});
    const failures=[];
    page.setDefaultTimeout(6000);
    page.setDefaultNavigationTimeout(30000);
    page.on('pageerror',err=>{console.error(err.stack);failures.push(err.message);});
    page.on('console',msg=>{if(['error','warning'].includes(msg.type())) console.log(msg.type(),msg.text().slice(0,320));});
    page.on('dialog',d=>d.type()==='prompt'?d.accept(d.defaultValue()):d.accept());
    const snap=async name=>page.screenshot({path:path.join(out,name+'.png'),fullPage:true});
    const button=(text,scope=page)=>scope.getByRole('button',{name:text,exact:true});
    const click=async (text,scope)=>{await button(text,scope).click();await idle()};
    const idle=()=>page.locator('.main:not(.busy)').waitFor({timeout:8000});
    const state=async()=>page.locator('body').innerText();
    const pick=async k=>page.locator('.x-select-site').selectOption(k);
    try{
        await page.goto(entry);
        await idle();
        await work({page,snap,button,click,idle,state,pick,assert,out,entry});
        assert.deepEqual(failures,[]);
        console.log('游戏验证通过',out);
    } catch(e) {
        await snap('failure');
        console.error((await state()).slice(0,2200));throw e;
    } finally{await browser.close()}
}
module.exports=play;
if(require.main===module)play(async({page,snap,click,idle,state,pick,assert})=>{
    await snap('home');
    await click('出门 · 世界地图');
    await pick('27,23');
    await snap('map');
    await click('步行前往');
    await click('进入静谧森林');
    await snap('forest');
    await click('砍');
    await click('砍');
    await click('全部拾取');
    await click('返回');
    await click('返回地图');
    await pick('30,24');
    await click('步行前往');
    await click('进入基地');
    await click('建造');
    await snap('build');
    await click('建造',page.locator('tr').filter({hasText:'制造台'}).first());
    await click('建造');
    await click('建造',page.locator('tr').filter({hasText:'床铺'}).first());
    await click('存档');
    const slot=page.locator('.x-slot').first();
    await click('保存',slot);
    await snap('saves');
    const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('expedition.save.1')));
    assert(save.world.bases['30,24'].buildings.makeTable.own);
    assert(save.world.bases['30,24'].buildings.sleepPlace.own);
    assert.equal(save.boxSaveData.bag.things.wood,2);
    assert(save.time.hour>17);
    await page.reload();await idle();
    await click('存档');
    await click('读取',slot);
    assert.match(await state(),/制造台/);
    assert.match(await state(),/床铺/);
    await snap('loaded');
    console.log('已完成砍树、往返、建造、保存及重载，第 1 天',save.time.hour);
}).catch(e=>{console.error(e);process.exitCode=1});
