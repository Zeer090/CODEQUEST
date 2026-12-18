import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

export const questService = {
  // Ambil profil pemain, XP, level, dan ringkasan progres
  getPlayerProfile: async () => {
    const response = await api.get('/player/profile');
    return response.data;
  },

  // Ambil list quests untuk chapter (beserta status progress_status: locked, available, completed, mastered)
  getQuests: async (chapterSlug = 'the-awakening') => {
    const response = await api.get(`/quests?chapter=${chapterSlug}`);
    return response.data;
  },

  // Ambil detail satu quest berserta coding challenge & progress
  getQuestDetail: async (questId) => {
    const response = await api.get(`/quests/${questId}`);
    return response.data;
  },

  // Uji coba run kode tanpa submit (hanya tes output)
  runCodeSandbox: async (code, questId, language = 'javascript') => {
    const response = await api.post('/code-lab/run', {
      code,
      quest_id: questId,
      language,
    });
    return response.data;
  },

  // Submit solusi resmi: catat attempt, evaluasi, dapatkan reward XP, dan unlock quest berikutnya
  submitSolution: async ({ questId, code, hintsUsed = 0, timeSpent = 30 }) => {
    const response = await api.post('/code-lab/submit', {
      quest_id: questId,
      code,
      hints_used: hintsUsed,
      time_spent: timeSpent,
    });
    return response.data;
  },

  // Submit penyelesaian puzzle visual (non-kode)
  submitPuzzleCompletion: async (questId, hintsUsed = 0, timeSpent = 30) => {
    const response = await api.post('/code-lab/puzzle-complete', {
      quest_id: questId,
      hints_used: hintsUsed,
      time_spent: timeSpent,
    });
    return response.data;
  },

  // Klaim hadiah XP dari Peti Harta Karun di map
  claimChest: async (chestId, xpReward, label = 'Peti Harta Karun') => {
    const response = await api.post('/player/claim-chest', {
      chest_id: chestId,
      xp_reward: xpReward,
      label,
    });
    return response.data;
  },

  // Shop & Inventory APIs
  getShopItems: async () => {
    const response = await api.get('/shop/items');
    return response.data;
  },

  buyShopItem: async (itemSlug) => {
    const response = await api.post('/shop/buy', { slug: itemSlug });
    return response.data;
  },

  useShopItem: async (itemSlug) => {
    const response = await api.post('/shop/use', { slug: itemSlug });
    return response.data;
  },

  // Reset progres pemain (New Game) & update nama karakter
  resetProgress: async () => {
    const response = await api.post('/player/reset');
    return response.data;
  },

  updateProfile: async (characterName) => {
    const response = await api.post('/player/update-profile', { character_name: characterName });
    return response.data;
  },

  // Health check API
  checkHealth: async () => {
    const response = await api.get('/health');
    return response.data;
  }
};

export default api;
