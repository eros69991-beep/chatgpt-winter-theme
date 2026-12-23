from idle import *
import os,json
O='/home/claude/chatgpt-winter-theme/assets/';N=40;COL=8
def sv(n,i,q):cv2.imwrite(O+n+'.webp',i,[cv2.IMWRITE_WEBP_QUALITY,q]);print(n,i.shape,os.path.getsize(O+n+'.webp')//1024,'KB')
def sheet(fs,col):
    h,w,c=fs[0].shape;r=-(-len(fs)//col);s=np.zeros((h*r,w*col,c),np.uint8)
    for i,f in enumerate(fs):s[i//col*h:i//col*h+h,i%col*w:i%col*w+w]=f
    return s
out=(X1-X0,Y1-Y0);Fs={t:[frame(pre(im),i/N,out) for i in range(N)] for t,im in(('day',day),('night',ngt))}
A=np.max([f[...,3] for f in Fs['day']],0);ys,xs=np.where(A>6);a,b,c,d=xs.min()-2,xs.max()+3,ys.min()-2,ys.max()+3;b+=(b-a)%2;d+=(d-c)%2
her=dict(x=X0+int(a),y=Y0+int(c),w=int(b-a),h=int(d-c),n=N,col=COL)
ex,ey,ew,eh=1022-X0,470-Y0,38,38
k=np.zeros((eh,ew),np.uint8);cv2.rectangle(k,(5,6),(ew-6,eh-7),255,-1);k=cv2.GaussianBlur(k,(0,0),1.6)/255.
for t,im in(('day',day),('night',ngt)):
    sv('idle-'+t,sheet([f[c:d,a:b] for f in Fs[t]],COL),88)
    L=[]
    for i in range(N):
        f=frame(pre(lid(im)),i/N,out)[ey:ey+eh,ex:ex+ew].copy();f[...,3]=(f[...,3]*k).round();L.append(f)
    sv('blink-'+t,sheet(L,N),92)
eye=dict(x=ex-int(a),y=ey-int(c),w=ew,h=eh)
# 炉火：原图火苗往上飘着扭，柴和炉架不动
fx,fy,fw,fh=700,585,150,140;M=36
gx,gy=np.meshgrid(np.arange(fw,dtype=np.float32),np.arange(fh,dtype=np.float32));u,v=gx+fx,gy+fy
wt=(1-ss(655,703,v))*ss(608,634,v)*ss(714,732,u)*(1-ss(806,824,u))
al2=np.zeros((fh,fw),np.uint8);cv2.rectangle(al2,(8,8),(fw-9,fh-9),255,-1);al2=cv2.GaussianBlur(al2,(0,0),3)
for t in('day','night'):
    im=cv2.resize(cv2.imread(C+f'bg_{t}.png'),(1920,1080),interpolation=cv2.INTER_AREA)[fy:fy+fh,fx:fx+fw];L=[]
    for i in range(M):
        p=2*math.pi*i/M;up=np.clip((703-v)/80,0,1.2)
        dx=(3.4*np.sin(v*.115+p*2)+2.2*np.sin(v*.21+u*.09+p*3+1)+1.2*np.sin(v*.37-u*.13+p*5))*wt*(.35+.65*up)
        dy=(4.2*np.sin(u*.16+p*2+.6)+2.6*np.sin(u*.31+p*3))*wt*up
        f=cv2.remap(im,gx-dx.astype(np.float32),gy-dy.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        g=1+(.07*math.sin(2*p+.5)+.05*math.sin(5*p))*(wt)[...,None]
        L.append(np.dstack([(f*g).clip(0,255).astype(np.uint8),al2]))
    sv('fire-'+t,sheet(L,6),84)
print(json.dumps(dict(her=her,eye=eye,fire=dict(x=fx,y=fy,w=fw,h=fh,n=M,col=6))))
