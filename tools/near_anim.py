# 坐电脑前、趴桌子、趴输入框：原图自己动。输出精灵表
import cv2,numpy as np,math,os,json,sys
os.chdir('/home/claude/anim');O=sys.argv[1] if len(sys.argv)>1 else '/home/claude/chatgpt-winter-theme/assets/'
PI2=2*math.pi;ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));E=lambda u,v,cx,cy,rx,ry:np.exp(-((u-cx)/rx)**2-((v-cy)/ry)**2);sn=lambda p,a=0:math.sin(PI2*p+a)
def near_body(p,u,v):
    g=1-ss(760,1125,v);br=(1-math.cos(PI2*p))/2
    dy=-3.0*br*g;dx=1.3*sn(p,.7)*g                               # 呼吸：头、手一起起伏，手肘不动
    b=ss(760,960,v)*(1-ss(1040,1150,v));dx=dx+(3.2*sn(p,-.6)*(1-ss(985,1050,u))+2.8*sn(p,-1.4)*ss(1550,1620,u))*b
    for cx,cy,top,rx,ry,am,k,ph in((1086,572,525,42,46,3.0,2,.3),(984,486,440,24,40,3.4,2,1.5),(1531,440,398,42,48,2.8,2,2.4),(1454,462,425,18,34,3.0,3,.4),(1468,612,556,50,55,1.7,1,.2)):dx=dx+am*math.sin(PI2*k*p+ph)*E(u,v,cx,cy,rx,ry)*np.clip((v-top)/40,0,1)   # 铃铛、发带
    return dx,dy
def near_tail(p,u,v):
    k=np.clip((1130-v)/470,0,1.05);th=(1-np.cos(PI2*p-1.2*k))/2;return 13*th*k**1.5,2.5*th*k**2
def desk_body(p,u,v):
    dx=np.zeros_like(u);br=(1-math.cos(PI2*p))/2;dy=-1.1*br*(E(u,v,2150,900,75,70)+.8*E(u,v,2160,770,80,75)).clip(0,1)
    dx+=2.0*sn(p,-.8)*ss(840,985,v)*(1-ss(2085,2120,u))*(1-ss(1000,1035,v))
    k=np.clip((v-1150)/150,0,1)*np.clip((u-2085)/50,0,1)*(1-ss(2165,2185,u)*(v<1190));th=(1-np.cos(PI2*p-.8*k))/2;dx+=-6*th*k**1.4;dy+=-2.2*th*k**1.4
    # 打字：两只手轮流点，敲一阵停一下
    q=p*5.0
    if q<3.4:
        w=math.sin(math.pi*min(1,q/.3))if q<.15 else 1;w=min(1,q/.2,(3.4-q)/.3)
        for cx,cy,ph in((2258,935,0),(2300,955,.5)):
            f=(q*2.9+ph)%1;dy=dy-2.6*w*max(0,math.sin(PI2*f))*E(u,v,cx,cy,17,15);f=(q*2.9*1.5+ph+.3)%1;dy=dy-1.2*w*max(0,math.sin(PI2*f))*E(u,v,cx-10,cy-3,12,12)
    return dx,dy
def mk(files,uv,fields,scale,out,p):
    acc=None
    for (im,fl) in zip(files,fields):
        h,w=im.shape[:2];gx,gy=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32));u,v=uv(gx,gy);dx,dy=fl(p,u,v);d0,e0=fl(0,u,v)
        q=im.astype(np.float32);q[...,:3]*=q[...,3:]/255;q=cv2.remap(q,gx-((dx-d0)*scale).astype(np.float32),gy-((dy-e0)*scale).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        acc=q if acc is None else acc*(1-q[...,3:]/255)+q
    if out:acc=cv2.resize(acc,out,interpolation=cv2.INTER_AREA)
    A=np.clip(acc[...,3:],0,255);return np.dstack([np.where(A>1,acc[...,:3]*255/np.maximum(A,1),0).clip(0,255),A]).round().astype(np.uint8)
def sheet(fs,col):
    h,w,c=fs[0].shape;s=np.zeros((h*-(-len(fs)//col),w*col,c),np.uint8)
    for i,f in enumerate(fs):s[i//col*h:][:h,i%col*w:][:,:w]=f
    return s
def sv(n,i,q):cv2.imwrite(O+n+'.webp',i,[cv2.IMWRITE_WEBP_QUALITY,q]);print(n,i.shape,os.path.getsize(O+n+'.webp')//1024,'KB',flush=True)
R=lambda n:cv2.imread('lay/'+n+'.png',-1);S=2576/1920
DX,DY,DW,DH=1467,497,302,522                                       # 1920 坐标
def desk(n,t,p):
    x0,y0,x1,y1=[round(k*S) for k in(DX,DY,DX+DW,DY+DH)];return mk([R(f'desk-{n}-{t}')[y0:y1,x0:x1]],lambda x,y:(x+x0,y+y0),[desk_body],1,(DW,DH),p)
def table(n,t,p):return mk([R(f'table-{m}-{n}-{t}') for m in('tail','body')],lambda x,y:((1328+x-608)/.8,(409+y-1216*.2)/.8),[lambda p,u,v:near_tail(p,u,v),near_body],.8,None,p)
def lean(n,t,p):return mk([R(f'lean-{m}-{n}-{t}') for m in('tail','body')],lambda x,y:(x+905,y+200),[near_tail,near_body],1,(812,864),p)
SETS=dict(desk=(desk,50,8,('shut',),(2162/S-DX,774/S-DY,36,34)),table=(table,20,5,('half','shut'),(1148*.8+608-1328,618*.8+243.2-409,196,72)),lean=(lean,20,5,('half','shut'),((1148-905)*.85,(618-200)*.85,208,76)))
if __name__=='__main__':
    info={}
    for name in sys.argv[2:] or SETS:
        fn,N,col,sts,e=SETS[name];ex,ey,ew,eh=[int(round(k)) for k in e];k=np.zeros((eh,ew),np.uint8);cv2.rectangle(k,(4,4),(ew-5,eh-5),255,-1);k=cv2.GaussianBlur(k,(0,0),1.5)/255.
        for t in('day','night'):
            fs=[fn('open',t,i/N) for i in range(N)];sv(f'{name}-loop-{t}',sheet(fs,col),88);h,w=fs[0].shape[:2]
            L=[]
            for st in sts:
                for i in range(N):f=fn(st,t,i/N)[ey:ey+eh,ex:ex+ew].copy();f[...,3]=(f[...,3]*k).round();L.append(f)
            sv(f'{name}-blink-{t}',sheet(L,10),92)
        info[name]=dict(w=w,h=h,n=N,col=col,eye=dict(x=ex,y=ey,w=ew,h=eh,col=10,states=len(sts)))
    print(json.dumps(info))
