"""
CODEQUEST Logic Forest World Map Generator v2
Generates a high-quality pixel art RPG world map 2560x1920
Inspired by classic top-down pixel art RPG (Stardew Valley / Pokemon style)
"""

from PIL import Image, ImageDraw, ImageFilter
import random
import math

random.seed(42)
W, H = 2560, 1920
img = Image.new('RGBA', (W, H), (0, 0, 0, 255))
draw = ImageDraw.Draw(img)

# ============================================================
# COLOR PALETTE - Warm pixel art RPG colors
# ============================================================
GRASS_DARK   = (58, 110, 48)
GRASS_MID    = (76, 140, 60)
GRASS_LIGHT  = (94, 165, 72)
GRASS_BRIGHT = (110, 185, 85)
GRASS_YELLOW = (145, 190, 70)   # sunny patches

DIRT_DARK  = (120, 85, 55)
DIRT_MID   = (148, 108, 70)
DIRT_LIGHT = (175, 135, 90)
DIRT_SAND  = (200, 165, 110)

WATER_DEEP   = (45, 100, 165)
WATER_MID    = (60, 130, 200)
WATER_LIGHT  = (80, 155, 215)
WATER_BRIGHT = (100, 175, 230)
WATER_FOAM   = (170, 220, 255)

PATH_DARK  = (135, 100, 65)
PATH_MID   = (160, 125, 82)
PATH_LIGHT = (188, 150, 100)

STONE_DARK  = (80, 78, 85)
STONE_MID   = (105, 102, 108)
STONE_LIGHT = (135, 132, 140)
STONE_WHITE = (170, 168, 175)

TREE_TRUNK_D = (85, 55, 30)
TREE_TRUNK_M = (110, 72, 42)
TREE_TRUNK_L = (140, 95, 58)

TREE_LEAF_D1 = (28, 80, 28)
TREE_LEAF_M1 = (45, 110, 40)
TREE_LEAF_L1 = (65, 145, 55)
TREE_LEAF_H1 = (85, 170, 68)

TREE_LEAF_D2 = (35, 95, 20)   # deeper forest
TREE_LEAF_M2 = (55, 125, 35)
TREE_LEAF_L2 = (80, 155, 50)

MOSS_DARK  = (40, 90, 30)
MOSS_MID   = (60, 120, 45)

ROOF_RED   = (185, 70, 50)
ROOF_DARK  = (140, 50, 35)
ROOF_BROWN = (140, 85, 50)
ROOF_BDRK  = (100, 60, 35)

WALL_CREAM = (220, 205, 165)
WALL_LIGHT = (235, 220, 180)
WALL_DARK  = (190, 175, 140)

WIN_BLUE   = (120, 170, 220)
WIN_LIGHT  = (165, 205, 240)
WIN_FRAME  = (100, 75, 50)

RUIN_DARK  = (70, 65, 75)
RUIN_MID   = (95, 90, 100)
RUIN_LIGHT = (125, 118, 130)
RUIN_MOSS  = (60, 90, 55)

GLITCH_DARK  = (40, 10, 60)
GLITCH_MID   = (80, 20, 110)
GLITCH_LIGHT = (120, 40, 160)
GLITCH_GLOW  = (180, 80, 220)
GLITCH_PINK  = (220, 100, 240)

MUSHROOM_CAP = (200, 50, 50)
MUSHROOM_DOT = (240, 220, 200)
MUSHROOM_STM = (220, 200, 165)

FLOWER_YELLOW = (240, 210, 60)
FLOWER_WHITE  = (240, 240, 220)
FLOWER_PINK   = (220, 130, 160)
FLOWER_CENTER = (200, 150, 40)

BRIDGE_WOOD   = (160, 118, 72)
BRIDGE_RAIL   = (120, 85, 48)
BRIDGE_PLANK  = (145, 105, 62)

# ============================================================
# HELPER FUNCTIONS
# ============================================================
def px_vary(color, amt=10):
    """Add slight pixel variation to a color."""
    r = max(0, min(255, color[0] + random.randint(-amt, amt)))
    g = max(0, min(255, color[1] + random.randint(-amt, amt)))
    b = max(0, min(255, color[2] + random.randint(-amt, amt)))
    return (r, g, b, 255 if len(color) < 4 else color[3])

def fill_ground(x0, y0, x1, y1, base, vary=8, density=1.0):
    """Fill an area with pixel-varied ground tiles."""
    for yy in range(y0, y1, 2):
        for xx in range(x0, x1, 2):
            if random.random() < density:
                c = px_vary(base, vary)
                draw.rectangle([xx, yy, xx+1, yy+1], fill=c)

def draw_circle_dither(cx, cy, r, inner_col, outer_col, steps=3):
    """Draw a dithered circle with pixel art style."""
    for dy in range(-r, r+1):
        for dx in range(-r, r+1):
            dist = math.sqrt(dx*dx + dy*dy)
            if dist <= r:
                t = dist / r
                # Pixel art dither - snap to steps
                t = round(t * steps) / steps
                c = tuple(int(inner_col[i]*(1-t) + outer_col[i]*t) for i in range(3)) + (255,)
                draw.rectangle([cx+dx, cy+dy, cx+dx+1, cy+dy+1], fill=c)

