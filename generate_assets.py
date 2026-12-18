import argparse
import base64
import io
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from PIL import Image

PROJECT_ROOT = r"d:\CODEQUEST"
ASSETS_DIR = os.path.join(PROJECT_ROOT, "assets_baru")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

STYLE_PREFIX = (
    "16-bit fantasy RPG pixel art, top-down view, soft cel shading, "
    "clean dark-teal outline, limited palette, glowing cyan and purple rune accents, "
    "no text, transparent background"
)

TILE_PREFIX = (
    "flat 2D top-down pixel art seamless ground texture filling entire 32x32 frame, "
    "pure ground surface only, no trees, no walls, no buildings, no objects, no border, "
    "no text, 16-bit RPG tileable floor"
)

def load_api_key():
    for candidate in [
        os.path.join(PROJECT_ROOT, ".env"),
        os.path.join(PROJECT_ROOT, "frontend", ".env"),
        os.path.join(PROJECT_ROOT, "backend", ".env"),
    ]:
        if os.path.exists(candidate):
            with open(candidate, "r", encoding="utf-8", errors="ignore") as f:
                for line in f:
                    s = line.strip()
                    if s.startswith("PIXELLAB_API_KEY="):
                        val = s.split("=", 1)[1].strip().strip('"').strip("'")
                        if val:
                            return val
    raise RuntimeError("PIXELLAB_API_KEY tidak ditemukan di file .env")

def api_request(method, path, api_key, payload=None):
    url = f"https://api.pixellab.ai/v2{path}"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="ignore")
        raise RuntimeError(f"HTTP {e.code} on {path}: {body}")

def get_balance(api_key):
    return api_request("GET", "/balance", api_key)

def remaining_generations(bal):
    sub = bal.get("subscription", {})
    return float(sub.get("generations", 0.0))

def load_manifest():
    os.makedirs(ASSETS_DIR, exist_ok=True)
    for sub in ("npc", "objek", "tile", "boss"):
        os.makedirs(os.path.join(ASSETS_DIR, sub), exist_ok=True)
    if os.path.exists(MANIFEST_PATH):
        with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"assets": {}, "batches": []}

def save_manifest(manifest):
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)

def encode_image_b64(path):
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode("ascii")

def check_image_quality(path, expect_transparent=True):
    im = Image.open(path).convert("RGBA")
    w, h = im.size
    alpha = im.getchannel("A")
    extrema = alpha.getextrema()
    transparent_pixels = sum(1 for a in alpha.getdata() if a == 0)
    opaque_pixels = (w * h) - transparent_pixels
    if expect_transparent and transparent_pixels == 0:
        return False, "background tidak transparan (0 pixel transparan)"
    if opaque_pixels < 16:
        return False, "gambar hampir kosong"
    return True, f"ok ({w}x{h}, opaque={opaque_pixels}, transparent={transparent_pixels})"

