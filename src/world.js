// ============================================================
// KINGDOM 8-BIT - Mundo, Parallax, Ciclo Dia/Noite e Reflexo na Água
// ============================================================
window.K8 = window.K8 || {};

K8.World = function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const GY = K8.CONFIG.GROUND_Y;
  const CX = K8.CONFIG.CENTER_X;

  this.timeOfDay = 0.08; // 0..1 (0..0.58 dia, 0.58..1 noite)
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
  this.farm = { x: CX - 145, level: 0 };

  // Muralhas (Esquerda e Direita - Interna e Externa)
  this.walls = [
    { id: 'w_l1', side: -1, x: CX - 240, level: 0, hp: 0, maxHp: 0 },
    { id: 'w_r1', side: 1, x: CX + 240, level: 0, hp: 0, maxHp: 0 },
    { id: 'w_l2', side: -1, x: CX - 580, level: 0, hp: 0, maxHp: 0 },
    { id: 'w_r2', side: 1, x: CX + 580, level: 0, hp: 0, maxHp: 0 },
  ];

  // Torres de Arqueiro
  this.towers = [
    { id: 't_l1', x: CX - 195, level: 0, archers: [] },
    { id: 't_r1', x: CX + 195, level: 0, archers: [] },
    { id: 't_l2', x: CX - 525, level: 0, archers: [] },
    { id: 't_r2', x: CX + 525, level: 0, archers: [] },
  ];

  // Oficinas de Ferramentas
  this.stands = [
    { type: 'builder', x: CX - 65, cost: 3, stock: 2, label: 'Martelo (Construtor)' },
    { type: 'archer',  x: CX + 65, cost: 2, stock: 3, label: 'Arco (Arqueiro)' },
    { type: 'knight',  x: CX + 135, cost: 4, stock: 2, reqBase: 2, label: 'Espada (Cavaleiro)' },
  ];

  // Acampamentos de Errantes (recrutam aldeoes)
  this.camps = [
    { x: CX - 440, timer: 4, available: 2 },
    { x: CX - 820, timer: 6, available: 2 },
    { x: CX + 440, timer: 4, available: 2 },
    { x: CX + 820, timer: 6, available: 2 },
  ];

  // Estabulo & Santuario
  this.stable = { x: CX - 340, unlocked: false, cost: 4 };
  this.shrine = { x: CX + 340, cost: 5, cooldown: 0 };

  // Portais da Ganancia
  this.portals = [
    { id: 'p_west', side: -1, x: 260, hp: 320, maxHp: 320, destroyed: false, hitFlash: 0, spawnTimer: 0 },
    { id: 'p_east', side: 1,  x: 3140, hp: 320, maxHp: 320, destroyed: false, hitFlash: 0, spawnTimer: 0 },
  ];

  // Arvores da floresta
  this.trees = [];
  const treeZones = [
    [350, 1080],
    [1160, 1410],
    [1990, 2240],
    [2320, 3050],
  ];
  treeZones.forEach(([minX, maxX]) => {
    for (let tx = minX; tx <= maxX; tx += 36 + Math.floor(Math.random() * 26)) {
      // Evitar sobrepor acampamentos e portais
      if (this.camps.some((c) => Math.abs(c.x - tx) < 38)) continue;
      this.trees.push({
        x: tx,
        h: 34 + Math.floor(Math.random() * 20),
        kind: Math.random() < 0.5 ? 'pine' : 'oak',
        marked: false,
        chopProgress: 0,
        alive: true,
      });
    }
  });

  // Arbustos decorativos (spawners de coelhos)
  this.bushes = [];
  for (let bx = 420; bx <= 2980; bx += 145) {
    if (Math.abs(bx - CX) < 190) continue;
    this.bushes.push({ x: bx, timer: 3 + Math.random() * 6 });
  }

  // Flores e cogumelos decorativos no chao
  this.flowers = [];
  const flColors = ['#f43f5e', '#facc15', '#38bdf8', '#c084fc', '#fb923c'];
  for (let fx = 280; fx <= 3120; fx += 26 + Math.floor(Math.random() * 24)) {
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
  this.particles = [];
  this.projectiles = [];
  this.floatingTexts = [];
  this.enemies = [];
  this.villagers = [];
  this.animals = [];

  // Canvas auxiliar para o reflexo da agua
  this.waterBuf = document.createElement('canvas');
  this.waterBuf.width = W;
  this.waterBuf.height = H - GY;
  this.waterCtx = this.waterBuf.getContext('2d');
};

