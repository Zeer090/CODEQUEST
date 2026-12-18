import React from 'react';
import { sfx } from '../../utils/soundEngine';

export default function PauseMenu({ isOpen, onClose, isMuted, onToggleSound, volume, onVolumeChange, onRespawn, onReturnToTitle }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4 animate-fade-in select-none overflow-hidden">
      <div className="w-full max-w-md compact:max-w-xl max-h-[94dvh] overflow-hidden rpg-panel p-4 sm:p-6 compact:p-3.5 text-[#f6efe2]">
        {/* Title */}
        <div className="text-center border-b-2 border-[#4d3b2a] pb-4 compact:pb-2 mb-4 compact:mb-2.5">
          <h2 className="text-lg compact:text-sm font-pixel font-bold text-[#fde047]">⚔️ MENU JEDA PETUALANG</h2>
          <p className="text-[11px] compact:hidden text-[#c4b293] mt-1">CODEQUEST — 16-Bit Fantasy Coding RPG</p>
        </div>

        {/* Action Buttons (2-column on compact mobile landscape so zero scroll) */}
        <div className="flex flex-col gap-3 compact:grid compact:grid-cols-12 compact:gap-2.5">
          <div className="flex flex-col gap-3 compact:gap-2 compact:col-span-7">
            <button
              onClick={() => {
                sfx.uiClick();
                onClose();
              }}
              className="w-full py-2.5 compact:py-2 px-4 rpg-btn rpg-btn-emerald font-bold text-xs compact:text-[11px] flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>▶ LANJUTKAN PETUALANGAN</span>
              <span className="text-[10px] compact:hidden opacity-85">[ESC]</span>
            </button>

            {/* Sound Controls */}
            <div className="p-3.5 compact:p-2 rpg-subpanel flex flex-col gap-2 compact:gap-1">
              <div className="flex items-center justify-between text-xs compact:text-[10px]">
                <span className="font-pixel text-[11px] compact:text-[10px] text-[#ebd9b8]">AUDIO &amp; MUSIK:</span>
                <button
                  onClick={onToggleSound}
                  className={`px-2.5 py-0.5 rounded-sm text-[10px] compact:text-[9px] font-pixel font-bold border cursor-pointer ${
                    isMuted
                      ? 'bg-rose-950 text-rose-300 border-rose-600'
                      : 'bg-emerald-950 text-emerald-300 border-emerald-600'
                  }`}
                >
                  {isMuted ? 'MUTE' : 'AKTIF'}
                </button>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={volume}
                onChange={onVolumeChange}
                disabled={isMuted}
                className="w-full accent-[#eab308] cursor-pointer disabled:opacity-40"
              />
            </div>

            <div className="flex flex-col gap-2.5 compact:grid compact:grid-cols-2 compact:gap-2">
              {/* Teleport to spawn */}
              <button
                onClick={() => {
                  sfx.teleport();
                  if (onRespawn) onRespawn();
                  onClose();
                }}
                className="w-full py-2 compact:py-1.5 px-3 rpg-btn rpg-btn-wood text-[11px] compact:text-[10px] font-bold cursor-pointer"
              >
                🧭 RESPAWN DESA
              </button>

              {/* Return to Title Screen */}
              {onReturnToTitle && (
                <button
                  onClick={() => {
                    sfx.uiClick();
                    onReturnToTitle();
                  }}
                  className="w-full py-2 compact:py-1.5 px-3 rpg-btn rpg-btn-gold text-[11px] compact:text-[10px] font-bold cursor-pointer"
                >
                  🏰 LAYAR UTAMA
                </button>
              )}
            </div>
          </div>

          {/* Controls Cheat Sheet */}
          <div className="p-3.5 compact:p-2.5 rpg-subpanel text-xs compact:col-span-5 flex flex-col justify-center">
            <div className="font-pixel text-[11px] compact:text-[10px] text-[#fde047] mb-2 compact:mb-1.5">PANDUAN KONTROL:</div>
            <div className="grid grid-cols-2 compact:grid-cols-1 gap-2 compact:gap-1.5 text-[#ebd9b8] text-[11px] compact:text-[10px]">
              <div><kbd className="rpg-kbd">WASD</kbd> / Joystick Jalan</div>
              <div><kbd className="rpg-kbd">E</kbd> / Aksi Bicara</div>
              <div><kbd className="rpg-kbd">J</kbd> Jurnal Misi</div>
              <div><kbd className="rpg-kbd">ESC</kbd> Menu Jeda</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
