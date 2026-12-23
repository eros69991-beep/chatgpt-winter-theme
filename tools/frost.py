import cairocffi as C,cv2,numpy as np,math
K=2;W,H=265*K,893*K
room={t:cv2.imread(f'/home/claude/comp/bg_{t}.png') for t in('day','night')}
def new():s=C.ImageSurface(C.FORMAT_ARGB32,W,H);c=C.Context(s);c.scale(K,K);c.set_line_cap(C.LINE_CAP_ROUND);return s,c
arr=lambda s:np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4).astype(np.float32)/255
def over(b,s,blur=0):
    a=arr(s).copy()
    if blur:a=cv2.GaussianBlur(a,(0,0),blur*K)
    return b*(1-a[...,3:])+a[...,:3]
bgr=lambda h:np.float32([int(h[i:i+2],16) for i in(5,3,1)])/255
def grad(stops):
    y=np.linspace(0,893,H);o=np.zeros((H,3),np.float32);ys=[s[0] for s in stops]
    for k in range(3):o[:,k]=np.interp(y,ys,[bgr(s[1])[k] for s in stops])
    return np.repeat(o[:,None],W,1)
def glass(t):
    r=room[t];h=893;w=int(1588*1);i=cv2.resize(r,(int(893*16/9),893))[:,16:16+265];i=cv2.resize(cv2.GaussianBlur(i,(0,0),13),(W,H)).astype(np.float32)/255
    return i*.26+bgr('#f3f1f0')*.74 if t=='day' else i*.42+bgr('#12131f')*.58
# ---- B 冰霜：雪花状晶体从上往下长
def arm(c,x,y,a,L,w,d,rng):
    n=max(3,int(L/5.2));c.set_line_width(w);c.move_to(x,y);c.line_to(x+math.cos(a)*L,y+math.sin(a)*L);c.stroke()
    if d==0:return
    for i in range(1,n):
        t=i/n;l=L*(.52 if d==2 else .40)*(1-t)**.85*(.55+.45*math.sin(min(1,t*3)*1.57))*(.8+.4*rng.random())
        if l<1.6:continue
        for s in(-1,1):arm(c,x+math.cos(a)*L*t,y+math.sin(a)*L*t,a+s*1.047,l,w*.62,d-1,rng)
