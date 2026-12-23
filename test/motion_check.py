"""真开浏览器检查动画：脸和原图一致、晚上不漏白天、切后台会停、循环不跳。python3 test/motion_check.py"""
import sys,os,pathlib,io
from playwright.sync_api import sync_playwright
import numpy as np,cv2
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parent.parent;bad=[];n=0
def ck(ok,m):
    global n;n+=1
    if not ok:bad.append(m)
im=lambda f:np.array(Image.open(ROOT/'assets'/(f+'.webp')).convert('RGBA')).astype(float)
def over(a,bg=128.):k=a[...,3:]/255;return a[...,:3]*k+bg*(1-k)
IDLE=dict(x=941,y=419,w=334,h=402,n=40,col=8);FIRE=dict(x=700,y=585,w=150,h=140,n=36,col=6)
def cells(f,s):a=im(f);return[a[i//s['col']*s['h']:][:s['h'],i%s['col']*s['w']:][:,:s['w']] for i in range(s['n'])]
# —— 素材 ——
WX,WY=round(.49115*1920),round(.38796*1080)
for t in('day','night'):
    still=over(im('window-'+t));C=[over(c) for c in cells('idle-'+t,IDLE)];ox,oy=WX-IDLE['x'],WY-IDLE['y']
    fx,fy,fw,fh=1018-WX,462-WY,38,52          # 脸：刘海下沿到下巴
    a=still[fy:fy+fh,fx:fx+fw]
    for i,c in enumerate(C):                   # 允许呼吸带来的一两个像素位移；Flow 视频里崩掉的脸量出来是 34 以上
        q=c.astype(np.float32);d=min(np.abs(cv2.warpAffine(q,np.float32([[1,0,-u],[0,1,-v]]),(q.shape[1],q.shape[0]))[fy+oy:][:fh,fx+ox:][:,:fw]-a).mean() for u in np.arange(-1,1.1,.25) for v in np.arange(-1,1.1,.25))
        ck(d<8,f'{t} 第{i}格：脸和原图不一样，差 {d:.1f}')
    st=[np.abs(p-q).mean() for p,q in zip(C,C[1:]+C[:1])];ck(st[-1]<=max(st[:-1])*1.2,f'{t}：她的循环接头会跳 {st[-1]:.2f}/{max(st[:-1]):.2f}')
    room=im('room-'+t)[FIRE['y']:][:FIRE['h'],FIRE['x']:][:,:FIRE['w'],:3];F=[c[...,:3] for c in cells('fire-'+t,FIRE)]
    st=[np.abs(p-q).mean() for p,q in zip(F,F[1:]+F[:1])];ck(st[-1]<=max(st[:-1])*1.2,f'{t}：炉火接头会跳')
    for i,f in enumerate(F):ck(np.abs(f-room)[8:20,8:-8].mean()<7 and np.abs(f-room)[125:-8,8:-8].mean()<7,f'{t} 第{i}格：壁炉沿或柴架在动')
# —— 页面 ——
GET='''n=>{const c=document.querySelector('.st-'+n);return{hidden:c.hidden,d:[...c.getContext('2d').getImageData(0,0,c.width,c.height).data]}}'''
def grab(g,k,s):r=g.evaluate(GET,k);return r['hidden'],np.array(r['d'],float).reshape(s['h'],s['w'],4)
with sync_playwright() as p:
    exe='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':exe} if os.path.exists(exe) else {'channel':'chrome'}),args=['--allow-file-access-from-files','--no-sandbox'])
    g=b.new_page(viewport={'width':1940,'height':1220});err=[];g.on('pageerror',lambda e:err.append(str(e)));g.on('requestfailed',lambda r:err.append('图没读到 '+r.url.split('/')[-1]) if r.url.startswith('file:') else None);g.goto((ROOT/'demo/index.html').as_uri());g.wait_for_timeout(1800)   # 等她开场过来看完，再叫回窗台
    for t in('day','night','day'):
        g.evaluate("t=>{__t.theme(t);__t.go('window')}",t);g.wait_for_timeout(2600)
        for k,s in(('idle',IDLE),('fire',FIRE)):
            h,a=grab(g,k,s);g.wait_for_timeout(900);_,c=grab(g,k,s);ck(not h,f'{t} {k}：没显示');ck(np.abs(a-c).mean()>.05,f'{t} {k}：没在动')
            near=lambda T:min(np.abs(over(c)-over(q)).mean() for q in cells(f'{k}-{T}',s));d,o=near(t),near('night' if t=='day' else 'day');ck(d*4<o,f'{t} {k}：不像这一套的画面（差 {d:.1f}，和另一套差 {o:.1f}）')
        ck(g.evaluate("()=>getComputedStyle(document.querySelector('.st-who[data-p=window] .dy')).visibility")=='hidden',f'{t}：静止图没藏，会有重影')
        r=g.evaluate("()=>{const a=document.querySelector('.st-idle').getBoundingClientRect(),b=document.querySelector('.st-who[data-p=window]').getBoundingClientRect(),q=b.width/332;return[(a.x-b.x)/q,(a.y-b.y)/q,a.width/q,a.height/q]}");ck(np.abs(np.array(r)-[IDLE['x']-WX,IDLE['y']-WY,334,402]).max()<1.2,f'{t}：动画和原位置对不上 {np.round(r,1)}')
    run="()=>!!__t.stage.loops.timer";ck(g.evaluate(run),'该动的时候没在跑')
    g.evaluate("()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))}");ck(not g.evaluate(run),'切到后台没停')
    _,a=grab(g,'fire',FIRE);g.wait_for_timeout(500);_,c=grab(g,'fire',FIRE);ck((a==c).all(),'切到后台还在画')
    g.evaluate("()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}");ck(g.evaluate(run),'切回来没继续')
    ck(not err,'页面报错：'+'; '.join(err[:3]));g.close()
    g=b.new_page(viewport={'width':1940,'height':1220},reduced_motion='reduce');g.goto((ROOT/'demo/index.html').as_uri());g.wait_for_timeout(1500)
    ck(not g.evaluate(run) and g.evaluate("()=>document.querySelector('.st-idle').hidden&&document.querySelector('.st-fire').hidden"),'减少动态时还在动');b.close()
print(f'检查 {n} 项，失败 {len(bad)} 项')
for m in bad[:30]:print(' ✗',m)
sys.exit(bool(bad))
