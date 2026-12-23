"""主题贴到仿真的 ChatGPT 上：状态认得准、位置对、不挡按钮、能拆干净。python3 test/app_check.py"""
import sys,os,io,json,base64,pathlib,subprocess
from playwright.sync_api import sync_playwright
import numpy as np
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parent.parent;bad=[];n=0
def ck(ok,m):
    global n;n+=1
    if not ok:bad.append(m)
B=json.loads(subprocess.check_output(['node',str(ROOT/'app/bundle.mjs')]))
def lum(a):a=np.asarray(a,float)/255;a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);return a@np.array([.2126,.7152,.0722])
BOX="q=>{const e=document.querySelector(q);if(!e)return null;const b=e.getBoundingClientRect();return[b.x,b.y,b.right,b.bottom]}"
SHE="()=>{const e=document.querySelector('.st-who.on');if(!e)return null;const b=e.getBoundingClientRect(),h=e.querySelector('.st-hit').getBoundingClientRect();return{p:e.dataset.p,b:[b.x,b.y,b.right,b.bottom]}}"
FACE={'window':(.38,.2),'desk':(.5,.2),'table':(.44,.5),'input':(.4,.5),'small':(.4,.5)}
hit=lambda a,b,m=0:a[0]<b[2]-m and b[0]<a[2]-m and a[1]<b[3]-m and b[1]<a[3]-m
shot=os.environ.get('SHOT')
with sync_playwright() as p:
    exe='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':exe} if os.path.exists(exe) else {'channel':'chrome'}),args=['--no-sandbox'])
    g=b.new_page(viewport={'width':1408,'height':798});err=[];g.on('pageerror',lambda e:err.append(str(e)));g.goto((ROOT/'test/mock.html').as_uri());before=g.screenshot();html=g.evaluate("()=>document.documentElement.outerHTML")
    g.evaluate(B['code'])
    for k,f in B['assets']:g.evaluate("([n,b])=>__xm.put(n,b)",[k,base64.b64encode(open(f,'rb').read()).decode()])
    start=lambda mem='{}':g.evaluate(f"()=>__xm.start({json.dumps(B['css'])},{mem})");NOMEM="{lastDay:new Date().toDateString(),lastVisit:Date.now()}"
    start(NOMEM);w=lambda t=700:g.wait_for_timeout(t);st=lambda:g.evaluate("()=>__xm.status()");mock=lambda o:g.evaluate("o=>mock.set(o)",o)
    w(1200);ck(st()['page']=='home','新聊天页没认出来')
    # —— 每种窗口、每个位置：不压字、不挡输入框、脸在画面里、点得到 ——
    for W,H in((1408,798),(1920,1050),(1200,760),(1000,760),(760,760)):
        g.set_viewport_size({'width':W,'height':H})
        for side in(True,False):
            for right in((False,True) if W>=1408 else (False,)):
                g.evaluate("([a,b])=>{mock.side(a);mock.right(b)}",[side,right])
                for th in('light','dark'):
                    g.evaluate("t=>mock.theme(t)",th)
                    for page in('home','chat'):
                        mock({'page':page,'busy':False,'ask':False,'id':'a','turns':3});g.evaluate("()=>__xm.w.tick(false)");w(520)   # 等房间滑完
                        for want in('window','desk','near'):
                            g.evaluate("v=>{const w=__xm.w;w.want=v;w.tick(false)}",want);w(60);s=g.evaluate(SHE);t=f"{W}x{H} 侧栏{'开' if side else '收'} 右栏{'开' if right else '收'} {th} {page} {want}";comp=g.evaluate(BOX,'[data-composer-floating-surface]')
                            pane=g.evaluate(BOX,'[data-app-shell-main-pane]');ck(comp[0]>=pane[0]-1 and comp[2]<=pane[2]+1 and comp[3]<=H,f'{t}：输入框出界 {comp}')
                            if not s:continue
                            fx,fy=FACE[s['p']];b0=s['b'];x,y=b0[0]+(b0[2]-b0[0])*fx,b0[1]+(b0[3]-b0[1])*fy;face=[x-15,y-20,x+15,y+20]
                            ck(face[0]>=pane[0] and face[2]<=pane[2] and face[1]>0,f'{t}：脸出画面');ck(not hit(face,comp),f'{t}：输入框挡住脸')
                            if page=='chat':
                                for m in g.evaluate("()=>[...document.querySelectorAll('[data-turn-key] [data-content-search-unit-key]')].map(e=>{const b=e.getBoundingClientRect();return[b.x,b.y,b.right,b.bottom]})"):ck(not hit(m,face),f'{t}：文字压到脸')
                            ck(g.evaluate("([x,y])=>!!__xm.w.under({target:document.elementFromPoint(x,y),clientX:x,clientY:y,isTrusted:true})",[x,y]),f'{t}：点不到她')
    # —— 状态：真的点、真的变 ——
    g.set_viewport_size({'width':1408,'height':798});g.evaluate("()=>{mock.side(true);mock.right(false);mock.theme('light')}");mock({'page':'chat','turns':2});start(NOMEM);w(900);ck(st()['at']=='window',f"平时不在窗台 {st()['at']}")
    pt=lambda:(lambda s:(s['b'][0]+(s['b'][2]-s['b'][0])*FACE[s['p']][0],s['b'][1]+(s['b'][3]-s['b'][1])*FACE[s['p']][1]))(g.evaluate(SHE))
    g.mouse.click(*pt());w(1100);ck(st()['at']=='table','点她没过来');g.mouse.click(*pt());w(1100);ck(st()['at']=='window','再点没回去')
    g.mouse.click(900,150);w(600);ck(st()['at']=='window','点别处她也动了')
    g.evaluate("()=>{hits.length=0}");g.click('#send');g.click('#tg');w(400);g.click('#tg');ck(g.evaluate("()=>hits.join()")=='send,tg,tg','ChatGPT 自己的按钮点不到了')
    fast=lambda ms:g.evaluate("m=>{const r=Date.now;const o=Date.__o||(Date.__o=0);Date.__o=o+m;if(!Date.__r){Date.__r=r;Date.now=()=>Date.__r.call(Date)+Date.__o}}",ms)
    mock({'busy':True});w(500);ck(st()['busy'],'没认出正在回复');ck(st()['at']=='window','刚开始回复就跑了');fast(21000);w(1200);ck(st()['at']=='desk',f"忙了 20 秒没去电脑前 {st()['at']}")
    mock({'ask':True,'busy':False});w(1300);ck(st()['waiting'] and st()['at']=='table','等确认时没过来');g.evaluate("()=>{hits.length=0}");g.click('#ok');ck(g.evaluate("()=>hits.join()")=='ok','确认按钮点不到')
    mock({'ask':False,'busy':True});w(1300);ck(st()['at']=='desk','确认后没回去干活');fast(11*60000);w(400);mock({'busy':False,'turns':3});w(1300);ck(st()['at']=='table','活干完没过来');fast(31000);w(1300);ck(st()['at']=='window','待了 30 秒没回去')
    fast(11*60000);mock({'busy':True});w(400);fast(21000);w(1200);mock({'busy':False,'id':'b','turns':2});w(1300);ck(st()['at']!='table','切到别的聊天，被当成活干完了')
    mock({'page':'other'});w(900);ck(st()['at'] is None and g.evaluate(SHE) is None,'插件页她还在');mock({'page':'chat'});w(900);ck(g.evaluate(SHE) is not None,'从插件页回来她没了')
    # —— 她的元素被重画掉，会补上；字看得清 ——
    ck(g.evaluate("()=>document.querySelectorAll('.xm-cap path').length")==2,'输入框没有积雪');mock({'turns':3});w(500);ck(g.evaluate("()=>document.querySelectorAll('.xm-cap').length")==1,'重画以后积雪没补上')
    for th in('light','dark'):
        g.evaluate("t=>mock.theme(t)",th);w(1600);R=g.evaluate("()=>[...document.querySelectorAll('[data-turn-key] [data-content-search-unit-key]:not([data-local-conversation-user-anchor]),[data-conversation-bubble],.nav button')].map(e=>{const b=e.getBoundingClientRect();return{n:e.textContent.slice(0,6),b:[b.x+6,b.y+4,b.right-6,b.bottom-4],c:getComputedStyle(e).color.match(/[\\d.]+/g).slice(0,3).map(Number)}}).filter(o=>o.b[1]>50&&o.b[3]<680)")
        if shot:g.screenshot(path=f'{shot}-{th}.png')
        g.add_style_tag(content='.hid [data-turn-key] *,.hid .nav button{-webkit-text-fill-color:transparent!important}');g.evaluate("()=>document.body.classList.add('hid')");w(200);im=np.array(Image.open(io.BytesIO(g.screenshot())).convert('RGB'));g.evaluate("()=>document.body.classList.remove('hid')")
        for o in R:
            x0,y0,x1,y1=[int(v) for v in o['b']];z=lum(im[y0:y1,x0:x1]);c=lum(o['c']);v=(np.maximum(z,c)+.05)/(np.minimum(z,c)+.05);k=float(np.percentile(v,2));ck(k>=4.5,f"{th} “{o['n']}”看不清，对比度 {k:.1f}")
    # —— 拆掉以后和没装一样 ——
    g.evaluate("()=>{mock.theme('light');__xm.stop()}");mock({'page':'home','busy':False,'ask':False,'turns':3,'id':'a'});w(500);g.mouse.move(5,790);g.add_style_tag(content='x{}')
    a,c=[np.array(Image.open(io.BytesIO(q)).convert('RGB')).astype(int) for q in(before,g.screenshot())];ck(np.abs(a-c).max()<=2,'拆掉以后画面和原来不一样');ck(g.evaluate("()=>!document.querySelector('[id^=xm],[class*=xm-],[data-xm-send],.st-who')&&!document.documentElement.dataset.xm&&!document.documentElement.style.length"),'拆掉以后有残留')
    ck(not err,'页面报错：'+'; '.join(err[:3]));b.close()
print(f'检查 {n} 项，失败 {len(bad)} 项')
for m in bad[:40]:print(' ✗',m)
sys.exit(bool(bad))
