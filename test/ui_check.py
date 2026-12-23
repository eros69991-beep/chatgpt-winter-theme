"""真开浏览器检查界面。需要 playwright 和 Chrome：python3 test/ui_check.py"""
import sys,io,os,pathlib
from playwright.sync_api import sync_playwright
import numpy as np
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parent.parent
SIZES=[(1920,1080),(1440,900),(1280,800),(1000,800),(560,760)]
JS='''()=>{const w=document.getElementById('win'),k=w.getBoundingClientRect(),q=k.width/w.offsetWidth,f=e=>{const b=e.getBoundingClientRect();return{x:(b.x-k.x)/q,y:(b.y-k.y)/q,r:(b.right-k.x)/q,b:(b.bottom-k.y)/q}};
const she=document.querySelector('.st-who.on'),sc=document.getElementById('scroll'),hero=document.getElementById('hero');
return{last:__t.last,l:{can:__t.l.can,tier:__t.l.tier},she:she&&f(she),scroll:f(sc),input:f(document.getElementById('in')),ask:document.querySelector('.xm-ask')&&f(document.querySelector('.xm-ask')),hero:hero.hidden?null:f(hero),
msgs:[...document.querySelectorAll('#msgs>*')].map(f).filter(b=>b.b>f(sc).y&&b.y<f(sc).b),W:w.offsetWidth,H:w.offsetHeight,side:__t.S.side?265:0,right:__t.S.right?300:0,ov:sc.scrollWidth-sc.clientWidth}}'''
def lum(a):
    a=a/255.;a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);return a@np.array([.2126,.7152,.0722])
bad=[];n=0
def ck(ok,msg):
    global n;n+=1
    if not ok:bad.append(msg)
hit=lambda a,b,m=0:a['x']<b['r']-m and b['x']<a['r']-m and a['y']<b['b']-m and b['y']<a['b']-m
def head(s,p):  # 她的脸和角，占人物框的比例
    w,h=s['r']-s['x'],s['b']-s['y'];t={'window':(.1,0,.62,.36),'desk':(.3,0,.75,.3),'table':(0,0,.8,.6),'input':(0,0,.75,.6),'small':(0,0,.75,.6)}[p]
    return dict(x=s['x']+w*t[0],y=s['y']+h*t[1],r=s['x']+w*t[2],b=s['y']+h*t[3])
