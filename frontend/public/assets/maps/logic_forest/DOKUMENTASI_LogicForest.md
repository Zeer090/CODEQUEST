# Logic Forest - Dokumentasi Map CODEQUEST

Map RPG 2D top-down pixel art, **64 x 44 tile (2048 x 1408 px), tile 32 x 32 px**. Dibuat dari nol (tileset, layer, dan tata letak baru).
Koordinat `(x, y)` di bawah ini adalah **koordinat tile** (mulai dari 0 di kiri atas). Piksel = tile x 32.

## File
| File | Fungsi |
|---|---|
| `logic_forest.tmx` | Map utama, buka langsung di Tiled |
| `logic_forest.tmj` | Versi JSON (untuk Phaser/engine web) |
| `logic_forest_tileset.tsx/.tsj/.png` | Tileset 32x32 (80 tile) |
| `logic_forest_boss.tsx/.tsj/.png` | Tileset boss 64x64 |
| `preview_logic_forest.png`, `preview_anotasi.png` | Gambar pratinjau (anotasi: area, collision merah, NPC, spawn) |

Buka `logic_forest.tmx` dengan semua file tetap satu folder agar tileset terbaca.

## Alur & Area
Jalan utama (lebar 3 tile) menghubungkan: **Gerbang Masuk -> Kamp -> Jembatan -> Reruntuhan -> Hutan Kristal -> Arena Boss**. Ada jalur samping opsional dari kamp ke Hutan Terang (peti rahasia).

| Area | Rentang tile | Ciri visual | Topik pemrograman |
|---|---|---|---|
| Gerbang Masuk | x1-11, y28-42 | rumput hijau, plaza batu, gerbang kayu, lentera | Pengenalan / urutan |
| Kamp Penjelajah | x12-25, y28-41 | tanah padat, tenda merah, api unggun, tong | Variabel |
| Sungai & Danau | x26-32 (+ danau x23-35, y16-30) | air biru, pasir tepi, jembatan kayu (x26-32, y34-36) | Urutan (sequence) |
| Reruntuhan Kuno | x33-47, y28-41 | lantai batu berlumut, pilar, altar rune cyan | Perulangan (loop) |
| Hutan Kristal | elips pusat (49,17) | tanah ungu berkilau, pohon & kristal bercahaya, jamur biru | Kondisi (if/else) |
| Arena Boss | x41-59, y1-10 | lantai obsidian, rune merah, dinding gelap | Fungsi & debugging |
| Hutan Terang | x1-25, y1-27 | hutan hijau lebat, jamur merah, bunga, jalur rahasia | Opsional |

## Struktur layer (urutan dari bawah ke atas)
| Layer | Tipe | Fungsi |
|---|---|---|
| `tanah_biom` | Tile | Tanah dasar per biom (rumput, lantai hutan, tanah kamp, lantai reruntuhan, tanah kristal, lantai arena) + pasir tepi air |
| `jalur_utama` | Tile | Jalan utama, jalur samping, plaza gerbang (tanah/batu/kristal/obsidian sesuai area) |
| `perairan` | Tile | Sungai dan danau (air dangkal/dalam) |
| `jembatan` | Tile | Jembatan kayu 3 tile lebar di atas sungai |
| `dekor_lantai` | Tile | Hiasan tanpa collision: bunga, jamur, rumput, batu kecil, rune lantai |
| `rintangan_alam` | Tile | Hiasan padat: batang pohon, semak, batu besar, kristal, lentera, tenda, pilar, dinding, altar |
| `objek_interaktif` | Objek | Papan petunjuk, peti hadiah, objek quest, portal, trigger |
| `karakter_npc` | Objek | Ranger, Nova, Eron, Lyra, Raja Bug (boss) |
| `kanopi_depan` | Tile | Tajuk pohon dan balok gerbang, digambar **di atas** karakter |
| `titik_spawn` | Objek (point) | Spawn pemain dan checkpoint |
| `zona_bicara` | Objek (rect, tersembunyi) | Area 3x3 tile di sekitar NPC untuk memicu dialog |
| `zona_area` | Objek (rect, tersembunyi) | Batas tiap area + properti musik dan topik |
| grup `tabrakan` | Group (tersembunyi) | 6 layer objek persegi untuk collision |

