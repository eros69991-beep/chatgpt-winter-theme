# 趴桌子那张闭眼：上睫毛沿下眼皮曲线落下，空出来的地方补眼皮肤色。c=0 睁，1 闭
import cv2,numpy as np
from scipy.interpolate import PchipInterpolator as PI
EYES=[ # x, 眼皮褶, 睫毛上沿, 睫毛下沿, 下眼皮
 dict(x=[1164,1170,1178,1185,1193,1200,1210,1220,1228,1234,1241],c=[660,657.5,655,653,652,651.5,651.5,652,653.5,656,661],t=[666,662,658.5,657,655.5,655,655,656,658.5,662,668],b=[670,670.5,671,669.5,668,667.5,667,667,667,668,671],l=[670,671.5,677,683,686,687,686.5,684.5,681,677,671]),
 dict(x=[1303,1308,1313,1320,1330,1340,1350,1358,1366,1374],c=[650,645,641.5,638,634.5,632.5,631.5,631,630.5,630],t=[655,651,647.5,643,638.5,635.8,634,633,632.5,632.5],b=[662,661,658,652.5,648,646,644.8,644.5,644.5,644],l=[662,664,666.5,669,670,669.5,667,662.5,655,644])]
Z=6
DESK=[dict(x=[2168,2172,2176,2180,2183,2187],c=[783,782.4,782,782,782.6,785],t=[786.2,785.3,784.8,785.2,786,788.5],b=[788.6,788.8,788.6,788.6,789,790.5],l=[788.8,790.8,792.4,793.3,792.9,790.5],g=[789.5,792.5,796.5,798.6,797.5,791.5])]
def close(img,c,eyes=None,skin=(664,680,1250,1275)):
    if c<=0:return img.copy()
    out=img.copy()
    for e in(eyes or EYES):
        x0,x1=e['x'][0]-4,e['x'][-1]+4;y0,y1=int(min(e['c']))-8,int(max(e['l']))+14;w,h=(x1-x0)*Z,(y1-y0)*Z
        big=cv2.resize(img[y0:y1,x0:x1],(w,h),interpolation=cv2.INTER_CUBIC)
        X=np.arange(w)/Z+x0;f={k:PI(e['x'],e[k])(np.clip(X,e['x'][0],e['x'][-1])) for k in'ctbl'}
        s=np.clip(f['l']-f['b'],0,None)*c;Y=(np.arange(h)/Z+y0)[:,None]
        src=np.where(Y<f['t']-1.4,Y,np.where(Y<f['b']+s,np.maximum(Y-s,f['t']-1.4),Y))                                # 睫毛整条下移，下面的眼珠被盖住
        mv=cv2.remap(big,np.tile(np.arange(w,dtype=np.float32),(h,1)),((src-y0)*Z).astype(np.float32),cv2.INTER_LINEAR)
        # 眼皮肤色：取褶子下面那一行，横向抹匀
        yy=np.clip(((f['c']+1.2-y0)*Z).astype(int),0,h-1);row=np.median(np.stack([big[np.clip(yy+k,0,h-1),np.arange(w)] for k in range(-3,7)]),0).astype(np.float32)
        lum=row.mean(1);ok=lum>np.percentile(lum,45);g=lambda v:cv2.GaussianBlur(v.reshape(1,-1).astype(np.float32),(0,0),9*Z)[0]
        row=np.stack([g(row[:,k]*ok)/(g(ok.astype(float))+1e-3) for k in range(3)],1)
        sk=np.median(img[skin[0]:skin[1],skin[2]:skin[3]].reshape(-1,3),0);q=.12 if 'g' in e else .5;row=row*q+sk*.965*(1-q)
        lid=np.tile(row[None],(h,1,1));u=np.clip((Y-f['c'])/np.maximum(f['t']+s-f['c'],1),0,1);lid=lid*(1.0-.045*u[...,None]*np.float32([1.3,1.1,.8]))
        # 只补原来睫毛上沿到新睫毛上沿之间
        m=np.clip((Y-(f['c']+2.2))*1.0,0,1)*np.clip((f['t']+s-.3-Y)*1.2+.5,0,1)*np.clip(s/1.5,0,1)
        if 'g' in e:gg=PI(e['x'],e['g'])(np.clip(X,e['x'][0],e['x'][-1]));m=np.maximum(m,np.clip((Y-f['b']-s-.2)*1.5,0,1)*np.clip((gg+.6-Y)*1.5,0,1)*np.clip(s/1.0,0,1))
        dark=(mv.mean(2)<row.mean(1)*.80)&(Y>f['t']+s-1.6)&(Y<f['b']+s+.4);m=np.where(dark,0,m);m=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.6)[...,None]
        r=mv*(1-m)+lid*m
        sm=cv2.resize(r.astype(np.float32),(x1-x0,y1-y0),interpolation=cv2.INTER_AREA);k=np.zeros((y1-y0,x1-x0),np.float32);k[3:-3,3:-3]=1;k=cv2.GaussianBlur(k,(0,0),1.2)[...,None]
        out[y0:y1,x0:x1]=(out[y0:y1,x0:x1]*(1-k)+sm*k).clip(0,255).astype(np.uint8)
    return out
if __name__=='__main__':
    a=cv2.imread('/home/claude/comp/near.jpg')
    v=lambda i:cv2.resize(i[600:710,1140:1420],None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC)
    cv2.imwrite('s.png',np.vstack([v(close(a,c)) for c in(0,.5,1)]))
    z=lambda i:cv2.resize(i[430:860,1050:1530],None,fx=1.6,fy=1.6,interpolation=cv2.INTER_AREA)
    cv2.imwrite('s2.png',np.hstack([z(a),z(close(a,1))]))
