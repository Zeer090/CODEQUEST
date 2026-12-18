// questGuides.js - Studi kasus, instruksi sederhana, kata kunci wajib (checklist live), dan target output (Quest #1 - #12)

export const QUEST_GUIDES = {
  1: {
    concept: 'Variabel & Mengembalikan Nilai (return)',
    caseStudy:
      'Kristal Energi di depan rumah Eron mati karena diserang The Glitch. Untuk menyalakannya kembali, kristal butuh sinyal kata "ONLINE".',
    instructions: [
      'Cari baris `const status = ...` di dalam fungsi `activateCrystal()`.',
      'Pastikan isinya tepat `"ONLINE"` (semua huruf besar, pakai tanda kutip).',
      'Klik tombol "RUN TEST" untuk cek hasil. Jika di layar output sudah muncul `ONLINE`, klik "SUBMIT & KLAIM XP".',
    ],
    keywords: [
      { label: 'function', match: /\bfunction\b/ },
      { label: 'const status', match: /\b(const|let|var)\s+status\b/ },
      { label: '"ONLINE"', match: /["']ONLINE["']/ },
      { label: 'return', match: /\breturn\b/ },
      { label: 'console.log', match: /console\.log\s*\(/ },
    ],
    expectedOutput: 'ONLINE',
  },
  2: {
    concept: 'Urutan Langkah (Flowchart)',
    caseStudy:
      'Urutan kerja Milo si kurir teracak oleh The Glitch. Ingat: komputer membaca langkah dari paling atas sampai paling bawah secara berurutan.',
    instructions: [
      'Bayangkan kamu jadi kurir: mulai dari ambil barang, lalu jalan, serahkan paket, terakhir minta tanda terima.',
      'Seret (drag) kartu blok di bawah ke urutan yang masuk akal dari Langkah 1 sampai Langkah 4.',
      'Jika sudah yakin, klik "▶ JALANKAN FLOWCHART" untuk menguji alurmu.',
    ],
    keywords: [],
    expectedOutput: 'Urutan Flowchart 1 → 2 → 3 → 4',
  },
  3: {
    concept: 'Fungsi Sederhana & Teks Output',
    caseStudy:
      'Ada prasasti batu kuno di hutan barat yang terkunci. Kamu harus mengembalikan kata sandi pembukanya dengan benar.',
    instructions: [
      'Lihat fungsi `readRune()` di editor kode.',
      'Pastikan kata yang dikembalikan (`return`) persis bertuliskan `"ANCIENT_SEAL_UNLOCKED"`.',
      'Klik "RUN TEST", pastikan outputnya sama dengan Target Output, lalu klik "SUBMIT & KLAIM XP".',
    ],
    keywords: [
      { label: 'function readRune()', match: /function\s+readRune\s*\(/ },
      { label: '"ANCIENT_SEAL_UNLOCKED"', match: /["']ANCIENT_SEAL_UNLOCKED["']/ },
      { label: 'return', match: /\breturn\b/ },
      { label: 'console.log', match: /console\.log\s*\(/ },
    ],
    expectedOutput: 'ANCIENT_SEAL_UNLOCKED',
  },
  4: {
    concept: 'Logika Perbandingan (>=)',
    caseStudy:
      'Pompa air desa rusak dan hanya mau menyala stabil jika tekanannya minimal 80. Nova butuh kode yang mengecek apakah tekanan pompa sudah cukup.',
    instructions: [
      'Lihat variabel `pumpPressure` di dalam fungsi `fixWaterPump()`.',
      'Pastikan nilainya 80 atau lebih (misalnya `85`) agar syarat `pumpPressure >= 80` terpenuhi.',
      'Jika benar, kode akan mencetak `PUMP_STABLE`. Klik "RUN TEST" lalu "SUBMIT & KLAIM XP".',
    ],
    keywords: [
      { label: 'function', match: /\bfunction\b/ },
      { label: 'pumpPressure', match: /\bpumpPressure\b/ },
      { label: '>= 80', match: />=\s*80/ },
      { label: '"PUMP_STABLE"', match: /["']PUMP_STABLE["']/ },
      { label: 'return', match: /\breturn\b/ },
    ],
    expectedOutput: 'PUMP_STABLE',
  },
  5: {
    concept: 'Urutan Hitungan Matematika',
    caseStudy:
      'Komputer menghitung baris demi baris dari atas ke bawah. Jika perkalian dan penjumlahan tertukar urutannya, hasilnya akan salah.',
    instructions: [
      'Mulai dari angka awal `x = 10`.',
      'Langkah pertama: kalikan `x` dengan `2` (`10 × 2 = 20`). Langkah kedua: tambahkan `5` (`20 + 5 = 25`).',
      'Jalankan tes dan pastikan hasil akhirnya adalah `25`.',
    ],
    keywords: [
      { label: 'function', match: /\bfunction\b/ },
      { label: 'let x = 10', match: /\b(let|var)\s+x\s*=\s*10/ },
      { label: 'x * 2', match: /x\s*\*\s*2/ },
      { label: 'x + 5', match: /x\s*\+\s*5/ },
      { label: 'return x', match: /return\s+x\b/ },
    ],
    expectedOutput: '25',
  },
  6: {
    concept: 'Menghitung dengan Parameter Fungsi',
    caseStudy:
      'Kalkulator toko milik pedagang Silas rusak. Ia butuh bantuan untuk menghitung total harga: harga barang (`price`) dikali jumlah (`quantity`).',
    instructions: [
      'Di fungsi `calculateTotalCoins(price, quantity)`, kalikan `price * quantity`.',
      'Gabungkan hasilnya dengan teks `"TOTAL_COINS: "` sehingga untuk 15 koin × 4 barang hasilnya `"TOTAL_COINS: 60"`.',
      'Klik "RUN TEST" untuk cek output, lalu klik "SUBMIT & KLAIM XP".',
    ],
    keywords: [
      { label: 'function', match: /\bfunction\b/ },
      { label: 'price * quantity', match: /price\s*\*\s*quantity/ },
      { label: '"TOTAL_COINS: "', match: /["']TOTAL_COINS:\s*["']/ },
      { label: 'calculateTotalCoins(15, 4)', match: /calculateTotalCoins\s*\(\s*15\s*,\s*4\s*\)/ },
      { label: 'return', match: /\breturn\b/ },
    ],
    expectedOutput: 'TOTAL_COINS: 60',
  },
  7: {
    concept: 'Konfirmasi Pelacakan Pola',
    caseStudy:
      'Milo menemukan jejak kaki monster The Glitch di semak utara. Sistem pelacak butuh kode konfirmasi agar koordinat tersimpan.',
    instructions: [
      'Periksa fungsi `trackGlitchSteps()` pada editor.',
      'Pastikan teks yang dikembalikan adalah `"TRACKING_COORDINATES_CONFIRMED"` (perhatikan huruf besar dan garis bawah `_`).',
      'Klik "RUN TEST" lalu "SUBMIT & KLAIM XP".',
    ],
    keywords: [
      { label: 'function trackGlitchSteps()', match: /function\s+trackGlitchSteps\s*\(/ },
      { label: '"TRACKING_COORDINATES_CONFIRMED"', match: /["']TRACKING_COORDINATES_CONFIRMED["']/ },
      { label: 'return', match: /\breturn\b/ },
      { label: 'console.log', match: /console\.log\s*\(/ },
    ],
    expectedOutput: 'TRACKING_COORDINATES_CONFIRMED',
  },
  8: {
    concept: 'Dua Syarat Sekaligus (AND / &&)',
    caseStudy:
      'Lyra ingin menumbuhkan pohon suci. Pohon hanya bisa mekar jika air (`waterLevel`) cukup 100 DAN matahari (`sunlight`) juga 100.',
    instructions: [
      'Periksa nilai `waterLevel` dan `sunlight` di dalam fungsi `growLogicTree()`.',
      'Pastikan keduanya bernilai `100` agar syarat `waterLevel === 100 && sunlight === 100` terpenuhi.',
      'Hasil yang benar adalah `TREE_BLOOMING`. Jalankan tes lalu submit.',
    ],
    keywords: [
      { label: 'function', match: /\bfunction\b/ },
      { label: 'waterLevel = 100', match: /waterLevel\s*=\s*100/ },
      { label: 'sunlight = 100', match: /sunlight\s*=\s*100/ },
      { label: '&&', match: /&&/ },
      { label: '"TREE_BLOOMING"', match: /["']TREE_BLOOMING["']/ },
    ],
    expectedOutput: 'TREE_BLOOMING',
  },
  9: {
    concept: 'Logika Benar / Salah (Boolean)',
    caseStudy:
      'Jembatan rawa dikunci oleh saklar logika `true` (aman) atau `false` (rusak). Ubah statusnya menjadi aman agar bisa dilewati.',
    instructions: [
      'Lihat baris `const isBridgeStable = ...` di dalam `bridgeStatus()`.',
      'Pastikan nilainya adalah `true` (tanpa tanda kutip).',
      'Klik "RUN TEST" untuk melihat hasil `BRIDGE_CROSSABLE`, lalu submit.',
    ],
    keywords: [
      { label: 'function', match: /\bfunction\b/ },
      { label: 'isBridgeStable = true', match: /isBridgeStable\s*=\s*true\b/ },
      { label: '"BRIDGE_CROSSABLE"', match: /["']BRIDGE_CROSSABLE["']/ },
      { label: 'return', match: /\breturn\b/ },
    ],
    expectedOutput: 'BRIDGE_CROSSABLE',
  },
  10: {
    concept: 'Validasi Dua Kunci Logika',
    caseStudy:
      'Gerbang Kuil Logika butuh dua kunci (`keyA` dan `keyB`) yang harus aktif bersamaan (`true` dan `true`).',
    instructions: [
      'Periksa pemanggilan `trialGate(true, true)` di bagian bawah editor.',
      'Pastikan kedua argumennya `true` sehingga gerbang mengembalikan `"TRIAL_PASSED"`.',
      'Jalankan tes dan klaim XP untuk membuka pertarungan Boss!',
    ],
    keywords: [
      { label: 'function trialGate', match: /function\s+trialGate\s*\(/ },
      { label: 'keyA && keyB', match: /keyA\s*&&\s*keyB/ },
      { label: '"TRIAL_PASSED"', match: /["']TRIAL_PASSED["']/ },
      { label: 'trialGate(true, true)', match: /trialGate\s*\(\s*true\s*,\s*true\s*\)/ },
    ],
    expectedOutput: 'TRIAL_PASSED',
  },
  11: {
    concept: 'Melawan Boss The Glitch Sovereign',
    caseStudy:
      'Boss The Glitch mencoba mengacaukan sistem utama desa! Bersihkan sistem dengan mengirim sinyal `"GLITCH_ACTIVE"` ke fungsi penangkal.',
    instructions: [
      'Periksa fungsi `cleanseGlitch(corruptedSignal)` dan pastikan membandingkan dengan `"GLITCH_ACTIVE"`.',
      'Pastikan fungsi dipanggil dengan `cleanseGlitch("GLITCH_ACTIVE")` agar menghasilkan `"SYSTEM_PURIFIED"`.',
      'Klik "RUN TEST" lalu "SUBMIT & KLAIM XP" untuk mengalahkan Boss!',
    ],
    keywords: [
      { label: 'function cleanseGlitch', match: /function\s+cleanseGlitch\s*\(/ },
      { label: '"GLITCH_ACTIVE"', match: /["']GLITCH_ACTIVE["']/ },
      { label: '"SYSTEM_PURIFIED"', match: /["']SYSTEM_PURIFIED["']/ },
      { label: 'return', match: /\breturn\b/ },
    ],
    expectedOutput: 'SYSTEM_PURIFIED',
  },
  12: {
    concept: 'Ujian Akhir Chapter 1',
    caseStudy:
      'Ini adalah ujian terakhir dari Eron untuk memastikan kamu sudah menguasai dasar urutan langkah, variabel, fungsi, dan logika.',
    instructions: [
      'Pastikan `sequenceMastered` dan `variableMastered` keduanya bernilai `true`.',
      'Jika keduanya `true`, fungsi `masterEvaluation()` akan menghasilkan `"CHAPTER_1_COMPLETE"`.',
      'Jalankan tes dan submit untuk menamatkan Chapter 1!',
    ],
    keywords: [
      { label: 'function', match: /\bfunction\b/ },
      { label: 'sequenceMastered = true', match: /sequenceMastered\s*=\s*true\b/ },
      { label: 'variableMastered = true', match: /variableMastered\s*=\s*true\b/ },
      { label: '"CHAPTER_1_COMPLETE"', match: /["']CHAPTER_1_COMPLETE["']/ },
    ],
    expectedOutput: 'CHAPTER_1_COMPLETE',
  },
  13: {
    concept: 'Navigasi Algoritma & Loop (Code Maze)',
    caseStudy:
      'Automaton penjaga Danau Variabel tersesat di labirin batu! Susun perintah langkah (atau gunakan perulangan `for`) untuk menuntunnya menuju Kristal Biru tanpa menabrak tembok.',
    instructions: [
      'Arahkan Automaton dari titik Start (S) menuju Kristal (💎) di grid 6x6.',
      'Gunakan fungsi `moveRight()`, `moveLeft()`, `moveUp()`, `moveDown()`, atau bungkus dengan loop `for (let i = 0; i < N; i++)`.',
      'Klik "JALANKAN AUTOMATON" untuk melihat animasi gerakan & menyelesaikan quest.',
    ],
    keywords: [
      { label: 'moveRight / moveDown', match: /move(Right|Left|Up|Down)\s*\(/ },
      { label: 'for loop (opsional)', match: /\bfor\b/ },
    ],
    expectedOutput: 'MAZE_CLEARED',
  },
  14: {
    concept: 'Menyusun Struktur Perulangan `for` (Parsons Puzzle)',
    caseStudy:
      'Jembatan Loop menuju hutan dalam terputus karena baris kode mantra perulangannya acak-acakan. Susun ulang baris kode dari atas ke bawah agar jembatan aktif kembali.',
    instructions: [
      'Seret atau gunakan tombol panah (▲/▼) untuk mengurutkan baris kode perulangan `for` dengan benar.',
      'Pastikan deklarasi `let total = 0;`, loop `for (let i = 1; i <= 5; i++)`, penjumlahan `total += i;`, kurung tutup `}`, dan `console.log("BRIDGE_POWER:" + total);` berada pada urutan logis.',
      'Klik "EKSEKUSI KODE" untuk memverifikasi hasil dan mengaktifkan jembatan.',
    ],
    keywords: [
      { label: 'for (let i = 1; i <= 5; i++)', match: /\bfor\b/ },
      { label: 'BRIDGE_POWER:15', match: /BRIDGE_POWER/ },
    ],
    expectedOutput: 'BRIDGE_POWER:15',
  },
  15: {
    concept: 'Array & Filter Data (`Array.filter`)',
    caseStudy:
      'Lyra menemukan kumpulan kristal energi di Hutan Loop, tetapi hanya kristal dengan daya minimal `50` yang murni. Saring array kristal agar hanya menyisakan kristal murni.',
    instructions: [
      'Lengkapi fungsi `filterPureCrystals(crystals)` untuk menyaring elemen array yang nilainya `>= 50`.',
      'Kamu bisa menggunakan method `.filter(c => c >= 50)` atau perulangan `for` dengan `push()`.',
      'Panggil `console.log(filterPureCrystals([20, 65, 45, 80, 50]).join(","))` dan pastikan outputnya `65,80,50`.',
    ],
    keywords: [
      { label: 'function filterPureCrystals', match: /function\s+filterPureCrystals\s*\(/ },
      { label: '.filter / >= 50', match: /(filter|>=)/ },
      { label: 'return', match: /\breturn\b/ },
      { label: 'console.log', match: /console\.log\s*\(/ },
    ],
    expectedOutput: '65,80,50',
  },
  16: {
    concept: 'Debugging & Perbaikan Bug (`Bug Hunter`)',
    caseStudy:
      'Eron menemukan mantra penghitung mundur gerbang kuno mengalami *infinite loop* atau salah hitung karena ada bug kecil di operator dan kondisi loop-nya!',
    instructions: [
      'Periksa fungsi `sumEvenNumbers(limit)` di editor — temukan bug pada operator kondisi genap (`% 2 === 0`) dan batas loop (`<= limit`).',
      'Perbaiki bug tersebut agar penjumlahan bilangan genap dari 1 sampai `limit` (misal `limit = 6` -> `2 + 4 + 6 = 12`) akurat.',
      'Klik "RUN TEST" dan pastikan outputnya `12`.',
    ],
    keywords: [
      { label: 'function sumEvenNumbers', match: /function\s+sumEvenNumbers\s*\(/ },
      { label: '% 2 === 0', match: /%\s*2\s*===\s*0/ },
      { label: 'for', match: /\bfor\b/ },
      { label: 'return', match: /\breturn\b/ },
    ],
    expectedOutput: '12',
  },
  17: {
    concept: 'Akumulasi Array dengan Loop',
    caseStudy:
      'Penjaga Hutan Loop membutuhkan total energi dari seluruh menara kristal `[15, 25, 30, 30]` sebelum segel menuju Sanctum Boss bisa dibuka.',
    instructions: [
      'Lengkapi fungsi `totalTowerEnergy(energies)` menggunakan loop `for` untuk menjumlahkan semua angka dalam array `energies`.',
      'Kembalikan total energi tersebut dengan `return`.',
      'Cetak hasilnya dengan `console.log(totalTowerEnergy([15, 25, 30, 30]))` agar menghasilkan `100`.',
    ],
    keywords: [
      { label: 'function totalTowerEnergy', match: /function\s+totalTowerEnergy\s*\(/ },
      { label: 'for', match: /\bfor\b/ },
      { label: 'return', match: /\breturn\b/ },
      { label: 'console.log', match: /console\.log\s*\(/ },
    ],
    expectedOutput: '100',
  },
  18: {
    concept: 'Pertarungan Boss: Sovereign of Loops',
    caseStudy:
      'Raja Penguasa Perulangan mengunci inti Logic Forest Deep! Kalahkan 3 fase pertarungannya dengan menggabungkan logika perulangan, array, dan kondisi!',
    instructions: [
      'Hadapi 3 Fase Boss Battle menggunakan pengetahuan Loop & Array yang sudah kamu pelajari.',
      'Gunakan `Healing Potion` dari Toko Silas jika HP kamu menipis di tengah pertarungan!',
      'Kalahkan Sovereign of Loops untuk menamatkan Chapter 2.',
    ],
    keywords: [
      { label: 'for / while', match: /\b(for|while)\b/ },
      { label: 'return', match: /\breturn\b/ },
    ],
    expectedOutput: 'BOSS_DEFEATED',
  },
  19: {
    concept: 'Python Dasar: Variabel & print()',
    caseStudy:
      'Selamat datang di Arcane Citadel! Di wilayah ini mantra kode ditulis menggunakan Python (tanpa titik koma atau kurung kurawal).',
    instructions: [
      'Buat variabel `hero = "Apprentice"` dan `level = 3`.',
      'Cetak teks persis seperti: `print(f"Arcane Ready: {hero} Lv.{level}")`.',
      'Klik "RUN TEST" dan pastikan outputnya `Arcane Ready: Apprentice Lv.3`.',
    ],
    keywords: [
      { label: 'hero =', match: /hero\s*=/ },
      { label: 'level =', match: /level\s*=/ },
      { label: 'print(', match: /print\s*\(/ },
    ],
    expectedOutput: 'Arcane Ready: Apprentice Lv.3',
  },
  20: {
    concept: 'Python List & Parsons Puzzle',
    caseStudy:
      'Archivist Vex perlu menyusun ulang baris mantra Python agar jumlah gulungan sihir dan gulungan terakhir di rak terbaca dengan benar.',
    instructions: [
      'Seret komponen kode Python ke slot alur flowchart (1–5) atau klik komponen untuk memasangnya.',
      'Deklarasikan `scrolls` terlebih dahulu, hitung `count = len(scrolls)`, ambil `last_scroll = scrolls[-1]`, format `label`, lalu `print(label)`.',
      'Tekan EKSEKUSI MANTRA untuk memastikan outputnya `4:Shield`.',
    ],
    keywords: [
      { label: 'len(', match: /len\s*\(/ },
      { label: '[-1]', match: /\[-1\]/ },
      { label: 'print(', match: /print\s*\(/ },
    ],
    expectedOutput: '4:Shield',
  },
  21: {
    concept: 'Python Dictionary (Key-Value)',
    caseStudy:
      'Eron menyimpan cadangan energi elemen dalam struktur `dict` Python. Gabungkan energi `fire` dan `ice`!',
    instructions: [
      'Akses nilai dengan key: `mana["fire"] + mana["ice"]`.',
      'Cetak total penjumlahannya dengan `print(...)` agar menghasilkan `100`.',
    ],
    keywords: [
      { label: "mana['fire']", match: /mana\[['"]fire['"]\]/ },
      { label: "mana['ice']", match: /mana\[['"]ice['"]\]/ },
      { label: 'print(', match: /print\s*\(/ },
    ],
    expectedOutput: '100',
  },
  22: {
    concept: 'Python Loop & Labirin Kristal',
    caseStudy:
      'Lyra perlu memandu Golem Kristal melewati labirin Taman Kristal Arcane menuju Rune Kristal (💎) menggunakan fungsi dan perulangan Python.',
    instructions: [
      'Gunakan perintah `move_right()`, `move_left()`, `move_up()`, dan `move_down()` untuk menggerakkan Golem Kristal.',
      'Manfaatkan `for i in range(N):` (dengan indentasi 4 spasi) untuk mengulang langkah tanpa menulis berulang.',
      'Hindari tembok batu (🧱) dan capai 💎 di koordinat `(6, 5)`.',
    ],
    keywords: [
      { label: 'for', match: /\bfor\b/ },
      { label: '>= 50', match: />=\s*50/ },
      { label: 'join', match: /\.join\s*\(/ },
      { label: 'print(', match: /print\s*\(/ },
    ],
    expectedOutput: '60,85,50',
  },
  23: {
    concept: 'Python Function (def & return)',
    caseStudy:
      'Nova merakit meriam kristal modular menggunakan fungsi Python `def`.',
    instructions: [
      'Definisikan `def cast_beam(power, mult):` dengan indentasi 2 atau 4 spasi di baris bawahnya.',
      'Kembalikan `return power * mult` sehingga `print(cast_beam(25, 4))` mencetak `100`.',
    ],
    keywords: [
      { label: 'def cast_beam', match: /def\s+cast_beam\s*\(/ },
      { label: 'return', match: /\breturn\b/ },
      { label: 'print(', match: /print\s*\(/ },
    ],
    expectedOutput: '100',
  },
  24: {
    concept: 'Boss Battle: The Null Architect (Python)',
    caseStudy:
      'Penguasa kekosongan mencoba menghapus seluruh struktur data Arcane Citadel! Kalahkan 3 fase pertarungannya menggunakan Python!',
    instructions: [
      'Gunakan Python (`def`, `dict`/`list`, `for`, `return`, `print`) di setiap fase serangan.',
      'Manfaatkan item Toko Silas (Healing Potion, Code Shield, Logic Knight Badge) jika HP menipis!',
    ],
    keywords: [
      { label: 'def', match: /\bdef\b/ },
      { label: 'return', match: /\breturn\b/ },
      { label: 'print(', match: /print\s*\(/ },
    ],
    expectedOutput: 'CITADEL_RESTORED',
  },
};

export function getQuestGuide(questId) {
  return QUEST_GUIDES[Number(questId)] || {
    concept: 'Logika Pemrograman Dasar',
    caseStudy: 'Selesaikan tantangan logika pemrograman sesuai cerita quest ini.',
    instructions: [
      'Baca tujuan quest di atas dengan teliti.',
      'Periksa kode di editor dan pastikan outputnya sama dengan Target Output.',
      'Klik "RUN TEST" lalu "SUBMIT & KLAIM XP".',
    ],
    keywords: [
      { label: 'function', match: /\bfunction\b/ },
      { label: 'return', match: /\breturn\b/ },
      { label: 'console.log', match: /console\.log\s*\(/ },
    ],
    expectedOutput: 'OK',
  };
}
