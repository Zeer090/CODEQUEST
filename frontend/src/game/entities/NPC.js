// NPC.js - Interactive NPC entity with HD text indicators and dialog
import Phaser from 'phaser';
import { eventBridge } from '../events/EventBridge';
import { GAME_CONFIG } from '../config/gameConfig';

export default class NPC extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, config) {
    super(scene, config.x, config.y, config.sprite || 'npc_eron');
    scene.add.existing(this);
    scene.physics.add.existing(this, true); // Static body

    this.scene = scene;
    this.npcId = config.npcId || config.id;
    this.displayName = config.displayName || config.name || 'NPC';
    this.role = config.role || 'Villager';
    this.portrait = config.portrait || `/assets/portraits/${config.sprite || 'npc_eron'}.png`;
    this.questIds = Array.isArray(config.questIds) && config.questIds.length > 0
      ? config.questIds
      : [config.questId ?? 0];
    this.questId = this.questIds[0];
    this.questDialogs = config.questDialogs || {};
    this.questStatus = 'available';

    this.dialogTree = {
      available: config.dialog || 'Halo pengembara kode!',
      active: 'Bagaimana progres kodemu di Code Lab? Aku menantikan hasilnya!',
      completed: config.completedDialog || 'Terima kasih banyak atas bantuanmu!',
      locked: config.lockedDialog || 'Maaf, selesaikan quest sebelumnya terlebih dahulu.'
    };

    // Scale NPC sprite (~54-58px tall), auto-upscaling 32px sprites to match 64px MC/NPCs
    this.baseY = this.y;
    this.baseScale = config.scale ?? (this.height < 48 ? 1.7 : 0.85);
    this.setScale(this.baseScale);
    this.setDepth(this.y + 100);

    // Subtle idle breathing animation so NPCs feel alive
    scene.tweens.add({
      targets: this,
      scaleY: this.baseScale * 1.03,
      scaleX: this.baseScale * 0.98,
      duration: 1100 + Math.floor(Math.random() * 350),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Slim centered foot collision so player can approach easily from any direction
    if (this.body) {
      this.body.setSize(24, 12);
      this.body.setOffset((this.width - 24) / 2, this.height - 18);
    }

    // Crisp bold HD Name label above NPC
    this.nameText = scene.add.text(this.x, this.y - 36, this.displayName, {
      fontSize: '20px',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#020617',
      strokeThickness: 4,
      backgroundColor: 'rgba(15, 23, 42, 0.88)',
      padding: { x: 8, y: 4 },
      resolution: 3,
    }).setOrigin(0.5).setScale(0.4).setDepth(this.y + 110);

    // Crisp bold Floating Quest Marker (! / ? / ✓ / ★)
    this.questMarker = scene.add.text(this.x, this.y - 54, '!', {
      fontSize: '24px',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      color: '#facc15',
      stroke: '#020617',
      strokeThickness: 4,
      backgroundColor: 'rgba(15, 23, 42, 0.88)',
      padding: { x: 7, y: 2 },
      resolution: 3,
    }).setOrigin(0.5).setScale(0.45).setDepth(this.y + 115);

    // Floating animation
    scene.tweens.add({
      targets: this.questMarker,
      y: this.y - 59,
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Make NPC directly clickable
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
          // Walk closer to NPC
          player.targetPoint = { x: this.x, y: this.y + 35 };
        }
      }
    });

    this.updateQuestStatus(this.questStatus);
  }

  setActiveQuest(questId, status) {
    this.questId = questId;
    if (this.questDialogs && this.questDialogs[questId]) {
      this.dialogTree.available = this.questDialogs[questId];
    }
    this.updateQuestStatus(status);
  }

  updateQuestStatus(status) {
    this.questStatus = status;
    switch (status) {
      case 'available':
        this.questMarker.setText('!');
        this.questMarker.setStyle({ color: '#facc15', backgroundColor: 'rgba(0,0,0,0.85)' });
        this.questMarker.setVisible(true);
        break;
      case 'active':
      case 'in_progress':
        this.questMarker.setText('?');
        this.questMarker.setStyle({ color: '#38bdf8', backgroundColor: 'rgba(0,0,0,0.85)' });
        this.questMarker.setVisible(true);
        break;
      case 'completed':
        this.questMarker.setText('✓');
        this.questMarker.setStyle({ color: '#4ade80', backgroundColor: 'rgba(0,0,0,0.85)' });
        this.questMarker.setVisible(true);
        break;
      case 'mastered':
        this.questMarker.setText('★');
        this.questMarker.setStyle({ color: '#fbbf24', backgroundColor: 'rgba(0,0,0,0.85)' });
        this.questMarker.setVisible(true);
        break;
      case 'locked':
      default:
        this.questMarker.setVisible(false);
        break;
    }
  }

  react(emote = '💬') {
    if (!this.scene) return;
    // Happy hop + squash-and-stretch
    this.scene.tweens.add({
      targets: this,
      y: this.baseY - 10,
      duration: 150,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
      onComplete: () => { this.y = this.baseY; }
    });

    // Floating emote bubble above head
    const bubble = this.scene.add.text(this.x, this.y - 62, emote, {
      fontSize: '22px',
      resolution: 3,
    }).setOrigin(0.5).setScale(0.6).setDepth(9500);

    this.scene.tweens.add({
      targets: bubble,
      y: this.y - 84,
      alpha: 0,
      duration: 1100,
      ease: 'Quad.easeOut',
      onComplete: () => bubble.destroy()
    });
  }

  interact() {
    this.react('💬');
    const isDone = this.questStatus === 'completed' || this.questStatus === 'mastered';
    let currentText = this.dialogTree.available;
    if (isDone && this.dialogTree.completed) {
      currentText = this.dialogTree.completed;
    } else if (this.questStatus === 'locked' && this.dialogTree.locked) {
      currentText = this.dialogTree.locked;
    }

    eventBridge.emit('npc-interact', {
      npcId: this.npcId,
      name: this.displayName,
      role: this.role,
      portrait: this.portrait,
      questId: this.questId,
      questIds: this.questIds,
      questStatus: this.questStatus,
      dialogText: currentText,
      dialogTree: this.dialogTree,
      hasCodeChallenge: this.questId > 0 && !isDone
    });
  }

  destroy() {
    if (this.nameText) this.nameText.destroy();
    if (this.questMarker) this.questMarker.destroy();
    super.destroy();
  }
}
