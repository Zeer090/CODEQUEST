import React, { useState, useEffect } from 'react';
import { eventBridge } from '../../game/events/EventBridge';

export const QUEST_TARGET_LOCATIONS = {
  1: { npc: 'Eron the Codekeeper', location: "Eron's Sanctuary (Utara)", x: 688, y: 316 },
  2: { npc: 'Milo the Courier', location: 'East Plaza (Timur)', x: 940, y: 460 },
  3: { npc: 'Eron / Prasasti Purba', location: "Eron's Sanctuary (Utara)", x: 688, y: 316 },
  4: { npc: 'Nova the Engineer', location: 'Central Plaza', x: 590, y: 420 },
  5: { npc: 'Eron the Codekeeper', location: "Eron's Sanctuary (Utara)", x: 688, y: 316 },
  6: { npc: 'Silas the Merchant', location: 'Training Yard (Tenggara)', x: 920, y: 700 },
  7: { npc: 'Milo the Courier', location: 'East Plaza (Timur)', x: 940, y: 460 },
  8: { npc: 'Lyra the Botanist', location: 'Community Garden (Barat)', x: 280, y: 560 },
  9: { npc: 'Nova the Engineer', location: 'Central Plaza', x: 590, y: 420 },
  10: { npc: 'Eron the Codekeeper', location: "Eron's Sanctuary (Utara)", x: 688, y: 316 },
  11: { npc: 'The Glitch Sovereign', location: 'Forest Trail (Timur)', x: 1090, y: 384 },
  12: { npc: 'Eron the Codekeeper', location: "Eron's Sanctuary (Utara)", x: 688, y: 316 },
  13: { npc: 'Nova the Engineer', location: 'Kamp Penjelajah (Map 2)', x: 576, y: 1024 },
  14: { npc: 'Nova the Engineer', location: 'Kamp Penjelajah (Map 2)', x: 576, y: 1024 },
  15: { npc: 'Lyra the Botanist', location: 'Hutan Kristal (Map 2)', x: 1696, y: 608 },
  16: { npc: 'Eron the Codekeeper', location: 'Reruntuhan Kuno (Map 2)', x: 1248, y: 992 },
  17: { npc: 'Lyra the Botanist', location: 'Hutan Kristal (Map 2)', x: 1696, y: 608 },
  18: { npc: 'Raja Bug', location: 'Arena Boss (Map 2)', x: 1568, y: 128 },
  19: { npc: 'Master Pyra', location: 'Gerbang Sakura Arcane (Map 3)', x: 320, y: 704 },
  20: { npc: 'Archivist Vex', location: 'Perpustakaan Sihir (Map 3)', x: 592, y: 1136 },
  21: { npc: 'Eron the Codekeeper', location: 'Altar Mana (Map 3)', x: 1280, y: 704 },
  22: { npc: 'Lyra the Botanist', location: 'Taman Kristal Arcane (Map 3)', x: 1568, y: 1024 },
  23: { npc: 'Nova the Engineer', location: 'Bengkel Modular (Map 3)', x: 688, y: 352 },
  24: { npc: 'The Null Architect', location: 'Benteng Arena Utara (Map 3)', x: 1568, y: 288 },
};

export default function QuestTracker({ trackedQuest, onOpenJournal }) {
  const [playerPos, setPlayerPos] = useState({ x: 192, y: 752 });
  const [currentScene, setCurrentScene] = useState('LogicForestScene');
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const unsubMove = eventBridge.on('player-moved', (pos) => {
      setPlayerPos({ x: pos.x, y: pos.y });
    });
    const unsubMap = eventBridge.on('map-changed', (data) => {
      if (data?.scene) setCurrentScene(data.scene);
    });
    return () => {
      unsubMove();
      unsubMap();
    };
  }, []);

  if (!trackedQuest) return null;

  const qId = Number(trackedQuest.id);
  const isMap2Quest = qId >= 13 && qId <= 18;
  const isMap3Quest = qId >= 19;
  const target =
    currentScene === 'LogicForestScene' && qId >= 13
      ? { npc: '🌀 Portal Timur → Map 2', location: 'Masuk Logic Forest Deep', x: 1200, y: 448 }
      : currentScene === 'LogicForestDeepScene' && qId < 13
      ? { npc: '🌀 Portal Barat → Map 1', location: 'Kembali ke Starter Village', x: 80, y: 1136 }
      : currentScene === 'LogicForestDeepScene' && isMap3Quest
      ? { npc: '🌀 Portal Timur → Map 3', location: 'Masuk Arcane Citadel (Python)', x: 1688, y: 128 }
      : currentScene === 'ArcaneCitadelScene' && !isMap3Quest
      ? { npc: '🌀 Portal Barat → Map 2', location: 'Kembali ke Logic Forest Deep', x: 80, y: 752 }
      : QUEST_TARGET_LOCATIONS[trackedQuest.id] || {
          npc: 'NPC Terkait',
          location: 'Logic Forest',
          x: 688,
          y: 316,
        };

  const dx = target.x - playerPos.x;
  const dy = target.y - playerPos.y;
  const distPx = Math.hypot(dx, dy);
  const distSteps = Math.max(1, Math.round(distPx / 32));
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  const isNear = distPx <= 115;

  const isDone = trackedQuest.progress_status === 'completed' || trackedQuest.progress_status === 'mastered';

  return (
    <div className="absolute top-2 right-2 sm:top-3 sm:right-3 z-30 origin-top-right scale-[0.65] sm:scale-[0.78] lg:scale-100 w-56 sm:w-60 rpg-panel px-3 py-2 text-[#f6efe2] select-none">
      {/* Compact RPG Header */}
      <div className="flex items-center justify-between gap-1 text-[10px] font-pixel">
        <span className="text-[#fde047] font-bold flex items-center gap-1">
          <span>🧭</span>
          <span>MISI #{trackedQuest.id}</span>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenJournal}
            className="text-[#ebd9b8] hover:text-[#fde047] underline underline-offset-2 cursor-pointer"
          >
            [J]
          </button>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="text-[#c4b293] hover:text-white px-1 cursor-pointer"
            title={collapsed ? 'Perluas' : 'Lipat'}
          >
            {collapsed ? '▾' : '▴'}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="mt-1.5 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-bold text-[#fef3c7] truncate">
              {trackedQuest.name}
            </span>
            <span className="text-[10px] font-pixel text-[#4ade80] shrink-0">
              +{trackedQuest.xp_reward || 50}XP
            </span>
          </div>

          {/* Brass Compass & Target */}
          <div className="flex items-center gap-2 rpg-subpanel px-2 py-1.5">
            <div
              className={`w-6 h-6 rounded-sm flex items-center justify-center shrink-0 border ${
                isNear
                  ? 'bg-emerald-900/60 border-emerald-400 text-emerald-300'
                  : 'bg-[#2c1e0f] border-[#cfa044] text-[#fde047]'
              }`}
            >
              {isNear ? (
                <span className="text-[11px] font-pixel font-bold">✓</span>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  className="w-3.5 h-3.5 transition-transform duration-150"
                  style={{ transform: `rotate(${angleDeg}deg)` }}
                  fill="currentColor"
                >
                  <path d="M12 2L19 20L12 16L5 20L12 2Z" />
                </svg>
              )}
            </div>

            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-[11px] font-bold text-[#7dd3fc] truncate">
                {target.npc}
              </div>
              <div className="text-[10px] text-[#c4b293] truncate">
                {isDone
                  ? '✓ Selesai'
                  : isNear
                  ? 'Dekat! Tekan [E]'
                  : `${distSteps}m • ${target.location}`}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
