// Player.js - 8-directional responsive movement, debounced interaction, and modal-safe input
import Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { eventBridge } from '../events/EventBridge';

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'hero', 16); // Start on idle frame
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.scene = scene;
    this.speed = GAME_CONFIG.PLAYER_SPEED || 185;
    this.facing = 'down';
    this.isMoving = false;
    this.isLocked = false;
    this.isInteracting = false;
    this.lastInteractionTime = 0;
    this.stepCooldown = 0;

    // Active key tracker (DOM-level guarantee)
    this.activeKeys = new Set();
    this.virtualDirection = null;
    this.targetPoint = null;

    // Visual: 64x96 frame scaled to ~62px visual height (natural 16-bit RPG scale)
    this.setScale(0.65);
    // Tight foot-level collision box
    this.body.setSize(22, 14);
    this.body.setOffset(21, 78);
    this.setCollideWorldBounds(true);
    this.setDepth(500);

    this._setupInput();
    this._setupAnimations();
    this._setupBridgeListeners();

    console.log('[Player] Created at', x, y);
  }

  _setupBridgeListeners() {
    this._unsubModalOpen = eventBridge.on('modal-opened', () => {
      this.isInteracting = true;
      this.isLocked = false;
      this.setVelocity(0, 0);
      this.targetPoint = null;
      this.activeKeys.clear();
      if (this.scene?.input?.keyboard) {
        this.scene.input.keyboard.enabled = false;
        this.scene.input.keyboard.resetKeys();
      }
      if (this.anims) this.anims.play('player_idle', true);
    });

    this._unsubModalClose = eventBridge.on('modal-closed', () => {
      // Full reset: clear all interaction flags so player can move & interact again
      this.isInteracting = false;
      this.isLocked = false;
      this.activeKeys.clear();
      this.targetPoint = null;
      this.lastInteractionTime = 0;
      if (this.scene?.input?.keyboard) {
        this.scene.input.keyboard.enabled = true;
      }
    });
  }

  _setupInput() {
    this.cursors = this.scene.input.keyboard.createCursorKeys();
    this.wasd = this.scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      run: Phaser.Input.Keyboard.KeyCodes.SHIFT,
    }, false);
    // Never preventDefault on WASD/Space globally so CodeMirror & inputs always receive typing
    this.scene.input.keyboard.clearCaptures();

    this._onKeyDown = (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.target.closest && e.target.closest('.cm-editor')) return;
      if (e.target.closest && e.target.closest('[contenteditable]')) return;

      this.activeKeys.add(e.code);

      // Handle interaction key: E, Space, Enter
      if (e.code === 'KeyE' || e.code === 'Space' || e.key === 'e' || e.key === 'E') {
        if (!this.isInteracting) {
          e.preventDefault();
          this._handleInteraction();
        }
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    };

    this._onKeyUp = (e) => {
      this.activeKeys.delete(e.code);
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

    // Virtual D-pad
    this._onVirtualMove = (e) => {
      this.virtualDirection = e.detail;
    };
    window.addEventListener('phaser-move', this._onVirtualMove);

    // Click-to-move (only when clicking on game canvas)
    this.scene.input.on('pointerdown', (pointer) => {
      if (!this.isLocked && !this.isInteracting && pointer.leftButtonDown()) {
        this.targetPoint = { x: pointer.worldX, y: pointer.worldY };
      }
    });
  }

  _setupAnimations() {
    const anims = this.scene.anims;

    const rows = [
      { key: 'player_walk_down', start: 0, end: 3, rate: 8, repeat: -1 },
      { key: 'player_walk_up', start: 4, end: 7, rate: 8, repeat: -1 },
      { key: 'player_walk_left', start: 8, end: 11, rate: 8, repeat: -1 },
      // Row 3 in spritesheet is a turn-around row, so mirror Row 2 (walk_left) with flipX for clean right-walk
      { key: 'player_walk_right', start: 8, end: 11, rate: 8, repeat: -1 },
      { key: 'player_idle', start: 16, end: 19, rate: 3, repeat: -1 },
      { key: 'player_run', start: 20, end: 23, rate: 12, repeat: -1 },
      { key: 'player_jump', start: 24, end: 27, rate: 6, repeat: 0 },
      { key: 'player_interact', start: 28, end: 30, rate: 6, repeat: 0 },
    ];

    for (const row of rows) {
      if (!anims.exists(row.key)) {
        anims.create({
          key: row.key,
          frames: anims.generateFrameNumbers('hero', { start: row.start, end: row.end }),
          frameRate: row.rate,
          repeat: row.repeat,
        });
      }
    }
  }

  update(time, delta) {
    if (this.isLocked || this.isInteracting) {
      this.setVelocity(0, 0);
      return;
    }

    this.setDepth(this.y + 100);

    const K = this.activeKeys;
    const C = this.cursors;
    const W = this.wasd;

    const left = K.has('KeyA') || K.has('ArrowLeft') || (C && C.left.isDown) || (W && W.left.isDown);
    const right = K.has('KeyD') || K.has('ArrowRight') || (C && C.right.isDown) || (W && W.right.isDown);
    const up = K.has('KeyW') || K.has('ArrowUp') || (C && C.up.isDown) || (W && W.up.isDown);
    const down = K.has('KeyS') || K.has('ArrowDown') || (C && C.down.isDown) || (W && W.down.isDown);
    const run = K.has('ShiftLeft') || K.has('ShiftRight') || (C && C.shift && C.shift.isDown) || (W && W.run.isDown);

    let vx = 0, vy = 0;
    if (left) vx -= 1;
    if (right) vx += 1;
    if (up) vy -= 1;
    if (down) vy += 1;

    // Virtual joystick / D-pad override
    let isAnalog = false;
    if (this.virtualDirection) {
      if (typeof this.virtualDirection === 'object') {
        vx = Number(this.virtualDirection.x) || 0;
        vy = Number(this.virtualDirection.y) || 0;
        isAnalog = vx !== 0 || vy !== 0;
      } else {
        vx = 0; vy = 0;
        if (this.virtualDirection === 'left') vx = -1;
        if (this.virtualDirection === 'right') vx = 1;
        if (this.virtualDirection === 'up') vy = -1;
        if (this.virtualDirection === 'down') vy = 1;
      }
    }

    // Click-to-move
    if (vx === 0 && vy === 0 && this.targetPoint) {
      const dx = this.targetPoint.x - this.x;
      const dy = this.targetPoint.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 12) {
        vx = dx / dist;
        vy = dy / dist;
      } else {
        this.targetPoint = null;
      }
    } else if (vx !== 0 || vy !== 0) {
      this.targetPoint = null; // keyboard/joystick cancels click target
    }

    // Normalize diagonal keyboard/D-pad movement (analog & click-to-move already bounded)
    if (vx !== 0 && vy !== 0 && !this.targetPoint && !isAnalog) {
      vx *= 0.7071;
      vy *= 0.7071;
    }

    const spd = run ? this.speed * 1.6 : this.speed;
    this.setVelocity(vx * spd, vy * spd);

    // Animation control
    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      this.isMoving = true;
      this.anims.timeScale = run ? 1.45 : 1;

      if (Math.abs(vx) >= Math.abs(vy)) {
        if (vx < 0) {
          this.facing = 'left';
          this.setFlipX(false);
          this.anims.play(run ? 'player_run' : 'player_walk_left', true);
        } else {
          this.facing = 'right';
          this.setFlipX(true);
          this.anims.play(run ? 'player_run' : 'player_walk_right', true);
        }
      } else {
        this.setFlipX(false);
        if (vy < 0) {
          this.facing = 'up';
          this.anims.play('player_walk_up', true);
        } else {
          this.facing = 'down';
          this.anims.play('player_walk_down', true);
        }
      }

      // Throttled position broadcast for Minimap & Quest Radar + persist across refresh
      if (time > this.stepCooldown) {
        this.stepCooldown = time + 100;
        const px = Math.round(this.x);
        const py = Math.round(this.y);
        eventBridge.emit('player-moved', {
          x: px,
          y: py,
          facing: this.facing
        });
        try {
          localStorage.setItem('codequest_last_pos', JSON.stringify({
            scene: this.scene?.scene?.key || 'LogicForestScene',
            x: px,
            y: py,
          }));
        } catch {}
      }
    } else {
      this.isMoving = false;
      this.anims.timeScale = 1;
      this.setFlipX(this.facing === 'right');
      this.anims.play('player_idle', true);
    }

    this._checkNearby();
  }

  _checkNearby() {
    const scene = this.scene;
    if (!scene.getClosestNpc || !scene.getClosestProp) return;

    const dist = GAME_CONFIG.INTERACTION_DISTANCE || 120;
    const npc = scene.getClosestNpc(this.x, this.y, dist);
    const prop = scene.getClosestProp(this.x, this.y, dist);

    if (this.isInteracting) {
      if (scene.hideInteractionPrompt) scene.hideInteractionPrompt();
      return;
    }

    const dNpc = npc ? Phaser.Math.Distance.Between(this.x, this.y, npc.x, npc.y) : Infinity;
    const dProp = prop ? Phaser.Math.Distance.Between(this.x, this.y, prop.x, prop.y) : Infinity;

    if (npc && dNpc <= dProp && scene.showInteractionPrompt) {
      scene.showInteractionPrompt(npc.x, npc.y - 70, `[E] Bicara dengan ${npc.displayName}`);
    } else if (prop && dProp < dNpc && scene.showInteractionPrompt) {
      const verb = prop.type === 'portal' && !prop.isLocked ? 'Masuk' : 'Periksa';
      scene.showInteractionPrompt(prop.x, prop.y - 46, `[E] ${verb} ${prop.label}`);
    } else if (scene.hideInteractionPrompt) {
      scene.hideInteractionPrompt();
    }
  }

  _handleInteraction() {
    const now = Date.now();
    // 200ms debounce prevents double trigger on same keydown
    if (now - this.lastInteractionTime < 200) return;
    this.lastInteractionTime = now;

    if (this.isLocked || this.isInteracting) return;

    const scene = this.scene;
    const dist = GAME_CONFIG.INTERACTION_DISTANCE || 120;

    const npc = scene.getClosestNpc && scene.getClosestNpc(this.x, this.y, dist);
    const prop = scene.getClosestProp && scene.getClosestProp(this.x, this.y, dist);

    const dNpc = npc ? Phaser.Math.Distance.Between(this.x, this.y, npc.x, npc.y) : Infinity;
    const dProp = prop ? Phaser.Math.Distance.Between(this.x, this.y, prop.x, prop.y) : Infinity;

    if (npc && dNpc <= dProp) {
      this.anims.play('player_interact', true);
      this.setVelocity(0, 0);
      npc.interact();
      return;
    }

    if (prop) {
      this.anims.play('player_interact', true);
      this.setVelocity(0, 0);
      prop.interact();
    }
  }

  celebrate() {
    if (!this.scene || !this.anims) return;
    this.setVelocity(0, 0);
    this.setFlipX(false);
    this.anims.play('player_jump', true);
    const startY = this.y;
    this.scene.tweens.add({
      targets: this,
      y: startY - 12,
      duration: 200,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.y = startY;
        if (this.anims) this.anims.play('player_idle', true);
      }
    });
  }

  lockMovement() {
    this.isLocked = true;
    this.setVelocity(0, 0);
  }

  unlockMovement() {
    this.isLocked = false;
    this.isInteracting = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('phaser-move', this._onVirtualMove);
    if (this._unsubModalOpen) this._unsubModalOpen();
    if (this._unsubModalClose) this._unsubModalClose();
    super.destroy();
  }
}
