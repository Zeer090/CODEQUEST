// ArcaneCitadelScene.js - Map 3: Arcane Citadel (Chapter 3 - Python, Organic 64x48 Living World)
import Phaser from 'phaser';
import Player from '../entities/Player';
import NPC from '../entities/NPC';
import InteractiveObject from '../entities/InteractiveObject';
import QuestManager from '../systems/QuestManager';
import { eventBridge } from '../events/EventBridge';
import { sfx } from '../../utils/soundEngine';

export default class ArcaneCitadelScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ArcaneCitadelScene' });
    this.npcs = [];
    this.props = [];
    this.areaZones = [];
    this.currentZoneName = '';
    this.isPlayingCutscene = false;
    this.isTransitioning = false;
    this.ambientTimers = [];
  }

  preload() {
    this.load.tilemapTiledJSON('arcane_citadel_map', '/assets/maps/arcane_citadel/arcane_citadel.tmj');
    this.load.image('logic_forest_tiles', '/assets/maps/logic_forest/logic_forest_tileset.png');

    // Main & Supporting NPCs (Brand-new PixelLab Map 3 sprites!)
    this.load.image('npc_master_pyra', '/assets/maps/arcane_citadel/sprites/npc_master_pyra.png');
    this.load.image('npc_archivist_vex', '/assets/maps/arcane_citadel/sprites/npc_archivist_vex.png');
    this.load.image('npc_artificer_orin', '/assets/maps/arcane_citadel/sprites/npc_artificer_orin.png');
    this.load.image('npc_sentinel_aegis', '/assets/maps/arcane_citadel/sprites/npc_sentinel_aegis.png');
    this.load.image('boss_null_architect', '/assets/maps/arcane_citadel/sprites/boss_null_architect.png');
    this.load.image('npc_kiko', '/assets/maps/logic_forest/sprites/kiko.png');
    this.load.image('npc_zeph', '/assets/maps/logic_forest/sprites/zeph.png');
    this.load.image('npc_nova', '/assets/characters/npc_nova.png');
    this.load.image('npc_eron', '/assets/characters/npc_eron.png');
    this.load.image('npc_lyra', '/assets/characters/npc_lyra.png?v=3');

    // Interactive & Base Props
    this.load.image('prop_chest_closed', '/assets/maps/logic_forest/sprites/peti_tertutup.png');
    this.load.image('prop_chest_open', '/assets/maps/logic_forest/sprites/peti_terbuka.png');
    this.load.image('prop_signpost', '/assets/maps/logic_forest/sprites/papan_petunjuk.png');
    this.load.image('prop_crystal_glowing', '/assets/maps/logic_forest/sprites/kristal_logika.png');
    this.load.image('prop_glitch_portal', '/assets/maps/logic_forest/sprites/portal_kembali.png');
    this.load.image('prop_altar_rune', '/assets/maps/logic_forest/sprites/altar_rune.png');
    this.load.image('prop_pohon_kode', '/assets/maps/logic_forest/sprites/pohon_kode.png');
    this.load.image('prop_lentera_rune', '/assets/maps/logic_forest/sprites/lentera_rune.png');
    this.load.image('prop_tenda', '/assets/maps/logic_forest/sprites/tenda_penjelajah.png');
    this.load.image('prop_api_unggun', '/assets/maps/logic_forest/sprites/api_unggun.png');
    this.load.image('pixellab_crystal_tree', '/assets/pixellab/crystal_tree.png');

    // Bespoke PixelLab & Citadel Objects
    this.load.image('obj_arcane_sakura', '/assets/map_objects/arcane_sakura_tree.png');
    this.load.image('obj_arcane_emerald', '/assets/map_objects/arcane_emerald_tree.png');
    this.load.image('obj_arcane_bookshelf', '/assets/map_objects/arcane_bookshelf_shrine.png');
    this.load.image('obj_forest_mushroom', '/assets/map_objects/forest_mushroom_giant.png');
    this.load.image('obj_castle_wall', '/assets/map_objects/arcane_castle_wall.png');
    this.load.image('obj_castle_wall_left', '/assets/map_objects/arcane_castle_wall_left.png');
    this.load.image('obj_castle_wall_right', '/assets/map_objects/arcane_castle_wall_right.png');
    this.load.image('obj_castle_pillar', '/assets/map_objects/arcane_castle_pillar.png');

    this.load.image('citadel_fountain', '/assets/map_objects/citadel/arcane_fountain.png');
    this.load.image('citadel_obelisk', '/assets/map_objects/citadel/arcane_obelisk.png');
    this.load.image('citadel_arch_gate', '/assets/map_objects/citadel/arcane_arch_gate.png');
    this.load.image('citadel_arch_gate_side', '/assets/map_objects/citadel/arcane_arch_gate_side.png');
    this.load.image('citadel_banner', '/assets/map_objects/citadel/arcane_banner.png');
    this.load.image('citadel_workbench', '/assets/map_objects/citadel/arcane_workbench.png');
    this.load.image('citadel_scroll_stand', '/assets/map_objects/citadel/arcane_scroll_stand.png');
    this.load.image('citadel_brazier', '/assets/map_objects/citadel/arcane_brazier.png');
    this.load.image('citadel_crystal_cluster', '/assets/map_objects/citadel/arcane_crystal_cluster.png');

    // Crisp Woods Nature
    this.load.image('woods_tree_big', '/assets/woods/tree_big.png');
    this.load.image('woods_tree_med', '/assets/woods/tree_med.png');
    this.load.image('woods_tree_pine', '/assets/woods/tree_pine.png');
    this.load.image('woods_bush', '/assets/woods/bush.png');
    this.load.image('woods_rock', '/assets/woods/rock.png');
    this.load.image('woods_rock_small', '/assets/woods/rock_small.png');
    this.load.image('woods_stump', '/assets/woods/stump.png');
    this.load.image('woods_twig', '/assets/woods/twig.png');
    this.load.image('woods_flower_purple', '/assets/woods/flower_purple.png');
    this.load.image('woods_mushroom_blue', '/assets/woods/mushroom_blue.png');
    this.load.image('woods_cattail', '/assets/woods/cattail.png');
    this.load.image('woods_water_reed', '/assets/woods/water_reed.png');
    this.load.image('woods_lilypad', '/assets/woods/lilypad.png');
    this.load.image('woods_water_rock', '/assets/woods/water_rock.png');
  }

  create(data) {
    this.npcs = [];
    this.props = [];
    this.areaZones = [];
    this.currentZoneName = '';
    this.ambientTimers = [];

    this.map = this.make.tilemap({ key: 'arcane_citadel_map' });
    const tileset = this.map.addTilesetImage('logic_forest_tileset', 'logic_forest_tiles');

    const W = this.map.widthInPixels;
    const H = this.map.heightInPixels;

    ['tanah_biom', 'jalur_utama', 'gradasi_biom', 'perairan', 'jembatan'].forEach((name, idx) => {
      const layer = this.map.createLayer(name, tileset, 0, 0);
      if (layer) layer.setDepth(idx * 2);
    });

    this.obstacles = this.physics.add.staticGroup();
    const colLayer = this.map.getObjectLayer('tabrakan_alam');
    if (colLayer?.objects) {
      colLayer.objects.forEach((o) => {
        const z = this.add.zone(o.x + o.width / 2, o.y + o.height / 2, o.width, o.height);
        this.physics.add.existing(z, true);
        this.obstacles.add(z);
      });
    }

    this.physics.world.setBounds(0, 0, W, H);
    const spawnX = data?.spawnX ?? 160;
    const spawnY = data?.spawnY ?? 752;
    this.player = new Player(this, spawnX, spawnY);
    this.player.setDepth(500);
    this.physics.add.collider(this.player, this.obstacles);
    try {
      localStorage.setItem('codequest_last_pos', JSON.stringify({
        scene: 'ArcaneCitadelScene',
        x: Math.round(spawnX),
        y: Math.round(spawnY),
      }));
    } catch {}

    this._spawnEnvironment();
    this._spawnNpcs();
    this._spawnInteractables();
    this._loadAreaZones();
    this._startAmbientLife();

    this.cameras.main.setBounds(0, 0, W, H);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    const applyCameraZoom = () => {
      if (!this.cameras?.main) return;
      const cam = this.cameras.main;
      cam.setZoom(Math.max(1.4, cam.width / W, cam.height / H));
    };
    applyCameraZoom();
    this.scale.on('resize', applyCameraZoom);
    this.events.once('shutdown', () => this.scale.off('resize', applyCameraZoom));
    this.cameras.main.roundPixels = true;
    this.cameras.main.setBackgroundColor('#0d1117');
    this.cameras.main.fadeIn(420, 8, 12, 24);
    this.isTransitioning = false;
    eventBridge.emit('map-transition', { active: false, label: '' });

    this.promptText = this.add
      .text(0, 0, '', {
        fontSize: '20px',
        fontFamily: 'monospace',
        fontStyle: 'bold',
        color: '#fde047',
        stroke: '#020617',
        strokeThickness: 4,
        backgroundColor: 'rgba(15, 23, 42, 0.92)',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5, 1)
      .setScale(0.42)
      .setDepth(9999)
      .setVisible(false)
      .setResolution(2);

    this.questManager = new QuestManager(this);

    this._unsubCutscene = eventBridge.on('play-cutscene', ({ questId }) => {
      this.playQuestCutscene(Number(questId));
    });

    this._unsubPortal = eventBridge.on('portal-travel', ({ targetScene }) => {
      if (targetScene && targetScene !== 'ArcaneCitadelScene' && !this.isTransitioning) {
        this.isTransitioning = true;
        if (this.player?.lockMovement) this.player.lockMovement();
        sfx.playTone(480, 'sine', 0.3, 0.35);
        eventBridge.emit('map-transition', { active: true, label: 'Kembali ke Logic Forest Deep...' });
        this.cameras.main.fadeOut(420, 8, 12, 24);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          eventBridge.emit('map-changed', {
            scene: targetScene,
            chapter: 'the-forest-of-loops',
            worldWidth: 2048,
            worldHeight: 1408,
          });
          this.scene.start(targetScene, { spawnX: 1620, spawnY: 160, fromPortal: true });
        });
      }
    });

    this.events.once('shutdown', () => {
      if (this._unsubCutscene) this._unsubCutscene();
      if (this._unsubPortal) this._unsubPortal();
      this.ambientTimers.forEach((t) => t && t.remove && t.remove());
      this.ambientTimers = [];
      if (this.questManager?.destroy) this.questManager.destroy();
    });

    eventBridge.emit('game-ready', { worldWidth: W, worldHeight: H });
    eventBridge.emit('map-changed', {
      scene: 'ArcaneCitadelScene',
      chapter: 'arcane-citadel',
      worldWidth: W,
      worldHeight: H,
    });
    eventBridge.emit('area-changed', {
      id: 'gerbang_arcane',
      name: 'Gerbang Sakura Arcane',
      subtitle: 'Python Dasar (print & f-string)',
      color: '#f472b6',
    });
  }

  _spawnEnvironment() {
    // 1. Crisp procedural trees from TMJ `pohon_hias`
    const treeLayer = this.map.getObjectLayer('pohon_hias');
    if (treeLayer?.objects) {
      treeLayer.objects.forEach((o) => {
        const tex = o.properties?.find((p) => p.name === 'texture')?.value || 'woods_tree_pine';
        const sc = Number(o.properties?.find((p) => p.name === 'scale')?.value || 1.45);
        if (this.textures.exists(tex)) {
          const sp = this.add.image(o.x, o.y, tex).setOrigin(0.5, 0.88).setScale(sc);
          sp.setDepth(o.y + 95);
          const z = this.add.zone(o.x, o.y - 8, 28, 16);
          this.physics.add.existing(z, true);
          this.obstacles.add(z);
        }
      });
    }

    // 2. Curated Citadel landmarks, Boss Fortress castle walls, archways & ground details
    const rawMap = this.cache.tilemap.get('arcane_citadel_map')?.data;
    const extra = rawMap?.extra_props || {};

    (extra.landmarks || []).concat(extra.castle_walls || []).forEach(([key, x, y, sc, sw, sh]) => {
      if (this.textures.exists(key)) {
        const sp = this.add.image(x, y, key).setOrigin(0.5, 0.88).setScale(sc);
        sp.setDepth(key === 'obj_castle_pillar' ? y + 100 : y + 95);
        const z = this.add.zone(x, y - sh / 2, sw, sh);
        this.physics.add.existing(z, true);
        this.obstacles.add(z);

        // Subtle bobbing on arcane obelisks
        if (key === 'citadel_obelisk') {
          this.tweens.add({
            targets: sp,
            y: y - 4,
            duration: 1700 + Math.random() * 500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
      }
    });

    // Overhead walk-under grand archways
    (extra.archways || []).forEach(([key, x, y, sc]) => {
      if (this.textures.exists(key)) {
        this.add.image(x, y, key).setOrigin(0.5, 0.85).setScale(sc).setDepth(y + 420);
      }
    });

    (extra.ground_details || []).forEach(([key, x, y]) => {
      if (this.textures.exists(key)) {
        this.add.image(x, y, key).setOrigin(0.5, 0.5).setDepth(4);
      }
    });
  }

  _startAmbientLife() {
    // 1. Animated Arcane Mana Fountain sparkles at (704, 1136)
    this.ambientTimers.push(
      this.time.addEvent({
        delay: 240,
        loop: true,
        callback: () => {
          if (!this.scene?.isActive()) return;
          const drop = this.add.circle(704 + Phaser.Math.Between(-6, 6), 1104, 2, 0x7dd3fc, 0.95).setDepth(1250);
          const dx = Phaser.Math.Between(-18, 18);
          this.tweens.add({
            targets: drop,
            x: 704 + dx,
            y: 1126,
            alpha: 0,
            scale: 0.4,
            duration: 520,
            ease: 'Quad.easeIn',
            onComplete: () => drop.destroy(),
          });
        },
      })
    );

    // 2. Drifting Pink Sakura Petals around Gerbang Sakura Arcane (West)
    this.ambientTimers.push(
      this.time.addEvent({
        delay: 360,
        loop: true,
        callback: () => {
          if (!this.scene?.isActive()) return;
          const sx = Phaser.Math.Between(140, 480);
          const sy = Phaser.Math.Between(520, 880);
          const petal = this.add.ellipse(sx, sy, 4, 2.5, 0xf9a8d4, 0.9).setDepth(1600);
          this.tweens.add({
            targets: petal,
            x: sx + Phaser.Math.Between(24, 52),
            y: sy + Phaser.Math.Between(18, 42),
            angle: Phaser.Math.Between(90, 260),
            alpha: 0,
            duration: 2100,
            ease: 'Sine.easeInOut',
            onComplete: () => petal.destroy(),
          });
        },
      })
    );

    // 3. Ambient Cyan/Violet Mana Fireflies in Crystal Grove & Citadel
    this.ambientTimers.push(
      this.time.addEvent({
        delay: 420,
        loop: true,
        callback: () => {
          if (!this.scene?.isActive()) return;
          const fx = Phaser.Math.Between(1180, 1860);
          const fy = Phaser.Math.Between(640, 1280);
          const col = Math.random() > 0.5 ? 0x38bdf8 : 0xc084fc;
          const mote = this.add.circle(fx, fy, 2, col, 0.85).setDepth(1500);
          this.tweens.add({
            targets: mote,
            x: fx + Phaser.Math.Between(-20, 20),
            y: fy - Phaser.Math.Between(18, 36),
            alpha: 0,
            duration: 1800,
            ease: 'Sine.easeOut',
            onComplete: () => mote.destroy(),
          });
        },
      })
    );
  }

  _spawnNpcs() {
    const configs = [
      {
        npcId: 'master_pyra',
        displayName: 'Master Pyra',
        role: 'Penyihir Agung Python',
        sprite: 'npc_master_pyra',
        scale: 1.18,
        x: 320,
        y: 704,
        questId: 19,
        questIds: [19],
        dialog: 'Selamat datang di Arcane Citadel! Di sini mantra kode ditulis memakai Python. Bantu aku menyalakan salam gerbang dengan `print()`!',
        completedDialog: 'Bagus sekali! Gerbang Sakura Arcane kini mengenali mantramu!',
      },
      {
        npcId: 'archivist_vex',
        displayName: 'Archivist Vex',
        role: 'Pustakawan Agung List',
        sprite: 'npc_archivist_vex',
        scale: 1.18,
        x: 592,
        y: 1136,
        questId: 20,
        questIds: [20],
        dialog: 'Rak gulungan sihir di Perpustakaan Sihir berantakan! Susun ulang baris kode Python (`list`, `len()`, dan `[-1]`) untuk menata gulungan terakhir!',
        completedDialog: 'Terima kasih! Semua gulungan sihir sudah terdata rapi!',
      },
      {
        npcId: 'eron',
        displayName: 'Eron the Codekeeper',
        role: 'Ahli Dictionary Mana',
        sprite: 'npc_eron',
        x: 1280,
        y: 704,
        questId: 21,
        questIds: [21],
        dialog: 'Altar mana ini menyimpan energi elemen dalam `dictionary` Python. Jumlahkan mana `fire` dan `ice` agar altar aktif!',
        completedDialog: 'Luar biasa! Altar mana kini berdenyut dengan energi penuh!',
      },
      {
        npcId: 'lyra',
        displayName: 'Lyra the Botanist',
        role: 'Penjaga Kristal Arcane',
        sprite: 'npc_lyra',
        x: 1568,
        y: 1024,
        questId: 22,
        questIds: [22],
        dialog: 'Golem Kristal tersesat di labirin Taman Kristal! Pandu ia menuju Rune Kristal (💎) memakai fungsi dan loop `for i in range(...)` Python!',
        completedDialog: 'Golem Kristal berhasil mencapai Rune! Cahaya kristal murni kembali menerangi seluruh benteng!',
      },
      {
        npcId: 'nova',
        displayName: 'Nova the Engineer',
        role: 'Perakit Meriam Modular',
        sprite: 'npc_nova',
        x: 688,
        y: 352,
        questId: 23,
        questIds: [23],
        dialog: 'Kita butuh fungsi Python modular `def cast_beam(power, mult):` sebelum menantang The Null Architect di Benteng Utara!',
        completedDialog: 'Meriam modular siap tempur! Menujulah ke Benteng Arena Timur Laut!',
      },
      {
        npcId: 'boss_null_architect',
        displayName: 'The Null Architect',
        role: 'Boss Void Python',
        sprite: 'boss_null_architect',
        scale: 1.35,
        x: 1568,
        y: 288,
        questId: 24,
        questIds: [24],
        dialog: 'Hahaha! Seluruh struktur data Arcane Citadel akan kuhapus menjadi `None`! Tunjukkan kemampuan Python-mu dalam 3 Fase Boss Battle!',
        completedDialog: 'Tidak mungkin... arsitektur Python-mu terlalu sempurna...',
      },
      {
        npcId: 'kiko',
        displayName: 'Kiko',
        role: 'Roh Rubah Gerbang',
        sprite: 'npc_kiko',
        x: 432,
        y: 816,
        dialog: 'Kyu~! Di Python tidak perlu titik koma `;` atau kurung kurawal `{}` — cukup indentasi yang rapi!',
      },
      {
        npcId: 'zeph',
        displayName: 'Zeph',
        role: 'Pixie Taman Kristal',
        sprite: 'npc_zeph',
        x: 1424,
        y: 960,
        dialog: 'Bzzzt! Taman Kristal penuh energi mana! Cek Peti Kristal di tenggara untuk bonus +180 XP!',
      },
      {
        npcId: 'sentinel_aegis',
        displayName: 'Sentinel Aegis',
        role: 'Ksatria Penjaga Citadel',
        sprite: 'npc_sentinel_aegis',
        scale: 1.18,
        x: 1280,
        y: 848,
        dialog: 'Salam, Pengembara! Tiga jembatan melintasi sungai berliku di Arcane Citadel. Eron menunggumu di Altar Mana, dan The Null Architect bersemayam di Benteng Utara!',
      },
      {
        npcId: 'artificer_orin',
        displayName: 'Artificer Orin',
        role: 'Perakit Bengkel Modular',
        sprite: 'npc_artificer_orin',
        scale: 1.18,
        x: 560,
        y: 384,
        dialog: 'Hai! Dengan fungsi `def` di Python, kita bisa merakit mantra modular yang rapi dan mudah dipakai ulang!',
      },
    ];

    configs.forEach((cfg) => {
      const npc = new NPC(this, cfg);
      if (cfg.npcId === 'boss_null_architect') {
        this.tweens.add({
          targets: npc,
          y: cfg.y - 6,
          duration: 1300,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      } else if (cfg.npcId === 'zeph') {
        this.tweens.add({
          targets: npc,
          y: cfg.y - 5,
          duration: 1100,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      this.npcs.push(npc);
      this.physics.add.collider(this.player, npc);
    });
  }

  _spawnInteractables() {
    this.props.push(new InteractiveObject(this, {
      id: 'return_forest',
      x: 80,
      y: 752,
      texture: 'prop_glitch_portal',
      type: 'portal',
      targetScene: 'LogicForestDeepScene',
      isLocked: false,
      label: 'Portal Kembali ke Logic Forest Deep',
      message: 'Kembali ke Logic Forest Deep (Chapter 2)?',
    }));

    const signs = [
      ['papan_gerbang', 256, 688, '━━ GERBANG SAKURA ARCANE (CHAPTER 3: PYTHON) ━━\n→ Timur: Jembatan Mana & Taman Kristal\n↑ Utara: Bengkel Nova | ↓ Selatan: Alun-Alun Perpustakaan'],
      ['papan_persimpangan', 592, 704, '📍 PERSIMPANGAN CITADEL\n↑ Bengkel Modular (Nova) • ↓ Air Mancur & Perpustakaan Sihir (Kurir Array)\n→ Jembatan Utama menuju Altar Mana (Eron)'],
      ['papan_kristal', 1408, 704, '💎 TAMAN KRISTAL ARCANE\n→ Tenggara: Lyra & Peti Kristal (+180 XP)\n↑ Utara: Benteng Arena The Null Architect'],
      ['papan_arena', 1504, 544, '⚔️ GERBANG BENTENG BOSS\nDi balik gerbang ini menanti The Null Architect (Quest #24 • Python 3 Fase). Pastikan siap sebelum bertarung!'],
    ];
    signs.forEach(([id, x, y, message]) => {
      this.props.push(new InteractiveObject(this, {
        id, x, y,
        texture: 'prop_signpost',
        type: 'signpost',
        label: 'Papan Petunjuk',
        message,
      }));
    });

    this.props.push(new InteractiveObject(this, {
      id: 'peti_citadel_1',
      x: 816,
      y: 1216,
      texture: 'prop_chest_closed',
      type: 'chest',
      chestDbId: 910,
      xpReward: 120,
      label: 'Peti Perpustakaan Arcane (+120 XP)',
      message: 'Kamu membuka Peti Perpustakaan dan menemukan Kitab Python (+120 XP)!',
    }));

    const chest2 = new InteractiveObject(this, {
      id: 'peti_citadel_2',
      x: 1776,
      y: 1216,
      texture: 'prop_chest_closed',
      type: 'chest',
      chestDbId: 911,
      xpReward: 180,
      label: 'Peti Kristal Arcane (+180 XP)',
      message: 'Kamu membuka Peti Kristal Arcane (+180 XP)!',
    });
    chest2.setTint(0xc084fc);
    this.props.push(chest2);

    this.props.forEach((prop) => {
      if (prop.visible && prop.type !== 'portal') {
        this.physics.add.collider(this.player, prop);
      }
    });
  }

  _loadAreaZones() {
    const layer = this.map.getObjectLayer('zona_area');
    if (!layer?.objects) return;
    const getProp = (o, key, fallback = null) => o.properties?.find((p) => p.name === key)?.value ?? fallback;
    this.areaZones = layer.objects.map((o) => ({
      id: getProp(o, 'area_id', o.name),
      name: o.name,
      subtitle: getProp(o, 'topik_pemrograman', 'Arcane Citadel'),
      color: getProp(o, 'warna', '#38bdf8'),
      x: o.x,
      y: o.y,
      w: o.width,
      h: o.height,
    }));
  }

  _spawnSparkles(x, y, color = 0x38bdf8, count = 16) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const dist = Phaser.Math.Between(16, 48);
      const p = this.add.circle(x, y, Phaser.Math.Between(2, 4), color, 0.95).setDepth(9000);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist - 10,
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(550, 950),
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  playQuestCutscene(questId) {
    if (this.isPlayingCutscene || !this.player) return;
    const getNpc = (id) => this.npcs.find((n) => n.npcId === id);

    const scenes = {
      19: {
        x: 320, y: 704, portrait: '/assets/portraits/npc_master_pyra.png', speaker: 'Master Pyra',
        caption: '🐍 "Mantra Python pertamamu berhasil! Gerbang Sakura Arcane bersinar menyambutmu!"',
        effect: () => {
          getNpc('master_pyra')?.react('✨');
          this._spawnSparkles(320, 704, 0xf472b6, 24);
        },
      },
      20: {
        x: 688, y: 1136, portrait: '/assets/portraits/npc_archivist_vex.png', speaker: 'Archivist Vex',
        caption: '📚 "List gulungan sihir sudah tersusun rapi! Air Mancur Mana di Alun-Alun menyala terang!"',
        effect: () => {
          getNpc('archivist_vex')?.react('📜');
          this._spawnSparkles(704, 1136, 0x38bdf8, 26);
        },
      },
      21: {
        x: 1280, y: 672, portrait: '/assets/portraits/npc_eron.png', speaker: 'Eron the Codekeeper',
        caption: '🔮 "Dictionary mana menyala! Energi elemen api dan es menyatu di Altar Mana!"',
        effect: () => {
          getNpc('eron')?.react('🔮');
          this._spawnSparkles(1280, 640, 0x38bdf8, 26);
        },
      },
      22: {
        x: 1568, y: 1024, portrait: '/assets/portraits/npc_lyra.png', speaker: 'Lyra the Botanist',
        caption: '💎 "Rune murni telah tersaring! Taman Kristal Arcane kembali bersinar terang!"',
        effect: () => {
          getNpc('lyra')?.react('💎');
          this._spawnSparkles(1568, 1024, 0xc084fc, 26);
        },
      },
      23: {
        x: 688, y: 352, portrait: '/assets/portraits/npc_nova.png', speaker: 'Nova the Engineer',
        caption: '⚡ "Fungsi modular Python aktif! Saatnya menantang The Null Architect di Benteng Utara!"',
        effect: () => {
          getNpc('nova')?.react('⚡');
          this._spawnSparkles(688, 352, 0x4ade80, 24);
        },
      },
      24: {
        x: 1568, y: 288, portrait: '/assets/portraits/boss_null_architect.png', speaker: 'The Null Architect',
        caption: '🏆 "Tidak mungkin! Struktur data Python-mu memulihkan seluruh Arcane Citadel!"',
        effect: () => {
          this.cameras.main.shake(350, 0.01);
          const boss = getNpc('boss_null_architect');
          if (boss) {
            boss.react('💥');
            boss.setAlpha(0.25);
          }
          this._spawnSparkles(1568, 288, 0xfacc15, 28);
          this._spawnSparkles(1568, 288, 0xc084fc, 22);
        },
      },
    };

    const cfg = scenes[questId];
    if (!cfg) return;

    this.isPlayingCutscene = true;
    this.player.lockMovement();
    if (this.player.anims) this.player.anims.play('player_interact', true);

    const cam = this.cameras.main;
    cam.resetFX();
    cam.setVisible(true);
    cam.setAlpha(1);
    cam.stopFollow();
    eventBridge.emit('cutscene-state', {
      active: true,
      caption: cfg.caption,
      portrait: cfg.portrait,
      speaker: cfg.speaker,
    });

    cam.pan(cfg.x, cfg.y, 900, 'Sine.easeInOut', true, (_cam, progress) => {
      if (progress === 1) {
        sfx.playCutsceneSFX(questId);
        cfg.effect();
        this.time.delayedCall(1600, () => {
          cam.pan(this.player.x, this.player.y, 850, 'Sine.easeInOut', true, (_c2, p2) => {
            if (p2 === 1) {
              cam.startFollow(this.player, true, 0.08, 0.08);
              this.player.celebrate();
              this.time.delayedCall(450, () => {
                this.player.unlockMovement();
                this.isPlayingCutscene = false;
                eventBridge.emit('cutscene-state', { active: false, caption: '', portrait: '', speaker: '' });
              });
            }
          });
        });
      }
    });
  }

  showInteractionPrompt(x, y, text) {
    if (!this.promptText) return;
    this.promptText.setText(text).setPosition(x, y).setVisible(true);
  }

  hideInteractionPrompt() {
    if (this.promptText) this.promptText.setVisible(false);
  }

  getClosestNpc(x, y, maxDist) {
    let closest = null;
    let minDist = maxDist;
    for (const npc of this.npcs) {
      const d = Phaser.Math.Distance.Between(x, y, npc.x, npc.y);
      if (d < minDist) {
        minDist = d;
        closest = npc;
      }
    }
    return closest;
  }

  getClosestProp(x, y, maxDist) {
    let closest = null;
    let minDist = maxDist;
    for (const prop of this.props) {
      const d = Phaser.Math.Distance.Between(x, y, prop.x, prop.y);
      if (d < minDist) {
        minDist = d;
        closest = prop;
      }
    }
    return closest;
  }

  update(time, delta) {
    if (this.player) this.player.update(time, delta);
    if (!this.player || this.areaZones.length === 0) return;

    const px = this.player.x;
    const py = this.player.y;
    const found = this.areaZones.find((z) => px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h);
    if (found && found.name !== this.currentZoneName) {
      this.currentZoneName = found.name;
      eventBridge.emit('area-changed', {
        id: found.id,
        name: found.name,
        subtitle: found.subtitle,
        color: found.color,
      });
    }
  }
}
