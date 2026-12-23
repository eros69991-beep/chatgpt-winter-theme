import cv2,numpy as np
rng=np.random.default_rng(5)
d=cv2.imread('/home/claude/comp/day.jpg').astype(np.float32)/255;H,W=d.shape[:2]
Y,X=np.mgrid[0:H,0:W].astype(np.float32);lum=d@np.float32([.114,.587,.299]);bl=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
def E(cx,cy,rx,ry,p=1.0):return np.exp(-((((X-cx)/rx)**2+((Y-cy)/ry)**2)**p))
def poly(p,s=1.5):
    m=np.zeros((H,W),np.float32);cv2.fillPoly(m,[np.int32(p)],1);return bl(m,s)
# ---- 窗外
win=poly([[1445,372],[1480,362],[1545,372],[1605,362],[1650,372],[1700,560],[1725,730],[1725,800],[1640,845],[1425,845],[1380,800],[1380,730],[1405,620],[1430,500]],1)
sideL=poly([[1300,720],[1392,720],[1392,795],[1330,790],[1302,770]],1);sideR=poly([[1694,722],[1770,722],[1745,790],[1694,790]],1)
br=d[...,0]-d[...,2];pane=np.clip((bl(br,.8)+.055)/.05,0,1)
wm=np.clip((d[...,2]-d[...,0]-.10)/.12,0,1)
lit=wm*np.clip((lum-.45)/.2,0,1)*np.clip((Y-745)/8,0,1)*poly([[1310,740],[1770,740],[1770,830],[1310,830]],1)
rect=np.zeros((H,W),np.float32);hr=rect.copy()
for i,(x0,x1) in enumerate(((178,232),(240,292),(312,365),(371,424))):
    for j,(y0,y1) in enumerate(((174,274),(282,383),(392,(460,497,497,456)[i]))):
        cv2.rectangle(rect,(1240+x0,340+y0),(1240+x1,340+y1),1,-1)
        if j==2:cv2.rectangle(hr,(1240+x0+2,340+y0+2),(1240+x1-2,340+y1-1),1,-1)
rect=bl(rect,.9)
arch=(Y<500).astype(np.float32);low=(Y>795).astype(np.float32)
key=pane*np.clip(win*np.maximum(arch,low)+sideL+sideR,0,1)
frame=np.clip((d[...,2]-d[...,0]-.12)/.08,0,1)*np.clip((.86-lum)/.06,0,1)*(1-hr)*0
out=np.clip(np.maximum(rect*(1-frame),key),0,1)
lit=wm*np.clip((lum-.62)/.16,0,1)*np.clip((d[...,2]-d[...,0]-.24)/.10,0,1)*np.clip(hr+pane*0,0,1)
hs=((1337,751),(1354,753),(1698,0))

t=np.clip((Y-365)/470,0,1)[...,None]
sky=np.float32([.33,.13,.075])*(1-t)+np.float32([.62,.33,.22])*t
snowy=np.clip((Y-640)/70,0,1)[...,None]
ext=sky*(1-snowy)*np.clip(lum[...,None]*1.15,0,1)**2.2+snowy*np.float32([.80,.52,.38])*np.clip(lum[...,None],0,1)**2.6
# 城堡在天空前面更暗，作剪影
cas=np.clip((.80-lum)/.25,0,1)[...,None]*(1-snowy);ext=ext*(1-.45*cas)
st=np.zeros((H,W),np.float32)
for _ in range(150):
    x,y=rng.integers(1410,1715),rng.integers(370,640);cv2.circle(st,(int(x*8),int(y*8)),int(rng.choice([6,8,11])),float(rng.uniform(.4,1)),-1,cv2.LINE_AA,3)
