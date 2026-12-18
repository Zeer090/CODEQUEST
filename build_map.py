import json
import math
import os
import random
import shutil
import xml.etree.ElementTree as ET
from collections import deque
from PIL import Image, ImageDraw

PROJECT_ROOT = r"d:\CODEQUEST"
BACKUP_DIR = os.path.join(PROJECT_ROOT, "backup_logic_forest_asli")
ASSETS_BARU = os.path.join(PROJECT_ROOT, "assets_baru")
MAP_DIR = os.path.join(PROJECT_ROOT, "frontend", "public", "assets", "maps", "logic_forest")
SPRITE_OUT = os.path.join(MAP_DIR, "sprites")

W, H, TS = 64, 44, 32
random.seed(202603)


def copy_new_sprites():
    os.makedirs(SPRITE_OUT, exist_ok=True)
    for sub in ("npc", "objek", "boss"):
        src_dir = os.path.join(ASSETS_BARU, sub)
        if os.path.isdir(src_dir):
            for fn in os.listdir(src_dir):
                if fn.endswith(".png"):
                    shutil.copy2(os.path.join(src_dir, fn), os.path.join(SPRITE_OUT, fn))


def make_seamless_from_center(src_path, margin=7, contrast=0.22):
    """Extract pure interior texture, soften harsh contrast, and mirror-tile seamlessly to 32x32."""
    im = Image.open(src_path).convert("RGBA")
    w, h = im.size
    core = im.crop((margin, margin, w - margin, h - margin))
    cw, ch = core.size
    out = Image.new("RGBA", (TS, TS))
    pixels = [core.getpixel((x, y)) for y in range(ch) for x in range(cw)]
    avg_r = sum(p[0] for p in pixels) / len(pixels)
    avg_g = sum(p[1] for p in pixels) / len(pixels)
    avg_b = sum(p[2] for p in pixels) / len(pixels)

    for y in range(TS):
        sy = y % (2 * ch)
        if sy >= ch:
            sy = (2 * ch - 1) - sy
        for x in range(TS):
            sx = x % (2 * cw)
            if sx >= cw:
                sx = (2 * cw - 1) - sx
            r, g, b, a = core.getpixel((sx, sy))
            nr = int(avg_r + (r - avg_r) * contrast)
            ng = int(avg_g + (g - avg_g) * contrast)
            nb = int(avg_b + (b - avg_b) * contrast)
            out.putpixel((x, y), (max(0, min(255, nr)), max(0, min(255, ng)), max(0, min(255, nb)), a))
    return out


def make_gradient_mask_tile(overlay_tile, mask_bits):
    """Create a smooth cosine-feathered gradient tile for any 4-bit neighbor mask (N=1, E=2, S=4, W=8)."""
    out = Image.new("RGBA", (TS, TS), (0, 0, 0, 0))
    px = overlay_tile.load()
    opx = out.load()
    fade = 22.0
    has_n = bool(mask_bits & 1)
    has_e = bool(mask_bits & 2)
    has_s = bool(mask_bits & 4)
    has_w = bool(mask_bits & 8)

    for y in range(TS):
        for x in range(TS):
            # Minimum distance to any active neighbor edge
            dists = []
            if has_n:
                dists.append(y)
            if has_s:
                dists.append((TS - 1) - y)
            if has_w:
                dists.append(x)
            if has_e:
                dists.append((TS - 1) - x)
            if not dists:
                continue
            d = min(dists)
            if d < fade:
                # Smooth cosine falloff: 1.0 at edge -> 0.0 at fade distance
                t = d / fade
                strength = 0.5 * (1.0 + math.cos(math.pi * t))
                alpha = int(245 * strength)
                r, g, b, _ = px[x, y]
                opx[x, y] = (r, g, b, alpha)
    return out


