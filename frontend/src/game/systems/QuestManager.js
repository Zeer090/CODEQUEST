// QuestManager.js - Coordinates quest progress, NPC indicators, and world state mutations
import { eventBridge } from '../events/EventBridge';
import { sfx } from '../../utils/soundEngine';

export default class QuestManager {
  constructor(scene) {
    this.scene = scene;
    this.quests = [];
    this.activeQuestId = 1;

    // Listen to quest updates from React
    this.unsubscribe = eventBridge.on('quests-updated', (quests) => {
      this.syncQuests(quests);
    });
  }

  syncQuests(quests) {
    if (!quests || !Array.isArray(quests)) return;
    this.quests = quests;

    // Update each NPC according to their questIds (pick first available/in_progress, else last done, else first locked)
    this.scene.npcs.forEach((npc) => {
      const ids = Array.isArray(npc.questIds) && npc.questIds.length > 0 ? npc.questIds : [npc.questId];
      if (ids.length === 1 && ids[0] === 0) {
        npc.setActiveQuest(0, 'available');
        return;
      }

      const npcQuests = ids
        .map((id) => quests.find((q) => Number(q.id) === Number(id)))
        .filter(Boolean);

      if (npcQuests.length === 0) return;

      const activeQ =
        npcQuests.find((q) => q.progress_status === 'available' || q.progress_status === 'in_progress') ||
        [...npcQuests].reverse().find((q) => q.progress_status === 'completed' || q.progress_status === 'mastered') ||
        npcQuests[0];

      npc.setActiveQuest(activeQ.id, activeQ.progress_status || 'locked');
    });

    // Check world state changes based on quest completions
    this.checkWorldStateProgression(quests);
  }

  checkWorldStateProgression(quests) {
    const isCompleted = (id) => {
      const q = quests.find((item) => Number(item.id) === Number(id));
      const status = q?.progress_status || q?.status;
      return status === 'completed' || status === 'mastered';
    };

    // 1. Quest 1: Activate Temple Crystal aura & rising light beams
    if (this.scene.setCrystalActive) {
      this.scene.setCrystalActive(isCompleted(1));
    }

    // 2. Quest 2: Keep Milo's delivery crate active
    if (this.scene.setCourierActive) {
      this.scene.setCourierActive(isCompleted(2));
    }

    // 3. Quest 4: Turn on continuous Plaza Fountain animation
    if (isCompleted(4) && this.scene.startFountainAnimation) {
      this.scene.startFountainAnimation();
    }

    // 4. Quest 8: Sacred Ancient Tree (withered before Quest 8, blooming after)
    if (this.scene.setAncientTreeBlooming) {
      this.scene.setAncientTreeBlooming(isCompleted(8));
    }

    // 5. Quest 9: Unlock East Bridge & show golden lanterns
    if (isCompleted(9) && this.scene.unlockEastBridge) {
      this.scene.unlockEastBridge(false);
    }

    // 6. Quest 11: Activate spinning East Forest Trail Glitch Portal -> Map 2
    if (this.scene.exitTrail) {
      this.scene.exitTrail.isLocked = !isCompleted(11);
    }
    if (this.scene.setPortalActive) {
      this.scene.setPortalActive(isCompleted(11));
    }

    // 4. Quest 10+: Unlock Glitch Dungeon Portal
    if (this.scene.dungeonPortal) {
      const completedCount = quests.filter((q) => q.progress_status === 'completed' || q.progress_status === 'mastered').length;
      if (completedCount >= 8) {
        this.scene.dungeonPortal.isLocked = false;
        this.scene.dungeonPortal.setTint(0xec4899); // Active swirling purple
      } else {
        this.scene.dungeonPortal.isLocked = true;
        this.scene.dungeonPortal.setTint(0x334155); // Dormant dark
      }
    }
  }

  destroy() {
    if (this.unsubscribe) this.unsubscribe();
  }
}