Tips Tiled: layer `zona_bicara`, `zona_area`, dan grup `tabrakan` disembunyikan secara default. Klik ikon mata untuk menampilkannya.

## Collision
Grup `tabrakan` berisi persegi (rect) yang sudah digabung agar ringan, kelas objek `Tabrakan`, properti `jenis`:
- `tabrakan_air`: 283 tile menjadi 16 persegi
- `tabrakan_alam`: 339 tile menjadi 252 persegi
- `tabrakan_bangunan`: 126 tile menjadi 54 persegi
- `tabrakan_interaksi`: 13 tile menjadi 13 persegi
- `tabrakan_karakter`: 8 tile menjadi 5 persegi
- `tabrakan_batas`: 202 tile menjadi 6 persegi

Isi tiap layer: air (sungai/danau kecuali jembatan), alam (pohon, semak, batu, kristal), bangunan (gerbang, tenda, pilar, dinding, lentera, altar), interaksi (papan, peti), karakter (NPC dan boss), batas (pagar tepi peta).
Tile padat juga punya properti `solid = true` di tileset, jika engine Anda lebih suka collision berbasis tile.

**Jalan utama bebas hambatan:** semua sel jalan, jembatan, titik dekat NPC, peti, papan, dan objek quest sudah diverifikasi bisa dijangkau dari spawn pemain (pencarian jalur BFS). Dekorasi acak tidak pernah ditempatkan di jalan atau di tepi jalan untuk pohon.

## Titik spawn (layer `titik_spawn`)
| Nama | Tile | Keterangan |
|---|---|---|
| `spawn_pemain` | (6, 35) | Spawn utama pemain (di dalam gerbang) |
| `spawn_dari_hub` | (3, 35) | Titik muncul saat kembali dari hub |
| `checkpoint_kamp` | (19, 34) | Checkpoint kamp_penjelajah |
| `checkpoint_reruntuhan` | (36, 35) | Checkpoint reruntuhan_kuno |
| `checkpoint_kristal` | (50, 22) | Checkpoint hutan_kristal |
| `checkpoint_arena` | (50, 9) | Checkpoint arena_boss |

## NPC (layer `karakter_npc`)
Setiap NPC punya properti: `npc_id`, `nama_tampil`, `peran`, `area`, `dialog_id`, `arah_hadap`, `titik_dekat_x/y` (tempat pemain berdiri), `jarak_interaksi` (px). Zona bicara 3x3 tile ada di layer `zona_bicara`.

| NPC | Tile | Area | Titik dekat pemain | dialog_id |
|---|---|---|---|---|
| Ranger | (9, 32) | gerbang_masuk | (9, 33) | `dlg_ranger_intro` |
| Nova | (18, 31) | kamp_penjelajah | (18, 32) | `dlg_nova_variabel` |
| Eron | (39, 30) | reruntuhan_kuno | (39, 31) | `dlg_eron_perulangan` |
| Lyra | (53, 18) | hutan_kristal | (52, 18) | `dlg_lyra_kondisi` |
| Raja Bug | (49, 3) | arena_boss | (50, 5) | `dlg_boss_raja_bug` |

Boss **Raja Bug** berukuran 64x64 (menempati tile 49-50, 2-3), memakai tileset `logic_forest_boss`. Pemain mendekat dari selatan (arena terbuka y4-9).

