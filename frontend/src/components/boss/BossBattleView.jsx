import React, { useState } from 'react';
import CodeMirrorEditor from '../codelab/CodeMirrorEditor';
import { questService } from '../../services/api';
import { sfx } from '../../utils/soundEngine';

const BOSS_PHASES = [
  {
    phase: 1,
    title: 'Fase 1: Putus Sinyal Glitch',
    bossTaunt: '"Hahaha! Sistem desa sudah kuacak. Kau takkan bisa memutus sinyalku!"',
    instruction: 'Buat fungsi `breakSignal()` yang mengembalikan string `"SIGNAL_BROKEN"`, lalu cetak dengan `console.log(breakSignal())`.',
    starterCode: `// Fase 1: Putus Sinyal Glitch\nfunction breakSignal() {\n  // Kembalikan "SIGNAL_BROKEN"\n}\n\nconsole.log(breakSignal());`,
    expected: 'SIGNAL_BROKEN',
    keywords: [
      { label: 'function breakSignal()', match: /function\s+breakSignal\s*\(/ },
      { label: '"SIGNAL_BROKEN"', match: /["']SIGNAL_BROKEN["']/ },
      { label: 'return', match: /\breturn\b/ },
    ],
  },
  {
    phase: 2,
    title: 'Fase 2: Hancurkan Perisai Logika',
    bossTaunt: '"Argh! Sial! Rasakan Perisai Ganda AND (&&) milikku!"',
    instruction: 'Perbaiki `pierceShield(a, b)` agar mengembalikan `"SHIELD_DOWN"` jika `a && b` bernilai benar, lalu panggil dengan `(true, true)`.',
    starterCode: `// Fase 2: Hancurkan Perisai Logika\nfunction pierceShield(a, b) {\n  // Gunakan if (a && b) untuk mengembalikan "SHIELD_DOWN"\n}\n\nconsole.log(pierceShield(true, false));`,
    expected: 'SHIELD_DOWN',
    keywords: [
      { label: 'a && b', match: /a\s*&&\s*b/ },
      { label: '"SHIELD_DOWN"', match: /["']SHIELD_DOWN["']/ },
      { label: 'pierceShield(true, true)', match: /pierceShield\s*\(\s*true\s*,\s*true\s*\)/ },
    ],
  },
  {
    phase: 3,
    title: 'Fase 3: Serangan Pemungkas!',
    bossTaunt: '"Tidak mungkin! Perisaiku hancur! Tapi inti sistemku masih terkorupsi!"',
    instruction: 'Tulis `cleanseGlitch(signal)` yang mengembalikan `"SYSTEM_PURIFIED"` jika `signal === "GLITCH_ACTIVE"`, lalu panggil dengan `"GLITCH_ACTIVE"`.',
    starterCode: `// Fase 3: Serangan Pemungkas\nfunction cleanseGlitch(signal) {\n  // Jika signal === "GLITCH_ACTIVE", kembalikan "SYSTEM_PURIFIED"\n}\n\nconsole.log(cleanseGlitch(""));`,
    expected: 'SYSTEM_PURIFIED',
    keywords: [
      { label: '"GLITCH_ACTIVE"', match: /["']GLITCH_ACTIVE["']/ },
      { label: '"SYSTEM_PURIFIED"', match: /["']SYSTEM_PURIFIED["']/ },
      { label: 'return', match: /\breturn\b/ },
    ],
  },
];

const BOSS_PHASES_CH2 = [
  {
    phase: 1,
    title: 'Fase 1: Rantai Perulangan',
    bossTaunt: '"Selamat datang di Sanctum! Kau terjebak dalam pusaran loop tak berujung!"',
    instruction: 'Hitung jumlah angka `1` sampai `5` menggunakan `for` loop, lalu cetak hasilnya (`15`) dengan `console.log`.',
    starterCode: `// Fase 1: Rantai Perulangan\nlet sum = 0;\n// Tulis loop for (let i = 1; i <= 5; i++) di sini\n\nconsole.log(sum);`,
    expected: '15',
    keywords: [
      { label: 'for', match: /\bfor\b/ },
      { label: 'sum +=', match: /sum\s*(\+=|=\s*sum\s*\+)/ },
      { label: 'console.log', match: /console\.log\s*\(/ },
    ],
  },
  {
    phase: 2,
    title: 'Fase 2: Hancurkan Klon Array',
    bossTaunt: '"Klon energiku tak terbatas! Saring hanya yang berdaya >= 50!"',
    instruction: 'Saring array `[20, 65, 30, 80]` dengan `.filter(x => x >= 50)` lalu cetak `.join(",")` agar hasilnya `"65,80"`.',
    starterCode: `// Fase 2: Saring Klon Array\nconst clones = [20, 65, 30, 80];\nconst pure = clones.filter(/* kondisi >= 50 */);\nconsole.log(pure.join(","));`,
    expected: '65,80',
    keywords: [
      { label: '.filter', match: /\.filter\s*\(/ },
      { label: '>= 50', match: />=\s*50/ },
      { label: 'console.log', match: /console\.log\s*\(/ },
    ],
  },
  {
    phase: 3,
    title: 'Fase 3: Pecahkan Inti Sovereign!',
    bossTaunt: '"Tidak mungkin! Kekuatan loop-ku melemah! Ini serangan terakhirku!"',
    instruction: 'Buat fungsi `breakLoop(power)` yang mengembalikan `"LOOP_SHATTERED"` jika `power >= 100`, lalu cetak `breakLoop(100)`.',
    starterCode: `// Fase 3: Pecahkan Inti Sovereign\nfunction breakLoop(power) {\n  // Jika power >= 100 kembalikan "LOOP_SHATTERED"\n}\n\nconsole.log(breakLoop(100));`,
    expected: 'LOOP_SHATTERED',
    keywords: [
      { label: 'function breakLoop', match: /function\s+breakLoop\s*\(/ },
      { label: '"LOOP_SHATTERED"', match: /["']LOOP_SHATTERED["']/ },
      { label: 'return', match: /\breturn\b/ },
    ],
  },
];

const BOSS_PHASES_CH3 = [
  {
    phase: 1,
    title: 'Fase 1: Pulihkan Data Penjaga (Python Dict)',
    bossTaunt: '"Semua struktur data di Benteng ini akan kuhapus menjadi None!"',
    instruction: 'Buat dict `shield = {"core": 60, "ring": 40}` lalu cetak `print(shield["core"] + shield["ring"])` agar outputnya `100`.',
    starterCode: `# Fase 1: Python Dictionary\nshield = {"core": 60, "ring": 40}\n# Cetak jumlah nilai core + ring\n`,
    expected: '100',
    keywords: [
      { label: 'shield["core"]', match: /shield\[['"]core['"]\]/ },
      { label: 'print(', match: /print\s*\(/ },
    ],
  },
  {
    phase: 2,
    title: 'Fase 2: Gelombang Rune Python (List + Loop)',
    bossTaunt: '"Struktur datamu berantakan! Rasakan serangan Void Loop!"',
    instruction: 'Jumlahkan semua elemen `waves = [30, 40, 50]` menggunakan `sum(waves)` atau loop `for`, lalu cetak hasilnya (`120`).',
    starterCode: `# Fase 2: Akumulasi Python List\nwaves = [30, 40, 50]\ntotal = 0\n# Jumlahkan semua angka di waves lalu print(total)\n`,
    expected: '120',
    keywords: [
      { label: 'for / sum', match: /\b(for|sum)\b/ },
      { label: 'print(', match: /print\s*\(/ },
    ],
  },
  {
    phase: 3,
    title: 'Fase 3: Segel The Null Architect (def)',
    bossTaunt: '"Tidak mungkin! Kode Python-mu terlalu rapi dan modular!"',
    instruction: 'Buat fungsi `def seal_void(power):` yang mengembalikan `"CITADEL_RESTORED"` jika `power >= 100`, lalu cetak `print(seal_void(100))`.',
    starterCode: `# Fase 3: Segel Terakhir (Python def)\ndef seal_void(power):\n  # Kembalikan "CITADEL_RESTORED" jika power >= 100\n  pass\n\nprint(seal_void(100))`,
    expected: 'CITADEL_RESTORED',
    keywords: [
      { label: 'def seal_void', match: /def\s+seal_void\s*\(/ },
      { label: '"CITADEL_RESTORED"', match: /["']CITADEL_RESTORED["']/ },
      { label: 'return', match: /\breturn\b/ },
    ],
  },
];

export default function BossBattleView({ quest, onClose, onComplete, playerProfile, inventory = [], onUseItem }) {
  const isCh2Boss = Number(quest?.id) === 18;
  const isCh3Boss = Number(quest?.id) === 24;
  const phases = isCh3Boss ? BOSS_PHASES_CH3 : isCh2Boss ? BOSS_PHASES_CH2 : BOSS_PHASES;
  const hasBadge = (inventory.find((i) => i.slug === 'logic-badge' || i.slug === 'logic-knight-badge')?.quantity || 0) > 0;
  const maxHeroHp = 100 + Math.max(0, (playerProfile?.account_level || 1) - 1) * 25 + (hasBadge ? 20 : 0);

  const potionCount = inventory.find((i) => i.slug === 'healing-potion')?.quantity || 0;
  const hasShield = (inventory.find((i) => i.slug === 'code-shield')?.quantity || 0) > 0;
  const bossCounterDmg = hasShield ? 15 : 25;

  const [phaseIdx, setPhaseIdx] = useState(0);
  const [code, setCode] = useState(phases[0].starterCode);
  const [bossHp, setBossHp] = useState(300);
  const [heroHp, setHeroHp] = useState(maxHeroHp);
  const [bossHitAnim, setBossHitAnim] = useState(false);
  const [heroHitAnim, setHeroHitAnim] = useState(false);
  const [battleLog, setBattleLog] = useState(
    `⚔️ Pertarungan melawan ${isCh3Boss ? 'The Null Architect' : isCh2Boss ? 'Sovereign of Loops' : 'The Glitch Sovereign'} dimulai!`
  );
  const [isAttacking, setIsAttacking] = useState(false);
  const [isVictory, setIsVictory] = useState(false);

  const currentPhase = phases[phaseIdx];

  const runLocalEval = (src) => {
    const logs = [];
    const customConsole = {
      log: (...args) => logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
    };
    const fn = new Function('console', src);
    fn(customConsole);
    return logs.join('\n').trim();
  };

  const handleAttack = async () => {
    if (isVictory || isAttacking || heroHp <= 0) return;
    setIsAttacking(true);
    sfx.compileRun();

    let output = '';
    try {
      const res = await questService.runCodeSandbox(code, null, isCh3Boss ? 'python' : 'javascript');
      if (res && !res.fallback && res.success) {
        output = (res.output || '').trim();
      } else if (!isCh3Boss) {
        output = runLocalEval(code);
      } else {
        output = res?.output || res?.error || 'Sandbox offline';
      }
    } catch {
      if (!isCh3Boss) {
        try {
          output = runLocalEval(code);
        } catch (err) {
          output = `ERROR: ${err.message}`;
        }
      } else {
        output = 'ERROR: Gagal menghubungi Python Sandbox.';
      }
    }

    const hit = output.includes(currentPhase.expected);

    if (hit) {
      sfx.bossHit();
      setBossHitAnim(true);
      setTimeout(() => setBossHitAnim(false), 450);

      const newBossHp = Math.max(0, bossHp - 100);
      setBossHp(newBossHp);

      if (phaseIdx + 1 < phases.length) {
        const nextIdx = phaseIdx + 1;
        setBattleLog(`💥 SERANGAN TELAK! Output "${currentPhase.expected}" mengenai Boss (-100 HP)! Memasuki ${phases[nextIdx].title}...`);
        setTimeout(() => {
          setPhaseIdx(nextIdx);
          setCode(phases[nextIdx].starterCode);
          setIsAttacking(false);
        }, 700);
      } else {
        const bossLabel = isCh3Boss ? 'The Null Architect' : isCh2Boss ? 'Sovereign of Loops' : 'The Glitch Sovereign';
        setBattleLog(`🏆 SERANGAN PEMUNGKAS BERHASIL! ${bossLabel} hancur berkeping-keping!`);
        setIsVictory(true);
        setIsAttacking(false);
        if (onComplete) onComplete();
      }
    } else {
      sfx.errorBuzz();
      setHeroHitAnim(true);
      setTimeout(() => setHeroHitAnim(false), 450);

      const newHeroHp = Math.max(0, heroHp - bossCounterDmg);
      setHeroHp(newHeroHp);
      setBattleLog(
        `🛡️ Serangan meleset! Output: "${output || '(kosong)'}" (diharapkan "${currentPhase.expected}"). Boss membalas (-${bossCounterDmg} HP${hasShield ? ', ditahan Code Shield' : ''})!`
      );
      setIsAttacking(false);
    }
  };

  const handleUsePotion = async () => {
    if (potionCount <= 0 || heroHp >= maxHeroHp || isVictory) return;
    if (onUseItem) {
      const ok = await onUseItem('healing-potion');
      if (ok) {
        sfx.successFanfare();
        const healed = Math.min(maxHeroHp, heroHp + 50);
        setHeroHp(healed);
        setBattleLog(`🧪 Healing Potion digunakan! HP pulih menjadi ${healed}/${maxHeroHp}.`);
      }
    }
  };

  const handleRetryBattle = () => {
    sfx.uiClick();
    setHeroHp(maxHeroHp);
    setBattleLog('💖 Energi dipulihkan! Fokus dan luncurkan serangan kodemu lagi!');
  };

  const bossDisplayName = isCh3Boss ? 'The Null Architect' : isCh2Boss ? 'Sovereign of Loops' : 'The Glitch Sovereign';
  const bossTitle =
    quest?.name && quest.name.toLowerCase() !== bossDisplayName.toLowerCase()
      ? `${quest.name} — ${bossDisplayName}`
      : bossDisplayName;

  return (
    <div className="rpg-panel-boss p-5 compact:p-2 compact:flex-1 compact:min-h-0 compact:overflow-hidden flex flex-col space-y-4 compact:space-y-1.5 text-[#f6efe2]">
      {/* Header */}
      <div className="flex flex-wrap compact:flex-nowrap items-center justify-between gap-2 border-b-2 compact:border-b border-[#6b1d6e] pb-3 compact:pb-1 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="hidden compact:inline-flex rpg-btn rpg-btn-wood px-2 py-0.5 text-[10px] font-bold items-center gap-1 shrink-0"
            >
              &larr; DUNIA
            </button>
          )}
          <div className="min-w-0">
            <span className="compact:hidden text-[10px] font-pixel uppercase px-2.5 py-0.5 rounded-sm bg-[#3b0c40] text-[#f5d0fe] border border-[#d946ef] font-bold">
              ⚔️ ARENA BOSS • MISI #{quest?.id || 11}
            </span>
            <h2 className="text-lg sm:text-xl compact:text-xs font-pixel font-bold text-[#fde047] mt-1.5 compact:mt-0 truncate">
              <span className="hidden compact:inline text-[#f5d0fe]">⚔️ #{quest?.id || 11} • </span>
              {bossTitle}
            </h2>
          </div>
        </div>
        <div className="text-[11px] compact:text-[9px] font-pixel text-[#f5d0fe] bg-[#2a0e30] border-2 compact:border border-[#a21caf] px-3 py-1 compact:px-2 compact:py-0.5 rounded-sm shrink-0">
          {currentPhase.title} ({phaseIdx + 1}/3)
        </div>
      </div>

      {/* Responsive Body: stacked on desktop, 2-col 1-screen on compact mobile landscape */}
      <div className="flex flex-col space-y-4 compact:space-y-0 compact:flex-1 compact:min-h-0 compact:grid compact:grid-cols-12 compact:gap-2 compact:overflow-hidden">
        {/* Left: RPG Arena Stage + Instruction */}
        <div className="flex flex-col space-y-4 compact:space-y-1.5 compact:col-span-5 compact:min-h-0 compact:overflow-hidden">
          {/* RPG Battle Arena Stage */}
          <div className="relative rpg-subpanel border-[#6b1d6e] bg-gradient-to-b from-[#110b18] via-[#260f30] to-[#0e0914] p-5 compact:p-2 overflow-hidden shrink-0">
            <div className="grid grid-cols-2 gap-6 compact:gap-2 items-center">
              {/* Player Side */}
              <div className={`flex flex-col items-center space-y-2 compact:space-y-1 transition-transform ${heroHitAnim ? 'translate-x-2 opacity-60' : ''}`}>
                <div className="w-full max-w-[210px] space-y-1 compact:space-y-0.5">
                  <div className="flex justify-between text-[10px] compact:text-[8px] font-pixel font-bold">
                    <span className="text-[#7dd3fc]">LV.{playerProfile?.account_level || 1}{hasShield ? '🛡️' : ''}{hasBadge ? '🏅' : ''}</span>
                    <span className="text-[#4ade80]">{heroHp}/{maxHeroHp}</span>
                  </div>
                  <div className="w-full h-3.5 compact:h-2 rpg-bar-track">
                    <div
                      className="h-full rpg-bar-fill-hp transition-all duration-300"
                      style={{ width: `${Math.min(100, (heroHp / maxHeroHp) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="w-24 h-24 compact:w-14 compact:h-14 rpg-portrait flex items-center justify-center p-2 compact:p-1">
                  <img
                    src={
                      isVictory
                        ? '/assets/portraits/hero_happy.png'
                        : heroHitAnim
                        ? '/assets/portraits/hero_surprised.png'
                        : bossHitAnim
                        ? '/assets/portraits/hero_cool.png'
                        : '/assets/portraits/hero_normal.png'
                    }
                    alt="Hero"
                    style={{ imageRendering: 'pixelated' }}
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>

              {/* Boss Side */}
              <div className={`flex flex-col items-center space-y-2 compact:space-y-1 transition-all ${bossHitAnim ? 'scale-95 brightness-150 -translate-x-2' : ''} ${isVictory ? 'opacity-20 scale-75' : ''}`}>
                <div className="w-full max-w-[220px] space-y-1 compact:space-y-0.5">
                  <div className="flex justify-between text-[10px] compact:text-[8px] font-pixel font-bold gap-1">
                    <span className="text-[#f5d0fe] truncate">{isCh3Boss ? 'NULL ARCHITECT' : isCh2Boss ? 'RAJA BUG' : 'GLITCH'}</span>
                    <span className="text-[#fb7185] shrink-0">{bossHp}/300</span>
                  </div>
                  <div className="w-full h-3.5 compact:h-2 rpg-bar-track border-[#881337]">
                    <div
                      className="h-full rpg-bar-fill-boss transition-all duration-300"
                      style={{ width: `${(bossHp / 300) * 100}%` }}
                    />
                  </div>
                </div>
                <div className="w-24 h-24 compact:w-14 compact:h-14 rpg-portrait border-[#e879f9] flex items-center justify-center p-2 compact:p-1">
                  <img
                    src={
                      isCh3Boss
                        ? '/assets/portraits/boss_null_architect.png'
                        : isCh2Boss
                        ? '/assets/portraits/boss_raja_bug_new.png'
                        : '/assets/portraits/boss_glitch.png'
                    }
                    alt="Boss"
                    style={{ imageRendering: 'pixelated' }}
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Boss Taunt & Battle Log */}
            <div className="mt-4 compact:mt-1.5 space-y-2 compact:space-y-1">
              <div className="bg-[#2c0e33] border border-[#a21caf] rounded-sm px-3.5 py-2 compact:px-2 compact:py-1 text-xs compact:text-[9px] text-[#f5d0fe] italic compact:line-clamp-2 compact:leading-tight">
                👾 {currentPhase.bossTaunt}
              </div>
              <div className="rpg-subpanel px-3.5 py-2 compact:px-2 compact:py-1 text-xs compact:text-[9px] text-[#fde047] compact:truncate">
                {battleLog}
              </div>
            </div>
          </div>

          {/* Phase Instruction & Keyword Checklist */}
          <div className="rpg-subpanel p-3.5 compact:p-2 space-y-2 compact:space-y-1 text-xs compact:text-[10px] compact:flex-1 compact:min-h-0 compact:overflow-hidden">
            <div className="font-pixel text-[11px] compact:text-[9px] font-bold text-[#fde047]">📋 MANTRA SERANGAN:</div>
            <p className="text-[#f6efe2] leading-relaxed compact:leading-tight">{currentPhase.instruction}</p>
            <div className="flex flex-wrap gap-2 compact:gap-1 pt-1 compact:pt-0.5">
              {currentPhase.keywords.map((kw, i) => {
                const ok = kw.match.test(code || '');
                return (
                  <span
                    key={i}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 compact:px-1.5 compact:py-0 rounded-sm border text-[11px] compact:text-[9px] font-bold ${
                      ok
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : 'bg-rose-950 border-rose-500/80 text-rose-300'
                    }`}
                  >
                    <span>{ok ? '✓' : '✗'}</span>
                    <span>{kw.label}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Code Attack Editor + Controls */}
        <div className="flex flex-col space-y-4 compact:space-y-1.5 compact:col-span-7 compact:min-h-0 compact:overflow-hidden">
          {/* Code Attack Editor */}
          <div className="rounded-sm overflow-hidden border-3 compact:border-2 border-[#d946ef] shadow-[0_4px_0_#09070d] compact:flex-1 compact:min-h-0">
            <CodeMirrorEditor
              value={code}
              onChange={setCode}
              language={isCh3Boss ? 'python' : 'javascript'}
              className="h-72 text-sm compact:h-full compact:text-[11px]"
            />
          </div>

          {/* Attack Controls */}
          <div className="flex flex-wrap justify-between items-center gap-2 pt-1 compact:pt-0 shrink-0">
            <div className="flex items-center gap-3 compact:gap-1.5">
              <button
                onClick={() => {
                  sfx.uiClick();
                  setCode(currentPhase.starterCode);
                }}
                className="text-[10px] compact:text-[9px] font-pixel text-[#ebd9b8] hover:text-[#fde047] underline cursor-pointer"
              >
                🔄 RESET FASE {phaseIdx + 1}
              </button>

              {potionCount > 0 && heroHp < maxHeroHp && heroHp > 0 && !isVictory && (
                <button
                  onClick={handleUsePotion}
                  className="rpg-btn rpg-btn-emerald px-3 py-1.5 compact:px-2 compact:py-0.5 text-[11px] compact:text-[9px] font-bold"
                >
                  🧪 POTION [{potionCount}]
                </button>
              )}
            </div>

            {heroHp <= 0 ? (
              <button
                onClick={handleRetryBattle}
                className="rpg-btn rpg-btn-gold px-5 py-2.5 compact:px-3 compact:py-1 font-bold text-xs compact:text-[10px]"
              >
                💖 PULIHKAN HP
              </button>
            ) : (
              <button
                onClick={handleAttack}
                disabled={isAttacking || isVictory}
                className="rpg-btn rpg-btn-crimson px-6 py-2.5 compact:px-4 compact:py-1 font-bold text-xs compact:text-[10px]"
              >
                {isVictory ? '🏆 MENANG!' : isAttacking ? '⏳ MENYERANG...' : '⚡ SERANG BOSS!'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
