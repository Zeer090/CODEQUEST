import React, { useState, useEffect } from 'react';
import { GAME_CONFIG } from '../../game/config/gameConfig';
import { eventBridge } from '../../game/events/EventBridge';
import { QUEST_TARGET_LOCATIONS } from './QuestTracker';

export default function Minimap({ trackedQuest, currentArea }) {
  const [playerPos, setPlayerPos] = useState({ x: 192, y: 752 });
  const [isExpanded, setIsExpanded] = useState(false);
  const [mapSize, setMapSize] = useState({
    width: GAME_CONFIG.WORLD_WIDTH,
    height: GAME_CONFIG.WORLD_HEIGHT,
    isMap2: false,
  });

  useEffect(() => {
    const unsubMove = eventBridge.on('player-moved', (data) => {
      setPlayerPos({ x: data.x, y: data.y });
    });
    const unsubMap = eventBridge.on('map-changed', (data) => {
      setMapSize({
        width: data?.worldWidth || GAME_CONFIG.WORLD_WIDTH,
        height: data?.worldHeight || GAME_CONFIG.WORLD_HEIGHT,
        isMap2: data?.scene === 'LogicForestDeepScene',
        isMap3: data?.scene === 'ArcaneCitadelScene',
      });
    });
    return () => {
      unsubMove();
      unsubMap();
    };
  }, []);

  const mapW = mapSize.width;
  const mapH = mapSize.height;

  const px = Math.min(100, Math.max(0, (playerPos.x / mapW) * 100));
  const py = Math.min(100, Math.max(0, (playerPos.y / mapH) * 100));

  const target = trackedQuest
    ? !mapSize.isMap2 && !mapSize.isMap3 && Number(trackedQuest.id) >= 13
      ? { npc: '🌀 Portal Timur → Map 2', x: 1200, y: 448 }
      : mapSize.isMap2 && Number(trackedQuest.id) < 13
        ? { npc: '🌀 Portal Barat → Map 1', x: 80, y: 1136 }
        : mapSize.isMap2 && Number(trackedQuest.id) >= 19
          ? { npc: '🌀 Portal Timur → Map 3', x: 1688, y: 128 }
          : mapSize.isMap3 && Number(trackedQuest.id) < 19
            ? { npc: '🌀 Portal Barat → Map 2', x: 80, y: 752 }
            : QUEST_TARGET_LOCATIONS[trackedQuest.id]
    : null;
  const tx = target ? Math.min(100, Math.max(0, (target.x / mapW) * 100)) : null;
  const ty = target ? Math.min(100, Math.max(0, (target.y / mapH) * 100)) : null;

  return (
    <div
      className={`absolute top-2 left-2 sm:top-3 sm:left-3 z-30 origin-top-left scale-[0.62] sm:scale-75 lg:scale-100 transition-all duration-200 ${isExpanded ? 'w-64 h-48' : 'w-40 h-28'
        } rpg-panel p-1.5 flex flex-col select-none`}
    >
      {/* Compact RPG Map Header */}
      <div className="flex items-center justify-between px-1 pb-1 text-[9px] font-pixel">
        <span className="text-[#fde047] font-bold truncate">
          🗺️ {currentArea?.name || 'PETA'}
        </span>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-[#ebd9b8] hover:text-[#fde047] px-1 transition cursor-pointer shrink-0 font-bold"
          title={isExpanded ? 'Perkecil Map' : 'Perbesar Map'}
        >
          {isExpanded ? '−' : '+'}
        </button>
      </div>

      {/* Framed Parchment Map Canvas */}
      <div
        className="relative flex-1 bg-[#0b0910] rounded-sm border-2 border-[#59432c] overflow-hidden bg-cover bg-center"
        style={{
          backgroundImage: mapSize.isMap3
            ? 'url(/assets/maps/arcane_citadel/preview_arcane_citadel.png)'
            : mapSize.isMap2
              ? 'url(/assets/maps/logic_forest/preview_logic_forest.png)'
              : 'url(/assets/maps/starter_village_preview.png)',
        }}
      >
        <div className="absolute inset-0 bg-slate-950/15" />

        {/* Tracked Quest Target Blip */}
        {tx !== null && ty !== null && (
          <div
            className="absolute z-10 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: `${tx}%`, top: `${ty}%` }}
            title={target?.npc}
          >
            <div className="w-3.5 h-3.5 rounded-full bg-amber-400/35 animate-ping absolute -inset-0.5" />
            <div className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-950 shadow" />
          </div>
        )}

        {/* Player Radar Blip */}
        <div
          className="absolute z-20 transform -translate-x-1/2 -translate-y-1/2 transition-all duration-150 pointer-events-none"
          style={{ left: `${px}%`, top: `${py}%` }}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white shadow-md" />
        </div>
      </div>
    </div>
  );
}
