(function () {
// Modelo do mundo e regras próprias do mundo inicial.
window.K8 = window.K8 || {};
const BANK_DEPTH = 22;
const TREE_KINDS = ['oak', 'ancientOak', 'pine', 'birch'];

K8.World = function (themeId, worldWidth = K8.CONFIG.WORLD_WIDTH) {
  this.width = worldWidth;
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const GY = K8.CONFIG.GROUND_Y;
  const CX = K8.CONFIG.CENTER_X;

  this.themeId = themeId === 'assassino' ? 'arqueiro' : themeId || 'arqueiro';
  this.theme = (K8.KingdomThemes && K8.KingdomThemes[this.themeId]) || {
    grassTop: '#408f52',
    grassBody: '#2f7041',
    treeDensityStep: 36,
    leafColors: ['#14532d', '#166534', '#22c55e', '#4ade80'],
    trunkColor: '#4a2e1b',
    baseWall: '#78350f',
    baseWallDark: '#5c280b',
    roofColor: '#b91c1c',
    bannerColor: '#eab308',
    bannerTrim: '#ef4444',
    ambientColor: 'rgba(254, 240, 138, 0.45)',
    glowColor: 'rgba(251, 146, 60, 0.14)',
  };

  this.timeOfDay = 0.08; // 0..1 (0..0.58 dia, 0.58..1 noite)
  this.regionId = null;
  this.scenario = null;
  this.day = 1;
  this.isNight = false;
  this.isBloodMoon = false;
  this.cameraX = CX - W / 2;
  this.shake = 0;

  // Estrelas fixas
  this.stars = [];
  for (let i = 0; i < 65; i++) {
    this.stars.push({
      x: Math.floor(Math.random() * W),
      y: Math.floor(Math.random() * (GY - 65)),
      phase: Math.random() * 6.28,
    });
  }

  // Base Central
  this.base = {
    x: CX,
    level: 0,
    hp: 0,
    maxHp: 0,
  };

  // Montaria desbloqueada
  this.mountUnlocked = false;
  this.shrineBuffTimer = 0;

  // Fazenda
  this.farm = { x: CX - 234, level: 0 };

  // Muralhas (Esquerda e Direita - Interna e Externa)
  this.walls = [
    { id: 'w_l1', side: -1, x: CX - 418, level: 0, hp: 0, maxHp: 0 },
    { id: 'w_r1', side: 1, x: CX + 447, level: 0, hp: 0, maxHp: 0 },
    { id: 'w_l2', side: -1, x: CX - 849, level: 0, hp: 0, maxHp: 0 },
    { id: 'w_r2', side: 1, x: CX + 876, level: 0, hp: 0, maxHp: 0 },
  ];

  // Torres de Arqueiro
  this.towers = [
    { id: 't_l1', x: CX - 331, level: 0, archers: [] },
    { id: 't_r1', x: CX + 345, level: 0, archers: [] },
    { id: 't_l2', x: CX - 747, level: 0, archers: [] },
    { id: 't_r2', x: CX + 776, level: 0, archers: [] },
  ];

  // Oficinas de Ferramentas
  this.stands = [
    { type: 'builder', x: CX - 139, cost: 3, stock: 2, label: 'Martelo (Construtor)' },
    { type: 'archer',  x: CX + 139, cost: 2, stock: 3, label: 'Arco (Arqueiro)' },
    { type: 'knight',  x: CX + 239, cost: 4, stock: 2, reqBase: 2, label: 'Espada (Cavaleiro)' },
  ];

  // Acampamentos de Errantes (recrutam aldeoes)
  this.camps = [
    { x: CX - 635, timer: 4, available: 2 },
    { x: CX - 951, timer: 6, available: 2 },
    { x: CX + 658, timer: 4, available: 2 },
    { x: CX + 978, timer: 6, available: 2 },
  ];

  // Estabulo & Santuario
  this.stable = { x: CX - 522, unlocked: false, cost: 4 };
  this.shrine = { x: CX + 545, cost: 5, cooldown: 0 };

  // Portais da Ganancia (bem resistentes e defendidos por guardioes!)
  this.portals = [
    { id: 'p_west', side: -1, x: 260, hp: 950, maxHp: 950, destroyed: false, hitFlash: 0, spawnTimer: 0, defendCd: 0, defenseStage: 0 },
    { id: 'p_east', side: 1,  x: 3140, hp: 950, maxHp: 950, destroyed: false, hitFlash: 0, spawnTimer: 0, defendCd: 0, defenseStage: 0 },
  ];
  this.buildingSites = [
    [this.base.x, 57], [this.farm.x, 38], [this.stable.x, 33], [this.shrine.x, 20],
    ...this.stands.map(({x}) => [x, 23]),
    ...this.towers.map((tower) => [tower.x, 24, tower]),
    ...this.walls.map(({x}) => [x, 22]),
    ...this.camps.map(({x}) => [x, 29]),
  ];
  this.townBounds = [this.stable.x - 42, this.shrine.x + 32];
  const nearBuilding = (x, margin) => this.buildingSites.some(([center, halfWidth]) => Math.abs(x - center) < halfWidth + margin);
  this.forestGroundLayer = document.createElement('canvas');
  this.forestGroundLayer.width = W * K8.CONFIG.UI_SCALE;
  this.forestGroundLayer.height = BANK_DEPTH * K8.CONFIG.UI_SCALE;

  // Arvores da floresta
  this.trees = [];
  const createTree = (x, h, kind) => ({
    x, h, kind, marked: false, chopProgress: 0, falling: false,
    fallAngle: 0, fallDir: 1, fallVel: 0, stump: false, alive: true,
  });
  const treeZones = [
    [350, 1080],
    [1160, 1410],
    [1990, 2240],
    [2320, 3050],
    [3180, worldWidth - 245],
  ];
  const treeStep = this.theme.treeDensityStep || 36;
  treeZones.forEach(([minX, maxX]) => {
    for (let tx = minX; tx <= maxX; tx += treeStep + Math.floor(Math.random() * 20)) {
      if (nearBuilding(tx, 24)) continue;
      const heightVariation = Math.floor(Math.random() * 18);
      const kind = TREE_KINDS[Math.floor(Math.random() * TREE_KINDS.length)];
      const height = (kind === 'ancientOak' || kind === 'pine' ? 88 : 76) + heightVariation;
      this.trees.push(createTree(tx, height, kind));
    }
  });
  for (const tower of this.towers) {
    tower.siteTree = createTree(tower.x, 78, 'pine');
    tower.siteTree.towerSite = true;
    this.trees.push(tower.siteTree);
  }

  // Arbustos decorativos (spawners de coelhos)
  this.bushes = [];
  for (let bx = 420; bx <= worldWidth - 420; bx += 145) {
    if (Math.abs(bx - CX) < 190 || nearBuilding(bx, 12)) continue;
    this.bushes.push({ x: bx, timer: 3 + Math.random() * 6 });
  }
  this.decorativeRocks = [];
  for (let x = 320, i = 0; x < worldWidth - 300; x += 57 + i % 4 * 11, i++) {
    if (nearBuilding(x, 10)) continue;
    this.decorativeRocks.push({ x, large: i % 4 === 1, mirror: i % 2 === 0 });
  }

  // Flores e cogumelos decorativos no chao
  this.flowers = [];
  const flColors = ['#f43f5e', '#facc15', '#38bdf8', '#c084fc', '#fb923c'];
  for (let fx = 280; fx <= worldWidth - 280; fx += 26 + Math.floor(Math.random() * 24)) {
    if (nearBuilding(fx, 6)) continue;
    this.flowers.push({
      x: fx,
      color: flColors[Math.floor(Math.random() * flColors.length)],
      isShroom: Math.random() < 0.25,
    });
  }

  // Passaros no ceu
  this.birds = [];
  for (let i = 0; i < 6; i++) {
    this.birds.push({
      x: Math.random() * W,
      y: 35 + Math.random() * 85,
      vx: 14 + Math.random() * 18,
      phase: Math.random() * 6,
    });
  }

  // Objetos dinamicos
  this.boss = null;
  this.coins = [];
  this.coinPickups = [];
  this.particles = [];
  this.projectiles = [];
  this.floatingTexts = [];
  this.enemies = [];
  this.soldiers = [];
  this.villagers = [];
  this.animals = [];

  // Canvas auxiliar para o reflexo da agua
  this.waterBuf = document.createElement('canvas');
  this.waterBuf.width = W * K8.CONFIG.UI_SCALE;
  this.waterBuf.height = (H - GY - BANK_DEPTH) * K8.CONFIG.UI_SCALE;
  this.waterCtx = this.waterBuf.getContext('2d');
};

K8.World.prototype.addText = function (x, y, text, color) {
  const isDamageNumber = /^-\d+(?:\.\d+)?$/.test(String(text).trim());
  const duration = isDamageNumber ? 0.72 : 1.3;
  this.floatingTexts.push({
    x, y, text, color: color || '#fde047', life: duration, maxLife: duration, isDamageNumber,
  });
};

K8.World.prototype.spawnParticles = function (x, y, color, count, speed) {
  const sp = speed || 60;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * sp;
    this.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 25,
      size: Math.random() < 0.5 ? 2 : 1,
      color,
      life: 0.35 + Math.random() * 0.4,
      maxLife: 0.75,
    });
  }
};

