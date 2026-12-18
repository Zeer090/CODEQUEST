import numpy as np, sys, os
from PIL import Image
TS=32
root=sys.argv[1]
MD=os.path.join(root,'frontend/public/assets/maps/logic_forest/')
ts=Image.open(MD+'logic_forest_tileset.png').convert('RGBA')
bk=Image.open(os.path.join(root,'backup_logic_forest_asli/logic_forest_tileset.png')).convert('RGBA')
def box(i): return ((i%16)*TS,(i//16)*TS,(i%16)*TS+TS,(i//16)*TS+TS)
def get(im,i): return im.crop(box(i))
def tileable(img,strength=1.0):
    a=np.array(img).astype(float)
    s=np.roll(np.roll(a,TS//2,0),TS//2,1)
    x=np.arange(TS); w1=np.sin(np.pi*(x+0.5)/TS)**2
    w=np.outer(w1,w1)[:,:,None]**strength
    out=a*w+s*(1-w)
    out[:,:,3]=255
    return Image.fromarray(out.round().astype('uint8'),'RGBA')
def seam(img):
    a=np.array(img).astype(float)[:,:,:3]
    return round((np.abs(a[0]-a[-1]).mean()+np.abs(a[:,0]-a[:,-1]).mean())/2,1)
new={}
new[3]=tileable(get(bk,3))                       # lantai hutan: kembali ke aslinya (tanpa tepi terang)
for i in (4,9,10,11):
    new[i]=tileable(get(ts,i))
# overlay gradient tiles: pakai tekstur baru, pertahankan alpha lama
def mean_rgb(im):
    a=np.array(im).astype(float); m=a[:,:,3]>250
    return a[m][:,:3].mean(0) if m.any() else None
bases={i:mean_rgb(get(ts,i)) for i in (4,9,10,11)}
patched=0
total=ts.height//TS*16
for tid in range(80,total):
    t=get(ts,tid); a=np.array(t).astype(float)
    al=a[:,:,3]
    if al.max()==0 or (al>250).all(): continue
    if (al>0).mean()<0.02: continue
    vis=al>20
    m=a[vis][:,:3].mean(0)
    best=min(bases,key=lambda k:np.abs(bases[k]-m).sum())
    if np.abs(bases[best]-m).sum()>45: continue   # bukan turunan 4 tile ini (mis. rumput hijau)
    b=np.array(new[best]).astype(float)
    b[:,:,3]=al
    ts.paste(Image.fromarray(b.round().astype('uint8'),'RGBA'),box(tid)[:2]); patched+=1
for i,im in new.items(): ts.paste(im,box(i)[:2])
print('overlay tiles patched',patched)
for i in (3,4,9,10,11): print('tile',i,'seam',seam(get(ts,i)))
ts.save(MD+'logic_forest_tileset.png')
