// 提前编译原作的 JSX，双击离线页面时不再加载编译器。
const fs = require('node:fs');
const path = require('node:path');
const babel = require('../src/browser.min.js');
const src = path.join(__dirname,'..','src');
const files = ['main.js','expedition-ui.js','expedition-map.js','expedition-menu.js','expedition-snow-ui.js','expedition-tide-ui.js','expedition-gate-ui.js'];
const output = path.join(src,'expedition-app.js');
const code = files.map(file=>{
    const raw = fs.readFileSync(path.join(src,file),'utf8').replace(/\r\n?/g,'\n');
    const text = raw.match(/Text\(function\(\)\{\/\*([\s\S]*)\*\/\}\);/);
    if(!text) throw new Error('无法读取界面源文件 '+file);
    return text[1];
}).join('\n')+'\nrender();\n';
const app = babel.transform(code,{sourceMaps:false,comments:false,compact:true,filename:'expedition.jsx'}).code;
const result = '// 由 tools/build.cjs 从界面源文件生成。请修改源文件后重新构建。\n(function(){\n'+app+'\n})();\n';
if(fs.existsSync(output) && fs.readFileSync(output,'utf8').replace(/\r\n?/g,'\n')===result) console.log('离线界面已是最新版本');
else {
    if(process.argv.includes('--check'))throw new Error('运行 node tools/build.cjs 以更新界面文件。');
    fs.writeFileSync(output,result,'utf8');
    console.log('离线界面已生成');
}