with sync_playwright() as p:
    exe='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':exe} if os.path.exists(exe) else {'channel':'chrome'}),args=['--allow-file-access-from-files','--no-sandbox']);g=b.new_page(viewport={'width':1940,'height':1220},reduced_motion='reduce')
    err=[];g.on('pageerror',lambda e:err.append(str(e)));g.goto((ROOT/'demo/index.html').as_uri());g.wait_for_timeout(1200)
    for W,H in SIZES:
        for side in((True,False) if W>=900 else (False,)):
            for right in((False,True) if W>=1280 else (False,)):
                for th in('day','night'):
                    tag=f'{W}x{H} 侧栏{"开" if side else "收"} 右栏{"开" if right else "收"} {"白天" if th=="day" else "晚上"}'
                    g.evaluate('''([W,H,side,right,th])=>{document.querySelectorAll('.xm-ask').forEach(e=>e.remove());if(__t.job){__t.job.hold=null}Object.assign(__t.S,{W,H,side,right,fit:false});__t.theme(th);if(__t.brain.waiting)__t.brain.replyEnd(0);__t.home(true);__t.go('near')}''',[W,H,side,right,th]);g.wait_for_timeout(60)
                    s=g.evaluate(JS)
                    if s['hero']:
                        ck(s['hero']['b']-s['hero']['y']<62,f'{tag}：新聊天标题换行了')
                        if s['she']:ck(not hit(s['hero'],s['she'],4),f'{tag}：新聊天标题挡住她')
                        ck(not hit(s['hero'],s['input']),f'{tag}：标题压到输入框')
                    for pl in('window','desk','near'):          # 新聊天页也要点得到她：空白聊天区不能盖住
                        g.evaluate("p=>__t.go(p)",pl);g.wait_for_timeout(40);s=g.evaluate(JS)
                        if s['she']:
                            hd=head(s['she'],s['last']);ck(g.evaluate("([x,y])=>{const w=document.getElementById('win'),k=w.getBoundingClientRect(),q=k.width/w.offsetWidth,e=document.elementFromPoint(k.x+x*q,k.y+y*q);return!!e&&e.className==='st-hit'}",[(hd['x']+hd['r'])/2,(hd['y']+hd['b'])/2]),f'{tag} 新聊天 {s["last"]}：点不到她')
                    g.evaluate('''()=>{__t.home(false);const m=document.getElementById('msgs');m.innerHTML='';for(let i=0;i<7;i++){for(const[c,t]of[['xm-u','帮我看看这段为什么会报错'],['xm-a','先看结论：少了一个判断。空列表进来的时候，第一项是 undefined，后面取它的名字就会报错。加一行提前返回就好。']]){const d=document.createElement('div');d.className=c;d.textContent=t;m.append(d)}}
                      const a=document.createElement('div');a.className='xm-ask';a.innerHTML='需要你确认：允许运行 npm install 吗？<div><button class=ok>允许</button><button>停掉</button></div>';m.append(a);__t.relayout()}''')
                    for pl in('window','desk','near'):
                        g.evaluate("p=>{if(p==='near'){__t.brain.waiting=true}else __t.brain.waiting=false;__t.relayout();__t.go(p)}",pl);g.wait_for_timeout(40);s=g.evaluate(JS);t=f'{tag} {s["last"]}'
                        if s['she']:
                            hd=head(s['she'],s['last']);VR=s['W']-s['right']
                            ck(hd['x']>=s['side']-1 and hd['r']<=VR+1 and hd['y']>=0,f'{t}：脸出画面')
                            ck(not any(hit(m,hd,3) for m in s['msgs']),f'{t}：文字压到脸')
                            ck(g.evaluate("([x,y])=>{const w=document.getElementById('win'),k=w.getBoundingClientRect(),q=k.width/w.offsetWidth,e=document.elementFromPoint(k.x+x*q,k.y+y*q);return!!e&&e.className==='st-hit'}",[(hd['x']+hd['r'])/2,(hd['y']+hd['b'])/2]),f'{t}：点不到她')
                        ck(s['scroll']['b']<=s['input']['y'],f'{t}：聊天区压到输入框');ck(s['ov']<=1,f'{t}：聊天区横向溢出')
                        if pl=='near':
                            a=s['ask'];ck(a['y']>=s['scroll']['y'] and a['b']<=s['scroll']['b']+1,f'{t}：确认卡片看不全')
                            ck(s['she'] is not None,f'{t}：等确认时她没露面')
                            ck(g.evaluate("()=>['.xm-ask .ok','#q','#go'].every(q=>{const e=document.querySelector(q),b=e.getBoundingClientRect(),h=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return h===e||e.contains(h)})"),f'{t}：她挡住了按钮')
                    # 每个气泡、侧边栏每一行：把字隐去，拿背后的真实画面比对比度
                    r=g.evaluate("""()=>[...document.querySelectorAll('#msgs>*,.xm-row,.xm-brand,.xm-card,.xm-in')].filter(e=>e.offsetParent&&!e.closest('.shut')).map(e=>{const c=document.getElementById('scroll').getBoundingClientRect(),b=e.getBoundingClientRect(),m=!!e.closest('#msgs');return{n:e.className,x:b.x+4,y:Math.max(b.y,m?c.y:0)+3,r:b.right-4,b:Math.min(b.bottom,m?c.bottom:9999)-3,c:getComputedStyle(e).color.match(/[\\d.]+/g).map(Number)}}).filter(o=>o.b-o.y>8)""")
                    g.add_style_tag(content='.hidetext *{color:transparent!important}.hidetext #win *{transition:none!important}.hidetext .xm-row svg,.hidetext .xm-dragon,.hidetext .xm-in svg,.hidetext .xm-in button,.hidetext .xm-ask button,.hidetext #lh,.hidetext input::placeholder{opacity:0!important}');g.evaluate("()=>document.body.classList.add('hidetext')");g.wait_for_timeout(1300)
                    im=np.array(Image.open(io.BytesIO(g.screenshot())).convert('RGB')).astype(float);g.evaluate("()=>document.body.classList.remove('hidetext')")
                    for o in r:
                        z=lum(im[int(o['y']):int(o['b']),int(o['x']):int(o['r'])]);c=lum(np.array(o['c'][:3],float));v=(np.maximum(z,c)+.05)/(np.minimum(z,c)+.05);w=float(np.percentile(v,2));ck(w>=4.5,f"{tag}：{o['n']} 字看不清，对比度 {w:.1f}")
    ck(not err,'页面报错：'+'; '.join(err[:3]));b.close()
print(f'检查 {n} 项，失败 {len(bad)} 项')
for m in bad[:40]:print(' ✗',m)
sys.exit(bool(bad))
