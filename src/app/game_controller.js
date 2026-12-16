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
  let playerCanvas, playerCtx;
  let playerLayerWidth = UW;
  let uiCanvas, uiCtx;
  let state = 'mode-select'; // 'mode-select' | 'title' | 'departure' | 'map' | 'play' | 'pause' | 'victory' | 'gameover'
  let tick = 0;
  let lastTime = 0;
  let victoryRevealUntil = 0;

  let selClassIdx = 0;
  let modeSelection = 0;
  let onlineActionSelection = 0;
  let onlineRoomSelection = 0;
  let onlineJoinSelection = 0;
  let pauseSelection = 0;
  let campaignSelection = 0;
  let onlineNoticeTimer = 0;
  let onlineRoomNoticeTimer = 0;
  let onlineJoinNoticeTimer = 0;
  let campaignNoticeTimer = 0;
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

  function startPennywiseDream() {
    dizzyWarpTimer = 2.0;
    showBanner('TUDO ESTÁ GIRANDO...', 2.0);
  }

  function initMarioGame() {
    marioGame = {
      px: 130,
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
      party: (world?.scenario?.companions || [])
        .filter((member) => member && member.hp > 0)
        .map((member, index) => ({
          member,
          px: 32 + index * 28,
          py: 300,
          vx: 0,
          vy: 0,
          dir: 1,
          onGround: true,
          jumpCooldown: 0.28 + index * 0.16,
          damageCooldown: 0,
          active: true,
        })),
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
    const scenarioHandled = world?.scenario?.onMiniGameResult?.({
      won, world, player, audio: K8.Audio, showBanner,
    }) === true;
    if (scenarioHandled) return;

    if (won) {
      K8.Audio.play('marioWin');
      showBanner('VOCÊ COMPLETOU O DESAFIO!', 3.2);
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
    if (keys[K8.UI.Settings.getKey('left')] || keys['ArrowLeft']) move -= 1;
    if (keys[K8.UI.Settings.getKey('right')] || keys['ArrowRight']) move += 1;
    if (move !== 0) m.dir = move;
    m.vx = move * 145;
    m.px = Math.max(16, m.px + m.vx * dt);

    if ((keys[K8.UI.Settings.getKey('jump')] || keys['ArrowUp']) && m.onGround) {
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

    // Cada aliado atravessa a ilusão com sua própria física e decisões de salto.
    m.party.forEach((follower) => updateMarioPartyMember(follower, dt, m));

    m.camX = Math.max(0, Math.min(m.levelW - W, m.px - W * 0.36));

    if (m.px >= m.flagX) {
      finishMarioGame(true);
    } else if (m.py > H + 24) {
      finishMarioGame(false);
    }
  }

  function hurtMarioPartyMember(follower, damage, knockback = -70) {
    if (!follower?.active || follower.damageCooldown > 0) return;
    follower.damageCooldown = 0.85;
    follower.member.hp = Math.max(0, follower.member.hp - damage);
    follower.vx = knockback;
    if (follower.member.hp <= 0) {
      follower.active = false;
      follower.vx = 0;
      follower.member.defeatAt = tick;
    }
  }

  function updateMarioPartyMember(follower, dt, m) {
    if (!follower.active || follower.member.hp <= 0) return;
    follower.damageCooldown = Math.max(0, follower.damageCooldown - dt);
    follower.jumpCooldown = Math.max(0, follower.jumpCooldown - dt);

    const speed = 112 + follower.member.partyIndex * 7;
    const groundIndex = m.grounds.findIndex(([left, right]) => follower.px >= left && follower.px <= right);
    const groundEdge = groundIndex >= 0 && groundIndex < m.grounds.length - 1
      ? m.grounds[groundIndex][1]
      : Infinity;
    const gapAhead = groundEdge - follower.px <= 54;
    const pipeAhead = m.pipes.some((pipe) => pipe.x + 28 >= follower.px && pipe.x - follower.px <= 50);
    const goombaAhead = m.goombas.some((goomba) => goomba.alive && goomba.x >= follower.px - 12 && goomba.x - follower.px <= 48);
    const shouldJump = gapAhead || pipeAhead || goombaAhead;

    follower.dir = 1;
    follower.vx = Math.min(speed, Math.max(0, follower.vx + speed * dt * 8));
    if (follower.onGround && shouldJump && follower.jumpCooldown <= 0) {
      follower.vy = -315;
      follower.onGround = false;
      follower.jumpCooldown = 0.62 + follower.member.partyIndex * 0.08;
    }

    const prevY = follower.py;
    follower.px = Math.min(m.flagX, follower.px + follower.vx * dt);
    follower.vy += 680 * dt;
    follower.py += follower.vy * dt;
    follower.onGround = false;

    if (m.grounds.some(([left, right]) => follower.px >= left && follower.px <= right) &&
        prevY <= m.groundY && follower.py >= m.groundY && follower.vy >= 0) {
      follower.py = m.groundY;
      follower.vy = 0;
      follower.onGround = true;
    }
    m.platforms.forEach((platform) => {
      if (follower.px >= platform.x - 6 && follower.px <= platform.x + platform.w + 6 &&
          prevY <= platform.y && follower.py >= platform.y && follower.vy >= 0) {
        follower.py = platform.y;
        follower.vy = 0;
        follower.onGround = true;
      }
    });
    m.pipes.forEach((pipe) => {
      const topY = m.groundY - pipe.h;
      if (follower.px >= pipe.x - 4 && follower.px <= pipe.x + 28 &&
          prevY <= topY && follower.py >= topY && follower.vy >= 0) {
        follower.py = topY;
        follower.vy = 0;
        follower.onGround = true;
      }
      if (pipe.piranha) {
        const pop = Math.max(0, Math.sin(tick * 2.4 + pipe.phase));
        if (pop > 0.25 && Math.abs(follower.px - (pipe.x + 12)) < 15 &&
            follower.py > topY - pop * 20 - 4 && follower.py <= topY + 6) {
          hurtMarioPartyMember(follower, 18);
        }
      }
    });

    m.goombas.forEach((goomba) => {
      if (!goomba.alive || Math.abs(follower.px - goomba.x) >= 14 ||
          Math.abs(follower.py - m.groundY) >= 20 || follower.damageCooldown > 0) return;
      if (follower.vy > 0 && prevY <= m.groundY - 6) {
        goomba.alive = false;
        follower.vy = -230;
        follower.onGround = false;
        follower.jumpCooldown = 0.4;
        K8.Audio.play('marioJump');
      } else {
        hurtMarioPartyMember(follower, 14);
      }
    });

    if (follower.py > H + 24) {
      follower.member.hp = 0;
      follower.active = false;
      follower.member.defeatAt = tick;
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
    K8.Sprites.draw(ctx, 'nomad_' + player.char.id + '_' + frame, psx, Math.round(m.py), m.dir, 1, 0);
    m.party.forEach((follower) => {
      const member = follower.member;
      if (!follower.active || !member || member.hp <= 0) return;
      const followerFrame = Math.abs(follower.vx) > 5 ? K8.Sprites.walkFrame(tick, 12, member.partyIndex || 0) : 'idle';
      const followerX = Math.round(follower.px - cam);
      const followerY = Math.round(follower.py);
      K8.Sprites.draw(ctx, 'nomad_' + member.char.id + '_' + followerFrame,
        followerX, followerY, follower.dir, 0.82, 0);
      if (member.hp < member.maxHp) {
        const healthRatio = Math.max(0, member.hp / member.maxHp);
        ctx.fillStyle = 'rgba(12, 10, 10, 0.82)';
        ctx.fillRect(followerX - 9, followerY - 34, 18, 3);
        ctx.fillStyle = healthRatio > 0.35 ? '#4ade80' : '#ef4444';
        ctx.fillRect(followerX - 8, followerY - 33, Math.round(16 * healthRatio), 1);
      }
    });

    // HUD do mini-game
    const T = K8.UI.Theme;
    T.box(uiCtx, UW / 2 - 410, 18, 820, 56, 'rgba(9, 13, 28, 0.88)', '#facc15', 8);
    T.text(uiCtx, 'PESADELO DO PENNYWISE — CHEGUE NA BANDEIRA PARA FUGIR!', UW / 2, 43, 18, '#fde047', 'center', '900');
    T.text(uiCtx, '[A/D ou ←/→] Mover   •   [ESPAÇO / W / ↑] Pular   •   Pise nos Goombas e desvie das Plantas!', UW / 2, 63, 13, '#e2e8f0', 'center', '700');
  }

  function startNewGame(classIdxOverride, arenaRegion = null, worldWidth, keepScenarioMusic = false) {
    world?.scenario?.leave?.({ world, player, audio: K8.Audio });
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
    if (!keepScenarioMusic) K8.Audio?.stopScenarioMusic?.();
    K8.Audio?.stopPennywiseTheme?.();
    K8.Dialogues?.setBossFocus?.(false);
    if (K8.Audio && K8.Audio.stopBossMusic) K8.Audio.stopBossMusic();
    if (typeof classIdxOverride === 'number') selClassIdx = classIdxOverride;
    const classes = K8.CharacterRegistry.getAllClasses();
    const hero = (classes[selClassIdx] || classes[0]).characters[0];
    const cls = K8.CharacterRegistry.getNomadClass();
    const ch = K8.CharacterRegistry.withLoadout(hero, cls);

    world = new K8.World(undefined, worldWidth);
    player = new K8.Player(cls, ch);
    world.equipmentX = player.x;

    if (!arenaRegion) {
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
    if (!arenaRegion) showBanner('[E] PARA ESCOLHER EQUIPAMENTO OU SIGA COMO NÔMADE', 4.0);
    const heroDialogue = K8.Scenarios?.get(arenaRegion?.id)?.heroDialogue !== false;
    emitEvent('game:started', { heroId: ch.id, classId: cls.id, day: 1, heroDialogue });
  }

  let selectedRegion = 0;
  let departureElapsed = 0;

  function startDeparture() {
    departureElapsed = 0;
    state = 'departure';
    K8.Audio.play('select');
  }

  function confirmModeSelection(index) {
    modeSelection = index;
    K8.Audio.play('select');
    if (index === 0) {
      onlineNoticeTimer = 0;
      campaignSelection = 0;
      campaignNoticeTimer = 0;
      state = 'campaign-menu';
    } else {
      onlineNoticeTimer = 0;
      onlineActionSelection = 0;
      state = 'online-menu';
    }
  }

  function confirmOnlineAction(index) {
    onlineActionSelection = index;
    K8.Audio.play('select');
    if (index === 0) {
      onlineRoomSelection = 0;
      onlineRoomNoticeTimer = 0;
      state = 'online-room';
    } else {
      onlineJoinSelection = 0;
      onlineJoinNoticeTimer = 0;
      state = 'online-join';
    }
  }

  function confirmOnlineJoinAction(index) {
    onlineJoinSelection = index;
    K8.Audio.play('select');
    if (index === 1) {
      onlineJoinNoticeTimer = 0;
      state = 'online-menu';
    } else {
      onlineJoinNoticeTimer = 3.6;
    }
  }

  function confirmOnlineRoomAction(index) {
    onlineRoomSelection = index;
    K8.Audio.play('select');
    if (index === 1) {
      onlineRoomNoticeTimer = 0;
      state = 'online-menu';
    } else {
      onlineRoomNoticeTimer = 3.6;
    }
  }

  function confirmPauseAction(index) {
    K8.Audio.play('select');
    if (index === 0) state = 'play';
    else if (index === 1) openWorldMap();
    else if (index === 2) K8.UI.Settings.setOpen(true);
    else if (index === 3) {
      world?.scenario?.leave?.({ world, player, audio: K8.Audio });
      K8.Audio.stopBossMusic?.();
      K8.Audio.stopScenarioMusic?.();
      K8.Audio.stopPennywiseTheme?.();
      K8.Audio.stopMarioMusic?.();
      K8.Dialogues?.stopIsaacIntro?.();
      state = 'title';
    }
  }

  function confirmCampaignAction(key) {
    K8.Audio.play('select');
    if (key === 'new') {
      campaignNoticeTimer = 0;
      state = 'title';
    } else if (key === 'back') {
      campaignNoticeTimer = 0;
      state = 'mode-select';
    } else {
      campaignNoticeTimer = 3.8;
    }
  }

  function openWorldMap(resetSelection = false) {
    if (resetSelection) selectedRegion = 0;
    else {
      world?.scenario?.leave?.({ world, player, audio: K8.Audio });
      K8.Audio.stopBossMusic?.();
      K8.Audio.stopScenarioMusic?.();
      K8.Audio.stopPennywiseTheme?.();
      K8.Dialogues?.stopIsaacIntro?.();
    }
    state = 'map';
    K8.Audio.play('select');
  }

  function enterRegion(entry, restarting = false) {
    const region = K8.UI.WorldMap.regions[selectedRegion];
    if (region.pending) return;
    const scenario = K8.Scenarios?.get(region.id) || null;
    const keepMusic = restarting && world?.regionId === region.id && scenario?.keepMusicOnRetry;
    startNewGame(undefined, (region.boss || scenario?.standalone) ? region : null, scenario?.worldWidth, keepMusic);
    world.regionId = region.id;
    world.scenario = scenario;
    if (scenario) {
      scenario.enter?.({
        region, world, player, audio: K8.Audio, dialogues: K8.Dialogues,
        showBanner, emitEvent, viewWidth: W, entry,
      });
    }
    K8.Scenarios.restorePlayerProgress({ region, player });
  }

  async function continueRegion(scenario) {
    const selection = selectedRegion;
    const classes = K8.CharacterRegistry.getAllClasses();
    const hero = (classes[selClassIdx] || classes[0]).characters[0];
    const entry = await scenario.loadEntry(hero.id);
    if (state === 'map' && selectedRegion === selection) enterRegion(entry);
  }

  // Interface publica entregue ao menu do Nicolas (desacoplado da narrativa)
  const menuActions = {
    chooseHero(index) {
      selClassIdx = index;
      startDeparture();
    },
    openSettings() {
      if (K8.UI && K8.UI.Settings) K8.UI.Settings.toggleOpen();
    },
  };

  function getNearbyPrompt() {
    if (!world || !player) return null;
    if (world.scenario?.getInteractionPrompt) {
      return world.scenario.getInteractionPrompt({ world, player, showBanner, audio: K8.Audio, openEquipment: openEquipmentMenu });
    }
    const px = player.x;
    if (player.cls.id === 'nomade' && Math.abs(px - world.equipmentX) < 30) {
      return {
        x: world.equipmentX, y: GY - 25, cost: 0, label: 'Escolher equipamento',
        action: () => { state = 'equipment'; },
      };
    }
    if (world.bossArena) return null;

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
          player.mounted = true;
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
          player.hp = player.maxHp;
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

  const EQUIPMENT_SAVE = 'jogao.equipamentos.v1';

  function readEquipment() {
    try {
      const saved = JSON.parse(localStorage.getItem(EQUIPMENT_SAVE));
      return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    } catch {
      return {};
    }
  }

  let equipmentHistory;

  function equipClass(index) {
    const cls = K8.CharacterRegistry.getAllClasses()[index];
    if (!cls || state !== 'equipment') return;
    player.equipClass(cls);
    equipmentHistory ??= readEquipment();
    const found = equipmentHistory[player.char.id];
    equipmentHistory[player.char.id] = [...new Set([...(Array.isArray(found) ? found : []), cls.id])];
    try { localStorage.setItem(EQUIPMENT_SAVE, JSON.stringify(equipmentHistory)); } catch {}
    state = 'play';
    input.interactPressed = false;
    K8.Audio.play('build');
    showBanner('EQUIPAMENTO OBTIDO · ' + cls.name.toUpperCase(), 2.6);
  }

  function openEquipmentMenu() {
    if (state !== 'play') return;
    state = 'equipment';
    input.interactPressed = false;
    K8.Audio.play('select');
  }

  function tryInteract() {
    const prompt = getNearbyPrompt();
    if (!prompt) return;
    if (player.coins >= prompt.cost) {
      if (prompt.cost > 0) {
        player.coins -= prompt.cost;
        K8.Audio.play('coinDrop');
      }
      prompt.action();
    } else {
      K8.Audio.play('hit');
      world.addText(player.x, player.y - 26, 'PRECISA DE ' + prompt.cost + ' MOEDAS!', '#fca5a5');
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
      const body = K8.Sprites.getWildlifeBody(world.getAnimalSprite(animal));
      addTarget('animal', animal, body.halfWidth, body.height);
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

  function handlePlayerDefeat() {
    if (!world || !player || player.hp > 0) return false;
    if (world.scenario?.onPlayerDefeated?.({
      world, player, audio: K8.Audio, dialogues: K8.Dialogues,
    }) === true) return true;

    state = 'gameover';
    player.defeatAt = tick;
    K8.Audio?.stopBossMusic?.();
    K8.Audio?.stopPennywiseTheme?.();
    K8.Audio.play('gameover');
    emitEvent('game:gameover', { day: world.day });
    return true;
  }

  function updateFloatingTexts(dt) {
    for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
      const floatingText = world.floatingTexts[i];
      floatingText.life -= dt;
      floatingText.y -= 18 * dt;
      if (floatingText.life <= 0) world.floatingTexts.splice(i, 1);
    }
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

    if (world.scenario?.updateMode === 'exclusive') {
      world.scenario.update?.({
        dt, world, player, input, width: W,
        audio: K8.Audio, dialogues: K8.Dialogues, showBanner, emitEvent, openEquipment: openEquipmentMenu,
      });
      updateFloatingTexts(dt);
      handlePlayerDefeat();
      return;
    }

    const prevNight = world.isNight;
    if (!world.bossArena && world.scenario?.advanceTime !== false) world.timeOfDay += dt / K8.CONFIG.DAY_DURATION;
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
    const inputLocked = inBossCutscene || world.scenario?.lockInput?.({ world, player });
    const activeInput = inputLocked
      ? { left: false, right: false, sprint: false, attack: false, special: false, interactPressed: false }
      : input;
    const previousX = player.x;
    player.update(dt, activeInput, world);
    if (world.scenario?.afterPlayerUpdate?.({
      dt, world, player, input: activeInput, previousX, showBanner, audio: K8.Audio, restart: entry => enterRegion(entry, true),
    }) === true) return;

    if (!inputLocked && input.interactPressed) {
      tryInteract();
      input.interactPressed = false;
    } else if (inputLocked) {
      input.interactPressed = false;
    }

    const clampCam = (cx) => Math.max(0, Math.min(world.width - W, cx));
    const cameraFocusX = world.bossArena?.id === 'balloon_forest'
      ? player.x
      : (world.bossArena?.center ?? player.x);
    const playerCam = clampCam(cameraFocusX - W / 2);
    const scenarioCamera = world.scenario?.getCameraView?.({ world, player });
    if (Number.isFinite(scenarioCamera?.left)) {
      world.cameraX = clampCam(scenarioCamera.left);
    } else if (inBossCutscene) {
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
        world.boss.finishIntro();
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

    const scenarioComplete = world.scenario?.isComplete?.({ world, player }) === true;
    if (!world.bossArena && scenarioComplete) {
      state = 'victory';
      if (K8.Audio && K8.Audio.stopBossMusic) K8.Audio.stopBossMusic();
      victoryRevealUntil = tick + 2.7;
      emitEvent('game:victory', { day: world.day });
      return;
    }

    if (world.boss) {
      world.scenario?.beforeBossUpdate?.({ world, player, audio: K8.Audio, dialogues: K8.Dialogues, dt });
      world.boss.beginTankPhase(world);
      if (world.boss.hp > 0) {
        world.boss.update(dt, world, player);
        if (world.bossArena) {
          const { minX, maxX } = world.bossArena;
          world.boss.x = Math.max(minX, Math.min(maxX, world.boss.x));
          player.x = Math.max(minX, Math.min(maxX, player.x));
        }
      } else if (!world.scenario?.onBossDefeated?.({ world, player, boss: world.boss, audio: K8.Audio, showBanner, emitEvent })) {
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

    world.enemies.forEach((e) => e.update(dt, world, player));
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
        if (!remove && projectileContact(p, startX, startY, player.x, player.y + 4, 13, 32) !== null) {
          if (p.kind === 'doll' && world.boss && !p.isRain) world.boss.dollMisses = 0;
          if (player.shieldTimer > 0) {
            K8.Audio.play('hammer');
            world.addText(player.x, player.y - 28, p.kind === 'tankShell' ? 'DISPARO BLOQUEADO!' : 'BONECA BLOQUEADA!', '#38bdf8');
          } else if (player.invuln <= 0) {
            player.hp -= p.damage;
            player.invuln = 0.65;
            world.shake = 0.25;
            K8.Audio.play(p.kind === 'balloon' ? 'balloonPop' : 'playerHit');
            world.addText(player.x, player.y - 26, '-' + p.damage + ' VIDA', '#f472b6');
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
      if (c.age > c.pickupDelay && Math.abs(c.x - player.x) < 18) {
        player.coins++;
        K8.Audio.play('coin');
        world.coinPickups.push({ x: c.x, y: c.y - 4, tick });
        world.coins.splice(i, 1);
      }
    }

    updateParticles(dt);

    updateFloatingTexts(dt);

    handlePlayerDefeat();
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

  function clearPlayerLayer() {
    const backingWidth = Math.max(1, Math.round(playerLayerWidth * window.devicePixelRatio));
    if (playerCanvas.width !== backingWidth) {
      playerCanvas.width = backingWidth;
      playerCanvas.height = Math.max(1, Math.round(backingWidth * H / W));
    }
    playerCtx.resetTransform();
    playerCtx.clearRect(0, 0, playerCanvas.width, playerCanvas.height);
  }

  function prepareMenuHeroLayer() {
    clearPlayerLayer();
    playerCanvas.style.transform = '';
    playerCanvas.style.filter = '';
    playerCtx.setTransform(playerCanvas.width / UW, 0, 0, playerCanvas.height / UH, 0, 0);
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
    // Clear persistent buffers before drawing: custom scenarios may leave
    // transparent space under their ground for water or later scenery.
    sceneCtx.clearRect(0, 0, W, H);
    ctx.clearRect(0, 0, W, H);
    const scenarioCamera = world.scenario?.getCameraView?.({ world, player });
    const zoom = scenarioCamera?.zoom ?? GAME_ZOOM;
    const shake = world.shake > 0 && !scenarioCamera?.fixed;
    const shakeX = shake ? (Math.random() - 0.5) * 4 : 0;
    const shakeY = shake ? (Math.random() - 0.5) * 4 : 0;
    sceneCtx.save();
    sceneCtx.translate(shakeX, shakeY);
    const scenarioOwnsWorldRender = typeof world.scenario?.renderWorld === 'function';
    if (scenarioOwnsWorldRender) {
      world.scenario.renderWorld({ ctx: sceneCtx, world, player, tick });
    } else {
      world.renderBackground(sceneCtx, tick);
      world.renderStructures(sceneCtx, tick);
      world.scenario?.renderScenery?.({ ctx: sceneCtx, world, player, tick });
      if (player.cls.id === 'nomade') {
        const stashX = Math.round(world.equipmentX - world.cameraX);
        sceneCtx.fillStyle = '#2f241b';
        sceneCtx.fillRect(stashX - 10, GY - 10, 20, 9);
        sceneCtx.fillStyle = '#896442';
        sceneCtx.fillRect(stashX - 9, GY - 9, 18, 3);
        sceneCtx.fillStyle = '#d0ae68';
        sceneCtx.fillRect(stashX - 2, GY - 7, 4, 3);
      }
      world.renderEntitiesAndEffects(sceneCtx, tick);
    }
    sceneCtx.restore();
    const viewWidth = W / zoom;
    const viewHeight = H / zoom;
    const x = (W - viewWidth) / 2;
    const y = Math.max(0, Math.min(H - viewHeight, GY - H * 0.81 / zoom));
    const scale = K8.CONFIG.UI_SCALE;
    clearPlayerLayer();
    const density = zoom * playerCanvas.width / W;
    playerCtx.setTransform(density, 0, 0, density, (shakeX - x) * density, (shakeY - y) * density);
    world.scenario?.renderForeground?.({ ctx: playerCtx, world, player, tick });
    if (world.scenario?.renderPlayer?.({ ctx: playerCtx, world, player, tick }) !== true) {
      player.render(playerCtx, world, tick);
    }
    world.scenario?.renderAfterPlayer?.({ ctx: playerCtx, world, player, tick });
    playerCanvas.style.transform = canvas.style.transform;
    playerCanvas.style.filter = canvas.style.filter;
    if (!scenarioOwnsWorldRender && !world.scenario?.disableWaterReflection) {
      world.renderWaterReflection(sceneCtx, sceneCanvas, tick, { canvas: playerCanvas, x, y, density });
    }
    ctx.drawImage(sceneCanvas, x * scale, y * scale, viewWidth * scale, viewHeight * scale, 0, 0, W, H);
    K8.UI.HUD.renderWorldOverlays(uiCtx, world, player, getNearbyPrompt(), bannerText, bannerTimer, { x, y, zoom }, tick);
    if (state === 'pause') K8.UI.Menu.renderPause(uiCtx, pauseSelection);
    if (state === 'equipment') {
      equipmentHistory ??= readEquipment();
      K8.UI.Menu.renderEquipment(uiCtx, K8.CharacterRegistry.getAllClasses(), equipmentHistory[player.char.id]);
    }
    world.scenario?.renderScreenOverlay?.({ ctx: uiCtx, world, player, tick });
  }

  function loop(ts) {
    K8.Audio.setMenuMusicActive(state === 'mode-select' || state === 'online-menu' || state === 'online-room' || state === 'online-join' || state === 'campaign-menu' || state === 'title' || state === 'departure' || state === 'map');
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    tick += dt;
    if (state === 'online-menu') onlineNoticeTimer = Math.max(0, onlineNoticeTimer - dt);
    if (state === 'online-room') onlineRoomNoticeTimer = Math.max(0, onlineRoomNoticeTimer - dt);
    if (state === 'online-join') onlineJoinNoticeTimer = Math.max(0, onlineJoinNoticeTimer - dt);
    if (state === 'campaign-menu') campaignNoticeTimer = Math.max(0, campaignNoticeTimer - dt);

    input.left = !!(keys[K8.UI.Settings.getKey('left')] || keys['ArrowLeft']);
    input.right = !!(keys[K8.UI.Settings.getKey('right')] || keys['ArrowRight']);
    input.sprint = !!(keys[K8.UI.Settings.getKey('sprint')] || keys['ShiftRight']);
    input.attack = !!(keys[K8.UI.Settings.getKey('attack')] || keys['KeyJ'] || mouseDownLeft);
    input.special = !!(keys[K8.UI.Settings.getKey('special')] || mouseDownRight);

    const settingsOpen = K8.UI && K8.UI.Settings && K8.UI.Settings.isOpen();
    if (state === 'play' && !settingsOpen) updatePlay(dt);
    else if (state === 'mario' && !settingsOpen) updateMario(dt);
    else if (state === 'departure' && !settingsOpen) {
      departureElapsed += dt;
      if (departureElapsed >= 3) openWorldMap(true);
    }
    input.ultimatePressed = false;
    input.jumpPressed = false;
    if (state === 'play' && !settingsOpen) K8.Audio.updateWildlife(dt, world, player.x);
    else K8.Audio.stopWildlife();

    uiCtx.clearRect(0, 0, UW, UH);
    const menuHeroes = state === 'title' || state === 'departure';
    playerCanvas.hidden = !menuHeroes && !['play', 'pause', 'equipment', 'victory', 'gameover'].includes(state);
    if (menuHeroes) prepareMenuHeroLayer();

    const classes = K8.CharacterRegistry.getAllClasses();
    if (state === 'mode-select') K8.UI.ModeSelect.render(ctx, uiCtx, tick, modeSelection, onlineNoticeTimer);
    else if (state === 'online-menu') K8.UI.OnlineMenu.render(ctx, uiCtx, tick, onlineActionSelection, onlineNoticeTimer);
    else if (state === 'online-room') K8.UI.OnlineRoom.render(ctx, uiCtx, tick, onlineRoomSelection, onlineRoomNoticeTimer);
    else if (state === 'online-join') K8.UI.OnlineJoin.render(ctx, uiCtx, tick, onlineJoinSelection, onlineJoinNoticeTimer);
    else if (state === 'campaign-menu') K8.UI.CampaignMenu.render(ctx, uiCtx, tick, campaignSelection, campaignNoticeTimer);
    else if (state === 'title') K8.UI.Menu.renderTitle(ctx, uiCtx, tick, classes, selClassIdx, null, playerCtx);
    else if (state === 'departure') K8.UI.Menu.renderDeparture(ctx, uiCtx, tick, classes, selClassIdx, departureElapsed, playerCtx);
    else if (state === 'map') K8.UI.WorldMap.render(uiCtx, tick, selectedRegion);
    else if (state === 'mario') renderMario();
    else if (state === 'play' || state === 'pause' || state === 'equipment') renderPlay();
    else if (state === 'victory') {
      if (tick < victoryRevealUntil) {
        world.shake = Math.max(0, world.shake - dt);
        updateParticles(dt);
        renderPlay();
      } else {
        K8.UI.Menu.renderEnd(uiCtx, true, world, player);
      }
    }
    else if (state === 'gameover') {
      renderPlay();
      if (player.eaten || player.defeatAt === undefined || tick - player.defeatAt >= 0.5) {
        K8.UI.Menu.renderEnd(uiCtx, false, world, player);
      }
    }

    if (K8.UI && K8.UI.Settings) K8.UI.Settings.render(uiCtx, UW, UH);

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

    playerCanvas = document.getElementById('playerCanvas');
    playerCanvas.width = UW;
    playerCanvas.height = UH;
    playerCtx = playerCanvas.getContext('2d');
    playerLayerWidth = canvas.clientWidth || UW;
    new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) playerLayerWidth = entry.contentRect.width;
    }).observe(canvas);

    uiCanvas = document.getElementById('uiCanvas');
    uiCanvas.width = UW;
    uiCanvas.height = UH;
    uiCtx = uiCanvas.getContext('2d');

    K8.CharacterRegistry.init();
    K8.Sprites.init();
    if (K8.Quests && K8.Quests.init) K8.Quests.init();
    if (K8.Story && K8.Story.init) K8.Story.init();
    K8.Audio.setMenuMusicActive(true);
    window.addEventListener('pointerup', K8.Audio.unlock, { once: true });

    window.addEventListener('keydown', (e) => {
      if (state === 'online-room' && K8.UI.OnlineRoom.isNameEditing()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        K8.UI.OnlineRoom.handleNameKey(e);
        return;
      }
      if (state === 'online-join' && K8.UI.OnlineJoin.isEditing()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        K8.UI.OnlineJoin.handleEditKey(e);
        return;
      }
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

      if (state === 'mode-select') {
        if (e.code === 'ArrowRight' || e.code === 'ArrowDown' || e.code === 'KeyD' || e.code === 'KeyS') {
          modeSelection = (modeSelection + 1) % 2;
        } else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp' || e.code === 'KeyA' || e.code === 'KeyW') {
          modeSelection = (modeSelection + 1) % 2;
        } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          confirmModeSelection(modeSelection);
        }
        return;
      }

      if (state === 'online-menu') {
        if (e.code === 'Escape') {
          state = 'mode-select';
          onlineNoticeTimer = 0;
        } else if (e.code === 'ArrowRight' || e.code === 'ArrowDown' || e.code === 'KeyD' || e.code === 'KeyS' ||
          e.code === 'ArrowLeft' || e.code === 'ArrowUp' || e.code === 'KeyA' || e.code === 'KeyW') {
          onlineActionSelection = (onlineActionSelection + 1) % 2;
        } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          confirmOnlineAction(onlineActionSelection);
        }
        return;
      }

      if (state === 'online-room') {
        if (K8.UI.OnlineRoom.handleNameKey(e)) {
          return;
        }
        if (e.code === 'Escape') {
          state = 'online-menu';
          onlineRoomNoticeTimer = 0;
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ArrowRight' || e.code === 'KeyD' ||
          e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowLeft' || e.code === 'KeyA') {
          onlineRoomSelection = (onlineRoomSelection + 1) % 2;
        } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          confirmOnlineRoomAction(onlineRoomSelection);
        }
        return;
      }

      if (state === 'online-join') {
        if (e.code === 'Escape') {
          state = 'online-menu';
          onlineJoinNoticeTimer = 0;
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ArrowRight' || e.code === 'KeyD' ||
          e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowLeft' || e.code === 'KeyA') {
          onlineJoinSelection = (onlineJoinSelection + 1) % 2;
        } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          confirmOnlineJoinAction(onlineJoinSelection);
        }
        return;
      }

      if (state === 'campaign-menu') {
        if (e.code === 'Escape') {
          state = 'mode-select';
          campaignNoticeTimer = 0;
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'ArrowRight' || e.code === 'KeyD') {
          campaignSelection = (campaignSelection + 1) % 5;
        } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'ArrowLeft' || e.code === 'KeyA') {
          campaignSelection = (campaignSelection + 4) % 5;
        } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          confirmCampaignAction(K8.UI.CampaignMenu.selectedKey(campaignSelection));
        }
        return;
      }

      if (state === 'title') {
        const classes = K8.CharacterRegistry.getAllClasses();
        if (e.code === 'Escape') {
          state = 'mode-select';
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          selClassIdx = (selClassIdx + 1) % classes.length;
        } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          selClassIdx = (selClassIdx + classes.length - 1) % classes.length;
        } else if (/^Digit[1-9]$/.test(e.code)) {
          const index = Number(e.code.slice(5)) - 1;
          if (index < classes.length) menuActions.chooseHero(index);
        } else if (e.code === 'Enter' || e.code === 'Space') {
          if (!e.repeat) startDeparture();
        }
        return;
      }

      if (state === 'departure') {
        if (e.code === 'Escape') state = 'title';
        return;
      }

      if (state === 'map') {
        const scenario = K8.Scenarios.get(K8.UI.WorldMap.regions[selectedRegion]?.id);
        if (!e.repeat && scenario?.continueKey === e.code && scenario.loadEntry) {
          continueRegion(scenario);
          return;
        }
        const count = K8.UI.WorldMap.regions.length;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') selectedRegion = (selectedRegion + count - 1) % count;
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') selectedRegion = (selectedRegion + 1) % count;
        else if (/^Digit[0-5]$/.test(e.code)) selectedRegion = Number(e.code.slice(5));
        else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) enterRegion();
        else if (e.code === 'Escape') state = 'title';
        return;
      }

      if (state === 'equipment') {
        if (e.code === 'Escape') state = 'play';
        else if (!e.repeat && /^Digit[1-5]$/.test(e.code)) equipClass(Number(e.code.slice(5)) - 1);
        return;
      }

      if (state === 'play') {
        if (world?.scenario?.onKeyDown?.({ event: e, world, player, dialogues: K8.Dialogues }) === true) return;
        if ((K8.UI.Settings.matches('jump', e.code) || e.code === 'ArrowUp') && !e.repeat) {
          e.preventDefault();
          input.jumpPressed = true;
        } else if (K8.UI.Settings.matches('interact', e.code) || e.code === 'KeyS' || e.code === 'ArrowDown') {
          input.interactPressed = true;
        } else if (K8.UI.Settings.matches('dialogue', e.code) && K8.Dialogues) {
          K8.Dialogues.advance();
        } else if (K8.UI.Settings.matches('ultimate', e.code) && !e.repeat) {
          input.ultimatePressed = true;
        } else if (e.code === 'Escape') {
          state = 'pause';
        }
      } else if (state === 'pause') {
        if (e.code === 'Escape') state = 'play';
        else if (e.code === 'ArrowDown' || e.code === 'KeyS') pauseSelection = (pauseSelection + 1) % 4;
        else if (e.code === 'ArrowUp' || e.code === 'KeyW') pauseSelection = (pauseSelection + 3) % 4;
        else if (e.code === 'KeyR') openWorldMap();
        else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) confirmPauseAction(pauseSelection);
      } else if (state === 'victory' || state === 'gameover') {
        if ((e.code === 'Enter' || e.code === 'KeyR') && !e.repeat) {
          const scenario = world.scenario;
          if (state === 'gameover' && e.code === 'Enter') {
            const retryEntry = scenario?.retryEntry?.({ world, player });
            if (retryEntry || retryEntry === 0) enterRegion(retryEntry, true);
            else openWorldMap();
            return;
          }
          if (state === 'victory' && scenario?.nextRegion) {
            const next = K8.UI.WorldMap.regions.findIndex(region => region.id === scenario.nextRegion);
            if (next >= 0) selectedRegion = next;
          }
          openWorldMap();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      if (state !== 'map') return;
      const rect = canvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * UW;
      const my = ((e.clientY - rect.top) / rect.height) * UH;
      const target = K8.UI.WorldMap.hitTest(mx, my);
      canvas.style.cursor = typeof target === 'number' || target === 'enter' ? 'pointer' : 'default';
      if (typeof target === 'number') selectedRegion = target;
    });

    canvas.addEventListener('mousedown', (e) => {
      K8.Audio.unlock();
      const rect = canvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * UW;
      const my = ((e.clientY - rect.top) / rect.height) * UH;

      if (K8.UI && K8.UI.Settings && K8.UI.Settings.isOpen()) {
        K8.UI.Settings.handleClick(mx, my, UW, UH);
        return;
      }

      if (state === 'pause' && e.button === 0) {
        const choice = K8.UI.Menu.pauseHitTest(mx, my);
        if (choice >= 0) confirmPauseAction(choice);
        return;
      }

      if (state === 'gameover' && e.button === 0 && K8.UI.Menu.endActionHitTest(mx, my)) {
        const retryEntry = world.scenario?.retryEntry?.({ world, player });
        if (retryEntry || retryEntry === 0) enterRegion(retryEntry, true);
        else openWorldMap();
        return;
      }

      const classes = K8.CharacterRegistry.getAllClasses();
      if (state === 'mode-select') {
        if (e.button !== 0) return;
        const choice = K8.UI.ModeSelect.choiceAt(mx, my);
        if (choice >= 0) confirmModeSelection(choice);
        return;
      }
      if (state === 'online-menu') {
        if (e.button !== 0) return;
        const target = K8.UI.OnlineMenu.hitTest(mx, my);
        if (target === 'back') {
          state = 'mode-select';
          onlineNoticeTimer = 0;
        } else if (typeof target === 'number') {
          confirmOnlineAction(target);
        }
        return;
      }
      if (state === 'online-room') {
        if (e.button !== 0) return;
        const target = K8.UI.OnlineRoom.hitTest(mx, my);
        if (target === 'name') {
          K8.UI.OnlineRoom.startNameEditing();
        } else if (target === 'back') {
          state = 'online-menu';
          onlineRoomNoticeTimer = 0;
        } else if (typeof target === 'number') {
          confirmOnlineRoomAction(target);
        }
        return;
      }
      if (state === 'online-join') {
        if (e.button !== 0) return;
        const target = K8.UI.OnlineJoin.hitTest(mx, my);
        if (target === 'name' || target === 'code') {
          K8.UI.OnlineJoin.startEditing(target);
        } else if (target === 'back') {
          state = 'online-menu';
          onlineJoinNoticeTimer = 0;
        } else if (typeof target === 'number') {
          confirmOnlineJoinAction(target);
        }
        return;
      }
      if (state === 'campaign-menu') {
        if (e.button !== 0) return;
        const target = K8.UI.CampaignMenu.hitTest(mx, my);
        if (target !== null) confirmCampaignAction(target);
        return;
      }
      if (state === 'title') {
        if (e.button === 0) K8.UI.Menu.handleTitleClick(mx, my, classes, menuActions);
        return;
      }
      if (state === 'map') {
        if (e.button !== 0) return;
        const target = K8.UI.WorldMap.hitTest(mx, my);
        if (target === 'back') state = 'title';
        else if (target === 'enter') enterRegion();
        else if (typeof target === 'number') selectedRegion = target;
        return;
      }
      if (state === 'equipment') {
        if (e.button === 0) equipClass(K8.UI.Menu.hitEquipment(mx, my));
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

  return { init, startPennywiseDream, startNewGame };
})();

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => K8.Game.init(), { once: true });
} else {
  K8.Game.init();
}

