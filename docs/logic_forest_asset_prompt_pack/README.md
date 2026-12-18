# CODEQUEST — Logic Forest Asset Prompt Pack

Paket ini berisi prompt produksi aset untuk map kedua CODEQUEST: **Logic Forest**.

## Arah visual
- Genre: 2D top-down pixel-art RPG adventure.
- Tema: hutan lebat, alami, misterius, penuh jalur eksplorasi dan reruntuhan kuno.
- Ukuran grid dasar: 32 × 32 px.
- Gaya: crisp 16-bit pixel art, readable silhouettes, limited cohesive palette.
- Map target: sekitar 100 × 100 tile (3200 × 3200 px), dibangun dari beberapa zona.
- Format ideal: PNG transparan untuk aset; PNG untuk tileset; JSON/TMX untuk data map jika engine mendukung.

## Cara menggunakan
1. Mulai dari `prompts/00_MASTER_STYLE_PROMPT.md` agar semua aset konsisten.
2. Generate setiap kategori secara terpisah menggunakan prompt di folder `prompts/`.
3. Untuk tileset, minta **grid presisi 32 × 32 px**, tanpa perspektif miring dan tanpa label.
4. Untuk object sheet, minta background transparan dan setiap objek terpisah dengan jarak yang cukup.
5. Jangan gunakan gambar concept map sebagai tileset produksi. Concept art hanya menjadi referensi komposisi.
6. Susun map dari tile modular; jangan meminta AI menghasilkan satu gambar map final yang harus dipakai langsung sebagai tilemap.

## Catatan kompatibilitas
Prompt dibuat engine-agnostic. Untuk Godot, Unity, Tiled, atau Phaser, ekspor hasil PNG lalu atur slicing/import sesuai engine. Jangan mengasumsikan satu gambar otomatis memiliki collision, layer, atau metadata.
