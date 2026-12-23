const test=require('node:test'),A=require('node:assert/strict');
const {SHEET,loopPos,cell,Blink,shouldRun}=require('../src/loop.js'),{CONFIG}=require('../src/config.js');
test('循环首尾相接：最后一格的下一格是第一格，转一圈回到原处',()=>{
  const n=40,ms=6000,e=loopPos(ms-1,ms,n);A.equal(e.i,n-1);A.equal(e.j,0);A.deepEqual(loopPos(ms,ms,n),loopPos(0,ms,n));
  let p=0;for(let t=0;t<ms*3;t+=50){const q=loopPos(t,ms,n),v=q.i+q.f,d=(v-p+n)%n;A.ok(d<1,'一次跳了 '+d+' 格');p=v}});
test('每一格都在图里，不越界',()=>{for(const s of Object.values(SHEET))for(let i=0;i<s.n;i++){const[x,y]=cell(s,i);A.ok(x+s.w<=s.col*s.w&&y+s.h<=Math.ceil(s.n/s.col)*s.h)}});
test('眨眼间隔随机，在设定范围里，闭眼时间够短',()=>{let q=7;const r=()=>(q=q*16807%2147483647)/2147483647,b=new Blink(CONFIG,r),at=[];let on=false,s=0;
  for(let t=0;t<20*60e3;t+=10){const v=b.shut(t);if(v&&!on){at.push(t);s=t}if(!v&&on)A.ok(t-s<=CONFIG.blinkShutMs+10);on=v}
  const g=at.slice(1).map((v,i)=>v-at[i]),[a,z]=CONFIG.blinkEveryMs;A.ok(at.length>80);A.ok(Math.min(...g)>=a&&Math.max(...g)<=z+CONFIG.blinkShutMs+20);A.ok(new Set(g).size>g.length/2,'间隔太整齐')});
test('窗口在后台放了很久再回来，不会连着眨眼',()=>{const b=new Blink(CONFIG,()=>.5);b.shut(0);const t=3600e3;b.shut(t);let c=0,on=false;for(let u=t;u<t+CONFIG.blinkEveryMs[0];u+=10){const v=b.shut(u);if(v&&!on)c++;on=v}A.ok(c<=1)});
test('窗口藏起来，或系统要求减少动态，就不动',()=>{A.equal(shouldRun(false,false),true);A.equal(shouldRun(false,true),false);A.equal(shouldRun(true,false),false)});
