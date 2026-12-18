import React, { useState, useEffect } from 'react';
import { sfx } from '../../utils/soundEngine';

const COMPACT_PAGE_SIZE = 6;

export default function QuestJournalView({ quests, currentQuest, onSelectQuest, onClose }) {
  const [filterType, setFilterType] = useState('all');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-height: 560px) and (orientation: landscape)');
    const sync = () => setIsCompact(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      mq.removeEventListener?.('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  const getChapterNum = (q) => {
    const id = Number(q.id);
    if (id >= 19) return 3;
    if (id >= 13) return 2;
    return 1;
  };

  const filteredQuests = quests.filter((q) => {
    if (chapterFilter !== 'all' && getChapterNum(q) !== Number(chapterFilter)) return false;
    if (filterType === 'all') return true;
    if (filterType === 'active') return q.progress_status === 'available' || q.progress_status === 'in_progress';
    if (filterType === 'completed') return q.progress_status === 'completed' || q.progress_status === 'mastered';
    if (filterType === 'locked') return q.progress_status === 'locked';
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredQuests.length / COMPACT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleQuests = isCompact
    ? filteredQuests.slice(safePage * COMPACT_PAGE_SIZE, (safePage + 1) * COMPACT_PAGE_SIZE)
    : filteredQuests;

  const setFilterSafe = (fn) => {
    fn();
    setPage(0);
  };

  return (
    <div className="rpg-panel p-5 compact:p-2 space-y-4 compact:space-y-1.5 text-[#f6efe2] compact:h-full compact:flex compact:flex-col compact:overflow-hidden">
      {/* Tome Header */}
      <div className="flex flex-wrap compact:flex-nowrap justify-between items-center border-b-2 border-[#4d3b2a] pb-3.5 compact:pb-1.5 gap-3 compact:gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="hidden compact:inline-flex rpg-btn rpg-btn-wood px-2 py-1 text-[9px] font-bold shrink-0 cursor-pointer"
            >
              &larr; DUNIA
            </button>
          )}
          <div className="min-w-0">
            <span className="compact:hidden text-[10px] font-pixel px-2 py-0.5 bg-[#2c1e0f] text-[#fde047] border border-[#cfa044] rounded-sm">
              📜 KITAB PETUALANGAN GUILD
            </span>
            <h2 className="text-lg sm:text-xl compact:text-xs font-pixel font-bold text-[#fde047] mt-1.5 compact:mt-0 truncate">
              JURNAL MISI CODEQUEST
            </h2>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap compact:flex-nowrap gap-1.5 compact:gap-1 text-[11px] shrink-0">
          {[
            { key: 'all', label: 'SEMUA' },
            { key: 'active', label: 'AKTIF' },
            { key: 'completed', label: 'SELESAI' },
            { key: 'locked', label: 'TERKUNCI' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                sfx.uiClick();
                setFilterSafe(() => setFilterType(tab.key));
              }}
              className={`rpg-btn px-2.5 py-1 compact:px-2 compact:py-0.5 text-[10px] compact:text-[9px] font-bold cursor-pointer ${
                filterType === tab.key ? 'rpg-btn-gold' : 'rpg-btn-wood'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chapter Filter Pills + Compact Pagination */}
      <div className="flex flex-wrap compact:flex-nowrap items-center justify-between gap-2 compact:gap-1 shrink-0">
        <div className="flex flex-wrap compact:flex-nowrap gap-2 compact:gap-1">
          {[
            { key: 'all', label: '🌍 Semua', full: '🌍 Semua Wilayah' },
            { key: '1', label: '🏡 Ch.1', full: '🏡 Ch.1 Starter Village (JS)' },
            { key: '2', label: '🌲 Ch.2', full: '🌲 Ch.2 Logic Forest (JS)' },
            { key: '3', label: '🏰 Ch.3', full: '🏰 Ch.3 Arcane Citadel (Python)' },
          ].map((ch) => (
            <button
              key={ch.key}
              onClick={() => {
                sfx.uiClick();
                setFilterSafe(() => setChapterFilter(ch.key));
              }}
              className={`rpg-btn px-3 py-1 compact:px-2 compact:py-0.5 text-[10px] compact:text-[9px] font-bold cursor-pointer ${
                chapterFilter === ch.key ? 'rpg-btn-arcane' : 'rpg-btn-wood'
              }`}
            >
              <span className="compact:hidden">{ch.full}</span>
              <span className="hidden compact:inline">{ch.label}</span>
            </button>
          ))}
        </div>

        {/* Zero-Scroll Pagination on Compact Mobile Landscape */}
        {isCompact && totalPages > 1 && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => {
                sfx.uiClick();
                setPage((p) => Math.max(0, p - 1));
              }}
              className="rpg-btn rpg-btn-wood px-2 py-0.5 text-[9px] font-bold disabled:opacity-40 cursor-pointer"
            >
              ◀
            </button>
            <span className="text-[9px] font-pixel text-[#fde047] px-1">
              {safePage + 1}/{totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => {
                sfx.uiClick();
                setPage((p) => Math.min(totalPages - 1, p + 1));
              }}
              className="rpg-btn rpg-btn-wood px-2 py-0.5 text-[9px] font-bold disabled:opacity-40 cursor-pointer"
            >
              ▶
            </button>
          </div>
        )}
      </div>

      {/* Quest Entries (Desktop: scrollable list; Compact Mobile: 3x2 paginated zero-scroll grid) */}
      <ul className="space-y-3 compact:space-y-0 compact:grid compact:grid-cols-3 compact:grid-rows-2 compact:gap-1.5 compact:flex-1 compact:min-h-0 max-h-[480px] compact:max-h-none overflow-y-auto compact:overflow-hidden pr-2 compact:pr-0">
        {visibleQuests.map((q) => {
          const isLocked = q.progress_status === 'locked';
          const isDone = q.progress_status === 'completed' || q.progress_status === 'mastered';
          const isMastered = q.progress_status === 'mastered';
          const chNum = getChapterNum(q);

          return (
            <li
              key={q.id}
              onClick={() => {
                if (!isLocked) {
                  sfx.uiClick();
                  onSelectQuest(q.id);
                } else {
                  sfx.errorBuzz();
                }
              }}
              className={`p-3.5 compact:p-2 rpg-subpanel transition flex flex-col md:flex-row compact:flex-col md:items-center compact:items-stretch justify-between gap-3 compact:gap-1 ${
                isLocked
                  ? 'opacity-55 cursor-not-allowed'
                  : currentQuest?.id === q.id
                  ? 'border-[#fde047] shadow-[0_0_0_1px_#fde047] cursor-pointer'
                  : 'hover:border-[#cfa044] cursor-pointer'
              }`}
            >
              <div className="space-y-1 compact:space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 compact:gap-1">
                  <span className="font-pixel font-bold text-xs sm:text-sm compact:text-[10px] text-[#fef3c7] truncate">
                    {isMastered ? '⭐' : isDone ? '✅' : isLocked ? '🔒' : '⚡'} #{q.sort_order} {q.name}
                  </span>
                  <span className={`compact:hidden text-[9px] font-pixel px-2 py-0.5 rounded-sm border ${
                    chNum === 3
                      ? 'bg-[#2a173b] text-[#e9d5ff] border-[#a855f7]/60'
                      : chNum === 2
                      ? 'bg-[#102a22] text-[#6ee7b7] border-[#10b981]/50'
                      : 'bg-[#2c1e0f] text-[#fde68a] border-[#cfa044]/50'
                  }`}>
                    {chNum === 3 ? 'CH.3 • PYTHON' : `CH.${chNum} • JS`}
                  </span>
                  <span className="compact:hidden text-[9px] font-pixel px-2 py-0.5 bg-[#1e1828] text-[#c4b293] border border-[#4d3b2a] uppercase rounded-sm">
                    {q.quest_type}
                  </span>
                </div>
                <p className="text-xs compact:text-[9px] text-[#d6c7b2] leading-relaxed compact:leading-tight compact:line-clamp-2">
                  {q.description}
                </p>

                {q.prerequisites && q.prerequisites.length > 0 && isLocked && (
                  <div className="compact:hidden text-[11px] font-pixel text-[#f59e0b] pt-1">
                    SYARAT: SELESAIKAN #{q.prerequisites[0].required_order} {q.prerequisites[0].required_name}
                  </div>
                )}
              </div>

              {/* Reward & Status */}
              <div className="flex md:flex-col compact:flex-row items-center md:items-end compact:items-center justify-between md:justify-center compact:justify-between gap-1.5 shrink-0 border-t md:border-t-0 compact:border-t border-[#3b2c1e] pt-2 md:pt-0 compact:pt-1">
                <span className="text-xs compact:text-[9px] font-pixel font-bold text-[#fde047]">+{q.xp_reward} XP</span>
                <span
                  className={`text-[10px] compact:text-[8px] font-pixel font-bold px-2.5 compact:px-1.5 py-0.5 rounded-sm border ${
                    isMastered
                      ? 'bg-[#2c1e0f] text-[#fde047] border-[#cfa044]'
                      : isDone
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                      : isLocked
                      ? 'text-[#7c6d5c] border-transparent'
                      : 'bg-sky-950 text-sky-300 border-sky-500/60'
                  }`}
                >
                  {isMastered ? 'MASTERED' : isDone ? 'SELESAI' : isLocked ? 'TERKUNCI' : 'LACAK →'}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
