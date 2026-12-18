import React, { useState } from 'react';
import { getQuestGuide } from '../../data/questGuides';
import { sfx } from '../../utils/soundEngine';

// Blok flowchart algoritma pengantaran kurir dengan simbol flowchart standar:
// - 'io'      -> Jajar Genjang (Parallelogram) untuk Input / Output
// - 'process' -> Persegi Panjang (Rectangle) untuk Proses
// - 'sub'     -> Persegi Panjang bergaris ganda samping (Subroutine / Aksi)
const INITIAL_NODES = [
  {
    id: 'n3',
    stepType: 'AKSI / SUBPROSES',
    shape: 'sub',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    text: 'Serahkan paket kristal ke Penjaga Gerbang Hutan',
    correctOrder: 3,
  },
  {
    id: 'n1',
    stepType: 'INPUT',
    shape: 'io',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    text: 'Ambil kristal energi dari gudang penyimpanan',
    correctOrder: 1,
  },
  {
    id: 'n4',
    stepType: 'OUTPUT',
    shape: 'io',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    text: 'Cetak & minta tanda terima stempel logis',
    correctOrder: 4,
  },
  {
    id: 'n2',
    stepType: 'PROSES',
    shape: 'process',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    text: 'Berjalan melintasi jalan setapak batu utara',
    correctOrder: 2,
  },
];

function FlowchartShapeSVG({ shape, strokeColor, fillColor, isHovered }) {
  const dash = isHovered ? '8 5' : undefined;
  return (
    <svg
      viewBox="0 0 520 76"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none"
    >
      {shape === 'io' && (
        // Simbol Jajar Genjang (Input / Output)
        <polygon
          points="32,3 514,3 488,73 6,73"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeDasharray={dash}
          strokeLinejoin="round"
        />
      )}
      {shape === 'process' && (
        // Simbol Persegi Panjang (Proses)
        <rect
          x="10"
          y="3"
          width="500"
          height="70"
          rx="4"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeDasharray={dash}
        />
      )}
      {shape === 'sub' && (
        // Simbol Subproses / Aksi (Persegi Panjang + 2 garis vertikal sisi)
        <>
          <rect
            x="10"
            y="3"
            width="500"
            height="70"
            rx="4"
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeDasharray={dash}
          />
          <line x1="26" y1="3" x2="26" y2="73" stroke={strokeColor} strokeWidth="2.2" />
          <line x1="494" y1="3" x2="494" y2="73" stroke={strokeColor} strokeWidth="2.2" />
        </>
      )}
    </svg>
  );
}

