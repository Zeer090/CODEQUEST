# CODEQUEST — 16-Bit Fantasy Coding RPG

Game edukasi pemrograman interaktif bergaya **16-Bit Action RPG** untuk belajar **JavaScript** (Babak 1–2) dan **Python** (Babak 3). Mendukung **Web Desktop**, **Mobile Landscape**, dan **Android APK**.

---

## Arsitektur Proyek

```text
CODEQUEST/
├── frontend/               # React + Vite + Tailwind CSS + Phaser 3 + Capacitor Android
│   ├── public/assets/      # Tilemap Tiled (.tmj), sprites, portraits, audio BGM, UI
│   ├── src/
│   │   ├── App.jsx         # State global, HUD, routing tab & story cutscene
│   │   ├── components/
│   │   │   ├── game/       # GameCanvas (EXPAND 1080p), GameHUD, Minimap, QuestTracker,
│   │   │   │               # VirtualDpad (Analog Joystick 360°), DialogBox, TitleScreen,
│   │   │   │               # StoryCutsceneModal, PauseMenu
│   │   │   ├── codelab/    # CodeMirrorEditor & HintAccordion
│   │   │   ├── puzzle/     # VisualSequencePuzzle, ParsonsCodePuzzle, CodeMazePuzzle
│   │   │   ├── boss/       # BossBattleView (3-fase per babak)
│   │   │   ├── shop/       # ShopModal (Potion, Code Shield, Logic Knight Badge)
│   │   │   └── quest/      # QuestJournalView
│   │   ├── data/           # questGuides.js & storyCutscenes.js
│   │   ├── game/           # Phaser 3 scenes (3 map), entities (Player, NPC, InteractiveObject)
│   │   ├── services/api.js # Axios client ke Laravel REST API
│   │   └── utils/          # soundEngine.js (9 BGM + suara khas karakter)
│   └── android/            # Proyek Android (Capacitor)
├── backend/                # Laravel REST API + SQLite (Port 8000)
├── sandbox/                # Node.js Runner eksekusi JS & Python -I terisolasi (Port 3001)
├── start-all.ps1           # Skrip startup satu-klik (Windows PowerShell)
├── CODEQUEST.apk           # Build Android APK siap pasang
└── LAPORAN_CODEQUEST.pdf   # Laporan lengkap fitur & dokumentasi proyek
```

---

## Prasyarat
- **Node.js** (v18+ / v24) & **npm**
- **PHP** (v8.2+) & **Composer**
- **Python** (v3.10+, tersedia sebagai perintah `python`)

---

## Cara Menjalankan

### Cara 1: Satu Perintah via `start-all.ps1` (Direkomendasikan)
Buka PowerShell di folder `d:\CODEQUEST`, lalu jalankan:
```powershell
powershell -ExecutionPolicy Bypass -File .\start-all.ps1
```

### Cara 2: Manual (3 Terminal PowerShell)
1. **Sandbox Runner (Port 3001):**
   ```powershell
   cd d:\CODEQUEST\sandbox
   node runner.js
   ```
2. **Laravel Backend (Port 8000):**
   ```powershell
   cd d:\CODEQUEST\backend
   php artisan serve --host=0.0.0.0 --port=8000
   ```
3. **Vite Frontend (Port 5173):**
   ```powershell
   cd d:\CODEQUEST\frontend
   npm run dev
   ```

---

## Membuka Game
- **PC / Laptop:** `http://localhost:5173`
- **HP (Wi-Fi yang sama):** `http://<IP-LAN-PC>:5173` (otomatis ditampilkan oleh `start-all.ps1`)
- **Android APK:** Salin dan install `CODEQUEST.apk` di HP Android (mode landscape otomatis aktif, pastikan terhubung ke Wi-Fi yang sama dengan PC).

---

## Kontrol Game
- **PC:** `WASD` / `Arrow Keys` untuk berjalan, `E` / `Space` untuk berinteraksi, `J` untuk membuka Jurnal, `ESC` untuk Pause.
- **Mobile:** **Analog Virtual Joystick 360°** di kiri bawah, tombol **AKSI** untuk interaksi, serta shortcut **Jurnal** (`📖`) dan **Pause** (`⏸`) di kanan bawah.
