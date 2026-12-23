# 趴桌子、趴输入框的分层大图（睁/半/闭 × 白天/晚上），无损。接 near3.py、table.py，修了尾巴蝴蝶结被切开
import sys,os;sys.path.insert(0,'/home/claude/comp');sys.path.insert(0,'/home/claude/anim');os.chdir('/home/claude/comp')
import cv2,numpy as np,relit
from relit import d,H,W,X,Y,E,bl
from near_lid import close
O='/home/claude/anim/lay/';os.makedirs(O,exist_ok=True)
A3=open('near3.py').read();A3=A3[:A3.index("key=E(1290")];FG=open('near2.py').read();FG=FG[FG.index("q=lambda"):FG.index("# 礼盒挡住")]
TB=open('table.py').read();TB=TB[TB.index("SC,CX,BY="):TB.index("ys,xs=np.where(lay")]
# 尾巴和身子的分界：上半截从头发和蝴蝶结之间的空隙走，不再竖着切
OLD=TB[TB.index("tail=np.clip"):TB.index("def put")]
NEW="sx=np.interp(np.arange(H),[0,740,900,935,1000,1449],[1640,1592,1592,1640,1652,1652])[:,None];tail=np.clip((X-sx)/2,0,1)*(Y<1175);tail[(Y>1000)&(X<1662)]=0\n"
TB=TB.replace(OLD,NEW)
src0=cv2.imread('near.jpg');rd=cv2.imread
ONLY=sys.argv[1]
for c,n in((0,'open'),(.5,'half'),(1,'shut')):
    if n!=ONLY:continue
    im=close(src0,c);cv2.imread=lambda p,*k:im if p=='near.jpg' else rd(p,*k)
    g=dict(globals());exec(A3,g);cv2.imread=rd;a,al=g['a'],g['al']
    key=E(1290,740,190,230)[...,None]*np.float32([.24,.36,.44])+E(1290,900,330,420)[...,None]*np.float32([.10,.14,.16])
    cc=d*(1-al[...,None])+a*al[...,None];f=relit.night(cc,al,key*al[...,None])
    sx=np.interp(np.arange(H),[0,740,900,935,1000,1449],[1640,1592,1592,1640,1652,1652])[:,None];tw=np.clip((X-sx)/2,0,1)
    for t,i in(('day',cc),('night',f)):
        for m,w in(('body',1-tw),('tail',tw)):cv2.imwrite(O+f'lean-{m}-{n}-{t}.png',np.dstack([(i*255).clip(0,255),al*w*255]).round().astype(np.uint8)[200:1217,905:1860])
    exec(FG,g);exec(TB,g)
    # 尾巴单独一层，动的时候头发挡在前面
    lay=g['lay'];ys,xs=np.where(lay>.03);b=(xs.min(),xs.max()+1,ys.min(),ys.max()+1)
    B=(1328,2018,409,1240);assert n!='open' or b==B,b
    ta,tc,ba,bc=[g[k] for k in('ta','tc','ba','bc')];fg=g['fg'];sh=g['sh']
    kk=E(1640,836,152,184)[...,None]*np.float32([.15,.23,.28])+E(1640,964,264,336)[...,None]*np.float32([.10,.14,.16])
    A1=ta*(1-fg);c1=d*(1-A1[...,None])+tc*(1-fg)[...,None];f1=relit.night(c1,A1,kk*A1[...,None])
    A2=ba*(1-fg);c2=d*(1-sh[...,None])*(1-A2[...,None])+bc*(1-fg)[...,None];f2=relit.night(c2,A2,kk*A2[...,None]);l2=np.clip(np.maximum(A2,sh*4),0,1)
    for m,al_,cd,cn in(('tail',A1,c1,f1),('body',l2,c2,f2)):
        for t,i in(('day',cd),('night',cn)):cv2.imwrite(O+f'table-{m}-{n}-{t}.png',np.dstack([(i*255).clip(0,255),al_*255]).round().astype(np.uint8)[B[2]:B[3],B[0]:B[1]])
# 坐电脑前
if ONLY!='desk':sys.exit()
from cut import cut
os.chdir('/home/claude/comp');a,al=cut('desk');K=E(2210,820,120,190)[...,None]*np.float32([.42,.28,.30])
from near_lid import DESK
for c,n in((0,'open'),(1,'shut')):
    a8=close((a*255).round().astype(np.uint8),c,DESK,(797,806,2180,2188)).astype(np.float32)/255 if c else a
    cc=d*(1-al[...,None])+a8*al[...,None];f=relit.night(cc,al,K*al[...,None])
    for t,i in(('day',cc),('night',f)):cv2.imwrite(O+f'desk-{n}-{t}.png',np.dstack([(i*255).clip(0,255),al*255]).round().astype(np.uint8))
