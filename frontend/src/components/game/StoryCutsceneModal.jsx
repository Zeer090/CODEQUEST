import React, { useState, useEffect } from 'react';
import { sfx } from '../../utils/soundEngine';

function getSpeakerVoiceId(speakerName = '', speakerSide = 'left') {
  const lower = String(speakerName).toLowerCase();
  if (lower.includes('glitch')) return 'boss_glitch';
  if (lower.includes('raja bug')) return 'boss_raja_bug';
  if (lower.includes('null architect')) return 'boss_null_architect';
  if (lower.includes('tetua') || lower.includes('kronik')) return 'elder';
  if (lower.includes('eron')) return 'eron';
  if (lower.includes('nova')) return 'nova';
  if (lower.includes('lyra')) return 'lyra';
  if (lower.includes('pyra')) return 'master_pyra';
  if (lower.includes('vex')) return 'archivist_vex';
  if (lower.includes('ranger')) return 'ranger';
  if (speakerSide === 'left') return 'hero';
  return 'eron';
}

export default function StoryCutsceneModal({ story, onClose }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);

  useEffect(() => {
    setSlideIdx(0);
    setTypedLen(0);
  }, [story?.id]);

  const currentFullText = story?.slides?.[slideIdx]?.text || '';
  const isTyping = typedLen < currentFullText.length;

  useEffect(() => {
    setTypedLen(0);
  }, [slideIdx, story?.id]);

  useEffect(() => {
    if (!story || typedLen >= currentFullText.length) return;
    const timer = setTimeout(() => {
      const nextLen = Math.min(currentFullText.length, typedLen + 2);
      const ch = currentFullText[typedLen] || '';
      if (ch.trim() !== '' && typedLen % 6 === 0) {
        const currentSlide = story?.slides?.[slideIdx];
        const voiceId = getSpeakerVoiceId(currentSlide?.speakerName, currentSlide?.speakerSide);
        sfx.npcVoice?.(voiceId);
      }
      setTypedLen(nextLen);
    }, 22);
    return () => clearTimeout(timer);
  }, [story, slideIdx, typedLen, currentFullText]);

  useEffect(() => {
    if (!story) return;
    const handleKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (isTyping) {
          setTypedLen(currentFullText.length);
          return;
        }
        if (slideIdx < story.slides.length - 1) {
          sfx.uiClick?.();
          setSlideIdx((prev) => prev + 1);
        } else {
          sfx.successFanfare?.();
          onClose?.();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        sfx.uiClick?.();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [story, slideIdx, isTyping, currentFullText.length, onClose]);

  if (!story || !story.slides || story.slides.length === 0) return null;

  const slide = story.slides[slideIdx] || story.slides[0];
  const isLast = slideIdx >= story.slides.length - 1;
  const leftActive = slide.speakerSide === 'left';
  const rightActive = slide.speakerSide === 'right';

  const leftImg = slide.leftPortrait || story.leftDefault?.portrait;
  const rightImg = slide.rightPortrait || story.rightDefault?.portrait;

  const handleNext = () => {
    if (isTyping) {
      setTypedLen(currentFullText.length);
      return;
    }
    if (!isLast) {
      sfx.uiClick?.();
      setSlideIdx((prev) => prev + 1);
    } else {
      sfx.successFanfare?.();
      onClose?.();
    }
  };

  return (
    <div className="fixed inset-0 h-full z-[120] bg-black/90 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 compact:p-1.5 animate-fade-in overflow-hidden">
      <div
        className={`relative w-full max-w-3xl max-h-[96dvh] rounded-xl border-2 border-[#cfa044] bg-gradient-to-b ${
          story.themeGradient || 'from-[#1a102b] via-[#110d1e] to-[#08070f]'
        } shadow-[0_0_60px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col`}
      >
        {/* Top Story Banner */}
        <div className="px-3.5 py-2 sm:px-5 sm:py-2.5 bg-[#120d1c]/95 border-b-2 border-[#4d3b2a] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div
              className="text-[9px] sm:text-[10px] font-pixel font-bold uppercase tracking-widest truncate"
              style={{ color: story.accentColor || '#fde047' }}
            >
              {story.badge}
            </div>
            <h2 className="text-xs sm:text-sm md:text-base font-pixel font-bold text-[#fef3c7] truncate">
              {story.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              sfx.uiClick?.();
              onClose?.();
            }}
            className="rpg-btn rpg-btn-wood px-2.5 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-[11px] font-bold shrink-0 cursor-pointer"
          >
            SKIP ⏭
          </button>
        </div>

        {/* Visual Novel Character Stage (height-driven so mobile landscape never overflows) */}
        <div className="relative h-[30dvh] compact:h-[26dvh] min-h-[82px] max-h-[210px] px-5 sm:px-14 flex items-end justify-between overflow-hidden select-none shrink-0">
          {story.bgImage && (
            <>
              <img
                src={story.bgImage}
                alt="Scene Backdrop"
                style={{ imageRendering: 'pixelated' }}
                className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-40"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e0b16] via-transparent to-[#120d1c]/70" />
            </>
          )}
          {/* Subtle atmospheric glow */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 opacity-25"
            style={{
              background: `radial-gradient(circle at 50% 100%, ${story.accentColor || '#fde047'}, transparent 70%)`,
            }}
          />

          {/* Left Character (Hero) */}
          <div
            className={`relative flex flex-col items-center transition-all duration-300 pb-2 ${
              leftActive
                ? 'scale-105 opacity-100 z-10'
                : 'scale-90 opacity-45 grayscale-[30%] z-0'
            }`}
          >
            <div
              className={`p-1.5 rounded-xl border-2 transition-all ${
                leftActive
                  ? 'bg-[#1c1528]/90 border-[#fde047] shadow-[0_0_24px_rgba(253,224,71,0.35)]'
                  : 'bg-[#120e1a]/70 border-slate-700/60'
              }`}
            >
              <img
                src={leftImg}
                alt={story.leftDefault?.name || 'Hero'}
                style={{ imageRendering: 'pixelated' }}
                className="w-[21dvh] h-[21dvh] min-w-[60px] min-h-[60px] max-w-[140px] max-h-[140px] object-contain"
              />
            </div>
          </div>

          {/* VS / Story Divider Spark */}
          <div className="self-center text-xs font-pixel text-amber-300/40 tracking-widest hidden sm:block">
            ✦ ✦ ✦
          </div>

          {/* Right Character (Boss / Chapter Mentor) */}
          <div
            className={`relative flex flex-col items-center transition-all duration-300 pb-2 ${
              rightActive
                ? 'scale-105 opacity-100 z-10'
                : 'scale-90 opacity-45 grayscale-[30%] z-0'
            }`}
          >
            <div
              className={`p-1.5 rounded-xl border-2 transition-all ${
                rightActive
                  ? 'bg-[#1c1528]/90 border-[#fde047] shadow-[0_0_24px_rgba(253,224,71,0.35)]'
                  : 'bg-[#120e1a]/70 border-slate-700/60'
              }`}
            >
              <img
                src={rightImg}
                alt={slide.speakerName || story.rightDefault?.name || 'Karakter'}
                style={{ imageRendering: 'pixelated' }}
                className="w-[21dvh] h-[21dvh] min-w-[60px] min-h-[60px] max-w-[140px] max-h-[140px] object-contain"
              />
            </div>
          </div>
        </div>

        {/* Bottom Dialogue Panel */}
        <div className="px-3.5 py-2.5 sm:px-5 sm:py-3.5 bg-[#0e0b16]/95 border-t-2 border-[#cfa044]/70 space-y-1.5 sm:space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] sm:text-[11px] font-pixel font-bold text-[#fde047] truncate">
                {slide.speakerName}
              </span>
              {slide.speakerRole && (
                <span className="text-[10px] sm:text-[11px] text-slate-400 font-mono truncate">
                  • {slide.speakerRole}
                </span>
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] font-mono text-slate-400 shrink-0">
              {slideIdx + 1} / {story.slides.length}
            </span>
          </div>

          <p
            onClick={() => isTyping && setTypedLen(currentFullText.length)}
            className="text-xs sm:text-sm md:text-[15px] text-[#f6efe2] leading-snug sm:leading-relaxed min-h-[38px] sm:min-h-[48px] cursor-pointer"
          >
            {currentFullText.slice(0, typedLen)}
            {isTyping && <span className="inline-block w-1.5 h-3.5 ml-1 bg-[#fde047] animate-pulse align-middle" />}
          </p>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="hidden lg:inline text-[10px] font-mono text-slate-500">
              Tekan [Enter] / [Spasi] untuk lanjut • [Esc] untuk lewati
            </span>
            <span className="lg:hidden text-[9px] font-mono text-slate-500">
              Ketuk teks untuk percepat
            </span>
            <button
              type="button"
              onClick={handleNext}
              className={`rpg-btn ${
                isLast ? 'rpg-btn-gold' : 'rpg-btn-arcane'
              } px-3.5 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-bold cursor-pointer shrink-0`}
            >
              {isLast ? 'SELESAI & LANJUTKAN ✨' : 'LANJUT ▶'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
