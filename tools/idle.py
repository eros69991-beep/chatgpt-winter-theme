# 窗台待机：原图自己动（尾巴、发梢、呼吸、眨眼），不用视频画面。输出精灵表。
import cv2,numpy as np,math,sys
C='/home/claude/comp/';S=2576/1920
X0,Y0,X1,Y1=930,405,1290,840                      # 1920 坐标里的格子
x0,y0,x1,y1=[round(v*S) for v in(X0,Y0,X1,Y1)]
day,ngt=[cv2.imread(f'window_{t}.png') for t in('day','night')];al=cv2.imread('window_a.png',0)
def lid(img):
    """闭眼：眼珠盖成肤色，上睫毛落下来成一条弧线"""
    ox,oy,n=1376,636,40;z=16;p=cv2.resize(img[oy:oy+n,ox:ox+n],(n*z,n*z),interpolation=cv2.INTER_CUBIC);q=p.copy()
    P=lambda L:np.int32([[((x/8+1340)-ox)*z,((y/8+600)-oy)*z] for x,y in L])
    skin=lambda x,y:np.median(img[600+y//8-1:600+y//8+2,1340+x//8-1:1340+x//8+2].reshape(-1,3),0)
    lash=img[600+375//8,1340+400//8].astype(float)
    m=np.zeros(p.shape[:2],np.uint8);cv2.fillPoly(m,[P([(346,362),(375,350),(425,350),(452,366),(458,395),(448,436),(400,444),(358,436),(346,400)])],255);cv2.fillPoly(m,[P([(502,384),(520,366),(538,372),(530,398),(520,432),(500,430)])],255)
    m=cv2.GaussianBlur(m,(0,0),7)
    s=np.zeros_like(p,np.float32);a,b=skin(376,456),skin(488,440);g=np.linspace(0,1,p.shape[1],dtype=np.float32)[None,:,None];s[:]=a*(1-g)+b*g
    k=(m/255.)[...,None];q=(q*(1-k)+s*k).astype(np.uint8)
    lay=q.copy()
    def curve(L,w):
        t=np.linspace(0,1,40)[:,None];A,B,D=[np.float32(v) for v in L];pts=(1-t)**2*A+2*t*(1-t)*B+t*t*D
        pp=P(pts);[cv2.line(lay,tuple(map(int,pp[i])),tuple(map(int,pp[i+1])),lash.tolist(),max(2,int(w*(.45+.55*math.sin(math.pi*min(1,.25+i/52))))),cv2.LINE_AA) for i in range(39)]
    curve([(348,398),(398,432),(450,408)],19);curve([(508,408),(518,420),(530,410)],13)
    q=cv2.addWeighted(cv2.GaussianBlur(lay,(0,0),4),.92,q,.08,0)
    ch=cv2.GaussianBlur((cv2.absdiff(q,p).max(2)>3).astype(np.uint8)*255,(0,0),6);r=img.copy();d=cv2.resize(q,(n,n),interpolation=cv2.INTER_AREA);c=cv2.resize(ch,(n,n),interpolation=cv2.INTER_AREA)[...,None]/255.
    r[oy:oy+n,ox:ox+n]=(img[oy:oy+n,ox:ox+n]*(1-c)+d*c).round().astype(np.uint8);return r
W,H=x1-x0,y1-y0;gx,gy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
U,V=(gx+x0)/S,(gy+y0)/S                             # 每个像素的 1920 坐标
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
E=lambda cx,cy,rx,ry:np.exp(-((U-cx)/rx)**2-((V-cy)/ry)**2)
tail=np.clip((V-655)/(800-655),0,1)*(1-ss(1125,1165,U)*(V<700))
hair=ss(520,625,V)*(1-ss(985,1012,U))*(1-ss(640,665,V))
def field(p):
    """p∈[0,1) 一圈；返回 dx,dy（1920 像素）。幅度参照视频里量到的动作"""
    w=2*math.pi
    th=(1-np.cos(w*p-1.1*tail))/2-(1-np.cos(-1.1*tail))/2*0
    k=tail**1.45*th;dx=11*k;dy=-6.5*k
    h=np.sin(w*p-.9-hair*.9)*hair;dx=dx+1.7*h;dy=dy+.2*h
    b=math.sin(w*p+.4);br=E(1040,545,50,55);dy=dy-.85*b*br;hd=E(1020,470,48,52);dy=dy-.45*b*hd;dx=dx+.25*b*hd
    return dx.astype(np.float32),dy.astype(np.float32)
a0=al[y0:y1,x0:x1]
def pre(img):
    r=img[y0:y1,x0:x1].astype(np.float32);A=a0[...,None].astype(np.float32)/255;return np.dstack([r*A,a0.astype(np.float32)])
def frame(P,p,out):
    dx,dy=field(p);o=cv2.remap(P,gx-dx*S,gy-dy*S,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT)
    o=cv2.resize(o,out,interpolation=cv2.INTER_AREA);A=np.clip(o[...,3:],0,255);rgb=np.where(A>1,o[...,:3]*255/np.maximum(A,1),0)
    return np.dstack([rgb.clip(0,255),A]).round().astype(np.uint8)
