import cv2,numpy as np,relit
from relit import d,H,W,X,Y,E,bl
from cut import cut
S=300
a,al=cut('near')
q=lambda L:np.int32([[ (1380+x/2.6)*8,(1090+y/2.6)*8] for x,y in L])
fg=np.zeros((H,W),np.float32)
for L in([(370,140),(440,128),(478,122),(458,90),(462,65),(510,42),(540,60),(553,98),(590,75),(660,66),(670,120),(742,133),(742,190),(736,200),(735,328),(593,402),(380,345),(378,205),(370,200)],
 [(974,215),(1075,163),(1352,212),(1350,235),(1345,310),(1357,378),(1340,388),(1318,372),(1270,395),(1262,440),(1240,442),(1232,400),(1010,365),(990,385),(970,378),(985,330),(978,235)]):
    t=np.zeros((H,W),np.uint8);cv2.fillPoly(t,[q(L)],255,cv2.LINE_AA,3);fg=np.maximum(fg,t/255.)
# 礼盒挡住的那截头发：从上面一行往下延伸
x0,x1=1515,1762
for y in range(1100,1174):
    k=1098-(y-1100)%6;a[y,x0:x1]=a[k,x0:x1];al[y,x0:x1]=al[k,x0:x1]
al[1174:,1515:]=0
M=np.float32([[1,0,S],[0,1,0]]);a2=cv2.warpAffine(a,M,(W,H),flags=1,borderMode=cv2.BORDER_REPLICATE);l2=cv2.warpAffine(al,M,(W,H))
sh=np.clip(bl(l2,16),0,1)*(Y>1172)*(1-l2)*.22
l2=l2*(1-fg);base=d*(1-(sh*(1-fg))[...,None]*np.float32([.9,1,1]));c=base*(1-l2[...,None])+a2*l2[...,None]
key=(E(1290+S,740,190,230)[...,None]*np.float32([.24,.36,.44])+E(1290+S,900,330,420)[...,None]*np.float32([.10,.14,.16]))*l2[...,None]
f=relit.night(c,l2,key)
lay=np.clip(np.maximum(l2,np.minimum(1,sh*6)*(1-fg)),0,1)
cv2.imwrite('near_day.png',(c*255).round().clip(0,255).astype(np.uint8));cv2.imwrite('near_night.png',(f*255).clip(0,255).astype(np.uint8));cv2.imwrite('near_a.png',(lay*255).round().astype(np.uint8))
