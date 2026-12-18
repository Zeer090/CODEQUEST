import React, { useState, useEffect } from 'react';
import { sfx } from '../../utils/soundEngine';

export default function TitleScreen({
  hasSaveData,
  playerProfile,
  isAudioMuted,
  onToggleSound,
  onContinue,
  onStartNewGame,
}) {
  const [confirmNewGame, setConfirmNewGame] = useState(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (confirmNewGame) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (hasSaveData) {
          onContinue?.();
        } else {
          onStartNewGame?.();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [hasSaveData, confirmNewGame, onContinue, onStartNewGame]);

  const level = playerProfile?.account_level || 1;
  const totalXp = playerProfile?.total_xp || 0;
  const xpInLevel = totalXp % 200;
  const xpPct = Math.min(100, Math.round((xpInLevel / 200) * 100));
  const rankTitle =
    level >= 15 ? 'GRAND ARCHITECT' : level >= 8 ? 'ARCANE CODER' : level >= 4 ? 'LOGIC KNIGHT' : 'NOVICE';

  return (
    <div className="fixed inset-0 h-full z-[130] bg-[#0b0910] text-[#f6efe2] flex flex-col justify-between overflow-hidden select-none">
      {/* 16-Bit Pixel Art Scenic Backdrop */}
      <img
        src="/assets/ui/title_bg.png?v=2"
        alt="CodeQuest Realm"
        style={{ imageRendering: 'pixelated' }}
        className="fixed inset-0 w-full h-full object-cover opacity-75 pointer-events-none"
      />
      {/* Atmospheric Vignette */}
      <div className="fixed inset-0 bg-gradient-to-b from-[#08060d]/70 via-[#0b0910]/45 to-[#08060d]/95 pointer-events-none" />

      {/* Top Bar: Version & Sound Toggle */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-5 pt-2 sm:pt-4 flex items-center justify-between gap-2 shrink-0">
        <div className="px-2 sm:px-3 py-0.5 sm:py-1 rounded-sm bg-[#14101e]/85 border border-[#cfa044]/60 text-[9px] sm:text-[10px] font-pixel text-[#fde047] tracking-wider">
          16-BIT • JS &amp; PYTHON
        </div>
        <button
          type="button"
          onClick={() => {
            sfx.unlock?.();
            onToggleSound?.();
          }}
          className="rpg-btn rpg-btn-wood px-2.5 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <span>{isAudioMuted ? '🔇' : '🔊'}</span>
          <span className="hidden xs:inline sm:inline">{isAudioMuted ? 'SUARA MATI' : 'SUARA NYALA'}</span>
        </button>
      </div>

      {/* Center: Responsive for both tall portrait & short mobile landscape (zero scroll) */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-3 sm:px-4 max-w-3xl w-full mx-auto my-auto py-1 compact:py-0">
        {/* Pixel Art CODEQUEST Logo (scales cleanly by viewport height) */}
        <div className="relative mb-1.5 sm:mb-3 compact:mb-1 animate-fade-in">
          <img
            src="/assets/ui/codequest_logo.png?v=2"
            alt="CODEQUEST Logo"
            style={{ imageRendering: 'pixelated' }}
            className="h-[22dvh] compact:h-[26dvh] min-h-[72px] max-h-[170px] sm:max-h-[210px] md:max-h-[240px] compact:max-h-[115px] w-auto object-contain mx-auto drop-shadow-[0_10px_28px_rgba(0,0,0,0.95)]"
          />
        </div>

        <p className="text-[10px] sm:text-xs md:text-sm compact:text-[9px] font-pixel text-[#fef3c7] tracking-wide mb-2.5 sm:mb-5 compact:mb-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
          PETUALANGAN RPG BELAJAR LOGIKA PEMROGRAMAN
        </p>

        {/* Save Status Card (if returning player) */}
        {hasSaveData && playerProfile && (
          <div className="relative mb-3 sm:mb-5 compact:mb-2 w-full max-w-xs sm:max-w-sm compact:max-w-xs rpg-panel px-3 py-2 sm:px-4 sm:py-3 compact:px-2.5 compact:py-1.5 flex items-center gap-3 compact:gap-2 shadow-[0_8px_28px_rgba(0,0,0,0.85)]">
            <div className="hidden sm:block compact:hidden absolute -top-2.5 left-4 px-2 py-0.5 bg-[#1c1528] border border-[#cfa044] rounded-sm text-[9px] font-pixel font-bold text-[#fde047] tracking-wider">
              💾 SAVE DATA
            </div>
            <div className="w-10 h-10 sm:w-14 sm:h-14 compact:w-9 compact:h-9 rpg-portrait p-1 compact:p-0.5 shrink-0 flex items-center justify-center">
              <img
                src="/assets/portraits/hero_happy.png"
                alt="Hero"
                style={{ imageRendering: 'pixelated' }}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex-1 text-left min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-pixel font-bold text-[#fde047] truncate">
                  {playerProfile.character_name || 'Apprentice Coder'}
                </span>
                <span className="px-1.5 py-0.5 rounded-sm bg-amber-500/20 border border-amber-400/50 text-[8px] sm:text-[9px] font-pixel font-bold text-amber-200 shrink-0">
                  LV.{level}
                </span>
              </div>
              <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-mono text-cyan-300">
                <span className="text-emerald-300 font-bold">{rankTitle}</span>
                <span>{totalXp} XP</span>
              </div>
              <div className="w-full h-1.5 sm:h-2 rpg-bar-track">
                <div
                  className="h-full rpg-bar-fill-xp transition-all duration-300"
                  style={{ width: `${Math.max(8, xpPct)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Primary Menu Buttons */}
        <div className="flex flex-row items-center justify-center gap-2.5 sm:gap-3 w-full max-w-md">
          {hasSaveData ? (
            <>
              <button
                type="button"
                onClick={() => {
                  sfx.unlock?.();
                  sfx.uiClick?.();
                  onContinue?.();
                }}
                className="flex-1 rpg-btn rpg-btn-gold px-4 sm:px-6 py-2.5 sm:py-3.5 compact:py-2 text-xs sm:text-sm compact:text-[11px] font-pixel font-bold tracking-wide shadow-[0_0_24px_rgba(250,204,21,0.35)] cursor-pointer"
              >
                ▶ CONTINUE
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.unlock?.();
                  sfx.uiClick?.();
                  setConfirmNewGame(true);
                }}
                className="rpg-btn rpg-btn-wood px-3.5 sm:px-5 py-2.5 sm:py-3.5 compact:py-2 text-[11px] sm:text-xs compact:text-[10px] font-pixel font-bold cursor-pointer shrink-0"
              >
                ⚔️ NEW GAME
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                sfx.unlock?.();
                sfx.uiClick?.();
                onStartNewGame?.();
              }}
              className="w-full max-w-xs rpg-btn rpg-btn-gold px-6 py-3 sm:py-4 text-xs sm:text-sm font-pixel font-bold tracking-wider shadow-[0_0_28px_rgba(250,204,21,0.4)] cursor-pointer animate-pulse"
            >
              ⚔️ START GAME
            </button>
          )}
        </div>

        <div className="hidden sm:block compact:hidden mt-3 text-[10px] font-mono text-slate-300/80">
          Tekan [Enter] atau [Spasi] untuk masuk ke dunia CODEQUEST
        </div>
      </div>

      {/* Bottom Feature Badges */}
      <div className="relative z-10 w-full max-w-4xl mx-auto px-3 pb-2 sm:pb-4 compact:pb-1.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5 text-[9px] sm:text-[11px] compact:text-[9px] font-mono shrink-0">
        <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded bg-[#14101e]/85 border border-slate-700/80 text-emerald-300">
          🗺️ 3 Dunia
        </span>
        <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded bg-[#14101e]/85 border border-slate-700/80 text-amber-300">
          📜 24 Quest
        </span>
        <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded bg-[#14101e]/85 border border-slate-700/80 text-cyan-300">
          💻 JS &amp; Python
        </span>
        <span className="px-2 sm:px-3 py-0.5 sm:py-1 rounded bg-[#14101e]/85 border border-slate-700/80 text-fuchsia-300">
          ⚔️ 3 Boss
        </span>
      </div>

      {/* New Game Confirmation Modal */}
      {confirmNewGame && (
        <div className="fixed inset-0 z-[140] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="rpg-panel max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 space-y-4 text-center">
            <div className="text-sm font-pixel font-bold text-[#fde047]">
              ⚔️ MULAI PETUALANGAN BARU?
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Seluruh progres akun, XP, koin, dan quest akan direset ke awal dan kamu akan membuat karakter baru.
            </p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmNewGame(false)}
                className="flex-1 rpg-btn rpg-btn-wood py-2.5 text-xs font-bold cursor-pointer"
              >
                BATAL
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmNewGame(false);
                  onStartNewGame?.();
                }}
                className="flex-1 rpg-btn rpg-btn-gold py-2.5 text-xs font-bold cursor-pointer"
              >
                MULAI BARU ▶
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
