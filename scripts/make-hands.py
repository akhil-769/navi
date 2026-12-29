"""Splits assets/brand/hands.webp into a clean background and two hands, so the website can move them.

Run from the project folder: pip install opencv-python-headless pillow numpy, then python3 scripts/make-hands.py
Writes assets/brand/hands-back.webp, hand-human.webp and hand-robot.webp. The hands are cropped; their
places in the 1672 x 941 picture are printed, and used in src/components/site/Hands.tsx.
"""
import cv2, numpy as np
from PIL import Image
B='assets/brand/'
im=np.array(Image.open(B+'hands.webp').convert('RGB'))[...,::-1].copy(); H,W=im.shape[:2]
# hands: GrabCut seeded from rough polygons
def poly(p):
    m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(p,np.int32)],1); return m
L=poly([(0,355),(60,385),(195,425),(310,475),(545,465),(700,505),(835,585),(835,622),(790,622),(690,580),(690,690),(640,785),(590,785),(480,775),(445,700),(300,665),(250,650),(130,640),(110,695),(0,672)])
R=poly([(845,600),(930,560),(1050,530),(1150,528),(1390,560),(1530,548),(1671,520),(1671,830),(1390,745),(1215,755),(1215,815),(1170,850),(1105,820),(1060,790),(1070,845),(1035,845),(985,770),(985,660),(1050,605),(860,630)])
out={}
for n,P in (('l',L),('r',R)):
    g=np.where(P,cv2.GC_PR_FGD,cv2.GC_BGD).astype(np.uint8)
    core=cv2.erode(P,np.ones((3,3),np.uint8),iterations=16); g[core>0]=cv2.GC_FGD if n=='l' else cv2.GC_PR_FGD
    cv2.grabCut(im,g,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
    m=((g==1)|(g==3)).astype(np.uint8)
    k,lab,st,_=cv2.connectedComponentsWithStats(m); 
    m=np.isin(lab,[i for i in range(1,k) if st[i,4]>1500]).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); out[n]=m
both=out['l']|out['r']
d=cv2.dilate(both,np.ones((5,5),np.uint8),iterations=8)
# the light between the fingertips is drawn by the page, so it goes from the background too
cv2.ellipse(d,(842,612),(120,60),0,0,360,1,-1)
s=0.25; small=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); ds=(cv2.resize(d,(small.shape[1],small.shape[0]),interpolation=cv2.INTER_NEAREST)>0)
f=small.astype(np.float32); f[ds]=f[~ds].mean(0)
w=(~ds).astype(np.float32)
a=cv2.GaussianBlur(f*w[...,None],(0,0),60)/np.maximum(cv2.GaussianBlur(w,(0,0),60),1e-6)[...,None]; f[ds]=a[ds]
for _ in range(4000):
    f2=cv2.blur(f,(3,3)); f[ds]=f2[ds]
fill=cv2.resize(f,(W,H),interpolation=cv2.INTER_CUBIC)
a=cv2.GaussianBlur(d.astype(np.float32),(0,0),5)[...,None]; a=np.where(d[...,None]>0,1,a)
plate=im*(1-a)+fill*a; plate=np.clip(plate+np.random.default_rng(1).normal(0,.8,(H,W,1))*a,0,255).astype(np.uint8)
Image.fromarray(plate[...,::-1]).resize((1003,565),Image.LANCZOS).save(B+'hands-back.webp',quality=82)
for n,name in (('l','human'),('r','robot')):
    al=(cv2.GaussianBlur(cv2.dilate(out[n],np.ones((3,3),np.uint8)).astype(np.float32),(0,0),1.6)*255).astype(np.uint8)
    ys,xs=np.where(al>0); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    Image.fromarray(np.dstack([im[...,::-1],al])[y0:y1,x0:x1]).save(B+f'hand-{name}.webp',quality=80,method=6)
    print(name,'left %.3f%% top %.3f%% width %.3f%%'%(x0/W*100,y0/H*100,(x1-x0)/W*100))