export default function VisualSequencePuzzle({ quest, onComplete, onClose }) {
  const [nodes, setNodes] = useState(INITIAL_NODES);
  const [dragIndex, setDragIndex] = useState(null);
  const [hoverIndex, setHoverIndex] = useState(null);
  const [activeStepIdx, setActiveStepIdx] = useState(-1);
  const [isSimulating, setIsSimulating] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const guide = getQuestGuide(quest?.id || 2);

  const swapOrMoveNode = (fromIdx, toIdx) => {
    if (isSuccess || isSimulating) return;
    if (fromIdx === null || toIdx === null || fromIdx === toIdx) return;
    if (toIdx < 0 || toIdx >= nodes.length) return;

    const updated = [...nodes];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    setNodes(updated);
    setFeedback(null);
    sfx.uiClick();
  };

  const handleDragStart = (e, idx) => {
    if (isSuccess || isSimulating) return;
    setDragIndex(idx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    if (hoverIndex !== idx) setHoverIndex(idx);
  };

  const handleDrop = (e, dropIdx) => {
    e.preventDefault();
    const rawFrom = e.dataTransfer.getData('text/plain');
    const fromIdx = dragIndex !== null ? dragIndex : (rawFrom !== '' ? Number(rawFrom) : null);
    setDragIndex(null);
    setHoverIndex(null);
    if (fromIdx !== null && !Number.isNaN(fromIdx)) {
      swapOrMoveNode(fromIdx, dropIdx);
    }
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setHoverIndex(null);
  };

  const runFlowchart = () => {
    if (isSuccess || isSimulating) return;
    setIsSimulating(true);
    setFeedback(null);
    sfx.compileRun();

    let step = 0;
    const timer = setInterval(() => {
      setActiveStepIdx(step);

      if (nodes[step].correctOrder !== step + 1) {
        clearInterval(timer);
        setTimeout(() => {
          setIsSimulating(false);
          setActiveStepIdx(-1);
          sfx.errorBuzz();
          setFeedback({
            type: 'error',
            message: `Alur terhenti di Langkah ${step + 1}: "${nodes[step].text}" belum tepat pada posisi ini. Susun ulang agar alur mengalir logis dari MULAI hingga SELESAI!`,
          });
        }, 350);
        return;
      }

      step += 1;
      if (step >= nodes.length) {
        clearInterval(timer);
        setTimeout(() => {
          setIsSimulating(false);
          setActiveStepIdx(-1);
          setIsSuccess(true);
          setFeedback({
            type: 'success',
            message: 'Luar biasa! Flowchart algoritma sekuensial berjalan mulus dari MULAI hingga SELESAI. Mesin kurir kembali beroperasi!',
          });
          if (onComplete) onComplete();
        }, 300);
      }
    }, 260);
  };

  const resetPuzzle = () => {
    if (isSimulating) return;
    sfx.uiClick();
    setNodes(INITIAL_NODES);
    setFeedback(null);
    setIsSuccess(false);
    setActiveStepIdx(-1);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 compact:p-2 compact:h-full compact:overflow-hidden flex flex-col space-y-5 compact:space-y-1.5">
      {/* Header */}
      <div className="border-b border-slate-800 pb-3 compact:pb-1.5 flex flex-wrap compact:flex-nowrap justify-between items-start compact:items-center gap-3 compact:gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="hidden compact:inline-flex rpg-btn rpg-btn-wood px-2 py-1 text-[10px] font-bold items-center gap-1 shrink-0"
            >
              &larr; DUNIA
            </button>
          )}
          <div className="min-w-0">
            <span className="compact:hidden text-[11px] font-mono uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 px-2.5 py-0.5 rounded font-bold">
              Quest #{quest?.id || 2} • Flowchart Puzzle ({guide.concept})
            </span>
            <h3 className="text-lg compact:text-xs font-bold text-amber-300 mt-1.5 compact:mt-0 font-mono truncate">
              <span className="hidden compact:inline text-indigo-300">#{quest?.id || 2} • </span>
              {quest?.name || 'The Lost Delivery'} — Susun Flowchart
            </h3>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={resetPuzzle}
            disabled={isSimulating}
            className="text-xs compact:text-[10px] px-3 py-1.5 compact:px-2 compact:py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 rounded-lg border border-slate-700 cursor-pointer font-mono transition"
          >
            🔄 Reset
          </button>
          <button
            onClick={runFlowchart}
            disabled={isSuccess || isSimulating}
            className={`hidden compact:inline-flex px-2.5 py-1 font-bold rounded-lg text-[10px] transition cursor-pointer font-mono ${
              isSuccess
                ? 'bg-emerald-700 text-white cursor-default'
                : isSimulating
                ? 'bg-amber-600 text-slate-950 cursor-wait'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
          >
            {isSuccess ? '✓ BENAR' : isSimulating ? '⏳...' : '▶ JALANKAN'}
          </button>
        </div>
      </div>

      {/* Main Layout: stacked on desktop, 2-col 1-screen on compact mobile landscape */}
      <div className="flex flex-col space-y-5 compact:space-y-0 compact:flex-1 compact:min-h-0 compact:grid compact:grid-cols-12 compact:gap-2 compact:overflow-hidden">
        {/* Left: Studi Kasus, Instruksi, Legenda */}
        <div className="flex flex-col space-y-4 compact:space-y-1.5 compact:col-span-4 compact:min-h-0 compact:overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 compact:grid-cols-1 gap-3 compact:gap-1.5 text-xs compact:text-[10px]">
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 compact:p-2 space-y-1.5 compact:space-y-0.5">
              <div className="font-mono font-bold text-sky-300 uppercase text-[11px] compact:text-[9px]">📖 Studi Kasus</div>
              <p className="text-slate-300 leading-relaxed compact:leading-tight">{guide.caseStudy}</p>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 compact:p-2 space-y-1.5 compact:space-y-0.5">
              <div className="font-mono font-bold text-amber-300 uppercase text-[11px] compact:text-[9px]">📋 Instruksi</div>
              <ul className="list-disc list-inside text-slate-300 space-y-1 compact:space-y-0.5 leading-relaxed compact:leading-tight">
                {guide.instructions.map((ins, i) => (
                  <li key={i}>{ins}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Legenda Simbol Flowchart Asli */}
          <div className="flex flex-wrap compact:grid compact:grid-cols-2 items-center justify-center compact:justify-items-start gap-4 compact:gap-1 text-[11px] compact:text-[9px] font-mono text-slate-300 bg-slate-950/60 border border-slate-800/80 rounded-lg py-2 px-3 compact:p-1.5">
            <span className="flex items-center gap-1">
              <span className="inline-block w-4 h-2.5 rounded-full border border-emerald-400 bg-emerald-950/60 shrink-0" />
              <span>Terminator</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-4 h-2.5 -skew-x-12 border border-sky-400 bg-sky-950/60 shrink-0" />
              <span>Input/Output</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-4 h-2.5 border border-purple-400 bg-purple-950/60 shrink-0" />
              <span>Proses</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-4 h-2.5 border border-amber-400 bg-amber-950/60 px-0.5 shrink-0"><span className="block w-full h-full border-x border-amber-400" /></span>
              <span>Subproses</span>
            </span>
          </div>

          {/* Compact Feedback Alert */}
          {feedback && (
            <div
              className={`hidden compact:block p-1.5 rounded text-[10px] border leading-tight ${
                feedback.type === 'success'
                  ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300'
                  : 'bg-rose-950/60 border-rose-500 text-rose-300'
              }`}
            >
              {feedback.message}
            </div>
          )}
        </div>

        {/* Right: Flowchart Canvas */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 compact:p-1.5 compact:col-span-8 compact:min-h-0 flex flex-col items-center compact:justify-between overflow-hidden">
          {/* START Terminator (Capsule / Oval) */}
          <div className="px-7 py-2 compact:px-4 compact:py-0.5 rounded-full bg-emerald-950/80 border-2 compact:border border-emerald-500/80 text-emerald-300 font-mono text-xs compact:text-[10px] font-bold shadow-lg flex items-center gap-2 shrink-0">
            <span className="w-2.5 h-2.5 compact:w-2 compact:h-2 rounded-full bg-emerald-400" />
            <span>MULAI (START): Terima Order Pengantaran</span>
          </div>

          {/* Arrow Connector */}
          <div className="flex flex-col items-center my-1 compact:my-0 text-slate-500 shrink-0">
            <div className="w-0.5 h-4 compact:h-1.5 bg-slate-600" />
            <span className="text-xs compact:text-[8px] leading-none -mt-1">▼</span>
          </div>

          {/* Draggable Flowchart Symbol Nodes */}
          <div className="w-full max-w-xl compact:max-w-none flex flex-col items-center compact:flex-1 compact:min-h-0 compact:justify-between">
            {nodes.map((node, idx) => {
              const isDragging = dragIndex === idx;
              const isHovered = hoverIndex === idx && dragIndex !== idx;
              const isSimActive = activeStepIdx === idx;

              let strokeColor = '#475569';
              let fillColor = 'rgba(15, 23, 42, 0.92)';
              if (isSuccess) {
                strokeColor = '#10b981';
                fillColor = 'rgba(6, 78, 59, 0.45)';
              } else if (isSimActive) {
                strokeColor = '#facc15';
                fillColor = 'rgba(120, 53, 15, 0.55)';
              } else if (isHovered) {
                strokeColor = '#818cf8';
                fillColor = 'rgba(49, 46, 129, 0.45)';
              }

              return (
                <React.Fragment key={node.id}>
                  <div
                    draggable={!isSuccess && !isSimulating}
                    onDragStart={(e) => handleDragStart(e, idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDrop={(e) => handleDrop(e, idx)}
                    onDragEnd={handleDragEnd}
                    className={`relative w-full min-h-[74px] compact:min-h-0 compact:h-[48px] flex items-center justify-between gap-3 compact:gap-2 px-9 py-3 compact:px-7 compact:py-1 transition-transform ${
                      isSimActive || isHovered ? 'scale-[1.02]' : ''
                    } ${
                      isDragging
                        ? 'opacity-40'
                        : isSuccess || isSimulating
                        ? ''
                        : 'cursor-grab active:cursor-grabbing'
                    }`}
                  >
                    <FlowchartShapeSVG
                      shape={node.shape}
                      strokeColor={strokeColor}
                      fillColor={fillColor}
                      isHovered={isHovered}
                    />

                    <div className="relative z-10 flex items-center gap-3 compact:gap-2 min-w-0">
                      <span className="text-slate-500 select-none text-sm compact:text-xs font-mono compact:hidden" title="Seret untuk memindahkan">
                        ⋮⋮
                      </span>
                      <span className="w-6 h-6 compact:w-5 compact:h-5 rounded-full bg-slate-800 border border-slate-600 text-slate-200 text-xs compact:text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 compact:flex compact:items-center compact:gap-1.5">
                        <span className={`inline-block text-[10px] compact:text-[8px] font-mono font-bold px-2 py-0.5 compact:px-1.5 compact:py-0 rounded border mb-1 compact:mb-0 shrink-0 ${node.badgeClass}`}>
                          {node.stepType}
                        </span>
                        <div className="text-xs sm:text-sm compact:text-[11px] font-medium font-mono leading-snug compact:leading-tight text-slate-100 compact:truncate">
                          {node.text}
                        </div>
                      </div>
                    </div>

                    {/* Quick move buttons */}
                    {!isSuccess && !isSimulating && (
                      <div className="relative z-10 flex flex-col compact:flex-row space-y-1 compact:space-y-0 compact:gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => swapOrMoveNode(idx, idx - 1)}
                          title="Naikkan langkah"
                          className="px-2 py-0.5 compact:px-1.5 compact:py-0.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-25 disabled:cursor-not-allowed text-[10px] compact:text-[9px] rounded border border-slate-700 text-slate-200 cursor-pointer"
                        >
                          ▲
                        </button>
                        <button
                          type="button"
                          disabled={idx === nodes.length - 1}
                          onClick={() => swapOrMoveNode(idx, idx + 1)}
                          title="Turunkan langkah"
                          className="px-2 py-0.5 compact:px-1.5 compact:py-0.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-25 disabled:cursor-not-allowed text-[10px] compact:text-[9px] rounded border border-slate-700 text-slate-200 cursor-pointer"
                        >
                          ▼
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Flow Connector Arrow */}
                  <div className={`flex flex-col items-center my-1 compact:my-0 shrink-0 ${isSimActive ? 'text-amber-400' : isSuccess ? 'text-emerald-400' : 'text-slate-500'}`}>
                    <div className={`w-0.5 h-4 compact:h-1.5 ${isSimActive ? 'bg-amber-400' : isSuccess ? 'bg-emerald-500' : 'bg-slate-600'}`} />
                    <span className="text-xs compact:text-[8px] leading-none -mt-1">▼</span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          {/* END Terminator (Capsule / Oval) */}
          <div className={`px-7 py-2 compact:px-4 compact:py-0.5 rounded-full border-2 compact:border font-mono text-xs compact:text-[10px] font-bold shadow-lg flex items-center gap-2 shrink-0 ${
            isSuccess
              ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300'
              : 'bg-slate-900 border-slate-700 text-slate-400'
          }`}>
            <span className={`w-2.5 h-2.5 compact:w-2 compact:h-2 rounded-full ${isSuccess ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            <span>SELESAI (END): Paket Diterima</span>
          </div>
        </div>
      </div>

      {/* Desktop Feedback Alert */}
      {feedback && (
        <div
          className={`compact:hidden p-3.5 rounded-lg text-xs border leading-relaxed ${
            feedback.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300'
              : 'bg-rose-950/60 border-rose-500 text-rose-300'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Desktop Action Footer */}
      <div className="flex compact:hidden justify-between items-center pt-1">
        <span className="text-[11px] text-slate-400 font-mono">
          Tip: Seret simbol flowchart (⋮⋮) ke posisi lain atau gunakan tombol ▲ / ▼.
        </span>
        <button
          onClick={runFlowchart}
          disabled={isSuccess || isSimulating}
          className={`px-5 py-2.5 font-bold rounded-lg text-xs transition cursor-pointer shadow-lg font-mono ${
            isSuccess
              ? 'bg-emerald-700 text-white cursor-default'
              : isSimulating
              ? 'bg-amber-600 text-slate-950 cursor-wait'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white'
          }`}
        >
          {isSuccess
            ? '✓ FLOWCHART TERBUKTI BENAR'
            : isSimulating
            ? '⏳ MENJALANKAN ALUR...'
            : '▶ JALANKAN FLOWCHART'}
        </button>
      </div>
    </div>
  );
}
