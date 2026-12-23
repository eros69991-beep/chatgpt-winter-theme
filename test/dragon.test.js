const test=require('node:test'),A=require('node:assert/strict');
const {dragonGeo,dragonBar}=require('../src/dragon.js');
test('进度越大身子越长，头不出进度条',()=>{let last=-1;for(let p=0;p<=1.0001;p+=.05){const g=dragonGeo(p,207);A.ok(g.x1>last);last=g.x1;A.ok(g.right<=207.01);A.ok(g.x0>=12)}});
test('0%、100%、超出范围都画得出来',()=>{for(const p of[0,.01,1,-1,2]){const s=dragonBar(p,207);A.ok(!/NaN|undefined|Infinity/.test(s),String(p))}A.equal(dragonGeo(-1,207).x1,dragonGeo(0,207).x1);A.equal(dragonGeo(2,207).x1,dragonGeo(1,207).x1)});