K8.World.prototype.addText = function (x, y, text, color) {
  this.floatingTexts.push({
    x, y, text, color: color || '#fde047', life: 1.3, maxLife: 1.3,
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

K8.World.prototype.renderBackground = function (ctx, tick) {
  const W = K8.CONFIG.WIDTH;
  const GY = K8.CONFIG.GROUND_Y;
  const pal = this.getSkyPalette();

  // Ceu em faixas 8-bit (efeito banding retro)
  const grad = ctx.createLinearGradient(0, 0, 0, GY);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(1, pal.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, GY);

  // Estrelas a noite
  if (pal.darkness > 0.2) {
    const alpha = Math.min(1, (pal.darkness - 0.2) * 1.8);
    this.stars.forEach((s) => {
      const tw = 0.5 + 0.5 * Math.sin(tick * 3 + s.phase);
      ctx.fillStyle = `rgba(255,255,230,${(alpha * tw).toFixed(2)})`;
      ctx.fillRect(s.x, s.y, 1, 1);
    });
  }

  // Nuvens em pixel art deslizando no ceu
  const cloudColor = this.isNight ? 'rgba(148,163,184,0.12)' : (pal.darkness > 0.15 ? 'rgba(253,186,116,0.35)' : 'rgba(255,255,255,0.45)');
  ctx.fillStyle = cloudColor;
  for (let i = 0; i < 6; i++) {
    const cx = Math.round(((i * 110 + tick * (3 + (i % 2)) - this.cameraX * 0.08) % (W + 80) + (W + 80)) % (W + 80) - 40);
    const cy = 22 + (i * 17) % 58;
    ctx.fillRect(cx, cy, 28, 6);
    ctx.fillRect(cx + 5, cy - 4, 18, 4);
    ctx.fillRect(cx + 10, cy - 7, 8, 3);
  }

  // Sol e Lua com halo atmosferico
  const t = this.timeOfDay;
  if (t < K8.CONFIG.DAY_RATIO) {
    const p = t / K8.CONFIG.DAY_RATIO;
    const sx = Math.round(40 + p * (W - 80));
    const sy = Math.round(115 - Math.sin(p * Math.PI) * 88);
    ctx.fillStyle = 'rgba(254,240,138,0.18)';
    ctx.fillRect(sx - 12, sy - 12, 24, 24);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx - 7, sy - 7, 14, 14);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(sx - 5, sy - 5, 10, 10);
  } else {
    const p = (t - K8.CONFIG.DAY_RATIO) / (1 - K8.CONFIG.DAY_RATIO);
    const mx = Math.round(40 + p * (W - 80));
    const my = Math.round(115 - Math.sin(p * Math.PI) * 85);
    ctx.fillStyle = this.isBloodMoon ? 'rgba(244,63,94,0.22)' : 'rgba(226,232,240,0.16)';
    ctx.fillRect(mx - 11, my - 11, 22, 22);
    ctx.fillStyle = this.isBloodMoon ? '#f43f5e' : '#e2e8f0';
    ctx.fillRect(mx - 6, my - 6, 12, 12);
    ctx.fillStyle = this.isBloodMoon ? '#be123c' : '#cbd5e1';
    ctx.fillRect(mx - 4, my - 4, 8, 8);
  }

  // Montanhas Parallax (Camada distante com cumes nevados)
  const cam = this.cameraX;
  const p1 = -(cam * 0.14) % 160;
  for (let i = -1; i < 6; i++) {
    const bx = Math.round(p1 + i * 160);
    ctx.fillStyle = this.isNight ? '#171f3b' : '#4a6b8a';
    ctx.beginPath();
    ctx.moveTo(bx, GY);
    ctx.lineTo(bx + 50, GY - 82);
    ctx.lineTo(bx + 100, GY - 44);
    ctx.lineTo(bx + 135, GY - 92);
    ctx.lineTo(bx + 165, GY);
    ctx.closePath();
    ctx.fill();

    // Picos nevados / iluminados
    ctx.fillStyle = this.isNight ? '#334155' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(bx + 50, GY - 82);
    ctx.lineTo(bx + 37, GY - 63);
    ctx.lineTo(bx + 63, GY - 63);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx + 135, GY - 92);
    ctx.lineTo(bx + 121, GY - 71);
    ctx.lineTo(bx + 148, GY - 71);
    ctx.closePath();
    ctx.fill();
  }

  // Passaros voando no ceu
  this.birds.forEach((b) => {
    const bx = Math.round(((b.x + tick * b.vx - cam * 0.25) % (W + 40) + (W + 40)) % (W + 40) - 20);
    const by = Math.round(b.y + Math.sin(tick * 2 + b.phase) * 4);
    const frame = Math.floor(tick * 6 + b.phase) % 2 === 0 ? 'bird1' : 'bird2';
    K8.Sprites.draw(ctx, frame, bx, by, 1, 1, 0);
  });

  // Colinas e silhueta da floresta (Parallax medio)
  const p2 = -(cam * 0.34) % 90;
  ctx.fillStyle = this.isNight ? '#112229' : '#234942';
  for (let i = -1; i < 9; i++) {
    const bx = Math.round(p2 + i * 90);
    ctx.fillRect(bx, GY - 28, 92, 28);
    ctx.fillRect(bx + 6, GY - 42, 18, 14);
    ctx.fillRect(bx + 10, GY - 48, 10, 6);
    ctx.fillRect(bx + 36, GY - 48, 22, 20);
    ctx.fillRect(bx + 42, GY - 54, 10, 6);
    ctx.fillRect(bx + 66, GY - 38, 18, 10);
  }

  // Bruma suave ao amanhecer e a noite
  if (pal.darkness > 0.12) {
    ctx.fillStyle = this.isNight ? 'rgba(30,58,138,0.16)' : 'rgba(255,237,213,0.16)';
    ctx.fillRect(0, GY - 22, W, 22);
  }
};

K8.World.prototype.renderStructures = function (ctx, tick) {
  const cam = this.cameraX;
  const GY = K8.CONFIG.GROUND_Y;
  const W = K8.CONFIG.WIDTH;

  // Chao em camadas 2.5D (grama de fundo, caminho de terra batida, barranco de pedra)
  ctx.fillStyle = this.isNight ? '#1c3827' : '#2d6a3e';
  ctx.fillRect(0, GY - 9, W, 10);
  ctx.fillStyle = this.isNight ? '#2c221b' : '#5c402c';
  ctx.fillRect(0, GY - 4, W, 3);
  ctx.fillStyle = this.isNight ? '#14291d' : '#1e4d2b';
  ctx.fillRect(0, GY - 2, W, 2);
  ctx.fillStyle = this.isNight ? '#27272a' : '#44403c';
  ctx.fillRect(0, GY, W, 3);

  // Tufos de grama e pedrinhas detalhadas
  const startTile = Math.floor(cam / 16) * 16;
  for (let wx = startTile; wx < cam + W + 16; wx += 18) {
    const sx = Math.round(wx - cam);
    ctx.fillStyle = this.isNight ? '#2d5239' : '#4ade80';
    if ((wx / 18) % 2 === 0) {
      ctx.fillRect(sx, GY - 11, 2, 2);
      ctx.fillRect(sx + 3, GY - 10, 1, 1);
    } else {
      ctx.fillStyle = this.isNight ? '#3f3f46' : '#78716c';
      ctx.fillRect(sx + 5, GY - 1, 3, 2);
    }
  }

  // Flores e cogumelos
  this.flowers.forEach((fl) => {
    const sx = Math.round(fl.x - cam);
    if (sx < -10 || sx > W + 10) return;
    if (fl.isShroom) {
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(sx, GY - 7, 2, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx - 1, GY - 9, 4, 2);
    } else {
      ctx.fillStyle = '#15803d';
      ctx.fillRect(sx, GY - 8, 1, 2);
      ctx.fillStyle = fl.color;
      ctx.fillRect(sx - 1, GY - 10, 3, 2);
    }
  });

  // Arvores detalhadas com sombra e textura de casca/folhagem
  this.trees.forEach((tr) => {
    if (!tr.alive) return;
    const sx = Math.round(tr.x - cam);
    if (sx < -40 || sx > W + 40) return;

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(sx - 10, GY - 1, 20, 2);

    // Tronco sombreado e raizes
    ctx.fillStyle = tr.marked ? '#facc15' : '#4a2e1b';
    ctx.fillRect(sx - 3, GY - tr.h + 14, 6, tr.h - 14);
    ctx.fillStyle = tr.marked ? '#fef08a' : '#6e472b';
    ctx.fillRect(sx - 2, GY - tr.h + 15, 2, tr.h - 16);
    ctx.fillRect(sx - 5, GY - 3, 10, 3);

    if (tr.kind === 'pine') {
      ctx.fillStyle = this.isNight ? '#0f291e' : '#14532d';
      ctx.fillRect(sx - 13, GY - tr.h + 12, 26, 11);
      ctx.fillRect(sx - 10, GY - tr.h + 4, 20, 9);
      ctx.fillStyle = this.isNight ? '#173d2c' : '#166534';
      ctx.fillRect(sx - 11, GY - tr.h + 12, 16, 8);
      ctx.fillRect(sx - 7, GY - tr.h - 2, 14, 8);
      ctx.fillStyle = this.isNight ? '#1e4f38' : '#22c55e';
      ctx.fillRect(sx - 4, GY - tr.h - 6, 8, 5);
    } else {
      ctx.fillStyle = this.isNight ? '#133121' : '#14532d';
      ctx.fillRect(sx - 14, GY - tr.h + 3, 28, 17);
      ctx.fillStyle = this.isNight ? '#1b452f' : '#15803d';
      ctx.fillRect(sx - 12, GY - tr.h - 1, 22, 14);
      ctx.fillStyle = this.isNight ? '#24593d' : '#22c55e';
      ctx.fillRect(sx - 8, GY - tr.h - 5, 14, 8);
    }
    if (tr.marked) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx - 4, GY - 15, 8, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx - 3, GY - 14, 6, 1);
    }
  });

  // Arbustos com frutinhas
  this.bushes.forEach((b) => {
    const sx = Math.round(b.x - cam);
    if (sx < -20 || sx > W + 20) return;
    ctx.fillStyle = this.isNight ? '#133122' : '#14532d';
    ctx.fillRect(sx - 9, GY - 8, 18, 8);
    ctx.fillStyle = this.isNight ? '#1c4731' : '#16a34a';
    ctx.fillRect(sx - 6, GY - 11, 12, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(sx - 3, GY - 7, 1, 1);
    ctx.fillRect(sx + 3, GY - 9, 1, 1);
  });

  // Acampamentos de Errantes com brilho de fogueira
  this.camps.forEach((c) => {
    const sx = Math.round(c.x - cam);
    if (sx < -40 || sx > W + 40) return;
    // Halo de luz da fogueira
    ctx.fillStyle = 'rgba(251,146,60,0.12)';
    ctx.fillRect(sx - 4, GY - 20, 32, 20);
    // Tenda detalhada
    ctx.fillStyle = '#5c280b';
    ctx.fillRect(sx - 16, GY - 18, 22, 18);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(sx - 14, GY - 23, 18, 6);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(sx - 12, GY - 24, 14, 2);
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(sx - 8, GY - 12, 6, 12);
    // Fogueira
    const f = Math.floor(tick * 10) % 2;
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(sx + 10, GY - 6 - f, 4, 6 + f);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx + 11, GY - 4, 2, 4);
    if (c.available > 0) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx - 2, GY - 29, 3, 3);
    }
  });

  // Estabulo (Montaria)
  {
    const sx = Math.round(this.stable.x - cam);
    if (sx > -50 && sx < W + 50) {
      ctx.fillStyle = '#5c3310';
      ctx.fillRect(sx - 18, GY - 24, 36, 24);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(sx - 16, GY - 22, 32, 22);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(sx - 21, GY - 28, 42, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx - 4, GY - 29, 8, 2);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(sx - 9, GY - 15, 18, 15);
      if (!this.stable.unlocked) {
        K8.Sprites.draw(ctx, 'horse_idle', sx, GY, 1, 1, 0);
      }
    }
  }

  // Santuario com cristal brilhante
  {
    const sx = Math.round(this.shrine.x - cam);
    if (sx > -40 && sx < W + 40) {
      if (this.shrine.cooldown <= 0) {
        ctx.fillStyle = 'rgba(56,189,248,0.16)';
        ctx.fillRect(sx - 14, GY - 34, 28, 30);
      }
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx - 13, GY - 6, 26, 6);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(sx - 8, GY - 25, 16, 19);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx - 11, GY - 29, 22, 5);
      const bobC = Math.round(Math.sin(tick * 4) * 1);
      ctx.fillStyle = this.shrine.cooldown <= 0 ? '#38bdf8' : '#334155';
      ctx.fillRect(sx - 3, GY - 21 + bobC, 6, 7);
      if (this.shrine.cooldown <= 0) {
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(sx - 1, GY - 19 + bobC, 2, 3);
      }
    }
  }

  // Fazenda com moinho giratorio
  {
    const sx = Math.round(this.farm.x - cam);
    if (sx > -50 && sx < W + 50) {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(sx - 20, GY - 2, 40, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx - 14, GY - 2, 10, 1);
      if (this.farm.level >= 1) {
        // Trigos dourados
        ctx.fillStyle = '#ca8a04';
        for (let i = -16; i <= 16; i += 6) {
          const sway = Math.round(Math.sin(tick * 3 + i) * 1);
          ctx.fillRect(sx + i, GY - 9, 3, 7);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(sx + i + sway, GY - 11, 2, 3);
          ctx.fillStyle = '#ca8a04';
        }
        // Moinho
        ctx.fillStyle = '#78350f';
        ctx.fillRect(sx - 7, GY - 24, 14, 24);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(sx - 9, GY - 29, 18, 6);
        // Pas girando
        const rot = Math.floor(tick * 4) % 2;
        ctx.fillStyle = '#fef3c7';
        if (rot === 0) {
          ctx.fillRect(sx - 11, GY - 21, 22, 2);
          ctx.fillRect(sx - 1, GY - 31, 2, 22);
        } else {
          ctx.fillRect(sx - 8, GY - 28, 3, 3);
          ctx.fillRect(sx + 5, GY - 28, 3, 3);
          ctx.fillRect(sx - 8, GY - 14, 3, 3);
          ctx.fillRect(sx + 5, GY - 14, 3, 3);
        }
      }
    }
  }

  // Base Central (Fogueira -> Cidadela detalhada)
  {
    const sx = Math.round(this.base.x - cam);
    const lv = this.base.level;

    // Halo de luz quente da fogueira
    const glowR = 26 + lv * 10 + (Math.floor(tick * 8) % 3);
    ctx.fillStyle = 'rgba(251, 146, 60, 0.14)';
    ctx.fillRect(sx - glowR, GY - glowR, glowR * 2, glowR);

    if (lv >= 1) {
      const bw = 30 + lv * 10;
      const bh = 20 + lv * 10;
      ctx.fillStyle = lv >= 3 ? '#475569' : '#78350f';
      ctx.fillRect(sx - bw / 2, GY - bh, bw, bh);

      // Textura de tijolos / tabuas
      ctx.fillStyle = lv >= 3 ? '#334155' : '#5c280b';
      for (let by = GY - bh + 4; by < GY - 4; by += 6) {
        ctx.fillRect(sx - bw / 2 + 2, by, bw - 4, 1);
      }

      // Janelas iluminadas a noite
      ctx.fillStyle = this.isNight ? '#fde047' : '#1e293b';
      ctx.fillRect(sx - bw / 3, GY - bh + 8, 4, 5);
      ctx.fillRect(sx + bw / 3 - 4, GY - bh + 8, 4, 5);

      // Telhado / Ameias
      ctx.fillStyle = lv >= 3 ? '#64748b' : '#b91c1c';
      ctx.fillRect(sx - bw / 2 - 2, GY - bh - 5, bw + 4, 6);
      if (lv >= 3) {
        for (let bx = -bw / 2; bx < bw / 2; bx += 8) {
          ctx.fillRect(sx + bx, GY - bh - 9, 4, 4);
        }
      }
      if (lv >= 4) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(sx - 11, GY - bh - 24, 22, 20);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx - 13, GY - bh - 27, 26, 4);
        // Estandarte real tremulando
        const wave = Math.floor(tick * 6) % 2;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sx - 1, GY - bh - 37, 2, 10);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(sx + 1, GY - bh - 36 + wave, 9, 5);
      }
      // Portao arqueado com ferragens
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(sx - 7, GY - 15, 14, 15);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(sx - 5, GY - 13, 10, 13);
    }

    // Fogueira central animada
    const f = Math.floor(tick * 12) % 3;
    ctx.fillStyle = '#451a03';
    ctx.fillRect(sx - 6, GY - 2, 12, 2);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(sx - 4, GY - 9 - f, 8, 7 + f);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(sx - 2, GY - 7 - (f % 2), 4, 5);
  }

  // Oficinas (Bancadas de ferramentas)
  this.stands.forEach((st) => {
    if (st.reqBase && this.base.level < st.reqBase) return;
    const sx = Math.round(st.x - cam);
    if (sx < -30 || sx > W + 30) return;
    ctx.fillStyle = '#5c280b';
    ctx.fillRect(sx - 12, GY - 13, 24, 13);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(sx - 14, GY - 16, 28, 4);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(sx - 13, GY - 22, 26, 3);
    ctx.fillStyle = st.type === 'archer' ? '#22c55e' : st.type === 'builder' ? '#eab308' : '#38bdf8';
    ctx.fillRect(sx - 3, GY - 20, 6, 4);
  });

  // Torres de Arqueiro detalhadas com vigia no topo
  this.towers.forEach((tw) => {
    const sx = Math.round(tw.x - cam);
    if (sx < -30 || sx > W + 30) return;
    if (tw.level === 0) {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(sx - 8, GY - 7, 16, 7);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx - 6, GY - 9, 10, 3);
    } else {
      const h = tw.level === 1 ? 38 : 50;
      ctx.fillStyle = tw.level === 1 ? '#78350f' : '#475569';
      ctx.fillRect(sx - 9, GY - h, 18, h);
      ctx.fillStyle = tw.level === 1 ? '#5c280b' : '#334155';
      ctx.fillRect(sx + 2, GY - h, 7, h);
      ctx.fillStyle = tw.level === 1 ? '#a16207' : '#64748b';
      ctx.fillRect(sx - 12, GY - h - 5, 24, 5);
      // Vigia no topo
      K8.Sprites.draw(ctx, 'villager_archer', sx, GY - h - 5, sx < K8.CONFIG.CENTER_X ? -1 : 1, 1, 0);
    }
  });

  // Muralhas detalhadas com tochas e ameias
  this.walls.forEach((wl) => {
    const sx = Math.round(wl.x - cam);
    if (sx < -30 || sx > W + 30) return;
    if (wl.level === 0) {
      ctx.fillStyle = '#57534e';
      ctx.fillRect(sx - 6, GY - 4, 12, 4);
    } else if (wl.hp > 0) {
      const h = 18 + wl.level * 7;
      ctx.fillStyle = wl.level === 1 ? '#78350f' : wl.level === 2 ? '#64748b' : '#334155';
      ctx.fillRect(sx - 7, GY - h, 14, h);
      ctx.fillStyle = wl.level === 1 ? '#5c280b' : '#1e293b';
      ctx.fillRect(sx + 1, GY - h, 6, h);
      ctx.fillStyle = wl.level === 1 ? '#b45309' : '#94a3b8';
      ctx.fillRect(sx - 8, GY - h - 3, 16, 3);
      // Tocha na muralha
      const f = Math.floor(tick * 10) % 2;
      ctx.fillStyle = 'rgba(251,146,60,0.16)';
      ctx.fillRect(sx - 8, GY - h - 10, 16, 12);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(sx - 1, GY - h - 7 - f, 3, 4 + f);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx, GY - h - 6, 1, 2);

      if (wl.hp < wl.maxHp) {
        ctx.fillStyle = '#18181b';
        ctx.fillRect(sx - 8, GY - h - 12, 16, 3);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(sx - 8, GY - h - 12, Math.round(16 * (wl.hp / wl.maxHp)), 3);
      }
    } else {
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(sx - 8, GY - 5, 16, 5);
    }
  });

  // Portais da Ganancia com aura e runas flutuantes
  this.portals.forEach((pt) => {
    const sx = Math.round(pt.x - cam);
    if (sx < -50 || sx > W + 50) return;
    if (pt.destroyed) {
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(sx - 14, GY - 6, 28, 6);
      return;
    }
    const pulse = Math.round(Math.sin(tick * 6) * 2);
    ctx.fillStyle = 'rgba(217, 70, 239, 0.16)';
    ctx.fillRect(sx - 24, GY - 52, 48, 52);

    ctx.fillStyle = pt.hitFlash > 0 ? '#ffffff' : '#2e1065';
    ctx.fillRect(sx - 17, GY - 46, 34, 46);
    ctx.fillStyle = '#6b21a8';
    ctx.fillRect(sx - 13, GY - 40, 26, 40);
    ctx.fillStyle = '#d946ef';
    ctx.fillRect(sx - 7 - pulse / 2, GY - 32, 14 + pulse, 26);
    ctx.fillStyle = '#fae8ff';
    ctx.fillRect(sx - 2, GY - 25, 4, 14);

    // Vida do Portal
    ctx.fillStyle = '#09090b';
    ctx.fillRect(sx - 18, GY - 54, 36, 4);
    ctx.fillStyle = '#e879f9';
    ctx.fillRect(sx - 18, GY - 54, Math.max(1, Math.round(36 * (pt.hp / pt.maxHp))), 4);
  });
};

