import json
import math
import os
import random
from PIL import Image

MAP_DIR = r"d:\CODEQUEST\frontend\public\assets\maps\logic_forest"
BACKUP_DIR = r"d:\CODEQUEST\backup_logic_forest_asli"
TS = 32
W, H = 64, 44
random.seed(777)

# Always start cleanly from backup tileset & map so we never stack artifacts
ts_path = os.path.join(MAP_DIR, "logic_forest_tileset.png")
base_img = Image.open(os.path.join(BACKUP_DIR, "logic_forest_tileset.png")).convert("RGBA")

# 1. Harmonize outer 5px edges of grass_a(0), grass_b(1), grass_c(2), forest_floor(3)
#    so adjacent base grass/forest tiles NEVER form a 32x32 checkerboard!
def get_tile(im, tid):
    c, r = tid % 16, tid // 16
    return im.crop((c * TS, r * TS, (c + 1) * TS, (r + 1) * TS))

g0 = get_tile(base_img, 0)
g0_px = [g0.getpixel((x, y)) for y in range(TS) for x in range(TS)]
avg_g = tuple(sum(p[i] for p in g0_px) / len(g0_px) for i in range(3))

for tid in (0, 1, 2, 3):
    t = get_tile(base_img, tid)
    px = t.load()
    for y in range(TS):
        for x in range(TS):
            edge_d = min(x, y, TS - 1 - x, TS - 1 - y)
            if edge_d < 6:
                blend = 1.0 - (edge_d / 6.0)
                r, g, b, a = px[x, y]
                nr = int(r * (1.0 - blend * 0.75) + avg_g[0] * (blend * 0.75))
                ng = int(g * (1.0 - blend * 0.75) + avg_g[1] * (blend * 0.75))
                nb = int(b * (1.0 - blend * 0.75) + avg_g[2] * (blend * 0.75))
                px[x, y] = (nr, ng, nb, a)
    c, r = tid % 16, tid // 16
    base_img.paste(t, (c * TS, r * TS))

# Expand to 16x15 = 240 tiles (512x480) to hold smooth gradient transitions for ALL base terrains including water & sand
out_img = Image.new("RGBA", (512, 480), (0, 0, 0, 0))
out_img.paste(base_img, (0, 0))

with open(os.path.join(BACKUP_DIR, "logic_forest_tileset.tsj"), "r", encoding="utf-8") as f:
    ts1 = json.load(f)
ts1["imageheight"] = 480
ts1["tilecount"] = 240

def make_smooth_gradient_tile(src_tile, mask_bits, seed_offset=0):
    """Smooth cosine alpha gradient + subtle organic edge so zero boxy seams remain."""
    out = Image.new("RGBA", (TS, TS), (0, 0, 0, 0))
    px = src_tile.load()
    opx = out.load()
    has_n = bool(mask_bits & 1)
    has_e = bool(mask_bits & 2)
    has_s = bool(mask_bits & 4)
    has_w = bool(mask_bits & 8)
    fade = 22.0

    for y in range(TS):
        for x in range(TS):
            dists = []
            wave_x = 1.5 * math.sin((y + seed_offset) * 0.4)
            wave_y = 1.5 * math.sin((x + seed_offset) * 0.4)
            if has_n:
                dists.append(max(0.0, y + wave_y))
            if has_s:
                dists.append(max(0.0, (TS - 1 - y) - wave_y))
            if has_w:
                dists.append(max(0.0, x + wave_x))
            if has_e:
                dists.append(max(0.0, (TS - 1 - x) - wave_x))
            if not dists:
                continue
            d = min(dists)
            if d < fade:
                t = d / fade
                strength = 0.5 * (1.0 + math.cos(math.pi * t))
                alpha = int(235 * (strength ** 1.15))
                r, g, b, _ = px[x, y]
                opx[x, y] = (r, g, b, alpha)
    return out

# 9 terrain types x 15 masks = 135 tiles (tid 80..214)
TYPES = [
    ("dirt", 4, 1),
    ("cobble", 5, 3),
    ("sand", 6, 4),
    ("water", 7, 6),
    ("deep_water", 8, 8),
    ("crystal", 9, 5),
    ("ruin", 10, 7),
    ("arena", 11, 9),
    ("forest", 3, 11),
]
grad_gids = {}
next_tid = 80
for key, src_tid, soff in TYPES:
    st = get_tile(base_img, src_tid)
    grad_gids[key] = {}
    for mask in range(1, 16):
        im = make_smooth_gradient_tile(st, mask, soff)
        c, r = next_tid % 16, next_tid // 16
        out_img.paste(im, (c * TS, r * TS))
        grad_gids[key][mask] = next_tid + 1
        next_tid += 1

out_img.save(ts_path, "PNG")
with open(os.path.join(MAP_DIR, "logic_forest_tileset.tsj"), "w", encoding="utf-8") as f:
    json.dump(ts1, f, indent=1)

tsx_path = os.path.join(MAP_DIR, "logic_forest_tileset.tsx")
with open(os.path.join(BACKUP_DIR, "logic_forest_tileset.tsx"), "r", encoding="utf-8") as f:
    tsx_txt = f.read()
tsx_txt = tsx_txt.replace('tilecount="80"', 'tilecount="240"').replace('height="160"', 'height="480"')
open(tsx_path, "w", encoding="utf-8").write(tsx_txt)

# Load clean backup logic_forest.tmj
tmj = json.load(open(os.path.join(BACKUP_DIR, "logic_forest.tmj"), "r", encoding="utf-8"))
by_name = {l["name"]: l for l in tmj["layers"]}
tanah = by_name["tanah_biom"]["data"]
jalur = by_name["jalur_utama"]["data"]
air = by_name["perairan"]["data"]
jembatan = by_name["jembatan"]["data"]
rintangan = by_name["rintangan_alam"]["data"]
kanopi = by_name["kanopi_depan"]["data"]

