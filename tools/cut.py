import cv2,numpy as np,relit
from relit import d,H,W,X,Y,E,poly,bl
def P(p):
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.int32(p)],1);return m
REG={'window':P([[1290,540],[1460,540],[1500,690],[1720,790],[1725,890],[1560,925],[1545,1100],[1400,1100],[1300,960],[1255,800]]),
'desk':P([[2060,670],[2240,670],[2245,860],[2350,920],[2345,985],[2300,1010],[2390,1130],[2330,1290],[2270,1370],[2150,1370],[1950,1200],[1950,1010],[2010,940]]),
'near':P([[900,180],[1640,180],[1640,620],[1870,620],[1870,960],[1790,1185],[1640,1240],[890,1240]])}
def cut(n):
    a=cv2.imread(n+'.jpg').astype(np.float32)/255
    df=np.abs(bl(a,1)-bl(d,1)).max(2);m=((df>.055)&(REG[n]>0)).astype(np.uint8)
    if n=='window':
        # 尾巴附近的木地板：地板变色但偏暖均匀，按尾巴白/红与木色区分
        fl=(Y>995)&(Y<1052)&(X>1080);hs=cv2.cvtColor(a,cv2.COLOR_BGR2HSV);tail=(hs[...,1]<.17)|((hs[...,1]>.62)&((hs[...,0]>338)|(hs[...,0]<8)))|(a.max(2)<.30)
        m[fl&~tail]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(9,9)))
    cs,_=cv2.findContours(m,cv2.RETR_CCOMP if 0 else cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE);out=np.zeros_like(m)
    n0,lab,st,_=cv2.connectedComponentsWithStats(m)
    for i in range(1,n0):
        if st[i,4]>250:out[lab==i]=1
    # 填内部小洞（围裙和墙颜色接近）
    inv=1-out;n1,l2,s2,_=cv2.connectedComponentsWithStats(inv);lim={'window':1200,'desk':700,'near':14000}[n]
    for i in range(1,n1):
        if s2[i,4]<lim:out[l2==i]=1
    k={'window':3,'desk':3,'near':5}[n];out=cv2.dilate(out,cv2.getStructuringElement(2,(k,k)))
    al=bl(out.astype(np.float32),1.0)
    return a,np.clip(al*1.25-.1,0,1)
if __name__=='__main__':
    import sys
    em=np.zeros((H,W),np.float32);cv2.imwrite('bg_day.png',(d*255).round().astype(np.uint8));bn=relit.night(d,em);cv2.imwrite('bg_night.png',(bn*255).clip(0,255).astype(np.uint8))
    K={'window':(E(1420,740,170,220)[...,None]*np.float32([.10,.14,.17])+E(1470,700,130,170)[...,None]*np.float32([.22,.15,.11])),
       'desk':(E(2210,820,120,190)[...,None]*np.float32([.42,.28,.30])),
       'near':(E(1290,760,330,480)[...,None]*np.float32([.13,.19,.23]))}
    for n in REG:
        a,al=cut(n);c=d*(1-al[...,None])+a*al[...,None];cv2.imwrite(n+'_day.png',(c*255).round().astype(np.uint8));cv2.imwrite(n+'_a.png',(al*255).round().astype(np.uint8))
        f=relit.night(c,al,K[n]*al[...,None]);cv2.imwrite(n+'_night.png',(f*255).clip(0,255).astype(np.uint8))
