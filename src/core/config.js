// ============================================================
// CORE: CONFIGURAÇÕES GERAIS E TIERS DO REINO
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
