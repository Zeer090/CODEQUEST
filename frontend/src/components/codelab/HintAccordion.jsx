import React, { useState, useEffect } from 'react';

const QUEST_HINTS = {
  1: [
    { level: 1, title: 'Level 1: Konsep Variabel', penaltyText: 'Tanpa penalti', hint: 'Gunakan `const` untuk membuat variabel tetap. Deklarasikan `status = "ONLINE";`.' },
    { level: 2, title: 'Level 2: Nilai Kembalian', penaltyText: 'Penalti -5% XP', hint: 'Pastikan fungsi mengembalikan variabel status dengan keyword `return status;`.' },
    { level: 3, title: 'Level 3: Solusi Kode', penaltyText: 'Penalti -15% XP', hint: 'function activateCrystal() {\n  const status = "ONLINE";\n  return status;\n}' }
  ],
  2: [
    { level: 1, title: 'Level 1: Konsep Urutan (Sequence)', penaltyText: 'Tanpa penalti', hint: 'Instruksi dijalankan dari baris atas ke baris bawah secara berurutan.' },
    { level: 2, title: 'Level 2: Penggabungan String', penaltyText: 'Penalti -5% XP', hint: 'Gabungkan string menggunakan operator `+`. Target format: "Ambil Paket -> Kirim ke Gerbang".' },
    { level: 3, title: 'Level 3: Solusi Kode', penaltyText: 'Penalti -15% XP', hint: 'const step1 = "Ambil Paket";\nconst step2 = "Kirim ke Gerbang";\nreturn step1 + " -> " + step2;' }
  ],
  4: [
    { level: 1, title: 'Level 1: Logika Kondisi (IF / Ternary)', penaltyText: 'Tanpa penalti', hint: 'Gunakan operator pembanding `>=` untuk memeriksa apakah tekanan pompa mencapai minimal 80%.' },
    { level: 2, title: 'Level 2: Format Output', penaltyText: 'Penalti -5% XP', hint: 'Jika `pumpPressure >= 80`, kembalikan `"PUMP_STABLE"`. Jika kurang, kembalikan `"PRESSURE_LOW"`.' },
    { level: 3, title: 'Level 3: Solusi Kode', penaltyText: 'Penalti -15% XP', hint: 'let pumpPressure = 85;\nreturn pumpPressure >= 80 ? "PUMP_STABLE" : "PRESSURE_LOW";' }
  ],
  6: [
    { level: 1, title: 'Level 1: Logika Boolean', penaltyText: 'Tanpa penalti', hint: 'Gerbang hanya terbuka jika kondisi seleksi bernilai `true`.' },
    { level: 2, title: 'Level 2: Solusi Kode', penaltyText: 'Penalti -15% XP', hint: 'function openBridgeGate(hasKey) {\n  return hasKey === true ? "GATE_OPEN" : "GATE_LOCKED";\n}' }
  ]
};

export default function HintAccordion({ currentQuest, onUseHint }) {
  const [unlockedLevel, setUnlockedLevel] = useState(0);

  const questId = currentQuest?.id || 1;
  useEffect(() => {
    setUnlockedLevel(0);
  }, [questId]);
  const hints = QUEST_HINTS[questId] || [
    { level: 1, title: 'Level 1: Petunjuk Logika', penaltyText: 'Tanpa penalti', hint: 'Baca instruksi deskripsi tantangan dengan teliti. Periksa nilai yang diharapkan pada Target Output.' },
    { level: 2, title: 'Level 2: Contoh Format', penaltyText: 'Penalti -10% XP', hint: 'Perhatikan penulisan huruf besar dan kecil (case sensitive) pada string JavaScript.' }
  ];

  const handleUnlockNext = () => {
    const next = unlockedLevel + 1;
    if (next <= hints.length) {
      setUnlockedLevel(next);
      if (onUseHint) onUseHint(next);
    }
  };

  return (
    <div className="rpg-panel p-3.5 text-xs space-y-2.5">
      <div className="flex justify-between items-center">
        <span className="font-pixel text-[11px] font-bold text-[#fde047] flex items-center gap-1.5">
          <span>💡</span> GULUNGAN PETUNJUK ({unlockedLevel}/{hints.length})
        </span>
        {unlockedLevel < hints.length && (
          <button
            onClick={handleUnlockNext}
            className="rpg-btn rpg-btn-gold px-2.5 py-1 text-[10px] font-bold"
          >
            BUKA PETUNJUK LV.{unlockedLevel + 1}
          </button>
        )}
      </div>

      {unlockedLevel === 0 && (
        <p className="text-[#c4b293] text-[11px]">
          Kesulitan merapal mantra kode ini? Buka gulungan petunjuk bertahap di atas!
        </p>
      )}

      {unlockedLevel > 0 && (
        <div className="space-y-2 mt-2">
          {hints.slice(0, unlockedLevel).map((h) => (
            <div key={h.level} className="p-2.5 rpg-subpanel">
              <div className="flex justify-between items-center mb-1">
                <span className="font-pixel text-[11px] font-bold text-[#fef3c7]">{h.title}</span>
                <span className="text-[10px] font-pixel text-[#f59e0b]">{h.penaltyText}</span>
              </div>
              <pre className="text-[#e6d7c3] text-[11px] whitespace-pre-wrap bg-[#09070d] p-2 rounded-sm mt-1 border border-[#3b2c1e]">
                {h.hint}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
