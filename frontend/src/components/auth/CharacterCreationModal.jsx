import React, { useState } from 'react';

const AVATAR_OPTIONS = [
  { id: 'hero_blue', name: 'Knight Coder', icon: '⚔️', color: 'border-sky-400 bg-sky-950/50' },
  { id: 'hero_emerald', name: 'Ranger Script', icon: '🏹', color: 'border-emerald-400 bg-emerald-950/50' },
  { id: 'hero_purple', name: 'Mage Compiler', icon: '🔮', color: 'border-purple-400 bg-purple-950/50' },
  { id: 'hero_amber', name: 'Rogue Hacker', icon: '🗡️', color: 'border-amber-400 bg-amber-950/50' }
];

export default function CharacterCreationModal({ onComplete }) {
  const [characterName, setCharacterName] = useState('Apprentice Coder');
  const [selectedAvatar, setSelectedAvatar] = useState('hero_blue');
  const [step, setStep] = useState(1);

  const handleFinish = () => {
    if (onComplete) {
      onComplete({
        characterName: characterName.trim() || 'Apprentice Coder',
        avatar: selectedAvatar
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 select-none overflow-hidden">
      <div className="rpg-panel max-w-xl compact:max-w-2xl w-full max-h-[94dvh] overflow-hidden p-4 sm:p-6 compact:p-3.5 relative animate-fade-in text-[#f6efe2]">
        {step === 1 && (
          <div className="space-y-5 compact:space-y-2.5">
            <div className="text-center border-b-2 border-[#4d3b2a] pb-3.5 compact:pb-2">
              <span className="text-[10px] compact:hidden uppercase tracking-widest text-[#f59e0b] font-pixel">
                ⚔️ CODEQUEST GUILD REGISTRY
              </span>
              <h2 className="text-xl compact:text-sm font-pixel font-bold text-[#fde047] mt-1 compact:mt-0">
                ⚔️ TEMPA PAHLAWAN KODEMU
              </h2>
              <p className="text-xs compact:text-[10px] text-[#c4b293] mt-1 compact:mt-0.5">
                Tentukan nama &amp; kelas awal sebelum memasuki dunia CODEQUEST!
              </p>
            </div>

            <div className="space-y-4 compact:space-y-0 compact:grid compact:grid-cols-12 compact:gap-3 compact:items-center">
              <div className="compact:col-span-5 space-y-3 compact:space-y-2">
                <div>
                  <label className="block text-[11px] compact:text-[10px] font-pixel font-bold text-[#ebd9b8] mb-1.5 compact:mb-1 uppercase">
                    NAMA PAHLAWAN:
                  </label>
                  <input
                    type="text"
                    value={characterName}
                    onChange={(e) => setCharacterName(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                    maxLength={20}
                    placeholder="Misal: Arka the Coder"
                    className="w-full rpg-subpanel px-4 py-2 compact:px-3 compact:py-1.5 text-sm compact:text-xs text-[#fde047] focus:border-[#fde047] focus:outline-none"
                  />
                </div>
                <div className="hidden compact:block pt-1">
                  <button
                    onClick={handleFinish}
                    className="w-full rpg-btn rpg-btn-gold px-4 py-2 text-[11px] font-bold cursor-pointer"
                  >
                    MULAI PETUALANGAN ⚔️
                  </button>
                </div>
              </div>

              <div className="compact:col-span-7">
                <label className="block text-[11px] compact:text-[10px] font-pixel font-bold text-[#ebd9b8] mb-2 compact:mb-1 uppercase">
                  PILIH KELAS AWAL:
                </label>
                <div className="grid grid-cols-2 gap-3 compact:gap-2">
                  {AVATAR_OPTIONS.map((opt) => (
                    <div
                      key={opt.id}
                      onClick={() => setSelectedAvatar(opt.id)}
                      className={`p-3 compact:p-2 rounded-sm border-2 cursor-pointer transition flex items-center space-x-3 compact:space-x-2 ${
                        selectedAvatar === opt.id
                          ? `${opt.color} shadow-[0_0_0_1px_#fde047]`
                          : 'rpg-subpanel hover:border-[#cfa044]'
                      }`}
                    >
                      <div className="w-9 h-9 compact:w-7 compact:h-7 rpg-portrait flex items-center justify-center text-base compact:text-xs shrink-0">
                        {opt.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="font-pixel font-bold text-xs compact:text-[10px] text-[#fef3c7] truncate">{opt.name}</div>
                        <div className="text-[10px] compact:text-[8px] text-[#c4b293]">LV.1 NOVICE</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end compact:hidden">
              <button
                onClick={handleFinish}
                className="rpg-btn rpg-btn-gold px-6 py-2.5 text-xs font-bold cursor-pointer"
              >
                MULAI PETUALANGAN ⚔️
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="text-center border-b-2 border-[#4d3b2a] pb-3.5">
              <span className="text-[10px] uppercase tracking-widest text-[#c4b5fd] font-pixel">
                📜 KRONIK KERAJAAN
              </span>
              <h2 className="text-lg sm:text-xl font-pixel font-bold text-[#fde047] mt-1">
                INVASI THE GLITCH
              </h2>
            </div>

            <div className="rpg-subpanel p-4 leading-relaxed text-[#e6d7c3] text-sm space-y-3">
              <p>
                Dahulu kala, setiap desa, hutan, dan benteng kristal di dunia CODEQUEST bergerak harmonis mengikuti mantra algoritma purba.
              </p>
              <p>
                Hingga <span className="text-rose-400 font-bold">The Glitch</span> meretas inti logika dunia! Mesin desa lumpuh, hutan terjebak perulangan, dan benteng kuno terancam terhapus.
              </p>
              <p className="text-[#fde047] text-xs font-semibold">
                🛡️ <span className="font-bold">{characterName}</span>, Eron the Codekeeper menantimu di Starter Village untuk memulihkan mantra kode dunia!
              </p>
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                onClick={() => setStep(1)}
                className="rpg-btn rpg-btn-wood text-[11px] font-bold px-3.5 py-2"
              >
                &larr; UBAH KARAKTER
              </button>
              <button
                onClick={handleFinish}
                className="rpg-btn rpg-btn-emerald px-6 py-2.5 text-xs font-bold"
              >
                MULAI PETUALANGAN ⚔️
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