def draw_tree(cx, cy, size=1.0, variant=0):
    """Draw a pixel art tree (trunk + layered canopy)."""
    # Trunk
    tw = max(4, int(8 * size))
    th = max(8, int(18 * size))
    tx = cx - tw // 2
    ty = cy
    for yy in range(ty, ty+th):
        for xx in range(tx, tx+tw):
            shade = TREE_TRUNK_M if (xx + yy) % 3 != 0 else TREE_TRUNK_D
            if xx == tx + tw - 1:
                shade = TREE_TRUNK_L
            draw.point([xx, yy], fill=shade)

    # Canopy layers
    if variant == 0:
        # Round leafy tree
        cr = int(22 * size)
        cy2 = cy - int(16 * size)
        # Shadow layer
        draw_circle_dither(cx+2, cy2+3, cr, TREE_LEAF_D1, TREE_LEAF_D1)
        # Main canopy
        draw_circle_dither(cx, cy2, cr, TREE_LEAF_L1, TREE_LEAF_D1)
        # Highlight
        draw_circle_dither(cx-3, cy2-3, cr//3, TREE_LEAF_H1, TREE_LEAF_L1)
    elif variant == 1:
        # Dense forest tree
        cr = int(20 * size)
        cy2 = cy - int(14 * size)
        draw_circle_dither(cx+2, cy2+3, cr, TREE_LEAF_D2, TREE_LEAF_D2)
        draw_circle_dither(cx, cy2, cr, TREE_LEAF_M2, TREE_LEAF_D2)
        draw_circle_dither(cx-2, cy2-4, cr//3, TREE_LEAF_L2, TREE_LEAF_M2)
    elif variant == 2:
        # Pine / conifer
        for layer in range(4):
            lw = int((16 - layer * 3) * size)
            lh = int(8 * size)
            ly = cy - int(8 * size) - layer * int(7 * size)
            lc = TREE_LEAF_M1 if layer % 2 == 0 else TREE_LEAF_D1
            lhi = TREE_LEAF_H1 if layer % 2 == 0 else TREE_LEAF_L1
            draw.polygon([
                (cx, ly - lh),
                (cx - lw, ly),
                (cx + lw, ly)
            ], fill=lc)
            draw.polygon([
                (cx - 2, ly - lh),
                (cx - lw + 4, ly),
                (cx - 2, ly)
            ], fill=lhi)

def draw_rock(cx, cy, rw=12, rh=8):
    """Draw a pixel art rock."""
    if rh < 2:
        return
    draw_circle_dither(cx, cy, rw//2, STONE_MID, STONE_DARK)
    # Highlight top-left
    hx = cx - rw // 4
    hy = cy - rh // 3
    if rw // 5 >= 1:
        draw_circle_dither(hx, hy, max(1, rw//5), STONE_WHITE, STONE_LIGHT)

def draw_house(x, y, w=80, h=70, roof_color=ROOF_RED, style=0):
    """Draw a pixel art top-down house."""
    # Wall base
    for yy in range(y, y+h):
        for xx in range(x, x+w):
            shade = WALL_LIGHT if (xx + yy) % 4 < 2 else WALL_CREAM
            if xx == x or xx == x+w-1 or yy == y+h-1:
                shade = WALL_DARK
            draw.point([xx, yy], fill=shade)

    # Roof (top portion of house - in top-down view, roof is a colored band)
    rh = h // 3
    for yy in range(y, y+rh):
        for xx in range(x, x+w):
            shade = ROOF_DARK if yy == y else roof_color
            if xx % 6 < 3:
                shade = tuple(max(0, c-15) for c in shade[:3]) + (255,)
            draw.point([xx, yy], fill=shade)

    # Windows
    wsize = 10
    for wx_off in [w//4 - 5, 3*w//4 - 5]:
        wx = x + wx_off
        wy = y + rh + 8
        for yy in range(wy, wy+wsize):
            for xx in range(wx, wx+wsize):
                c = WIN_LIGHT if (xx + yy) % 2 == 0 else WIN_BLUE
                draw.point([xx, yy], fill=c)
        # Window frame
        draw.rectangle([wx-1, wy-1, wx+wsize, wy+wsize], outline=WIN_FRAME, width=1)

    # Door (centered at bottom)
    dx = x + w//2 - 7
    dy = y + h - 22
    dw, dh = 14, 20
    for yy in range(dy, dy+dh):
        for xx in range(dx, dx+dw):
            shade = (100, 65, 35) if yy < dy+dh-2 else (80, 50, 25)
            draw.point([xx, yy], fill=shade)
    draw.rectangle([dx-1, dy-1, dx+dw, dy+dh], outline=WIN_FRAME, width=1)

    # Chimney (top-right)
    if style == 0:
        chx = x + w - 20
        chy = y - 15
        draw.rectangle([chx, chy, chx+10, y+5], fill=STONE_MID)
        draw.rectangle([chx-1, chy-1, chx+11, chy+5], fill=STONE_LIGHT)

def draw_well(cx, cy):
    """Draw a pixel art well."""
    # Base ring
    draw_circle_dither(cx, cy, 14, STONE_LIGHT, STONE_MID)
    draw_circle_dither(cx, cy, 9, (60, 100, 140), WATER_MID)
    # Posts
    for ox in [-10, 10]:
        draw.rectangle([cx+ox-2, cy-20, cx+ox+2, cy-5], fill=STONE_MID)
    # Beam
    draw.rectangle([cx-12, cy-22, cx+12, cy-18], fill=TREE_TRUNK_M)
    # Rope
    draw.line([cx, cy-18, cx, cy-9], fill=(180, 160, 100), width=1)

def draw_bridge_h(x, y, length=100, width=24):
    """Draw a horizontal wooden bridge."""
    # Planks
    for px in range(x, x+length, 8):
        for py in range(y, y+width):
            c = BRIDGE_WOOD if (px // 8) % 2 == 0 else BRIDGE_PLANK
            if py == y or py == y+width-1:
                c = BRIDGE_RAIL
            draw.point([px + random.randint(0, 7), py], fill=px_vary(c, 5))
    # Rail posts
    for px in range(x, x+length+1, 24):
        draw.rectangle([px-2, y-4, px+2, y+width+4], fill=BRIDGE_RAIL)

def draw_bridge_v(x, y, length=80, width=24):
    """Draw a vertical wooden bridge."""
    for py in range(y, y+length, 8):
        for px in range(x, x+width):
            c = BRIDGE_WOOD if (py // 8) % 2 == 0 else BRIDGE_PLANK
            if px == x or px == x+width-1:
                c = BRIDGE_RAIL
            draw.point([px, py + random.randint(0, 7)], fill=px_vary(c, 5))
    for py in range(y, y+length+1, 24):
        draw.rectangle([x-4, py-2, x+width+4, py+2], fill=BRIDGE_RAIL)

def draw_mushroom(cx, cy, size=1.0):
    """Draw a pixel art mushroom."""
    # Stem
    sw = max(4, int(6 * size))
    sh = max(6, int(10 * size))
    draw.rectangle([cx-sw//2, cy-sh, cx+sw//2, cy], fill=MUSHROOM_STM)
    # Cap
    cr = int(10 * size)
    draw_circle_dither(cx, cy-sh, cr, MUSHROOM_CAP, ROOF_DARK)
    # Dots
    for _ in range(3):
        dx = random.randint(-cr//2, cr//2)
        dy = random.randint(-cr, 0)
        draw.ellipse([cx+dx-2, cy-sh+dy-2, cx+dx+2, cy-sh+dy+2], fill=MUSHROOM_DOT)

def draw_flower(cx, cy, color=FLOWER_YELLOW):
    """Draw a tiny pixel art flower."""
    # Petals
    for angle in [0, 90, 180, 270]:
        rad = math.radians(angle)
        px = int(cx + 3 * math.cos(rad))
        py = int(cy + 3 * math.sin(rad))
        draw.ellipse([px-2, py-2, px+2, py+2], fill=color)
    # Center
    draw.ellipse([cx-2, cy-2, cx+2, cy+2], fill=FLOWER_CENTER)
    # Stem
    draw.line([cx, cy+3, cx, cy+7], fill=GRASS_MID, width=1)

def draw_ruin_wall(x, y, length=80, height=16, horizontal=True):
    """Draw a ruined stone wall segment."""
    if horizontal:
        for xx in range(x, x+length, 12):
            block_w = random.randint(8, 14)
            block_h = random.randint(10, height)
            by = y - block_h + height
            # Main block
            for byy in range(by, by+block_h):
                for bxx in range(xx, min(xx+block_w, x+length)):
                    c = RUIN_MID if (bxx + byy) % 3 != 0 else RUIN_DARK
                    if byy == by: c = RUIN_LIGHT
                    draw.point([bxx, byy], fill=c)
            # Moss on top
            if random.random() > 0.4:
                for mx in range(xx, min(xx+block_w, x+length)):
                    if random.random() > 0.3:
                        draw.point([mx, by], fill=RUIN_MOSS)
    else:
        for yy in range(y, y+length, 12):
            block_h = random.randint(8, 14)
            block_w = random.randint(10, height)
            for byy in range(yy, min(yy+block_h, y+length)):
                for bxx in range(x, x+block_w):
                    c = RUIN_MID if (bxx + byy) % 3 != 0 else RUIN_DARK
                    if bxx == x: c = RUIN_LIGHT
                    draw.point([bxx, byy], fill=c)

def draw_glitch_portal(cx, cy, r=50):
    """Draw the Glitch Dungeon portal."""
    # Outer glow rings
    for ri in range(r, r-15, -3):
        alpha = int(80 + (r - ri) * 10)
        for angle in range(0, 360, 2):
            rad = math.radians(angle)
            px = int(cx + ri * math.cos(rad))
            py = int(cy + ri * math.sin(rad))
            if 0 <= px < W and 0 <= py < H:
                c = GLITCH_GLOW if ri > r-8 else GLITCH_LIGHT
                draw.point([px, py], fill=c)
    # Inner dark void
    draw_circle_dither(cx, cy, r-15, GLITCH_DARK, GLITCH_MID)
    draw_circle_dither(cx, cy, r-25, (10, 5, 20), GLITCH_DARK)
    # Swirl lines
    for i in range(8):
        angle = i * 45 + 20
        rad = math.radians(angle)
        ex = int(cx + (r-18) * math.cos(rad))
        ey = int(cy + (r-18) * math.sin(rad))
        draw.line([cx, cy, ex, ey], fill=GLITCH_PINK, width=2)
    # Center eye
    draw_circle_dither(cx, cy, 8, GLITCH_PINK, GLITCH_GLOW)
    draw_circle_dither(cx, cy, 4, (240, 200, 255), GLITCH_PINK)

def draw_signpost(cx, cy):
    """Draw a pixel art wooden signpost."""
    # Post
    draw.rectangle([cx-2, cy-30, cx+2, cy+5], fill=TREE_TRUNK_M)
    # Sign board
    draw.rectangle([cx-20, cy-40, cx+20, cy-20], fill=DIRT_LIGHT)
    draw.rectangle([cx-20, cy-40, cx+20, cy-40], fill=TREE_TRUNK_D)  # top edge
    draw.rectangle([cx-20, cy-40, cx-20, cy-20], fill=TREE_TRUNK_D)  # left edge

def draw_chest(cx, cy, is_open=False):
    """Draw a pixel art treasure chest."""
    cw, ch = 20, 16
    # Body
    for yy in range(cy, cy+ch):
        for xx in range(cx-cw//2, cx+cw//2):
            shade = (140, 100, 55) if yy < cy + ch//2 else (120, 82, 42)
            draw.point([xx, yy], fill=shade)
    # Lid (slightly lighter)
    for xx in range(cx-cw//2, cx+cw//2):
        for yy in range(cy-5, cy+2):
            draw.point([xx, yy], fill=(160, 118, 65))
    # Latch
    draw.ellipse([cx-3, cy-3, cx+3, cy+3], fill=(210, 170, 60))
    if is_open:
        # Open lid hint (tilted)
        draw.line([cx-cw//2, cy-5, cx-cw//2-5, cy-18], fill=(160, 118, 65), width=2)
        draw.line([cx+cw//2, cy-5, cx+cw//2+5, cy-18], fill=(160, 118, 65), width=2)
        draw.line([cx-cw//2-5, cy-18, cx+cw//2+5, cy-18], fill=(175, 130, 75), width=3)

def draw_crystal(cx, cy, size=20, color=(80, 180, 220)):
    """Draw a glowing crystal."""
    # Crystal facets
    pts = [
        (cx, cy - size),
        (cx + size//2, cy - size//3),
        (cx + size//3, cy + size//2),
        (cx - size//3, cy + size//2),
        (cx - size//2, cy - size//3),
    ]
    draw.polygon(pts, fill=color)
    # Inner highlight
    hpts = [(cx-2, cy-size+4), (cx+4, cy-size//3), (cx+2, cy-size+8)]
    draw.polygon(hpts, fill=tuple(min(255, c+60) for c in color[:3]))
    # Glow dots around
    glow_c = tuple(min(255, c+40) for c in color[:3])
    for angle in range(0, 360, 60):
        rad = math.radians(angle)
        gx = int(cx + (size+4) * math.cos(rad))
        gy = int(cy + (size+4) * math.sin(rad))
        draw.ellipse([gx-2, gy-2, gx+2, gy+2], fill=glow_c)

def draw_fence(x, y, length, horizontal=True):
    """Draw a wooden fence."""
    if horizontal:
        for fx in range(x, x+length, 20):
            draw.rectangle([fx, y-12, fx+3, y+5], fill=TREE_TRUNK_M)  # post
        draw.rectangle([x, y-9, x+length, y-7], fill=TREE_TRUNK_L)   # rail top
        draw.rectangle([x, y-2, x+length, y], fill=TREE_TRUNK_L)     # rail bottom
    else:
        for fy in range(y, y+length, 20):
            draw.rectangle([x-2, fy, x+5, fy+3], fill=TREE_TRUNK_M)
        draw.rectangle([x+1, y, x+3, y+length], fill=TREE_TRUNK_L)

def scatter_flowers(x0, y0, x1, y1, count=20):
    """Scatter flowers in an area."""
    colors = [FLOWER_YELLOW, FLOWER_WHITE, FLOWER_PINK]
    for _ in range(count):
        fx = random.randint(x0, x1)
        fy = random.randint(y0, y1)
        draw_flower(fx, fy, random.choice(colors))

def scatter_mushrooms(x0, y0, x1, y1, count=8):
    """Scatter mushrooms in an area."""
    for _ in range(count):
        mx = random.randint(x0, x1)
        my = random.randint(y0, y1)
        draw_mushroom(mx, my, size=random.uniform(0.6, 1.2))

def scatter_rocks(x0, y0, x1, y1, count=10):
    """Scatter rocks in an area."""
    for _ in range(count):
        rx = random.randint(x0, x1)
        ry = random.randint(y0, y1)
        draw_rock(rx, ry, random.randint(8, 18), random.randint(5, 12))

def draw_tree_cluster(cx, cy, count=5, spread=60):
    """Draw a cluster of trees."""
    for _ in range(count):
        tx = cx + random.randint(-spread, spread)
        ty = cy + random.randint(-spread//2, spread//2)
        size = random.uniform(0.7, 1.3)
        variant = random.choice([0, 0, 1, 2])
        draw_tree(tx, ty, size, variant)

def draw_water_body(pts, deep=WATER_DEEP, mid=WATER_MID, light=WATER_LIGHT):
    """Draw a water body polygon."""
    draw.polygon(pts, fill=mid)
    # Animate ripples via dithered lighter patches
    bbox = [min(p[0] for p in pts), min(p[1] for p in pts),
            max(p[0] for p in pts), max(p[1] for p in pts)]
    for _ in range(80):
        rx = random.randint(bbox[0], bbox[2]-20)
        ry = random.randint(bbox[1], bbox[3]-10)
        rw = random.randint(15, 50)
        rh = max(2, rw//5)
        draw.ellipse([rx, ry, rx+rw, ry+rh], fill=light)
    # Foam edge
    for _ in range(40):
        rx = random.randint(bbox[0]+5, bbox[2]-5)
        ry = random.randint(bbox[1]+5, bbox[3]-5)
        draw.ellipse([rx, ry, rx+8, ry+3], fill=WATER_FOAM)

# ============================================================
# LAYER 0: BASE GROUND
# ============================================================
print("Layer 0: Base ground...")
fill_ground(0, 0, W, H, GRASS_MID, 12)

# Grass texture variation patches
for _ in range(200):
    gx = random.randint(0, W-100)
    gy = random.randint(0, H-100)
    gw = random.randint(40, 150)
    gh = random.randint(30, 100)
    c = random.choice([GRASS_DARK, GRASS_LIGHT, GRASS_BRIGHT, GRASS_YELLOW])
    fill_ground(gx, gy, gx+gw, gy+gh, c, 6, 0.6)

# Grass blades (short vertical strokes)
for _ in range(2000):
    gx = random.randint(0, W-1)
    gy = random.randint(0, H-1)
    c = random.choice([GRASS_BRIGHT, GRASS_LIGHT, GRASS_YELLOW])
    draw.line([gx, gy, gx, gy-random.randint(2, 5)], fill=c, width=1)

# ============================================================
# AREA 1: STARTING VILLAGE (bottom-center)
# Village bounds: x:200-1100, y:1250-1900
# ============================================================
print("Area 1: Village...")
# Village dirt plaza
village_plaza_pts = [
    (350, 1350), (900, 1300), (1050, 1420),
    (980, 1850), (500, 1880), (280, 1750), (300, 1480)
]
draw.polygon(village_plaza_pts, fill=DIRT_MID)
fill_ground(350, 1350, 1000, 1850, DIRT_MID, 8, 0.7)

# Sandy inner plaza
fill_ground(430, 1480, 870, 1750, DIRT_LIGHT, 6, 0.8)

# Main path from south (entrance)
fill_ground(540, 1750, 740, 1920, PATH_MID, 5, 0.9)
fill_ground(540, 1750, 740, 1920, PATH_LIGHT, 3, 0.3)

# Village fence boundary
draw_fence(300, 1860, 650)
draw_fence(730, 1860, 350)

# Well at village center
draw_well(640, 1620)

# House 1 - Left cottage (elder's area)
draw_house(380, 1420, 100, 85, ROOF_RED, 0)
# House 2 - Right shop
draw_house(810, 1430, 95, 80, ROOF_BROWN, 1)
# House 3 - Bottom left house
draw_house(360, 1680, 90, 75, (165, 95, 55), 0)

# Village flowers and details
scatter_flowers(400, 1500, 900, 1800, 35)
scatter_rocks(300, 1300, 1050, 1900, 8)

# Village sign post
draw_signpost(640, 1800)

# Chests near houses
draw_chest(500, 1680)
draw_chest(900, 1600)

# ============================================================
# AREA 2: ERON'S HOUSE (center, north of village)
# Bounds: x:450-850, y:720-1200
# ============================================================
print("Area 2: Eron's House...")
# Clearing
fill_ground(420, 730, 880, 1200, GRASS_LIGHT, 6, 0.8)
fill_ground(460, 760, 840, 1100, DIRT_LIGHT, 4, 0.5)

# Eron's house - bigger, special style
draw_house(530, 760, 120, 100, (100, 60, 180), 0)  # Purple-ish roof for magic feel

# Crystal near Eron's house
draw_crystal(680, 920, 24, (60, 200, 220))

# Small garden
scatter_flowers(450, 820, 820, 1100, 25)
# Path from village to Eron
fill_ground(580, 1200, 720, 1420, PATH_MID, 5, 0.9)

# Fences around Eron's area
draw_fence(450, 1180, 420)
draw_fence(450, 740, 420)

# Trees around Eron's house
draw_tree(430, 800, 1.1, 0)
draw_tree(840, 790, 1.0, 0)
draw_tree(420, 1050, 0.9, 0)
draw_tree(860, 1080, 1.0, 1)

# ============================================================
# AREA 3: LOST DELIVERY ROAD (east of village)  
# Bounds: x:1000-1700, y:1150-1700
# ============================================================
print("Area 3: Lost Delivery Road...")
# Road surface
road_pts = [
    (1050, 1200), (1600, 1200), (1650, 1350),
    (1600, 1680), (1050, 1700), (980, 1550), (990, 1350)
]
draw.polygon(road_pts, fill=DIRT_MID)
fill_ground(1050, 1200, 1620, 1680, DIRT_MID, 8, 0.7)

# Actual road path (worn track)
fill_ground(1100, 1250, 1580, 1650, PATH_MID, 5, 0.6)
# Cart ruts
for ry in range(1250, 1650, 15):
    draw.line([1100, ry, 1580, ry + random.randint(-5, 5)], fill=PATH_DARK, width=2)

# Delivery crates scattered
draw_chest(1250, 1400)
draw_chest(1420, 1350)
draw_chest(1180, 1550)

# Road signs
draw_signpost(1150, 1300)
draw_signpost(1500, 1500)

# Trees bordering road
for tx, ty in [(1050, 1230), (1050, 1480), (1050, 1680),
               (1620, 1250), (1620, 1500), (1620, 1680)]:
    draw_tree(tx, ty, random.uniform(0.9, 1.3), random.randint(0, 1))

scatter_flowers(1100, 1250, 1600, 1650, 20)
scatter_mushrooms(1050, 1200, 1680, 1700, 6)

# ============================================================
# AREA 4: VARIABLE LAKE (east)
# Bounds: x:1700-2560, y:1000-1920
# ============================================================
print("Area 4: Variable Lake...")
# Lake/river system
lake_pts = [
    (1750, 1050), (2100, 1000), (2400, 1100),
    (2500, 1350), (2460, 1700), (2200, 1850),
    (1850, 1900), (1700, 1750), (1680, 1450),
    (1720, 1200)
]
draw_water_body(lake_pts)

# River flowing south
river_pts = [
    (1680, 1420), (1750, 1420),
    (1800, 1900), (1700, 1900)
]
draw.polygon(river_pts, fill=WATER_MID)
for _ in range(20):
    rx = random.randint(1700, 1760)
    ry = random.randint(1420, 1900)
    draw.ellipse([rx, ry, rx+30, ry+8], fill=WATER_LIGHT)

# River banks (sandy shore)
fill_ground(1650, 1380, 1800, 1480, DIRT_SAND, 5, 0.6)
fill_ground(1720, 1850, 1850, 1920, DIRT_SAND, 5, 0.6)

# Wooden bridge crossing the river
draw_bridge_v(1680, 1500, 100, 28)

# Lake shore details
scatter_rocks(1680, 1050, 1760, 1400, 12)
scatter_flowers(1750, 1000, 2500, 1400, 20)

# Water lilies (circles on water)
for _ in range(15):
    lx = random.randint(1800, 2400)
    ly = random.randint(1100, 1750)
    draw.ellipse([lx-8, ly-5, lx+8, ly+5], fill=(50, 160, 90))
    draw.ellipse([lx-5, ly-3, lx+5, ly+3], fill=(220, 70, 100))  # flower

# Trees along lake
for tx, ty in [(1660, 1030), (2500, 1050), (2520, 1600),
               (1660, 1900), (2200, 1920)]:
    draw_tree(tx, ty, random.uniform(0.9, 1.4), 0)

# ============================================================
# AREA 5: CONDITION BRIDGE (center)
# A bridge with gate over a stream
# Bounds: x:1250-1700, y:850-1150
# ============================================================
print("Area 5: Condition Bridge...")
# Small stream
stream_pts = [
    (1250, 950), (1700, 920),
    (1700, 1000), (1250, 1030)
]
draw.polygon(stream_pts, fill=WATER_MID)
for _ in range(15):
    rx = random.randint(1260, 1680)
    ry = random.randint(930, 990)
    draw.ellipse([rx, ry, rx+25, ry+6], fill=WATER_LIGHT)

# Bridge over stream
draw_bridge_h(1350, 940, 180, 60)

# Gate/barrier at bridge entrance
draw.rectangle([1340, 870, 1360, 940], fill=(180, 50, 50))
draw.rectangle([1520, 870, 1540, 940], fill=(180, 50, 50))
draw.rectangle([1340, 900, 1540, 915], fill=(200, 70, 70))  # barrier beam

# Path leading to bridge
fill_ground(1380, 1000, 1500, 1250, PATH_MID, 5, 0.8)
fill_ground(1380, 850, 1500, 950, PATH_MID, 5, 0.8)

# Guard post
draw_house(1210, 870, 70, 60, (130, 100, 60), 1)  # small guard shack

scatter_rocks(1250, 860, 1700, 1140, 8)
scatter_flowers(1270, 870, 1700, 1140, 15)

# ============================================================
# AREA 6: REPEATING WOODS (northwest - dense forest)
# Bounds: x:0-1100, y:0-700
# ============================================================
print("Area 6: Repeating Woods...")
# Darker forest floor
fill_ground(0, 0, 1100, 700, GRASS_DARK, 10, 0.9)
fill_ground(0, 0, 1100, 700, MOSS_DARK, 6, 0.3)

# Dense tree grid with slight variation (the "repeating" motif)
for gx in range(50, 1050, 90):
    for gy in range(50, 680, 85):
        tx = gx + random.randint(-20, 20)
        ty = gy + random.randint(-15, 15)
        size = random.uniform(0.8, 1.4)
        variant = random.choice([1, 1, 2])  # darker forest variants
        draw_tree(tx, ty, size, variant)

# Forest floor details
scatter_mushrooms(0, 0, 1100, 700, 20)
scatter_rocks(0, 0, 1100, 700, 12)
scatter_flowers(0, 0, 1100, 700, 25)

# Worn path through the woods
fill_ground(200, 0, 350, 700, PATH_DARK, 5, 0.7)
fill_ground(200, 0, 350, 700, DIRT_DARK, 3, 0.3)

# Cave/hollow at center of woods
draw_circle_dither(550, 350, 35, (20, 15, 10), STONE_DARK)
draw_circle_dither(550, 350, 25, (10, 8, 5), (20, 15, 10))

# ============================================================
# AREA 7: ANCIENT RUINS (northeast center)
# Bounds: x:1000-2100, y:0-850
# ============================================================
print("Area 7: Ancient Ruins...")
# Stone-covered floor  
fill_ground(1000, 0, 2100, 850, (75, 70, 60), 8, 0.8)
fill_ground(1000, 0, 2100, 850, (90, 85, 72), 5, 0.4)

# Moss patches
for _ in range(30):
    mx = random.randint(1000, 2100)
    my = random.randint(0, 850)
    mw = random.randint(20, 60)
    mh = random.randint(15, 40)
    fill_ground(mx, my, mx+mw, my+mh, RUIN_MOSS, 4, 0.7)

# Ruined temple outline (large floor plate)
ruin_floor_pts = [
    (1200, 150), (1900, 150), (1950, 200),
    (1950, 650), (1900, 700), (1200, 700),
    (1150, 650), (1150, 200)
]
draw.polygon(ruin_floor_pts, fill=(90, 85, 75))
# Floor tile grid
for rx in range(1200, 1950, 48):
    draw.line([rx, 150, rx, 700], fill=(80, 75, 65), width=1)
for ry in range(150, 700, 48):
    draw.line([1200, ry, 1950, ry], fill=(80, 75, 65), width=1)

# Ruin walls
draw_ruin_wall(1200, 200, 700, 24, True)   # top wall
draw_ruin_wall(1200, 680, 700, 24, True)   # bottom wall
draw_ruin_wall(1200, 200, 500, 20, False)  # left wall
draw_ruin_wall(1930, 200, 500, 20, False)  # right wall

# Ruined pillars (collapsed columns)
for px, py in [(1250, 250), (1450, 250), (1650, 250), (1850, 250),
               (1250, 600), (1450, 600), (1650, 600), (1850, 600)]:
    draw_circle_dither(px, py, 18, RUIN_LIGHT, RUIN_DARK)
    draw_circle_dither(px, py, 12, STONE_WHITE, RUIN_LIGHT)
    # Fallen rubble around pillars
    for _ in range(3):
        draw_rock(px + random.randint(-25, 25), py + random.randint(-25, 25), 8, 5)

# Central altar
draw_circle_dither(1550, 420, 40, RUIN_LIGHT, RUIN_MID)
draw_circle_dither(1550, 420, 28, STONE_MID, RUIN_LIGHT)
draw_circle_dither(1550, 420, 15, STONE_LIGHT, STONE_MID)
# Altar crystal
draw_crystal(1550, 390, 22, (200, 180, 60))

# Scattered rubble
scatter_rocks(1000, 0, 2100, 850, 25)
scatter_mushrooms(1000, 0, 2100, 850, 8)

# Trees bordering ruins
for tx, ty in [(1000, 50), (1000, 400), (1000, 750),
               (2100, 50), (2100, 400), (2100, 750)]:
    draw_tree(tx, ty, 1.1, 1)

# ============================================================
# AREA 8: GLITCH DUNGEON (far northeast)
# Bounds: x:2100-2560, y:0-700
# ============================================================
print("Area 8: Glitch Dungeon...")
# Dark corrupted ground
fill_ground(2100, 0, 2560, 700, (30, 15, 45), 8, 0.9)
fill_ground(2100, 0, 2560, 700, (45, 20, 65), 5, 0.4)

# Glitch cracks in the ground
for _ in range(20):
    gx = random.randint(2120, 2540)
    gy = random.randint(10, 690)
    length = random.randint(30, 100)
    angle = random.uniform(0, math.pi)
    ex = int(gx + length * math.cos(angle))
    ey = int(gy + length * math.sin(angle))
    draw.line([gx, gy, ex, ey], fill=GLITCH_LIGHT, width=2)
    draw.line([gx+1, gy, ex+1, ey], fill=GLITCH_GLOW, width=1)

# Glitch crystal formations
for _ in range(12):
    cx = random.randint(2140, 2520)
    cy = random.randint(30, 650)
    draw_crystal(cx, cy, random.randint(12, 25), 
                 (random.randint(80, 160), random.randint(20, 60), random.randint(180, 240)))

# Ruined dark walls bordering dungeon
draw_ruin_wall(2100, 0, 460, 20, False)  # left border
draw_ruin_wall(2100, 20, 460, 16, True)  # top border

# Main portal
draw_glitch_portal(2340, 340, 65)

# Dark trees (dead/corrupted)
for tx, ty in [(2110, 80), (2110, 350), (2110, 620),
               (2500, 80), (2500, 620)]:
    # Dead tree: just trunk + bare branches
    draw.rectangle([tx-4, ty-50, tx+4, ty+10], fill=(40, 30, 20))
    for angle in [30, 60, 120, 150, -30, -60]:
        rad = math.radians(angle)
        ex = int(tx + 25 * math.cos(rad))
        ey = int(ty - 30 + 25 * math.sin(rad))
        draw.line([tx, ty-30, ex, ey], fill=(40, 30, 20), width=2)

# ============================================================
# AREA BORDERS: Forest walls between areas
# ============================================================
print("Forest borders and transitions...")

# North forest (above Repeating Woods, into ruin border)
for tx in range(0, 1200, 85):
    ty = 680 + random.randint(-30, 30)
    draw_tree(tx, ty, random.uniform(0.9, 1.3), 1)

# West forest wall
for ty in range(0, 1920, 100):
    tx = random.randint(0, 60)
    draw_tree(tx, ty, random.uniform(0.8, 1.2), 1)
draw_tree_cluster(80, 300, 5, 60)
draw_tree_cluster(80, 800, 4, 50)
draw_tree_cluster(80, 1300, 5, 55)

# East forest wall  
for ty in range(0, 1200, 90):
    tx = random.randint(2500, 2550)
    if tx < W-5:
        draw_tree(tx, ty, random.uniform(0.8, 1.1), 1)

# South border
for tx in range(0, 400, 90):
    ty = random.randint(1900, 1920)
    if ty < H-5:
        draw_tree(tx, ty, random.uniform(0.8, 1.0), 0)
for tx in range(750, 1150, 90):
    ty = random.randint(1900, 1920)
    if ty < H-5:
        draw_tree(tx, ty, random.uniform(0.8, 1.0), 0)

# Forest clusters between village and delivery road
draw_tree_cluster(1130, 1400, 6, 50)
draw_tree_cluster(1130, 1700, 5, 45)

# Forest clusters between lake area and ruins
draw_tree_cluster(2080, 500, 5, 55)
draw_tree_cluster(2080, 900, 5, 50)
draw_tree_cluster(2080, 1400, 6, 55)

# Forest between Eron/Village and Repeating Woods
draw_tree_cluster(600, 700, 4, 50)
draw_tree_cluster(300, 750, 5, 55)
draw_tree_cluster(900, 650, 4, 50)

# ============================================================
# PATHS CONNECTING ALL AREAS
# ============================================================
print("Connecting paths...")

# Village north path to Eron
fill_ground(585, 1240, 700, 1430, PATH_MID, 4, 0.9)
fill_ground(585, 1240, 700, 1430, PATH_LIGHT, 3, 0.2)

# Eron to Condition Bridge (east path)
fill_ground(760, 950, 1380, 1050, PATH_MID, 4, 0.8)

# Condition Bridge north to Ruins
fill_ground(1380, 700, 1500, 870, PATH_MID, 4, 0.8)

# Delivery road east to Variable Lake
fill_ground(1620, 1380, 1760, 1500, PATH_DARK, 4, 0.8)

# Ruins west to Repeating Woods
fill_ground(1000, 350, 1200, 450, PATH_DARK, 4, 0.7)
fill_ground(100, 350, 1000, 400, (75, 60, 45), 4, 0.6)

# Village east to Delivery Road
fill_ground(1000, 1500, 1120, 1600, PATH_MID, 4, 0.9)

# ============================================================
# FINAL DETAILS & POLISH
# ============================================================
print("Final details...")

# Global mushroom scatter
scatter_mushrooms(0, 700, 1200, 1300, 10)
scatter_mushrooms(1200, 700, 2100, 1300, 8)

# Global flower scatter (avoid water/dungeon areas)
scatter_flowers(0, 700, 1600, 1250, 30)
scatter_flowers(0, 0, 1100, 700, 20)

# Rock clusters in transition zones
scatter_rocks(600, 680, 1100, 780, 8)
scatter_rocks(1200, 820, 1700, 900, 6)

# Area markers / subtle glow spots for major NPCs
for cx, cy, col in [
    (640, 1620, (255, 240, 100)),  # village well
    (640, 920, (100, 220, 255)),   # Eron's area
    (1380, 970, (200, 150, 255)),  # Condition Bridge
    (1550, 420, (220, 200, 80)),   # Ruins altar
]:
    for gi in range(3):
        gr = 20 + gi * 10
        glow_col = tuple(min(255, int(c * (0.4 - gi*0.1))) for c in col[:3])
        for angle in range(0, 360, 10):
            rad = math.radians(angle)
            gx = int(cx + gr * math.cos(rad))
            gy = int(cy + gr * math.sin(rad))
            if 0 <= gx < W and 0 <= gy < H:
                existing = img.getpixel((gx, gy))
                blended = tuple(min(255, existing[i] + glow_col[i]) for i in range(3)) + (255,)
                img.putpixel((gx, gy), blended)

# Save!
print("Saving world map...")
img.save('d:/CODEQUEST/frontend/public/assets/maps/logic_forest_world.png', 'PNG')
print(f"Done! World map saved: {W}x{H}px")
print("Areas covered:")
print("  - Starting Village (south-center)")
print("  - Eron's House (center)")
print("  - Lost Delivery Road (east of village)")
print("  - Variable Lake (far east)")
print("  - Condition Bridge (center-north)")
print("  - Repeating Woods (northwest)")
print("  - Ancient Ruins (northeast center)")
print("  - Glitch Dungeon (far northeast)")