K8.World.prototype.spawnCoin = function (x, y, vx, vy) {
  this.coins.push({
    x,
    y: y || K8.CONFIG.GROUND_Y - 12,
    vx: vx !== undefined ? vx : (Math.random() - 0.5) * 70,
    vy: vy !== undefined ? vy : -120 - Math.random() * 60,
    age: 0,
    pickupDelay: 0.35,
  });
};

K8.World.prototype.getSkyPalette = function () {
  const t = this.timeOfDay;
  // 0.00 Amanhecer -> 0.25 Meio-dia -> 0.52 Entardecer -> 0.65 Noite -> 0.95 Madrugada
  const lerp = (a, b, f) => Math.round(a + (b - a) * f);
  const mix = (c1, c2, f) =>
    `rgb(${lerp(c1[0], c2[0], f)},${lerp(c1[1], c2[1], f)},${lerp(c1[2], c2[2], f)})`;

  const DAWN_TOP = [55, 65, 118], DAWN_BOT = [245, 158, 110];
  const DAY_TOP = [56, 132, 204], DAY_BOT = [152, 214, 240];
  const DUSK_TOP = [72, 42, 98], DUSK_BOT = [235, 108, 92];
  const NIGHT_TOP = this.isBloodMoon ? [48, 12, 24] : [12, 16, 38];
  const NIGHT_BOT = this.isBloodMoon ? [108, 26, 38] : [28, 38, 76];

  let top, bot, darkness;
  if (t < 0.14) {
    const f = t / 0.14;
    top = mix(DAWN_TOP, DAY_TOP, f);
    bot = mix(DAWN_BOT, DAY_BOT, f);
    darkness = 0.22 * (1 - f);
  } else if (t < 0.45) {
    top = mix(DAY_TOP, DAY_TOP, 0);
    bot = mix(DAY_BOT, DAY_BOT, 0);
    darkness = 0;
  } else if (t < 0.58) {
    const f = (t - 0.45) / 0.13;
    top = mix(DAY_TOP, DUSK_TOP, f);
    bot = mix(DAY_BOT, DUSK_BOT, f);
    darkness = f * 0.35;
  } else if (t < 0.68) {
    const f = (t - 0.58) / 0.10;
    top = mix(DUSK_TOP, NIGHT_TOP, f);
    bot = mix(DUSK_BOT, NIGHT_BOT, f);
    darkness = 0.35 + f * 0.30;
  } else if (t < 0.92) {
    top = mix(NIGHT_TOP, NIGHT_TOP, 0);
    bot = mix(NIGHT_BOT, NIGHT_BOT, 0);
    darkness = 0.65;
  } else {
    const f = (t - 0.92) / 0.08;
    top = mix(NIGHT_TOP, DAWN_TOP, f);
    bot = mix(NIGHT_BOT, DAWN_BOT, f);
    darkness = 0.65 - f * 0.43;
  }
  return { top, bot, darkness };
};

