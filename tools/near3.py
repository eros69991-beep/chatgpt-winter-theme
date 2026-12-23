import cv2,numpy as np,relit
from relit import d,H,W,X,Y,E,bl
from cut import REG
a=cv2.imread('near.jpg').astype(np.float32)/255
raw=np.abs(a-d).max(2);df=np.abs(bl(a,.8)-bl(d,.8)).max(2)
m=((df>.05)&(REG['near']>0)&(Y<1216)).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(3,3)))
n,l,s,_=cv2.connectedComponentsWithStats(m);o=np.zeros_like(m)
for i in range(1,n):
    if s[i,4]>400:o[l==i]=1
n,l,s,_=cv2.connectedComponentsWithStats(1-o);kept=[]
for i in range(1,n):
    if s[i,4]>200000:continue
    q=l==i;mr=raw[cv2.erode(q.astype(np.uint8),np.ones((3,3)))>0].mean() if s[i,4]>60 else 1
    if s[i,4]>90 and mr<.024:kept.append((s[i,:5].tolist(),round(float(mr),3)))
    else:o[q]=1
print(kept)
o=cv2.erode(o,np.ones((2,2)));al=np.clip(bl(o.astype(np.float32),.8)*1.15-.05,0,1)
# 礼盒挡住的头发：同一根头发往下顺
for y in range(1100,1217):
    al[y,1518:1660]=al[1098,1518:1660]*(y<1175);a[y,1518:1660]=a[1098-(y-1098)%40,1518:1660]
al[1172:,:1060]=0;al[1172:,1516:]=0
key=E(1290,740,190,230)[...,None]*np.float32([.24,.36,.44])+E(1290,900,330,420)[...,None]*np.float32([.10,.14,.16])
c=d*(1-al[...,None])+a*al[...,None];f=relit.night(c,al,key*al[...,None])
x0,x1,y0,y1=905,1860,200,1217
for t,i in(('day',c),('night',f)):
    im=np.dstack([(i*255).clip(0,255).astype(np.uint8),(al*255).round().astype(np.uint8)])[y0:y1,x0:x1];cv2.imwrite(f'/home/claude/winter/assets/lean-{t}.webp',cv2.resize(im,None,fx=.85,fy=.85,interpolation=3),[cv2.IMWRITE_WEBP_QUALITY,90])
    bg=np.full((y1-y0,x1-x0,3),(120,200,60),np.float32);A=im[...,3:]/255.;cv2.imwrite(f'/home/claude/real/k_{t}.jpg',im[...,:3]*A+bg*(1-A))
