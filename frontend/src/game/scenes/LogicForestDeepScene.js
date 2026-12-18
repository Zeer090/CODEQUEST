// LogicForestDeepScene.js - Map 2: Logic Forest (2048x1408) from logic_forest.zip
import Phaser from 'phaser';
import Player from '../entities/Player';
import NPC from '../entities/NPC';
import InteractiveObject from '../entities/InteractiveObject';
import QuestManager from '../systems/QuestManager';
import { eventBridge } from '../events/EventBridge';
import { sfx } from '../../utils/soundEngine';

export default class LogicForestDeepScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LogicForestDeepScene' });
    this.map = null;
    this.player = null;
    this.npcs = [];
    this.props = [];
    this.obstacles = null;
    this.questManager = null;
    this.promptText = null;
    this.returnPortal = null;
    this.areaZones = [];
    this.currentZoneName = '';
  }

  preload() {
    this.load.tilemapTiledJSON('logic_forest_map', '/assets/maps/logic_forest/logic_forest_phaser.tmj');
    this.load.image('logic_forest_tileset', '/assets/maps/logic_forest/logic_forest_tileset.png');
    this.load.image('logic_forest_boss', '/assets/maps/logic_forest/logic_forest_boss.png');

    this.load.spritesheet('hero', '/assets/characters/player_spritesheet_64x96.png', {
      frameWidth: 64,
      frameHeight: 96,
    });

    this.load.image('npc_eron', '/assets/characters/npc_eron.png');
    this.load.image('npc_nova', '/assets/characters/npc_nova.png');
    this.load.image('npc_lyra', '/assets/characters/npc_lyra.png?v=3');
    this.load.image('npc_ranger_new', '/assets/maps/logic_forest/sprites/ranger.png');
    this.load.image('npc_pip', '/assets/maps/logic_forest/sprites/pip.png');
    this.load.image('npc_bibi_syntax', '/assets/maps/logic_forest/sprites/bibi_syntax.png');
    this.load.image('npc_kurir_array', '/assets/maps/logic_forest/sprites/kurir_array.png');
    this.load.image('npc_penjaga_batu', '/assets/maps/logic_forest/sprites/penjaga_batu.png');
    this.load.image('npc_kapten_loop', '/assets/maps/logic_forest/sprites/kapten_loop.png');
    this.load.image('npc_kiko', '/assets/maps/logic_forest/sprites/kiko.png');
    this.load.image('npc_zeph', '/assets/maps/logic_forest/sprites/zeph.png');
    this.load.image('boss_raja_bug_new', '/assets/maps/logic_forest/sprites/raja_bug.png');

    this.load.image('prop_chest_closed', '/assets/maps/logic_forest/sprites/peti_tertutup.png');
    this.load.image('prop_chest_open', '/assets/maps/logic_forest/sprites/peti_terbuka.png');
    this.load.image('prop_signpost', '/assets/maps/logic_forest/sprites/papan_petunjuk.png');
    this.load.image('prop_crystal_glowing', '/assets/maps/logic_forest/sprites/kristal_logika.png');
    this.load.image('prop_glitch_portal', '/assets/maps/logic_forest/sprites/portal_kembali.png');
    this.load.image('prop_buku_variabel', '/assets/maps/logic_forest/sprites/buku_variabel.png');
    this.load.image('prop_gulungan_loop', '/assets/maps/logic_forest/sprites/gulungan_perulangan.png');
    this.load.image('prop_api_unggun', '/assets/maps/logic_forest/sprites/api_unggun.png');
    this.load.image('prop_tenda', '/assets/maps/logic_forest/sprites/tenda_penjelajah.png');
    this.load.image('prop_pohon_kode', '/assets/maps/logic_forest/sprites/pohon_kode.png');
    this.load.image('prop_altar_rune', '/assets/maps/logic_forest/sprites/altar_rune.png');
    this.load.image('prop_lentera_rune', '/assets/maps/logic_forest/sprites/lentera_rune.png');
    this.load.image('woods_tree_big', '/assets/woods/tree_big.png');
    this.load.image('woods_tree_med', '/assets/woods/tree_med.png');
    this.load.image('woods_tree_pine', '/assets/woods/tree_pine.png');
    this.load.image('woods_bush', '/assets/woods/bush.png');
    this.load.image('woods_stump', '/assets/woods/stump.png');
    this.load.image('woods_rock', '/assets/woods/rock.png');
    this.load.image('woods_rock_small', '/assets/woods/rock_small.png');
    this.load.image('woods_flower_purple', '/assets/woods/flower_purple.png');
    this.load.image('woods_mushroom_blue', '/assets/woods/mushroom_blue.png');
    this.load.image('woods_twig', '/assets/woods/twig.png');
    this.load.image('pixellab_crystal_tree', '/assets/pixellab/crystal_tree.png');
    this.load.image('pixellab_ancient_tree', '/assets/pixellab/ancient_tree.png');
    // User-uploaded lush forest trees
    this.load.image('lush_tree_1', '/assets/dense_forest/lush_tree_1.png');
    this.load.image('lush_tree_2', '/assets/dense_forest/lush_tree_2.png');
    this.load.image('lush_tree_3', '/assets/dense_forest/lush_tree_3.png');
    this.load.image('lush_grove_1', '/assets/dense_forest/lush_grove_1.png');
    this.load.image('lush_grove_2', '/assets/dense_forest/lush_grove_2.png');
    this.load.image('lush_grove_3', '/assets/dense_forest/lush_grove_3.png');
    this.load.image('pack2_tree_round', '/assets/dense_forest/pack2_tree_round.png');
    this.load.image('pack2_tree_wide', '/assets/dense_forest/pack2_tree_wide.png');
    this.load.image('pack_tree_blue_crystal', '/assets/logic_forest_pack/tree_blue_crystal.png');
    this.load.image('pack_tree_cherry', '/assets/logic_forest_pack/tree_cherry_blossom.png');
    this.load.image('obj_forest_totem', '/assets/map_objects/forest_totem.png');
    this.load.image('obj_forest_mushroom', '/assets/map_objects/forest_mushroom_giant.png');
    this.load.image('obj_arcane_emerald', '/assets/map_objects/arcane_emerald_tree.png');
    this.load.image('obj_arcane_sakura', '/assets/map_objects/arcane_sakura_tree.png');
  }

  create(data) {
    this.npcs = [];
    this.props = [];
    this.areaZones = [];

    // 1. Tilemap & Tilesets
    this.map = this.make.tilemap({ key: 'logic_forest_map' });
    const tsMain = this.map.addTilesetImage('logic_forest_tileset', 'logic_forest_tileset', 32, 32, 0, 0);
    const tsBoss = this.map.addTilesetImage('logic_forest_boss', 'logic_forest_boss', 64, 64, 0, 0);
    const tilesets = [tsMain, tsBoss].filter(Boolean);

    const tileLayers = [
      ['tanah_biom', 1],
      ['jalur_utama', 2],
      ['perairan', 3],
      ['gradasi_biom', 3.5],
      ['jembatan', 4],
      ['dekor_lantai', 5],
      ['rintangan_alam', 6],
      ['kanopi_depan', 2500],
    ];
    tileLayers.forEach(([name, depth]) => {
      const layer = this.map.createLayer(name, tilesets, 0, 0);
      if (layer) layer.setDepth(depth);
    });

    // 2. World Bounds & Camera
    const W = this.map.widthInPixels;
    const H = this.map.heightInPixels;
    this.physics.world.setBounds(0, 0, W, H);
    this.cameras.main.setBounds(0, 0, W, H);
    const applyCameraZoom = () => {
      if (!this.cameras?.main) return;
      const cam = this.cameras.main;
      cam.setZoom(Math.max(1.4, cam.width / W, cam.height / H));
    };
    applyCameraZoom();
    this.scale.on('resize', applyCameraZoom);
    this.events.once('shutdown', () => this.scale.off('resize', applyCameraZoom));
    this.cameras.main.roundPixels = true;
    this.cameras.main.fadeIn(420, 8, 12, 24);
    this.isTransitioning = false;
    eventBridge.emit('map-transition', { active: false, label: '' });

    // 3. Collisions from `tabrakan` group sublayers
    this.obstacles = this.physics.add.staticGroup();
    this._setupTabrakanCollisions();

    // 4. Player Spawn from `titik_spawn` -> `spawn_pemain`
    let spawnX = data?.spawnX ?? 208;
    let spawnY = data?.spawnY ?? 1136;
    const spawnLayer = this.map.getObjectLayer('titik_spawn');
    if (!data?.spawnX && spawnLayer?.objects) {
      const sp = spawnLayer.objects.find((o) => o.name === 'spawn_pemain') || spawnLayer.objects[0];
      if (sp) {
        spawnX = sp.x;
        spawnY = sp.y;
      }
    }
    this.player = new Player(this, spawnX, spawnY);
    this.physics.add.collider(this.player, this.obstacles);
    try {
      localStorage.setItem('codequest_last_pos', JSON.stringify({
        scene: 'LogicForestDeepScene',
        x: Math.round(spawnX),
        y: Math.round(spawnY),
      }));
    } catch {}
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    // 5. NPCs, Landmarks & Interactive Objects
    this._spawnNpcs();
    this._spawnSceneProps();
    this._spawnInteractables();
    this._loadAreaZones();

    // 6. Interaction Prompt
    this.promptText = this.add
      .text(0, 0, '', {
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: 'rgba(10, 15, 28, 0.92)',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 1)
      .setDepth(9999)
      .setVisible(false)
      .setResolution(2);

    // 7. Quest Manager
    this.questManager = new QuestManager(this);

    // 8. Cutscene & Portal Listeners
    this._unsubCutscene = eventBridge.on('play-cutscene', ({ questId }) => {
      this.playQuestCutscene(Number(questId));
    });

    this._unsubPortal = eventBridge.on('portal-travel', ({ targetScene }) => {
      if (targetScene && targetScene !== 'LogicForestDeepScene' && !this.isTransitioning) {
        this.isTransitioning = true;
        if (this.player && this.player.lockMovement) this.player.lockMovement();
        const isToMap3 = targetScene === 'ArcaneCitadelScene';
        sfx.playTone(isToMap3 ? 560 : 480, 'sine', 0.3, 0.35);
        eventBridge.emit('map-transition', {
          active: true,
          label: isToMap3 ? 'Memasuki Arcane Citadel (Python)...' : 'Kembali ke Starter Village...',
        });
        this.cameras.main.fadeOut(420, 8, 12, 24);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          eventBridge.emit('map-changed', {
            scene: targetScene,
            chapter: isToMap3 ? 'arcane-citadel' : 'the-awakening',
            worldWidth: isToMap3 ? 2048 : 1280,
            worldHeight: isToMap3 ? 1536 : 960,
          });
          this.scene.start(targetScene, isToMap3 ? { spawnX: 160, spawnY: 752, fromPortal: true } : { spawnX: 1120, spawnY: 448, fromPortal: true });
        });
      }
    });

    this.events.once('shutdown', () => {
      if (this._unsubCutscene) this._unsubCutscene();
      if (this._unsubPortal) this._unsubPortal();
      if (this.questManager && this.questManager.destroy) this.questManager.destroy();
    });

    // 9. Notify React
    eventBridge.emit('game-ready', { worldWidth: W, worldHeight: H });
    eventBridge.emit('map-changed', {
      scene: 'LogicForestDeepScene',
      chapter: 'the-forest-of-loops',
      worldWidth: W,
      worldHeight: H,
    });
    eventBridge.emit('area-changed', {
      id: 'gerbang_masuk',
      name: 'Gerbang Masuk Logic Forest',
      subtitle: 'Chapter 2: The Forest of Loops',
    });
  }

  _setupTabrakanCollisions() {
    const allowed = new Set(['tabrakan_air', 'tabrakan_alam', 'tabrakan_bangunan', 'tabrakan_batas']);
    const processLayer = (layer) => {
      if (!layer) return;
      if (layer.type === 'group' && Array.isArray(layer.layers)) {
        layer.layers.forEach(processLayer);
        return;
      }
      if (layer.type === 'objectgroup' && allowed.has(layer.name) && Array.isArray(layer.objects)) {
        layer.objects.forEach((o) => {
          if (!o.width || !o.height) return;
          const zone = this.add.zone(o.x + o.width / 2, o.y + o.height / 2, o.width, o.height);
          this.physics.add.existing(zone, true);
          this.obstacles.add(zone);
        });
      }
    };
    (this.map.layers || []).forEach(processLayer);
    // Fallback: Phaser stores objectgroups/groups in map.objects / map.layerData
    const jsonLayers = this.cache.tilemap.get('logic_forest_map')?.data?.layers || [];
    jsonLayers.forEach(processLayer);
  }

  _spawnNpcs() {
    const npcLayer = this.map.getObjectLayer('karakter_npc');
    const posByName = new Map((npcLayer?.objects || []).map((o) => [o.name, o]));

    const configs = [
      {
        npcId: 'ranger',
        displayName: 'Ranger',
        role: 'Pemandu Hutan',
        sprite: 'npc_ranger_new',
        x: 288,
        y: 1056,
        questId: 0,
        dialog:
          'Selamat datang di Logic Forest! Ikuti jalan utama ke timur menuju Kamp Penjelajah (Nova & Pip), seberangi Jembatan Urutan ke Reruntuhan Kuno (Eron), Hutan Kristal (Lyra), lalu hadapi Raja Bug di Arena Boss!',
        completedDialog: 'Semoga perjalananmu menaklukkan Logic Forest berjalan lancar!',
      },
      {
        npcId: 'nova',
        displayName: 'Nova the Engineer',
        role: 'Teknisi Kamp (Variabel)',
        sprite: 'npc_nova',
        x: 576,
        y: 1024,
        questId: 13,
        questIds: [13, 14],
        dialog:
          'Selamat datang di Kamp Penjelajah! Automaton penjaga tersesat di labirin batu. Bantu arahkan dia ke Kristal Biru lewat Code Maze!',
        questDialogs: {
          13: 'Automaton penjaga tersesat di labirin batu! Susun perintah navigasi atau loop di Code Maze untuk menuntunnya ke Kristal Biru.',
          14: 'Mantra Jembatan Urutan masih teracak! Susun ulang baris kode perulangan `for` di Parsons Puzzle agar jembatan aktif.',
        },
        completedDialog: 'Luar biasa! Automaton dan Jembatan Urutan kini berfungsi normal!',
      },
      {
        npcId: 'eron',
        displayName: 'Eron the Codekeeper',
        role: 'Penjaga Reruntuhan (Loop)',
        sprite: 'npc_eron',
        x: 1248,
        y: 992,
        questId: 16,
        questIds: [16],
        dialog:
          'Hati-hati di Reruntuhan Kuno! Mantra penghitung bilangan genap mengalami bug. Jadilah Bug Hunter dan perbaiki kondisinya di Code Lab!',
        completedDialog: 'Kerja bagus! Segel Reruntuhan Kuno telah pulih kembali.',
      },
      {
        npcId: 'lyra',
        displayName: 'Lyra the Botanist',
        role: 'Penyihir Kristal (If/Else)',
        sprite: 'npc_lyra',
        x: 1696,
        y: 608,
        questId: 15,
        questIds: [15, 17],
        dialog:
          'Di Hutan Kristal ini tumbuh kristal energi, tapi sebagian tercemar glitch. Bantu aku menyaring kristal murni dengan `Array.filter`!',
        questDialogs: {
          15: 'Hanya kristal dengan daya >= 50 yang murni! Bantu aku menyaring array kristal di Code Lab.',
          17: 'Menara Kristal membutuhkan total seluruh energi `[15, 25, 30, 30]`. Gunakan loop `for` untuk menjumlahkannya!',
        },
        completedDialog: 'Seluruh kristal di Hutan Kristal kini bersinar terang!',
      },
      {
        npcId: 'boss_raja_bug',
        displayName: 'Raja Bug',
        role: 'Boss Arena Akhir',
        sprite: 'boss_raja_bug_new',
        x: 1568,
        y: 128,
        questId: 18,
        questIds: [18],
        dialog:
          'Berani sekali kau memasuki Arena Akhir! Tunjukkan kemampuan Loop, Array, dan Debugging-mu melawan Raja Bug!',
        completedDialog: 'Mustahil... Raja Bug telah ditaklukkan oleh logikamu!',
      },
      {
        npcId: 'pip',
        displayName: 'Pip',
        role: 'Robot Kumbang Kamp',
        sprite: 'npc_pip',
        x: 640,
        y: 992,
        questId: 0,
        dialog: 'Bip-bop! Aku Pip! Jangan lupa cek Buku Variabel di tepi danau utara kamp sebelum menyeberangi jembatan!',
        completedDialog: 'Bip-bop! Semua variabel kamp sudah tersimpan rapi!',
      },
      {
        npcId: 'kapten_loop',
        displayName: 'Kapten Loop',
        role: 'Penjaga Jembatan',
        sprite: 'npc_kapten_loop',
        x: 768,
        y: 1024,
        questId: 0,
        dialog: 'Jembatan Urutan selalu mengeksekusi langkah dari kiri ke kanan secara berurutan. Tetap waspada di Reruntuhan Kuno!',
        completedDialog: 'Jalur jembatan aman terkendali, petualang!',
      },
      {
        npcId: 'kurir_array',
        displayName: 'Kurir Array',
        role: 'Kurir Tupai',
        sprite: 'npc_kurir_array',
        x: 480,
        y: 896,
        questId: 0,
        dialog: 'Setiap slot di tasku punya indeks mulai dari 0! Jika mau ke Hutan Terang rahasia, ikuti jalan setapak ke utara dari sini!',
        completedDialog: 'Indeks 0, 1, 2... semua paket aman!',
      },
      {
        npcId: 'penjaga_batu',
        displayName: 'Penjaga Batu',
        role: 'Golem Reruntuhan',
        sprite: 'npc_penjaga_batu',
        x: 1152,
        y: 992,
        questId: 0,
        dialog: 'Hummm... Reruntuhan ini berputar dalam loop abadi hingga Eron menemukan bug-nya.',
        completedDialog: 'Batu-batu kuno kini kembali tenang.',
      },
      {
        npcId: 'bibi_syntax',
        displayName: 'Bibi Syntax',
        role: 'Penyihir Kurung & Titik Koma',
        sprite: 'npc_bibi_syntax',
        x: 1504,
        y: 544,
        questId: 0,
        dialog: 'Jangan pernah lupa menutup kurung kurawal `{ }` dan memeriksa kondisi `if / else` di Hutan Kristal ini, nak!',
        completedDialog: 'Sintaks kodemu rapi sekali!',
      },
      {
        npcId: 'kiko',
        displayName: 'Kiko',
        role: 'Roh Rubah Jalur Rahasia',
        sprite: 'npc_kiko',
        x: 320,
        y: 384,
        questId: 0,
        dialog: 'Kyu~! Kau menemukan Hutan Terang! Ada peti harta rahasia dan jembatan utara menuju Hutan Kristal di dekat sini!',
        completedDialog: 'Kyu~! Selamat menjelajahi jalur rahasia!',
      },
      {
        npcId: 'zeph',
        displayName: 'Zeph',
        role: 'Peri Kristal',
        sprite: 'npc_zeph',
        x: 1760,
        y: 640,
        questId: 0,
        dialog: 'Kilauan kristal di utara akan menuntunmu ke gerbang Arena Raja Bug. Pastikan 3 Kristal Logika sudah terkumpul!',
        completedDialog: 'Cahaya kristal bersinar untukmu!',
      },
    ];

    configs.forEach((cfg) => {
      const pos = posByName.get(cfg.npcId);
      if (pos) {
        cfg.x = pos.x + (pos.width ? pos.width / 2 : 0);
        cfg.y = pos.y + (pos.height ? pos.height / 2 : 0);
      }
      const npc = new NPC(this, cfg);
      this.npcs.push(npc);
      this.physics.add.collider(this.player, npc);
    });
  }

  _spawnSceneProps() {
    // 1. Spawn all lush user-uploaded trees from `pohon_hias` layer (collisions handled by `tabrakan_alam`)
    const treeLayer = this.map.getObjectLayer('pohon_hias');
    if (treeLayer?.objects) {
      treeLayer.objects.forEach((o) => {
        const tex = o.properties?.find((p) => p.name === 'texture')?.value || 'lush_tree_1';
        if (this.textures.exists(tex)) {
          const treeScale = (tex === 'prop_pohon_kode' || tex === 'pixellab_crystal_tree' || tex === 'obj_arcane_emerald' || tex === 'obj_arcane_sakura') ? 1.55 : 1.35;
          const sp = this.add.image(o.x, o.y, tex).setOrigin(0.5, 0.9).setScale(treeScale);
          sp.setDepth(o.y + 100);
        }
      });
    }

    // 2. Solid Y-sorted landmarks & extra trees (no passthrough!)
    const solidProps = [
      ['prop_tenda', 540, 960, 0.9, 52, 28],
      ['prop_api_unggun', 504, 1044, 1.0, 26, 16],
      // Cozy log seats & camping details around Kamp Penjelajah
      ['woods_stump', 472, 1052, 0.95, 22, 14],
      ['woods_stump', 536, 1052, 0.95, 22, 14],
      ['woods_stump', 488, 1222, 0.95, 22, 14],
      ['woods_bush', 432, 984, 1.0, 26, 16],
      ['woods_bush', 426, 1210, 1.0, 26, 16],
      ['woods_rock', 740, 1218, 0.95, 24, 14],
      ['obj_forest_totem', 360, 740, 0.85, 24, 16],
      ['obj_forest_totem', 1160, 880, 0.85, 24, 16],
      ['prop_altar_rune', 1248, 930, 0.9, 46, 26],
      ['prop_pohon_kode', 1740, 540, 1.45, 36, 20],
      ['prop_pohon_kode', 420, 420, 1.45, 36, 20],
      // Multi-variety solid forest trees in open pockets (off-road)
      ['woods_tree_big', 170, 980, 1.1, 28, 16],
      ['woods_tree_med', 340, 1260, 1.05, 24, 14],
      ['woods_tree_pine', 210, 620, 1.15, 24, 14],
      ['woods_tree_big', 680, 1260, 1.1, 28, 16],
      ['woods_tree_big', 1120, 1240, 1.1, 28, 16],
      ['woods_tree_med', 1420, 1240, 1.05, 24, 14],
      ['pixellab_crystal_tree', 1360, 560, 1.45, 36, 20],
      ['pixellab_crystal_tree', 1450, 480, 1.45, 36, 20],
      ['woods_tree_pine', 1760, 820, 1.15, 24, 14],
      ['woods_tree_big', 150, 320, 1.1, 28, 16],
    ];
    solidProps.forEach(([key, x, y, sc, sw, sh]) => {
      if (this.textures.exists(key)) {
        const sp = this.add.image(x, y, key).setOrigin(0.5, 0.88).setScale(sc);
        sp.setDepth(y + 95);
        const z = this.add.zone(x, y - sh / 2, sw, sh);
        this.physics.add.existing(z, true);
        this.obstacles.add(z);
      }
    });

    // 3. Walk-over ground details in Kamp Penjelajah
    const campGroundDetails = [
      ['woods_twig', 512, 1070, 0.95],
      ['woods_flower_purple', 452, 1006, 0.95],
      ['woods_flower_purple', 666, 956, 0.95],
      ['woods_flower_purple', 452, 1236, 0.95],
      ['woods_mushroom_blue', 416, 1016, 0.95],
      ['woods_mushroom_blue', 756, 1234, 0.95],
      ['woods_rock_small', 568, 1200, 0.95],
      ['woods_rock_small', 688, 1018, 0.95],
    ];
    campGroundDetails.forEach(([key, x, y, sc]) => {
      if (this.textures.exists(key)) {
        this.add.image(x, y, key).setOrigin(0.5, 0.5).setScale(sc).setDepth(4);
      }
    });
  }

  _spawnInteractables() {
    const layer = this.map.getObjectLayer('objek_interaktif');
    if (!layer?.objects) return;

    const getProp = (o, key, fallback = null) => o.properties?.find((p) => p.name === key)?.value ?? fallback;

    layer.objects.forEach((o) => {
      const cx = o.x + (o.width ? o.width / 2 : 0);
      const cy = o.y + (o.height ? o.height / 2 : 0);
      const name = o.name || '';

      if (name === 'portal_kembali') {
        this.returnPortal = new InteractiveObject(this, {
          id: 'return_village',
          x: cx,
          y: cy,
          texture: 'prop_glitch_portal',
          type: 'portal',
          targetScene: 'LogicForestScene',
          isLocked: false,
          label: 'Portal Kembali ke Starter Village',
          message: 'Kembali ke Starter Village (Chapter 1)?',
        });
        this.props.push(this.returnPortal);
      } else if (name.startsWith('papan_')) {
        this.props.push(
          new InteractiveObject(this, {
            id: name,
            x: cx,
            y: cy,
            texture: 'prop_signpost',
            type: 'signpost',
            label: 'Papan Petunjuk',
            message: getProp(o, 'teks', 'Ikuti jalan utama untuk menjelajahi Logic Forest.'),
          })
        );
      } else if (name.startsWith('peti_')) {
        const xp = Number(getProp(o, 'hadiah_koin', 100));
        this.props.push(
          new InteractiveObject(this, {
            id: name,
            x: cx,
            y: cy,
            texture: 'prop_chest_closed',
            type: 'chest',
            label: `Peti Hadiah (+${xp} XP)`,
            xpReward: xp,
          })
        );
      } else if (name.startsWith('quest_')) {
        const tex =
          name === 'quest_buku_variabel'
            ? 'prop_buku_variabel'
            : name === 'quest_gulungan_perulangan'
            ? 'prop_gulungan_loop'
            : 'prop_crystal_glowing';
        this.props.push(
          new InteractiveObject(this, {
            id: name,
            x: cx,
            y: cy,
            texture: tex,
            type: 'crystal',
            label: getProp(o, 'label', 'Objek Quest'),
            message: `Objek Quest: ${getProp(o, 'label', name)}. Temui NPC terkait untuk menyelesaikan misinya!`,
          })
        );
      }
    });

    // Portal to Map 3: Arcane Citadel (unlocked after Boss Raja Bug Quest #18)
    this.citadelPortal = new InteractiveObject(this, {
      id: 'portal_arcane_citadel',
      x: 1688,
      y: 128,
      texture: 'prop_glitch_portal',
      type: 'portal',
      targetScene: 'ArcaneCitadelScene',
      isLocked: false,
      label: 'Portal Timur ke Arcane Citadel (Map 3 • Python)',
      message: 'Masuki Arcane Citadel (Chapter 3: Python)?',
    });
    this.citadelPortal.setTint(0x38bdf8);
    this.props.push(this.citadelPortal);

    // Make all non-portal interactive props (chests, signposts, crystals) solid
    this.props.forEach((prop) => {
      if (prop.visible && prop.type !== 'portal') {
        this.physics.add.collider(this.player, prop);
      }
    });
  }

  _loadAreaZones() {
    const layer = this.map.getObjectLayer('zona_area');
    if (!layer?.objects) return;
    const getProp = (o, key, fallback = '') => o.properties?.find((p) => p.name === key)?.value ?? fallback;

    this.areaZones = layer.objects.map((o) => ({
      id: getProp(o, 'area_id', o.name),
      name: o.name,
      subtitle: getProp(o, 'topik_pemrograman', 'Logic Forest'),
      color: getProp(o, 'warna', '#10b981'),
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
      13: {
        x: 576, y: 1024, portrait: '/assets/portraits/npc_nova.png', speaker: 'Nova the Engineer',
        caption: '🤖 "Automaton berhasil melewati labirin danau! Jalur logika Kamp Penjelajah kini aktif!"',
        effect: () => {
          getNpc('nova')?.react('🤖');
          this._spawnSparkles(576, 1024, 0x38bdf8, 22);
        },
      },
      14: {
        x: 640, y: 980, portrait: '/assets/portraits/npc_nova.png', speaker: 'Nova the Engineer',
        caption: '🌉 "Jembatan Loop kembali kokoh! Sekarang seluruh penjelajah bisa menyeberang dengan aman!"',
        effect: () => {
          getNpc('nova')?.react('🌉');
          this._spawnSparkles(640, 980, 0xfacc15, 22);
        },
      },
      15: {
        x: 1696, y: 608, portrait: '/assets/portraits/npc_lyra.png', speaker: 'Lyra the Botanist',
        caption: '💎 "Kristal murni telah tersaring! Cahaya Hutan Kristal bersinar jauh lebih terang!"',
        effect: () => {
          getNpc('lyra')?.react('💎');
          this._spawnSparkles(1696, 608, 0xc084fc, 24);
          this._spawnSparkles(1696, 580, 0x38bdf8, 16);
        },
      },
      16: {
        x: 1248, y: 992, portrait: '/assets/portraits/npc_eron.png', speaker: 'Eron the Codekeeper',
        caption: '📜 "Bug pada gerbang Reruntuhan Kuno telah dibersihkan! Rune kuno kembali stabil!"',
        effect: () => {
          getNpc('eron')?.react('✨');
          this._spawnSparkles(1248, 992, 0x4ade80, 22);
        },
      },
      17: {
        x: 1696, y: 608, portrait: '/assets/portraits/npc_lyra.png', speaker: 'Lyra the Botanist',
        caption: '🌳 "Energi menara kristal menyatu! Segel menuju Arena Raja Bug kini terbuka lebar!"',
        effect: () => {
          getNpc('lyra')?.react('🌟');
          this._spawnSparkles(1696, 608, 0x22d3ee, 26);
        },
      },
      18: {
        x: 1568, y: 128, portrait: '/assets/portraits/boss_raja_bug_new.png', speaker: 'Raja Bug — Sovereign of Loops',
        caption: '🏆 "Tidak mungkin! Perulangan tak terbatasku dipatahkan! Logic Forest Deep kini bebas!"',
        effect: () => {
          this.cameras.main.shake(350, 0.01);
          const boss = getNpc('boss_raja_bug');
          if (boss) {
            boss.react('💥');
            boss.setAlpha(0.3);
          }
          this._spawnSparkles(1568, 128, 0xfacc15, 28);
          this._spawnSparkles(1568, 128, 0xe879f9, 20);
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
