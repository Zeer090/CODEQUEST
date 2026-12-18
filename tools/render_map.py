import json, os, sys
from PIL import Image
ROOT = sys.argv[1]            # .../CODEQUEST
OUT  = sys.argv[2]
PUB  = os.path.join(ROOT,'frontend','public')
MD   = os.path.join(PUB,'assets','maps','logic_forest')
m = json.load(open(os.path.join(MD,'logic_forest_phaser.tmj')))
TS=32; W,H=m['width'],m['height']
ts_img = Image.open(os.path.join(MD,'logic_forest_tileset.png')).convert('RGBA')
boss_img = Image.open(os.path.join(MD,'logic_forest_boss.png')).convert('RGBA')
first = {t['name']:t['firstgid'] for t in m['tilesets']}
def tile(gid):
    gid &= 0x0FFFFFFF
    if gid>=first['logic_forest_boss']:
        return boss_img if gid==first['logic_forest_boss'] else None
    i=gid-1; c=i%16; r=i//16
    if (r+1)*TS>ts_img.height: return None
    return ts_img.crop((c*TS,r*TS,c*TS+TS,r*TS+TS))
canvas = Image.new('RGBA',(W*TS,H*TS),(0,0,0,255))
def draw_tiles(l):
    d=l['data']
    for i,g in enumerate(d):
        if not g: continue
        t=tile(g)
        if t: canvas.alpha_composite(t,((i%W)*TS,(i//W)*TS))
TEX = {
 'woods_tree_big':'assets/woods/tree_big.png','woods_tree_med':'assets/woods/tree_med.png',
 'woods_tree_pine':'assets/woods/tree_pine.png','pixellab_crystal_tree':'assets/pixellab/crystal_tree.png',
 'prop_pohon_kode':'assets/maps/logic_forest/sprites/pohon_kode.png'}
def load(p):
    p=os.path.join(PUB,p)
    return Image.open(p).convert('RGBA') if os.path.exists(p) else None
trees=[]
for l in m['layers']:
    if l['type']=='tilelayer' and l['name']!='kanopi_depan': draw_tiles(l)
    elif l['type']=='objectgroup' and l['name']=='pohon_hias':
        for o in l['objects']:
            tex=next((p['value'] for p in o.get('properties',[]) if p['name']=='texture'),'woods_tree_big')
            trees.append((o['y'],o['x'],tex))
    elif l['type']=='objectgroup' and l['name'] in ('objek_interaktif','karakter_npc') and l.get('visible',True):
        for o in l['objects']:
            if o.get('gid'):
                t=tile(o['gid'])
                if t: canvas.alpha_composite(t,(int(o['x']),int(o['y']-t.height)))
for y,x,tex in sorted(trees):
    im=load(TEX.get(tex,'')) if tex in TEX else None
    if not im: continue
    sc=1.45 if tex in('prop_pohon_kode','pixellab_crystal_tree') else 0.9
    im=im.resize((max(1,int(im.width*sc)),max(1,int(im.height*sc))),Image.NEAREST)
    canvas.alpha_composite(im,(int(x-im.width/2),int(y-im.height*0.9))) if (0<=x<W*TS and 0<=y<H*TS+80) else None
for l in m['layers']:
    if l['name']=='kanopi_depan': draw_tiles(l)
canvas.convert('RGB').save(OUT)
print('ok',canvas.size,len(trees),'trees')