K8.World.prototype.getActiveDefenseLine = function (side) {
  // Retorna a muralha construida mais externa do lado dado (-1 ou +1)
  const candidates = this.walls
    .filter((w) => w.side === side && w.level > 0 && w.hp > 0)
    .sort((a, b) => Math.abs(b.x - K8.CONFIG.CENTER_X) - Math.abs(a.x - K8.CONFIG.CENTER_X));
  if (candidates.length > 0) return candidates[0].x;
  return K8.CONFIG.CENTER_X + side * 85;
};

K8.World.prototype.damagePortal = function (pt, dmg) {
  if (!pt || pt.destroyed) return;
  const GY = K8.CONFIG.GROUND_Y;
  pt.hp -= dmg;
  pt.hitFlash = 0.12;
  K8.Audio.play('portalHit');
  this.spawnParticles(pt.x, GY - 20, '#e879f9', 6, 80);
  this.addText(pt.x, GY - 48, '-' + Math.round(dmg), '#f0abfc');
  if (K8.Events) {
    K8.Events.emit('portal:damaged', { portalId: pt.id, hp: pt.hp, maxHp: pt.maxHp });
  }

  if (pt.hp <= 0 || (this.boss && this.boss.hp > 0)) return;

  // Contra-ataque regular: invoca um guardiao do portal se cooldown pronto
  if (pt.defendCd <= 0 && this.enemies.length < 36) {
    pt.defendCd = 4.2;
    const gKind = this.day >= 2 || Math.random() < 0.35 ? 'masked' : 'greedling';
    this.enemies.push(new K8.Enemy(gKind, pt.x + (Math.random() - 0.5) * 14, pt.side, this.day, true));
    this.spawnParticles(pt.x, GY - 24, '#c084fc', 10, 90);
  }

  // Ondas defensivas por marcos de vida do Portal (75%, 50%, 25%)
  const pct = pt.hp / pt.maxHp;
  if (pct < 0.75 && pt.defenseStage < 1) {
    pt.defenseStage = 1;
    this.enemies.push(new K8.Enemy('greedling', pt.x - 10, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('greedling', pt.x + 10, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('masked', pt.x, pt.side, this.day, true));
    this.addText(pt.x, GY - 60, 'GUARDIÕES DO PORTAL!', '#f43f5e');
    this.shake = Math.max(this.shake, 0.22);
  } else if (pct < 0.5 && pt.defenseStage < 2) {
    pt.defenseStage = 2;
    this.enemies.push(new K8.Enemy('masked', pt.x - 12, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('masked', pt.x + 12, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('breeder', pt.x, pt.side, this.day, true));
    this.addText(pt.x, GY - 60, 'HORDA DEFENSORA!', '#f43f5e');
    this.shake = Math.max(this.shake, 0.28);
  } else if (pct < 0.25 && pt.defenseStage < 3) {
    pt.defenseStage = 3;
    this.enemies.push(new K8.Enemy('greedling', pt.x - 16, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('greedling', pt.x + 16, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('masked', pt.x - 6, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('masked', pt.x + 6, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('breeder', pt.x, pt.side, this.day, true));
    this.addText(pt.x, GY - 60, 'FÚRIA FINAL DO PORTAL!', '#ef4444');
    this.shake = Math.max(this.shake, 0.35);
  }
};


})();
