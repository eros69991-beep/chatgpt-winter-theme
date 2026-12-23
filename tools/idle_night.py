# 用和正式素材同一套打光，重出窗台晚上的大图（exp.py 里的 window 光）
import sys;sys.path.insert(0,'/home/claude/comp')
import cv2,numpy as np,relit
from relit import d,E
from cut import cut
K=E(1420,740,170,220)[...,None]*np.float32([.12,.17,.21])+E(1415,650,60,80)[...,None]*np.float32([.16,.26,.33])
a,al=cut('window');c=d*(1-al[...,None])+a*al[...,None];f=relit.night(c,al,K*al[...,None])
cv2.imwrite('/home/claude/anim/window_night.png',(f*255).clip(0,255).astype(np.uint8));cv2.imwrite('/home/claude/anim/window_day.png',(c*255).round().astype(np.uint8));cv2.imwrite('/home/claude/anim/window_a.png',(al*255).round().astype(np.uint8))
