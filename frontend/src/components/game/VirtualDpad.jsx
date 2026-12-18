import React, { useEffect, useRef, useState } from 'react';

const MAX_RADIUS = 34;
const DEADZONE = 0.14;

export default function VirtualDpad({
  onDirection,
  onInteract,
  onOpenJournal,
  onOpenPause,
  hidden = false,
}) {
  const [isMobileOrTouch, setIsMobileOrTouch] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [isActive, setIsActive] = useState(false);

  const baseRef = useRef(null);
  const pointerIdRef = useRef(null);

  useEffect(() => {
    const check = () => {
      const hasTouch =
        typeof window !== 'undefined' &&
        ('ontouchstart' in window || navigator.maxTouchPoints > 0);
      const isCompact = typeof window !== 'undefined' && window.innerWidth <= 1024;
      setIsMobileOrTouch(hasTouch || isCompact);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Reset joystick if hidden while being dragged
  useEffect(() => {
    if (hidden) {
      pointerIdRef.current = null;
      setIsActive(false);
      setKnob({ x: 0, y: 0 });
      onDirection?.(null);
    }
  }, [hidden, onDirection]);

  if (hidden || !isMobileOrTouch) return null;

  const updateStickFromPointer = (clientX, clientY) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    const clampedDist = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0 ? Math.sin(angle) * clampedDist : 0;

    setKnob({ x: kx, y: ky });

    const norm = clampedDist / MAX_RADIUS;
    if (norm < DEADZONE) {
      onDirection?.(null);
    } else {
      // Smooth normalized analog vector (magnitude 0..1)
      const scaled = (norm - DEADZONE) / (1 - DEADZONE);
      onDirection?.({
        x: Number((Math.cos(angle) * scaled).toFixed(3)),
        y: Number((Math.sin(angle) * scaled).toFixed(3)),
      });
    }
  };

  const handlePointerDown = (e) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setIsActive(true);
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = null;
    setIsActive(false);
    setKnob({ x: 0, y: 0 });
    onDirection?.(null);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 sm:bottom-4 z-30 px-4 sm:px-6 flex items-end justify-between select-none touch-none">
      {/* Kiri: Analog Virtual Joystick (360° Halus) */}
      <div
        ref={baseRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
        aria-label="Joystick Gerakan"
        className={`pointer-events-auto relative w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center backdrop-blur-[2px] border-2 transition-opacity duration-150 touch-none ${
          isActive
            ? 'bg-[#14101e]/75 border-[#fde047]/80 opacity-95 shadow-[0_0_20px_rgba(250,204,21,0.28)]'
            : 'bg-[#14101e]/50 border-[#cfa044]/45 opacity-75 shadow-lg'
        }`}
      >
        {/* Inner guide ring */}
        <div className="pointer-events-none absolute inset-3 rounded-full border border-[#cfa044]/20" />

        {/* Subtle 4-way tick dots */}
        <span className="pointer-events-none absolute top-2 w-1 h-1 rounded-full bg-[#fde047]/45" />
        <span className="pointer-events-none absolute bottom-2 w-1 h-1 rounded-full bg-[#fde047]/45" />
        <span className="pointer-events-none absolute left-2 w-1 h-1 rounded-full bg-[#fde047]/45" />
        <span className="pointer-events-none absolute right-2 w-1 h-1 rounded-full bg-[#fde047]/45" />

        {/* Movable Thumbstick Knob */}
        <div
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
          className={`pointer-events-none w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 flex items-center justify-center ${
            isActive
              ? 'bg-gradient-to-b from-[#fef08a] to-[#d97706] border-white/80 shadow-[0_0_14px_rgba(250,204,21,0.65)]'
              : 'bg-gradient-to-b from-[#fde047]/85 to-[#b45309]/85 border-[#fef08a]/70 shadow-md transition-transform duration-150 ease-out'
          }`}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-white/25" />
        </div>
      </div>

      {/* Kanan: Tombol Aksi & Shortcut Mini */}
      <div className="pointer-events-auto flex items-end gap-2.5 opacity-85">
        <div className="flex flex-col gap-1.5">
          {onOpenJournal && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpenJournal();
              }}
              title="Jurnal Misi"
              aria-label="Jurnal Misi"
              className="w-9 h-9 rounded-full bg-[#14101e]/70 active:bg-[#38bdf8]/35 border border-[#cfa044]/50 text-xs flex items-center justify-center backdrop-blur-[2px] shadow"
            >
              📖
            </button>
          )}
          {onOpenPause && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onOpenPause();
              }}
              title="Pause"
              aria-label="Pause"
              className="w-9 h-9 rounded-full bg-[#14101e]/70 active:bg-amber-500/35 border border-[#cfa044]/50 text-xs flex items-center justify-center backdrop-blur-[2px] shadow"
            >
              ⏸
            </button>
          )}
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onInteract();
          }}
          title="Interaksi [E]"
          aria-label="Interaksi"
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-b from-[#fde047]/90 to-[#d97706]/90 active:scale-95 text-[#1a0f04] font-pixel font-bold border-2 border-[#fef08a]/85 shadow-[0_0_18px_rgba(250,204,21,0.4)] flex flex-col items-center justify-center leading-none backdrop-blur-[2px]"
        >
          <span className="text-base sm:text-lg">🖐️</span>
          <span className="text-[8px] sm:text-[9px] mt-0.5 tracking-tight">AKSI</span>
        </button>
      </div>
    </div>
  );
}
