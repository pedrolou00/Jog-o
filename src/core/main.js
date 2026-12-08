// ============================================================
// CORE: INTEGRADOR PRINCIPAL & LOOP DO JOGO (ORQUESTRADOR)
// ============================================================
window.K8 = window.K8 || {};

K8.Game = (function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const GY = K8.CONFIG.GROUND_Y;
  const UW = W * K8.CONFIG.UI_SCALE;
  const UH = H * K8.CONFIG.UI_SCALE;
  const GAME_ZOOM = 1.25;

  let canvas, ctx;
  let sceneCanvas, sceneCtx;
  let uiCanvas, uiCtx;
  let state = 'title'; // 'title' | 'select' | 'play' | 'pause' | 'victory' | 'gameover'
  let tick = 0;
  let lastTime = 0;
  let victoryRevealUntil = 0;

  let selClassIdx = 0;
  let world = null;
  let player = null;
  let bannerText = '';
  let bannerTimer = 0;
  let bossCutsceneElapsed = -1;
  let bossCutsceneLine = 0;
  let dizzyWarpTimer = 0;
  let marioGame = null;

  const keys = {};
  const input = {
    left: false,
    right: false,
    sprint: false,
    attack: false,
    special: false,
    ultimatePressed: false,
    interactPressed: false,
  };
  let mouseDownLeft = false;
  let mouseDownRight = false;

  function emitEvent(name, payload) {
    if (K8.Events) K8.Events.emit(name, payload);
  }

  function showBanner(txt, dur) {
    bannerText = txt;
    bannerTimer = dur || 3.0;
  }

  function spawnTestBoss(portalOverride) {
    if (state !== 'play' || !world || !player) return;
    if (world.bossArena && !portalOverride) return;
    if (world.boss && world.boss.hp > 0) {
      world.addText(world.boss.x, world.boss.y - 38, 'O CHEFE JÁ ESTÁ EM CAMPO!', '#4ade80');
      return;
    }
    const activePortals = world.portals.filter((pt) => !pt.destroyed);
    const pool = activePortals.length ? activePortals : world.portals;
    const chosenPortal = portalOverride || pool[Math.floor(Math.random() * pool.length)];
    const portalX = chosenPortal ? chosenPortal.x : (player.x > K8.CONFIG.CENTER_X ? 180 : K8.CONFIG.WORLD_WIDTH - 180);
    const towardCenter = portalX < K8.CONFIG.CENTER_X ? 1 : -1;
    const bx = Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, portalX + towardCenter * 38));
    world.boss = new K8.Boss(bx);
    world.boss.dir = towardCenter;
    world.boss.introTimer = world.bossArena ? 0 : 30;
    // Desativa mobs e monstros enquanto o Comandante Careca estiver em campo
    world.enemies = [];
    // Exercito de 15 soldados na frente do Comandante (ele fica atras)
    world.soldiers = [];
    const shooterVariants = ['rifle_1', 'rifle_2', 'sniper', 'rifle_3'];
    const shieldVariants = ['shield_pistol', 'shield_baton', 'shield_advance', 'shield_brace'];
    for (let i = 0; !world.bossArena && i < 7; i++) {
      const sx = bx + towardCenter * (22 + i * 11);
      world.soldiers.push(new K8.Soldier('shooter', shooterVariants[i % shooterVariants.length], sx, towardCenter));
    }
    for (let i = 0; !world.bossArena && i < 8; i++) {
      const sx = bx + towardCenter * (102 + i * 11);
      world.soldiers.push(new K8.Soldier('shield', shieldVariants[i % shieldVariants.length], sx, towardCenter));
    }
    bossCutsceneElapsed = world.bossArena ? -1 : 0;
    bossCutsceneLine = 0;
    world.shake = 0.4;
    K8.Dialogues?.setBossFocus?.(true);
    K8.Audio.play('bossSpawn');
    if (K8.Audio.playBossMusic) K8.Audio.playBossMusic();
    world.spawnParticles(bx, GY - 18, '#4ade80', 22, 110);
    showBanner('COMANDANTE CARECA SURGIU PERTO DO PORTAL!', 3.4);
    emitEvent('boss:spawned', { x: bx });
  }

  function spawnPennywise(position) {
    if (state !== 'play' || !world || !player) return;
    if (world.bossArena && position == null) return;
    if (world.boss && world.boss.hp > 0) {
      world.addText(world.boss.x, world.boss.y - 38, 'JÁ EXISTE UM CHEFE EM CAMPO!', '#ef4444');
      return;
    }
    const spawnSide = player.x > K8.CONFIG.CENTER_X ? -1 : 1;
    const bx = Math.max(140, Math.min(K8.CONFIG.WORLD_WIDTH - 140, position ?? player.x + spawnSide * 170));
    world.enemies = [];
    world.soldiers = [];
    world.boss = new K8.PennywiseBoss(bx);
    world.boss.dir = player.x >= bx ? 1 : -1;
    world.shake = 0.5;
    K8.Audio.unlock();
    K8.Dialogues?.setBossFocus?.(true);
    K8.Audio.play('pennywiseLaugh');
    K8.Audio?.playPennywiseTheme?.();
    world.boss.pendingFirstChase = true;
    world.boss.speakAndWait('spawn', 5.2);
    world.spawnParticles(bx, GY - 18, '#ef4444', 24, 110);
    showBanner('PENNYWISE APARECEU! NÃO DEIXE ELE TE PEGAR!', 3.4);
    emitEvent('boss:spawned', { x: bx, boss: 'pennywise' });
  }

  function startPennywiseDream() {
    dizzyWarpTimer = 2.0;
    showBanner('TUDO ESTÁ GIRANDO...', 2.0);
  }

  function initMarioGame() {
    marioGame = {
      px: 44,
      py: 300,
      vx: 0,
      vy: 0,
      dir: 1,
      onGround: true,
      camX: 0,
      groundY: 300,
      levelW: 1840,
      elapsed: 0,
      voiceStage: 0,
      grounds: [
        [0, 210],
        [278, 490],
        [565, 810],
        [890, 1140],
        [1220, 1460],
        [1535, 1840],
      ],
      platforms: [
        { x: 165, y: 236, w: 64, kind: 'brick' },
        { x: 229, y: 236, w: 18, kind: 'question' },
        { x: 350, y: 218, w: 72, kind: 'brick' },
        { x: 510, y: 242, w: 54, kind: 'moving', baseX: 510, amp: 24, spd: 2.2 },
        { x: 645, y: 214, w: 72, kind: 'brick' },
        { x: 717, y: 214, w: 18, kind: 'question' },
        { x: 830, y: 238, w: 52, kind: 'moving', baseX: 830, amp: 26, spd: 2.6 },
        { x: 960, y: 212, w: 68, kind: 'brick' },
        { x: 1160, y: 238, w: 54, kind: 'moving', baseX: 1160, amp: 28, spd: 2.8 },
        { x: 1300, y: 212, w: 72, kind: 'brick' },
      ],
      pipes: [
        { x: 420, h: 38, piranha: true, phase: 0 },
        { x: 745, h: 48, piranha: false, phase: 0 },
        { x: 1030, h: 44, piranha: true, phase: 1.8 },
        { x: 1385, h: 42, piranha: false, phase: 0 },
      ],
      goombas: [
        { x: 330, minX: 286, maxX: 405, vx: 58, alive: true },
        { x: 620, minX: 575, maxX: 730, vx: -66, alive: true },
        { x: 940, minX: 900, maxX: 1015, vx: 70, alive: true },
        { x: 1090, minX: 1065, maxX: 1130, vx: -62, alive: true },
        { x: 1275, minX: 1230, maxX: 1370, vx: 76, alive: true },
        { x: 1580, minX: 1545, maxX: 1645, vx: -72, alive: true },
      ],
      flagX: 1685,
    };
  }

  function finishMarioGame(won) {
    K8.Audio?.stopMarioMusic?.();
    if (canvas) {
      canvas.style.transform = '';
      canvas.style.filter = '';
    }
    marioGame = null;
    state = 'play';
    if (won) {
      K8.Audio.play('marioWin');
      if (world && world.boss && world.boss.isPennywise) {
        world.boss.enraged = true;
        world.boss.subtitle = 'A Coisa • Fúria Descontrolada';
      }
      showBanner('VOCÊ ESCAPOU DO PESADELO! PENNYWISE ESTÁ FURIOSO!', 3.2);
    } else if (world && world.boss && world.boss.isPennywise) {
      player.hp = 0;
      world.boss.startDevour(player, world);
      showBanner('VOCÊ PERDEU NO PESADELO! PENNYWISE TE DEVOROU!', 3.2);
    } else {
      player.hp = 0;
    }
  }

  function updateMario(dt) {
    const m = marioGame;
    if (!m) return;
    m.elapsed += dt;
    if (m.voiceStage === 0 && m.elapsed >= 1.2) {
      m.voiceStage = 1;
      K8.Dialogues?.playPennywiseVoice?.('mario_1');
    } else if (m.voiceStage === 1 && m.elapsed >= 10.0) {
      m.voiceStage = 2;
      K8.Dialogues?.playPennywiseVoice?.('mario_2');
    }
    let move = 0;
    if (keys['KeyA'] || keys['ArrowLeft']) move -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) move += 1;
    if (move !== 0) m.dir = move;
    m.vx = move * 145;
    m.px = Math.max(16, m.px + m.vx * dt);

    if ((keys['Space'] || keys['KeyW'] || keys['ArrowUp']) && m.onGround) {
      m.vy = -315;
      m.onGround = false;
      K8.Audio.play('marioJump');
    }

    const prevY = m.py;
    m.vy += 680 * dt;
    m.py += m.vy * dt;
    m.onGround = false;

    // Colisao com chao (exceto buracos)
    const onGroundSeg = m.grounds.some(([x0, x1]) => m.px >= x0 && m.px <= x1);
    if (onGroundSeg && prevY <= m.groundY && m.py >= m.groundY && m.vy >= 0) {
      m.py = m.groundY;
      m.vy = 0;
      m.onGround = true;
    }

    // Plataformas (inclui plataformas moveis)
    m.platforms.forEach((p) => {
      if (p.kind === 'moving') {
        const oldX = p.x;
        p.x = p.baseX + Math.sin(tick * p.spd) * p.amp;
        p._dx = p.x - oldX;
      }
      if (m.px >= p.x - 6 && m.px <= p.x + p.w + 6 && prevY <= p.y && m.py >= p.y && m.vy >= 0) {
        m.py = p.y;
        m.vy = 0;
        m.onGround = true;
        if (p._dx) m.px += p._dx;
      }
    });
    for (const pp of m.pipes) {
      const topY = m.groundY - pp.h;
      if (m.px >= pp.x - 4 && m.px <= pp.x + 28 && prevY <= topY && m.py >= topY && m.vy >= 0) {
        m.py = topY;
        m.vy = 0;
        m.onGround = true;
      }
      if (pp.piranha) {
        const pop = Math.max(0, Math.sin(tick * 2.4 + pp.phase));
        if (pop > 0.25 && Math.abs(m.px - (pp.x + 12)) < 11 && m.py > topY - pop * 20 - 4 && m.py <= topY + 6) {
          finishMarioGame(false);
          return;
        }
      }
    }

    // Goombas
    for (const g of m.goombas) {
      if (!g.alive) continue;
      g.x += g.vx * dt;
      if (g.x < g.minX || g.x > g.maxX) g.vx = -g.vx;
      if (Math.abs(m.px - g.x) < 13 && Math.abs(m.py - m.groundY) < 15) {
        if (m.vy > 0 && prevY <= m.groundY - 6) {
          g.alive = false;
          m.vy = -230;
          K8.Audio.play('marioJump');
        } else {
          finishMarioGame(false);
          return;
        }
      }
    }

    m.camX = Math.max(0, Math.min(m.levelW - W, m.px - W * 0.36));

    if (m.px >= m.flagX) {
      finishMarioGame(true);
    } else if (m.py > H + 24) {
      finishMarioGame(false);
    }
  }

  function renderMario() {
    const m = marioGame;
    if (!m) return;
    const cam = m.camX;
    // Ceu azul classico Super Mario Bros
    ctx.fillStyle = '#5c94fc';
    ctx.fillRect(0, 0, W, H);

    // Nuvens estilo Mario com contorno e olhinhos
    for (let i = 0; i < 8; i++) {
      const cx = Math.round(((i * 210 + 40 - cam * 0.35) % (m.levelW + 120)) - 60);
      const cy = 44 + (i % 3) * 24;
      ctx.fillStyle = '#09090b';
      ctx.fillRect(cx - 1, cy - 1, 46, 16);
      ctx.fillRect(cx + 7, cy - 9, 30, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx, cy, 44, 14);
      ctx.fillRect(cx + 8, cy - 8, 28, 10);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(cx + 2, cy + 11, 40, 3);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(cx + 15, cy - 2, 2, 4);
      ctx.fillRect(cx + 25, cy - 2, 2, 4);
    }

    // Colinas verdes com pintinhas escuras estilo Mario
    for (let i = 0; i < 8; i++) {
      const hx = Math.round(i * 250 - cam * 0.55);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(hx - 1, m.groundY - 34, 82, 34);
      ctx.fillRect(hx + 15, m.groundY - 50, 50, 18);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(hx, m.groundY - 33, 80, 33);
      ctx.fillRect(hx + 16, m.groundY - 49, 48, 18);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(hx + 22, m.groundY - 36, 6, 8);
      ctx.fillRect(hx + 48, m.groundY - 24, 6, 8);
    }

    // Chao de tijolos classico Mario
    m.grounds.forEach(([x0, x1]) => {
      const sx = Math.round(x0 - cam);
      const sw = x1 - x0;
      ctx.fillStyle = '#c84c0c';
      ctx.fillRect(sx, m.groundY, sw, H - m.groundY);
      ctx.fillStyle = '#fcbcb0';
      ctx.fillRect(sx, m.groundY, sw, 3);
      ctx.fillStyle = '#09090b';
      for (let gy = m.groundY + 12; gy < H; gy += 14) {
        ctx.fillRect(sx, gy, sw, 2);
      }
      for (let gx = sx; gx < sx + sw; gx += 16) {
        ctx.fillRect(gx, m.groundY + 3, 2, H - m.groundY);
      }
    });

    // Plataformas (Tijolos, Blocos '?' e Moveis)
    m.platforms.forEach((p) => {
      const sx = Math.round(p.x - cam);
      if (p.kind === 'question') {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(sx - 1, p.y - 1, 20, 18);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(sx, p.y, 18, 16);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sx + 1, p.y + 1, 16, 2);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(sx + 6, p.y + 4, 6, 2);
        ctx.fillRect(sx + 10, p.y + 6, 2, 3);
        ctx.fillRect(sx + 8, p.y + 8, 2, 2);
        ctx.fillRect(sx + 8, p.y + 12, 2, 2);
      } else if (p.kind === 'moving') {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(sx - 1, p.y - 1, p.w + 2, 12);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(sx, p.y, p.w, 10);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(sx, p.y, p.w, 3);
      } else {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(sx - 1, p.y - 1, p.w + 2, 16);
        ctx.fillStyle = '#c84c0c';
        ctx.fillRect(sx, p.y, p.w, 14);
        ctx.fillStyle = '#fcbcb0';
        ctx.fillRect(sx + 1, p.y + 1, p.w - 2, 2);
        ctx.fillStyle = '#09090b';
        ctx.fillRect(sx, p.y + 7, p.w, 1);
        for (let bx = sx + 12; bx < sx + p.w - 2; bx += 14) {
          ctx.fillRect(bx, p.y, 1, 14);
        }
      }
    });

    // Canos verdes com sombreamento 3D e Plantas Carnivoras
    m.pipes.forEach((pp) => {
      const sx = Math.round(pp.x - cam);
      const topY = m.groundY - pp.h;
      if (pp.piranha) {
        const pop = Math.max(0, Math.sin(tick * 2.4 + pp.phase));
        if (pop > 0.05) {
          const py = Math.round(topY - pop * 20);
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(sx + 10, py + 8, 4, topY - py);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(sx + 6, py, 12, 10);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx + 8, py + 2, 2, 2);
          ctx.fillRect(sx + 13, py + 3, 2, 2);
          ctx.fillRect(sx + 9, py + 7, 6, 2);
        }
      }
      ctx.fillStyle = '#09090b';
      ctx.fillRect(sx - 1, topY + 8, 26, pp.h - 8);
      ctx.fillRect(sx - 3, topY - 1, 30, 10);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(sx, topY + 8, 24, pp.h - 8);
      ctx.fillRect(sx - 2, topY, 28, 8);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(sx + 3, topY + 9, 4, pp.h - 9);
      ctx.fillRect(sx + 1, topY + 1, 5, 6);
      ctx.fillStyle = '#14532d';
      ctx.fillRect(sx + 18, topY + 9, 5, pp.h - 9);
      ctx.fillRect(sx + 20, topY + 1, 5, 6);
    });

    // Goombas classicos
    m.goombas.forEach((g) => {
      if (!g.alive) return;
      const sx = Math.round(g.x - cam);
      const step = Math.floor(tick * 8) % 2;
      ctx.fillStyle = '#09090b';
      ctx.fillRect(sx - 8, m.groundY - 15, 16, 11);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(sx - 7, m.groundY - 14, 14, 9);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(sx - 4, m.groundY - 6, 8, 4);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(sx - 5 + step * 2, m.groundY - 3, 4, 3);
      ctx.fillRect(sx + 1 - step * 2, m.groundY - 3, 4, 3);
      ctx.fillRect(sx - 4, m.groundY - 11, 2, 3);
      ctx.fillRect(sx + 2, m.groundY - 11, 2, 3);
    });

    // Castelo e Bandeira final estilo Mario
    const fx = Math.round(m.flagX - cam);
    const castleX = fx + 44;
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(castleX, m.groundY - 56, 64, 56);
    ctx.fillRect(castleX + 12, m.groundY - 82, 40, 26);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(castleX + 22, m.groundY - 28, 20, 28);
    for (let b = 0; b < 5; b++) {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(castleX + b * 14, m.groundY - 62, 8, 6);
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(fx, m.groundY - 118, 3, 118);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(fx + 3, m.groundY - 114, 24, 15);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(fx - 2, m.groundY - 122, 7, 6);

    // Heroi no mini-game
    const psx = Math.round(m.px - cam);
    const frame = Math.abs(m.vx) > 5 ? K8.Sprites.walkFrame(tick, 12) : 'idle';
    K8.Sprites.draw(ctx, 'hero_' + player.char.id + '_' + frame, psx, Math.round(m.py), m.dir, 1, 0);

    // HUD do mini-game
    const T = K8.UI.Theme;
    T.box(uiCtx, UW / 2 - 410, 18, 820, 56, 'rgba(9, 13, 28, 0.88)', '#facc15', 8);
    T.text(uiCtx, 'PESADELO DO PENNYWISE — CHEGUE NA BANDEIRA PARA FUGIR!', UW / 2, 43, 18, '#fde047', 'center', '900');
    T.text(uiCtx, '[A/D ou ←/→] Mover   •   [ESPAÇO / W / ↑] Pular   •   Pise nos Goombas e desvie das Plantas!', UW / 2, 63, 13, '#e2e8f0', 'center', '700');
  }

  function startNewGame(classIdxOverride, arenaRegion = null) {
    K8.Audio.setMenuMusicActive(false);
    bossCutsceneElapsed = -1;
    bossCutsceneLine = 0;
    dizzyWarpTimer = 0;
    marioGame = null;
    if (canvas) {
      canvas.style.transform = '';
      canvas.style.filter = '';
    }
    K8.Audio?.stopMarioMusic?.();
    K8.Audio?.stopPennywiseTheme?.();
    K8.Dialogues?.setBossFocus?.(false);
    if (K8.Audio && K8.Audio.stopBossMusic) K8.Audio.stopBossMusic();
    if (typeof classIdxOverride === 'number') selClassIdx = classIdxOverride;
    const classes = K8.CharacterRegistry.getAllClasses();
    const cls = classes[selClassIdx] || classes[0];
    const ch = cls.characters[0];

    world = new K8.World(cls.id);
    player = new K8.Player(cls, ch);
    coopPlayer = null;

    if (!arenaRegion) {
      startCoopPartner(-15);
      world.villagers.push(new K8.Villager('idle', K8.CONFIG.CENTER_X - 24));
      world.villagers.push(new K8.Villager('idle', K8.CONFIG.CENTER_X + 24));
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        world.animals.push(new K8.Animal(i % 3 === 0 ? 'deer' : 'rabbit', K8.CONFIG.CENTER_X + side * (260 + i * 110)));
      }
    }

    state = 'play';
    K8.Audio.unlock();
    K8.Audio.startMusic();
    K8.Audio.setMood('day');
    K8.Audio.play('dawn');
    if (!arenaRegion) showBanner('DIA 1 — ACENDA A FOGUEIRA OU APERTE [B] PARA O BOSS TESTE!', 4.0);
    emitEvent('game:started', { heroId: ch.id, classId: cls.id, day: 1 });
  }

  let selectedRegion = 1;
  let coopPlayer = null;

  function startCoopPartner(offset) {
    const guestHero = K8.Coop.getGuestHero();
    const guestClass = K8.CharacterRegistry.getAllClasses().find(cls => cls.characters[0].id === guestHero);
    if (!guestClass) return;
    coopPlayer = new K8.Player(guestClass, guestClass.characters[0]);
    coopPlayer.x = player.x + offset;
    coopPlayer.dir = player.dir;
    K8.Coop.stage(true);
  }

  function openWorldMap() {
    K8.Coop.stage(false);
    selectedRegion = 1;
    state = 'map';
    K8.Audio.play('select');
  }

  function enterRegion() {
    const region = K8.UI.WorldMap.regions[selectedRegion];
    if (K8.Coop.isHost() && !K8.Coop.getGuestHero()) {
      K8.Coop.showStatus('Aguarde o segundo jogador entrar na sala antes de começar.');
      return;
    }
    if (region.id === 'campaign') {
      startNewGame();
      return;
    }
    startNewGame(undefined, region);
    const west = region.id === 'commander';
    const center = west ? 610 : K8.CONFIG.WORLD_WIDTH - 610;
    const minX = center - 208;
    const maxX = center + 208;
    world.bossArena = { id: region.id, center, minX, maxX, title: region.name };
    world.timeOfDay = west ? 0.53 : 0.75;
    world.isNight = !west;
    K8.Audio.setMood(world.isNight ? 'night' : 'day');
    world.base.x = center;
    world.shrine.x = world.stable.x = world.farm.x = -1000;
    world.camps = [];
    world.stands = [];
    world.walls = [];
    world.towers = [];
    world.portals = [];
    world.trees = world.trees.filter((tree) => !tree.towerSite);
    world.buildingSites = [[center, 215]];
    player.x = west ? maxX - 20 : minX + 20;
    player.dir = west ? -1 : 1;
    world.cameraX = center - W / 2;
    startCoopPartner(west ? 15 : -15);
    if (west) spawnTestBoss({ x: minX - 18 });
    else if (region.id === 'pennywise') spawnPennywise(maxX - 20);
    else {
      const boss = new K8.IsaacNiganBoss(maxX - 20);
      world.boss = boss;
      world.bossArena.gateX = boss.gateX;
      emitEvent('boss:spawned', { x: boss.x, boss: 'isaac' });
      if (K8.Dialogues?.playIsaacIntro) K8.Dialogues.playIsaacIntro(() => boss.finishIntro());
      else boss.finishIntro();
      showBanner('ISAAC NIGAN · [F] PARA PULAR A ENTRADA', 5.5);
      return;
    }
    showBanner('DERROTE O CHEFE · ' + region.name.toUpperCase(), 3.5);
  }

  // Interface publica entregue ao menu do Nicolas (desacoplado da narrativa)
  const menuActions = {
    goToTitle() {
      state = 'title';
      K8.Audio.play('select');
    },
    goToSelect() {
      state = 'select';
      K8.Audio.play('select');
    },
    selectClass(i) {
      selClassIdx = i;
      K8.Audio.play('select');
    },
    selectClassById(id) {
      const classes = K8.CharacterRegistry.getAllClasses();
      const idx = classes.findIndex((c) => c.characters && c.characters[0] && c.characters[0].id === id);
      if (idx >= 0) selClassIdx = idx;
    },
    startGame() {
      openWorldMap();
    },
    openSettings() {
      if (K8.UI && K8.UI.Settings) K8.UI.Settings.toggleOpen();
    },
  };

  function getNearbyPrompt(hero = player) {
    if (!world || !hero || hero.hp <= 0 || world.bossArena) return null;
    const px = hero.x;

    for (const c of world.camps) {
      if (c.available > 0 && Math.abs(px - c.x) < 26) {
        return {
          x: c.x, y: Math.min(GY - 34, K8.constructionTop(19) - 5), cost: 1, label: 'Recrutar Aldeão',
          action: () => {
            c.available--;
            world.villagers.push(new K8.Villager('idle', c.x));
            K8.Audio.play('recruit');
            world.addText(c.x, GY - 24, '+1 ALDEÃO', '#4ade80');
            emitEvent('villager:recruited', { x: c.x });
          },
        };
      }
    }

    if (Math.abs(px - world.base.x) < 30) {
      const tier = K8.BASE_TIERS[world.base.level];
      if (tier.cost > 0) {
        return {
          x: world.base.x, y: Math.min(GY - 40 - world.base.level * 8, K8.constructionTop(world.base.level) - 8), cost: tier.cost,
          label: 'Evoluir: ' + K8.BASE_TIERS[world.base.level + 1].name,
          action: () => {
            world.base.level++;
            const nt = K8.BASE_TIERS[world.base.level];
            world.base.maxHp = nt.maxHp;
            world.base.hp = nt.maxHp;
            K8.Audio.play('build');
            world.spawnParticles(world.base.x, GY - 20, '#facc15', 16, 90);
            showBanner(nt.name.toUpperCase() + ' CONSTRUÍDO!', 2.4);
            emitEvent('base:upgraded', { level: world.base.level, name: nt.name });
          },
        };
      }
    }

    for (const st of world.stands) {
      if (st.reqBase && world.base.level < st.reqBase) continue;
      if (Math.abs(px - st.x) < 22 && st.stock < 4) {
        return {
          x: st.x, y: Math.min(GY - 28, K8.constructionTop(22) - 5), cost: st.cost, label: 'Forjar ' + st.label,
          action: () => {
            st.stock++;
            K8.Audio.play('build');
            world.addText(st.x, GY - 24, '+1 ' + st.label.split(' ')[0], '#fde047');
            emitEvent('stand:bought', { type: st.type });
          },
        };
      }
    }

    for (const wl of world.walls) {
      if (Math.abs(px - wl.x) < 22) {
        const tier = K8.WALL_TIERS[wl.level];
        if (wl.level > 0 && wl.hp < wl.maxHp * 0.85) {
          return {
            x: wl.x, y: Math.min(GY - 38, K8.constructionTop(wl.hp > 0 ? 8 + wl.level : 15) - 15), cost: 2, label: 'Reparar Muralha',
            action: () => {
              wl.hp = wl.maxHp;
              K8.Audio.play('build');
              world.addText(wl.x, GY - 28, 'MURALHA REPARADA!', '#4ade80');
            },
          };
        }
        if (tier.cost > 0 && world.base.level >= tier.reqBase) {
          return {
            x: wl.x, y: Math.min(GY - 36, K8.constructionTop(8 + wl.level) - 8), cost: tier.cost,
            label: 'Erguer ' + K8.WALL_TIERS[wl.level + 1].name,
            action: () => {
              wl.level++;
              const nt = K8.WALL_TIERS[wl.level];
              wl.maxHp = nt.maxHp;
              wl.hp = nt.maxHp;
              K8.Audio.play('build');
              world.spawnParticles(wl.x, GY - 15, '#cbd5e1', 12, 70);
              emitEvent('structure:built', { kind: 'wall', level: wl.level });
            },
          };
        }
      }
    }

    for (const tw of world.towers) {
      if (tw.level === 0 && tw.siteTree?.alive) continue;
      if (Math.abs(px - tw.x) < 22) {
        const tier = K8.TOWER_TIERS[tw.level];
        if (tier.cost > 0 && world.base.level >= tier.reqBase) {
          return {
            x: tw.x, y: Math.min(GY - 50, K8.constructionTop(12 + tw.level) - 9), cost: tier.cost,
            label: (tw.level === 0 ? 'Construir ' : 'Melhorar para ') + K8.TOWER_TIERS[tw.level + 1].name,
            action: () => {
              tw.level++;
              K8.Audio.play('build');
              world.spawnParticles(tw.x, GY - 24, '#fde047', 12, 75);
              emitEvent('structure:built', { kind: 'tower', level: tw.level });
            },
          };
        }
      }
    }

    if (Math.abs(px - world.farm.x) < 24 && world.farm.level < 2 && world.base.level >= 1) {
      const cost = world.farm.level === 0 ? 4 : 7;
      return {
        x: world.farm.x, y: Math.min(GY - 34, K8.constructionTop(5 + world.farm.level) - 5), cost,
        label: world.farm.level === 0 ? 'Construir Fazenda' : 'Melhorar Moinho',
        action: () => {
          world.farm.level++;
          K8.Audio.play('build');
          world.addText(world.farm.x, GY - 28, 'FAZENDA NV.' + world.farm.level, '#4ade80');
        },
      };
    }

    if (!world.stable.unlocked && Math.abs(px - world.stable.x) < 26 && world.base.level >= 1) {
      return {
        x: world.stable.x, y: Math.min(GY - 34, K8.constructionTop(16) - 5), cost: world.stable.cost,
        label: 'Montaria: Cavalo Real',
        action: () => {
          world.stable.unlocked = true;
          hero.mounted = true;
          K8.Audio.play('recruit');
          showBanner('CAVALO REAL DESBLOQUEADO! (+38% VELOCIDADE)', 2.6);
        },
      };
    }

    if (Math.abs(px - world.shrine.x) < 24 && world.shrine.cooldown <= 0 && world.base.level >= 1) {
      return {
        x: world.shrine.x, y: Math.min(GY - 34, K8.constructionTop(18) - 5), cost: world.shrine.cost,
        label: 'Bênção do Santuário (+Dano & Cura)',
        action: () => {
          world.shrine.cooldown = 45;
          world.shrineBuffTimer = 35;
          hero.hp = hero.maxHp;
          K8.Audio.play('special');
          showBanner('BÊNÇÃO REAL ATIVA! (+30% DANO)', 2.4);
        },
      };
    }

    for (const tr of world.trees) {
      if (tr.alive && !tr.marked && Math.abs(px - tr.x) < 18) {
        return {
          x: tr.x, y: GY - tr.h - 10, cost: 1,
          label: tr.towerSite ? 'Marcar Árvore para Torre (+3 Moedas)' : 'Derrubar Árvore (+3 Moedas)',
          action: () => {
            tr.marked = true;
            K8.Audio.play('coinDrop');
          },
        };
      }
    }

    return null;
  }

  function tryInteract(hero) {
    const prompt = getNearbyPrompt(hero);
    if (!prompt) return;
    if (hero.coins >= prompt.cost) {
      hero.coins -= prompt.cost;
      K8.Audio.play('coinDrop');
      prompt.action();
    } else {
      K8.Audio.play('hit');
      world.addText(hero.x, hero.y - 26, 'PRECISA DE ' + prompt.cost + ' MOEDAS!', '#fca5a5');
    }
  }

  function explodeAOE(x, y, radius, dmg) {
    world.shake = 0.25;
    K8.Audio.play('fireball');
    world.spawnParticles(x, y - 4, '#fb923c', 16, 120);
    world.enemies.forEach((e) => {
      if (Math.abs(e.x - x) <= radius) {
        e.hp -= dmg;
        e.vx = (e.x >= x ? 1 : -1) * 90;
        world.addText(e.x, e.y - 16, '-' + dmg, '#fb923c');
      }
    });
    if (world.boss && Math.abs(world.boss.x - x) <= radius + (world.boss.tankMode ? 28 : 14) && world.boss.takeDamage(dmg, world)) {
      world.boss.hitFlash = 0.14;
      world.addText(world.boss.x, world.boss.y - 32, '-' + dmg, '#fb923c');
    }
    world.portals.forEach((pt) => {
      if (!pt.destroyed && Math.abs(pt.x - x) <= radius + 12) {
        world.damagePortal(pt, dmg);
      }
    });
    world.animals.forEach((animal) => {
      if (animal.hp > 0 && Math.abs(animal.x - x) <= radius) animal.hp -= dmg;
    });
  }

  function projectileContact(p, startX, startY, x, bottom, halfWidth, height) {
    let enter = 0;
    let exit = 1;
    for (const [start, end, min, max] of [
      [startX, p.x, x - halfWidth, x + halfWidth],
      [startY, p.y, bottom - height, bottom],
    ]) {
      const travel = end - start;
      if (travel === 0) {
        if (start < min || start > max) return null;
        continue;
      }
      const a = (min - start) / travel;
      const b = (max - start) / travel;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
      if (enter > exit) return null;
    }
    return enter;
  }

  function hitWithProjectile(p, startX, startY) {
    const contacts = [];
    const addTarget = (type, target, halfWidth, height) => {
      const time = projectileContact(p, startX, startY, target.x, (target.y ?? GY) + 2, halfWidth + 2, height + 4);
      if (time !== null) contacts.push({ type, target, time });
    };
    world.enemies.forEach((enemy) => {
      if (enemy.hp <= 0 || p.hitTargets?.has(enemy)) return;
      const { halfWidth, height } = K8.enemyHitbox(enemy);
      addTarget('enemy', enemy, halfWidth, height);
    });
    if (world.boss?.hp > 0) {
      const b = world.boss;
      addTarget('boss', b, b.tankMode ? 28 : 14, b.tankMode ? 49 : 34);
    }
    if (world.soldiers) {
      world.soldiers.forEach((s) => {
        if (s.hp <= 0 || p.hitTargets?.has(s)) return;
        addTarget('soldier', s, 10, 26);
      });
    }
    world.portals.forEach((portal) => {
      if (!portal.destroyed && portal.hp > 0) addTarget('portal', portal, 18, 49);
    });
    world.animals.forEach((animal) => {
      if (animal.hp <= 0) return;
      const large = animal.kind === 'deer';
      const height = world.themeId === 'mago' ? (large ? 24 : 17) : (large ? 17 : 11);
      addTarget('animal', animal, large ? 11 : 8, height);
    });
    if (p.y >= GY) {
      const time = startY >= GY ? 0 : (GY - startY) / (p.y - startY);
      contacts.push({ type: 'ground', time });
    }

    contacts.sort((a, b) => a.time - b.time);
    for (const { type, target, time } of contacts) {
      const x = startX + (p.x - startX) * time;
      const y = type === 'ground' ? GY : startY + (p.y - startY) * time;
      if (p.aoe) {
        explodeAOE(x, y, p.aoe, p.damage);
        return true;
      }
      if (type === 'ground') return true;
      if (type === 'portal') {
        world.damagePortal(target, p.damage);
        return true;
      }
      if (type === 'boss') {
        if (!target.takeDamage(p.damage, world)) return true;
        target.hitFlash = 0.1;
      } else if (type === 'soldier') {
        const dmg = target.kind === 'shield' ? Math.max(1, Math.round(p.damage * 0.7)) : p.damage;
        target.hp -= dmg;
        target.hitFlash = 0.12;
        target.vx = (p.vx >= 0 ? 1 : -1) * 45;
      } else {
        target.hp -= p.damage;
        if (type === 'enemy') target.vx = (p.vx >= 0 ? 1 : -1) * 45;
      }
      world.spawnParticles(x, y, '#fde047', 4, 55);
      world.addText(target.x, target.y - (type === 'boss' ? 32 : 18), '-' + p.damage, '#fca5a5');
      K8.Audio.play('hit');
      if (type !== 'enemy' && type !== 'soldier') return true;
      p.pierce = (p.pierce || 1) - 1;
      if (p.pierce <= 0) return true;
      (p.hitTargets ??= new Set()).add(target);
    }
    return false;
  }

  function updatePlay(dt) {
    if (dizzyWarpTimer > 0) {
      dizzyWarpTimer = Math.max(0, dizzyWarpTimer - dt);
      if (dizzyWarpTimer === 0) {
        if (canvas) {
          canvas.style.transform = '';
          canvas.style.filter = '';
        }
        initMarioGame();
        state = 'mario';
        K8.Audio?.startMarioMusic?.();
        return;
      }
    }
    if (bannerTimer > 0) bannerTimer -= dt;
    if (world.shake > 0) world.shake -= dt;
    if (world.jumpscareTimer > 0) world.jumpscareTimer = Math.max(0, world.jumpscareTimer - dt);
    if (world.shrine.cooldown > 0) world.shrine.cooldown -= dt;
    if (world.shrineBuffTimer > 0) world.shrineBuffTimer -= dt;
    if (K8.Dialogues) K8.Dialogues.update(dt);

    const prevNight = world.isNight;
    if (!world.bossArena) world.timeOfDay += dt / K8.CONFIG.DAY_DURATION;
    if (world.timeOfDay >= 1) {
      world.timeOfDay -= 1;
      world.day++;
      world.isBloodMoon = world.day % 4 === 0;
      K8.Audio.play('dawn');
      K8.Audio.setMood('day');
      showBanner('AMANHECER DO DIA ' + world.day, 2.6);
      emitEvent('day:dawn', { day: world.day, isBloodMoon: world.isBloodMoon });

      const baseInc = K8.BASE_TIERS[world.base.level].income;
      const farmInc = world.farm.level * 4;
      const totalInc = baseInc + farmInc;
      if (totalInc > 0) {
        for (let i = 0; i < totalInc; i++) {
          world.spawnCoin(world.base.x + (Math.random() - 0.5) * 26, GY - 22);
        }
        world.addText(world.base.x, GY - 44, '+' + totalInc + ' MOEDAS (RENDA)', '#fde047');
      }
    }

    world.isNight = world.timeOfDay >= K8.CONFIG.DAY_RATIO;
    if (!prevNight && world.isNight) {
      K8.Audio.play('night');
      K8.Audio.setMood('night');
      showBanner(world.isBloodMoon ? 'LUA DE SANGUE! ONDA FORTE SE APROXIMA!' : 'ANOITECEU! DEFENDA AS MURALHAS!', world.isBloodMoon ? 3.2 : 2.8);
      world.portals.forEach((p) => { p.spawnTimer = 1.0; });
      emitEvent('night:started', { day: world.day, isBloodMoon: world.isBloodMoon });
    }

    const inBossCutscene = bossCutsceneElapsed >= 0 && world.boss && world.boss.hp > 0;
    const activeInput = inBossCutscene
      ? { left: false, right: false, sprint: false, attack: false, special: false, interactPressed: false }
      : input;
    if (player.hp > 0) player.update(dt, activeInput, world);
    const partner = K8.Coop.getGuestHero() && coopPlayer?.hp > 0 ? coopPlayer : null;
    if (partner) {
      const remote = inBossCutscene ? {} : K8.Coop.readInput();
      if (partner.grabbedByBoss) partner.grabEscapeClicks += remote.escapeClicks || 0;
      if (!world.bossArena && player.hp > 0 && !inBossCutscene) {
        // Os dois jogadores compartilham a mesma câmera.
        const maxDistance = W / GAME_ZOOM - 96;
        player.x = Math.max(partner.x - maxDistance, Math.min(partner.x + maxDistance, player.x));
        partner.update(dt, remote, world);
        partner.x = Math.max(player.x - maxDistance, Math.min(player.x + maxDistance, partner.x));
      } else {
        partner.update(dt, remote, world);
      }
      if (remote.interactPressed && !inBossCutscene) tryInteract(partner);
    }

    if (!inBossCutscene && input.interactPressed) {
      tryInteract(player);
      input.interactPressed = false;
    } else if (inBossCutscene) {
      input.interactPressed = false;
    }

    const clampCam = (cx) => Math.max(0, Math.min(K8.CONFIG.WORLD_WIDTH - W, cx));
    const focusX = partner ? (player.hp > 0 ? (player.x + partner.x) / 2 : partner.x) : player.x;
    const playerCam = clampCam((world.bossArena?.center ?? focusX) - W / 2);
    if (inBossCutscene) {
      bossCutsceneElapsed += dt;
      if (bossCutsceneLine === 0 && bossCutsceneElapsed >= 0.3) {
        bossCutsceneLine = 1;
        world.addText(player.x, player.y - 36, 'Que barulho foi esse?!', '#fef08a');
      } else if (bossCutsceneLine === 1 && bossCutsceneElapsed >= 2.9) {
        bossCutsceneLine = 2;
        world.addText(player.x, player.y - 36, 'O que aconteceu?!', '#fef08a');
      } else if (bossCutsceneLine === 2 && bossCutsceneElapsed >= 5.5) {
        bossCutsceneLine = 3;
        world.addText(player.x, player.y - 36, 'Tem alguém vindo do portal...', '#fde047');
      } else if (bossCutsceneLine === 3 && bossCutsceneElapsed >= 14.2) {
        bossCutsceneLine = 4;
        K8.Dialogues?.playCommanderVoice('intro');
        world.addText(world.boss.x, world.boss.y - 46, 'Essa coroa vai ser minha!', '#4ade80');
      }
      const bossCam = clampCam(world.boss.x - W / 2);
      const smooth = (t) => t * t * (3 - 2 * t);
      let targetCam = playerCam;
      if (bossCutsceneElapsed < 8) {
        targetCam = playerCam;
      } else if (bossCutsceneElapsed < 14) {
        const t = smooth(Math.min(1, (bossCutsceneElapsed - 8) / 6));
        targetCam = playerCam + (bossCam - playerCam) * t;
      } else if (bossCutsceneElapsed < 24) {
        targetCam = bossCam;
      } else if (bossCutsceneElapsed < 30) {
        const t = smooth(Math.min(1, (bossCutsceneElapsed - 24) / 6));
        targetCam = bossCam + (playerCam - bossCam) * t;
      } else {
        bossCutsceneElapsed = -1;
        bossCutsceneLine = 0;
        world.boss.introTimer = 0;
        showBanner('A LUTA COMEÇOU! DEFENDA A COROA!', 2.8);
      }
      world.cameraX = targetCam;
    } else {
      bossCutsceneElapsed = -1;
      bossCutsceneLine = 0;
      world.cameraX += (playerCam - world.cameraX) * Math.min(1, dt * 8);
    }

    // Particulas ambientais na fogueira e santuario
    if (!world.bossArena && Math.random() < dt * 8) {
      world.spawnParticles(world.base.x + (Math.random() - 0.5) * 8, GY - 10, Math.random() < 0.5 ? '#fde047' : '#fb923c', 1, 24);
    }
    if (world.shrine.cooldown <= 0 && Math.random() < dt * 4) {
      world.spawnParticles(world.shrine.x + (Math.random() - 0.5) * 14, GY - 22, '#38bdf8', 1, 18);
    }

    // Fisica de queda das arvores derrubadas
    world.trees.forEach((tr) => {
      if (tr.falling) {
        tr.fallVel += dt * 4.5;
        tr.fallAngle += tr.fallDir * tr.fallVel * dt;
        if (Math.abs(tr.fallAngle) >= Math.PI / 2) {
          tr.falling = false;
          tr.alive = false;
          tr.stump = true;
          world.shake = Math.max(world.shake, 0.16);
          K8.Audio.play('build');
          for (let k = 0; k < 3; k++) {
            world.spawnParticles(tr.x + tr.fallDir * (12 + k * 10), GY - 4, k === 0 ? '#78350f' : '#22c55e', 6, 75);
          }
          for (let c = 0; c < 3; c++) {
            world.spawnCoin(tr.x + tr.fallDir * 14, GY - 12);
          }
          world.addText(tr.x, GY - 22, tr.towerSite ? 'LOCAL DA TORRE LIBERADO · +3 MOEDAS' : '+3 MOEDAS', '#fde047');
          emitEvent('tree:chopped', { x: tr.x });
        }
      }
    });

    world.camps.forEach((c) => {
      if (c.available < 2) {
        c.timer -= dt;
        if (c.timer <= 0) {
          c.available++;
          c.timer = 16;
        }
      }
    });

    if (!world.isNight && world.animals.length < 12) {
      world.bushes.forEach((b) => {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.timer = 16 + Math.random() * 14;
          if (Math.random() < 0.55) {
            world.animals.push(new K8.Animal(Math.random() < 0.25 ? 'deer' : 'rabbit', b.x));
          }
        }
      });
    }

    if (world.isNight && !(world.boss && world.boss.hp > 0)) {
      const waveRate = Math.max(1.2, 4.1 - world.day * 0.42) * (world.isBloodMoon ? 0.62 : 1);
      world.portals.forEach((pt) => {
        if (pt.destroyed) return;
        pt.spawnTimer -= dt;
        if (pt.spawnTimer <= 0 && world.enemies.length < 36) {
          pt.spawnTimer = waveRate + Math.random() * 1.1;
          const count = (world.isBloodMoon || world.day >= 3) && Math.random() < 0.45 ? 2 : 1;
          for (let k = 0; k < count; k++) {
            const r = Math.random();
            let kind = 'greedling';
            if ((world.day >= 2 && r > 0.5) || r > 0.78) kind = 'masked';
            if ((world.day >= 3 || world.isBloodMoon) && r > 0.84) kind = 'breeder';
            world.enemies.push(new K8.Enemy(kind, pt.x + k * 8 * -pt.side, pt.side, world.day, false));
          }
        }
      });
    }

    world.portals.forEach((pt) => {
      if (pt.hitFlash > 0) pt.hitFlash -= dt;
      if (pt.hitCool > 0) pt.hitCool = Math.max(0, pt.hitCool - dt);
      if (pt.defendCd > 0) pt.defendCd -= dt;
      if (!pt.destroyed && pt.hp <= 0) {
        pt.destroyed = true;
        pt.destroyedAt = tick;
        K8.Audio.play('victory');
        world.shake = 0.45;
        world.spawnParticles(pt.x, GY - 20, '#e879f9', 30, 140);
        for (let i = 0; i < 10; i++) world.spawnCoin(pt.x, GY - 24);
        showBanner('PORTAL DA GANÂNCIA DESTRUÍDO!', 3.2);
        const destroyedCount = world.portals.filter((p) => p.destroyed).length;
        emitEvent('portal:destroyed', {
          portalId: pt.id,
          destroyedCount,
          remaining: world.portals.length - destroyedCount,
        });
      }
    });

    if (!world.bossArena && world.portals.every((pt) => pt.destroyed)) {
      state = 'victory';
      if (K8.Audio && K8.Audio.stopBossMusic) K8.Audio.stopBossMusic();
      victoryRevealUntil = tick + 2.7;
      emitEvent('game:victory', { day: world.day });
      return;
    }

    if (world.boss) {
      if (world.bossArena?.id === 'isaac' && world.boss.introTimer > 0 && K8.Audio.isMuted()) {
        world.boss.finishIntro();
        K8.Dialogues?.stopIsaacIntro?.();
      }
      world.boss.beginTankPhase(world);
      if (world.boss.hp > 0) {
        const target = partner && (partner.grabbedByBoss || partner.trappedInMouth || partner.eaten ||
          (!player.grabbedByBoss && !player.trappedInMouth && !player.eaten &&
          (player.hp <= 0 || Math.abs(partner.x - world.boss.x) < Math.abs(player.x - world.boss.x)))) ? partner : player;
        world.boss.update(dt, world, target);
        if (world.bossArena) {
          const { minX, maxX } = world.bossArena;
          world.boss.x = Math.max(minX, Math.min(maxX, world.boss.x));
          player.x = Math.max(minX, Math.min(maxX, player.x));
          if (partner) partner.x = Math.max(minX, Math.min(maxX, partner.x));
        }
      } else {
        K8.Audio.play('bossDefeat');
        if (K8.Audio.stopBossMusic) K8.Audio.stopBossMusic();
        if (K8.Audio.stopPennywiseTheme) K8.Audio.stopPennywiseTheme();
        world.shake = 0.5;
        world.spawnParticles(world.boss.x, GY - 16, '#4ade80', 30, 140);
        for (let i = 0; i < 15; i++) world.spawnCoin(world.boss.x, GY - 20);
        showBanner('BOSS TESTE DERROTADO! +15 MOEDAS!', 3.2);
        emitEvent('boss:defeated', { day: world.day, arena: world.bossArena?.id, boss: world.boss.name });
        world.boss = null;
        if (world.bossArena) {
          state = 'victory';
          victoryRevealUntil = tick + 1.4;
          showBanner('CHEFE DERROTADO!', 1.4);
          return;
        }
      }
    }

    if (world.soldiers) {
      for (let i = world.soldiers.length - 1; i >= 0; i--) {
        const s = world.soldiers[i];
        s.update(dt, world, player);
        if (s.hp <= 0) {
          world.spawnParticles(s.x, GY - 12, '#4ade80', 10, 75);
          if (Math.random() < 0.7) world.spawnCoin(s.x, GY - 12);
          world.soldiers.splice(i, 1);
        }
      }
    }

    world.towers.forEach((tw) => {
      if (tw.level <= 0) return;
      tw.cd = (tw.cd || 0) - dt;
      if (tw.cd <= 0) {
        const target = world.enemies.find((e) => Math.abs(e.x - tw.x) < 220) ||
          (world.boss && Math.abs(world.boss.x - tw.x) < 220 ? world.boss : null);
        if (target) {
          tw.cd = tw.level === 1 ? 1.15 : 0.65;
          const dir = target.x >= tw.x ? 1 : -1;
          world.projectiles.push({
            fromPlayer: true,
            kind: 'arrow',
            x: tw.x,
            y: GY - (tw.level === 1 ? 38 : 50),
            vx: dir * 265,
            vy: 15,
            gravity: 35,
            damage: 14,
            pierce: 1,
            life: 0.9,
          });
        }
      }
    });

    world.villagers.forEach((v) => v.update(dt, world));
    world.villagers = world.villagers.filter((v) => v.hp > 0);

    world.animals.forEach((a) => a.update(dt));
    for (let i = world.animals.length - 1; i >= 0; i--) {
      const a = world.animals[i];
      if (a.hp <= 0) {
        const drop = a.kind === 'deer' ? 3 : 1;
        for (let c = 0; c < drop; c++) world.spawnCoin(a.x, GY - 10);
        world.spawnParticles(a.x, GY - 5, '#fef08a', 5, 50);
        world.animals.splice(i, 1);
      }
    }

    world.enemies.forEach(e => {
      const target = !world.bossArena && partner &&
        (player.hp <= 0 || Math.abs(partner.x - e.x) < Math.abs(player.x - e.x)) ? partner : player;
      e.update(dt, world, target);
    });
    for (let i = world.enemies.length - 1; i >= 0; i--) {
      const e = world.enemies[i];
      if (e.hp <= 0) {
        if (!e.fled) {
          world.spawnParticles(e.x, GY - 8, '#c084fc', 8, 75);
          if (e.kind === 'breeder') {
            const side = e.x < K8.CONFIG.CENTER_X ? -1 : 1;
            world.enemies.push(new K8.Enemy('greedling', e.x - 8, side, world.day, e.guardian));
            world.enemies.push(new K8.Enemy('greedling', e.x + 8, side, world.day, e.guardian));
          }
          if (Math.random() < 0.65 || e.kind !== 'greedling') {
            world.spawnCoin(e.x, GY - 12);
          }
        }
        world.enemies.splice(i, 1);
      }
    }

    for (let i = world.projectiles.length - 1; i >= 0; i--) {
      const p = world.projectiles[i];
      const travelTime = Math.min(dt, Math.max(0, p.life));
      p.life -= travelTime;
      if (p.gravity) p.vy += p.gravity * travelTime;

      if (p.homing && (world.enemies.length > 0 || world.boss)) {
        let best = null, bd = 150;
        world.enemies.forEach((e) => {
          const d = Math.hypot(e.x - p.x, (e.y - 8) - p.y);
          if (d < bd) { bd = d; best = e; }
        });
        if (world.boss && world.boss.hp > 0) {
          const d = Math.hypot(world.boss.x - p.x, (world.boss.y - 14) - p.y);
          if (d < bd) best = world.boss;
        }
        if (best) {
          const ang = Math.atan2((best.y - 10) - p.y, best.x - p.x);
          p.vx += Math.cos(ang) * 420 * travelTime;
          p.vy += Math.sin(ang) * 420 * travelTime;
        }
      }

      const startX = p.x;
      const startY = p.y;
      p.x += p.vx * travelTime;
      p.y += p.vy * travelTime;

      let remove = p.life <= 0;

      if (!p.fromPlayer) {
        if (p.kind === 'bullet') {
          const hitWall = world.walls.find((w) => w.level > 0 && w.hp > 0 && Math.abs(w.x - p.x) < 10);
          if (hitWall) {
            hitWall.hp = Math.max(0, hitWall.hp - p.damage);
            world.spawnParticles(hitWall.x, p.y, '#a8a29e', 4, 50);
            if (hitWall.hp <= 0) {
              K8.Audio.play('build');
              world.addText(hitWall.x, GY - 24, 'MURALHA CAIU!', '#ef4444');
            }
            remove = true;
          } else {
            const hitVil = world.villagers.find((v) => v.hp > 0 && Math.abs(v.x - p.x) < 8);
            if (hitVil) {
              hitVil.hp -= p.damage;
              world.spawnParticles(hitVil.x, p.y, '#fca5a5', 4, 45);
              remove = true;
            }
          }
        }
        const defender = !remove && [player, partner].find((hero) => hero?.hp > 0 &&
          projectileContact(p, startX, startY, hero.x, hero.y + 4, 13, 32) !== null);
        if (defender) {
          if (p.kind === 'doll' && world.boss && !p.isRain) world.boss.dollMisses = 0;
          if (defender.shieldTimer > 0) {
            K8.Audio.play('hammer');
            world.addText(defender.x, defender.y - 28, p.kind === 'tankShell' ? 'DISPARO BLOQUEADO!' : 'BONECA BLOQUEADA!', '#38bdf8');
          } else if (defender.invuln <= 0) {
            defender.hp -= p.damage;
            defender.invuln = 0.65;
            world.shake = 0.25;
            K8.Audio.play(p.kind === 'balloon' ? 'balloonPop' : 'playerHit');
            world.addText(defender.x, defender.y - 26, '-' + p.damage + ' VIDA', '#f472b6');
          }
          world.spawnParticles(p.x, p.y, p.kind === 'tankShell' ? '#fb923c' : (p.kind === 'balloon' ? '#ef4444' : '#ec4899'), 10, 90);
          remove = true;
        } else if (p.y >= GY - 2 || remove) {
          if (p.kind === 'doll' && world.boss && !p.isRain) {
            world.boss.dollMisses = (world.boss.dollMisses || 0) + 1;
          }
          if (p.kind === 'balloon') K8.Audio.play('balloonPop');
          world.spawnParticles(p.x, GY - 4, p.kind === 'tankShell' ? '#fb923c' : (p.kind === 'balloon' ? '#ef4444' : '#f472b6'), 8, 70);
          remove = true;
        }
      } else {
        remove = (travelTime > 0 && hitWithProjectile(p, startX, startY)) || remove;
      }

      if (remove) world.projectiles.splice(i, 1);
    }

    if (world.coinPickups.length) {
      world.coinPickups = world.coinPickups.filter((coin) => tick - coin.tick < 0.63);
    }
    for (let i = world.coins.length - 1; i >= 0; i--) {
      const c = world.coins[i];
      c.age += dt;
      c.vy += K8.CONFIG.GRAVITY * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.y >= GY - 2) {
        c.y = GY - 2;
        c.vy = -c.vy * 0.35;
        c.vx *= 0.7;
        if (Math.abs(c.vy) < 15) c.vy = 0;
      }
      if (c.age <= c.pickupDelay) continue;
      const hostDistance = player.hp > 0 ? Math.abs(c.x - player.x) : Infinity;
      const guestDistance = partner?.hp > 0 ? Math.abs(c.x - partner.x) : Infinity;
      if (Math.min(hostDistance, guestDistance) < 18) {
        const collector = guestDistance < hostDistance ? partner : player;
        collector.coins++;
        K8.Audio.play('coin');
        world.coinPickups.push({ x: c.x, y: c.y - 4, tick });
        world.coins.splice(i, 1);
      }
    }

    updateParticles(dt);

    for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
      const ft = world.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 18 * dt;
      if (ft.life <= 0) world.floatingTexts.splice(i, 1);
    }

    if (player.hp <= 0 && !partner) {
      if (world.boss && world.boss.isPennywise) {
        if (!player.eaten) {
          world.boss.startDevour(player, world);
        }
        if (world.boss.devourTimer > 0) return;
      }
      state = 'gameover';
      if (K8.Audio && K8.Audio.stopBossMusic) K8.Audio.stopBossMusic();
      if (K8.Audio && K8.Audio.stopPennywiseTheme) K8.Audio.stopPennywiseTheme();
      K8.Audio.play('gameover');
      emitEvent('game:gameover', { day: world.day });
    }
  }

  function updateParticles(dt) {
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const pt = world.particles[i];
      pt.life -= dt;
      pt.vy += 220 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) world.particles.splice(i, 1);
    }
  }

  function renderPlay() {
    if (canvas) {
      if (dizzyWarpTimer > 0) {
        const w = Math.sin(tick * 16) * 5;
        const s = 1.04 + Math.sin(tick * 12) * 0.04;
        const h = Math.round((tick * 180) % 360);
        canvas.style.transform = `skewX(${w.toFixed(2)}deg) scale(${s.toFixed(3)})`;
        canvas.style.filter = `hue-rotate(${h}deg) blur(1px)`;
      } else {
        canvas.style.transform = '';
        canvas.style.filter = '';
      }
    }
    sceneCtx.save();
    if (world.shake > 0) {
      sceneCtx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
    }
    world.renderBackground(sceneCtx, tick);
    world.renderStructures(sceneCtx, tick);
    world.renderEntitiesAndEffects(sceneCtx, tick);
    if (player.hp > 0 || player.eaten) player.render(sceneCtx, world, tick);
    if (K8.Coop.getGuestHero() && coopPlayer?.hp > 0) coopPlayer.render(sceneCtx, world, tick);
    sceneCtx.restore();

    world.renderWaterReflection(sceneCtx, sceneCanvas, tick);
    const viewWidth = W / GAME_ZOOM;
    const viewHeight = H / GAME_ZOOM;
    const x = (W - viewWidth) / 2;
    const y = Math.max(0, Math.min(H - viewHeight, GY - H * 0.81 / GAME_ZOOM));
    const scale = K8.CONFIG.UI_SCALE;
    ctx.drawImage(sceneCanvas, x * scale, y * scale, viewWidth * scale, viewHeight * scale, 0, 0, W, H);
    K8.UI.HUD.renderWorldOverlays(uiCtx, world, player, getNearbyPrompt(), bannerText, bannerTimer, { x, y, zoom: GAME_ZOOM }, tick);
    if (K8.Coop.getGuestHero() && coopPlayer) {
      const T = K8.UI.Theme;
      const guestPrompt = getNearbyPrompt(coopPlayer);
      T.box(uiCtx, 14, 105, guestPrompt ? 322 : 220, guestPrompt ? 69 : 47, 'rgba(9,9,11,.85)', '#38bdf8', 5);
      T.text(uiCtx, 'P2 · ' + coopPlayer.char.name + ' · ' + Math.max(0, Math.ceil(coopPlayer.hp)) + ' PV',
        24, 124, 13, '#d1edfb', 'left', '800');
      const label = coopPlayer.grabbedByBoss ? 'P2: clique rápido para escapar'
        : 'Q ' + (coopPlayer.specCd > 0 ? Math.ceil(coopPlayer.specCd) + 's' : 'pronto') +
          '   ·   R ' + (coopPlayer.ultCd > 0 ? Math.ceil(coopPlayer.ultCd) + 's' : 'pronto') +
          (world.bossArena ? '' : '   ·   ' + coopPlayer.coins + ' moedas');
      T.text(uiCtx, label, 24, 143, 12, '#a6c0ce', 'left', '700');
      if (guestPrompt) {
        const affordable = coopPlayer.coins >= guestPrompt.cost;
        T.text(uiCtx, '[E] ' + guestPrompt.label + ' · ' + guestPrompt.cost, 24, 162, 12,
          affordable ? '#fde047' : '#fca5a5', 'left', '700');
      }
    }
    if (state === 'pause') K8.UI.Menu.renderPause(uiCtx);
  }

  function loop(ts) {
    if (K8.Coop.isGuest()) {
      K8.Audio.setMenuMusicActive(false);
      K8.Coop.renderGuest(ctx, uiCtx);
      lastTime = ts;
      requestAnimationFrame(loop);
      return;
    }
    K8.Audio.setMenuMusicActive(state === 'title' || state === 'select' || state === 'map');
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    tick += dt;

    input.left = !!(keys['KeyA'] || keys['ArrowLeft']);
    input.right = !!(keys['KeyD'] || keys['ArrowRight']);
    input.sprint = !!(keys['ShiftLeft'] || keys['ShiftRight']);
    input.attack = !!(keys['Space'] || keys['KeyJ'] || mouseDownLeft);
    input.special = !!(keys['KeyQ'] || mouseDownRight);

    const settingsOpen = K8.UI && K8.UI.Settings && K8.UI.Settings.isOpen();
    if (state === 'play' && !settingsOpen) updatePlay(dt);
    else if (state === 'mario' && !settingsOpen) updateMario(dt);
    input.ultimatePressed = false;
    if (state === 'play' && !settingsOpen) K8.Audio.updateWildlife(dt, world, player.x);
    else K8.Audio.stopWildlife();

    uiCtx.clearRect(0, 0, UW, UH);

    const classes = K8.CharacterRegistry.getAllClasses();
    if (state === 'title') K8.UI.Menu.renderTitle(ctx, uiCtx, tick, classes);
    else if (state === 'select') K8.UI.Menu.renderSelect(ctx, uiCtx, tick, classes, selClassIdx);
    else if (state === 'map') K8.UI.WorldMap.render(uiCtx, tick, selectedRegion, (classes[selClassIdx] || classes[0]).characters[0]);
    else if (state === 'mario') renderMario();
    else if (state === 'play' || state === 'pause') renderPlay();
    else if (state === 'victory') {
      if (tick < victoryRevealUntil) {
        world.shake = Math.max(0, world.shake - dt);
        updateParticles(dt);
        renderPlay();
      } else {
        K8.UI.Menu.renderEnd(uiCtx, true, world, player);
      }
    }
    else if (state === 'gameover') K8.UI.Menu.renderEnd(uiCtx, false, world, player);

    if (K8.UI && K8.UI.Settings) K8.UI.Settings.render(uiCtx, UW, UH);
    K8.Coop.publish(canvas, uiCanvas, ts);

    requestAnimationFrame(loop);
  }

  function init() {
    canvas = document.getElementById('gameCanvas');
    canvas.width = UW;
    canvas.height = UH;
    ctx = canvas.getContext('2d');
    ctx.setTransform(K8.CONFIG.UI_SCALE, 0, 0, K8.CONFIG.UI_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;

    sceneCanvas = document.createElement('canvas');
    sceneCanvas.width = UW;
    sceneCanvas.height = UH;
    sceneCtx = sceneCanvas.getContext('2d');
    sceneCtx.setTransform(K8.CONFIG.UI_SCALE, 0, 0, K8.CONFIG.UI_SCALE, 0, 0);
    sceneCtx.imageSmoothingEnabled = false;

    uiCanvas = document.getElementById('uiCanvas');
    uiCanvas.width = UW;
    uiCanvas.height = UH;
    uiCtx = uiCanvas.getContext('2d');

    K8.CharacterRegistry.init();
    K8.Coop.init();
    K8.Sprites.init();
    if (K8.Quests && K8.Quests.init) K8.Quests.init();
    if (K8.Story && K8.Story.init) K8.Story.init();
    K8.Audio.setMenuMusicActive(true);
    window.addEventListener('pointerup', K8.Audio.unlock, { once: true });

    window.addEventListener('keydown', (e) => {
      if (K8.Coop.isGuest() || document.getElementById('coopDialog').open) return;
      keys[e.code] = true;
      K8.Audio.unlock();

      if (e.code === 'KeyM') {
        K8.Audio.toggleMute();
        if (K8.UI && K8.UI.Settings) K8.UI.Settings.syncButtons();
      }
      if (e.code === 'KeyO') {
        if (K8.UI && K8.UI.Settings) K8.UI.Settings.toggleOpen();
        return;
      }
      if (K8.UI && K8.UI.Settings && K8.UI.Settings.isOpen()) {
        if (e.code === 'Escape') K8.UI.Settings.setOpen(false);
        return;
      }

      if (state === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') menuActions.goToSelect();
        return;
      }

      if (state === 'select') {
        const classes = K8.CharacterRegistry.getAllClasses();
        if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          menuActions.selectClass((selClassIdx + 1) % classes.length);
        } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          menuActions.selectClass((selClassIdx + classes.length - 1) % classes.length);
        } else if (/^Digit[1-9]$/.test(e.code)) {
          const index = Number(e.code.slice(5)) - 1;
          if (index < classes.length) menuActions.selectClass(index);
        } else if (e.code === 'Enter' || e.code === 'Space') {
          if (!e.repeat) openWorldMap();
        }
        return;
      }

      if (state === 'map') {
        const count = K8.UI.WorldMap.regions.length;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') selectedRegion = (selectedRegion + count - 1) % count;
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') selectedRegion = (selectedRegion + 1) % count;
        else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) enterRegion();
        else if (e.code === 'Escape') state = 'select';
        return;
      }

      if (state === 'play') {
        if (e.code === 'KeyE' || e.code === 'KeyS' || e.code === 'ArrowDown') {
          input.interactPressed = true;
        } else if (e.code === 'KeyF' && K8.Dialogues) {
          if (world.bossArena?.id === 'isaac' && world.boss?.introTimer > 0) {
            world.boss.finishIntro();
            K8.Dialogues.stopIsaacIntro();
          } else {
            K8.Dialogues.advance();
          }
        } else if (e.code === 'KeyB' && !world.bossArena) {
          spawnTestBoss();
        } else if (e.code === 'KeyP' && !world.bossArena) {
          spawnPennywise();
        } else if (e.code === 'KeyR' && !e.repeat) {
          input.ultimatePressed = true;
        } else if (e.code === 'Escape') {
          state = 'pause';
        }
      } else if (state === 'pause') {
        if (e.code === 'Escape') state = 'play';
        else if (e.code === 'KeyR') {
          K8.Coop.stage(false);
          state = 'select';
        }
      } else if (state === 'victory' || state === 'gameover') {
        if ((e.code === 'Enter' || e.code === 'KeyR') && !e.repeat) {
          if (world?.bossArena) openWorldMap();
          else {
            K8.Coop.stage(false);
            state = 'select';
          }
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });

    canvas.addEventListener('mousedown', (e) => {
      if (K8.Coop.isGuest()) return;
      K8.Audio.unlock();
      const rect = canvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * UW;
      const my = ((e.clientY - rect.top) / rect.height) * UH;

      if (K8.UI && K8.UI.Settings && K8.UI.Settings.isOpen()) {
        K8.UI.Settings.handleClick(mx, my, UW, UH);
        return;
      }

      const classes = K8.CharacterRegistry.getAllClasses();
      if (state === 'title') {
        K8.UI.Menu.handleTitleClick(mx, my, menuActions);
        return;
      }
      if (state === 'select') {
        K8.UI.Menu.handleSelectClick(mx, my, classes, menuActions);
        return;
      }
      if (state === 'map') {
        if (e.button !== 0) return;
        const target = K8.UI.WorldMap.hitTest(mx, my);
        if (target === 'back') state = 'select';
        else if (target === 'enter') enterRegion();
        else if (typeof target === 'number') selectedRegion = target;
        return;
      }
      if (state === 'play') {
        if (e.button === 0 && player && player.grabbedByBoss) {
          player.grabEscapeClicks = (player.grabEscapeClicks || 0) + 1;
          world.spawnParticles(player.x, player.y - 10, '#fef08a', 4, 65);
          return;
        }
        if (e.button === 0) mouseDownLeft = true;
        if (e.button === 2) mouseDownRight = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) mouseDownLeft = false;
      if (e.button === 2) mouseDownRight = false;
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    requestAnimationFrame(loop);
  }

  return { init, spawnTestBoss, spawnPennywise, startPennywiseDream, startNewGame };
})();

window.addEventListener('DOMContentLoaded', () => {
  K8.Game.init();
});
