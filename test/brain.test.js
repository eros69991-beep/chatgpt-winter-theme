const test=require('node:test'),A=require('node:assert/strict');
const {Brain}=require('../src/brain.js'),{CONFIG:C}=require('../src/config.js');
const S=1e3,M=60e3;
function rig(mem={lastDay:'d'},random=()=>.5){const log=[];let t=1e9;
  const b=new Brain(C,{go:(p,w)=>log.push(p),gesture:g=>log.push(g)},{random,memory:mem});
  return{b,log,get t(){return t},run(ms){for(const e=t+ms;t<e;){t+=250;b.tick(t)}},do(n,...a){b[n](t,...a)}}}
const reply=(r,ms)=>{r.do('send');r.do('replyStart');r.run(ms);r.do('replyEnd')};
test('短回复从不换位置，只偶尔转头',()=>{const r=rig(undefined,Math.random);for(let i=0;i<60;i++){reply(r,4*S);r.run(6*S)}
  A.ok(r.log.every(x=>x==='glance'));A.ok(r.log.length>=60/7-1&&r.log.length<=60/4,String(r.log.length))});
test('忙满20秒才去电脑前；你一直看着，干完也过来给你看，待30秒',()=>{const r=rig();r.do('replyStart');r.run(19.5*S);A.deepEqual(r.log,[]);r.run(S);A.deepEqual(r.log,['desk']);r.run(20*S);r.do('replyEnd');A.deepEqual(r.log,['desk','near']);r.run(29*S);A.equal(r.b.place,'near');r.run(2*S);A.equal(r.b.place,'window')});
test('刚来过又干完一件，只笑一下，闲一分钟回窗台',()=>{const r=rig({lastDay:'d',lastVisit:1e9});reply(r,30*S);A.deepEqual(r.log.filter(x=>x!=='glance'),['desk','smile']);r.run(59*S);A.equal(r.b.place,'desk');r.run(2*S);A.equal(r.b.place,'window')});
test('连着聊时留在电脑前，不来回闪',()=>{const r=rig({lastDay:'d',lastVisit:1e9});reply(r,30*S);r.log.length=0;for(let i=0;i<10;i++){r.run(40*S);reply(r,5*S)}A.deepEqual(r.log.filter(x=>x!=='glance'),[])});
test('干活时切走，回来她在等你；间隔没到，第二次不过来',()=>{const r=rig();r.do('replyStart');r.run(5*S);r.do('leave');r.run(40*S);r.do('replyEnd');r.run(3*M);A.equal(r.b.place,'desk');r.do('back');A.equal(r.b.place,'near');r.run(31*S);A.equal(r.b.place,'window');
  r.log.length=0;r.do('replyStart');r.do('leave');r.run(30*S);r.do('replyEnd');r.do('back');A.deepEqual(r.log,['desk','smile']);r.run(11*M);
  r.do('replyStart');r.do('leave');r.run(30*S);r.do('replyEnd');r.do('back');A.equal(r.b.place,'near')});
test('短回复时切走再回来，不过来',()=>{const r=rig();r.do('replyStart');r.do('leave');r.run(8*S);r.do('replyEnd');r.do('back');A.deepEqual(r.log,[])});
test('等确认会一直等，不受间隔限制，确认后接着干',()=>{const r=rig({lastDay:'d',lastVisit:1e9});r.do('replyStart');r.run(25*S);r.do('needInput');r.run(10*M);A.equal(r.b.place,'near');r.do('inputGiven');A.equal(r.b.place,'desk');r.run(S);r.do('replyEnd');A.equal(r.log.at(-1),'smile')});
test('你不在时等确认，回来才过来',()=>{const r=rig();r.do('replyStart');r.do('leave');r.run(5*S);r.do('needInput');A.deepEqual(r.log,[]);r.do('back');A.deepEqual(r.log,['near']);r.do('inputGiven');A.equal(r.b.place,'window')});
test('等确认时被直接停掉，不会卡在近处',()=>{const r=rig();r.do('replyStart');r.run(S);r.do('needInput');r.do('replyEnd');r.run(S);A.notEqual(r.b.place,'near')});
test('当天第一次打开过来，同一天再开不过来；离开半小时回来过来',()=>{const r=rig({});r.do('open','d1');A.equal(r.b.place,'near');r.run(31*S);r.do('open','d1');A.equal(r.b.place,'window');r.do('leave');r.run(31*M);r.do('back');A.equal(r.b.place,'near')});
test('过来时又开始干活，看完你再去电脑前',()=>{const r=rig({});r.do('open','d1');r.run(15*S);r.do('replyStart');r.run(16*S);A.equal(r.b.place,'window');r.run(5*S);A.equal(r.b.place,'desk')});
test('模拟8小时随机使用：非确认的过来间隔不少于设定值',()=>{let seed=7;const R=()=>(seed=seed*16807%2147483647)/2147483647;const r=rig({},R);const v=[];r.b.out.go=(p,w)=>{r.log.push(p);if(p==='near'&&w!=='在等你确认')v.push(r.t)};r.do('open','x');
  const e=r.t+8*60*M;let msgs=0;while(r.t<e){msgs++;r.do('send');r.do('replyStart');if(R()<.4)r.do('leave');r.run(R()<.3?(20+R()*200)*S:(2+R()*10)*S);r.do('replyEnd');r.run(R()*3*M);r.do('back');r.run(R()*M)}
  for(let i=1;i<v.length;i++)A.ok(v[i]-v[i-1]>=C.visitCooldownMs);A.ok(v.length>=16&&v.length<=48,'8小时过来'+v.length+'次');console.log('8小时',msgs,'条消息 → 过来',v.length,'次，去电脑前',r.log.filter(x=>x==='desk').length,'次，转头',r.log.filter(x=>x==='glance').length,'次')});