st=bl(st,.7)*1.9*np.clip((lum-.86)/.05,0,1)*np.clip((620-Y)/90,0,1)
mx,my,mr=1622,437,27
moon=np.clip(mr-np.hypot(X-mx,Y-my)+.5,0,1);mt=1-.10*E(mx-8,my+6,9,8)-.08*E(mx+9,my-7,7,6)
halo=.55*E(mx,my,75,75,.6)
ext=ext+halo[...,None]*np.float32([.50,.36,.26])+st[...,None]*np.float32([1,.95,.88])
ext=ext*(1-moon[...,None])+moon[...,None]*np.float32([.93,.98,1.0])*mt[...,None]
# ---- 室内环境光 + 灯
amb=np.float32([.36,.25,.235])*(.80+.25*E(1300,800,1300,700))[...,None]
def L(c,m,g):return m[...,None]*np.float32(c)*g
warm=(.42,.72,1.0);fire=(.26,.60,1.0);cool=(1.0,.80,.70)
lt=L(fire,E(1035,930,310,280,.75),.88)+L(fire,E(1035,1080,440,120),.42)+L(warm,E(60,800,210,260,.7),.70)+L(warm,E(566,770,210,220,.7),.66)
lt+=L(warm,E(500,1000,420,190),.22)+L(warm,E(1287,190,330,230,.7),.75)+L(warm,E(1930,660,270,430,.9),.72)+L(warm,E(1800,1060,330,120),.36)
lt+=L(warm,E(330,560,170,300),.36)+L(warm,E(880,510,75,130),.5)+L(warm,E(1185,510,75,130),.5)+L(warm,E(790,1150,130,110),.25)
lt+=L((.95,.72,.88),E(2370,860,230,170,.8),.62)+L((.95,.72,.88),E(2140,1010,150,150),.22)
lt+=L(cool,E(1530,880,240,90),.55)+L(cool,poly([[1400,1000],[1660,1000],[1500,1180],[1150,1180]],22),.30)+L(warm,E(1290,1230,700,120),.24)
def night(src,cm,key=None):
    A=amb+lt
    if key is not None:A=A+key
    f=(src**1.25)*A
    # 纱帘透一点月光
    sheer=np.clip((br+.10)/.10,0,1)*np.clip(poly([[1330,370],[1445,345],[1450,500],[1370,740],[1300,770],[1340,560]],3)+poly([[1650,345],[1740,370],[1735,560],[1790,770],[1725,740],[1660,560]],3),0,1)*(1-out)*(1-cm)
    f+=sheer[...,None]*np.float32([.16,.10,.07])*lum[...,None]
    o2=out*(1-cm);f=f*(1-o2[...,None])+ext*o2[...,None]
    nv=(1-cm)[...,None];f+=nv*bl(lit,.6)[...,None]*np.float32([.22,.62,1.0])*.95
    for x,y in((1447,546),(1449,574),(1436,640),(1452,655),(1494,690),(1441,690)):f+=nv*E(x,y,2.6,4)[...,None]*np.float32([.35,.72,1.0])*.95
    for x,y in((341,441),(354,441),(341,469),(354,469),(383,440),(383,466),(207,459),(221,457),(118,433),(131,436),(212,478)):f+=nv*E(1240+x,340+y,4.2,5.2,2)[...,None]*np.float32([.22,.62,1.0])*.9+nv*E(1240+x,340+y,13,13)[...,None]*np.float32([.03,.09,.15])
    # ---- 发光体
    yel=np.clip((np.minimum(d[...,2],d[...,1])-d[...,0]-.05)/.10,0,1)*np.clip((lum-.72)/.14,0,1)
    u8=(lum*255).astype(np.uint8);th=cv2.morphologyEx(u8,cv2.MORPH_TOPHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(21,21))).astype(np.float32)/255
    tree=poly([[1930,330],[1690,1010],[2160,1010]],6);can=poly([[170,440],[470,440],[500,800],[110,800]],6);man=poly([[800,650],[1270,650],[1270,870],[800,870]],5)+poly([[950,400],[1110,400],[1110,560],[950,560]],5)
    sw=np.zeros((H,W),np.float32)
    cv2.polylines(sw,[np.int32([[150,0],[250,90],[385,125],[480,240],[580,235],[720,290],[850,235],[1010,290],[1200,235]]),np.int32([[1380,250],[1460,235],[1620,285],[1770,235],[1910,285],[2050,225],[2150,215],[2235,110],[2400,95],[2500,0]])],False,1,70);sw=bl(sw,6)
    pt=np.clip(th/.16-.25,0,1)*yel*np.clip(tree+can+man+sw,0,1)
    def sel(p,c,q=5):return poly(p,q)*c
    flame=poly([[985,810],[1100,810],[1110,955],[970,955]],8)*np.clip((d[...,2]-.62)/.25,0,1)*np.clip((d[...,2]-d[...,0]-.2)/.2,0,1)
    shade=np.clip(poly([[10,745],[98,745],[130,850],[-5,850]],2)+poly([[540,732],[592,732],[612,800],[520,800]],2),0,1)*np.clip((lum-.6)/.2,0,1)
    cand=sum(E(x,y,9,17) for x,y in((1170,140),(1228,112),(1347,112),(1407,145),(1205,185),(1368,185),(858,505),(897,505),(1166,505),(1205,505),(910,590),(945,605),(1117,590),(1151,605)))*np.clip((lum-.6)/.2,0,1)
    star=poly([[1890,285],[1975,285],[1975,360],[1890,360]],5)*yel
    em=np.clip(pt,0,1)[...,None]*np.float32([.62,.88,1])+flame[...,None]*d*np.float32([.8,1,1.05])+shade[...,None]*np.float32([.60,.84,1])*.92+np.clip(cand,0,1)[...,None]*np.float32([.55,.85,1])+star[...,None]*np.float32([.5,.85,1])
    em=em*(1-cm)[...,None]
    scr=(1-cm)*np.clip(poly([[2239,762],[2396,772],[2394,887],[2239,877]],1)+poly([[2412,771],[2520,778],[2518,926],[2412,899]],1),0,1)
    dk=np.clip((.90-d)*2.3,0,1)*np.float32([1.0,.88,1.0])+np.float32([.27,.13,.17]);f=f*(1-scr[...,None])+scr[...,None]*np.clip(dk,0,.95)
    f=np.maximum(f,em)
    # ---- 辉光 + 收尾
    def glow(a,s,g):
        q=cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA);return cv2.resize(cv2.GaussianBlur(q,(0,0),s/4),(W,H))*g
    b=glow(em,9,.55)+glow(em,45,.55)+glow(np.clip(f-.7,0,1),30,.6)+glow((moon*(1-cm))[...,None]*np.float32([1,.9,.8]),40,.6)
    f=1-(1-np.clip(f,0,1))*(1-np.clip(b,0,.95))
    f*=(1-.30*np.clip(np.hypot((X-1400)/1500,(Y-760)/900)-.45,0,1))[...,None]
    f=np.clip(f,0,1);f=f*.88+.12*(f*f*(3-2*f))*1.05
    
    return f
