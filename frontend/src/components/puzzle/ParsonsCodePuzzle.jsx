import React, { useState } from 'react';
import { questService } from '../../services/api';
import { getQuestGuide } from '../../data/questGuides';
import { sfx } from '../../utils/soundEngine';

const INITIAL_LINES = [
  { id: 'line-4', code: '}', tag: 'END', indent: 0 },
  { id: 'line-2', code: 'for (let i = 1; i <= 5; i++) {', tag: 'LOOP', indent: 0 },
  { id: 'line-5', code: 'console.log("BRIDGE_POWER:" + total);', tag: 'OUTPUT', indent: 0 },
  { id: 'line-1', code: 'let total = 0;', tag: 'INIT', indent: 0 },
  { id: 'line-3', code: '  total += i;', tag: 'PROSES', indent: 1 },
];

const EXPECTED_ORDER = ['line-1', 'line-2', 'line-3', 'line-4', 'line-5'];

const PYTHON_LINES = [
  { id: 'py-4', code: 'label = f"{count}:{last_scroll}"', tag: 'FORMAT', indent: 0 },
  { id: 'py-2', code: 'count = len(scrolls)', tag: 'LEN()', indent: 0 },
  { id: 'py-5', code: 'print(label)', tag: 'OUTPUT', indent: 0 },
  { id: 'py-1', code: "scrolls = ['Fire', 'Ice', 'Bolt', 'Shield']", tag: 'LIST', indent: 0 },
  { id: 'py-3', code: 'last_scroll = scrolls[-1]', tag: 'INDEX', indent: 0 },
];

const PYTHON_EXPECTED_ORDER = ['py-1', 'py-2', 'py-3', 'py-4', 'py-5'];

