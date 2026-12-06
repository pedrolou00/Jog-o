// ============================================================
// REINO 8-BIT: NOVAS TERRAS - Dados de Classes e Mundo
// ============================================================
window.K8 = window.K8 || {};

K8.CONFIG = {
  WIDTH: 640,
  HEIGHT: 360,
  UI_SCALE: 2,         // UI em 1280x720 para textos ultra-nitidos
  GROUND_Y: 278,       // Linha do chao (abaixo disso e agua com reflexo)
  WORLD_WIDTH: 3400,   // Largura total do reino (x: 0 .. 3400)
  CENTER_X: 1700,      // Centro do acampamento/castelo
  DAY_DURATION: 95,    // Segundos de um ciclo dia+noite completo
  DAY_RATIO: 0.58,
  GRAVITY: 580,
};

// Uma opcao de personagem unica e bem caracterizada por categoria
K8.CLASSES = [
  {
    id: 'mago',
    name: 'Mago',
    role: 'Dano Arcano & Área',
    desc: 'Domina magias de fogo à distância e controla hordas.',
    color: '#a855f7',
    characters: [
      {
        id: 'ignis',
        name: 'Ignis, o Piromante',
        title: 'Mestre das Chamas',
        hp: 95,
        speed: 102,
        damage: 26,
        attackCooldown: 0.44,
        specialCooldown: 5.5,
        range: 210,
        weaponType: 'fireball',
        specialName: 'Chuva de Meteoros',
        specialDesc: 'Invoca 5 meteoros flamejantes que explodem no chão.',
        palette: {
          skin: '#f3c6a5',
          hair: '#fb923c',
          robe: '#b91c1c',
          trim: '#facc15',
          hat: '#7f1d1d',
          staff: '#78350f',
          gem: '#fbbf24',
        },
      },
    ],
  },
  {
    id: 'arqueiro',
    name: 'Arqueiro',
    role: 'Precisão & Mobilidade',
    desc: 'Disparos velozes, caça animais e abate inimigos de longe.',
    color: '#22c55e',
    characters: [
      {
        id: 'kael',
        name: 'Kael, o Caçador',
        title: 'Sombra da Floresta',
        hp: 105,
        speed: 120,
        damage: 20,
        attackCooldown: 0.28,
        specialCooldown: 4.5,
        range: 255,
        weaponType: 'arrow',
        specialName: 'Saraivada Real',
        specialDesc: 'Dispara 6 flechas em leque com alto alcance.',
        palette: {
          skin: '#e8be9e',
          hair: '#78350f',
          robe: '#15803d',
          trim: '#a3e635',
          hat: '#14532d',
          staff: '#92400e',
          gem: '#fef08a',
        },
      },
    ],
  },
  {
    id: 'guerreiro',
    name: 'Guerreiro',
    role: 'Combate Corpo a Corpo',
    desc: 'Cortes amplos que atingem vários inimigos de uma só vez.',
    color: '#ef4444',
    characters: [
      {
        id: 'theron',
        name: 'Theron, Lâmina Solar',
        title: 'Campeão da Coroa',
        hp: 150,
        speed: 108,
        damage: 34,
        attackCooldown: 0.36,
        specialCooldown: 4.5,
        range: 48,
        weaponType: 'slash',
        specialName: 'Investida Giratória',
        specialDesc: 'Avança cortando tudo no caminho com dano massivo.',
        palette: {
          skin: '#ecc2a1',
          hair: '#fde047',
          robe: '#1d4ed8',
          trim: '#facc15',
          hat: '#94a3b8',
          staff: '#e2e8f0',
          gem: '#f59e0b',
        },
      },
    ],
  },
  {
    id: 'tank',
    name: 'Tank',
    role: 'Defesa & Controle',
    desc: 'Armadura pesada, repulsão forte e proteção das muralhas.',
    color: '#38bdf8',
    characters: [
      {
        id: 'bram',
        name: 'Bram, o Bastião',
        title: 'Muralha Viva',
        hp: 230,
        speed: 88,
        damage: 30,
        attackCooldown: 0.50,
        specialCooldown: 5.8,
        range: 46,
        weaponType: 'hammer',
        specialName: 'Égide Inabalável',
        specialDesc: 'Escudo invulnerável por 3.5s que reflete e empurra inimigos.',
        palette: {
          skin: '#e5b899',
          hair: '#9ca3af',
          robe: '#334155',
          trim: '#38bdf8',
          hat: '#64748b',
          staff: '#94a3b8',
          gem: '#0ea5e9',
        },
      },
    ],
  },
];

// Niveis da base central (estilo Kingdom)
K8.BASE_TIERS = [
  { level: 0, name: 'Fogueira',        cost: 3,  maxHp: 0,   income: 0,  desc: 'Acende o coração do reino (3 moedas)' },
  { level: 1, name: 'Acampamento',     cost: 6,  maxHp: 140, income: 2,  desc: 'Ergue tendas e libera oficinas (6 moedas)' },
  { level: 2, name: 'Vila de Madeira', cost: 10, maxHp: 260, income: 4,  desc: 'Libera muralhas de pedra e torres (10 moedas)' },
  { level: 3, name: 'Forte de Pedra',  cost: 15, maxHp: 400, income: 6,  desc: 'Libera ferreiro de cavaleiros (15 moedas)' },
  { level: 4, name: 'Cidadela Real',   cost: 0,  maxHp: 620, income: 10, desc: 'Reino no auge! Destrua os Portais!' },
];

K8.WALL_TIERS = [
  { level: 0, name: 'Monte de Terra',      cost: 2, maxHp: 0,   reqBase: 0 },
  { level: 1, name: 'Paliçada de Madeira', cost: 4, maxHp: 110, reqBase: 1 },
  { level: 2, name: 'Muralha Reforçada',   cost: 7, maxHp: 230, reqBase: 2 },
  { level: 3, name: 'Bastião de Pedra',    cost: 0, maxHp: 400, reqBase: 3 },
];

K8.TOWER_TIERS = [
  { level: 0, name: 'Rocha de Vigia',   cost: 3, reqBase: 1, slots: 0 },
  { level: 1, name: 'Torre de Madeira', cost: 6, reqBase: 1, slots: 1 },
  { level: 2, name: 'Torre de Pedra',   cost: 0, reqBase: 2, slots: 2 },
];
