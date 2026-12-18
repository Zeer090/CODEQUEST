// gameConfig.js - Central configuration for CODEQUEST World Map (Starter Village)
export const GAME_CONFIG = {
  WORLD_WIDTH: 1280,
  WORLD_HEIGHT: 960,
  TILE_SIZE: 32,
  PLAYER_SPEED: 185,
  INTERACTION_DISTANCE: 120, // Generous 120px interaction radius for smooth [E] and click interaction

  AREAS: [
    {
      id: 'village_gate',
      name: 'South Village Gate',
      subtitle: 'Gerbang Masuk Starter Village',
      bounds: { minX: 40, maxX: 400, minY: 680, maxY: 960 },
      color: '#10b981',
      description: 'Gerbang utama desa tempat pengelana pertama kali menginjakkan kaki di dunia CODEQUEST.'
    },
    {
      id: 'village_plaza',
      name: 'Village Central Plaza',
      subtitle: 'Alun-alun Desa & Air Mancur Purba',
      bounds: { minX: 400, maxX: 850, minY: 320, maxY: 660 },
      color: '#06b6d4',
      description: 'Pusat interaksi warga dengan air mancur jernih dan sumur batu tua.'
    },
    {
      id: 'erons_house',
      name: "Eron's Sanctuary",
      subtitle: 'Kediaman Guardian of Logic',
      bounds: { minX: 450, maxX: 800, minY: 40, maxY: 320 },
      color: '#3b82f6',
      description: 'Rumah studi Eron tempat Kristal Inti Energi disimpan dan dijaga dari distorsi The Glitch.'
    },
    {
      id: 'village_gardens',
      name: 'Community Garden',
      subtitle: 'Kebun Tanaman & Vegetasi Alami',
      bounds: { minX: 40, maxX: 400, minY: 320, maxY: 680 },
      color: '#84cc16',
      description: 'Area perkebunan sayur dan pepohonan asri di sisi barat perkampungan.'
    },
    {
      id: 'training_yard',
      name: 'Training Yard',
      subtitle: 'Arena Latihan & Olah Sintaks',
      bounds: { minX: 850, maxX: 1280, minY: 550, maxY: 960 },
      color: '#f59e0b',
      description: 'Lapangan tempa bagi murid untuk mengasah ketangkasan logika dan debugging.'
    },
    {
      id: 'forest_trail',
      name: 'Forest Trail East Exit',
      subtitle: 'Jalur Menuju Logic Forest Raya',
      bounds: { minX: 1050, maxX: 1280, minY: 250, maxY: 550 },
      color: '#8b5cf6',
      description: 'Gerbang timur desa yang menghubungkan ke Lost Delivery Road dan wilayah hutan lebat.'
    }
  ]
};

export default GAME_CONFIG;
