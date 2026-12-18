import React from 'react';
import { sfx } from '../../utils/soundEngine';

export default function GameHUD({
  playerProfile,
  logicCoins = 0,
  currentArea,
  activeTab,
  setActiveTab,
  onOpenPause,
  isAudioMuted,
  onToggleSound
}) {
  const level = playerProfile?.account_level || 1;
  const currentXp = playerProfile?.total_xp || 0;
  const xpPercentage = Math.min(100, Math.round(((currentXp % 200) / 200) * 100));
  const rankTitle =
    level >= 8 ? 'Grand Architect' :
    level >= 5 ? 'Logic Knight' :
    level >= 3 ? 'Loop Ranger' :
    level >= 2 ? 'Apprentice' : 'Novice';

  const isQuestView = ['codelab', 'puzzle', 'maze', 'parsons', 'boss'].includes(activeTab);

  return (
    <header className={`relative z-30 rpg-wood-bar px-2 py-1 sm:px-4 sm:py-1.5 flex flex-nowrap items-center justify-between gap-1.5 sm:gap-3 text-[#f6efe2] select-none shrink-0 overflow-hidden ${isQuestView ? 'compact:hidden' : ''}`}>
      {/* Left: Guild Crest & Hero Stats */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-xs sm:text-base md:text-lg font-pixel font-bold text-[#fde047] drop-shadow-[0_2px_0_#09070d] whitespace-nowrap">
            ⚔️ CODEQUEST
          </span>
          <span className="hidden xl:inline text-[9px] font-pixel px-1.5 py-0.5 bg-[#12261a] text-[#4ade80] border border-[#22c55e]/50 rounded-sm">
            16-BIT
          </span>
        </div>

        {/* Compact Mobile / Landscape Phone Stats Pill */}
        <div className="flex lg:hidden items-center gap-1.5 px-2 py-0.5 rpg-subpanel text-[9px] font-pixel shrink-0">
          <span className="text-[#f59e0b] font-bold">LV.{level}</span>
          <span className="text-slate-500">•</span>
          <span className="text-[#fde047]">🪙{logicCoins}</span>
        </div>

        {/* Hero Plaque (Desktop) */}
        <div className="hidden lg:flex items-center gap-2.5 rpg-subpanel px-2.5 py-1">
          <div className="w-8 h-8 rpg-portrait overflow-hidden flex items-center justify-center shrink-0">
            <img src="/assets/portraits/hero_normal.png" alt="Hero" className="w-full h-full object-cover pixelated" />
          </div>
          <div className="leading-tight">
            <div className="text-xs font-bold text-[#fef3c7]">
              {playerProfile?.character_name || 'Apprentice'}
            </div>
            <div className="text-[10px] font-pixel text-[#f59e0b]">
              LV.{level} • {rankTitle}
            </div>
          </div>

          {/* Segmented RPG XP Gauge */}
          <div className="flex items-center gap-1.5 ml-1">
            <div className="w-24 h-3 rpg-bar-track">
              <div
                className="rpg-bar-fill-xp h-full transition-all duration-300"
                style={{ width: `${xpPercentage}%` }}
              />
            </div>
            <span className="text-[10px] font-pixel text-[#86efac]">{currentXp}XP</span>
          </div>

          {/* Gold Coin Pouch */}
          <span className="text-[10px] font-pixel text-[#fde047] bg-[#2c1e0f] border border-[#cfa044]/70 px-2 py-0.5 rounded-sm">
            🪙 {logicCoins}
          </span>
        </div>
      </div>

      {/* Center: Region Scroll Banner */}
      <div className="hidden lg:flex items-center gap-2 px-3 py-1 rpg-subpanel text-xs">
        <span
          className="w-2.5 h-2.5 rotate-45 border border-black/60 shrink-0"
          style={{ backgroundColor: currentArea?.color || '#10b981' }}
        />
        <span className="text-[10px] font-pixel text-[#c4b293]">WILAYAH:</span>
        <span className="text-xs font-pixel font-bold text-[#fef3c7]">
          {currentArea?.name || 'Starter Village'}
        </span>
      </div>

      {/* Right: RPG Action Buttons */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {['codelab', 'puzzle', 'maze', 'parsons', 'boss'].includes(activeTab) && (
          <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rpg-subpanel text-[10px] font-pixel text-[#c4b5fd] border-[#8b5cf6]/60">
            <span>
              {activeTab === 'puzzle' ? '🧩' : activeTab === 'maze' ? '🧭' : activeTab === 'parsons' ? '🧱' : activeTab === 'boss' ? '⚔️' : '📜'}
            </span>
            <span>
              {activeTab === 'puzzle'
                ? 'FLOWCHART'
                : activeTab === 'maze'
                ? 'CODE MAZE'
                : activeTab === 'parsons'
                ? 'PARSONS'
                : activeTab === 'boss'
                ? 'BOSS ARENA'
                : 'CODE TOME'}
            </span>
          </span>
        )}

        <button
          onClick={() => {
            sfx.uiClick();
            setActiveTab('world');
          }}
          className={`rpg-btn px-2 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 sm:gap-1.5 shrink-0 ${
            activeTab === 'world' ? 'rpg-btn-gold' : 'rpg-btn-wood'
          }`}
        >
          <span>🗺️</span>
          <span className="hidden sm:inline">DUNIA</span>
        </button>

        <button
          onClick={() => {
            sfx.uiClick();
            setActiveTab('journal');
          }}
          className={`rpg-btn px-2 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-[11px] font-bold flex items-center gap-1 sm:gap-1.5 shrink-0 ${
            activeTab === 'journal' ? 'rpg-btn-gold' : 'rpg-btn-wood'
          }`}
        >
          <span>📖</span>
          <span className="hidden sm:inline">JURNAL</span>
        </button>

        <button
          onClick={onToggleSound}
          title={isAudioMuted ? 'Nyalakan Suara' : 'Matikan Suara'}
          className="rpg-btn rpg-btn-wood px-1.5 py-1 sm:px-2 sm:py-1.5 text-[11px] sm:text-xs shrink-0"
        >
          {isAudioMuted ? '🔇' : '🔊'}
        </button>

        <button
          onClick={onOpenPause}
          title="Menu Jeda [ESC]"
          className="rpg-btn rpg-btn-wood px-1.5 py-1 sm:px-2 sm:py-1.5 text-[11px] sm:text-xs shrink-0"
        >
          ⚙️
        </button>
      </div>
    </header>
  );
}
