// InteractiveObject.js - Interactive game props (chests, signs, gates, crystals, portals)
import Phaser from 'phaser';
import { eventBridge } from '../events/EventBridge';
import { GAME_CONFIG } from '../config/gameConfig';
import { sfx } from '../../utils/soundEngine';

export default class InteractiveObject extends Phaser.GameObjects.Sprite {
  constructor(scene, config) {
    super(scene, config.x, config.y, config.texture || 'prop_signpost');
    scene.add.existing(this);

    this.scene = scene;
    this.id = config.id;
    this.type = config.type || 'prop';
    this.label = config.label || 'Objek';
    this.message = config.message || '';
    this.isOpened = false;
    this.isLocked = config.isLocked || false;
    this.questId = config.questId ?? null;
    this.xpReward = config.xpReward ?? 0;
    this.chestDbId = config.chestDbId ?? null;
    this.targetScene = config.targetScene ?? null;

    // Add physics body for solid collision & overlap detection
    scene.physics.add.existing(this, true);
    if (this.body && this.type !== 'portal') {
      this.body.setSize(24, 14);
      this.body.setOffset((this.width - 24) / 2, this.height - 16);
    }

    this.setScale(this.type === 'portal' ? 1.0 : 0.75);
    this.setDepth(this.y + 100);

    // Make clickable
    this.setInteractive({ useHandCursor: true });
    this.on('pointerdown', (pointer) => {
      if (pointer.leftButtonDown()) {
        const player = this.scene.player;
        if (!player) return;
        const dist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
        const maxDist = GAME_CONFIG.INTERACTION_DISTANCE || 120;
        if (dist <= maxDist) {
          this.interact();
        } else {
          player.targetPoint = { x: this.x, y: this.y + 25 };
        }
      }
    });
  }

  interact() {
    switch (this.type) {
      case 'chest':
        if (!this.isOpened) {
          this.isOpened = true;
          this.setTexture('prop_chest_open');
          sfx.chestOpen();
          this._playChestOpenAnimation();
          eventBridge.emit('object-interact', {
            id: this.id, type: this.type,
            chestDbId: this.chestDbId,
            xpReward: this.xpReward,
            alreadyOpened: false,
            title: this.label || 'Peti Harta Karun Terbuka!',
            message: this.message || 'Kamu mendapatkan Gulungan Logika Dasar!'
          });
        } else {
          sfx.uiClick();
          eventBridge.emit('object-interact', {
            id: this.id, type: this.type,
            alreadyOpened: true,
            title: 'Peti Kosong',
            message: 'Peti ini sudah kamu buka sebelumnya.'
          });
        }
        break;

      case 'sign':
        eventBridge.emit('object-interact', {
          id: this.id, type: this.type,
          title: this.label,
          message: this.message
        });
        break;

      case 'gate':
        if (this.isLocked) {
          eventBridge.emit('object-interact', {
            id: this.id, type: this.type,
            title: 'Gerbang Palang Terkunci 🔒',
            message: this.message || 'Kondisi Boolean belum terpenuhi! Selesaikan tantangan Captain Silas.'
          });
        } else {
          eventBridge.emit('object-interact', {
            id: this.id, type: this.type,
            title: 'Gerbang Terbuka ✅',
            message: 'Jalur ke wilayah utara sudah terbuka!'
          });
        }
        break;

      case 'crystal':
        eventBridge.emit('object-interact', {
          id: this.id, type: this.type,
          title: this.label,
          message: this.message
        });
        break;

      case 'portal':
        if (this.isLocked) {
          eventBridge.emit('object-interact', {
            id: this.id, type: this.type,
            title: 'Portal Tersegel 🔮',
            message: this.message || 'Energi anomali terlalu kuat! Kalahkan Boss Chapter 1 (Quest #11) untuk membuka segel menuju Logic Forest Deep.'
          });
        } else if (this.targetScene) {
          eventBridge.emit('portal-travel', { targetScene: this.targetScene, portalId: this.id });
        } else {
          eventBridge.emit('object-interact', {
            id: this.id, type: this.type,
            title: 'Portal Terbuka!',
            message: this.message || 'Melangkah memasuki area baru...'
          });
        }
        break;

      default:
        eventBridge.emit('object-interact', {
          id: this.id, type: this.type,
          title: this.label,
          message: this.message
        });
    }
  }

  unlock() {
    this.isLocked = false;
    if (this.type === 'gate') {
      this.setTint(0x4ade80); // green tint when unlocked
    }
  }

  _playChestOpenAnimation() {
    if (!this.scene) return;
    const baseY = this.y;
    const baseScale = this.scaleX || 0.75;

    // 1. Bouncy squash & stretch jump
    this.scene.tweens.add({
      targets: this,
      y: baseY - 12,
      scaleX: baseScale * 1.22,
      scaleY: baseScale * 0.82,
      duration: 130,
      ease: 'Back.easeOut',
      yoyo: true,
      onComplete: () => {
        this.y = baseY;
        this.setScale(baseScale);
      }
    });

    // 2. Burst of golden & cyan star sparkles
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8;
      const dist = 26 + Math.random() * 16;
      const star = this.scene.add.star(
        this.x,
        this.y - 8,
        4,
        2,
        5,
        i % 2 === 0 ? 0xfbbf24 : 0x38bdf8,
        1
      ).setDepth(this.depth + 50);
      this.scene.tweens.add({
        targets: star,
        x: this.x + Math.cos(ang) * dist,
        y: this.y - 16 + Math.sin(ang) * dist * 0.75,
        angle: 180,
        alpha: 0,
        scale: 0.3,
        duration: 550,
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy()
      });
    }

    // 3. Floating "+XP!" text
    const rewardLabel = this.xpReward > 0 ? `+${this.xpReward} XP! ✨` : 'TERBUKA! ✨';
    const floatTxt = this.scene.add.text(this.x, this.y - 22, rewardLabel, {
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#fde047',
      stroke: '#020617',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(9999).setResolution(2);

    this.scene.tweens.add({
      targets: floatTxt,
      y: this.y - 54,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => floatTxt.destroy()
    });
  }
}
