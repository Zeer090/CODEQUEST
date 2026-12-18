import json, sys, os, numpy as np
from PIL import Image
root=sys.argv[1]
MD=os.path.join(root,'frontend/public/assets/maps/logic_forest/')
ts=Image.open(MD+'logic_forest_tileset.png').convert('RGBA')
TS=32
def tilearr(i): 
    c,r=i%16,i//16; return np.array(ts.crop((c*TS,r*TS,c*TS+TS,r*TS+TS))).astype(float)
# overlay hijau (rumput di atas tanah gelap) = tile partial-alpha dengan warna dominan hijau cerah
green=set()
for tid in range(80,(ts.height//TS)*16):
    a=tilearr(tid); al=a[:,:,3]
    if al.max()==0 or (al>250).all() or (al>0).mean()<0.02: continue
    m=a[al>20][:,:3].mean(0)
    if m[1]>m[0]*1.4 and m[1]>m[2]*1.4 and m[1]>90: green.add(tid+1)   # gid
print('gid overlay hijau:',sorted(green)[:40],len(green))
FOREST,GRASS=4,2   # gid tile 3 & tile 1
for fn in ('logic_forest_phaser.tmj','logic_forest.tmj'):
    p=MD+fn; m=json.load(open(p)); W,H=m['width'],m['height']
    L={l['name']:l for l in m['layers'] if l['type']=='tilelayer'}
    if 'tanah_biom' not in L or 'gradasi_biom' not in L: print('skip',fn); continue
    b=L['tanah_biom']['data']; g=L['gradasi_biom']['data']
    conv=0; cleared=0
    for _ in range(3):
        changed=False
        for y in range(1,H-1):
            for x in range(33,W-1):
                if b[y*W+x]!=GRASS: continue
                nb=[b[y*W+x-1],b[y*W+x+1],b[(y-1)*W+x],b[(y+1)*W+x]]
                if sum(n==FOREST for n in nb)>=2 and sum(n==GRASS for n in nb)<=1:
                    b[y*W+x]=FOREST; conv+=1; changed=True
        if not changed: break
    # overlay hijau di atas lantai hutan murni (4 tetangga hutan) -> hapus
    for y in range(1,H-1):
        for x in range(33,W-1):
            if g[y*W+x] in green and b[y*W+x]==FOREST:
                nb=[b[y*W+x-1],b[y*W+x+1],b[(y-1)*W+x],b[(y+1)*W+x]]
                if sum(n==FOREST for n in nb)>=3: g[y*W+x]=0; cleared+=1
    json.dump(m,open(p,'w'),indent=1)
    print(fn,'rumput->hutan:',conv,'overlay dihapus:',cleared)
