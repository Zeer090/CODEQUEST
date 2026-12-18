/**
 * CODEQUEST Retro Chiptune & 8-Bit Web Audio Sound Engine
 * Dengan Suara Langkah Crunchy (White Noise + Lowpass Filter) & Nada Khas Tiap Karakter
 */
const BGM_TRACKS = {
  forest: { src: '/assets/audio/forest_bgm.wav', gain: 0.35, resetOnStart: false },
  logicForest: { src: '/assets/audio/logic_forest_bgm.wav?v=2', gain: 0.36, resetOnStart: false },
  arcaneCitadel: { src: '/assets/audio/arcane_citadel_bgm.wav', gain: 0.35, resetOnStart: false },
  boss: { src: '/assets/audio/boss_bgm.wav', gain: 0.42, resetOnStart: true },
  codelab: { src: '/assets/audio/codelab_bgm.wav', gain: 0.32, resetOnStart: false },
  puzzle: { src: '/assets/audio/puzzle_bgm.wav', gain: 0.34, resetOnStart: false },
  maze: { src: '/assets/audio/maze_bgm.wav', gain: 0.33, resetOnStart: false },
  parsons: { src: '/assets/audio/parsons_bgm.wav', gain: 0.34, resetOnStart: false },
  cutscene: { src: '/assets/audio/cutscene_bgm.wav', gain: 0.38, resetOnStart: true },
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.85;
    this.isMuted = false;
    this.isUnlocked = false;
    this.bgmTimer = null;
    this.bgmTracks = {};
    this.currentTrack = null;
    this.desiredTrack = 'forest';

    this.bindUnlockListener();
  }

  bindUnlockListener() {
    if (typeof window === 'undefined') return;

    const unlock = () => {
      this.init();
      const onReady = () => {
        this.isUnlocked = true;
        if (!this.isMuted) {
          this.playBGM(this.desiredTrack || 'forest');
        }
      };
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().then(onReady).catch(() => {});
      } else if (this.ctx && this.ctx.state === 'running') {
        onReady();
      }
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };

    window.addEventListener('click', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true });

    // Attempt immediate start if browser allows autoplay
    try {
      this.init();
      if (this.ctx && this.ctx.state === 'running' && !this.isMuted) {
        this.isUnlocked = true;
        this.playBGM(this.desiredTrack || 'forest');
      }
    } catch {}
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setVolume(newVol) {
    this.init();
    this.volume = Math.max(0, Math.min(1, newVol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
    if (!this.isMuted) {
      for (const [key, audio] of Object.entries(this.bgmTracks)) {
        const cfg = BGM_TRACKS[key];
        if (audio && cfg) {
          audio.volume = Math.min(1, this.volume * cfg.gain);
        }
      }
    }
    return this.volume;
  }

  toggleMute() {
    this.init();
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
    }
    if (this.isMuted) {
      this.stopBGM();
    } else {
      this.playTone(659.25, 'square', 0.15, 0.4);
      setTimeout(() => this.playTone(987.77, 'square', 0.22, 0.45), 110);
      this.playBGM(this.desiredTrack || 'forest');
    }
    return this.isMuted;
  }

  playTone(freq, type = 'square', duration = 0.1, gainVal = 0.35) {
    if (this.isMuted) return;
    try {
      this.init();
      if (!this.ctx || !this.masterGain) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {}
  }

  /**
   * SUARA LANGKAH KAKI CRUNCHY ALERGOT (White Noise + Filter)
   * Memberikan efek suara hentakan langkah di atas rumput dan tanah berbatu yang jelas terdengar!
   */
  step() {
    if (this.isMuted) return;
    try {
      this.init();
      if (!this.ctx || !this.masterGain) return;

      const bufferSize = this.ctx.sampleRate * 0.06; // 60ms durasi langkah
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Generate White Noise
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      // Bandpass / Lowpass filter agar berbunyi seperti gesekan rumput/kerikil
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(320 + Math.random() * 120, this.ctx.currentTime);
      filter.Q.setValueAtTime(3, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.06);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      noise.start();

      // Tambahkan nada rendah hentakan (footstep thump)
      this.playTone(80 + Math.random() * 30, 'triangle', 0.05, 0.3);
    } catch {}
  }

  /**
   * SUARA DIALOG BERDASARKAN KARAKTER NPC (NADA KHAS)
   */
  npcVoice(npcId) {
    if (this.isMuted) return;

    switch (npcId) {
      case 'elder': // Tetua desa bijak (Nada hangat tenang)
        this.playTone(210 + Math.random() * 35, 'triangle', 0.08, 0.35);
        break;
      case 'eron': // Penyihir bijak (Nada rendah berwibawa)
        this.playTone(240 + Math.random() * 40, 'triangle', 0.08, 0.38);
        break;
      case 'milo': // Kurir muda energik (Nada tinggi ceria)
        this.playTone(580 + Math.random() * 80, 'square', 0.05, 0.28);
        break;
      case 'nova': // Teknisi canggih (Nada elektronik / sawtooth sci-fi)
        this.playTone(440 + Math.random() * 60, 'sawtooth', 0.06, 0.25);
        break;
      case 'guard':
      case 'silas': // Pedagang koin kaya (Kling koin nada emas)
        this.playTone(760 + Math.random() * 110, 'triangle', 0.06, 0.32);
        break;
      case 'lyra': // Gadis botani alam (Nada lembut flute)
        this.playTone(480 + Math.random() * 50, 'sine', 0.09, 0.45);
        break;
      case 'boss_glitch': // Boss anomali (Distorsi berat seram)
      case 'boss_raja_bug':
        this.playTone(110 + Math.random() * 30, 'sawtooth', 0.12, 0.45);
        setTimeout(() => this.playTone(75, 'square', 0.14, 0.42), 40);
        break;
      case 'boss_null_architect': // Boss terakhir (Resonansi void dalam & mistis)
        this.playTone(95 + Math.random() * 25, 'sawtooth', 0.14, 0.45);
        setTimeout(() => this.playTone(145, 'triangle', 0.14, 0.38), 45);
        break;
      case 'master_pyra': // Guru besar Python (Nada hangat berwibawa)
        this.playTone(350 + Math.random() * 45, 'triangle', 0.08, 0.36);
        break;
      case 'archivist_vex': // Pustakawan arsip (Nada tenang teratur)
        this.playTone(390 + Math.random() * 40, 'sine', 0.07, 0.34);
        break;
      case 'artificer_orin': // Pengrajin artefak (Nada metalik ringan)
        this.playTone(520 + Math.random() * 60, 'triangle', 0.06, 0.32);
        break;
      case 'sentinel_aegis': // Penjaga benteng (Nada tegas rendah)
        this.playTone(185 + Math.random() * 30, 'triangle', 0.09, 0.38);
        break;
      case 'hero': // Karakter utama (Nada heroik cerah)
        this.playTone(460 + Math.random() * 55, 'triangle', 0.05, 0.28);
        break;
      case 'pip': // Robot kumbang lucu (Bip-bop ceria)
        this.playTone(680 + Math.random() * 140, 'square', 0.05, 0.25);
        setTimeout(() => this.playTone(920, 'sine', 0.05, 0.22), 45);
        break;
      case 'kiko': // Roh rubah lucu (Chirp imut)
        this.playTone(740 + Math.random() * 120, 'triangle', 0.06, 0.32);
        break;
      case 'zeph': // Peri kristal (Lonceng peri)
        this.playTone(1040 + Math.random() * 160, 'sine', 0.08, 0.28);
        break;
      case 'kurir_array': // Kurir tupai (Cicit cepat lucu)
        this.playTone(860 + Math.random() * 100, 'square', 0.04, 0.22);
        break;
      case 'bibi_syntax': // Penyihir nenek (Nada unik mistis)
        this.playTone(320 + Math.random() * 45, 'triangle', 0.08, 0.35);
        break;
      case 'penjaga_batu': // Golem batu (Nada berat memantul)
        this.playTone(150 + Math.random() * 25, 'triangle', 0.1, 0.42);
        break;
      case 'kapten_loop':
      case 'ranger':
        this.playTone(400 + Math.random() * 55, 'triangle', 0.07, 0.32);
        break;
      default:
        this.playTone(480 + Math.random() * 60, 'square', 0.06, 0.35);
    }
  }

  chestOpen() {
    // Funny bouncy "boing-pop!" + sparkly coin "bling-bling!"
    this.playTone(320, 'sine', 0.07, 0.4);
    setTimeout(() => this.playTone(580, 'triangle', 0.08, 0.42), 65);
    setTimeout(() => this.playTone(880, 'square', 0.07, 0.3), 130);
    setTimeout(() => this.playTone(1175, 'triangle', 0.14, 0.38), 195);
    setTimeout(() => this.playTone(1568, 'sine', 0.18, 0.35), 270);
  }

  uiClick() {
    this.playTone(750, 'square', 0.08, 0.35);
  }

  compileRun() {
    this.playTone(340, 'sawtooth', 0.1, 0.4);
    setTimeout(() => this.playTone(540, 'sawtooth', 0.1, 0.4), 80);
    setTimeout(() => this.playTone(780, 'square', 0.12, 0.45), 160);
  }

  successFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 'square', 0.28, 0.45);
      }, idx * 80);
    });
  }

  errorBuzz() {
    this.playTone(180, 'sawtooth', 0.25, 0.45);
    setTimeout(() => this.playTone(120, 'sawtooth', 0.35, 0.5), 100);
  }

  bossHit() {
    this.playTone(920, 'sawtooth', 0.1, 0.45);
    setTimeout(() => this.playTone(460, 'sawtooth', 0.15, 0.5), 60);
    setTimeout(() => this.playTone(230, 'square', 0.3, 0.55), 120);
  }

  playCutsceneSFX(questId) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const noiseBurst = (dur = 0.25, filterFreq = 800, q = 2, gainVal = 0.35, delay = 0) => {
      try {
        const startAt = this.ctx.currentTime + delay;
        const len = Math.floor(this.ctx.sampleRate * dur);
        const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(filterFreq, startAt);
        filter.Q.setValueAtTime(q, startAt);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(gainVal, startAt);
        g.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
        src.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain);
        src.start(startAt);
      } catch {}
    };

    switch (Number(questId)) {
      case 1: // Kristal Energi menyala: kilauan chime magis
        [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'sine', 0.22, 0.28), i * 85);
        });
        break;

      case 2: // Kurir Milo: suara ceria bouncy
        [440, 554.37, 659.25, 880].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'triangle', 0.14, 0.32), i * 75);
        });
        break;

      case 4: // Air Mancur Plaza: percikan air + gelembung segar
        noiseBurst(0.35, 1600, 1.5, 0.3, 0);
        noiseBurst(0.35, 2200, 1.8, 0.25, 0.18);
        [480, 620, 760, 920].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'sine', 0.1, 0.22), 80 + i * 70);
        });
        break;

      case 8: // Pohon Suci mekar: melodi ceria, lucu & cerah
        [523.25, 659.25, 783.99, 659.25, 1046.5, 1318.5].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'triangle', 0.16, 0.3), i * 85);
        });
        break;

      case 9: // Pagar Jembatan dibongkar: suara retak/rusak kayu & batu lalu terbuka
        this.playTone(110, 'sawtooth', 0.16, 0.4);
        noiseBurst(0.22, 420, 1.2, 0.45, 0);
        setTimeout(() => {
          this.playTone(90, 'square', 0.14, 0.35);
          noiseBurst(0.28, 700, 1.5, 0.4, 0);
        }, 160);
        setTimeout(() => {
          this.playTone(587.33, 'triangle', 0.22, 0.3);
          setTimeout(() => this.playTone(880, 'triangle', 0.28, 0.32), 110);
        }, 420);
        break;

      case 11: // Boss hancur & Portal terbuka: ledakan glitch + chord portal
        noiseBurst(0.45, 320, 0.9, 0.5, 0);
        [220, 165, 110].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'sawtooth', 0.18, 0.38), i * 90);
        });
        setTimeout(() => {
          [392, 587.33, 783.99, 1174.66].forEach((f, i) => {
            setTimeout(() => this.playTone(f, 'sine', 0.35, 0.26), i * 70);
          });
        }, 380);
        break;

      case 12: // Chapter 1 Tamat: fanfare meriah
        this.successFanfare();
        break;

      case 13: // Map 2 Automaton aktif: beep robot ceria
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'square', 0.12, 0.25), i * 80);
        });
        break;

      case 14: // Jembatan Loop pulih: chord hangat
        [440, 554.37, 659.25, 880].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'triangle', 0.2, 0.3), i * 90);
        });
        break;

      case 15: // Kristal murni tersaring: kilau kristal tinggi
        [880, 1174.66, 1318.51, 1567.98].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'sine', 0.24, 0.26), i * 75);
        });
        break;

      case 16: // Bug Reruntuhan dibersihkan: suara bersih + chime
        [392, 523.25, 659.25, 987.77].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'triangle', 0.16, 0.28), i * 85);
        });
        break;

      case 17: // Energi Menara Kristal: arpeggio naik megah
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'sine', 0.22, 0.28), i * 80);
        });
        break;

      case 18: // Raja Bug kalah: ledakan + fanfare kemenangan Chapter 2
        noiseBurst(0.45, 300, 0.9, 0.5, 0);
        setTimeout(() => this.successFanfare(), 320);
        break;

      case 19:
      case 20:
      case 21:
      case 22:
      case 23:
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          setTimeout(() => this.playTone(f, 'sine', 0.2, 0.26), i * 80);
        });
        break;

      case 24:
        noiseBurst(0.45, 280, 0.9, 0.5, 0);
        setTimeout(() => this.successFanfare(), 320);
        break;

      default:
        this.playTone(659.25, 'triangle', 0.2, 0.3);
    }
  }

  playBGM(trackKey) {
    const cfg = BGM_TRACKS[trackKey];
    if (!cfg) return;
    this.desiredTrack = trackKey;
    if (this.isMuted) return;

    const existing = this.bgmTracks[trackKey];
    if (this.currentTrack === trackKey && existing && !existing.paused) return;

    for (const [key, audio] of Object.entries(this.bgmTracks)) {
      if (key !== trackKey && audio && !audio.paused) {
        audio.pause();
      }
    }

    this.currentTrack = trackKey;
    try {
      let audio = this.bgmTracks[trackKey];
      if (!audio) {
        audio = new Audio(cfg.src);
        audio.loop = true;
        this.bgmTracks[trackKey] = audio;
      }
      if (cfg.resetOnStart) {
        audio.currentTime = 0;
      }
      audio.volume = Math.min(1, this.volume * cfg.gain);
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (!cfg.resetOnStart) {
            this.currentTrack = null;
          }
        });
      }
    } catch {}
  }

  startForestBGM() {
    this.playBGM('forest');
  }

  startLogicForestBGM() {
    this.playBGM('logicForest');
  }

  startArcaneCitadelBGM() {
    this.playBGM('arcaneCitadel');
  }

  startBossBGM() {
    this.playBGM('boss');
  }

  startCodeLabBGM() {
    this.playBGM('codelab');
  }

  startPuzzleBGM() {
    this.playBGM('puzzle');
  }

  startMazeBGM() {
    this.playBGM('maze');
  }

  startParsonsBGM() {
    this.playBGM('parsons');
  }

  startCutsceneBGM() {
    this.playBGM('cutscene');
  }

  typewriterBlip(speakerSide = 'left') {
    if (this.isMuted) return;
    const base = speakerSide === 'right' ? 290 : 460;
    const freq = base + Math.random() * 45;
    this.playTone(freq, 'triangle', 0.035, 0.14);
  }

  unlock() {
    if (typeof window === 'undefined') return;
    try {
      this.init();
      const onReady = () => {
        this.isUnlocked = true;
        if (!this.isMuted) {
          this.playBGM(this.desiredTrack || 'forest');
        }
      };
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().then(onReady).catch(() => {});
      } else if (this.ctx && this.ctx.state === 'running') {
        onReady();
      }
    } catch {}
  }

  teleport() {
    if (this.isMuted) return;
    const notes = [330, 440, 587.33, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'sine', 0.14, 0.28), idx * 45);
    });
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
    for (const audio of Object.values(this.bgmTracks)) {
      if (audio) audio.pause();
    }
    this.currentTrack = null;
  }
}

export const sfx = new SoundEngine();
