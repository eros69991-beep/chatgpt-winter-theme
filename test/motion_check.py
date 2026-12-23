"""真开浏览器检查动画：脸和原图一致、开始不跳、循环不跳、晚上不漏白天、切后台会停、不用的图会放掉。python3 test/motion_check.py"""
import sys,os,io,pathlib,json,subprocess,base64,functools
from playwright.sync_api import sync_playwright
import numpy as np,cv2
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parent.parent;bad=[];n=0
def ck(ok,m):
    global n;n+=1
    if not ok:bad.append(m)
im=functools.lru_cache(2)(lambda f:np.array(Image.open(ROOT/'assets'/(f+'.webp')).convert('RGBA')).astype(np.float32))
def over(a,bg=128.):k=a[...,3:]/255;return a[...,:3]*k+bg*(1-k)
PACK,SPOT=json.loads(subprocess.check_output(['node','-e',"const{PACK}=require('./src/loop.js'),{SPOT}=require('./src/layout.js');console.log(JSON.stringify([PACK,SPOT]))"],cwd=ROOT))
def cells(f,s,n=None):a=im(f);return[a[i//s['col']*s['h']:][:s['h'],i%s['col']*s['w']:][:,:s['w']] for i in range(n or s['n'])]
# 每个姿势：静止图、脸在静止图里的框（x,y,w,h）、开始那格要不要和静止图对上
# go：叫大脑去哪；size：在多大的窗口里看；r：呼吸最多挪几像素；still：静止图文件名
POSE={'window':dict(face=(75,43,38,52),start=False),'desk':dict(face=(142,78,42,58),start=True),
'table':dict(face=(205,325,190,150),start=True,go='near',r=3.2),'input':dict(face=(208,350,222,170),start=True,go='near',r=3.6,still='lean',size=(1000,800))}
at=lambda k:(0,0) if PACK[k].get('full') else (round(SPOT[k]['x']*1920),round(SPOT[k]['y']*1080))
mv=lambda q,u,v:cv2.warpAffine(q,np.float32([[1,0,-u],[0,1,-v]]),(q.shape[1],q.shape[0]))
# —— 素材 ——
for t in('day','night'):
    for k,o in POSE.items():
        s=PACK[k];still=over(im(f"{o.get('still',k)}-{t}"));C=[over(c) for c in cells(f"{s['file']}-{t}",s)];ox,oy=at(k)[0]-s.get('x',0),at(k)[1]-s.get('y',0);x,y,w,h=o['face'];a=still[y:y+h,x:x+w]
        # 允许呼吸带来的一两个像素位移；Flow 视频里崩掉的脸量出来是 34 以上
        def face(c,m=6):                       # 找最贴合的位置：先粗后细
            q=c[y+oy-m:][:h+2*m,x+ox-m:][:,:w+2*m].copy();f=lambda u,v:(float(np.abs(mv(q,u,v)[m:-m,m:-m]-a).mean()),u,v);st=o.get('r',1.25);b=f(0,0)
            while st>.12:b=min([b]+[f(b[1]+i*st/2,b[2]+j*st/2) for i in(-2,-1,0,1,2) for j in(-2,-1,0,1,2)]);st/=2.5
            return b[0]
        for i,c in enumerate(C):d=face(c);ck(d<8,f'{k} {t} 第{i}格：脸和原图不一样，差 {d:.1f}')
        st=[np.abs(p-q).mean() for p,q in zip(C,C[1:]+C[:1])];ck(st[-1]<=max(st[:-1])*1.2,f'{k} {t}：循环接头会跳 {st[-1]:.2f}/{max(st[:-1]):.2f}')
        if o['start']:
            g=C[0][oy:][:still.shape[0],ox:][:,:still.shape[1]];d=min(np.abs(mv(g,u,v)-still)[4:-4,4:-4].mean() for u in(-.5,-.25,0,.25,.5) for v in(-.5,-.25,0,.25,.5));ck(d<4,f'{k} {t}：从静止到动会跳一下，差 {d:.1f}')
    s=PACK['fire'];room=im('room-'+t)[s['y']:][:s['h'],s['x']:][:,:s['w'],:3];F=[c[...,:3] for c in cells('fire-'+t,s)]
    st=[np.abs(p-q).mean() for p,q in zip(F,F[1:]+F[:1])];ck(st[-1]<=max(st[:-1])*1.2,f'{t}：炉火接头会跳')
    for i,f in enumerate(F):ck(np.abs(f-room)[8:20,8:-8].mean()<7 and np.abs(f-room)[125:-8,8:-8].mean()<7,f'{t} 第{i}格：壁炉沿或柴架在动')
# 晚上脸上的光：和白天比，眉心和下巴要暗得一样多。下巴反而亮，就是从下往上打光，显得阴郁
for nm,b1,b2 in(('table',(270,340,60,22),(270,446,60,16)),('lean',(282,395,80,22),(282,489,80,17))):
    lit=lambda t,b:float(np.median(over(im(f'{nm}-{t}'))[b[1]:b[1]+b[3],b[0]:b[0]+b[2]]@np.float32([.2126,.7152,.0722])))
    up,dn=lit('night',b1)/lit('day',b1),lit('night',b2)/lit('day',b2);ck(abs(dn/up-1)<.05,f'{nm} 晚上：脸上下不匀，下巴比眉心亮 {dn/up-1:+.0%}');ck(up>.85,f'{nm} 晚上：脸太暗，只有白天的 {up:.0%}')
# —— 页面 ——
GET='''n=>{const c=document.querySelector(`.st-loop[data-loop=${n}]`);return{hidden:c.hidden,d:c.toDataURL('image/png')}}'''
def grab(g,k):r=g.evaluate(GET,k);return r['hidden'],np.array(Image.open(io.BytesIO(base64.b64decode(r['d'].split(',')[1]))).convert('RGBA')).astype(np.float32)
with sync_playwright() as p:
    exe='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':exe} if os.path.exists(exe) else {'channel':'chrome'}),args=['--allow-file-access-from-files','--no-sandbox'])
    g=b.new_page(viewport={'width':1940,'height':1220});err=[];g.on('pageerror',lambda e:err.append(str(e)));g.on('requestfailed',lambda r:err.append('图没读到 '+r.url.split('/')[-1]) if r.url.startswith('file:') else None)
    g.goto((ROOT/'demo/index.html').as_uri());g.wait_for_timeout(1800);g.evaluate("()=>__t.brain.poke(1e4)")   # 她开场会过来待 30 秒，先点回去，免得中途自己换位置
    g.evaluate("()=>{Object.assign(__t.S,{W:1440,H:900,side:true,right:false,fit:false});__t.relayout();__t.stage.loops.blink.level=()=>0}")
    size=lambda k:g.evaluate("([W,H])=>{Object.assign(__t.S,{W,H});__t.home(false)}",POSE[k].get('size',(1440,900)))
    for t in('day','night','day'):
        g.evaluate("t=>__t.theme(t)",t)
        for pose in POSE:
            size(pose);g.evaluate("p=>__t.go(p)",POSE[pose].get('go',pose));g.wait_for_timeout(2600);ck(g.evaluate("()=>__t.last")==pose,f'{t}：没去成 {pose}')
            for k in(pose,'fire'):
                h,a=grab(g,k);g.wait_for_timeout(900);_,c=grab(g,k);ck(not h,f'{t} {k}：没显示');ck(np.abs(a-c).mean()>.03,f'{t} {k}：没在动')
                near=lambda T:min(np.abs(over(c)[::3,::3]-over(q[::3,::3])).mean() for q in cells(f"{PACK[k]['file']}-{T}",PACK[k]));d,o=near(t),near('night' if t=='day' else 'day');ck(d*4<o,f'{t} {k}：不像这一套的画面（差 {d:.1f}，和另一套差 {o:.1f}）')
            ck(g.evaluate("p=>getComputedStyle(document.querySelector(`.st-who[data-p=${p}] .dy`)).visibility",pose)=='hidden',f'{t} {pose}：静止图没藏，会有重影')
            r=g.evaluate("([p,w])=>{const a=document.querySelector(`.st-loop[data-loop=${p}]`).getBoundingClientRect(),b=document.querySelector(`.st-who[data-p=${p}]`).getBoundingClientRect(),q=b.width/w;return[(a.x-b.x)/q,(a.y-b.y)/q,a.width/q,a.height/q]}",[pose,PACK[pose]['w'] if PACK[pose].get('full') else SPOT[pose]['w']*1920]);s=PACK[pose]
            ck(np.abs(np.array(r)-[s.get('x',0)-at(pose)[0],s.get('y',0)-at(pose)[1],s['w'],s['h']]).max()<1.6,f'{t} {pose}：动画和原位置对不上 {np.round(r,1)}')
    # 眨眼真的画上去了
    for pose in POSE:
        size(pose);g.evaluate("p=>{__t.go(p);__t.stage.loops.blink.level=()=>2}",POSE[pose].get('go',pose));g.wait_for_timeout(1200);_,c=grab(g,pose);e=PACK[pose]['blink'];q=c[e['y']:][:e['h'],e['x']:][:,:e['w']]
        S=cells(f"{e['file']}-day",e,e['states']*PACK[pose]['n']);O=[u[e['y']:][:e['h'],e['x']:][:,:e['w']] for u in cells(f"{PACK[pose]['file']}-day",PACK[pose])];m=(slice(7,-7),slice(7,-7))
        ck(min(np.abs(over(q)-over(u))[m].mean() for u in S)<min(np.abs(over(q)-over(u))[m].mean() for u in O),f'{pose}：该闭眼时没闭');g.evaluate("()=>{__t.stage.loops.blink.level=()=>0}")
    # 真的用鼠标点她：过来、回去；点她旁边没反应
    size('window');g.evaluate("()=>{__t.brain._go('window','测试');__t.brain.called=false;__t.brain.visitUntil=null;__t.go('window')}");g.wait_for_timeout(700)
    pt=lambda p,x,y:g.evaluate("([p,x,y])=>{const b=document.querySelector(`.st-who[data-p=${p}]`).getBoundingClientRect();return[b.x+b.width*x,b.y+b.height*y]}",[p,x,y])
    g.mouse.click(*pt('window',.8,.15));g.wait_for_timeout(700);ck(g.evaluate("()=>__t.last")=='window','点她旁边的窗户，她也过来了')
    g.focus('#q');g.mouse.click(*pt('window',.4,.5));g.wait_for_timeout(900);ck(g.evaluate("()=>__t.last")=='table','点她，她没过来');ck(g.evaluate("()=>document.activeElement.id")=='q','点她以后，输入框的光标丢了')
    g.mouse.click(*pt('table',.45,.5));g.wait_for_timeout(900);ck(g.evaluate("()=>__t.last")=='window','再点她，她没回去')
    g.mouse.dblclick(*pt('window',.4,.5));g.wait_for_timeout(1300);ck(g.evaluate("()=>__t.last")=='table','连点两下，她刚过来就被点回去了');g.mouse.click(*pt('table',.45,.5));g.wait_for_timeout(1300);ck(g.evaluate("()=>__t.last")=='window','连点以后再点，她没回去')
    g.evaluate("()=>__t.home(true)");g.wait_for_timeout(300);g.mouse.click(*pt('window',.4,.5));g.wait_for_timeout(1300);ck(g.evaluate("()=>__t.last")=='table','新聊天页点她，她没过来');g.mouse.click(*pt('table',.45,.5));g.wait_for_timeout(1300);g.evaluate("()=>__t.home(false)")
    # 离开电脑前一阵，图要放掉；再去还能动
    g.evaluate("()=>{__t.stage.loops.c.dropMs=400;__t.go('desk')}");g.wait_for_timeout(1200);g.evaluate("()=>__t.go('window')");g.wait_for_timeout(1300);ck(not g.evaluate("()=>Object.keys(__t.stage.loops.img).some(k=>k.startsWith('desk'))"),'离开电脑前很久，图没放掉')
    ck(g.evaluate("()=>getComputedStyle(document.querySelector('.st-who[data-p=desk] .dy')).visibility")=='visible','图放掉后静止图没恢复')
    g.evaluate("()=>__t.go('desk')");g.wait_for_timeout(1500);ck(not grab(g,'desk')[0],'图放掉以后，再去电脑前不动了')
    run="()=>!!__t.stage.loops.timer";ck(g.evaluate(run),'该动的时候没在跑')
    g.evaluate("()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))}");ck(not g.evaluate(run),'切到后台没停')
    _,a=grab(g,'fire');g.wait_for_timeout(500);_,c=grab(g,'fire');ck((a==c).all(),'切到后台还在画')
    g.evaluate("()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}");ck(g.evaluate(run),'切回来没继续')
    ck(not err,'页面报错：'+'; '.join(err[:3]));g.close()
    g=b.new_page(viewport={'width':1940,'height':1220},reduced_motion='reduce');g.goto((ROOT/'demo/index.html').as_uri());g.wait_for_timeout(1500)
    ck(not g.evaluate(run) and g.evaluate("()=>[...document.querySelectorAll('.st-loop')].every(c=>c.hidden)"),'减少动态时还在动');b.close()
print(f'检查 {n} 项，失败 {len(bad)} 项')
for m in bad[:30]:print(' ✗',m)
sys.exit(bool(bad))