export default function ParsonsCodePuzzle({ quest, onComplete, onClose }) {
  const questId = quest?.id || 14;
  const guide = getQuestGuide(questId);
  const isPythonParsons = Number(questId) === 20;
  const initialLines = isPythonParsons ? PYTHON_LINES : INITIAL_LINES;
  const expectedOrder = isPythonParsons ? PYTHON_EXPECTED_ORDER : EXPECTED_ORDER;
  const targetOutput = isPythonParsons ? '4:Shield' : 'BRIDGE_POWER:15';

  // Bank (unplaced components) & Slots (flowchart assembly order)
  const [bank, setBank] = useState(initialLines);
  const [slots, setSlots] = useState(() => Array(initialLines.length).fill(null));
  const [dragPayload, setDragPayload] = useState(null); // { source: 'bank' | 'slot', id, slotIndex? }
  const [hoverSlot, setHoverSlot] = useState(null);
  const [output, setOutput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetPuzzle = () => {
    setBank(initialLines);
    setSlots(Array(initialLines.length).fill(null));
    setDragPayload(null);
    setHoverSlot(null);
    setOutput('');
    setErrorMsg('');
    setIsSuccess(false);
  };

  // Click a component in the bank to place it in the first empty slot
  const placeFromBankToFirstEmpty = (item) => {
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx === -1) return;
    const nextSlots = [...slots];
    nextSlots[emptyIdx] = item;
    setSlots(nextSlots);
    setBank((prev) => prev.filter((b) => b.id !== item.id));
    setIsSuccess(false);
    setErrorMsg('');
    sfx.uiClick();
  };

  // Remove a placed component from a slot back to the bank
  const removeSlotItem = (slotIdx) => {
    const item = slots[slotIdx];
    if (!item) return;
    const nextSlots = [...slots];
    nextSlots[slotIdx] = null;
    setSlots(nextSlots);
    setBank((prev) => [...prev, item]);
    setIsSuccess(false);
    setErrorMsg('');
  };

  // Handle drop onto a specific slot index
  const handleDropOnSlot = (targetSlotIdx) => {
    setHoverSlot(null);
    if (!dragPayload) return;

    if (dragPayload.source === 'bank') {
      const item = bank.find((b) => b.id === dragPayload.id);
      if (!item) return;
      const nextSlots = [...slots];
      const displaced = nextSlots[targetSlotIdx];
      nextSlots[targetSlotIdx] = item;
      setSlots(nextSlots);
      setBank((prev) => {
        const filtered = prev.filter((b) => b.id !== item.id);
        return displaced ? [...filtered, displaced] : filtered;
      });
    } else if (dragPayload.source === 'slot') {
      const fromIdx = dragPayload.slotIndex;
      if (fromIdx === targetSlotIdx || fromIdx === undefined) return;
      const nextSlots = [...slots];
      const temp = nextSlots[targetSlotIdx];
      nextSlots[targetSlotIdx] = nextSlots[fromIdx];
      nextSlots[fromIdx] = temp;
      setSlots(nextSlots);
    }

    setDragPayload(null);
    setIsSuccess(false);
    setErrorMsg('');
  };

  // Handle drop back onto the component bank
  const handleDropOnBank = () => {
    if (!dragPayload || dragPayload.source !== 'slot') return;
    removeSlotItem(dragPayload.slotIndex);
    setDragPayload(null);
  };

  const executeCode = async () => {
    if (slots.some((s) => s === null)) {
      sfx.errorBuzz();
      setIsSuccess(false);
      setErrorMsg(`Susun semua ${slots.length} komponen kode ke dalam slot flowchart terlebih dahulu!`);
      return;
    }

    const joined = slots.map((l) => l.code).join('\n');

    if (isPythonParsons) {
      setIsRunning(true);
      setErrorMsg('');
      try {
        const res = await questService.runCodeSandbox(joined, questId, 'python');
        if (res?.success) {
          const out = String(res.output ?? res.stdout ?? '').trim();
          setOutput(out || '(tidak ada output)');
          const orderMatches = slots.every((l, idx) => l && l.id === expectedOrder[idx]);
          if (orderMatches && out === targetOutput) {
            sfx.successFanfare();
            setIsSuccess(true);
            setErrorMsg('');
          } else {
            sfx.errorBuzz();
            setIsSuccess(false);
            setErrorMsg('Urutan komponen Python belum tepat! Susun list scrolls, len(), indeks [-1], label, lalu print(label).');
          }
        } else {
          sfx.errorBuzz();
          setOutput('');
          setIsSuccess(false);
          setErrorMsg(res?.stderr || res?.error || 'Error saat menjalankan kode Python di sandbox.');
        }
      } catch (err) {
        sfx.errorBuzz();
        setOutput('');
        setIsSuccess(false);
        setErrorMsg(err?.response?.data?.message || err.message || 'Sandbox Python tidak dapat dijangkau.');
      } finally {
        setIsRunning(false);
      }
      return;
    }

    const logs = [];
    const customConsole = {
      log: (...args) => logs.push(args.join(' ')),
    };

    try {
      const fn = new Function('console', joined);
      fn(customConsole);
      const out = logs.join('\n').trim();
      setOutput(out || '(tidak ada output)');

      const orderMatches = slots.every((l, idx) => l && l.id === expectedOrder[idx]);
      if (orderMatches && out === targetOutput) {
        sfx.successFanfare();
        setIsSuccess(true);
        setErrorMsg('');
      } else {
        sfx.errorBuzz();
        setIsSuccess(false);
        setErrorMsg('Urutan komponen loop belum tepat! Pastikan inisialisasi, for loop, body, kurung tutup, dan console.log berurutan.');
      }
    } catch (err) {
      sfx.errorBuzz();
      setOutput('');
      setIsSuccess(false);
      setErrorMsg(`Error Eksekusi: ${err.message}`);
    }
  };

  const handleSubmit = async () => {
    if (!isSuccess || isSubmitting) return;
    setIsSubmitting(true);
    try {
      let res = null;
      try {
        res = await questService.submitPuzzleCompletion(questId, 0, 30);
      } catch {
        res = null; // allow graceful offline completion in App.jsx
      }
      if (onComplete) await onComplete(questId, 100, res);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0b0910] text-[#f6efe2] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 compact:px-2.5 compact:py-1 rpg-wood-bar shrink-0">
        <div className="flex items-center gap-3 compact:gap-2 min-w-0">
          <div className="w-9 h-9 compact:w-6 compact:h-6 rpg-portrait flex items-center justify-center text-lg compact:text-xs shrink-0">
            🧱
          </div>
          <div className="min-w-0">
            <div className="text-[10px] compact:hidden font-pixel font-bold uppercase text-[#fde047]">
              MISI #{questId} • PARSONS RUNE PUZZLE
            </div>
            <h2 className="text-sm sm:text-base compact:text-[11px] font-pixel font-bold text-[#fef3c7] truncate">
              <span className="hidden compact:inline text-[#fde047]">#{questId} • </span>
              {quest?.name || quest?.title || 'The Loop Bridge'}
            </h2>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="rpg-btn rpg-btn-wood px-3 py-1.5 compact:px-2 compact:py-1 text-[11px] compact:text-[10px] font-bold flex items-center gap-1 shrink-0"
          >
            <span className="compact:hidden">✕ KEMBALI KE DUNIA</span>
            <span className="hidden compact:inline">&larr; DUNIA</span>
          </button>
        )}
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 compact:grid-cols-12 lg:grid-cols-12 gap-4 compact:gap-1.5 p-4 compact:p-1.5 overflow-y-auto compact:overflow-hidden">
        {/* Left: Instructions */}
        <div className="compact:col-span-4 lg:col-span-5 flex flex-col gap-3 compact:gap-1.5 compact:min-h-0 compact:overflow-hidden">
          <div className="rpg-panel p-4 compact:p-2 text-xs compact:text-[10px] space-y-2.5 compact:space-y-1 compact:flex-1 compact:min-h-0 compact:overflow-hidden">
            <div className="font-bold text-amber-300 uppercase tracking-wider compact:text-[9px]">Studi Kasus</div>
            <p className="text-slate-300 leading-relaxed compact:leading-tight">{guide.caseStudy}</p>
            <div className="font-bold text-violet-300 uppercase tracking-wider pt-1 compact:pt-0.5 compact:text-[9px]">Cara Menyusun</div>
            <ul className="list-disc pl-4 space-y-1 compact:space-y-0.5 text-slate-300 compact:leading-tight">
              {guide.instructions.map((inst, i) => (
                <li key={i}>{inst}</li>
              ))}
            </ul>
            <div className="mt-3 compact:mt-1.5 p-3 compact:p-1.5 rounded-lg bg-slate-950 border border-slate-800">
              <div className="text-[11px] compact:text-[8px] text-slate-400 uppercase font-bold mb-1 compact:mb-0">Target Output</div>
              <code className="text-emerald-400 font-mono text-sm compact:text-[11px]">{targetOutput}</code>
            </div>
          </div>

          {output && (
            <div className="bg-[#0f172a] border border-slate-700/80 rounded-xl p-4 compact:p-1.5 shrink-0">
              <div className="text-[11px] compact:text-[8px] text-slate-400 uppercase font-bold mb-1 compact:mb-0">Hasil Eksekusi</div>
              <pre className="text-sm compact:text-[11px] font-mono text-cyan-300">{output}</pre>
            </div>
          )}
        </div>

        {/* Right: Component Palette + Flowchart Assembly Slots */}
        <div className="compact:col-span-8 lg:col-span-7 flex flex-col rpg-panel overflow-hidden compact:min-h-0">
          <div className="px-4 py-2.5 compact:px-2 compact:py-1 bg-[#16111f] border-b-2 border-[#4d3b2a] flex items-center justify-between gap-2 shrink-0">
            <span className="text-xs compact:text-[10px] font-pixel font-bold text-[#fde047] truncate">
              🧩 SUSUN KOMPONEN KODE
            </span>
            <div className="flex items-center gap-2 compact:gap-1.5 shrink-0">
              <button
                onClick={resetPuzzle}
                className="rpg-btn rpg-btn-wood px-2.5 py-1.5 compact:px-2 compact:py-0.5 text-[11px] compact:text-[9px] font-bold flex items-center gap-1"
              >
                🔄 RESET
              </button>
              <button
                onClick={executeCode}
                disabled={isRunning}
                className="rpg-btn rpg-btn-arcane px-3.5 py-1.5 compact:px-2.5 compact:py-0.5 text-[11px] compact:text-[9px] font-bold flex items-center gap-1 disabled:opacity-50"
              >
                ▶ {isRunning ? 'JALAN...' : 'EKSEKUSI'}
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 p-4 compact:p-1.5 bg-[#090e1a] space-y-4 compact:space-y-0 compact:flex compact:flex-col compact:gap-1.5 overflow-y-auto compact:overflow-hidden">
            {/* 1. Bank Komponen (Drag or Click to place) */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDropOnBank}
              className="p-3 compact:p-1.5 rounded-xl compact:rounded-lg bg-slate-950/80 border border-slate-800 shrink-0"
            >
              <div className="flex items-center justify-between mb-2 compact:mb-1">
                <span className="text-[11px] compact:text-[9px] font-bold uppercase tracking-wider text-violet-300">
                  Komponen Kode (Ketuk / seret)
                </span>
                <span className="text-[10px] compact:text-[9px] text-slate-400">
                  {bank.length}/{initialLines.length}
                </span>
              </div>

              {bank.length === 0 ? (
                <div className="py-3 compact:py-1 text-center text-xs compact:text-[10px] text-emerald-400/80 border border-dashed border-emerald-500/30 rounded-lg">
                  ✓ Semua komponen sudah dipasang!
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 compact:gap-1">
                  {bank.map((item) => (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDragPayload({ source: 'bank', id: item.id })}
                      onDragEnd={() => {
                        setDragPayload(null);
                        setHoverSlot(null);
                      }}
                      onClick={() => placeFromBankToFirstEmpty(item)}
                      title="Seret ke slot flowchart atau klik untuk pasang"
                      className="flex items-center gap-2 compact:gap-1 px-3 py-2 compact:px-1.5 compact:py-0.5 rounded-lg compact:rounded bg-slate-900 border border-violet-500/40 hover:border-violet-400 hover:bg-slate-800/90 cursor-grab active:cursor-grabbing transition shadow-sm"
                    >
                      <span className="text-slate-500 select-none text-xs compact:hidden">⋮⋮</span>
                      <span className="px-1.5 py-0.5 compact:px-1 compact:py-0 rounded bg-violet-500/20 text-violet-300 text-[9px] compact:text-[8px] font-bold uppercase">
                        {item.tag}
                      </span>
                      <code className="font-mono text-xs compact:text-[10px] text-cyan-200 whitespace-pre">
                        {item.code.trim()}
                      </code>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Flowchart Assembly Slots */}
            <div className="space-y-1.5 compact:space-y-0 compact:flex-1 compact:min-h-0 compact:flex compact:flex-col compact:justify-between">
              <div className="text-[11px] compact:hidden font-bold uppercase tracking-wider text-amber-300 mb-1">
                Alur Susunan Flowchart (Atas → Bawah)
              </div>

              {slots.map((slotItem, idx) => {
                const isOver = hoverSlot === idx;
                return (
                  <React.Fragment key={`slot-${idx}`}>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (hoverSlot !== idx) setHoverSlot(idx);
                      }}
                      onDragLeave={() => {
                        if (hoverSlot === idx) setHoverSlot(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropOnSlot(idx);
                      }}
                      className={`flex items-center justify-between gap-3 compact:gap-2 px-3.5 py-2.5 compact:px-2 compact:py-1 rounded-lg compact:rounded border-2 compact:border transition-all ${
                        slotItem
                          ? isOver
                            ? 'bg-violet-950/50 border-violet-400'
                            : 'bg-slate-900/95 border-cyan-500/40 hover:border-cyan-400/70'
                          : isOver
                          ? 'bg-violet-500/15 border-dashed border-violet-400 scale-[1.01]'
                          : 'bg-slate-950/60 border-dashed border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 compact:w-4 compact:h-4 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-[11px] compact:text-[9px] font-bold text-amber-300 shrink-0">
                          {idx + 1}
                        </span>

                        {slotItem ? (
                          <div
                            draggable
                            onDragStart={() =>
                              setDragPayload({ source: 'slot', id: slotItem.id, slotIndex: idx })
                            }
                            onDragEnd={() => {
                              setDragPayload(null);
                              setHoverSlot(null);
                            }}
                            className="flex items-center gap-2.5 cursor-grab active:cursor-grabbing min-w-0"
                          >
                            <span className="text-slate-500 select-none">⋮⋮</span>
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 text-[9px] font-bold uppercase shrink-0">
                              {slotItem.tag}
                            </span>
                            <code className="font-mono text-sm compact:text-[10px] text-cyan-100 whitespace-pre truncate">
                              {slotItem.code}
                            </code>
                          </div>
                        ) : (
                          <span className="text-xs compact:text-[10px] text-slate-500 italic">
                            Langkah #{idx + 1}...
                          </span>
                        )}
                      </div>

                      {slotItem && (
                        <button
                          type="button"
                          onClick={() => removeSlotItem(idx)}
                          title="Kembalikan ke komponen"
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 text-xs cursor-pointer shrink-0"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {idx < slots.length - 1 && (
                      <div className="flex justify-center text-slate-600 text-xs compact:text-[8px] leading-none select-none">
                        ↓
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <div className="p-3 compact:px-2 compact:py-1 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 compact:gap-1.5 shrink-0">
            <div className="text-xs compact:text-[10px] truncate">
              {isSuccess ? (
                <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                  {isPythonParsons
                    ? '✓ Susunan flowchart Python tepat! Gulungan perpustakaan tersusun rapi.'
                    : '✓ Susunan flowchart Loop tepat! Jembatan siap diaktifkan.'}
                </span>
              ) : errorMsg ? (
                <span className="text-amber-300 font-semibold flex items-center gap-1.5">
                  ⚠️ {errorMsg}
                </span>
              ) : (
                <span className="text-slate-400">
                  Seret komponen kode ke slot alur (1–{slots.length}) lalu klik Eksekusi Mantra.
                </span>
              )}
            </div>

            {isSuccess && (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
              >
                ✨ {isSubmitting ? 'Menyimpan...' : `SUBMIT & KLAIM +${quest?.xp_reward || 150} XP`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
