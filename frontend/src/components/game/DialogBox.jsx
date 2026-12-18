import React, { useState, useEffect, useRef } from 'react';
import { sfx } from '../../utils/soundEngine';

export default function DialogBox({ dialogData, onClose, onOpenChallenge, onOpenPuzzle, onOpenBoss, onOpenMaze, onOpenParsons, onOpenShop }) {
  // All hooks MUST be called unconditionally before any early return
  const mountTimeRef = useRef(Date.now());
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const {
    npcId = 'eron',
    name = '',
    role = '',
    portrait = '',
    dialogText = '',
    questId = 0,
    questStatus = 'available',
    hasCodeChallenge = false
  } = dialogData || {};

  const isDone = questStatus === 'completed' || questStatus === 'mastered';
  const isLocked = questStatus === 'locked';
  const isPuzzleQuest = Number(questId) === 2;
  const isMazeQuest = Number(questId) === 13 || Number(questId) === 22;
  const isParsonsQuest = Number(questId) === 14 || Number(questId) === 20;
  const isBossQuest = Number(questId) === 11 || Number(questId) === 18 || Number(questId) === 24;

  useEffect(() => {
    if (!dialogData) {
      setDisplayedText('');
      setIsTyping(false);
      return;
    }

    mountTimeRef.current = Date.now();
    const fullText = dialogText || '';
    setDisplayedText('');
    setIsTyping(true);

    let idx = 0;
    const interval = setInterval(() => {
      idx += 1;
      setDisplayedText(fullText.slice(0, idx));

      const ch = fullText[idx - 1];
      if (ch && ch !== ' ' && idx % 3 === 1) {
        sfx.npcVoice(npcId);
      }

      if (idx >= fullText.length) {
        clearInterval(interval);
        setIsTyping(false);
      }
    }, 24);

    return () => clearInterval(interval);
  }, [dialogData, dialogText, npcId]);

  const finishTypingNow = () => {
    setDisplayedText(dialogText || '');
    setIsTyping(false);
  };

  useEffect(() => {
    if (!dialogData) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      // E / Space / Enter: skip typing first if still typing, otherwise open challenge or close dialog
      if (e.key === 'Enter' || e.code === 'KeyE' || e.code === 'Space' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        e.stopPropagation();

        // Guard: ignore keydown for first 280ms so the opening keypress doesn't skip/close it
        if (Date.now() - mountTimeRef.current < 280) {
          return;
        }

        if (isTyping) {
          finishTypingNow();
          return;
        }

        if (hasCodeChallenge && !isDone && !isLocked) {
          if (isPuzzleQuest) {
            if (onOpenPuzzle) onOpenPuzzle(questId);
            else if (onOpenChallenge) onOpenChallenge(questId);
          } else if (isMazeQuest) {
            if (onOpenMaze) onOpenMaze(questId);
            else if (onOpenChallenge) onOpenChallenge(questId);
          } else if (isParsonsQuest) {
            if (onOpenParsons) onOpenParsons(questId);
            else if (onOpenChallenge) onOpenChallenge(questId);
          } else if (isBossQuest) {
            if (onOpenBoss) onOpenBoss(questId);
            else if (onOpenChallenge) onOpenChallenge(questId);
          } else {
            if (onOpenChallenge) onOpenChallenge(questId);
          }
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [dialogData, onClose, onOpenChallenge, onOpenPuzzle, onOpenBoss, onOpenMaze, onOpenParsons, hasCodeChallenge, isDone, isLocked, isPuzzleQuest, isMazeQuest, isParsonsQuest, isBossQuest, questId, isTyping, dialogText]);

  if (!dialogData) return null;

  return (
    <div className="absolute inset-x-0 bottom-2 sm:bottom-4 compact:bottom-1.5 z-40 flex justify-center px-2 sm:px-4 pointer-events-auto animate-fade-in">
      <div className="w-full max-w-3xl max-h-[82dvh] overflow-hidden rpg-panel p-3 sm:p-4 md:p-5 compact:p-2.5 flex flex-row gap-3 sm:gap-4 compact:gap-2.5 items-start text-[#f6efe2]">
        {/* Gilded Brass NPC Portrait */}
        <div className="relative flex-shrink-0 w-16 h-16 sm:w-24 sm:h-24 md:w-28 md:h-28 compact:w-16 compact:h-16 rpg-portrait overflow-hidden flex items-center justify-center p-1">
          {portrait ? (
            <img
              src={portrait}
              alt={name}
              style={{ imageRendering: 'pixelated' }}
              className="w-full h-full object-contain"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          ) : (
            <div className="text-3xl font-pixel font-bold text-[#fde047]">{name ? name[0] : 'N'}</div>
          )}
          <div className="absolute bottom-0 inset-x-0 bg-[#cfa044] text-[9px] font-pixel text-center font-bold text-[#1c1107] py-0.5">
            NPC
          </div>
        </div>

        {/* Dialog Content */}
        <div className="flex-1 min-w-0 w-full flex flex-col justify-between min-h-[116px]">
          <div>
            {/* Header: Name, Role & Quest Status */}
            <div className="flex flex-wrap items-center justify-between border-b-2 border-[#4d3b2a] pb-2 mb-2.5 gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h3 className="text-sm sm:text-base font-pixel font-bold text-[#fde047] truncate">
                  ✦ {name}
                </h3>
                <span className="text-[11px] px-2 py-0.5 rpg-subpanel text-[#ebd9b8] shrink-0">
                  {role}
                </span>
              </div>
              {questId > 0 && (
                <span className={`text-[10px] px-2.5 py-0.5 rounded-sm font-pixel font-bold uppercase shrink-0 border ${
                  isDone
                    ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/70'
                    : isLocked
                    ? 'bg-[#1a1524] text-[#9c8d7b] border-[#4d3b2a]'
                    : 'bg-[#2c1e0f] text-[#fde047] border-[#cfa044]'
                }`}>
                  MISI #{questId} • {isDone ? '✓ SELESAI' : isLocked ? '🔒 TERKUNCI' : '⚡ AKTIF'}
                </span>
              )}
            </div>

            {/* Typewriter Dialog Text */}
            <p
              onClick={() => {
                if (isTyping) finishTypingNow();
              }}
              title={isTyping ? 'Klik untuk percepat teks' : undefined}
              className={`text-sm sm:text-[15px] text-[#f6efe2] leading-relaxed min-h-[54px] ${
                isTyping ? 'cursor-pointer' : ''
              }`}
            >
              "{displayedText}
              {isTyping && <span className="inline-block w-2 h-4 ml-0.5 bg-[#fde047] animate-pulse align-middle" />}
              {!isTyping && '"'}
            </p>
          </div>

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t-2 border-[#4d3b2a] mt-2">
            <span className="text-[11px] text-[#c4b293] hidden sm:inline">
              {isTyping
                ? 'Tekan [E] untuk tampilkan semua'
                : <>Tekan <kbd className="rpg-kbd">E</kbd> atau <kbd className="rpg-kbd">ESC</kbd></>}
            </span>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                className="rpg-btn rpg-btn-wood px-3 py-1.5 text-[11px] font-bold"
              >
                TUTUP [ESC]
              </button>

              {npcId === 'guard' && onOpenShop && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    sfx.uiClick();
                    onOpenShop();
                  }}
                  className="rpg-btn rpg-btn-gold px-3.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5"
                >
                  <span>🛍️ TOKO SILAS</span>
                </button>
              )}

              {hasCodeChallenge && !isDone && !isLocked && (
                isPuzzleQuest ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sfx.uiClick();
                      if (onOpenPuzzle) onOpenPuzzle(questId);
                    }}
                    className="rpg-btn rpg-btn-arcane px-4 py-1.5 text-[11px] font-bold flex items-center gap-1.5"
                  >
                    <span>🧩 FLOWCHART</span>
                    <span className="text-[10px] opacity-85">[E]</span>
                  </button>
                ) : isMazeQuest ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sfx.uiClick();
                      if (onOpenMaze) onOpenMaze(questId);
                    }}
                    className="rpg-btn rpg-btn-emerald px-4 py-1.5 text-[11px] font-bold flex items-center gap-1.5"
                  >
                    <span>🧭 CODE MAZE</span>
                    <span className="text-[10px] opacity-85">[E]</span>
                  </button>
                ) : isParsonsQuest ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sfx.uiClick();
                      if (onOpenParsons) onOpenParsons(questId);
                    }}
                    className="rpg-btn rpg-btn-arcane px-4 py-1.5 text-[11px] font-bold flex items-center gap-1.5"
                  >
                    <span>🧱 PARSONS</span>
                    <span className="text-[10px] opacity-85">[E]</span>
                  </button>
                ) : isBossQuest ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sfx.uiClick();
                      if (onOpenBoss) onOpenBoss(questId);
                    }}
                    className="rpg-btn rpg-btn-crimson px-4 py-1.5 text-[11px] font-bold flex items-center gap-1.5"
                  >
                    <span>⚔️ TANTANG BOSS!</span>
                    <span className="text-[10px] opacity-85">[E]</span>
                  </button>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      sfx.uiClick();
                      if (onOpenChallenge) onOpenChallenge(questId);
                    }}
                    className="rpg-btn rpg-btn-emerald px-4 py-1.5 text-[11px] font-bold flex items-center gap-1.5"
                  >
                    <span>📜 BUKA CODE LAB</span>
                    <span className="text-[10px] opacity-85">[E]</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
