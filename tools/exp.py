import cv2,numpy as np,os,json,relit
from relit import d,H,W,E
from cut import cut
os.makedirs('/home/claude/winter/assets',exist_ok=True);O='/home/claude/winter/assets/'
s=1920/W
def sv(n,i,q=86):cv2.imwrite(O+n+'.webp',i,[cv2.IMWRITE_WEBP_QUALITY,q])
rs=lambda i:cv2.resize(i,(1920,1080),interpolation=cv2.INTER_AREA)
for t in('day','night'):sv('room-'+t,rs(cv2.imread(f'bg_{t}.png')),84)
K={'window':E(1420,740,170,220)[...,None]*np.float32([.12,.17,.21])+E(1415,650,60,80)[...,None]*np.float32([.16,.26,.33]),
'desk':E(2210,820,120,190)[...,None]*np.float32([.42,.28,.30]),
'near':E(1290,740,190,230)[...,None]*np.float32([.24,.36,.44])+E(1290,900,330,420)[...,None]*np.float32([.10,.14,.16])}
pos={}
for n in K:
    a,al=cut(n);c=d*(1-al[...,None])+a*al[...,None];f=relit.night(c,al,K[n]*al[...,None])
    m=rs((al*255).round().astype(np.uint8));ys,xs=np.where(m>8);x0,x1,y0,y1=xs.min()-2,xs.max()+3,ys.min()-2,ys.max()+3
    pos[n]=[round(100*x0/1920,3),round(100*y0/1080,3),round(100*(x1-x0)/1920,3)]
    for t,i in(('day',c),('night',f)):
        i=rs((i*255).clip(0,255).astype(np.uint8));sv(f'{n}-{t}',np.dstack([i,m])[y0:y1,x0:x1],88)
print(json.dumps(pos))