def build_tilesets():
    # Expand tileset to 16x9 (512x288 = 144 tiles): rows 0..4 base, rows 5..8 smooth 15-mask biome gradients
    old_img = Image.open(os.path.join(BACKUP_DIR, "logic_forest_tileset.png")).convert("RGBA")
    base_ts_img = Image.new("RGBA", (512, 288), (0, 0, 0, 0))
    base_ts_img.paste(old_img, (0, 0))
    with open(os.path.join(BACKUP_DIR, "logic_forest_tileset.tsj"), "r", encoding="utf-8") as f:
        ts1 = json.load(f)
    ts1["imageheight"] = 288
    ts1["tilecount"] = 144

    tile_specs = [
        (0, os.path.join(ASSETS_BARU, "tile", "rumput_hutan.png"), 7, 0.22),
        (1, os.path.join(ASSETS_BARU, "tile", "rumput_hutan.png"), 8, 0.18),
        (2, os.path.join(ASSETS_BARU, "tile", "rumput_hutan.png"), 6, 0.20),
        (4, os.path.join(ASSETS_BARU, "tile", "jalan_hutan_rune.png"), 8, 0.22),
        (9, os.path.join(ASSETS_BARU, "tile", "tanah_kristal.png"), 5, 0.28),
        (10, os.path.join(ASSETS_BARU, "tile", "lantai_reruntuhan.png"), 7, 0.25),
        (11, os.path.join(ASSETS_BARU, "tile", "lantai_arena_obsidian.png"), 7, 0.28),
    ]
    smoothed_tiles = {}
    for tid, p, m, c in tile_specs:
        if os.path.exists(p):
            sm = make_seamless_from_center(p, margin=m, contrast=c)
            col, row = tid % 16, tid // 16
            base_ts_img.paste(sm, (col * TS, row * TS))
            smoothed_tiles[tid] = sm

    # 4 biomes x 15 non-zero bitmask variants = 60 gradient tiles (tid 80..139)
    grad_gids = {}
    next_tid = 80
    for key, src_tid in [("jalan", 4), ("kristal", 9), ("reruntuhan", 10), ("arena", 11)]:
        base_tile = smoothed_tiles.get(src_tid)
        if base_tile is None:
            continue
        grad_gids[key] = {}
        for mask in range(1, 16):
            edge_im = make_gradient_mask_tile(base_tile, mask)
            col, row = next_tid % 16, next_tid // 16
            base_ts_img.paste(edge_im, (col * TS, row * TS))
            grad_gids[key][mask] = next_tid + 1
            next_tid += 1

    # Also patch key 32x32 object tiles (sign, chest, lantern, campfire)
    name_to_id = {}
    for t in ts1.get("tiles", []):
        for p in t.get("properties", []):
            if p.get("name") == "nama":
                name_to_id[p["value"]] = t["id"]

    obj_patches = {
        "sign": os.path.join(ASSETS_BARU, "objek", "papan_petunjuk.png"),
        "chest": os.path.join(ASSETS_BARU, "objek", "peti_tertutup.png"),
        "campfire": os.path.join(ASSETS_BARU, "objek", "api_unggun.png"),
        "lantern": os.path.join(ASSETS_BARU, "objek", "lentera_rune.png"),
    }
    for tname, p in obj_patches.items():
        if tname in name_to_id and os.path.exists(p):
            tid = name_to_id[tname]
            im = Image.open(p).convert("RGBA").resize((TS, TS), Image.Resampling.NEAREST)
            col, row = tid % 16, tid // 16
            base_ts_img.paste((0, 0, 0, 0), (col * TS, row * TS, (col + 1) * TS, (row + 1) * TS))
            base_ts_img.alpha_composite(im, (col * TS, row * TS))

    ts1_png = os.path.join(MAP_DIR, "logic_forest_tileset.png")
    base_ts_img.save(ts1_png, "PNG")

    with open(os.path.join(MAP_DIR, "logic_forest_tileset.tsj"), "w", encoding="utf-8") as f:
        json.dump(ts1, f, indent=1)

    boss_src = os.path.join(ASSETS_BARU, "boss", "raja_bug.png")
    boss_dst = os.path.join(MAP_DIR, "logic_forest_boss.png")
    if os.path.exists(boss_src):
        Image.open(boss_src).convert("RGBA").resize((64, 64), Image.Resampling.NEAREST).save(boss_dst, "PNG")
    with open(os.path.join(BACKUP_DIR, "logic_forest_boss.tsj"), "r", encoding="utf-8") as f:
        ts2 = json.load(f)
    with open(os.path.join(MAP_DIR, "logic_forest_boss.tsj"), "w", encoding="utf-8") as f:
        json.dump(ts2, f, indent=1)

    # Write synchronized .tsx files for Tiled
    with open(os.path.join(BACKUP_DIR, "logic_forest_tileset.tsx"), "r", encoding="utf-8") as f:
        tsx1 = f.read()
    tsx1 = tsx1.replace('tilecount="80"', 'tilecount="144"').replace('height="160"', 'height="288"')
    with open(os.path.join(MAP_DIR, "logic_forest_tileset.tsx"), "w", encoding="utf-8") as f:
        f.write(tsx1)
    shutil.copy2(os.path.join(BACKUP_DIR, "logic_forest_boss.tsx"), os.path.join(MAP_DIR, "logic_forest_boss.tsx"))

    with open(os.path.join(MAP_DIR, "canopy_forest_512.tsx"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<tileset version="1.10" tiledversion="1.10.2" name="canopy_forest_512" tilewidth="32" tileheight="32" tilecount="256" columns="16">\n <image source="canopy_forest_512.png" width="512" height="512"/>\n</tileset>\n')
    with open(os.path.join(MAP_DIR, "water_seamless_512.tsx"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<tileset version="1.10" tiledversion="1.10.2" name="water_seamless_512" tilewidth="32" tileheight="32" tilecount="256" columns="16">\n <image source="water_seamless_512.png" width="512" height="512"/>\n</tileset>\n')

    # Build 512x512 14-color quantized seamless canopy tileset (16x16 = 256 tiles of 32x32)
    canopy_src = r"C:\Users\Asus\.gemini\antigravity\brain\f291c1e5-8d99-4385-a22c-5df3908534b1\seamless_forest_canopy_tile_v2_1797365679395.jpg"
    canopy_dst = os.path.join(MAP_DIR, "canopy_forest_512.png")
    cim = Image.open(canopy_src).convert("RGB").resize((512, 512), Image.Resampling.NEAREST)
    cim = cim.quantize(colors=14, method=Image.Quantize.MEDIANCUT).convert("RGBA")
    cim.save(canopy_dst, "PNG")
    ts3 = {
        "columns": 16,
        "image": "canopy_forest_512.png",
        "imageheight": 512,
        "imagewidth": 512,
        "margin": 0,
        "name": "canopy_forest_512",
        "spacing": 0,
        "tilecount": 256,
        "tileheight": 32,
        "tilewidth": 32,
        "type": "tileset",
        "version": "1.10",
        "tiledversion": "1.10.2",
    }
    with open(os.path.join(MAP_DIR, "canopy_forest_512.tsj"), "w", encoding="utf-8") as f:
        json.dump(ts3, f, indent=1)

    # Build 512x512 14-color quantized seamless water tileset (16x16 = 256 tiles of 32x32)
    water_src = r"C:\Users\Asus\.gemini\antigravity\brain\f291c1e5-8d99-4385-a22c-5df3908534b1\pixel_water_tile_1797365786018.jpg"
    water_dst = os.path.join(MAP_DIR, "water_seamless_512.png")
    wim = Image.open(water_src).convert("RGB").resize((512, 512), Image.Resampling.NEAREST)
    wim = wim.quantize(colors=14, method=Image.Quantize.MEDIANCUT).convert("RGBA")
    wim.save(water_dst, "PNG")
    ts4 = {
        "columns": 16,
        "image": "water_seamless_512.png",
        "imageheight": 512,
        "imagewidth": 512,
        "margin": 0,
        "name": "water_seamless_512",
        "spacing": 0,
        "tilecount": 256,
        "tileheight": 32,
        "tilewidth": 32,
        "type": "tileset",
        "version": "1.10",
        "tiledversion": "1.10.2",
    }
    with open(os.path.join(MAP_DIR, "water_seamless_512.tsj"), "w", encoding="utf-8") as f:
        json.dump(ts4, f, indent=1)

    return ts1, ts2, ts3, ts4, name_to_id, grad_gids


def gid_of(name_to_id, nama, fallback=1):
    return name_to_id.get(nama, fallback - 1) + 1


def merge_grid_rects(grid_bool, jenis):
    # Greedy horizontal+vertical rectangle merging for clean Tiled collision rects
    visited = [[False] * W for _ in range(H)]
    rects = []
    for y in range(H):
        for x in range(W):
            if grid_bool[y][x] and not visited[y][x]:
                rw = 1
                while x + rw < W and grid_bool[y][x + rw] and not visited[y][x + rw]:
                    rw += 1
                rh = 1
                while y + rh < H:
                    if all(grid_bool[y + rh][cx] and not visited[y + rh][cx] for cx in range(x, x + rw)):
                        rh += 1
                    else:
                        break
                for ry in range(y, y + rh):
                    for rx in range(x, x + rw):
                        visited[ry][rx] = True
                rects.append((x * TS, y * TS, rw * TS, rh * TS, jenis))
    return rects


def build_map():
    os.makedirs(MAP_DIR, exist_ok=True)
    copy_new_sprites()
    ts1, ts2, ts3, ts4, name_to_id, grad_gids = build_tilesets()

    # Helper GIDs
    G_GRASS_A = gid_of(name_to_id, "grass_a", 1)
    G_GRASS_B = gid_of(name_to_id, "grass_b", 2)
    G_GRASS_C = gid_of(name_to_id, "grass_c", 3)
    G_FOREST = gid_of(name_to_id, "forest_floor", 4)
    G_DIRT = gid_of(name_to_id, "dirt", 5)
    G_COBBLE = gid_of(name_to_id, "cobble", 6)
    G_SAND = gid_of(name_to_id, "sand", 7)
    G_WATER = gid_of(name_to_id, "water", 8)
    G_DEEP_WATER = gid_of(name_to_id, "deep_water", 9)
    G_CRYSTAL = gid_of(name_to_id, "crystal_ground", 10)
    G_RUIN = gid_of(name_to_id, "ruin_floor", 11)
    G_ARENA = gid_of(name_to_id, "arena_floor", 12)
    G_CAMP = gid_of(name_to_id, "camp_ground", 13)
    G_PATH_CRYS = gid_of(name_to_id, "path_crystal", 14)
    G_PATH_ARENA = gid_of(name_to_id, "path_arena", 15)
    G_BRIDGE_T = gid_of(name_to_id, "bridge_top", 16)
    G_BRIDGE_M = gid_of(name_to_id, "bridge_mid", 17)
    G_BRIDGE_B = gid_of(name_to_id, "bridge_bot", 18)

    G_TREE_G_TOP = gid_of(name_to_id, "tree_green_top", 19)
    G_TREE_G_BASE = gid_of(name_to_id, "tree_green_base", 20)
    G_TREE_P_TOP = gid_of(name_to_id, "tree_pine_top", 23)
    G_TREE_P_BASE = gid_of(name_to_id, "tree_pine_base", 24)
    G_TREE_C_TOP = gid_of(name_to_id, "tree_crystal_top", 25)
    G_TREE_C_BASE = gid_of(name_to_id, "tree_crystal_base", 26)
    G_BUSH = gid_of(name_to_id, "bush", 29)
    G_ROCK = gid_of(name_to_id, "rock", 30)
    G_FLOWER_R = gid_of(name_to_id, "flower_red", 31)
    G_FLOWER_B = gid_of(name_to_id, "flower_blue", 32)
    G_MUSH_R = gid_of(name_to_id, "mushroom_red", 33)
    G_MUSH_B = gid_of(name_to_id, "mushroom_blue", 34)
    G_PILLAR = gid_of(name_to_id, "pillar", 42)
    G_WALL = gid_of(name_to_id, "ruin_wall", 43)

    tanah = [0] * (W * H)
    jalur = [0] * (W * H)
    gradasi = [0] * (W * H)
    air = [0] * (W * H)
    jembatan = [0] * (W * H)
    dekor = [0] * (W * H)
    rintangan = [0] * (W * H)
    kanopi = [0] * (W * H)
    kanopi_hutan = [0] * (W * H)

    def idx(x, y):
        return y * W + x

    def paint_rect(arr, x1, y1, x2, y2, val):
        for y in range(max(0, y1), min(H, y2 + 1)):
            for x in range(max(0, x1), min(W, x2 + 1)):
                arr[idx(x, y)] = val

    # 1. Organic Biomes (tanah_biom) - smooth transitions, zero harsh boxes
    for y in range(H):
        for x in range(W):
            if x >= 40 and y <= 10:
                tanah[idx(x, y)] = G_ARENA
            elif (x - 49) ** 2 / 144 + (y - 19) ** 2 / 81 <= 1.0:
                tanah[idx(x, y)] = G_CRYSTAL
            elif 34 <= x <= 46 and 28 <= y <= 40:
                # Organic rounded ruins courtyard
                if (x - 40) ** 2 / 42 + (y - 34) ** 2 / 36 <= 1.0:
                    tanah[idx(x, y)] = G_RUIN
                else:
                    tanah[idx(x, y)] = random.choice([G_GRASS_A, G_GRASS_B])
            elif 13 <= x <= 23 and 29 <= y <= 38:
                # Organic rounded explorer camp clearing
                if (x - 18) ** 2 / 30 + (y - 33.5) ** 2 / 22 <= 1.0:
                    tanah[idx(x, y)] = G_CAMP
                else:
                    tanah[idx(x, y)] = random.choice([G_GRASS_A, G_GRASS_B])
            elif x <= 25 and y < 27:
                tanah[idx(x, y)] = G_GRASS_A
            else:
                tanah[idx(x, y)] = G_GRASS_A

    # 2. River & Lake (perairan) with sand banks + TWO BRIDGES (y=33..35 and y=14..15)
    for y in range(H):
        cx = 27 if y < 16 else (28 if y < 30 else 29)
        for x in range(cx - 2, cx + 3):
            if 1 <= x < W - 1:
                tanah[idx(x - 1, y)] = G_SAND if tanah[idx(x - 1, y)] != G_WATER else G_SAND
                air[idx(x, y)] = G_DEEP_WATER if x == cx else G_WATER
        if 0 <= cx + 3 < W:
            tanah[idx(cx + 3, y)] = G_SAND

    # Northern Lake expansion (x=23..33, y=17..26)
    for y in range(17, 27):
        for x in range(23, 33):
            air[idx(x, y)] = G_DEEP_WATER if (25 <= x <= 30 and 19 <= y <= 24) else G_WATER

    # Bridges (2 bridges!)
    # Bridge 1 (Main South Bridge: y=33..35, x=26..32)
    for x in range(26, 33):
        air[idx(x, 33)] = air[idx(x, 34)] = air[idx(x, 35)] = 0
        jembatan[idx(x, 33)] = G_BRIDGE_T
        jembatan[idx(x, 34)] = G_BRIDGE_M
        jembatan[idx(x, 35)] = G_BRIDGE_B

    # Bridge 2 (North Secret Bridge: y=14..15, x=24..31)
    for x in range(24, 32):
        air[idx(x, 14)] = air[idx(x, 15)] = 0
        jembatan[idx(x, 14)] = G_BRIDGE_T
        jembatan[idx(x, 15)] = G_BRIDGE_B

    # 3. Main Roads & Branching Paths (jalur_utama)
    # Entrance plaza & road to Kamp & Main Bridge (y=33..35, x=2..38)
    paint_rect(jalur, 2, 33, 25, 35, G_DIRT)
    paint_rect(jalur, 5, 32, 9, 36, G_COBBLE)  # Entrance stone plaza
    paint_rect(jalur, 16, 30, 21, 36, G_DIRT)  # Kamp clearing
    # Secret Branch North from Kamp to Hutan Terang & North Bridge
    paint_rect(jalur, 12, 14, 14, 33, G_DIRT)
    paint_rect(jalur, 8, 13, 23, 15, G_DIRT)
    # East of Main Bridge -> Reruntuhan Kuno (x=33..45, y=30..38)
    paint_rect(jalur, 33, 33, 45, 35, G_COBBLE)
    paint_rect(jalur, 36, 29, 43, 38, G_COBBLE)
    # Branch North from Reruntuhan -> Hutan Kristal (x=42..57, y=14..33)
    paint_rect(jalur, 42, 18, 44, 33, G_PATH_CRYS)
    paint_rect(jalur, 32, 14, 53, 16, G_PATH_CRYS)  # Connects North Bridge directly to Hutan Kristal!
    paint_rect(jalur, 46, 14, 57, 23, G_PATH_CRYS)
    # Branch North from Hutan Kristal -> Arena Boss (x=48..51, y=4..14)
    paint_rect(jalur, 48, 4, 51, 14, G_PATH_ARENA)
    paint_rect(jalur, 43, 3, 57, 9, G_PATH_ARENA)

    # Clear water on any road/bridge cell, and map remaining water to 512x512 seamless water tileset (401..656)
    for y in range(H):
        for x in range(W):
            i = idx(x, y)
            if jalur[i] != 0 or jembatan[i] != 0:
                air[i] = 0
            elif air[i] != 0:
                air[i] = 401 + (y % 16) * 16 + (x % 16)

    # 3b. Full 15-bitmask smooth cosine gradient transitions (gradasi_biom)
    def biome_key_at(cx, cy):
        r = jalur[idx(cx, cy)]
        b = tanah[idx(cx, cy)]
        if r in (G_DIRT, G_CAMP) or b == G_CAMP:
            return "jalan"
        if r == G_PATH_CRYS or b == G_CRYSTAL:
            return "kristal"
        if r == G_COBBLE or b == G_RUIN:
            return "reruntuhan"
        if r == G_PATH_ARENA or b == G_ARENA:
            return "arena"
        return None

    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if air[idx(x, y)] != 0 or jembatan[idx(x, y)] != 0:
                continue
            if biome_key_at(x, y) is not None:
                continue  # Only blend onto grass/forest base cells
            # Compute bitmask per neighbor biome (N=1, E=2, S=4, W=8)
            masks = {}
            for dx, dy, bit in ((0, -1, 1), (1, 0, 2), (0, 1, 4), (-1, 0, 8)):
                k = biome_key_at(x + dx, y + dy)
                if k:
                    masks[k] = masks.get(k, 0) | bit
            if masks:
                # Pick dominant neighbor biome
                best_k, best_mask = max(masks.items(), key=lambda kv: bin(kv[1]).count("1"))
                if best_k in grad_gids and best_mask in grad_gids[best_k]:
                    gradasi[idx(x, y)] = grad_gids[best_k][best_mask]

    # 4. NPCs & Interactables coordinates (tile coords)
    npcs = [
        {"npc_id": "ranger", "nama_tampil": "Ranger", "peran": "Pemandu gerbang masuk", "area": "gerbang_masuk", "dialog_id": "dlg_ranger_intro", "x": 9, "y": 32, "dx": 9, "dy": 33, "dir": "bawah", "perilaku": "diam"},
        {"npc_id": "nova", "nama_tampil": "Nova", "peran": "Teknisi kamp (Variabel)", "area": "kamp_penjelajah", "dialog_id": "dlg_nova_variabel", "x": 18, "y": 31, "dx": 18, "dy": 32, "dir": "bawah", "perilaku": "diam"},
        {"npc_id": "eron", "nama_tampil": "Eron", "peran": "Penjaga reruntuhan (Perulangan)", "area": "reruntuhan_kuno", "dialog_id": "dlg_eron_perulangan", "x": 39, "y": 30, "dx": 39, "dy": 31, "dir": "bawah", "perilaku": "diam"},
        {"npc_id": "lyra", "nama_tampil": "Lyra", "peran": "Penyihir kristal (Kondisi)", "area": "hutan_kristal", "dialog_id": "dlg_lyra_kondisi", "x": 53, "y": 18, "dx": 52, "dy": 18, "dir": "kiri", "perilaku": "diam"},
        {"npc_id": "boss_raja_bug", "nama_tampil": "Raja Bug", "peran": "Boss arena akhir", "area": "arena_boss", "dialog_id": "dlg_boss_raja_bug", "x": 49, "y": 3, "dx": 50, "dy": 5, "dir": "bawah", "perilaku": "boss", "w": 2, "h": 2},
        # Newly generated NPCs & supporting cast
        {"npc_id": "pip", "nama_tampil": "Pip", "peran": "Robot kumbang asisten kamp", "area": "kamp_penjelajah", "dialog_id": "dlg_pip_kamp", "x": 20, "y": 31, "dx": 20, "dy": 32, "dir": "bawah", "perilaku": "patroli"},
        {"npc_id": "kapten_loop", "nama_tampil": "Kapten Loop", "peran": "Penjaga jembatan urutan", "area": "gerbang_masuk", "dialog_id": "dlg_kapten_loop", "x": 24, "y": 32, "dx": 24, "dy": 33, "dir": "bawah", "perilaku": "diam"},
        {"npc_id": "kurir_array", "nama_tampil": "Kurir Array", "peran": "Kurir tupai pengantar gulungan", "area": "kamp_penjelajah", "dialog_id": "dlg_kurir_array", "x": 15, "y": 28, "dx": 15, "dy": 29, "dir": "bawah", "perilaku": "diam"},
        {"npc_id": "penjaga_batu", "nama_tampil": "Penjaga Batu", "peran": "Golem penjaga reruntuhan", "area": "reruntuhan_kuno", "dialog_id": "dlg_penjaga_batu", "x": 36, "y": 31, "dx": 36, "dy": 32, "dir": "bawah", "perilaku": "diam"},
        {"npc_id": "bibi_syntax", "nama_tampil": "Bibi Syntax", "peran": "Penyihir kurung & titik koma", "area": "hutan_kristal", "dialog_id": "dlg_bibi_syntax", "x": 47, "y": 17, "dx": 47, "dy": 18, "dir": "bawah", "perilaku": "diam"},
        {"npc_id": "kiko", "nama_tampil": "Kiko", "peran": "Roh rubah penjaga jalur rahasia", "area": "hutan_terang", "dialog_id": "dlg_kiko_rahasia", "x": 10, "y": 12, "dx": 10, "dy": 13, "dir": "bawah", "perilaku": "diam"},
        {"npc_id": "zeph", "nama_tampil": "Zeph", "peran": "Roh peri kristal bercahaya", "area": "hutan_kristal", "dialog_id": "dlg_zeph_kristal", "x": 55, "y": 20, "dx": 54, "dy": 20, "dir": "kiri", "perilaku": "melayang"},
    ]

    interactives = [
        {"name": "papan_gerbang", "cls": "PapanPetunjuk", "x": 6, "y": 37, "props": [("teks", "Selamat datang di Logic Forest! Ikuti jalan utama ke timur. Bicara dengan Ranger."), ("jarak_interaksi", 48)]},
        {"name": "papan_kamp", "cls": "PapanPetunjuk", "x": 11, "y": 33, "props": [("teks", "Kamp Penjelajah - Nova dan Pip menunggu di dekat api unggun."), ("jarak_interaksi", 48)]},
        {"name": "papan_misi_kamp", "cls": "PapanPetunjuk", "x": 22, "y": 33, "props": [("teks", "Misi: 1) Temui Nova 2) Ambil Buku Variabel 3) Seberangi Jembatan."), ("jarak_interaksi", 48)]},
        {"name": "papan_jembatan", "cls": "PapanPetunjuk", "x": 25, "y": 37, "props": [("teks", "Jembatan Urutan: langkah dijalankan satu per satu dari kiri ke kanan."), ("jarak_interaksi", 48)]},
        {"name": "papan_reruntuhan", "cls": "PapanPetunjuk", "x": 34, "y": 37, "props": [("teks", "Reruntuhan Kuno - pola perulangan tersembunyi di sini. Cari Eron."), ("jarak_interaksi", 48)]},
        {"name": "papan_hutan_kristal", "cls": "PapanPetunjuk", "x": 47, "y": 24, "props": [("teks", "Hutan Kristal - setiap kristal menyimpan JIKA dan MAKA. Temui Lyra."), ("jarak_interaksi", 48)]},
        {"name": "papan_arena", "cls": "PapanPetunjuk", "x": 53, "y": 11, "props": [("teks", "Arena Terakhir. Kumpulkan 3 Kristal Logika untuk membuka segel Raja Bug."), ("jarak_interaksi", 48)]},
        {"name": "papan_jalur_rahasia", "cls": "PapanPetunjuk", "x": 12, "y": 16, "props": [("teks", "Jalur utara mengarah ke Hutan Terang & Jembatan Rahasia."), ("jarak_interaksi", 48)]},
        {"name": "peti_kamp", "cls": "PetiHadiah", "x": 22, "y": 37, "props": [("hadiah_koin", 50), ("area", "kamp_penjelajah"), ("terkunci_sampai_boss", False), ("sudah_dibuka", False), ("jarak_interaksi", 48)]},
        {"name": "peti_hutan_rahasia", "cls": "PetiHadiah", "x": 9, "y": 14, "props": [("hadiah_koin", 100), ("area", "hutan_terang"), ("terkunci_sampai_boss", False), ("sudah_dibuka", False), ("jarak_interaksi", 48)]},
        {"name": "peti_reruntuhan", "cls": "PetiHadiah", "x": 45, "y": 37, "props": [("hadiah_koin", 150), ("area", "reruntuhan_kuno"), ("terkunci_sampai_boss", False), ("sudah_dibuka", False), ("jarak_interaksi", 48)]},
        {"name": "peti_kristal", "cls": "PetiHadiah", "x": 57, "y": 15, "props": [("hadiah_koin", 200), ("area", "hutan_kristal"), ("terkunci_sampai_boss", False), ("sudah_dibuka", False), ("jarak_interaksi", 48)]},
        {"name": "peti_hadiah_boss", "cls": "PetiHadiah", "x": 56, "y": 4, "props": [("hadiah_koin", 500), ("area", "arena_boss"), ("terkunci_sampai_boss", True), ("sudah_dibuka", False), ("jarak_interaksi", 48)]},
        {"name": "quest_buku_variabel", "cls": "ObjekQuest", "x": 20, "y": 29, "props": [("quest_id", "Q1_variabel"), ("label", "Buku Variabel (dari Nova)"), ("bisa_diambil", True), ("jarak_interaksi", 40)]},
        {"name": "quest_gulungan_perulangan", "cls": "ObjekQuest", "x": 41, "y": 37, "props": [("quest_id", "Q2_perulangan"), ("label", "Gulungan Perulangan (dari Eron)"), ("bisa_diambil", True), ("jarak_interaksi", 40)]},
        {"name": "quest_kristal_logika_1", "cls": "ObjekQuest", "x": 46, "y": 21, "props": [("quest_id", "Q3_kondisi"), ("label", "Kristal Logika 1/3"), ("bisa_diambil", True), ("jarak_interaksi", 40)]},
        {"name": "quest_kristal_logika_2", "cls": "ObjekQuest", "x": 56, "y": 22, "props": [("quest_id", "Q3_kondisi"), ("label", "Kristal Logika 2/3"), ("bisa_diambil", True), ("jarak_interaksi", 40)]},
        {"name": "quest_kristal_logika_3", "cls": "ObjekQuest", "x": 48, "y": 15, "props": [("quest_id", "Q3_kondisi"), ("label", "Kristal Logika 3/3"), ("bisa_diambil", True), ("jarak_interaksi", 40)]},
        {"name": "portal_kembali", "cls": "Portal", "x": 2, "y": 34, "props": [("target_map", "hub_codequest"), ("target_spawn", "spawn_dari_logic_forest"), ("label", "Kembali ke Hub"), ("jarak_interaksi", 48)]},
        {"name": "trigger_segel_arena", "cls": "Trigger", "x": 48, "y": 10, "w": 5, "h": 1, "props": [("syarat_item", "kristal_logika"), ("jumlah", 3), ("pesan_gagal", "Segel arena menolakmu. Kumpulkan 3 Kristal Logika."), ("pada_berhasil", "buka_arena")]},
        {"name": "trigger_mulai_boss", "cls": "Trigger", "x": 46, "y": 6, "w": 7, "h": 3, "props": [("aksi", "mulai_pertarungan_boss"), ("boss_id", "boss_raja_bug")]},
    ]

    # Mark reserved cells so trees/bushes never block roads, spawns, NPCs, or interactables
    reserved = set()
    for y in range(H):
        for x in range(W):
            if jalur[idx(x, y)] != 0 or air[idx(x, y)] != 0 or jembatan[idx(x, y)] != 0:
                reserved.add((x, y))
    for n in npcs:
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                reserved.add((n["x"] + dx, n["y"] + dy))
        reserved.add((n["dx"], n["dy"]))
    for it in interactives:
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                reserved.add((it["x"] + dx, it["y"] + dy))
    for sx, sy in [(6, 35), (3, 35), (19, 34), (36, 35), (50, 22), (50, 8)]:
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                reserved.add((sx + dx, sy + dy))

    # 5. Perimeter walls & Forest Trees/Bushes/Rocks/Ruins (rintangan_alam + kanopi_depan)
    for x in range(W):
        for y in (0, H - 1):
            if air[idx(x, y)] == 0 and jalur[idx(x, y)] == 0:
                rintangan[idx(x, y)] = G_TREE_P_BASE
    for y in range(1, H - 1):
        for x in (0, W - 1):
            if air[idx(x, y)] == 0 and jalur[idx(x, y)] == 0:
                rintangan[idx(x, y)] = G_TREE_P_BASE

    # Ruins pillars & walls
    for px, py in [(35, 29), (43, 29), (35, 38), (43, 38)]:
        if (px, py) not in reserved:
            rintangan[idx(px, py)] = G_PILLAR
    for wx in range(41, 60):
        if wx not in (48, 49, 50, 51):
            rintangan[idx(wx, 10)] = G_WALL

    # 5b. Fill wild forest outside clearings/roads/water with seamless 512x512 canopy (kanopi_hutan)
    # Keep 1-tile grass buffer around roads/clearings so gradient transitions remain visible
    def near_open_space(cx, cy):
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                nx, ny = cx + dx, cy + dy
                if 0 <= nx < W and 0 <= ny < H:
                    if (nx, ny) in reserved or jalur[idx(nx, ny)] != 0 or air[idx(nx, ny)] != 0 or jembatan[idx(nx, ny)] != 0:
                        return True
                    if tanah[idx(nx, ny)] in (G_CAMP, G_RUIN, G_CRYSTAL, G_ARENA, G_SAND):
                        return True
        return False

    for y in range(H):
        for x in range(W):
            if (x, y) in reserved or air[idx(x, y)] != 0 or jembatan[idx(x, y)] != 0 or jalur[idx(x, y)] != 0:
                continue
            if tanah[idx(x, y)] in (G_CAMP, G_RUIN, G_CRYSTAL, G_ARENA, G_SAND):
                continue
            if not near_open_space(x, y):
                kanopi_hutan[idx(x, y)] = 145 + (y % 16) * 16 + (x % 16)

    # Dense natural details only in non-canopy cells
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if (x, y) in reserved or rintangan[idx(x, y)] != 0 or kanopi_hutan[idx(x, y)] != 0:
                continue
            r = random.random()
            if (x - 49) ** 2 / 144 + (y - 19) ** 2 / 81 <= 1.0:
                if r < 0.24 and (x, y - 1) not in reserved:
                    rintangan[idx(x, y)] = G_TREE_C_BASE
                    kanopi[idx(x, y - 1)] = G_TREE_C_TOP
                elif r < 0.42:
                    dekor[idx(x, y)] = G_MUSH_B
            elif x >= 41 and y <= 9:
                if r < 0.10:
                    rintangan[idx(x, y)] = G_PILLAR
            else:
                if r < 0.14:
                    dekor[idx(x, y)] = random.choice([G_FLOWER_R, G_FLOWER_B, G_MUSH_R])

    # 6. Auto-compute merged collision rects in `tabrakan` group
    grid_air = [[air[idx(x, y)] != 0 for x in range(W)] for y in range(H)]
    grid_batas = [[(x == 0 or x == W - 1 or y == 0 or y == H - 1) and not grid_air[y][x] for x in range(W)] for y in range(H)]
    grid_bangunan = [[rintangan[idx(x, y)] in (G_PILLAR, G_WALL) and not grid_batas[y][x] for x in range(W)] for y in range(H)]
    grid_alam = [[(rintangan[idx(x, y)] != 0 or kanopi_hutan[idx(x, y)] != 0) and not grid_batas[y][x] and not grid_bangunan[y][x] for x in range(W)] for y in range(H)]

    # 7. BFS Reachability Check from spawn_pemain (6, 35)
    blocked = [[grid_air[y][x] or grid_batas[y][x] or grid_alam[y][x] or grid_bangunan[y][x] for x in range(W)] for y in range(H)]
    sx, sy = 6, 35
    q = deque([(sx, sy)])
    reachable = {(sx, sy)}
    while q:
        cx, cy = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < W and 0 <= ny < H and not blocked[ny][nx] and (nx, ny) not in reachable:
                reachable.add((nx, ny))
                q.append((nx, ny))

    # Verify all roads, bridges, NPC titik_dekat, and interactables (or adjacent cell for solid props)
    unreachable = []
    for n in npcs:
        if (n["dx"], n["dy"]) not in reachable:
            unreachable.append(("npc", n["npc_id"], (n["dx"], n["dy"])))
    for it in interactives:
        ix, iy = it["x"], it["y"]
        if (ix, iy) not in reachable and not any((ix + dx, iy + dy) in reachable for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            unreachable.append(("obj", it["name"], (ix, iy)))

    # 8. Assemble TMJ JSON
    oid = 1
    def next_id():
        nonlocal oid
        oid += 1
        return oid

    def make_props(pairs):
        out = []
        for k, v in pairs:
            t = "bool" if isinstance(v, bool) else ("int" if isinstance(v, int) else "string")
            out.append({"name": k, "type": t, "value": v})
        return out

    obj_interaktif_list = []
    for it in interactives:
        obj_interaktif_list.append({
            "id": next_id(),
            "name": it["name"],
            "type": it["cls"],
            "x": it["x"] * TS,
            "y": it["y"] * TS,
            "width": it.get("w", 1) * TS,
            "height": it.get("h", 1) * TS,
            "visible": True,
            "properties": make_props(it["props"]),
        })

    obj_npc_list = []
    zona_bicara_list = []
    for n in npcs:
        nw, nh = n.get("w", 1) * TS, n.get("h", 1) * TS
        obj_npc_list.append({
            "id": next_id(),
            "name": n["npc_id"],
            "type": "NPC",
            "x": n["x"] * TS,
            "y": n["y"] * TS,
            "width": nw,
            "height": nh,
            "visible": True,
            "properties": make_props([
                ("npc_id", n["npc_id"]),
                ("nama_tampil", n["nama_tampil"]),
                ("peran", n["peran"]),
                ("area", n["area"]),
                ("dialog_id", n["dialog_id"]),
                ("arah_hadap", n["dir"]),
                ("titik_dekat_x", n["dx"]),
                ("titik_dekat_y", n["dy"]),
                ("jarak_interaksi", 96 if n["npc_id"] == "boss_raja_bug" else 64),
                ("perilaku", n["perilaku"]),
            ]),
        })
        zona_bicara_list.append({
            "id": next_id(),
            "name": f"bicara_{n['npc_id']}",
            "type": "ZonaBicara",
            "x": (n["x"] - 1) * TS,
            "y": (n["y"] - 1) * TS,
            "width": 3 * TS,
            "height": 3 * TS,
            "visible": False,
            "properties": make_props([("target_npc", n["npc_id"]), ("tombol", "E")]),
        })

    spawns = [
        ("spawn_pemain", 6, 35, [("utama", True), ("arah_hadap", "kanan")]),
        ("spawn_dari_hub", 3, 35, [("arah_hadap", "kanan")]),
        ("checkpoint_kamp", 19, 34, [("area", "kamp_penjelajah")]),
        ("checkpoint_reruntuhan", 36, 35, [("area", "reruntuhan_kuno")]),
        ("checkpoint_kristal", 50, 22, [("area", "hutan_kristal")]),
        ("checkpoint_arena", 50, 8, [("area", "arena_boss")]),
    ]
    spawn_list = [{
        "id": next_id(), "name": nm, "point": True, "x": sx * TS + 16, "y": sy * TS + 16,
        "width": 0, "height": 0, "visible": True, "properties": make_props(pr)
    } for nm, sx, sy, pr in spawns]

    areas = [
        ("Gerbang Masuk", "gerbang_masuk", 1, 28, 11, 15, "#4caf50", "Pengenalan: alur & urutan"),
        ("Kamp Penjelajah", "kamp_penjelajah", 12, 28, 14, 14, "#ff9800", "Variabel & Perulangan"),
        ("Sungai & Danau", "sungai_danau", 26, 0, 7, 44, "#2196f3", "Urutan (sequence)"),
        ("Reruntuhan Kuno", "reruntuhan_kuno", 33, 28, 15, 14, "#9e9e9e", "Perulangan & Debugging"),
        ("Hutan Kristal", "hutan_kristal", 36, 11, 26, 16, "#9c27b0", "Array & Kondisi (if/else)"),
        ("Arena Boss", "arena_boss", 41, 1, 19, 10, "#f44336", "Pertarungan Akhir Raja Bug"),
        ("Hutan Terang", "hutan_terang", 1, 1, 25, 27, "#8bc34a", "Eksplorasi Rahasia"),
    ]
    zona_area_list = [{
        "id": next_id(), "name": nm, "type": "ZonaArea",
        "x": ax * TS, "y": ay * TS, "width": aw * TS, "height": ah * TS, "visible": False,
        "properties": make_props([("area_id", aid), ("warna", col), ("topik_pemrograman", top)]),
    } for nm, aid, ax, ay, aw, ah, col, top in areas]

    def rects_to_objs(rects):
        return [{
            "id": next_id(), "name": f"{j}_{i}", "type": "Tabrakan",
            "x": rx, "y": ry, "width": rw, "height": rh, "visible": True,
            "properties": make_props([("jenis", j)]),
        } for i, (rx, ry, rw, rh, j) in enumerate(rects)]

    tabrakan_group = {
        "id": 13, "name": "tabrakan", "type": "group", "visible": False, "opacity": 1, "x": 0, "y": 0,
        "layers": [
            {"id": 14, "name": "tabrakan_air", "type": "objectgroup", "draworder": "topdown", "visible": True, "opacity": 1, "x": 0, "y": 0, "objects": rects_to_objs(merge_grid_rects(grid_air, "air"))},
            {"id": 15, "name": "tabrakan_alam", "type": "objectgroup", "draworder": "topdown", "visible": True, "opacity": 1, "x": 0, "y": 0, "objects": rects_to_objs(merge_grid_rects(grid_alam, "alam"))},
            {"id": 16, "name": "tabrakan_bangunan", "type": "objectgroup", "draworder": "topdown", "visible": True, "opacity": 1, "x": 0, "y": 0, "objects": rects_to_objs(merge_grid_rects(grid_bangunan, "bangunan"))},
            {"id": 17, "name": "tabrakan_batas", "type": "objectgroup", "draworder": "topdown", "visible": True, "opacity": 1, "x": 0, "y": 0, "objects": rects_to_objs(merge_grid_rects(grid_batas, "batas"))},
        ],
    }

    layers = [
        {"id": 1, "name": "tanah_biom", "type": "tilelayer", "width": W, "height": H, "x": 0, "y": 0, "opacity": 1, "visible": True, "data": tanah},
        {"id": 2, "name": "jalur_utama", "type": "tilelayer", "width": W, "height": H, "x": 0, "y": 0, "opacity": 1, "visible": True, "data": jalur},
        {"id": 18, "name": "gradasi_biom", "type": "tilelayer", "width": W, "height": H, "x": 0, "y": 0, "opacity": 1, "visible": True, "data": gradasi},
        {"id": 3, "name": "perairan", "type": "tilelayer", "width": W, "height": H, "x": 0, "y": 0, "opacity": 1, "visible": True, "data": air},
        {"id": 4, "name": "jembatan", "type": "tilelayer", "width": W, "height": H, "x": 0, "y": 0, "opacity": 1, "visible": True, "data": jembatan},
        {"id": 5, "name": "dekor_lantai", "type": "tilelayer", "width": W, "height": H, "x": 0, "y": 0, "opacity": 1, "visible": True, "data": dekor},
        {"id": 6, "name": "rintangan_alam", "type": "tilelayer", "width": W, "height": H, "x": 0, "y": 0, "opacity": 1, "visible": True, "data": rintangan},
        {"id": 7, "name": "objek_interaktif", "type": "objectgroup", "draworder": "topdown", "x": 0, "y": 0, "opacity": 1, "visible": True, "objects": obj_interaktif_list},
        {"id": 8, "name": "karakter_npc", "type": "objectgroup", "draworder": "topdown", "x": 0, "y": 0, "opacity": 1, "visible": True, "objects": obj_npc_list},
        {"id": 9, "name": "kanopi_depan", "type": "tilelayer", "width": W, "height": H, "x": 0, "y": 0, "opacity": 1, "visible": True, "data": kanopi},
        {"id": 19, "name": "kanopi_hutan", "type": "tilelayer", "width": W, "height": H, "x": 0, "y": 0, "opacity": 1, "visible": True, "data": kanopi_hutan},
        {"id": 10, "name": "titik_spawn", "type": "objectgroup", "draworder": "topdown", "x": 0, "y": 0, "opacity": 1, "visible": True, "objects": spawn_list},
        {"id": 11, "name": "zona_bicara", "type": "objectgroup", "draworder": "topdown", "x": 0, "y": 0, "opacity": 1, "visible": False, "objects": zona_bicara_list},
        {"id": 12, "name": "zona_area", "type": "objectgroup", "draworder": "topdown", "x": 0, "y": 0, "opacity": 1, "visible": False, "objects": zona_area_list},
        tabrakan_group,
    ]

    tmj_external = {
        "compressionlevel": -1, "height": H, "width": W, "tilewidth": TS, "tileheight": TS,
        "infinite": False, "orientation": "orthogonal", "renderorder": "right-down",
        "tiledversion": "1.10.2", "type": "map", "version": "1.10",
        "nextlayerid": 20, "nextobjectid": oid + 10,
        "tilesets": [
            {"firstgid": 1, "source": "logic_forest_tileset.tsj"},
            {"firstgid": 145, "source": "canopy_forest_512.tsj"},
            {"firstgid": 401, "source": "water_seamless_512.tsj"},
            {"firstgid": 657, "source": "logic_forest_boss.tsj"},
        ],
        "layers": layers,
    }
    with open(os.path.join(MAP_DIR, "logic_forest.tmj"), "w", encoding="utf-8") as f:
        json.dump(tmj_external, f, separators=(",", ":"))

    ts1_emb = dict(ts1); ts1_emb["firstgid"] = 1
    ts3_emb = dict(ts3); ts3_emb["firstgid"] = 145
    ts4_emb = dict(ts4); ts4_emb["firstgid"] = 401
    ts2_emb = dict(ts2); ts2_emb["firstgid"] = 657
    tmj_phaser = dict(tmj_external)
    tmj_phaser["tilesets"] = [ts1_emb, ts3_emb, ts4_emb, ts2_emb]
    with open(os.path.join(MAP_DIR, "logic_forest_phaser.tmj"), "w", encoding="utf-8") as f:
        json.dump(tmj_phaser, f, separators=(",", ":"))

    # Write full synchronized TMX referencing all 4 .tsx files + all layers
    root = ET.Element("map", {
        "version": "1.10", "tiledversion": "1.10.2", "orientation": "orthogonal",
        "renderorder": "right-down", "width": str(W), "height": str(H),
        "tilewidth": str(TS), "tileheight": str(TS), "infinite": "0",
        "nextlayerid": "20", "nextobjectid": str(oid + 10),
    })
    ET.SubElement(root, "tileset", {"firstgid": "1", "source": "logic_forest_tileset.tsx"})
    ET.SubElement(root, "tileset", {"firstgid": "145", "source": "canopy_forest_512.tsx"})
    ET.SubElement(root, "tileset", {"firstgid": "401", "source": "water_seamless_512.tsx"})
    ET.SubElement(root, "tileset", {"firstgid": "657", "source": "logic_forest_boss.tsx"})

    def write_xml_layer(parent, l):
        if l["type"] == "tilelayer":
            le = ET.SubElement(parent, "layer", {"id": str(l["id"]), "name": l["name"], "width": str(W), "height": str(H)})
            de = ET.SubElement(le, "data", {"encoding": "csv"})
            de.text = ",".join(str(v) for v in l["data"])
        elif l["type"] == "objectgroup":
            attrs = {"id": str(l["id"]), "name": l["name"]}
            if not l.get("visible", True):
                attrs["visible"] = "0"
            og = ET.SubElement(parent, "objectgroup", attrs)
            for o in l.get("objects", []):
                oa = {"id": str(o["id"]), "name": o["name"], "x": str(o["x"]), "y": str(o["y"])}
                if o.get("type"):
                    oa["type"] = o["type"]
                if o.get("width"):
                    oa["width"] = str(o["width"])
                if o.get("height"):
                    oa["height"] = str(o["height"])
                oe = ET.SubElement(og, "object", oa)
                if o.get("point"):
                    ET.SubElement(oe, "point")
                if o.get("properties"):
                    pe = ET.SubElement(oe, "properties")
                    for p in o["properties"]:
                        pa = {"name": p["name"], "value": str(p["value"]).lower() if isinstance(p["value"], bool) else str(p["value"])}
                        if p["type"] != "string":
                            pa["type"] = p["type"]
                        ET.SubElement(pe, "property", pa)
        elif l["type"] == "group":
            ge = ET.SubElement(parent, "group", {"id": str(l["id"]), "name": l["name"], "visible": "0" if not l.get("visible", True) else "1"})
            for sub in l.get("layers", []):
                write_xml_layer(ge, sub)

    for l in layers:
        write_xml_layer(root, l)
    ET.ElementTree(root).write(os.path.join(MAP_DIR, "logic_forest.tmx"), encoding="utf-8", xml_declaration=True)

    # Render preview_logic_forest.png & preview_anotasi.png
    ts_im = Image.open(os.path.join(MAP_DIR, "logic_forest_tileset.png")).convert("RGBA")
    can_im = Image.open(os.path.join(MAP_DIR, "canopy_forest_512.png")).convert("RGBA")
    wat_im = Image.open(os.path.join(MAP_DIR, "water_seamless_512.png")).convert("RGBA")
    prev = Image.new("RGBA", (W * TS, H * TS), (16, 24, 32, 255))
    for l in (tanah, jalur, gradasi, air, jembatan, dekor, rintangan, kanopi, kanopi_hutan):
        for y in range(H):
            for x in range(W):
                g = l[idx(x, y)]
                if 1 <= g <= 144:
                    tid = g - 1
                    tx, ty = (tid % 16) * TS, (tid // 16) * TS
                    tile = ts_im.crop((tx, ty, tx + TS, ty + TS))
                    prev.alpha_composite(tile, (x * TS, y * TS))
                elif 145 <= g <= 400:
                    tid = g - 145
                    tx, ty = (tid % 16) * TS, (tid // 16) * TS
                    tile = can_im.crop((tx, ty, tx + TS, ty + TS))
                    prev.alpha_composite(tile, (x * TS, y * TS))
                elif 401 <= g <= 656:
                    tid = g - 401
                    tx, ty = (tid % 16) * TS, (tid // 16) * TS
                    tile = wat_im.crop((tx, ty, tx + TS, ty + TS))
                    prev.alpha_composite(tile, (x * TS, y * TS))
    prev.save(os.path.join(MAP_DIR, "preview_logic_forest.png"), "PNG")

    annot = prev.copy()
    dr = ImageDraw.Draw(annot)
    for n in npcs:
        dr.rectangle([n["x"] * TS, n["y"] * TS, (n["x"] + 1) * TS, (n["y"] + 1) * TS], outline=(56, 189, 248, 255), width=2)
    for it in interactives:
        dr.rectangle([it["x"] * TS, it["y"] * TS, (it["x"] + 1) * TS, (it["y"] + 1) * TS], outline=(250, 204, 21, 255), width=2)
    annot.save(os.path.join(MAP_DIR, "preview_anotasi.png"), "PNG")

    print(f"BFS reachable cells: {len(reachable)}/{W*H}")
    print(f"Unreachable NPCs/Objects: {unreachable}")
    if unreachable:
        raise RuntimeError(f"Unreachable targets: {unreachable}")
    print("build_map.py completed cleanly!")


if __name__ == "__main__":
    build_map()