def frost(t):
    rng=np.random.default_rng(21);N=t=='night';b=glass(t);y=np.linspace(0,893,H)[:,None,None]
    if not N:k=np.clip(1-y/330,0,1)**1.2*.62;b=b*(1-k)+bgr('#9db4c8')*k
    s,c=new()
    cs=[(-6,40,46),(262,54,50),(70,58,40),(196,66,44),(132,96,34),(20,112,30),(238,128,27),(88,130,22),(176,140,20),(212,178,12),(168,200,8),(248,212,7),(58,224,5),(140,232,5),(206,240,4.5)]
    big=[(30,-14,92),(150,-22,104),(256,-10,88)]
    for x,yy,r in big+cs:
        q=(.52 if r>80 else rng.random()*1.05);al=np.clip(1.02-yy/330,.16,1)*(.86 if N else .96)
        if r>10:   # 先擦掉身后的，晶体之间不互相穿插
            c.save();c.set_operator(C.OPERATOR_DEST_OUT);c.set_source_rgba(0,0,0,.93)
            for k in range(6):
                a=q+k*1.0472;c.move_to(x,yy);c.line_to(x+math.cos(a-.34)*r*.62,yy+math.sin(a-.34)*r*.62);c.line_to(x+math.cos(a)*r*1.06,yy+math.sin(a)*r*1.06);c.line_to(x+math.cos(a+.34)*r*.62,yy+math.sin(a+.34)*r*.62);c.close_path()
            c.fill();c.restore()
        c.set_source_rgba(1,1,1,al);j=[.94+.12*rng.random() for _ in range(6)]
        for k in range(6):
            a=q+k*1.0472;L=r*j[k];n=max(3,int(L/(7.4 if r>60 else 5.2)));c.set_line_width(1.5 if r>60 else 1.15 if r>25 else .85);c.move_to(x,yy);c.line_to(x+math.cos(a)*L,yy+math.sin(a)*L);c.stroke()
            for i in range(1,n):
                u=i/n;l=L*.46*(1-u)**.8*min(1,.35+u*2.6)
                if l<1.4:continue
                for sg in(-1,1):
                    px,py=x+math.cos(a)*L*u,yy+math.sin(a)*L*u;aa=a+sg*1.047;c.set_line_width(.85 if r>60 else .65);c.move_to(px,py);c.line_to(px+math.cos(aa)*l,py+math.sin(aa)*l);c.stroke()
                    if l>11:
                        for v in(.42,.68):
                            for s2 in(-1,1):
                                m=l*.30*(1-v)+1.2;qx,qy=px+math.cos(aa)*l*v,py+math.sin(aa)*l*v;c.set_line_width(.5);c.move_to(qx,qy);c.line_to(qx+math.cos(aa+s2*1.047)*m,qy+math.sin(aa+s2*1.047)*m);c.stroke()
        if r>25:c.arc(x,yy,1.6,0,7);c.fill()
    no=cv2.resize(rng.random((50,16)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)[...,None];k=np.clip(1-y/150,0,1)**1.7*(.20+.22*no)*(1 if N else 1.5);b=b*(1-k)+k
    g=over(b,s,3);return over(b*.55+g*.45,s)
# ---- A 雪夜山林
def pine(c,x,y,h,col,snow=None):
    for i in range(6):
        t=i/6;w=h*.30*(1-t*.86);yy=y-h*(.10+t*.80);c.move_to(x-w,yy+h*.05);c.curve_to(x-w*.4,yy-h*.03,x-w*.1,yy-h*.12,x,yy-h*.17);c.curve_to(x+w*.1,yy-h*.12,x+w*.4,yy-h*.03,x+w,yy+h*.05);c.curve_to(x+w*.4,yy+h*.02,x-w*.4,yy+h*.02,x-w,yy+h*.05)
        c.set_source_rgb(*col);c.fill()
    if snow:
        c.set_source_rgba(*snow,.8);c.set_line_width(max(.7,h*.018))
        for i in range(6):
            t=i/6;w=h*.30*(1-t*.86);yy=y-h*(.10+t*.80);c.move_to(x-w*.82,yy+h*.028);c.curve_to(x-w*.4,yy-h*.03,x-w*.12,yy-h*.1,x,yy-h*.16);c.stroke()
def hill(c,pts,col):
    c.move_to(0,900);c.line_to(0,pts[0])
    n=len(pts)-1
    for i in range(n):x0,x1=265*i/n,265*(i+1)/n;c.curve_to((x0+x1)/2,pts[i],(x0+x1)/2,pts[i+1],x1,pts[i+1])
    c.line_to(265,900);c.close_path();c.set_source_rgb(*col);c.fill()
def scene(t):
    N=t=='night';rng=np.random.default_rng(4);b=grad([(0,'#0b1226'),(90,'#1b2c4c'),(150,'#3d5273')] if N else [(0,'#a9c3da'),(80,'#d5dfe6'),(150,'#f6e4d6')]);s,c=new()
    if N:
        for _ in range(70):c.arc(rng.random()*265,rng.random()**1.4*110,.35+rng.random()*.75,0,7);c.set_source_rgba(1,1,1,.25+rng.random()*.7);c.fill()
    F=lambda a:tuple(a);hill(c,[96,78,102,84,98],(.20,.28,.42) if N else (.78,.83,.88))
    for x,h in((20,22),(34,30),(48,24),(196,28),(212,36),(228,26),(246,32)):pine(c,x,108,h,(.13,.19,.31) if N else (.60,.68,.75))
    hill(c,[112,104,120,108,116],(.42,.52,.68) if N else (.90,.93,.95))
    cx,cy=150,122
    if N:
        g=C.RadialGradient(cx,cy-6,1,cx,cy-6,46);g.add_color_stop_rgba(0,1,.72,.36,.55);g.add_color_stop_rgba(1,1,.6,.25,0);c.set_source(g);c.paint()
    c.rectangle(cx-13,cy-13,26,14);c.set_source_rgb(*((.17,.11,.12) if N else (.45,.33,.29)));c.fill();c.move_to(cx-18,cy-12);c.line_to(cx,cy-26);c.line_to(cx+18,cy-12);c.close_path();c.set_source_rgb(*((.80,.87,.97) if N else (1,1,1)));c.fill()
    c.rectangle(cx+7,cy-27,4,9);c.set_source_rgb(.25,.16,.16);c.fill()
    for x in(-9,3):c.rectangle(cx+x,cy-9,6,6);c.set_source_rgb(*((1,.80,.42) if N else (.98,.80,.52)));c.fill()
    c.set_line_width(2.4);c.move_to(cx+9,cy-29);c.curve_to(cx+4,cy-40,cx+20,cy-48,cx+12,cy-64);c.set_source_rgba(1,1,1,.16 if N else .5);c.stroke()
    sn=(.86,.92,1) if N else (1,1,1)
    for x,h in((12,64),(40,46),(228,54),(254,78)):pine(c,x,142,h,(.08,.13,.20) if N else (.27,.38,.40),sn)
    hill(c,[132,140,136,144,134],(.66,.75,.89) if N else (.985,.985,.98));b=over(b,s)
    pan=bgr('#161a28') if N else bgr('#f6f3ef');k=np.clip((np.linspace(0,893,H)-138)/62,0,1)[:,None,None];k=k*k*(3-2*k);b=b*(1-k)+pan*k
    s,c=new()
    for _ in range(60):c.arc(rng.random()*265,rng.random()*190,.5+rng.random()*1.2,0,7);c.set_source_rgba(1,1,1,.25+rng.random()*.6);c.fill()
    return over(b,s,.3)
# ---- C 虚焦暖灯
def bokeh(t):
    N=t=='night';rng=np.random.default_rng(9);b=grad([(0,'#2b171a'),(190,'#1c1517'),(893,'#181315')] if N else [(0,'#efe0d2'),(190,'#f7f1ea'),(893,'#f7f2ec')])
    for blur,n,r0,r1,al in((5,16,14,26,.30),(1.4,18,7,15,.34),(.5,12,3,6,.62)):
        s,c=new()
        for _ in range(n):
            x,y=rng.random()*265,rng.random()**1.5*150;f=max(.12,1-y/170);col=(1,.74,.40) if rng.random()<.8 else (.86,.22,.22);r=r0+rng.random()*(r1-r0)
            c.arc(x,y,r,0,7);c.set_source_rgba(*col,al*f*(1 if N else .9));c.fill_preserve();c.set_source_rgba(1,.88,.65,al*f*.8);c.set_line_width(.8);c.stroke()
        b=over(b,s,blur)
    return b
for n,f in(('B',frost),):
    for t in('day','night'):cv2.imwrite(f'{n}_{t}.png',(np.clip(f(t),0,1)*255).astype(np.uint8))
