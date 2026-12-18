# Dokumentasi Map Baru: Logic Forest (`logic_forest_deep.tmj`)

- **Dimensi Map**: `64 × 48` tile (`2048 × 1536 px`), `tilewidth = 32`, `tileheight = 32`.
- **File Tiled**: `frontend/public/assets/maps/logic_forest_deep.tmj`
- **Scene Phaser**: `frontend/src/game/scenes/LogicForestDeepScene.js`

---

## 1. Struktur Layer Baru (Urutan Bawah ke Atas)

| No | Nama Layer | Tipe | Fungsi |
|---|---|---|---|
| 1 | `forest_floor` | `tilelayer` | Dasar rumput hutan berlapis dan lantai lebih gelap di area Boss Sanctum |
| 2 | `river_waters` | `tilelayer` | Sungai Kristal berbelok dari Utara ke Selatan (`x = 25..31`), terputus di `y = 22..24` untuk jembatan |
| 3 | `main_roads` | `tilelayer` | Jalan utama selebar 3 tile yang menghubungkan seluruh 6 area + papan jembatan kayu + pelataran batu Reruntuhan Kuno |
| 4 | `flora_accents` | `tilelayer` | Detail bunga, kerikil, dan lumut lantai di luar jalur utama |
| 5 | `world_props` | `objectgroup` | Bangunan, menara pengawas, tenda/lapak, reruntuhan, pohon hias/kristal/sakura, batu, kayu tumbang, jamur, dan lilypad (memiliki properti `texture`, `scale`, `solid`, `solidW`, `solidH`) |
| 6 | `quest_interactables` | `objectgroup` | Objek interaktif pemain: portal kembali, papan petunjuk, kristal quest, peti hadiah |
| 7 | `npc_actors` | `objectgroup` | Titik koordinat penempatan NPC |
| 8 | `player_entry` | `objectgroup` | Titik masuk pemain (`hero_arrival`) |
| 9 | `blocked_bounds` | `objectgroup` | Batas keliling dunia dan blok air Sungai Kristal (menyisakan celah jembatan `y = 22..24`) |

---

## 2. Titik Spawn & Objek Interaktif

- **Titik Spawn Pemain (`player_entry`)**:
  - `hero_arrival`: `(192, 768)` — tepat di sebelah timur Gerbang Masuk Barat.
- **Objek Interaktif (`quest_interactables`)**:
  - `return_village` (`portal`): `(88, 768)` — kembali ke Starter Village.
  - `sign_entrance` (`signpost`): `(256, 700)` — papan petunjuk awal menuju Kamp & Jembatan Timur.
  - `sign_crossroads` (`signpost`): `(1100, 690)` — papan persimpangan menuju Hutan Kristal, Reruntuhan Kuno, dan Arena Boss.
  - `crystal_lake_deep` (`crystal`): `(1560, 390)` — Kristal Energi Utama di Hutan Kristal.
  - `chest_deep_1` (`chest`): `(1840, 1300)` — Peti Hadiah Sanctum (`+200 XP`).

---

## 3. Lokasi NPC & Area

| NPC | Peran / Quest | Area | Koordinat `(x, y)` |
|---|---|---|---|
| **Ranger Rowan** | Pemandu Hutan | Gerbang Masuk Barat | `(300, 820)` |
| **Nova the Engineer** | Quest `#13` (Code Maze) & `#14` (Parsons Puzzle) | Kamp Penjelajah (Barat Laut) | `(485, 415)` |
| **Lyra the Botanist** | Quest `#15` (Array Filter) & `#17` (Loop Sum) | Hutan Kristal (Timur Laut) | `(1420, 420)` |
| **Eron the Codekeeper** | Quest `#16` (Bug Hunter) | Reruntuhan Kuno (Selatan Tengah) | `(1340, 1020)` |
| **Sovereign of Loops** | Quest `#18` (Boss Battle 3 Fase) | Sovereign Sanctum / Arena Boss (Tenggara) | `(1700, 1190)` |