# 2. Replace ALL old tile trees (GIDs 19..28) with user's lush tree object spawns (`pohon_hias` layer)
#    while keeping `tabrakan_alam` intact so every tree remains solid!
TREE_BASE_GIDS = {20, 22, 24, 26, 28}
TREE_TOP_GIDS = {19, 21, 23, 25, 27}
LUSH_KEYS = [
    "woods_tree_big",
    "woods_tree_med",
    "woods_tree_pine",
]

tree_objects = []
placed_pts = []
oid = 9000
for y in range(H):
    for x in range(W):
        i = y * W + x
        g = rintangan[i]
        if g in TREE_BASE_GIDS:
            rintangan[i] = 0
            if y > 0 and kanopi[(y - 1) * W + x] in TREE_TOP_GIDS:
                kanopi[(y - 1) * W + x] = 0
            px, py = x * TS + 16, y * TS + 28
            if any(math.hypot(px - tx, py - ty) < 48 for tx, ty in placed_pts):
                continue
            placed_pts.append((px, py))
            if g == 26:  # Crystal tree slot
                tex = random.choice(["pixellab_crystal_tree", "prop_pohon_kode"])
            elif g == 24:  # Pine slot
                tex = random.choice(["woods_tree_pine", "woods_tree_med"])
            else:
                tex = random.choice(LUSH_KEYS)
            oid += 1
            tree_objects.append({
                "id": oid,
                "name": f"lush_{x}_{y}",
                "type": "tree",
                "point": True,
                "x": px,
                "y": py,
                "width": 0,
                "height": 0,
                "visible": True,
                "properties": [{"name": "texture", "type": "string", "value": tex}],
            })

# 3. Compute smooth gradient transitions across ALL base tile boundaries (including sand & water!)
def type_at(cx, cy):
    i = cy * W + cx
    a = air[i]
    if a == 9:
        return "deep_water"
    if a == 8:
        return "water"
    r = jalur[i]
    b = tanah[i]
    if r == 5 or r == 13 or b == 13:
        return "dirt"
    if r == 6:
        return "cobble"
    if b == 7:
        return "sand"
    if r == 14 or b == 10:
        return "crystal"
    if b == 11:
        return "ruin"
    if r == 15 or b == 12:
        return "arena"
    if b == 4:
        return "forest"
    return "grass"

# Priority order: higher-priority overlays blend smoothly onto lower-priority neighbors
PRIORITY = {
    "grass": 0,
    "forest": 1,
    "dirt": 2,
    "cobble": 3,
    "ruin": 4,
    "crystal": 5,
    "arena": 6,
    "sand": 7,
    "water": 8,
    "deep_water": 9,
}

grad_data = [0] * (W * H)
for y in range(1, H - 1):
    for x in range(1, W - 1):
        i = y * W + x
        if jembatan[i] != 0:
            continue
        cur_t = type_at(x, y)
        cur_p = PRIORITY.get(cur_t, 0)
        masks = {}
        for dx, dy, bit in ((0, -1, 1), (1, 0, 2), (0, 1, 4), (-1, 0, 8)):
            nt = type_at(x + dx, y + dy)
            if nt != cur_t and PRIORITY.get(nt, 0) > cur_p and nt in grad_gids:
                masks[nt] = masks.get(nt, 0) | bit
        if masks:
            best_k, best_m = max(masks.items(), key=lambda kv: (PRIORITY.get(kv[0], 0), bin(kv[1]).count("1")))
            grad_data[i] = grad_gids[best_k][best_m]

# Insert `gradasi_biom` right after `jalur_utama` and `pohon_hias` right after `rintangan_alam`
insert_grad = next(i for i, l in enumerate(tmj["layers"]) if l["name"] == "jalur_utama") + 1
tmj["layers"].insert(insert_grad, {
    "id": 99,
    "name": "gradasi_biom",
    "type": "tilelayer",
    "width": W,
    "height": H,
    "x": 0,
    "y": 0,
    "opacity": 1,
    "visible": True,
    "data": grad_data,
})

insert_trees = next(i for i, l in enumerate(tmj["layers"]) if l["name"] == "rintangan_alam") + 1
tmj["layers"].insert(insert_trees, {
    "id": 100,
    "name": "pohon_hias",
    "type": "objectgroup",
    "draworder": "topdown",
    "x": 0,
    "y": 0,
    "opacity": 1,
    "visible": True,
    "objects": tree_objects,
})

for ts in tmj["tilesets"]:
    if "boss" in ts.get("source", "") or "boss" in ts.get("name", ""):
        ts["firstgid"] = 241

json.dump(tmj, open(os.path.join(MAP_DIR, "logic_forest.tmj"), "w", encoding="utf-8"), separators=(",", ":"))

ts2 = json.load(open(os.path.join(BACKUP_DIR, "logic_forest_boss.tsj"), "r", encoding="utf-8"))
ts1_emb = dict(ts1); ts1_emb["firstgid"] = 1
ts2_emb = dict(ts2); ts2_emb["firstgid"] = 241
tmj_phaser = dict(tmj)
tmj_phaser["tilesets"] = [ts1_emb, ts2_emb]
json.dump(tmj_phaser, open(os.path.join(MAP_DIR, "logic_forest_phaser.tmj"), "w", encoding="utf-8"), separators=(",", ":"))

print(f"Replaced {len(tree_objects)} trees with user lush sprites & placed {sum(1 for v in grad_data if v != 0)} smooth gradient tiles!")