## Objek interaktif (layer `objek_interaktif`)
| Nama | Kelas | Tile | Catatan |
|---|---|---|---|
| `papan_gerbang` | PapanPetunjuk | (6, 37) | Selamat datang di Logic Forest! Ikuti jalan utama ke timur. Bicaralah dengan Ranger untuk panduan. |
| `papan_kamp` | PapanPetunjuk | (11, 33) | Kamp Penjelajah - tempat istirahat. Nova menunggu di dekat api unggun. |
| `papan_misi_kamp` | PapanPetunjuk | (22, 33) | Papan Misi: 1) Temui Nova 2) Kumpulkan Buku Variabel 3) Seberangi jembatan. |
| `papan_jembatan` | PapanPetunjuk | (25, 37) | Jembatan Urutan: langkah dijalankan satu per satu, dari kiri ke kanan. |
| `papan_reruntuhan` | PapanPetunjuk | (34, 37) | Reruntuhan Kuno - pola yang berulang tersembunyi di sini. Cari Eron. |
| `papan_hutan_kristal` | PapanPetunjuk | (47, 26) | Hutan Kristal - setiap kristal menyimpan JIKA dan MAKA. Temui Lyra. |
| `papan_arena` | PapanPetunjuk | (53, 12) | Arena Terakhir. Hanya yang membawa 3 Kristal Logika boleh masuk. |
| `papan_jalur_rahasia` | PapanPetunjuk | (12, 15) | Jalur setapak ini menuju tempat sunyi. Mungkin ada hadiah di sana. |
| `peti_kamp` | PetiHadiah | (22, 38) | hadiah 50 koin |
| `peti_hutan_rahasia` | PetiHadiah | (9, 14) | hadiah 100 koin |
| `peti_reruntuhan` | PetiHadiah | (46, 39) | hadiah 150 koin |
| `peti_kristal` | PetiHadiah | (59, 14) | hadiah 200 koin |
| `peti_hadiah_boss` | PetiHadiah | (57, 3) | hadiah 500 koin, terkunci sampai boss kalah |
| `quest_buku_variabel` | ObjekQuest | (22, 27) | Q1_variabel - Buku Variabel (dari Nova) |
| `quest_gulungan_perulangan` | ObjekQuest | (41, 38) | Q2_perulangan - Gulungan Perulangan (dari Eron) |
| `quest_kristal_logika_1` | ObjekQuest | (43, 20) | Q3_kondisi - Kristal Logika 1/3 |
| `quest_kristal_logika_2` | ObjekQuest | (57, 22) | Q3_kondisi - Kristal Logika 2/3 |
| `quest_kristal_logika_3` | ObjekQuest | (46, 13) | Q3_kondisi - Kristal Logika 3/3 |
| `portal_kembali` | Portal | (2, 35) | menuju map `hub_codequest`, spawn `spawn_dari_logic_forest` |
| `trigger_segel_arena` | Trigger | (48, 11) | syarat 3 Kristal Logika untuk masuk arena (area 5x1 tile) |
| `trigger_mulai_boss` | Trigger | (46, 7) | memulai pertarungan boss (area 9x3 tile) |

Semua objek memakai properti `jarak_interaksi` (px). Papan dan peti bersifat padat, jadi pemain berinteraksi dari sisi samping. Objek quest dan portal tidak padat.

## Alur misi yang disarankan
1. **Ranger** (Gerbang) memberi panduan awal.
2. **Nova** (Kamp) memberi misi Variabel -> ambil `quest_buku_variabel` di tepi danau barat laut kamp.
3. Seberangi jembatan -> **Eron** (Reruntuhan) memberi misi Perulangan -> ambil `quest_gulungan_perulangan` di bilik pilar selatan.
4. **Lyra** (Hutan Kristal) memberi misi Kondisi -> kumpulkan 3 `quest_kristal_logika_*`.
5. Di gerbang arena, `trigger_segel_arena` memeriksa 3 kristal, lalu `trigger_mulai_boss` memulai pertarungan **Raja Bug**. Setelah menang, `peti_hadiah_boss` terbuka.

## Cara edit
- Tambah/ubah objek lewat panel Layers di Tiled; semua properti kustom bisa diedit di panel Properties.
- Ganti `target_map` pada `portal_kembali` sesuai nama map hub Anda.
- Jika mengubah dekorasi padat di `rintangan_alam`, perbarui juga persegi di grup `tabrakan` yang bersangkutan.
- Dibuat untuk Tiled 1.10+ (memakai properti `class`).