K8.World.prototype.renderEntitiesAndEffects = function (ctx, tick) {
  const cam = this.cameraX;
  const W = K8.CONFIG.WIDTH;

  // Vagalumes na floresta a noite
  if (this.isNight) {
    for (let i = 0; i < 12; i++) {
      const fx = Math.round(((i * 97 + Math.sin(tick * 2 + i) * 18) % W + W) % W);
      const fy = K8.CONFIG.GROUND_Y - 12 - (i * 13) % 34;
      if (Math.floor(tick * 4 + i) % 2 === 0) {
        ctx.fillStyle = '#bef264';
        ctx.fillRect(fx, fy, 1, 1);
      }
    }
  }

  // Moedas no chao
  this.coins.forEach((c) => {
    const sx = Math.round(c.x - cam);
    const sy = Math.round(c.y);
    if (sx < -10 || sx > W + 10) return;
    const spin = Math.floor(tick * 8 + c.x) % 2;
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(sx - 2, sy - 5, spin ? 5 : 3, 5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx - 1, sy - 4, spin ? 3 : 1, 3);
  });

  // Animais com sombra
  this.animals.forEach((a) => {
    const sx = Math.round(a.x - cam);
    if (sx < -25 || sx > W + 25) return;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(sx - 4, a.y - 1, 8, 1);
    K8.Sprites.draw(ctx, a.kind, sx, a.y, a.dir, 1, Math.sin(tick * 12) * (a.vx !== 0 ? 1 : 0));
  });

  // Aldeoes / Soldados com sombra
  this.villagers.forEach((v) => {
    const sx = Math.round(v.x - cam);
    if (sx < -25 || sx > W + 25) return;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(sx - 5, v.y - 1, 10, 2);
    const bob = Math.abs(v.vx) > 2 ? Math.round(Math.sin(tick * 14 + v.id) * 1) : 0;
    K8.Sprites.draw(ctx, 'villager_' + v.role, sx, v.y, v.dir, 1, bob);
    if (v.hp < v.maxHp) {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(sx - 5, v.y - 17, 10, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx - 5, v.y - 17, Math.round(10 * (v.hp / v.maxHp)), 2);
    }
  });

  // Inimigos Ganancia com sombra
  this.enemies.forEach((e) => {
    const sx = Math.round(e.x - cam);
    if (sx < -30 || sx > W + 30) return;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(sx - 6, e.y - 1, 12, 2);
    const bob = Math.round(Math.sin(tick * 12 + e.id) * 1);
    K8.Sprites.draw(ctx, 'greed_' + e.kind, sx, e.y, e.dir, 1, bob);
    if (e.frozenTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.fillRect(sx - 6, e.y - 14, 12, 14);
    }
    if (e.hp < e.maxHp) {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(sx - 6, e.y - 17, 12, 2);
      ctx.fillStyle = '#d946ef';
      ctx.fillRect(sx - 6, e.y - 17, Math.max(1, Math.round(12 * (e.hp / e.maxHp))), 2);
    }
  });

  // Boss Teste (Comandante Careca de Farda Verde)
  if (this.boss && this.boss.hp > 0) {
    this.boss.render(ctx, this, tick);
  }

  // Projeteis com rastro brilhante (inclui a boneca giratoria do Boss!)
  this.projectiles.forEach((p) => {
    const sx = Math.round(p.x - cam);
    const sy = Math.round(p.y);
    if (sx < -25 || sx > W + 25) return;
    if (p.kind === 'doll') {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(tick * 11);
      K8.Sprites.draw(ctx, 'doll', 0, 6, 1, 1, 0);
      ctx.restore();
    } else if (p.kind === 'arrow' || p.kind === 'bolt') {
      ctx.fillStyle = p.kind === 'bolt' ? '#fb7185' : '#fef08a';
      ctx.fillRect(sx - 4, sy, 8, 1);
      ctx.fillStyle = '#fff';
      ctx.fillRect(p.vx >= 0 ? sx + 2 : sx - 4, sy, 2, 1);
    } else if (p.kind === 'fireball' || p.kind === 'meteor') {
      ctx.fillStyle = 'rgba(251,146,60,0.35)';
      ctx.fillRect(sx - 6, sy - 6, 12, 12);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
    } else if (p.kind === 'arcane') {
      ctx.fillStyle = 'rgba(56,189,248,0.35)';
      ctx.fillRect(sx - 6, sy - 5, 12, 10);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx - 3, sy - 2, 6, 4);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    }
  });

  // Particulas
  this.particles.forEach((pt) => {
    const sx = Math.round(pt.x - cam);
    const sy = Math.round(pt.y);
    ctx.fillStyle = pt.color;
    ctx.fillRect(sx, sy, pt.size, pt.size);
  });

  // Iluminacao noturna sutil com halos quentes nas fogueiras
  if (this.isNight) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fireSpots = [this.base.x];
    this.camps.forEach((c) => fireSpots.push(c.x + 12));
    this.walls.forEach((w) => { if (w.level > 0 && w.hp > 0) fireSpots.push(w.x); });
    fireSpots.forEach((fx) => {
      const lx = Math.round(fx - cam);
      if (lx < -80 || lx > W + 80) return;
      const g = ctx.createRadialGradient(lx, K8.CONFIG.GROUND_Y - 12, 2, lx, K8.CONFIG.GROUND_Y - 12, 58);
      g.addColorStop(0, 'rgba(251, 146, 60, 0.22)');
      g.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(lx - 58, K8.CONFIG.GROUND_Y - 70, 116, 70);
    });
    ctx.restore();
  }
};

