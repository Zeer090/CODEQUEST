// AreaManager.js - Detects player presence across world areas (UI toast handled cleanly in React)
import { GAME_CONFIG } from '../config/gameConfig';
import { eventBridge } from '../events/EventBridge';

export default class AreaManager {
  constructor(scene) {
    this.scene = scene;
    this.currentArea = null;
  }

  update(playerX, playerY) {
    const matchingArea = GAME_CONFIG.AREAS.find((area) => {
      const b = area.bounds;
      return playerX >= b.minX && playerX <= b.maxX && playerY >= b.minY && playerY <= b.maxY;
    });

    if (matchingArea && matchingArea.id !== this.currentArea?.id) {
      this.currentArea = matchingArea;
      eventBridge.emit('area-entered', {
        id: matchingArea.id,
        name: matchingArea.name,
        subtitle: matchingArea.subtitle,
        description: matchingArea.description,
        color: matchingArea.color
      });
    }
  }

  getCurrentArea() {
    return this.currentArea;
  }
}
