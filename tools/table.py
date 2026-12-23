import cv2,numpy as np,re,json,relit
from relit import d,H,W,X,Y,E,bl
src=open('near3.py').read();src=src[:src.index("key=E(1290")];exec(src)      # 得到 a（人）和 al（干净的抠图）
fgsrc=open('near2.py').read();fgsrc=fgsrc[fgsrc.index("q=lambda"):fgsrc.index("# 礼盒挡住")];exec(fgsrc)  # 得到 fg（礼盒、首饰盒）
SC,CX,BY=.80,1640,1216
tail=np.clip((X-1652)/6,0,1)*(Y<1175);tail[(Y>1000)&(X<1662)]=0
def put(alpha,cx):
    M=np.float32([[SC,0,cx-1290*SC],[0,SC,BY-BY*SC]]);f=dict(flags=cv2.INTER_AREA)
    return cv2.warpAffine(a*alpha[...,None],M,(W,H),**f),cv2.warpAffine(alpha,M,(W,H),**f)
bc,ba=put(al*(1-tail),CX);tc,ta=put(al*tail,CX-72)
lim=np.clip((1176-Y)/2,0,1);keepx=lambda A:A*np.where((X>1470-8)&(X<1816),1,lim)   # 桌沿以下只留胳膊肘
bk=keepx(ba)/np.maximum(ba,1e-4);bc,ba=bc*bk[...,None],ba*bk;tk=lim;tc,ta=tc*tk[...,None],ta*tk
hs=cv2.cvtColor(np.clip(bc/np.maximum(ba,1e-3)[...,None],0,1).astype(np.float32),cv2.COLOR_BGR2HSV);slv=bl(((hs[...,1]>.5)|(hs[...,2]<.35)).astype(np.float32),1.2);slv=np.where(Y>1175,np.clip(slv*1.5-.25,0,1),1);bc,ba=bc*slv[...,None],ba*slv
P=tc*(1-ba[...,None])+bc;A=ta*(1-ba)+ba
P*=(1-fg)[...,None];A=A*(1-fg)
sh=np.clip(bl(ba,14),0,1)*(Y>1174)*(1-A)*(1-fg)*.25
base=d*(1-sh[...,None]);c=base*(1-A[...,None])+P
key=(E(CX,836,152,184)[...,None]*np.float32([.15,.23,.28])+E(CX,964,264,336)[...,None]*np.float32([.10,.14,.16]))*A[...,None]
f=relit.night(c,A,key);lay=np.clip(np.maximum(A,sh*4),0,1)
ys,xs=np.where(lay>.03);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
O='/home/claude/winter/assets/'
for t,i in(('day',c),('night',f)):
    im=np.dstack([(i*255).clip(0,255),lay*255]).round().astype(np.uint8)[y0:y1,x0:x1];cv2.imwrite(O+f'table-{t}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,90]);cv2.imwrite(f't_{t}.jpg',(i*255).clip(0,255).astype(np.uint8)[180:1330,1000:2200])
print(json.dumps(dict(x=round(x0/W,4),y=round(y0/H,4),w=round((x1-x0)/W,4),h=round((y1-y0)/H,4))))
# 趴输入框：同一张抠图，裁到桌沿以上
im=cv2.imread(O+'lean-day.webp',-1);print('lean',im.shape)
