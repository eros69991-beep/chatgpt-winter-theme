// node tools/build.js → 生成 demo/index.html（单文件，图片走 assets/）
const fs=require('fs'),p=require('path'),r=f=>fs.readFileSync(p.join(__dirname,'..',f),'utf8');
const js=['config','layout','brain','fx','dragon','snowcap','loop','stage'].map(f=>r(`src/${f}.js`)).join('\n').replace(/^if \(typeof module.*$/gm,'');
fs.writeFileSync(p.join(__dirname,'../demo/index.html'),r('demo/index.tpl.html').replace('/*CSS*/',()=>r('src/stage.css')+r('src/theme.css')).replace('/*SRC*/',()=>js));
