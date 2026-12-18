import React, { useState, useEffect, useRef } from 'react';
import { questService } from '../../services/api';
import { getQuestGuide } from '../../data/questGuides';
import { sfx } from '../../utils/soundEngine';

// 6x6 Grid: 0 = open, 1 = stone wall, 'S' = start (0,0), 'G' = crystal goal (5,4)
const MAZE_GRID = [
  ['S', 0, 0, 0, 1, 0],
  [1, 1, 1, 0, 1, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 1, 1, 1, 1, 0],
  [0, 0, 1, 0, 0, 'G'],
  [1, 0, 0, 0, 1, 0],
];

const START_POS = { x: 0, y: 0 };
const GOAL_POS = { x: 5, y: 4 };

// 7x6 Crystal Maze for Quest #22 (Python)
const PYTHON_MAZE_GRID = [
  ['S', 0, 0, 1, 0, 0, 0],
  [1, 1, 0, 1, 0, 1, 0],
  [0, 0, 0, 0, 0, 1, 0],
  [0, 1, 1, 1, 0, 0, 0],
  [0, 0, 0, 1, 1, 1, 0],
  [1, 1, 0, 0, 0, 0, 'G'],
];
const PYTHON_GOAL_POS = { x: 6, y: 5 };

const MAZE_KEYWORDS = [
  { key: 'moveRight()', label: 'moveRight()', desc: '→ Kanan 1 petak', snippet: 'moveRight();\n' },
  { key: 'moveLeft()', label: 'moveLeft()', desc: '← Kiri 1 petak', snippet: 'moveLeft();\n' },
  { key: 'moveUp()', label: 'moveUp()', desc: '↑ Atas 1 petak', snippet: 'moveUp();\n' },
  { key: 'moveDown()', label: 'moveDown()', desc: '↓ Bawah 1 petak', snippet: 'moveDown();\n' },
  { key: 'for', label: 'for (...)', desc: '↻ Ulangi langkah', snippet: 'for (let i = 0; i < 2; i++) {\n  moveRight();\n}\n' },
];

const PYTHON_MAZE_KEYWORDS = [
  { key: 'move_right()', label: 'move_right()', desc: '→ Kanan 1 petak', snippet: 'move_right()\n' },
  { key: 'move_left()', label: 'move_left()', desc: '← Kiri 1 petak', snippet: 'move_left()\n' },
  { key: 'move_up()', label: 'move_up()', desc: '↑ Atas 1 petak', snippet: 'move_up()\n' },
  { key: 'move_down()', label: 'move_down()', desc: '↓ Bawah 1 petak', snippet: 'move_down()\n' },
  { key: 'for', label: 'for ... range()', desc: '↻ Ulangi langkah', snippet: 'for i in range(2):\n    move_right()\n' },
];

const STARTER_MAZE_CODE = `// Tuntun Automaton (🤖) ke Kristal Biru (💎)!
// Perintah tersedia: moveRight(), moveLeft(), moveUp(), moveDown()
// Tips: Kamu boleh pakai perulangan for!

for (let i = 0; i < 3; i++) {
  moveRight();
}
moveDown();
moveDown();
// Lanjutkan langkahmu sampai ke 💎...
`;

const PYTHON_STARTER_MAZE_CODE = `# Tuntun Golem Kristal (🤖) ke Rune Kristal (💎) di (6, 5)!
# Perintah Python: move_right(), move_left(), move_up(), move_down()
# Tips: Gunakan perulangan for i in range(N): untuk mengulang gerakan!

for i in range(2):
    move_right()
move_down()
move_down()
# Lanjutkan perjalananmu sampai ke 💎...
`;

