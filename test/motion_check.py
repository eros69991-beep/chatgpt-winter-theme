"""真开浏览器检查动画：脸和原图一致、开始不跳、循环不跳、晚上不漏白天、切后台会停、不用的图会放掉。python3 test/motion_check.py"""
import sys,os,pathlib,json,subprocess
from playwright.sync_api import sync_playwright
import numpy as np,cv2
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parent.parent;bad=[];n=0
def ck(ok,m):
    global n;n+=1
    if not ok:bad.append(m)
im=lambda f:np.array(Image.open(ROOT/'assets'/(f+'.webp')).convert('RGBA')).astype(np.float32)
def over(a,bg=128.):k=a[...,3:]/255;return a[...,:3]*k+bg*(1-k)
PACK,SPOT=json.loads(subprocess.check_output(['node','-e',"const{PACK}=require('./src/loop.js'),{SPOT}=require('./src/layout.js');console.log(JSON.stringify([PACK,SPOT]))"],cwd=ROOT))
def cells(f,s,n=None):a=im(f);return[a[i//s['col']*s['h']:][:s['h'],i%s['col']*s['w']:][:,:s['w']] for i in range(n or s['n'])]
# 每个姿势：静止图、脸在静止图里的框（x,y,w,h）、开始那格要不要和静止图对上
POSE={'window':dict(face=(75,43,38,52),start=False),'desk':dict(face=(142,78,42,58),start=True)}
at=lambda k:(round(SPOT[k]['x']*1920),round(SPOT[k]['y']*1080))
mv=lambda q,u,v:cv2.warpAffine(q,np.float32([[1,0,-u],[0,1,-v]]),(q.shape[1],q.shape[0]))
# —— 素材 ——
for t in('day','night'):
    for k,o in POSE.items():
        s=PACK[k];still=over(im(f'{k}-{t}'));C=[over(c) for c in cells(f"{s['file']}-{t}",s)];ox,oy=at(k)[0]-s['x'],at(k)[1]-s['y'];x,y,w,h=o['face'];a=still[y:y+h,x:x+w]
        # 允许呼吸带来的一两个像素位移；Flow 视频里崩掉的脸量出来是 34 以上
        face=lambda c:min(np.abs(mv(c,u,v)[y+oy:][:h,x+ox:][:,:w]-a).mean() for u in np.arange(-1,1.1,.25) for v in np.arange(-1.25,1.3,.25))
        for i,c in enumerate(C):d=face(c);ck(d<8,f'{k} {t} 第{i}格：脸和原图不一样，差 {d:.1f}')
        st=[np.abs(p-q).mean() for p,q in zip(C,C[1:]+C[:1])];ck(st[-1]<=max(st[:-1])*1.2,f'{k} {t}：循环接头会跳 {st[-1]:.2f}/{max(st[:-1]):.2f}')
        if o['start']:
            g=C[0][oy:][:still.shape[0],ox:][:,:still.shape[1]];d=min(np.abs(mv(g,u,v)-still)[4:-4,4:-4].mean() for u in(-.5,-.25,0,.25,.5) for v in(-.5,-.25,0,.25,.5));ck(d<4,f'{k} {t}：从静止到动会跳一下，差 {d:.1f}')
    s=PACK['fire'];room=im('room-'+t)[s['y']:][:s['h'],s['x']:][:,:s['w'],:3];F=[c[...,:3] for c in cells('fire-'+t,s)]
    st=[np.abs(p-q).mean() for p,q in zip(F,F[1:]+F[:1])];ck(st[-1]<=max(st[:-1])*1.2,f'{t}：炉火接头会跳')
    for i,f in enumerate(F):ck(np.abs(f-room)[8:20,8:-8].mean()<7 and np.abs(f-room)[125:-8,8:-8].mean()<7,f'{t} 第{i}格：壁炉沿或柴架在动')
# —— 页面 ——
GET='''n=>{const c=document.querySelector(`.st-loop[data-loop=${n}]`);return{hidden:c.hidden,d:[...c.getContext('2d').getImageData(0,0,c.width,c.height).data]}}'''
def grab(g,k):r=g.evaluate(GET,k);return r['hidden'],np.array(r['d'],np.float32).reshape(PACK[k]['h'],PACK[k]['w'],4)
with sync_playwright() as p:
    exe='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':exe} if os.path.exists(exe) else {'channel':'chrome'}),args=['--allow-file-access-from-files','--no-sandbox'])
    g=b.new_page(viewport={'width':1940,'height':1220});err=[];g.on('pageerror',lambda e:err.append(str(e)));g.on('requestfailed',lambda r:err.append('图没读到 '+r.url.split('/')[-1]) if r.url.startswith('file:') else None)
    g.goto((ROOT/'demo/index.html').as_uri());g.wait_for_timeout(1800)   # 等她开场过来看完，再叫走
    g.evaluate("()=>{Object.assign(__t.S,{W:1440,H:900,side:true,right:false,fit:false});__t.relayout();__t.stage.loops.blink.level=()=>0}")
    for t in('day','night','day'):
        g.evaluate("t=>__t.theme(t)",t)
        for pose in POSE:
            g.evaluate("p=>__t.go(p)",pose);g.wait_for_timeout(2600);ck(g.evaluate("()=>__t.last")==pose,f'{t}：没去成 {pose}')
            for k in(pose,'fire'):
                h,a=grab(g,k);g.wait_for_timeout(900);_,c=grab(g,k);ck(not h,f'{t} {k}：没显示');ck(np.abs(a-c).mean()>.03,f'{t} {k}：没在动')
                near=lambda T:min(np.abs(over(c)-over(q)).mean() for q in cells(f"{PACK[k]['file']}-{T}",PACK[k]));d,o=near(t),near('night' if t=='day' else 'day');ck(d*4<o,f'{t} {k}：不像这一套的画面（差 {d:.1f}，和另一套差 {o:.1f}）')
            ck(g.evaluate("p=>getComputedStyle(document.querySelector(`.st-who[data-p=${p}] .dy`)).visibility",pose)=='hidden',f'{t} {pose}：静止图没藏，会有重影')
            r=g.evaluate("([p,w])=>{const a=document.querySelector(`.st-loop[data-loop=${p}]`).getBoundingClientRect(),b=document.querySelector(`.st-who[data-p=${p}]`).getBoundingClientRect(),q=b.width/w;return[(a.x-b.x)/q,(a.y-b.y)/q,a.width/q,a.height/q]}",[pose,SPOT[pose]['w']*1920]);s=PACK[pose]
            ck(np.abs(np.array(r)-[s['x']-at(pose)[0],s['y']-at(pose)[1],s['w'],s['h']]).max()<1.6,f'{t} {pose}：动画和原位置对不上 {np.round(r,1)}')
    # 眨眼真的画上去了
    for pose in POSE:
        g.evaluate("p=>{__t.go(p);__t.stage.loops.blink.level=()=>2}",pose);g.wait_for_timeout(1200);_,c=grab(g,pose);e=PACK[pose]['blink'];q=c[e['y']:][:e['h'],e['x']:][:,:e['w']]
        S=cells(f"{e['file']}-day",e,e['states']*PACK[pose]['n']);O=[u[e['y']:][:e['h'],e['x']:][:,:e['w']] for u in cells(f"{PACK[pose]['file']}-day",PACK[pose])];m=(slice(7,-7),slice(7,-7))
        ck(min(np.abs(over(q)-over(u))[m].mean() for u in S)<min(np.abs(over(q)-over(u))[m].mean() for u in O),f'{pose}：该闭眼时没闭');g.evaluate("()=>{__t.stage.loops.blink.level=()=>0}")
    # 离开电脑前一阵，图要放掉；再去还能动
    g.evaluate("()=>{__t.stage.loops.c.dropMs=400;__t.go('window')}");g.wait_for_timeout(1200);ck(not g.evaluate("()=>Object.keys(__t.stage.loops.img).some(k=>k.startsWith('desk'))"),'离开电脑前很久，图没放掉')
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