test('等确认时直接发新消息，也不会卡在近处',()=>{const r=rig();r.do('replyStart');r.run(S);r.do('needInput');r.do('send');r.do('replyStart');r.run(S);A.equal(r.b.place,'window')});
// —— 点她 ——
test('点她就过来，不受间隔限制，一直待着；再点才回去',()=>{const r=rig({lastDay:'d',lastVisit:1e9});r.do('poke');A.equal(r.b.place,'near');r.run(20*M);A.equal(r.b.place,'near');for(let i=0;i<5;i++){reply(r,5*S);r.run(10*S)}A.equal(r.b.place,'near');r.do('poke');A.equal(r.b.place,'window');A.deepEqual(r.log,['near','window'])});
test('叫来以后开始干长活，她去电脑前，干完再过来',()=>{const r=rig();r.do('poke');r.do('replyStart');r.run(19*S);A.equal(r.b.place,'near');r.run(2*S);A.equal(r.b.place,'desk');r.run(20*S);r.do('replyEnd');A.equal(r.b.place,'near');r.run(31*S);A.equal(r.b.place,'window')});
test('正在干活时点她，过来待一会儿再回电脑前',()=>{const r=rig();r.do('replyStart');r.run(25*S);r.do('poke');A.equal(r.b.place,'near');r.run(29*S);A.equal(r.b.place,'near');r.run(2*S);A.equal(r.b.place,'desk')});
test('她自己过来时点她，马上回去',()=>{const r=rig({});r.do('open','d1');r.run(2*S);r.do('poke');A.equal(r.b.place,'window');r.run(M);A.equal(r.b.place,'window')});
test('叫来以后遇到等确认，确认或停掉都不把她赶走，也不卡住',()=>{const r=rig();r.do('poke');r.do('replyStart');r.run(5*S);r.do('needInput');r.run(M);r.do('inputGiven');r.run(5*S);A.equal(r.b.place,'near');r.do('needInput');r.do('replyEnd');r.run(S);A.equal(r.b.place,'near');r.do('poke');A.equal(r.b.place,'window')});
test('等确认时点她，她回去；确认完一切照常',()=>{const r=rig();r.do('replyStart');r.run(S);r.do('needInput');r.do('poke');A.equal(r.b.place,'window');r.run(M);A.equal(r.b.place,'window');r.do('inputGiven');r.run(21*S);A.equal(r.b.place,'desk')});
test('普通聊天发多少句都不会过来',()=>{const r=rig();for(let i=0;i<200;i++){reply(r,8*S);r.run(5*S)}A.ok(!r.log.includes('near'))});
test('刚确认完活就干完，不会来回闪；刚被点走也不马上再来',()=>{const r=rig();r.do('replyStart');r.run(25*S);r.do('needInput');r.run(15*M);r.do('inputGiven');r.run(S);r.do('replyEnd');A.deepEqual(r.log,['desk','near','desk','smile']);const q=rig({});q.do('open','d1');q.do('poke');q.log.length=0;reply(q,30*S);A.deepEqual(q.log.filter(x=>x!=='glance'),['desk','smile'])});
test('切到别的聊天，不当成活干完了；她闲一分钟回窗台',()=>{const r=rig();r.do('replyStart');r.run(25*S);A.equal(r.b.place,'desk');r.do('switched');r.run(5*S);A.equal(r.b.place,'desk');r.run(M);A.equal(r.b.place,'window');A.ok(!r.log.includes('near'));r.do('needInput');A.equal(r.b.place,'near');r.do('switched');r.run(S);A.equal(r.b.place,'window')});
test('你停掉的、出错的，不算干完：不过来，闲一分钟回窗台',()=>{for(const how of['stopped','failed']){const go=[],b=new Brain(C,{go:p=>go.push(p),gesture(){}},{random:()=>.5,memory:{lastDay:'x'}});b.replyStart(0);b.tick(C.longWorkMs);A.equal(b.place,'desk');b.replyEnd(C.longWorkMs+9e3,how);b.tick(C.longWorkMs+10e3);A.equal(b.place,'desk',how);b.tick(C.longWorkMs+9e3+C.backToWindowMs);A.deepEqual(go,['desk','window'],how)}});
test('你不在时出错，回来也不当成干完了',()=>{const b=new Brain(C,{go(){},gesture(){}},{random:()=>.5,memory:{lastDay:'x'}});b.replyStart(0);b.tick(C.longWorkMs);b.leave(C.longWorkMs+1);b.replyEnd(C.longWorkMs+2,'failed');b.back(C.longWorkMs+60e3);A.notEqual(b.place,'near')});