export default function CodeMazePuzzle({ quest, onComplete, onClose }) {
  const questId = quest?.id || 13;
  const guide = getQuestGuide(questId);
  const isPythonMaze = Number(questId) === 22;
  const mazeGrid = isPythonMaze ? PYTHON_MAZE_GRID : MAZE_GRID;
  const goalPos = isPythonMaze ? PYTHON_GOAL_POS : GOAL_POS;
  const keywords = isPythonMaze ? PYTHON_MAZE_KEYWORDS : MAZE_KEYWORDS;

  const [code, setCode] = useState(isPythonMaze ? PYTHON_STARTER_MAZE_CODE : STARTER_MAZE_CODE);
  const [robotPos, setRobotPos] = useState(START_POS);
  const [trail, setTrail] = useState([START_POS]);
  const [isRunning, setIsRunning] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const timerRef = useRef(null);
  const textareaRef = useRef(null);

  const insertSnippet = (snippet) => {
    if (isRunning) return;
    const el = textareaRef.current;
    if (!el) {
      setCode((prev) => (prev.endsWith('\n') || prev === '' ? prev + snippet : prev + '\n' + snippet));
      return;
    }
    const start = el.selectionStart ?? code.length;
    const end = el.selectionEnd ?? code.length;
    const nextCode = code.slice(0, start) + snippet + code.slice(end);
    setCode(nextCode);
    setTimeout(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    }, 0);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const resetMaze = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setIsRunning(false);
    setRobotPos(START_POS);
    setTrail([START_POS]);
    setStatusMsg('');
    setIsSuccess(false);
  };

  const runMazeCode = async () => {
    if (isRunning) return;
    resetMaze();

    let moves = [];

    if (isPythonMaze) {
      const wrapped = `_moves = []
def move_right():
    if len(_moves) < 80: _moves.append('R')
def move_left():
    if len(_moves) < 80: _moves.append('L')
def move_up():
    if len(_moves) < 80: _moves.append('U')
def move_down():
    if len(_moves) < 80: _moves.append('D')

${code}

print('MOVES:' + ','.join(_moves))
`;
      setIsRunning(true);
      try {
        const res = await questService.runCodeSandbox(wrapped, null, 'python');
        if (!res?.success) {
          setIsRunning(false);
          sfx.errorBuzz();
          setStatusMsg(`Python Error: ${res?.stderr || res?.error || 'Gagal menjalankan kode Python.'}`);
          return;
        }
        const rawOut = String(res.output ?? res.stdout ?? '');
        const lines = rawOut.split(/\r?\n/);
        const moveLine = [...lines].reverse().find((l) => l.startsWith('MOVES:'));
        const raw = moveLine ? moveLine.slice('MOVES:'.length).trim() : '';
        moves = raw ? raw.split(',').filter(Boolean) : [];
      } catch (err) {
        setIsRunning(false);
        sfx.errorBuzz();
        setStatusMsg(err?.response?.data?.message || err.message || 'Sandbox Python tidak dapat dijangkau.');
        return;
      }
      setIsRunning(false);
    } else {
      // Record movement steps via sandboxed Function
      const moveRight = () => { if (moves.length < 60) moves.push('R'); };
      const moveLeft = () => { if (moves.length < 60) moves.push('L'); };
      const moveUp = () => { if (moves.length < 60) moves.push('U'); };
      const moveDown = () => { if (moves.length < 60) moves.push('D'); };

      try {
        const fn = new Function('moveRight', 'moveLeft', 'moveUp', 'moveDown', code);
        fn(moveRight, moveLeft, moveUp, moveDown);
      } catch (err) {
        sfx.errorBuzz();
        setStatusMsg(`Syntax Error: ${err.message}`);
        return;
      }
    }

    if (moves.length === 0) {
      sfx.errorBuzz();
      setStatusMsg('Belum ada perintah gerakan yang dieksekusi!');
      return;
    }

    setIsRunning(true);
    let idx = 0;
    let cur = { ...START_POS };
    const visited = [{ ...START_POS }];

    const stepNext = () => {
      if (idx >= moves.length) {
        setIsRunning(false);
        if (cur.x === goalPos.x && cur.y === goalPos.y) {
          sfx.successFanfare();
          setIsSuccess(true);
          setStatusMsg(`Berhasil mencapai Kristal Biru dalam ${moves.length} langkah!`);
        } else {
          sfx.errorBuzz();
          setStatusMsg(`Automaton berhenti di (${cur.x}, ${cur.y}), belum mencapai Kristal (${goalPos.x}, ${goalPos.y}).`);
        }
        return;
      }

      const dir = moves[idx++];
      const next = { ...cur };
      if (dir === 'R') next.x += 1;
      if (dir === 'L') next.x -= 1;
      if (dir === 'U') next.y -= 1;
      if (dir === 'D') next.y += 1;

      if (
        next.y < 0 ||
        next.y >= mazeGrid.length ||
        next.x < 0 ||
        next.x >= mazeGrid[0].length ||
        mazeGrid[next.y][next.x] === 1
      ) {
        setIsRunning(false);
        sfx.errorBuzz();
        setStatusMsg(`Nabrak tembok atau keluar jalur pada langkah ke-${idx}!`);
        return;
      }

      cur = next;
      visited.push({ ...cur });
      setRobotPos({ ...cur });
      setTrail([...visited]);

      if (cur.x === goalPos.x && cur.y === goalPos.y) {
        setIsRunning(false);
        sfx.successFanfare();
        setIsSuccess(true);
        setStatusMsg(`Luar biasa! Automaton mencapai Kristal Biru dalam ${idx} langkah!`);
        return;
      }

      timerRef.current = setTimeout(stepNext, 220);
    };

    timerRef.current = setTimeout(stepNext, 180);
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
            🧭
          </div>
          <div className="min-w-0">
            <div className="text-[10px] compact:hidden font-pixel font-bold uppercase text-[#fde047]">
              MISI #{questId} • LABIRIN AUTOMATON
            </div>
            <h2 className="text-sm sm:text-base compact:text-[11px] font-pixel font-bold text-[#fef3c7] truncate">
              <span className="hidden compact:inline text-[#fde047]">#{questId} • </span>
              {quest?.name || quest?.title || 'The Lake Automaton'}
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

      {/* Main Split */}
      <div className="flex-1 min-h-0 grid grid-cols-1 compact:grid-cols-12 lg:grid-cols-12 gap-4 compact:gap-1.5 p-4 compact:p-1.5 overflow-y-auto compact:overflow-hidden">
        {/* Left: 6x6 Visual Maze + Guide */}
        <div className="compact:col-span-5 lg:col-span-5 flex flex-col gap-3 compact:gap-1.5 compact:min-h-0 compact:overflow-hidden">
          <div className="rpg-panel p-4 compact:p-1.5 compact:flex-1 compact:min-h-0 compact:flex compact:flex-col compact:justify-center">
            <div className="flex items-center justify-between mb-3 compact:mb-1">
              <span className="text-xs compact:text-[9px] font-bold uppercase tracking-wider text-slate-300">
                Peta {isPythonMaze ? '7×6' : '6×6'}
              </span>
              <span className="text-[11px] compact:text-[9px] text-cyan-300 font-mono">
                🤖 ({robotPos.x},{robotPos.y}) → 💎 ({goalPos.x},{goalPos.y})
              </span>
            </div>

            <div className={`grid ${isPythonMaze ? 'grid-cols-7' : 'grid-cols-6'} gap-1.5 compact:gap-1 bg-slate-950 p-3 compact:p-1.5 rounded-lg border border-slate-800 max-w-[360px] ${isPythonMaze ? 'compact:max-w-[235px]' : 'compact:max-w-[215px]'} w-full mx-auto`}>
              {mazeGrid.map((row, y) =>
                row.map((cell, x) => {
                  const isRobot = robotPos.x === x && robotPos.y === y;
                  const isGoal = cell === 'G';
                  const isWall = cell === 1;
                  const isVisited = trail.some((t) => t.x === x && t.y === y);

                  return (
                    <div
                      key={`${x}-${y}`}
                      className={`aspect-square rounded-md compact:rounded-sm flex items-center justify-center text-lg compact:text-xs font-bold border transition-all ${
                        isWall
                          ? 'bg-slate-800 border-slate-700 text-slate-600'
                          : isRobot
                          ? 'bg-cyan-500/30 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.5)] scale-105'
                          : isGoal
                          ? 'bg-indigo-500/25 border-indigo-400 animate-pulse'
                          : isVisited
                          ? 'bg-emerald-500/15 border-emerald-500/30'
                          : 'bg-slate-900 border-slate-800/80'
                      }`}
                    >
                      {isRobot ? '🤖' : isGoal ? '💎' : isWall ? '🧱' : cell === 'S' ? '🚩' : ''}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Case Study & Instructions */}
          <div className="rpg-panel p-4 compact:p-1.5 text-xs compact:text-[9px] space-y-2 compact:space-y-0.5 shrink-0">
            <div className="font-bold text-amber-300 uppercase tracking-wider compact:hidden">Studi Kasus</div>
            <p className="text-slate-300 leading-relaxed compact:leading-tight compact:line-clamp-2">{guide.caseStudy}</p>
            <div className="font-bold text-cyan-300 uppercase tracking-wider pt-1 compact:hidden">Instruksi</div>
            <ul className="list-disc pl-4 space-y-1 text-slate-300 compact:hidden">
              {guide.instructions.map((inst, i) => (
                <li key={i}>{inst}</li>
              ))}
            </ul>
            <div className="hidden compact:block text-cyan-300/90 leading-tight">
              Ketuk tombol kata kunci di kanan untuk menyisipkan perintah, hindari 🧱, lalu tekan <strong className="text-emerald-300">JALANKAN</strong>.
            </div>
            <div className="font-bold text-emerald-300 uppercase tracking-wider pt-2 compact:hidden">
              Tutorial Cara Menggerakkan
            </div>
            <ol className="list-decimal pl-4 space-y-1.5 text-slate-300 leading-relaxed compact:hidden">
              {isPythonMaze ? (
                <>
                  <li>
                    <span className="text-white font-semibold">Gerak 1 Langkah (Python):</span> Tulis fungsi tanpa titik koma, misal{' '}
                    <code className="px-1 py-0.5 rounded bg-slate-800 text-cyan-300">move_right()</code> atau{' '}
                    <code className="px-1 py-0.5 rounded bg-slate-800 text-cyan-300">move_down()</code>.
                  </li>
                  <li>
                    <span className="text-white font-semibold">Perulangan Python:</span> Gunakan{' '}
                    <code className="px-1 py-0.5 rounded bg-slate-800 text-amber-300">for i in range(2):</code>{' '}
                    lalu beri indentasi 4 spasi pada baris di bawahnya.
                  </li>
                  <li>
                    <span className="text-white font-semibold">Hindari Tembok (🧱):</span> Arahkan 🤖 dari <code className="text-cyan-300">(0, 0)</code> ke 💎 di <code className="text-indigo-300">({goalPos.x}, {goalPos.y})</code>, lalu tekan <span className="text-cyan-300 font-semibold">JALANKAN AUTOMATON</span>.
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <span className="text-white font-semibold">Gerak 1 Langkah:</span> Tulis perintah arah dengan tanda kurung, misal{' '}
                    <code className="px-1 py-0.5 rounded bg-slate-800 text-cyan-300">moveRight();</code> atau{' '}
                    <code className="px-1 py-0.5 rounded bg-slate-800 text-cyan-300">moveDown();</code>.
                  </li>
                  <li>
                    <span className="text-white font-semibold">Gerak Berulang (Loop):</span> Gunakan{' '}
                    <code className="px-1 py-0.5 rounded bg-slate-800 text-amber-300">for (let i = 0; i &lt; 3; i++) {'{ ... }'}</code>{' '}
                    untuk mengulang gerakan sebanyak 3 kali tanpa menulis berulang.
                  </li>
                  <li>
                    <span className="text-white font-semibold">Hindari Tembok (🧱):</span> Arahkan 🤖 dari <code className="text-cyan-300">(0, 0)</code> ke 💎 di <code className="text-indigo-300">(5, 4)</code>, lalu tekan <span className="text-cyan-300 font-semibold">JALANKAN AUTOMATON</span>.
                  </li>
                </>
              )}
            </ol>
          </div>
        </div>

        {/* Right: Code Editor + Controls */}
        <div className="compact:col-span-7 lg:col-span-7 flex flex-col rpg-panel overflow-hidden compact:min-h-0">
          <div className="px-4 py-2.5 compact:px-2 compact:py-1 bg-[#16111f] border-b-2 border-[#4d3b2a] flex items-center justify-between gap-2 shrink-0">
            <span className="text-xs compact:text-[10px] font-pixel font-bold text-[#fde047] truncate">
              📜 {isPythonMaze ? 'crystal_maze.py' : 'automaton_path.js'}
            </span>
            <div className="flex items-center gap-2 compact:gap-1.5 shrink-0">
              <button
                onClick={resetMaze}
                className="rpg-btn rpg-btn-wood px-2.5 py-1 compact:px-2 compact:py-0.5 text-[11px] compact:text-[9px] font-bold flex items-center gap-1"
              >
                🔄 RESET
              </button>
              <button
                onClick={runMazeCode}
                disabled={isRunning}
                className="rpg-btn rpg-btn-emerald px-3 py-1 compact:px-2.5 compact:py-0.5 text-[11px] compact:text-[9px] font-bold flex items-center gap-1"
              >
                ▶ {isRunning ? 'JALAN...' : 'JALANKAN'}
              </button>
            </div>
          </div>

          {/* Kata Kunci Perintah (Hijau = sudah dipakai, Merah = belum dipakai, Klik untuk sisipkan) */}
          <div className="px-4 py-2.5 compact:px-2 compact:py-1 bg-[#0b1324] border-b border-slate-800 shrink-0">
            <div className="flex compact:hidden items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Kata Kunci Gerakan (Klik untuk sisipkan ke kode)
              </span>
              <span className="text-[10px] text-slate-500">
                <span className="text-emerald-400">● Dipakai</span> · <span className="text-rose-400">● Belum</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {keywords.map((kw) => {
                const used =
                  kw.key === 'for'
                    ? isPythonMaze
                      ? /\bfor\s+\w+\s+in\s+/.test(code)
                      : /\bfor\s*\(/.test(code)
                    : code.includes(kw.key);
                return (
                  <button
                    key={kw.key}
                    type="button"
                    onClick={() => insertSnippet(kw.snippet)}
                    title={`Klik untuk menyisipkan ${kw.key}`}
                    className={`px-2.5 py-1 compact:px-1.5 compact:py-0.5 rounded-md border text-[11px] compact:text-[9px] font-mono flex items-center gap-1.5 transition cursor-pointer ${
                      used
                        ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/25'
                    }`}
                  >
                    <span className="font-bold">{kw.label}</span>
                    <span className="text-[10px] opacity-80 font-sans compact:hidden">{kw.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            spellCheck={false}
            className="flex-1 min-h-[240px] compact:min-h-0 w-full bg-[#090e1a] text-slate-100 font-mono text-sm compact:text-[11px] p-4 compact:p-2 focus:outline-none resize-none leading-relaxed compact:leading-snug"
          />

          {/* Status & Submit Bar */}
          <div className="p-3 compact:px-2 compact:py-1 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 compact:gap-1.5 shrink-0">
            <div className="flex items-center gap-2 text-xs">
              {statusMsg ? (
                isSuccess ? (
                  <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                    ✓ {statusMsg}
                  </span>
                ) : (
                  <span className="text-amber-300 font-semibold flex items-center gap-1.5">
                    ⚠️ {statusMsg}
                  </span>
                )
              ) : (
                <span className="text-slate-400">Tulis perintah navigasi lalu klik Jalankan Automaton.</span>
              )}
            </div>

            {isSuccess && (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 shadow-lg shadow-emerald-900/40 cursor-pointer"
              >
                ✨ {isSubmitting ? 'Menyimpan...' : `SUBMIT & KLAIM +${quest?.xp_reward || 140} XP`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
