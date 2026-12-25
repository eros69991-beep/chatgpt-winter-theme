const test=require('node:test'),A=require('node:assert/strict');
const {layout,resolve,SPOT,L}=require('../src/layout.js');
const SIZES=[[1920,1080],[1680,1050],[1512,982],[1440,900],[1280,900],[1280,800],[1180,820],[1000,800],[945,1000],[900,700],[700,800],[560,700],[420,760],[2560,1080]];
const all=[];for(const[W,H]of SIZES)for(const side of[0,265])for(const right of[0,300]){if(W-side-right<300)continue;all.push({W,H,side,right,l:layout({W,H,side,right}),n:`${W}x${H} 侧栏${side} 右栏${right}`})}
test('房间永远铺满，不露底',()=>{for(const{W,H,side,right,l,n}of all)for(const m of[l,layout({W,H,side,right,home:true})]){A.ok(m.room.x<=side+.01,n);A.ok(m.room.x+m.room.w>=W-right-.01,n);A.ok(m.room.y<=.01&&m.room.y+m.room.h>=H-.01,n)}});
test('文字不压到她，任何位置都不压',()=>{for(const{l,n}of all)for(const p of['window','desk','table','input'])if(l.can[p])A.ok(l.text.x+l.text.w<=(SPOT[p]?SPOT[p].clear*l.room.w+l.room.x:l.lean.x)+.01,n+' '+p)});
test('允许去的位置，人一定在画面里',()=>{for(const{W,right,side,l,n}of all)for(const p of['window','desk','table','input','small'])if(l.can[p]){const b=l.box(p),r=SPOT[p]?SPOT[p].right*l.room.w+l.room.x:b.x+b.w;A.ok(r<=W-right+7,n+' '+p+' '+r);A.ok(b.x>=side,n+' '+p);A.ok(b.y>=0,n+' '+p)}});
test('电脑桌被裁掉时，不派她去电脑前',()=>{for(const{l,n}of all)if(!l.can.desk)A.notEqual(resolve(l,'desk',false),'desk',n);const l=layout({W:1000,H:800,side:265});A.equal(l.tier,'mid');A.equal(resolve(l,'desk',false),'window')});
test('1000以上趴桌子，680到1000趴输入框，再小只在等确认时露面',()=>{
  A.equal(resolve(layout({W:1440,H:900,side:265}),'near',false),'table');A.equal(resolve(layout({W:1440,H:900}),'near',false),'table');
  A.equal(resolve(layout({W:1000,H:800,side:265}),'near',false),'input');
  const s=layout({W:560,H:700});A.equal(resolve(s,'near',false),null);A.equal(resolve(s,'near',true),'small');A.equal(resolve(s,'window',false),null)});
test('你平时的窗口（1440x900）三个位置都能用，收侧栏时房间不动、文字恢复原宽',()=>{const o=layout({W:1440,H:900,side:265}),c=layout({W:1440,H:900});for(const l of[o,c])A.ok(l.can.window&&l.can.desk&&l.can.table);A.equal(o.room.x,c.room.x);A.equal(c.text.w,655);A.ok(o.text.w>=470)});
test('文字不会窄到没法读，也不超出可见区',()=>{for(const{W,side,right,l,n}of all){A.ok(l.text.w>=Math.min(390,W-side-right-L.pad)-.01,n+' '+l.text.w);A.ok(l.text.x>=side&&l.text.x+l.text.w<=W-right,n)}});
test('输入框始终完整可见',()=>{for(const{W,H,side,right,l,n}of all){const c=l.composer;A.ok(c.x>=side&&c.x+c.w<=W-right&&c.y+c.h<=H&&c.w>=260,n)}});
test('连续拖窗口：从1600拖到420，她不会去看不见的地方，也不会乱跳',()=>{let last=null,flips=0;for(let W=1600;W>=420;W-=5){const l=layout({W,H:850,side:W>700?265:0});for(const p of['window','desk','near']){const r=resolve(l,p,true);A.ok(r===null||l.can[r],W+' '+p+' '+r)}const r=resolve(l,'near',true);if(r!==last){flips++;last=r}}A.ok(flips<=5,'换姿势次数 '+flips)});
test('宽栏：聊天列放宽、居中、不出界，她哪儿都不去；房间和输入框不动',()=>{for(const{W,H,side,right,l,n}of all){const w=layout({W,H,side,right,wide:true}),R=W-right;A.ok(w.text.w>=l.text.w&&w.text.w<=L.textWide,n);A.ok(w.text.x>=side&&w.text.x+w.text.w<=R+.01,n);A.deepEqual(w.room,l.room,n);A.deepEqual(w.composer,l.composer,n);for(const p of['window','desk','near'])A.equal(resolve(w,p,true),null,n)}
  A.equal(layout({W:1408,H:798,side:261,wide:true}).text.w,768)});