# Asset catalog organized by batch
BATCHES = {
    0: [
        {
            "id": "npc_ranger",
            "folder": "npc",
            "filename": "ranger.png",
            "width": 32,
            "height": 32,
            "seed": 42001,
            "view": "low top-down",
            "direction": "south",
            "outline": "single color outline",
            "shading": "medium shading",
            "no_background": True,
            "prompt": f"{STYLE_PREFIX}, young forest ranger, green hooded cloak, leather satchel, wooden bow, small glowing code-glyph pin, front-facing RPG character sprite",
        }
    ],
    1: [
        {
            "id": "boss_raja_bug",
            "folder": "boss",
            "filename": "raja_bug.png",
            "width": 64,
            "height": 64,
            "seed": 42101,
            "view": "low top-down",
            "direction": "south",
            "outline": "single color outline",
            "shading": "detailed shading",
            "no_background": True,
            "prompt": f"{STYLE_PREFIX}, giant purple beetle king boss, cracked golden crown, glowing red eyes, spiked shell with red error glyphs, four insect arms, dark obsidian aura, front-facing RPG boss",
        },
        {
            "id": "npc_pip",
            "folder": "npc",
            "filename": "pip.png",
            "width": 32,
            "height": 32,
            "seed": 42102,
            "view": "low top-down",
            "direction": "south",
            "outline": "single color outline",
            "shading": "medium shading",
            "no_background": True,
            "use_style_ref": True,
            "prompt": f"{STYLE_PREFIX}, tiny friendly ladybug-like robot, cracked antenna, one glowing yellow eye, patchwork metal plating, cute front-facing RPG companion sprite",
        },
        {
            "id": "npc_bibi_syntax",
            "folder": "npc",
            "filename": "bibi_syntax.png",
            "width": 32,
            "height": 32,
            "seed": 42103,
            "view": "low top-down",
            "direction": "south",
            "outline": "single color outline",
            "shading": "medium shading",
            "no_background": True,
            "use_style_ref": True,
            "prompt": f"{STYLE_PREFIX}, elderly forest witch, pointed hat decorated with glowing brackets and semicolons, round glasses, holding green cauldron cane, front-facing RPG character sprite",
        },
        {
            "id": "npc_kurir_array",
            "folder": "npc",
            "filename": "kurir_array.png",
            "width": 32,
            "height": 32,
            "seed": 42104,
            "view": "low top-down",
            "direction": "south",
            "outline": "single color outline",
            "shading": "medium shading",
            "no_background": True,
            "use_style_ref": True,
            "prompt": f"{STYLE_PREFIX}, cute squirrel courier, satchel bag with numbered scroll slots in a row, blue scarf, front-facing RPG character sprite",
        },
    ],
    2: [
        {
            "id": "npc_penjaga_batu",
            "folder": "npc",
            "filename": "penjaga_batu.png",
            "width": 32,
            "height": 32,
            "seed": 42201,
            "view": "low top-down",
            "direction": "south",
            "outline": "single color outline",
            "shading": "medium shading",
            "no_background": True,
            "use_style_ref": True,
            "prompt": f"{STYLE_PREFIX}, small mossy stone golem guardian, glowing blue eyes, step-like block body, tiny flowers on head, front-facing RPG character sprite",
        },
        {
            "id": "npc_kapten_loop",
            "folder": "npc",
            "filename": "kapten_loop.png",
            "width": 32,
            "height": 32,
            "seed": 42202,
            "view": "low top-down",
            "direction": "south",
            "outline": "single color outline",
            "shading": "medium shading",
            "no_background": True,
            "use_style_ref": True,
            "prompt": f"{STYLE_PREFIX}, armored captain, round steel helmet with red plume, circular arrow emblem on shield, rope looped on belt, front-facing RPG character sprite",
        },
        {
            "id": "npc_kiko",
            "folder": "npc",
            "filename": "kiko.png",
            "width": 32,
            "height": 32,
            "seed": 42203,
            "view": "low top-down",
            "direction": "south",
            "outline": "single color outline",
            "shading": "medium shading",
            "no_background": True,
            "use_style_ref": True,
            "prompt": f"{STYLE_PREFIX}, cute orange two-tailed fox spirit with a tiny scroll tied on its back, front-facing RPG creature sprite",
        },
        {
            "id": "npc_zeph",
            "folder": "npc",
            "filename": "zeph.png",
            "width": 32,
            "height": 32,
            "seed": 42204,
            "view": "low top-down",
            "direction": "south",
            "outline": "single color outline",
            "shading": "medium shading",
            "no_background": True,
            "use_style_ref": True,
            "prompt": f"{STYLE_PREFIX}, floating pixie wisp, translucent dragonfly wings, glowing teal body, trailing sparkles, front-facing RPG sprite",
        },
    ],
    3: [
        {"id": "obj_papan", "folder": "objek", "filename": "papan_petunjuk.png", "width": 32, "height": 32, "seed": 42301, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, wooden signpost with parchment board and small blue rune lantern"},
        {"id": "obj_peti_tutup", "folder": "objek", "filename": "peti_tertutup.png", "width": 32, "height": 32, "seed": 42302, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, closed wooden treasure chest with golden bands and glowing cyan lock rune"},
        {"id": "obj_buku_variabel", "folder": "objek", "filename": "buku_variabel.png", "width": 32, "height": 32, "seed": 42303, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, floating open blue spellbook with glowing box symbols"},
        {"id": "obj_gulungan_loop", "folder": "objek", "filename": "gulungan_perulangan.png", "width": 32, "height": 32, "seed": 42304, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, rolled ancient parchment scroll with glowing yellow circular-arrow rune"},
        {"id": "obj_kristal_logika", "folder": "objek", "filename": "kristal_logika.png", "width": 32, "height": 32, "seed": 42305, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, floating yellow-white faceted magic crystal with sparkles"},
        {"id": "obj_portal", "folder": "objek", "filename": "portal_kembali.png", "width": 64, "height": 64, "seed": 42306, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, swirling purple magic portal inside a mossy rune stone arch"},
        {"id": "obj_api_unggun", "folder": "objek", "filename": "api_unggun.png", "width": 32, "height": 32, "seed": 42307, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, cozy stone-ringed campfire with glowing orange flames and crossed logs"},
        {"id": "obj_tenda", "folder": "objek", "filename": "tenda_penjelajah.png", "width": 64, "height": 64, "seed": 42308, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, red and white striped explorer canvas tent with wooden pegs"},
        {"id": "obj_lentera", "folder": "objek", "filename": "lentera_rune.png", "width": 32, "height": 32, "seed": 42309, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, wooden post lantern glowing with teal rune light"},
        {"id": "obj_pohon_kode", "folder": "objek", "filename": "pohon_kode.png", "width": 64, "height": 64, "seed": 42310, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, mystical fantasy tree with glowing cyan binary-like leaves and gnarled bark"},
        {"id": "obj_altar_rune", "folder": "objek", "filename": "altar_rune.png", "width": 64, "height": 64, "seed": 42311, "view": "high top-down", "outline": "single color outline", "shading": "medium shading", "no_background": True, "prompt": f"{STYLE_PREFIX}, mossy ancient stone altar pedestal with glowing cyan rune circle"},
    ],
    4: [
        {"id": "tile_rumput", "folder": "tile", "filename": "rumput_hutan.png", "width": 32, "height": 32, "seed": 42501, "view": "high top-down", "outline": "lineless", "shading": "flat shading", "no_background": False, "prompt": f"{TILE_PREFIX}, uniform lush green grass blades texture"},
        {"id": "tile_kristal", "folder": "tile", "filename": "tanah_kristal.png", "width": 32, "height": 32, "seed": 42502, "view": "high top-down", "outline": "lineless", "shading": "flat shading", "no_background": False, "prompt": f"{TILE_PREFIX}, uniform dark violet crystal soil with tiny cyan crystal dust"},
        {"id": "tile_reruntuhan", "folder": "tile", "filename": "lantai_reruntuhan.png", "width": 32, "height": 32, "seed": 42503, "view": "high top-down", "outline": "lineless", "shading": "flat shading", "no_background": False, "prompt": f"{TILE_PREFIX}, flat grey stone paver floor with subtle green moss in cracks"},
        {"id": "tile_arena", "folder": "tile", "filename": "lantai_arena_obsidian.png", "width": 32, "height": 32, "seed": 42504, "view": "high top-down", "outline": "lineless", "shading": "flat shading", "no_background": False, "prompt": f"{TILE_PREFIX}, flat dark obsidian stone floor with faint red rune lines"},
        {"id": "tile_jalan", "folder": "tile", "filename": "jalan_hutan_rune.png", "width": 32, "height": 32, "seed": 42505, "view": "high top-down", "outline": "lineless", "shading": "flat shading", "no_background": False, "prompt": f"{TILE_PREFIX}, uniform warm brown packed dirt path with tiny cyan pebbles"},
    ],
}

def run_batch(batch_num, force=False):
    if batch_num not in BATCHES:
        raise ValueError(f"Batch {batch_num} tidak dikenal.")
    api_key = load_api_key()
    manifest = load_manifest()

    bal_before = get_balance(api_key)
    rem_before = remaining_generations(bal_before)
    print(f"[Balance Before Batch {batch_num}] remaining_generations={rem_before}")

    items = BATCHES[batch_num]
    generated_count = 0
    consecutive_defects = 0
    style_ref_path = os.path.join(ASSETS_DIR, "npc", "ranger.png")

    for item in items:
        out_path = os.path.join(ASSETS_DIR, item["folder"], item["filename"])
        existing = manifest["assets"].get(item["id"])
        if not force and existing and existing.get("status") == "ok" and os.path.exists(out_path):
            print(f"[SKIP] {item['id']} sudah ada ({out_path})")
            continue

        payload = {
            "description": item["prompt"],
            "image_size": {"width": item["width"], "height": item["height"]},
            "view": item["view"],
            "outline": item["outline"],
            "shading": item["shading"],
            "no_background": item["no_background"],
            "seed": item["seed"],
        }
        if item.get("direction"):
            payload["direction"] = item["direction"]
        if item.get("use_style_ref") and os.path.exists(style_ref_path):
            payload["color_image"] = {
                "type": "base64",
                "base64": encode_image_b64(style_ref_path),
            }

        resp = api_request("POST", "/create-image-pixflux", api_key, payload)
        generated_count += 1
        img_b64 = resp["image"]["base64"]
        if "," in img_b64:
            img_b64 = img_b64.split(",", 1)[1]
        with open(out_path, "wb") as f:
            f.write(base64.b64decode(img_b64))

        ok, note = check_image_quality(out_path, expect_transparent=item["no_background"])
        if not ok:
            consecutive_defects += 1
        else:
            consecutive_defects = 0

        manifest["assets"][item["id"]] = {
            "id": item["id"],
            "batch": batch_num,
            "path": os.path.relpath(out_path, PROJECT_ROOT),
            "width": item["width"],
            "height": item["height"],
            "seed": item["seed"],
            "prompt": item["prompt"],
            "status": "ok" if ok else "defect",
            "quality_note": note,
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }
        save_manifest(manifest)
        print(f"[{'OK' if ok else 'DEFECT'}] {item['id']} -> {out_path} ({note})")

        if consecutive_defects >= 3:
            print("[STOP] 3 aset berturut-turut cacat! Berhenti sesuai aturan.")
            return False

    bal_after = get_balance(api_key)
    rem_after = remaining_generations(bal_after)
    spent = rem_before - rem_after
    print(f"[Balance After Batch {batch_num}] remaining_generations={rem_after} (terpakai={spent}, expected={generated_count})")

    manifest["batches"].append({
        "batch": batch_num,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "generated": generated_count,
        "balance_before": rem_before,
        "balance_after": rem_after,
        "spent": spent,
    })
    save_manifest(manifest)

    if generated_count > 0 and abs(spent - generated_count) > 0.01:
        print(f"[STOP] Pengurangan saldo ({spent}) tidak sesuai jumlah generate ({generated_count})!")
        return False
    return True

def make_local_chest_variants():
    src = os.path.join(ASSETS_DIR, "objek", "peti_tertutup.png")
    if not os.path.exists(src):
        print("[SKIP] peti_tertutup.png belum ada")
        return
    im = Image.open(src).convert("RGBA")
    w, h = im.size

    # 1. peti_terbuka.png: lift top lid & add natural golden glow + coins inside
    opened = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px_src = im.load()
    px_op = opened.load()
    split_y = h // 2
    for y in range(h):
        for x in range(w):
            if y < split_y:
                ny = max(0, y - 3)
                px_op[x, ny] = px_src[x, y]
            else:
                px_op[x, y] = px_src[x, y]
    for y in range(split_y - 2, split_y + 2):
        for x in range(9, w - 9):
            if px_op[x, y][3] == 0 or y == split_y - 1:
                px_op[x, y] = (255, 224, 96, 255) if (x + y) % 2 == 0 else (245, 158, 11, 255)
    open_path = os.path.join(ASSETS_DIR, "objek", "peti_terbuka.png")
    opened.save(open_path, "PNG")

    # 2. peti_boss_terkunci.png: obsidian recolor + red rune lock
    boss_chest = im.copy()
    px_bc = boss_chest.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px_bc[x, y]
            if a == 0:
                continue
            if b > r + 25 and g > 120:
                px_bc[x, y] = (239, 68, 68, a)  # cyan rune -> red error rune
            else:
                lum = int(0.299 * r + 0.587 * g + 0.114 * b)
                px_bc[x, y] = (max(12, lum // 3 + 18), max(10, lum // 4), max(18, lum // 2 + 24), a)
    boss_path = os.path.join(ASSETS_DIR, "objek", "peti_boss_terkunci.png")
    boss_chest.save(boss_path, "PNG")
    print(f"[LOCAL] Saved {open_path} & {boss_path}")

def build_preview_sheet(out_path):
    from PIL import ImageDraw
    manifest = load_manifest()
    entries = list(manifest["assets"].values())
    # Include local chests if present
    for extra in [("peti_terbuka", "objek/peti_terbuka.png"), ("peti_boss_terkunci", "objek/peti_boss_terkunci.png")]:
        full = os.path.join(ASSETS_DIR, extra[1])
        if os.path.exists(full):
            entries.append({"id": extra[0], "path": os.path.join("assets_baru", extra[1]), "status": "local"})

    cols = 6
    cell_w, cell_h = 128, 128
    rows = max(1, (len(entries) + cols - 1) // cols)
    sheet = Image.new("RGBA", (cols * cell_w, rows * cell_h), (18, 24, 38, 255))
    draw = ImageDraw.Draw(sheet)

    for idx, entry in enumerate(entries):
        r, c = divmod(idx, cols)
        x0, y0 = c * cell_w, r * cell_h
        draw.rectangle([x0 + 2, y0 + 2, x0 + cell_w - 3, y0 + cell_h - 3], outline=(51, 65, 85, 255))
        img_path = os.path.join(PROJECT_ROOT, entry["path"])
        if os.path.exists(img_path):
            sp = Image.open(img_path).convert("RGBA")
            scale = 2 if max(sp.size) <= 32 else 1
            sp_z = sp.resize((sp.size[0] * scale, sp.size[1] * scale), Image.Resampling.NEAREST)
            sx = x0 + (cell_w - sp_z.size[0]) // 2
            sy = y0 + (cell_h - 22 - sp_z.size[1]) // 2
            sheet.alpha_composite(sp_z, (sx, sy))
        label = entry["id"][:16]
        color = (110, 231, 183, 255) if entry.get("status") in ("ok", "local") else (251, 113, 133, 255)
        draw.text((x0 + 8, y0 + cell_h - 18), label, fill=color)

    sheet.save(out_path, "PNG")
    print(f"[PREVIEW] Saved contact sheet: {out_path} ({len(entries)} items)")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--batch", type=int, nargs="+")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--local-chests", action="store_true")
    parser.add_argument("--preview", type=str)
    args = parser.parse_args()
    if args.batch:
        for b in args.batch:
            ok = run_batch(b, force=args.force)
            if not ok:
                sys.exit(1)
    if args.local_chests:
        make_local_chest_variants()
    if args.preview:
        build_preview_sheet(args.preview)
