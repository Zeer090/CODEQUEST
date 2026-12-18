# Perbaikan Logic Forest

Salin isi folder ini ke D:\CODEQUEST (timpa file yang sama). Backup dulu folder
frontend\public\assets\maps\logic_forest.

## Yang diperbaiki
1. Lantai hutan (tile 3) tidak lagi berkotak: tepi terangnya dihapus, tile dibuat tileable.
2. Tile lantai reruntuhan, lantai arena, tanah kristal, dan jalan dibuat tileable (cross-fade
   dengan salinan yang digeser setengah tile). Tile transisi (overlay) memakai tekstur yang sama.
3. Petak rumput terang yang nyasar di hutan timur dibersihkan (88 sel rumput jadi lantai hutan,
   60 overlay hijau dihapus) di logic_forest_phaser.tmj dan logic_forest.tmj.
4. Sprite lentera_rune digambar ulang (sebelumnya mirip rumah kecil).
5. preview_logic_forest.png (dipakai Minimap) dirender ulang dari map yang sebenarnya.

## Setelah menyalin
- Jalankan ulang `npm run dev` atau `npm run build` di folder frontend (folder dist sudah usang).
- logic_forest.tmx (Tiled XML) TIDAK ikut diperbarui; gunakan .tmj atau ekspor ulang dari Tiled.
- Jangan jalankan lagi build_map.py / apply_wang_transitions.py: keduanya akan menimpa perbaikan ini.

## tools/
Script yang dipakai (fix_tiles.py, fix_patches.py, render_map.py). Pakai: python fix_tiles.py D:\CODEQUEST