// Reflexo na agua (efeito assinatura de Kingdom: New Lands!)
K8.World.prototype.renderWaterReflection = function (ctx, mainCanvas, tick) {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const GY = K8.CONFIG.GROUND_Y;
  const waterH = H - GY;

  const wc = this.waterCtx;
  wc.clearRect(0, 0, W, waterH);
  wc.save();
  wc.translate(0, waterH);
  wc.scale(1, -1);
  wc.drawImage(mainCanvas, 0, GY - waterH, W, waterH, 0, 0, W, waterH);
  wc.restore();

  ctx.fillStyle = this.isNight ? '#081221' : '#123654';
  ctx.fillRect(0, GY, W, waterH);

  ctx.save();
  ctx.globalAlpha = 0.58;
  for (let y = 0; y < waterH; y += 2) {
    const wave = Math.round(Math.sin(tick * 3.5 + y * 0.35) * (1 + y * 0.04));
    ctx.drawImage(this.waterBuf, 0, y, W, 2, wave, GY + y, W, 2);
  }
  ctx.restore();

  // Linha de margem iluminada e brilhos na agua
  ctx.fillStyle = this.isNight ? 'rgba(148,163,184,0.2)' : 'rgba(255,255,255,0.28)';
  ctx.fillRect(0, GY, W, 1);
  for (let i = 0; i < 16; i++) {
    const rx = Math.round(((i * 73 + tick * 12) % W));
    const ry = GY + 4 + (i * 11) % (waterH - 8);
    ctx.fillRect(rx, ry, 8 + (i % 3) * 4, 1);
  }
};
