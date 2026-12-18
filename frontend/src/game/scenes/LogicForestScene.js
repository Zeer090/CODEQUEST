// LogicForestScene.js - Starter Village (1280x960) with Clean Extruded Tileset, Lush Big Trees, Large Medieval Houses & HD Typography
import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import Player from '../entities/Player';
import NPC from '../entities/NPC';
import InteractiveObject from '../entities/InteractiveObject';
import AreaManager from '../systems/AreaManager';
import QuestManager from '../systems/QuestManager';
import { eventBridge } from '../events/EventBridge';
import { sfx } from '../../utils/soundEngine';

export default class LogicForestScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LogicForestScene' });
    this.map = null;
    this.player = null;
    this.npcs = [];
    this.props = [];
    this.obstacles = null;
    this.areaManager = null;
    this.questManager = null;
    this.promptText = null;
    this.templeCrystal = null;
    this.ancientTree = null;
    this.bridgeGlitch = null;
    this.bridgeCollider = null;
    this.exitTrail = null;
    this.fountainTimer = null;
    this.crystalTimer = null;
    this.treeBloomTimer = null;
    this.portalTimer = null;
    this.miloCrate = null;
    this.bridgeLanternsSpawned = false;
    this.isPlayingCutscene = false;
  }

  preload() {
    // 1. Tiled JSON Map & Clean Extruded Tileset (zero vertical lines/seams)
    this.load.tilemapTiledJSON('starter_village', '/assets/maps/starter_village.tmj');
    this.load.image('starter_village_tileset', '/assets/tilesets/starter_village_tileset_extruded.png');

    // 2. Player spritesheet: 256x768px, 4 cols x 8 rows, each frame 64x96
    this.load.spritesheet('hero', '/assets/characters/player_spritesheet_64x96.png', {
      frameWidth: 64,
      frameHeight: 96
    });

    // 6. NPC sprites
    this.load.image('npc_eron', '/assets/characters/npc_eron.png');
    this.load.image('npc_milo', '/assets/characters/npc_milo.png');
    this.load.image('npc_nova', '/assets/characters/npc_nova.png');
    this.load.image('npc_guard', '/assets/characters/npc_guard.png');
    this.load.image('npc_elder', '/assets/characters/npc_elder.png');
    this.load.image('npc_lyra', '/assets/characters/npc_lyra.png?v=3');
    this.load.image('npc_boss_glitch', '/assets/characters/boss_glitch.png');

    // 7. Props
    this.load.image('prop_chest_closed', '/assets/props/chest_closed.png');
    this.load.image('prop_chest_open', '/assets/props/chest_open.png');
    this.load.image('prop_signpost', '/assets/props/signpost.png');
    this.load.image('prop_crystal_glowing', '/assets/props/crystal_glowing.png');
    this.load.image('prop_gate', '/assets/props/barrier_gate.png');
    this.load.image('prop_glitch_portal', '/assets/props/glitch_portal.png?v=2');
    this.load.image('prop_crate', '/assets/props/delivery_crate.png');

    // 8. Pixel 16 Woods v2 (2x crisp nearest-neighbor) & PixelLab Objects
    this.load.image('woods_tree_big', '/assets/woods/tree_big.png');
    this.load.image('woods_tree_med', '/assets/woods/tree_med.png');
    this.load.image('woods_tree_pine', '/assets/woods/tree_pine.png');
    this.load.image('woods_stump', '/assets/woods/stump.png');
    this.load.image('woods_rock', '/assets/woods/rock.png');
    this.load.image('woods_rock_small', '/assets/woods/rock_small.png');
    this.load.image('woods_twig', '/assets/woods/twig.png');
    this.load.image('woods_bush', '/assets/woods/bush.png');
    this.load.image('woods_flower_purple', '/assets/woods/flower_purple.png');
    this.load.image('woods_mushroom_red', '/assets/woods/mushroom_red.png');
    this.load.image('woods_mushroom_blue', '/assets/woods/mushroom_blue.png');
    this.load.image('woods_water_rock', '/assets/woods/water_rock.png');
    this.load.image('woods_lilypad', '/assets/woods/lilypad.png');
    this.load.image('woods_cattail', '/assets/woods/cattail.png');
    this.load.image('pixellab_crystal_tree', '/assets/pixellab/crystal_tree.png');
    this.load.image('pixellab_ancient_tree', '/assets/pixellab/ancient_tree.png');
    this.load.image('pixellab_cottage', '/assets/pixellab/cottage_village.png');
    this.load.image('obj_village_well', '/assets/map_objects/village_well_stone.png');
    this.load.image('obj_village_cart', '/assets/map_objects/village_cart.png');

    this.load.on('loaderror', (file) => {
      console.warn('[LogicForest] Asset failed to load:', file.key, file.url);
    });
  }

  create(data) {
    if (!data?.fromPortal && typeof window !== 'undefined' && !window.__cqPosRestored) {
      window.__cqPosRestored = true;
      try {
        const raw = localStorage.getItem('codequest_last_pos');
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
            if (saved.scene === 'LogicForestDeepScene' || saved.scene === 'ArcaneCitadelScene') {
              this.scene.start(saved.scene, { spawnX: saved.x, spawnY: saved.y, fromPortal: true });
              return;
            }
            if (saved.scene === 'LogicForestScene') {
              data = { ...(data || {}), spawnX: saved.x, spawnY: saved.y };
            }
          }
        }
      } catch { }
    }

    console.log('[LogicForest] Building Starter Village World...');
    this.npcs = [];
    this.props = [];
    this.bridgeLanternsSpawned = false;
    this.fountainGraphics = null;
    this.fountainTimer = null;
    this.crystalTimer = null;
    this.treeBloomTimer = null;
    this.portalTimer = null;

    // 1. Build Tilemap with clean extruded tileset (32x32 tiles, margin: 1, spacing: 2)
    this.map = this.make.tilemap({ key: 'starter_village' });
    const tileset = this.map.addTilesetImage(
      'starter_village_tileset',
      'starter_village_tileset',
      32, 32, 1, 2
    );

    this.map.createLayer('Ground', tileset, 0, 0).setDepth(0);
    this.map.createLayer('Terrain', tileset, 0, 0).setDepth(1);
    this.map.createLayer('Decoration', tileset, 0, 0).setDepth(2);
    this.map.createLayer('Objects', tileset, 0, 0).setDepth(3);
    this.map.createLayer('Above', tileset, 0, 0).setDepth(2000);

    const W = this.map.widthInPixels;  // 1280
    const H = this.map.heightInPixels; // 960

    // 2. Physics bounds
    this.physics.world.setBounds(0, 0, W, H);

    // 3. Collision system
    this.obstacles = this.physics.add.staticGroup();
    this._setupTiledCollisions();

    // 4. Spawn Player at village entrance (or custom return spawn)
    const spawnObj = this.map.findObject('SpawnPoints', o => o.name === 'player_spawn');
    const spawnX = data?.spawnX ?? (spawnObj ? spawnObj.x : 192);
    const spawnY = data?.spawnY ?? (spawnObj ? spawnObj.y : 752);

    this.player = new Player(this, spawnX, spawnY);
    this.physics.add.collider(this.player, this.obstacles);

    // 5. Spawn Environment Trees, Bushes, Rocks & PixelLab Objects
    this._spawnEnvironmentObjects();

    // 6. Spawn NPCs at verified collision-free coordinates
    this._spawnNPCs();

    // 6. Spawn Interactive Props
    this._spawnProps();

    // 8. Camera setup with roundPixels: true to eliminate subpixel artifacts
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

    // 9. Crisp bold HD Floating Interaction Prompt
    this.promptText = this.add.text(0, 0, '', {
      fontSize: '20px',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      color: '#fde047',
      stroke: '#020617',
      strokeThickness: 4,
      backgroundColor: 'rgba(15, 23, 42, 0.92)',
      padding: { x: 10, y: 5 },
      resolution: 3,
    }).setOrigin(0.5, 1).setScale(0.42).setDepth(9999).setVisible(false);

    // 10. Systems
    this.areaManager = new AreaManager(this);
    this.questManager = new QuestManager(this);

    // 11. Notify React
    eventBridge.emit('game-ready', { worldWidth: W, worldHeight: H });
    eventBridge.emit('map-changed', {
      scene: 'LogicForestScene',
      chapter: 'the-awakening',
      worldWidth: W,
      worldHeight: H,
    });

    // 12. Respawn listener (cleaned up on shutdown to prevent stale scene crashes)
    this._onRespawn = () => {
      try { localStorage.removeItem('codequest_last_pos'); } catch { }
      if (this.player && this.player.active) this.player.setPosition(spawnX, spawnY);
    };
    window.addEventListener('codequest-respawn', this._onRespawn);

    // 13. Cutscene & Portal listeners
    this._unsubCutscene = eventBridge.on('play-cutscene', ({ questId }) => {
      this.playQuestCutscene(Number(questId));
    });

    this._unsubPortal = eventBridge.on('portal-travel', ({ targetScene }) => {
      if (targetScene && targetScene !== 'LogicForestScene' && !this.isTransitioning) {
        this.isTransitioning = true;
        if (this.player && this.player.lockMovement) this.player.lockMovement();
        sfx.playTone(540, 'sine', 0.3, 0.35);
        eventBridge.emit('map-transition', { active: true, label: 'Memasuki Logic Forest...' });
        this.cameras.main.fadeOut(420, 8, 12, 24);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          eventBridge.emit('map-changed', {
            scene: targetScene,
            chapter: 'the-forest-of-loops',
            worldWidth: 2048,
            worldHeight: 1408,
          });
          this.scene.start(targetScene, { spawnX: 208, spawnY: 1136, fromPortal: true });
        });
      }
    });

    this.events.once('shutdown', () => {
      if (this._onRespawn) window.removeEventListener('codequest-respawn', this._onRespawn);
      if (this._unsubCutscene) this._unsubCutscene();
      if (this._unsubPortal) this._unsubPortal();
      if (this.questManager && this.questManager.destroy) this.questManager.destroy();
    });

    console.log('[LogicForest] Scene ready! Player spawned at', spawnX, spawnY);
  }

  _setupTiledCollisions() {
    const colLayer = this.map.getObjectLayer('Collision');
    if (colLayer && colLayer.objects) {
      colLayer.objects.forEach(o => {
        const zone = this.add.zone(o.x + o.width / 2, o.y + o.height / 2, o.width, o.height);
        this.physics.add.existing(zone, true);
        this.obstacles.add(zone);
      });
      console.log(`[LogicForest] Loaded ${colLayer.objects.length} collision zones from TMJ.`);
    }

    const W = this.map.widthInPixels;
    const H = this.map.heightInPixels;
    const addBoundary = (x, y, w, h) => {
      const z = this.add.zone(x + w / 2, y + h / 2, w, h);
      this.physics.add.existing(z, true);
      this.obstacles.add(z);
    };
    addBoundary(0, 0, W, 16);
    addBoundary(0, H - 16, W, 16);
    addBoundary(0, 0, 16, H);
    addBoundary(W - 16, 0, 16, H);
  }

  _spawnEnvironmentObjects() {
    // Helper: spawn Y-sorted tree/bush/prop with optional trunk collider
    const placeObj = (key, x, y, scale = 1, originY = 0.88, solidW = 0, solidH = 0) => {
      const sprite = this.add.image(x, y, key).setOrigin(0.5, originY).setScale(scale);
      sprite.setDepth(y + 100);
      if (solidW > 0 && solidH > 0) {
        const z = this.add.zone(x, y - solidH / 2, solidW, solidH);
        this.physics.add.existing(z, true);
        this.obstacles.add(z);
      }
      return sprite;
    };

    // Helper: flat ground details (flowers, mushrooms, small rocks) above ground, below player
    const placeGround = (key, x, y, scale = 1) => {
      return this.add.image(x, y, key).setOrigin(0.5, 0.5).setScale(scale).setDepth(4);
    };

    // --- 1. Verified Zero-Overlap Trees in Open Clearings ---
    // Checked against starter_village.tmj Objects/Above/Terrain/Water, NPCs, Props & each other
    placeObj('pixellab_crystal_tree', 832, 208, 1.15, 0.9, 28, 16);
    placeObj('woods_tree_pine', 816, 400, 1.1, 0.9, 22, 14);
    this.ancientTree = placeObj('pixellab_ancient_tree', 368, 556, 0.88, 0.9, 26, 14);
    this.ancientTree.setTint(0x6b5b4d); // Layu sebelum Quest #8 selesai
    this.ancientTree.setAlpha(0.9);
    placeObj('woods_tree_med', 1056, 548, 0.9, 0.9, 22, 14);
    placeObj('obj_village_well', 304, 496, 0.78, 0.9, 28, 16);

    // Broken/Glitch bridge gate & solid physics collider spanning full 64px bridge width (1088, 324)
    this.bridgeGlitch = new InteractiveObject(this, {
      id: 'bridge_gate', x: 1088, y: 324,
      texture: 'prop_gate', type: 'gate', isLocked: true,
      label: 'Penghalang Jembatan Timur',
      message: 'Segel Glitch mengunci jembatan ini! Selesaikan Quest #9 (The Forgotten Path) bersama Nova untuk membukanya.'
    });
    this.bridgeGlitch.setScale(1.18, 0.9).setTint(0xec4899).setDepth(350);
    this.props.push(this.bridgeGlitch);

    this.bridgeCollider = this.add.zone(1088, 324, 96, 36);
    this.physics.add.existing(this.bridgeCollider, true);
    this.obstacles.add(this.bridgeCollider);

    this.tweens.add({
      targets: this.bridgeGlitch,
      alpha: 0.55, duration: 700, yoyo: true, repeat: -1
    });

    // --- 2. Verified Zero-Overlap Bushes, Stumps & Rocks ---
    placeObj('woods_bush', 160, 160, 1.0, 0.85);
    placeObj('woods_stump', 992, 384, 1.0, 0.85, 24, 14);
    placeObj('woods_rock', 288, 480, 1.0, 0.85, 24, 14);
    placeObj('woods_bush', 544, 736, 1.0, 0.85);

    // --- 3. Verified Zero-Overlap Ground Details ---
    placeGround('woods_flower_purple', 416, 192, 1.0);
    placeGround('woods_mushroom_red', 384, 288, 1.0);
    placeGround('woods_mushroom_blue', 800, 640, 1.0);
    placeGround('woods_flower_purple', 416, 736, 1.0);
    placeGround('woods_rock_small', 832, 768, 1.0);

    console.log('[LogicForest] Spawned 13 zero-overlap pixel_16_woods & PixelLab objects.');
  }

  _spawnNPCs() {
    const configs = [
      {
        npcId: 'elder', displayName: 'Elder Alden', role: 'Ketua Desa',
        sprite: 'npc_elder', x: 240, y: 720, questId: 0,
        dialog: 'Selamat datang di CODEQUEST, petualang muda! Gunakan tombol WASD / Panah untuk bergerak. Dekati warga atau objek lalu tekan [E] (atau klik langsung) untuk berinteraksi.',
        completedDialog: 'Semoga petualangan logikamu diberkahi kebijaksanaan para arsitek kode purba!'
      },
      {
        npcId: 'eron', displayName: 'Eron the Codekeeper', role: 'Guardian of Logic',
        sprite: 'npc_eron', x: 688, y: 316, questId: 1, questIds: [1, 3, 5, 10, 12],
        dialog: 'Selamat datang di Starter Village, Apprentice Coder! Kristal Energi di dekat rumahku padam akibat The Glitch. Deklarasikan variabel `status = "ONLINE"` di Code Lab untuk memulihkannya!',
        questDialogs: {
          1: 'Selamat datang di Starter Village, Apprentice Coder! Kristal Energi di dekat rumahku padam akibat The Glitch. Deklarasikan variabel `status = "ONLINE"` di Code Lab untuk memulihkannya!',
          3: 'Prasasti kuno di hutan barat memancarkan kode rune purba. Buka Code Lab dan kembalikan mantra `"ANCIENT_SEAL_UNLOCKED"`!',
          5: 'Ingat! Urutan baris kode menentukan hasil akhir. Kalikan `x` dengan 2 lebih dulu baru tambah 5 agar hasilnya `25`!',
          10: 'Gerbang Kuil Logika butuh dua kunci aktif sekaligus (`keyA && keyB`). Uji logikamu di Code Lab!',
          12: 'Ini ujian akhir Chapter 1! Buktikan kamu telah menguasai urutan, variabel, dan logika boolean!'
        },
        completedDialog: 'Luar biasa! Seluruh tantangan logikamu di desa ini telah tuntas!'
      },
      {
        npcId: 'milo', displayName: 'Milo the Courier', role: 'Kurir Ekspres',
        sprite: 'npc_milo', x: 940, y: 460, questId: 2, questIds: [2, 7],
        dialog: 'Tolong! Paket-paket penting desa tercecer di jalanan timur! Flowchart algoritma pengantaranku teracak oleh The Glitch. Bantu aku susun ulang diagram alurnya!',
        questDialogs: {
          2: 'Tolong! Paket-paket penting desa tercecer di jalanan timur! Flowchart algoritma pengantaranku teracak oleh The Glitch. Bantu aku susun ulang diagram alurnya!',
          7: 'Hei! Aku menemukan jejak monster The Glitch di semak utara! Bantu konfirmasi koordinat pelacakan di Code Lab!'
        },
        completedDialog: 'Hore! Semua paket dan pelacakan rute sudah aman terkendali!'
      },
      {
        npcId: 'nova', displayName: 'Nova the Engineer', role: 'Insinyur Air',
        sprite: 'npc_nova', x: 590, y: 420, questId: 4, questIds: [4, 9],
        dialog: 'Mekanisme hidrolik air mancur desa membutuhkan fungsi pengecekan tekanan minimal 80%. Bantu perbaiki kodenya di Code Lab agar air kembali mengalir!',
        questDialogs: {
          4: 'Mekanisme hidrolik air mancur desa membutuhkan fungsi pengecekan tekanan minimal 80%. Bantu perbaiki kodenya di Code Lab agar air kembali mengalir!',
          9: 'Jembatan koordinat di seberang rawa terkunci oleh sinyal boolean. Bantu ubah statusnya menjadi `true` agar bisa dilewati!'
        },
        completedDialog: 'Tekanan air mancur dan jalur jembatan kini optimal!'
      },
      {
        npcId: 'guard', displayName: 'Silas the Merchant', role: 'Pedagang Desa',
        sprite: 'npc_guard', x: 920, y: 700, questId: 6, questIds: [6],
        dialog: 'Halo pengembara! Buku kas dan kalkulator koin belanjaku rusak akibat The Glitch. Bantu aku buat fungsi perhitungan total koin di Code Lab!',
        completedDialog: 'Mantap! Perhitungan koin tokoku kembali otomatis dan akurat!'
      },
      {
        npcId: 'lyra', displayName: 'Lyra the Botanist', role: 'Penjaga Flora',
        sprite: 'npc_lyra', x: 280, y: 560, questId: 8, questIds: [8],
        dialog: 'Tolong! Pohon suci di kebun ini layu karena The Glitch! Bantu aku perbaiki logika air dan matahari (100 && 100) di Code Lab agar pohonnya mekar kembali!',
        completedDialog: 'Lihat! Pohon suci kembali mekar bercahaya berkat kodemu!'
      },
      {
        npcId: 'boss_glitch', displayName: 'The Glitch Sovereign', role: 'Boss Anomali',
        sprite: 'npc_boss_glitch', portrait: '/assets/portraits/boss_glitch.png', x: 1090, y: 384, questId: 11, questIds: [11],
        dialog: 'Hahaha! Berani sekali kau mendekati Portal Timur, Apprentice Coder! Buktikan kemampuan kodemu dalam 3 Fase Pertarungan Boss!',
        completedDialog: 'Mustahil... sistem logikaku telah dimurnikan oleh kodemu...'
      }
    ];

    this.npcs = configs.map(cfg => new NPC(this, cfg));
    const bossNpc = this.npcs.find(n => n.npcId === 'boss_glitch');
    if (bossNpc) {
      bossNpc.setScale(1.05);
      this.tweens.add({
        targets: bossNpc,
        y: 378, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
      });
    }
    console.log('[LogicForest] Spawned 5 NPCs at verified coordinates.');
  }

  _spawnProps() {
    // 1. Glowing Energy Crystal beside Eron's study
    this.templeCrystal = new InteractiveObject(this, {
      id: 'crystal_eron', x: 740, y: 290,
      texture: 'prop_crystal_glowing', type: 'crystal',
      label: 'Kristal Inti Energi',
      message: 'Kristal purba berpendar energi sintaks logika. Selesaikan Quest #1 bersama Eron untuk memulihkan daya penuhnya!'
    });
    this.templeCrystal.setScale(1.1);
    this.tweens.add({
      targets: this.templeCrystal,
      y: 280, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });
    this.props.push(this.templeCrystal);

    // 2. Beginner Chest in Community Garden
    const chest1 = new InteractiveObject(this, {
      id: 'chest_village', x: 190, y: 440,
      texture: 'prop_chest_closed', type: 'chest',
      chestDbId: 900, xpReward: 25,
      label: 'Peti Permulaan (+25 XP)',
      message: 'Kamu membuka Peti Permulaan! Menemukan Gulungan Logika Sintaks Dasar (+25 XP) 📜'
    });
    this.props.push(chest1);

    // 2b. Rich Treasure Chest across the East Bridge (unlocked after Quest #9!)
    const bridgeChest = new InteractiveObject(this, {
      id: 'chest_bridge_treasure', x: 1140, y: 270,
      texture: 'prop_chest_closed', type: 'chest',
      chestDbId: 901, xpReward: 150,
      label: 'Peti Harta Karun Jembatan (+150 XP)',
      message: 'Selamat! Kamu menyeberangi jembatan yang telah pulih dan menemukan Peti Harta Karun Kuno (+150 XP) 💎'
    });
    bridgeChest.setTint(0xfde047);
    this.props.push(bridgeChest);

    // 3. Quest Board at East Plaza
    const questBoard = new InteractiveObject(this, {
      id: 'board_village', x: 896, y: 448,
      texture: 'prop_signpost', type: 'sign',
      label: 'Quest Board Desa',
      message: '📋 PAPAN PENGUMUMAN DESA\n\n[Aktif] Quest #1: The First Contact → Bicara dengan Eron\n[Tersedia] Quest #2: The Lost Delivery → Bantu Milo\n[Terkunci] Wilayah Timur: Logic Forest Trail'
    });
    this.props.push(questBoard);

    // 4. Village Fountain in Plaza Center (exact TMJ basin center: 656, 505)
    const fountain = new InteractiveObject(this, {
      id: 'fountain_center', x: 656, y: 505,
      texture: 'prop_crystal_glowing', type: 'prop',
      label: 'Air Mancur Plaza',
      message: 'Air mancur batu pualam purba. Gemericik airnya jernih menenangkan pikiran para programmer yang sedang debugging.'
    });
    fountain.setVisible(false);
    this.props.push(fountain);

    // 5. Village Well
    const well = new InteractiveObject(this, {
      id: 'well_village', x: 416, y: 384,
      texture: 'prop_crystal_glowing', type: 'prop',
      label: 'Sumur Tua Desa',
      message: 'Sumur batu sedalam 30 meter. Suara pantulan air di bawah berirama teratur seperti clock cycle prosesor.'
    });
    well.setVisible(false);
    this.props.push(well);

    // 6. Village Gate Sign
    const gateSign = new InteractiveObject(this, {
      id: 'gate_sign', x: 140, y: 720,
      texture: 'prop_signpost', type: 'sign',
      label: 'Gerbang Selatan Starter Village',
      message: '━━ SELAMAT DATANG DI STARTER VILLAGE ━━\n\n↑ Utara: Plaza Desa, Sumur & Rumah Eron\n→ Timur: Quest Board & Training Yard\n← Barat: Kebun Warga & Hutan Alami'
    });
    this.props.push(gateSign);

    // 7. East Forest Trail Glitch Portal -> Logic Forest Deep (Map 2), centered on east dirt road (y=448)
    this.exitTrail = new InteractiveObject(this, {
      id: 'exit_trail', x: 1200, y: 448,
      texture: 'prop_glitch_portal', type: 'portal',
      targetScene: 'LogicForestDeepScene',
      isLocked: true,
      label: 'Portal Timur ke Logic Forest Deep',
      message: 'Portal anomali menuju Logic Forest Deep (Chapter 2). Kalahkan Boss The Glitch Sovereign (Quest #11) untuk membuka segelnya!'
    });
    this.props.push(this.exitTrail);

    // Make all non-portal interactive props (chests, signs, crystals, gates) solid
    this.props.forEach((prop) => {
      if (prop.visible && prop.type !== 'portal') {
        this.physics.add.collider(this.player, prop);
      }
    });
  }

  setCrystalActive(active) {
    if (!this.templeCrystal) return;
    if (!active) {
      this.templeCrystal.setTint(0x475569);
      return;
    }
    this.templeCrystal.setTint(0x38bdf8);
    if (this.crystalTimer) return;

    const aura = this.add.ellipse(740, 304, 40, 14, 0x38bdf8, 0.28).setDepth(280);
    this.tweens.add({
      targets: aura,
      scaleX: 1.35, scaleY: 1.25, alpha: 0.12,
      duration: 950, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });

    this.crystalTimer = this.time.addEvent({
      delay: 320,
      loop: true,
      callback: () => {
        if (!this.scene || !this.scene.isActive()) return;
        const bx = 740 + Phaser.Math.Between(-16, 16);
        const by = 296 + Phaser.Math.Between(-8, 6);
        const beam = this.add.rectangle(bx, by, 2, Phaser.Math.Between(10, 18), 0x7dd3fc, 0.85).setDepth(650);
        this.tweens.add({
          targets: beam,
          y: by - 26, alpha: 0, scaleY: 1.4,
          duration: 650, ease: 'Quad.easeOut',
          onComplete: () => beam.destroy()
        });
        if (Math.random() > 0.45) {
          const star = this.add.star(740 + Phaser.Math.Between(-20, 20), 278 + Phaser.Math.Between(-14, 10), 4, 2, 5, 0xe0f2fe, 0.95).setDepth(660);
          this.tweens.add({
            targets: star,
            angle: 90, scale: 0.2, alpha: 0,
            duration: 550, onComplete: () => star.destroy()
          });
        }
      }
    });
  }

  setCourierActive(active) {
    if (!active || this.miloCrate) return;
    this.miloCrate = this.add.image(968, 466, 'prop_crate').setScale(0.7).setDepth(566);
    this.tweens.add({
      targets: this.miloCrate,
      y: 461, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });
  }

  setAncientTreeBlooming(blooming) {
    if (!this.ancientTree) return;
    if (blooming) {
      this.ancientTree.clearTint();
      this.ancientTree.setAlpha(1);
      this.ancientTree.setScale(1.08);
      if (!this.treeBloomTimer) {
        const aura = this.add.ellipse(320, 586, 56, 18, 0x4ade80, 0.22).setDepth(580);
        this.tweens.add({
          targets: aura,
          scaleX: 1.25, alpha: 0.08, duration: 1200, yoyo: true, repeat: -1
        });
        this.treeBloomTimer = this.time.addEvent({
          delay: 380,
          loop: true,
          callback: () => {
            if (!this.scene || !this.scene.isActive() || !this.ancientTree) return;
            const lx = this.ancientTree.x + Phaser.Math.Between(-28, 28);
            const ly = this.ancientTree.y - Phaser.Math.Between(26, 56);
            const isStar = Math.random() > 0.5;
            const leaf = isStar
              ? this.add.star(lx, ly, 4, 1.5, 4, 0x67e8f9, 0.95).setDepth(700)
              : this.add.rectangle(lx, ly, 4, 3, 0x4ade80, 0.9).setAngle(35).setDepth(700);
            this.tweens.add({
              targets: leaf,
              x: lx + Phaser.Math.Between(-12, 12),
              y: ly + (isStar ? -18 : 16),
              angle: leaf.angle + 140,
              alpha: 0,
              duration: 1100,
              ease: 'Sine.easeOut',
              onComplete: () => leaf.destroy()
            });
          }
        });
      }
    } else {
      this.ancientTree.setTint(0x6b5b4d);
      this.ancientTree.setAlpha(0.9);
      this.ancientTree.setScale(0.92);
    }
  }

  setPortalActive(active) {
    if (!this.exitTrail) return;
    this.exitTrail.isLocked = !active;
    if (!active) return;

    this.exitTrail.setTint(0x38bdf8);
    const bossNpc = this.npcs.find((n) => n.npcId === 'boss_glitch');
    if (bossNpc) bossNpc.setAlpha(0.25);

    if (this.portalTimer) return;
    this.portalTimer = this.time.addEvent({
      delay: 260,
      loop: true,
      callback: () => {
        if (!this.scene || !this.scene.isActive()) return;
        const ang = Math.random() * Math.PI * 2;
        const r = Phaser.Math.Between(14, 24);
        const px = 1200 + Math.cos(ang) * r;
        const py = 448 + Math.sin(ang) * r;
        const spark = this.add.star(px, py, 4, 1.5, 4.5, Math.random() > 0.5 ? 0x38bdf8 : 0xe879f9, 0.95).setDepth(720);
        this.tweens.add({
          targets: spark,
          x: 1200, y: 448, angle: 180, scale: 0.2, alpha: 0,
          duration: 550, ease: 'Quad.easeIn',
          onComplete: () => spark.destroy()
        });
      }
    });
  }

  unlockEastBridge(animate = false) {
    if (this.bridgeCollider) {
      this.obstacles.remove(this.bridgeCollider, true, true);
      this.bridgeCollider = null;
    }
    if (this.bridgeGlitch) {
      this.tweens.killTweensOf(this.bridgeGlitch);
      this.props = this.props.filter((p) => p !== this.bridgeGlitch);
      if (animate) {
        const target = this.bridgeGlitch;
        this.bridgeGlitch = null;
        this.tweens.add({
          targets: target,
          alpha: 0, scale: 1.4, angle: 12, duration: 550,
          onComplete: () => target.destroy()
        });
      } else {
        this.bridgeGlitch.destroy();
        this.bridgeGlitch = null;
      }
    }
    if (!this.bridgeLanternsSpawned) {
      this.bridgeLanternsSpawned = true;
      [1048, 1112].forEach((lx) => {
        const glow = this.add.star(lx, 326, 4, 3, 7, 0xfbbf24, 0.85).setDepth(640);
        this.tweens.add({
          targets: glow,
          scale: 1.35, alpha: 0.45, angle: 45,
          duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
        });
      });
    }
  }

  startFountainAnimation() {
    if (this.fountainGraphics) return;
    const spoutX = 656;
    const spoutY = 468;
    const basinY = 504;

    this.fountainGraphics = this.add.graphics().setDepth(655);

    const streams = [
      { dir: -1, spread: 21, peak: 14 },
      { dir: 1, spread: 21, peak: 14 },
      { dir: -1, spread: 13, peak: 19 },
      { dir: 1, spread: 13, peak: 19 },
    ];

    this._onFountainUpdate = (time) => {
      if (!this.fountainGraphics || !this.scene.isActive()) return;
      const g = this.fountainGraphics;
      g.clear();

      const phase = (time * 0.0024) % 1;

      // 1. Top vertical bubbling water plume at the spout
      const jetH = 8 + Math.sin(time * 0.015) * 3;
      g.fillStyle(0x38bdf8, 0.85);
      g.fillRect(spoutX - 2, spoutY - jetH, 4, jetH);
      g.fillStyle(0xe0f2fe, 0.95);
      g.fillRect(spoutX - 1, spoutY - jetH - 2, 2, 4);

      // 2. Continuous parabolic water arcs + flowing highlight droplets
      streams.forEach((s, idx) => {
        const steps = 10;
        for (let i = 0; i < steps; i++) {
          const t = i / steps;
          const x = spoutX + s.dir * s.spread * t;
          const y = spoutY - 4 * s.peak * t * (1 - t) + (basinY - spoutY) * (t * t);

          g.fillStyle(0x38bdf8, 0.65);
          g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 3);
        }

        // Flowing white-cyan highlight beads along the arc
        for (let b = 0; b < 3; b++) {
          const bt = (phase + idx * 0.17 + b * 0.33) % 1;
          const bx = spoutX + s.dir * s.spread * bt;
          const by = spoutY - 4 * s.peak * bt * (1 - bt) + (basinY - spoutY) * (bt * bt);
          g.fillStyle(0xe0f2fe, 0.95);
          g.fillRect(Math.round(bx) - 1, Math.round(by) - 1, 2, 2);
        }

        // Splash foam where the stream hits the water basin
        const landX = spoutX + s.dir * s.spread;
        const splashW = 4 + Math.sin(time * 0.014 + idx) * 2;
        g.fillStyle(0xbae6fd, 0.75);
        g.fillEllipse(landX, basinY, splashW, 2.5);
      });

      // 3. Expanding basin water ring
      const ringT = (time * 0.0014) % 1;
      g.lineStyle(1, 0xbae6fd, (1 - ringT) * 0.65);
      g.strokeEllipse(spoutX, basinY, 16 + ringT * 32, 6 + ringT * 12);
    };

    this.events.on('update', this._onFountainUpdate);
  }

  _spawnSparkles(x, y, color = 0x38bdf8, count = 14) {
    // Expanding energy ring
    const ring = this.add.circle(x, y, 8, color, 0.25).setStrokeStyle(2, color, 0.9).setDepth(8990);
    this.tweens.add({
      targets: ring,
      scale: 4.5,
      alpha: 0,
      duration: 850,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy()
    });

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count;
      const dist = Phaser.Math.Between(18, 56);
      const dot = this.add.circle(x, y, Phaser.Math.Between(2, 4), color, 0.95).setDepth(9000);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist - 14,
        alpha: 0,
        scale: 0.3,
        duration: Phaser.Math.Between(650, 1050),
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy()
      });
    }
  }

  playQuestCutscene(questId) {
    if (this.isPlayingCutscene || !this.cameras?.main || !this.player) return;

    const getNpc = (id) => this.npcs.find((n) => n.npcId === id);

    const scenes = {
      1: {
        x: 715, y: 300, portrait: '/assets/portraits/npc_eron.png', speaker: 'Eron the Codekeeper',
        caption: '✨ "Luar biasa! Kristal Inti Energi kembali menyala terang memulihkan daya desa!"',
        effect: () => {
          getNpc('eron')?.react('✨');
          this.setCrystalActive(true);
          this._spawnSparkles(740, 290, 0x38bdf8, 18);
        }
      },
      2: {
        x: 940, y: 460, portrait: '/assets/portraits/npc_milo.png', speaker: 'Milo the Courier',
        caption: '📦 "Hore! Flowchart kurir berhasil! Jalur pengantaran barang kembali lancar!"',
        effect: () => {
          getNpc('milo')?.react('🎉');
          this.setCourierActive(true);
          this._spawnSparkles(940, 460, 0xfacc15, 16);
        }
      },
      4: {
        x: 640, y: 485, portrait: '/assets/portraits/npc_nova.png', speaker: 'Nova the Engineer',
        caption: '💧 "Pompa air stabil! Lihat air mancur Plaza Desa kini memancur jernih!"',
        effect: () => {
          getNpc('nova')?.react('💧');
          this.startFountainAnimation();
          this._spawnSparkles(656, 488, 0x22d3ee, 18);
        }
      },
      8: {
        x: 300, y: 572, portrait: '/assets/portraits/npc_lyra.png', speaker: 'Lyra the Botanist',
        caption: '🌿 "Keajaiban! Pohon Suci yang layu kini kembali mekar dan bercahaya!"',
        effect: () => {
          getNpc('lyra')?.react('🌿');
          if (this.ancientTree) {
            this.setAncientTreeBlooming(true);
            this.tweens.add({
              targets: this.ancientTree,
              scale: 1.2,
              duration: 280,
              yoyo: true,
              ease: 'Back.easeOut',
              onComplete: () => {
                if (this.ancientTree) this.ancientTree.setScale(1.08);
              }
            });
          }
          this._spawnSparkles(368, 536, 0x4ade80, 22);
        }
      },
      9: {
        x: 1080, y: 312, portrait: '/assets/portraits/npc_nova.png', speaker: 'Nova the Engineer',
        caption: '🌉 "Segel jembatan hancur! Sekarang seberangi jembatan untuk mengambil Peti Harta Karun!"',
        effect: () => {
          getNpc('nova')?.react('🔨');
          const hammer = this.add.text(1080, 300, '🔨✨', { fontSize: '26px', resolution: 3 }).setOrigin(0.5).setScale(0.6).setDepth(9500);
          this.tweens.add({ targets: hammer, y: 275, alpha: 0, duration: 900, onComplete: () => hammer.destroy() });
          if (this.unlockEastBridge) this.unlockEastBridge(true);
          this._spawnSparkles(1080, 324, 0xfbbf24, 22);
        }
      },
      11: {
        x: 1110, y: 384, portrait: '/assets/portraits/boss_glitch.png', speaker: 'The Glitch Sovereign',
        caption: '⚔️ "Tidak mungkin... kodemu memurnikanku! Portal Timur menuju wilayah baru terbuka!"',
        effect: () => {
          this.cameras.main.shake(320, 0.009);
          getNpc('boss_glitch')?.react('💥');
          this.setPortalActive(true);
          this._spawnSparkles(1090, 384, 0xe879f9, 24);
        }
      },
      12: {
        x: 688, y: 316, portrait: '/assets/portraits/hero_happy.png', speaker: 'Apprentice Coder',
        caption: '🏆 "Seluruh Starter Village telah pulih! Chapter 1: The Awakening berhasil ditaklukkan!"',
        effect: () => {
          this.npcs.forEach((n) => n.react('🎉'));
          this._spawnSparkles(688, 316, 0xfacc15, 24);
          this._spawnSparkles(740, 290, 0x38bdf8, 16);
        }
      }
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
      speaker: cfg.speaker
    });

    // 1. Pan smoothly to target landmark
    cam.pan(cfg.x, cfg.y, 900, 'Sine.easeInOut', true, (_cam, progress) => {
      if (progress === 1) {
        sfx.playCutsceneSFX(questId);
        cfg.effect();
        // 2. Hold to watch animation, then pan back & MC celebrates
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
    let closest = null, minDist = maxDist;
    for (const npc of this.npcs) {
      const d = Phaser.Math.Distance.Between(x, y, npc.x, npc.y);
      if (d < minDist) { minDist = d; closest = npc; }
    }
    return closest;
  }

  getClosestProp(x, y, maxDist) {
    let closest = null, minDist = maxDist;
    for (const prop of this.props) {
      const d = Phaser.Math.Distance.Between(x, y, prop.x, prop.y);
      if (d < minDist) { minDist = d; closest = prop; }
    }
    return closest;
  }

  update(time, delta) {
    if (this.player) this.player.update(time, delta);
    if (this.areaManager && this.player) this.areaManager.update(this.player.x, this.player.y);
  }
}
