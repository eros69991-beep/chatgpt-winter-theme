"""主题贴到仿真的 ChatGPT 上：状态认得准、位置对、不挡按钮、能拆干净。python3 test/app_check.py；只改了样式就用 QUICK=1，十几秒跑完，推 GitHub 前跑全套"""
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
shot=os.environ.get('SHOT');Q=os.environ.get('QUICK')
with sync_playwright() as p:
    exe='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':exe} if os.path.exists(exe) else {'channel':'chrome'}),args=['--no-sandbox'])
    g=b.new_page(viewport={'width':1408,'height':798});err=[];g.on('pageerror',lambda e:err.append(str(e)));g.goto((ROOT/'test/mock.html').as_uri());before=g.screenshot();html=g.evaluate("()=>document.documentElement.outerHTML")
    g.evaluate(B['code'])
    for k,f in B['assets']:g.evaluate("([n,b])=>__xm.put(n,b)",[k,base64.b64encode(open(f,'rb').read()).decode()])
    start=lambda mem='{}':g.evaluate(f"()=>__xm.start({json.dumps(B['css'])},{mem})");NOMEM="{lastDay:new Date().toDateString(),lastVisit:Date.now()}"
    start(NOMEM);w=lambda t=700:g.wait_for_timeout(t);st=lambda:g.evaluate("()=>__xm.status()");mock=lambda o:g.evaluate("o=>mock.set(o)",o)
    w(1200);ck(st()['page']=='home','新聊天页没认出来')
    # —— 每种窗口、每个位置：不压字、不挡输入框、脸在画面里、点得到 ——
    for W,H in((1408,798),(1920,1050),(1200,760),(1000,760),(760,760))[:0 if Q else 5]:
        g.set_viewport_size({'width':W,'height':H})
        for side in(True,False):
            for right in((False,True) if W>=1408 else (False,)):
                g.evaluate("([a,b])=>{mock.side(a);mock.right(b)}",[side,right])
                for th in('light','dark'):
                    g.evaluate("t=>mock.theme(t)",th)
                    for kind,page in(('work','home'),('work','chat'),*((('chat','home'),('chat','chat')) if th=='light' else ())):
                        mock({'kind':kind,'page':page,'busy':False,'ask':False,'id':'a','turns':3});g.evaluate("()=>__xm.w.tick(false)");w(520)   # 等房间滑完
                        for want in('window','desk','near'):
                            g.evaluate("v=>{const w=__xm.w;w.want=v;w.tick(false)}",want);w(60);s=g.evaluate(SHE);t=f"{W}x{H} 侧栏{'开' if side else '收'} 右栏{'开' if right else '收'} {th} {kind}-{page} {want}";comp=g.evaluate(BOX,'[data-composer-surface-variant]')
                            rail=g.evaluate(BOX,'[data-composer-utility-rail]');comp=[*comp[:3],rail[3]] if rail else comp
                            if rail:ck(abs(rail[0]-comp[0])<=1 and abs(rail[2]-comp[2])<=1,f'{t}：下面那排和输入框不一样宽 {comp} {rail}')
                            pane=g.evaluate(BOX,'[data-app-shell-main-pane]');ck(comp[0]>=pane[0]-1 and comp[2]<=pane[2]+1 and comp[3]<=H,f'{t}：输入框出界 {comp}')
                            if not s:continue
                            fx,fy=FACE[s['p']];b0=s['b'];x,y=b0[0]+(b0[2]-b0[0])*fx,b0[1]+(b0[3]-b0[1])*fy;face=[x-15,y-20,x+15,y+20]
                            ck(face[0]>=pane[0] and face[2]<=pane[2] and face[1]>0,f'{t}：脸出画面');ck(not hit(face,comp),f'{t}：输入框挡住脸')
                            if page=='chat':
                                for m in g.evaluate("()=>[...document.querySelectorAll('[data-content-search-unit-key]')].map(e=>{const b=e.getBoundingClientRect();return[b.x,b.y,b.right,b.bottom]})"):ck(not hit(m,face),f'{t}：文字压到脸')
                            hi=g.evaluate(BOX,'[class*=GreetingRegion] .inline-block')
                            if hi:ck(not hit(hi,[x-(b0[2]-b0[0])*.22,b0[1],x+(b0[2]-b0[0])*.22,b0[3]],4),f'{t}：问候语压到她');ck(not hit(hi,comp,2) and hi[0]>=pane[0] and hi[2]<=pane[2],f'{t}：问候语压到输入框或出界')
                            ck(g.evaluate("([x,y])=>!!__xm.w.under({target:document.elementFromPoint(x,y),clientX:x,clientY:y,isTrusted:true})",[x,y]),f'{t}：点不到她')
    # —— 没有白块盖住房间；输入框四角是圆的 ——
    g.set_viewport_size({'width':1408,'height':798});g.evaluate("()=>{mock.side(true);mock.right(false)}");OWN='[data-composer-surface-variant],[data-composer-utility-rail],[data-content-search-unit-key],[data-turn-disclosure-button],.turn-action-controls,[class*=GreetingRegion] .inline-block,header button,.xm-cap'
    px=lambda:np.array(Image.open(io.BytesIO(g.screenshot())).convert('RGB')).astype(int)
    for th in('light','dark'):
        for kind,page in(('work','home'),('work','chat'),('chat','home'),('chat','chat')):
            g.evaluate("t=>mock.theme(t)",th);mock({'kind':kind,'page':page,'turns':2,'id':'a'});g.evaluate("()=>{const w=__xm.w;w.want='window';w.tick(false)}");w(1300);a=px();g.evaluate("()=>document.getElementById('root').style.visibility='hidden'");w(80);c=px();g.evaluate("()=>document.getElementById('root').style.visibility=''")
            m=np.ones(a.shape[:2],bool);m[:,:264]=0
            for x0,y0,x1,y1 in g.evaluate("q=>[...document.querySelectorAll(q)].map(e=>{const b=e.getBoundingClientRect();return[b.x,b.y,b.right,b.bottom].map(Math.round)})",OWN):m[max(0,y0-30):y1+45,max(0,x0-32):x1+32]=0   # 自己的底和它的影子
            d=np.abs(a-c).max(2);k=float((d[m]>18).mean());ck(m.sum()>2e5,'能比的地方太少');ck(k<.02,f'{th} {kind}-{page}：房间被盖住了 {k:.0%}')
            q=g.evaluate(BOX,'[data-composer-surface-variant]');r=g.evaluate(BOX,'[data-composer-utility-rail]') or q;X=int(q[0]);Y=int(r[3]);corner=a[Y-4:Y-1,X+1:X+4].mean((0,1));inside=a[Y-22:Y-18,X+8:X+12].mean((0,1));ck(np.abs(corner-inside).max()>6,f'{th} {kind}-{page}：输入框左下角是方的')
    # —— 换页面时逐帧看：欢迎语、输入框、房间、消息都要一次到位，不能先画错再跳 ——
    g.evaluate("()=>{const R=q=>{const e=[...document.querySelectorAll(q)].find(e=>e.offsetWidth);if(!e)return'';const b=e.getBoundingClientRect();return[b.x,b.y,b.width].map(Math.round).join()};window.rec=async f=>{const o=[];f();for(let i=0;i<50;i++){await new Promise(requestAnimationFrame);o.push([R('[class*=GreetingRegion] .inline-block'),R('[data-composer-surface-variant]'),R('.st-room'),R('[data-user-message-bubble]'),__xm.w.at,document.querySelectorAll('.xm-cap').length])}return o}}")
    # 真窗口发第一句时，消息先放在一个临时的列里，过一会儿才换成正式的列
    PEND="()=>rec(()=>{mock.set({page:'chat',turns:1,busy:true,id:'m',pending:true});setTimeout(()=>mock.set({pending:false}),300)})"
    for kind in('work','chat'):
        for W in(1408,1920,1000):
            g.set_viewport_size({'width':W,'height':798});mock({'kind':kind,'page':'chat','busy':False,'turns':2,'id':'a'});g.evaluate("()=>{__xm.w.want='window'}");w(900)
            for name,js in(('聊天→新聊天',"()=>rec(()=>mock.set({page:'home'}))"),('发第一句',"()=>rec(()=>mock.set({page:'chat',turns:1,busy:true,id:'n'}))"),*((('发第一句，先放临时列',PEND),('刚打开就发第一句',PEND)) if kind=='work' else ()),('中间空一下',"()=>rec(()=>{mock.set({page:'other'});setTimeout(()=>mock.set({page:'home',busy:false}),120)})")):
                if js==PEND:
                    mock({'page':'home','busy':False})
                    if name.startswith('刚打开'):start(NOMEM)   # 还没见过正式的列，位置没量过
                    w(900)
                fr=g.evaluate(js)
                for k,what in enumerate(('欢迎语','输入框','房间','消息','她','积雪')):
                    v=[f[k] for f in fr if f[k] not in('',0)];ck(len(set(map(str,v)))<=1,f'{kind} {W} {name}：{what}跳了 {list(dict.fromkeys(map(str,v)))[:4]}')
    g.set_viewport_size({'width':1408,'height':798});mock({'busy':False})
    ck(g.evaluate("()=>document.documentElement.style.length")==0,'位置变量又挂回 <html> 上了，换页面时整页样式会重算，要卡一下')
    # —— 资料库、插件这些页：从顶上到页头到下面是一个颜色，没有接缝 ——
    for th in('light','dark'):
        for side in(True,False):
            g.evaluate("([t,a])=>{mock.theme(t);mock.side(a)}",[th,side]);mock({'kind':'work','page':'other'});w(1300);a=px()[:,700:1350];rows=[a[y0:y1].reshape(-1,3) for y0,y1 in((2,44),(50,148),(156,190))]
            ck(all(r.std(0).max()<2 for r in rows),f'{th} 侧栏{side}：资料库顶上露出房间了');ck(max(np.abs(rows[0].mean(0)-r.mean(0)).max() for r in rows)<2,f'{th} 侧栏{side}：资料库页头有色差')
            ck(np.abs(a[600:780].mean((0,1))-rows[1].mean(0)).max()<14,f'{th}：下面和页头差太多')
    g.evaluate("()=>{mock.theme('light');mock.side(true)}")
    for kind in('work','chat')[:0 if Q else 2]:
        n0=len(bad)
        # —— 状态：真的点、真的变 ——
        g.set_viewport_size({'width':1408,'height':798});g.evaluate("()=>{mock.side(true);mock.right(false);mock.theme('light')}");mock({'kind':kind,'page':'chat','busy':False,'ask':False,'id':'a','turns':2});start(NOMEM);w(900);ck(st()['at']=='window',f"平时不在窗台 {st()['at']}")
        pt=lambda:(lambda s:(s['b'][0]+(s['b'][2]-s['b'][0])*FACE[s['p']][0],s['b'][1]+(s['b'][3]-s['b'][1])*FACE[s['p']][1]))(g.evaluate(SHE))
        g.mouse.click(*pt());w(1100);ck(st()['at']=='table','点她没过来');g.mouse.click(*pt());w(1100);ck(st()['at']=='window','再点没回去')
        g.mouse.click(900,150);w(600);ck(st()['at']=='window','点别处她也动了')
        g.evaluate("()=>{hits.length=0}");g.click('#send');g.click('#tg');w(400);g.click('#tg');ck(g.evaluate("()=>hits.join()")=='send,tg,tg','ChatGPT 自己的按钮点不到了')
        fast=lambda ms:g.evaluate("m=>{const r=Date.now;const o=Date.__o||(Date.__o=0);Date.__o=o+m;if(!Date.__r){Date.__r=r;Date.now=()=>Date.__r.call(Date)+Date.__o}}",ms)
        mock({'busy':True});w(500);ck(st()['busy'],'没认出正在回复');ck(st()['at']=='window','刚开始回复就跑了');fast(21000);w(1200);ck(st()['at']=='desk',f"忙了 20 秒没去电脑前 {st()['at']}")
        mock({'ask':True,'busy':False});w(1300);ck(st()['waiting'] and st()['at']=='table','等确认时没过来');g.evaluate("()=>{hits.length=0}");g.click('#ok');ck(g.evaluate("()=>hits.join()")=='ok','确认按钮点不到')
        mock({'ask':False,'busy':True});w(1300);ck(st()['at']=='desk','确认后没回去干活');fast(11*60000);w(400);mock({'busy':False,'turns':3});w(1300);ck(st()['at']=='table','活干完没过来');fast(31000);w(1300);ck(st()['at']=='window','待了 30 秒没回去')
        for how,why in(('stopped','你停掉的'),('failed','出错的')):   # 不算干完
            fast(11*60000);mock({'busy':True,'ended':'done'});w(700);fast(21000);w(1300);ck(st()['at']=='desk',f'{why}：之前没去电脑前');mock({'busy':False,'ended':how});w(1500);ck(st()['at']!='table',f'{why}，她也跑过来了')
        fast(11*60000);mock({'busy':True,'ended':'done'});w(700);fast(21000);w(1300);g.click('#send');mock({'busy':False});w(1500);ck(st()['at']!='table','点了停止键，她还是跑过来了');fast(6000);w(400)
        fast(11*60000);mock({'busy':True});w(400);fast(21000);w(1200);mock({'busy':False,'id':'b','turns':2});w(1300);ck(st()['at']!='table','切到别的聊天，被当成活干完了')
        mock({'page':'other'});w(900);ck(st()['at'] is None and g.evaluate(SHE) is None,'插件页她还在');mock({'page':'chat'});w(900);ck(g.evaluate(SHE) is not None,'从插件页回来她没了')
        # —— 她的元素被重画掉，会补上；字看得清 ——
        ck(g.evaluate("()=>document.querySelector('.xm-drag')?.dataset.k")=='0.170','卡片里的长龙不对');ck(g.evaluate("()=>document.querySelectorAll('.xm-cap path').length")==2,'输入框没有积雪');mock({'turns':3});w(500);ck(g.evaluate("()=>document.querySelectorAll('.xm-cap').length")==1,'重画以后积雪没补上')
        for th in('light','dark'):
            g.evaluate("t=>mock.theme(t)",th);w(1600);R=g.evaluate("()=>[...document.querySelectorAll('[data-turn-key] [data-content-search-unit-key]:not([data-local-conversation-user-anchor],:has([data-user-message-bubble])),[data-chatgpt-assistant-response],[data-user-message-bubble],[data-turn-disclosure-button],.turn-action-controls>div,.nav button')].map(e=>{const b=e.getBoundingClientRect();const low=e.querySelector('.turn-action-controls')?parseFloat(getComputedStyle(e,'::before').bottom):0;return{n:e.textContent.slice(0,6),b:[b.x+6,b.y+4,b.right-6,b.bottom-low-4],c:getComputedStyle(e).color.match(/[\\d.]+/g).slice(0,3).map(Number)}}).filter(o=>o.b[1]>50&&o.b[3]<680)")
            if shot:g.screenshot(path=f'{shot}-{kind}-{th}.png')
            g.add_style_tag(content='.hid [data-content-search-unit-key],.hid [data-content-search-unit-key] *,.hid [data-turn-key] *,.hid .nav button{-webkit-text-fill-color:transparent!important}');g.evaluate("()=>document.body.classList.add('hid')");w(200);im=np.array(Image.open(io.BytesIO(g.screenshot())).convert('RGB'));g.evaluate("()=>document.body.classList.remove('hid')")
            for o in R:
                x0,y0,x1,y1=[int(v) for v in o['b']];z=lum(im[y0:y1,x0:x1]);c=lum(o['c']);v=(np.maximum(z,c)+.05)/(np.minimum(z,c)+.05);k=float(np.percentile(v,2));ck(k>=4.5,f"{kind} {th} “{o['n']}”看不清，对比度 {k:.1f}")
        bad[n0:]=[f'[{kind}] {m}' for m in bad[n0:]]
    ck(g.evaluate("()=>[...document.querySelectorAll('[data-content-search-unit-key]')].filter(e=>e.querySelector('[data-user-message-bubble]')).every(e=>/, 0\\)$/.test(getComputedStyle(e).backgroundColor))"),'你发的那句外面多了一层白底')
    # —— 切到别的窗口：动画全停、停在睁眼；换白天晚上也跟着换；回来接着动 ——
    if not Q:
        g.evaluate("()=>{mock.theme('light');mock.set({kind:'work',page:'chat',busy:false,ask:false,ended:'done',turns:2,id:'a'});window.away=v=>{document.hasFocus=()=>!v;window.dispatchEvent(new Event(v?'blur':'focus'))}}");start(NOMEM);w(1500)
        grab=lambda n:g.evaluate("n=>document.querySelector(`.st-loop[data-loop=${n}]`).toDataURL()",n);glow=lambda:g.evaluate("async()=>{const e=document.querySelector('.st-glow'),a=e.style.transform;await new Promise(r=>setTimeout(r,400));return a!==e.style.transform}")
        x=grab('window');w(700);ck(x!=grab('window'),'看着的时候她没在动');ck(glow(),'看着的时候炉火的光没在动')
        ck(g.evaluate("()=>getComputedStyle(document.querySelector('.st-who[data-p=desk]'),'::after').animationName")=='none','她不在电脑前，屏幕的光还在白白地算')
        g.evaluate("()=>{const b=__xm.w.stage.loops.blink;b.level=()=>2}");w(150);g.evaluate("()=>{window.lv=[];const L=__xm.w.stage.loops,d=L._draw.bind(L);L._draw=(...a)=>{lv.push(a[4]);d(...a)};away(true)}");w(200)
        x,y=grab('window'),grab('fire');w(900);ck(x==grab('window') and y==grab('fire'),'切走了还在画');ck(not glow(),'切走了炉火的光还在动');ck(g.evaluate("()=>lv.length>0&&lv.every(v=>v===0)"),'切走时停在了闭眼的画面')
        g.evaluate("()=>mock.theme('dark')");w(1200);z=grab('window');ck(z!=x,'切走时换成晚上，她还是白天的样子');w(600);ck(z==grab('window'),'换完晚上没停下来');ck(g.evaluate("()=>__xm.w.stage.loops.timer")==0,'切走了定时器还在')
        g.evaluate("()=>{delete __xm.w.stage.loops.blink.level;away(false)}");w(900);ck(z!=grab('window') and glow(),'切回来没接着动')
        g.evaluate("()=>{document.hasFocus=()=>false}");w(500);ck(g.evaluate("()=>__xm.w.stage.loops.timer")==0,'没收到 blur，就没停');g.evaluate("()=>{delete document.hasFocus;mock.theme('light')}");w(1500)
    # —— 藏在后台时不算今天第一次打开，叫出来才过来 ——
    if not Q:
        g.evaluate("()=>{document.hasFocus=()=>false;mock.set({kind:'work',page:'chat',busy:false,ask:false,ended:'done',turns:1,id:'a'})}");start("{lastDay:'昨天',lastVisit:0}");w(1500);ck(st()['at']=='window','窗口还藏着，她就过来了')
        g.evaluate("()=>{delete document.hasFocus}");w(1500);ck(st()['at']=='table','今天第一次把窗口叫出来，她没过来');start(NOMEM);w(600)
    # —— 回复的气泡：短句收紧，代码和表格撑满，图标在气泡下面，不多占一块 ——
    BUB="()=>{const q=s=>[...document.querySelectorAll(s)].pop(),r=q('[data-chatgpt-assistant-response],[data-turn-key] [data-content-search-unit-key]:not([data-local-conversation-user-anchor])'),t=document.createRange();t.setStart(r,0);t.setEndBefore(r.querySelector('.acts'));const b=r.getBoundingClientRect(),x=t.getBoundingClientRect(),i=r.querySelector('.acts .in').getBoundingClientRect(),f=getComputedStyle(r,'::before');return{w:b.width,col:document.querySelector('.col').getBoundingClientRect().width,end:b.bottom-parseFloat(f.bottom),text:x.bottom,right:x.right-b.x,icon:i.top,low:i.bottom,box:b.bottom}}"
    for kind in('work','chat'):
        for say in('short','code','table','long'):
            mock({'kind':kind,'page':'chat','busy':False,'turns':2,'id':'a','say':say});w(300);z=g.evaluate(BUB);t=f'{kind} {say}'
            ck(z['w']<z['col']*.6 if say=='short' else abs(z['w']-z['col'])<2,f'{t}：气泡宽 {z}')
            ck(4<=z['end']-z['text']<=16,f'{t}：文字下面留白不对 {z}')
            ck(z['icon']>=z['end']+4 and z['low']<=z['box']+1,f'{t}：图标没在气泡下面 {z}')
            if shot and say in('short','code'):g.screenshot(path=f'{shot}/bubble-{kind}-{say}.png')
    mock({'say':'long'})
    # —— 四个开关：点水晶球打开，每个都管用，记得住，关掉主题后还打得开 ——
    if not Q:
        g.set_viewport_size({'width':1408,'height':798});g.evaluate("()=>{mock.theme('light');mock.side(true);mock.right(false);mock.set({kind:'work',page:'chat',busy:false,ask:false,ended:'done',turns:1,id:'a'})}");start(NOMEM);w(1500)
        mid=lambda q:g.evaluate("q=>{const b=document.querySelector(q).getBoundingClientRect();return[b.x+b.width/2,b.y+b.height*.4]}",q);menu=lambda:g.evaluate("()=>!document.querySelector('.xm-menu').hidden");corner=lambda:g.evaluate("()=>!document.querySelector('.xm-corner').hidden")
        row=lambda n:g.click(f'.xm-menu [data-name={n}]');mem=lambda:g.evaluate("()=>__xm.status().mem.settings");globe=lambda:g.mouse.click(*mid('.xm-globe'))
        ck(not menu() and not corner(),'平时不该有菜单和雪花键');g.mouse.move(*mid('.xm-globe'));w(200);ck(g.evaluate("()=>document.documentElement.classList.contains('xm-over-globe')"),'鼠标移到水晶球上没反应')
        globe();w(200);ck(menu(),'点水晶球没打开');B4=g.evaluate("()=>{const b=document.querySelector('.xm-menu').getBoundingClientRect();return b.x>=0&&b.y>=0&&b.right<=innerWidth&&b.bottom<=innerHeight}");ck(B4,'菜单出界了')
        globe();w(200);ck(not menu(),'再点水晶球没关上');globe();w(200);g.keyboard.press('Escape');ck(not menu(),'按 Esc 没关上');globe();w(200);g.mouse.click(900,150);w(200);ck(not menu(),'点别处没关上')
        globe();w(200);row('dim');w(700);ck(g.evaluate("()=>getComputedStyle(document.getElementById('xm-dim')).opacity")=='0.72','房间没调淡');ck(menu(),'拨完菜单不该自己关');row('dim');w(700);ck(g.evaluate("()=>getComputedStyle(document.getElementById('xm-dim')).opacity")=='0','房间没恢复')
        row('stay');w(200);ck(mem()=={'theme':True,'stay':True,'dim':False,'wide':False},f'没记住 {mem()}');g.keyboard.press('Escape')
        g.mouse.click(*g.evaluate("()=>{const b=document.querySelector('.st-who.on').getBoundingClientRect();return[b.x+b.width*.38,b.y+b.height*.2]}"));w(900);ck(st()['at']=='window','说好待在窗台，点她还是过来了')
        g.evaluate("()=>{__xm.w.want='desk';__xm.w.tick()}");w(700);ck(st()['at']=='window','说好待在窗台，还是去了电脑前');g.evaluate("()=>{__xm.w.want='window'}");mock({'ask':True});w(1200);ck(st()['at']=='window','说好待在窗台，要确认时还是过来了');mock({'ask':False});w(700)
        globe();w(200);row('stay');w(200);row('theme');w(400);ck(g.evaluate("()=>!document.querySelector('#xm-root,#xm-css,#xm-vars,.xm-cap,.xm-drag')&&!document.documentElement.dataset.xm"),'关掉主题没恢复原版');ck(corner() and not menu(),'关掉主题以后没有雪花键');ck(g.evaluate("()=>__xm.ok()") and g.evaluate("()=>__xm.status().theme")=='off','关掉以后会被当成掉了又贴回来')
        r=g.evaluate("()=>{const a=document.querySelector('.xm-corner').getBoundingClientRect(),b=document.querySelector('[data-app-shell-header-slot=end]').getBoundingClientRect();return a.right<=b.left&&a.x>0}");ck(r,'雪花键压到 ChatGPT 的按钮')
        g.click('.xm-corner');w(200);ck(menu(),'点雪花键没打开');ck(g.evaluate("()=>[...document.querySelectorAll('.xm-menu button')].map(b=>b.disabled).join()")=='false,true,true,true','主题关着，其他几个应该是灰的')
        if shot:g.screenshot(path=f'{shot}-off.png')
        saved=g.evaluate("()=>JSON.stringify(__xm.status().mem)");start(saved);w(500);ck(corner() and g.evaluate("()=>!document.getElementById('xm-root')"),'重开以后没记住主题是关着的')
        g.click('.xm-corner');w(200);row('theme');w(1500);ck(st()['at']=='window' and not corner(),'重新打开主题没回来');globe();w(300);
        if shot:g.screenshot(path=f'{shot}-menu.png')
        g.keyboard.press('Escape');g.set_viewport_size({'width':700,'height':798});w(900);ck(corner()==(not g.evaluate("()=>__xm.w._globeShows()")),'看不到水晶球时该有雪花键');g.set_viewport_size({'width':1408,'height':798});w(900)
    # —— 宽栏：聊天列放宽、不出界，她不出来，随时关得掉，记得住 ——
    if not Q:
        COL="()=>{const p=document.querySelector('[data-app-shell-main-pane]').getBoundingClientRect(),c=document.querySelector('.col').getBoundingClientRect();return{w:Math.round(c.width),left:Math.round(c.x-p.x),right:Math.round(p.right-c.right)}}"
        for kind in('work','chat'):
            mock({'kind':kind,'page':'chat','busy':False,'ask':False,'ended':'done','turns':2,'id':'a','say':'code'});start(NOMEM);w(900);narrow=g.evaluate(COL);room=g.evaluate(BOX,'.st-room')
            if not corner():globe()
            else:g.click('.xm-corner')
            w(200);row('wide');w(700);z=g.evaluate(COL);t=f'{kind} 宽栏'
            ck(z['w']==768 and abs(z['left']-z['right'])<=2,f'{t}：没放宽到 768 居中 {narrow} → {z}');ck(st()['at'] is None and not g.evaluate(SHE),f'{t}：她还在');ck(corner(),f'{t}：没有雪花键，关不掉');ck(g.evaluate(BOX,'.st-room')==room,f'{t}：房间跟着动了')
            if shot:g.keyboard.press('Escape');w(200);g.screenshot(path=f'{shot}/wide-{kind}.png')
            mock({'ask':True});w(900);ck(st()['at'] is None and g.evaluate("()=>{const b=document.getElementById('ok').getBoundingClientRect();return document.elementFromPoint(b.x+4,b.y+4).id}")=='ok',f'{t}：要确认时她出来了，或者按钮被挡');mock({'ask':False,'page':'home'});w(900);ck(st()['at']=='window',f'{t}：新聊天页她该在窗台');mock({'page':'chat'});w(900)
            for W in(1920,1200,1000,760):
                g.set_viewport_size({'width':W,'height':798});w(500);z=g.evaluate(COL);ck(z['left']>=8 and z['right']>=8 and z['w']<=768,f'{t} 窗口 {W}：出界 {z}')
            g.set_viewport_size({'width':1408,'height':798});saved=g.evaluate("()=>JSON.stringify(__xm.status().mem)");start(saved);w(900);ck(g.evaluate(COL)['w']==768,f'{t}：重开以后没记住')
            g.click('.xm-corner');w(200);row('wide');w(900);ck(g.evaluate(COL)==narrow and st()['at']=='window',f'{t}：关掉以后没恢复 {g.evaluate(COL)}');g.keyboard.press('Escape')
        # 聊天长了会盖住水晶球，这时右上角要有雪花键
        mock({'kind':'work','turns':1,'say':'short'});start(NOMEM);w(900);ck(not corner(),'聊天短，水晶球露着，不该有雪花键');mock({'turns':8,'say':'long'});w(900);ck(corner(),'水晶球被聊天盖住了，没有雪花键');mock({'turns':2})
    # —— ChatGPT 更新后标志换了：每个必须的元素，少了都要认出来；没少就不许误报 ——
    NEED=json.loads(subprocess.check_output(['node','-e',"const{ELEMENTS}=require('./app/elements.js');console.log(JSON.stringify(Object.values(ELEMENTS).filter(e=>e.need).map(e=>[e.label,e.find])))"],cwd=ROOT))
    fresh=lambda:(start(NOMEM),g.evaluate("()=>{__xm.w.health.waitMs=600}"));miss=lambda:g.evaluate("()=>__xm.status().missing")
    fresh()
    for kind in('work','chat'):
        for page in('home','chat','other'):
            mock({'kind':kind,'page':page,'busy':False,'ask':False,'turns':2,'id':'a'});w(1300);ck(miss()==[],f'{kind} {page}：没缺东西却报了 {miss()}')
    for label,find in NEED:
        c=b.new_page(viewport={'width':1408,'height':798});c.goto((ROOT/'test/mock.html').as_uri());c.evaluate("f=>{mock.lose(f);mock.set({page:'chat',turns:2,id:'a'})}",find)
        c.evaluate(B['code']);c.evaluate(f"()=>{{__xm.start({json.dumps(B['css'])},{NOMEM});__xm.w.health.waitMs=600}}");c.wait_for_timeout(1500);r=c.evaluate("()=>__xm.status().missing");ck(r==[label],f'换掉“{label}”以后，报的是 {r}')
        c.evaluate("m=>__xm.fallBack(m)",r);ck(c.evaluate("()=>!document.querySelector('#xm-root,#xm-css,.xm-cap,.xm-drag')&&!document.documentElement.dataset.xm"),f'缺“{label}”：没退回原版');ck(label in c.evaluate("()=>document.getElementById('xm-note')?.textContent||''"),f'缺“{label}”：没提示')
        if label==NEED[0][0]:
            if shot:c.screenshot(path=f'{shot}-note.png')
            c.click('#xm-note button');ck(c.evaluate("()=>!document.getElementById('xm-note')"),'提示关不掉')
        c.close()
    fresh();mock({'kind':'work','page':'chat','turns':2});w(900);g.evaluate("()=>document.querySelectorAll('[data-composer-body]').forEach(e=>e.removeAttribute('data-composer-body'))");w(1300);ck(miss()==[],'见过的元素后来没了，不该算 ChatGPT 更新');mock({})
    # —— 换新的时，旧的要停干净，不能两份一起跑 ——
    g.evaluate("()=>{const o=__xm.w;window.leak=0;o.tick=()=>{window.leak++}}");g.evaluate(B['code']);start(NOMEM);w(1000);ck(g.evaluate("()=>window.leak")==0,'换新以后旧的还在跑');ck(g.evaluate("()=>document.querySelectorAll('#xm-root').length+document.querySelectorAll('#xm-fx').length+document.querySelectorAll('#xm-css').length")==3,'换新以后有两份')
    g.evaluate("()=>{const o=__xm.w;document.getElementById('xm-root').remove();window.leak=0;setTimeout(()=>{o.tick=()=>{window.leak++}},700)}");w(1500);ck(g.evaluate("()=>window.leak")==0,'自己的层没了还在跑');start(NOMEM);w(600)
    # —— 拆掉以后和没装一样 ——
    g.evaluate("()=>{mock.theme('light');__xm.stop()}");mock({'kind':'work','page':'home','busy':False,'ask':False,'turns':3,'id':'a'});w(500);g.mouse.move(5,790);g.add_style_tag(content='x{}')
    a,c=[np.array(Image.open(io.BytesIO(q)).convert('RGB')).astype(int) for q in(before,g.screenshot())];ck(np.abs(a-c).max()<=2,'拆掉以后画面和原来不一样');ck(g.evaluate("()=>!document.querySelector('[id^=xm],[class*=xm-],.xm-drag,[data-xm-send],.st-who')&&!document.documentElement.dataset.xm&&!document.documentElement.style.length"),'拆掉以后有残留')
    ck(not err,'页面报错：'+'; '.join(err[:3]));b.close()
print(f'检查 {n} 项，失败 {len(bad)} 项')
for m in bad[:40]:print(' ✗',m)
sys.exit(bool(bad))
