// ============================================================
// UI [NICOLAS]: MENU PRINCIPAL, SELEÇÃO DE HERÓIS E TELAS
// ============================================================
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.Menu = (function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const GY = K8.CONFIG.GROUND_Y;
  const UW = W * K8.CONFIG.UI_SCALE;
  const UH = H * K8.CONFIG.UI_SCALE;

  let lastTick = 0;
  let onlineNoticeTimer = 0;
  let hoverX = -1;
  let hoverY = -1;
  let hoverBound = false;
  let currentCursor = 'default';

  // Coordenadas dos botoes (1280x720)
  const BTN_SINGLE = { x: UW / 2 - 266, y: 584, w: 252, h: 58 };
  const BTN_ONLINE = { x: UW / 2 + 14, y: 584, w: 252, h: 58 };
  const BTN_TITLE_CFG = { x: UW - 210, y: 18, w: 176, h: 38 };

  const BTN_SELECT_BACK = { x: 34, y: 18, w: 164, h: 38 };
  const BTN_SELECT_CFG = { x: UW - 198, y: 18, w: 164, h: 38 };
  const BTN_SELECT_RANDOM = { x: UW / 2 - 332, y: 642, w: 176, h: 56 };
  const BTN_SELECT_START = { x: UW / 2 - 140, y: 642, w: 410, h: 56 };

  function ensureHoverListener() {
    if (hoverBound) return;
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return;
    hoverBound = true;
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      hoverX = ((e.clientX - rect.left) / rect.width) * UW;
      hoverY = ((e.clientY - rect.top) / rect.height) * UH;
    });
    canvas.addEventListener('mouseleave', () => {
      hoverX = -1;
      hoverY = -1;
    });
  }

  function setCursor(pointer) {
    const next = pointer ? 'pointer' : 'default';
    if (next === currentCursor) return;
    currentCursor = next;
    const canvas = document.getElementById('gameCanvas');
    if (canvas) canvas.style.cursor = next;
  }

  function inRect(mx, my, r) {
    return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
  }

  function drawBevelButton(uiCtx, r, bg, border, radius, hovered) {
    const T = K8.UI.Theme;
    T.box(uiCtx, r.x, r.y, r.w, r.h, bg, border, radius || 8);
    uiCtx.save();
    uiCtx.fillStyle = hovered ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.07)';
    uiCtx.fillRect(r.x + 8, r.y + 3, r.w - 16, 2);
    uiCtx.restore();
  }

  function drawCrownCrest(uiCtx, cx, cy) {
    uiCtx.save();
    uiCtx.fillStyle = '#facc15';
    uiCtx.fillRect(cx - 20, cy + 8, 40, 6);
    uiCtx.fillRect(cx - 20, cy - 2, 7, 10);
    uiCtx.fillRect(cx - 4, cy - 8, 8, 16);
    uiCtx.fillRect(cx + 13, cy - 2, 7, 10);
    uiCtx.fillStyle = '#fef08a';
    uiCtx.fillRect(cx - 2, cy - 6, 4, 4);
    uiCtx.fillStyle = '#ef4444';
    uiCtx.fillRect(cx - 2, cy + 9, 4, 4);
    uiCtx.restore();
  }

  function drawWeaponBadge(uiCtx, weaponType, x, y, color) {
    uiCtx.save();
    uiCtx.fillStyle = '#091124';
    uiCtx.strokeStyle = color || '#38bdf8';
    uiCtx.lineWidth = 1.5;
    uiCtx.beginPath();
    uiCtx.roundRect(x, y, 22, 22, 4);
    uiCtx.fill();
    uiCtx.stroke();

    if (weaponType === 'fireball') {
      uiCtx.fillStyle = '#fb923c';
      uiCtx.fillRect(x + 8, y + 5, 6, 8);
      uiCtx.fillStyle = '#fde047';
      uiCtx.fillRect(x + 9, y + 7, 4, 4);
      uiCtx.fillStyle = '#78350f';
      uiCtx.fillRect(x + 10, y + 13, 2, 5);
    } else if (weaponType === 'arrow') {
      uiCtx.strokeStyle = '#a3e635';
      uiCtx.lineWidth = 2;
      uiCtx.beginPath();
      uiCtx.arc(x + 9, y + 11, 6, -Math.PI * 0.45, Math.PI * 0.45);
      uiCtx.stroke();
      uiCtx.fillStyle = '#fef08a';
      uiCtx.fillRect(x + 6, y + 10, 11, 2);
    } else if (weaponType === 'slash' || weaponType === 'dagger') {
      uiCtx.fillStyle = '#e2e8f0';
      uiCtx.fillRect(x + 10, y + 4, 3, 11);
      uiCtx.fillStyle = '#facc15';
      uiCtx.fillRect(x + 7, y + 14, 9, 2);
      uiCtx.fillStyle = '#78350f';
      uiCtx.fillRect(x + 10, y + 16, 3, 3);
    } else {
      uiCtx.fillStyle = '#94a3b8';
      uiCtx.fillRect(x + 6, y + 5, 10, 6);
      uiCtx.fillStyle = '#38bdf8';
      uiCtx.fillRect(x + 8, y + 7, 6, 2);
      uiCtx.fillStyle = '#78350f';
      uiCtx.fillRect(x + 10, y + 11, 2, 7);
    }
    uiCtx.restore();
  }

  function renderTitle(ctx, uiCtx, tick, classes) {
    ensureHoverListener();
    const T = K8.UI.Theme;
    const dt = lastTick > 0 ? Math.min(0.1, Math.max(0, tick - lastTick)) : 0;
    lastTick = tick;
    if (onlineNoticeTimer > 0) onlineNoticeTimer = Math.max(0, onlineNoticeTimer - dt);

    const grad = ctx.createLinearGradient(0, 0, 0, GY);
    grad.addColorStop(0, '#060917');
    grad.addColorStop(0.55, '#13163b');
    grad.addColorStop(1, '#291d54');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GY);

    // Estrelas cintilantes
    for (let i = 0; i < 76; i++) {
      const sx = (i * 67) % W;
      const sy = 10 + (i * 37) % 168;
      const phase = Math.floor(tick * 3 + i) % 4;
      if (phase !== 0) {
        const size = i % 9 === 0 ? 2 : 1;
        ctx.fillStyle = phase === 1 ? 'rgba(254, 240, 138, 0.9)' : 'rgba(255, 255, 230, 0.65)';
        ctx.fillRect(sx, sy, size, size);
      }
    }

    // Lua cheia
    ctx.fillStyle = 'rgba(254,240,138,0.14)';
    ctx.fillRect(W / 2 - 28, 18, 56, 56);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(W / 2 - 16, 30, 32, 32);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(W / 2 - 11, 35, 22, 22);

    // Montanhas e floresta
    ctx.fillStyle = '#141736';
    for (let i = 0; i < 5; i++) {
      const mx = i * 145 - 20;
      ctx.beginPath();
      ctx.moveTo(mx, GY);
      ctx.lineTo(mx + 75, GY - 82);
      ctx.lineTo(mx + 160, GY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#133124';
    ctx.fillRect(0, GY - 22, W, 22);
    ctx.fillStyle = '#1e4d2b';
    ctx.fillRect(0, GY - 6, W, 6);

    // Fogueira + brasas subindo
    const f = Math.floor(tick * 10) % 3;
    ctx.fillStyle = 'rgba(251,146,60,0.22)';
    ctx.fillRect(W / 2 - 54, GY - 58, 108, 58);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(W / 2 - 7, GY - 15 - f, 14, 11 + f);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(W / 2 - 3, GY - 11, 6, 7);

    for (let e = 0; e < 8; e++) {
      const life = ((tick * 0.75 + e * 0.23) % 1);
      const ex = Math.round(W / 2 + Math.sin(tick * 3 + e * 2.1) * (4 + life * 10));
      const ey = Math.round(GY - 14 - life * 46);
      ctx.fillStyle = life < 0.5 ? '#fde047' : 'rgba(251, 146, 60, 0.75)';
      ctx.fillRect(ex, ey, 1, 1);
    }

    // 4 classes em volta da fogueira
    const previewChars = classes.map((c) => c.characters[0]);
    previewChars.forEach((ch, idx) => {
      const px = idx < 2 ? 150 + idx * 72 : 418 + (idx - 2) * 72;
      const facing = idx < 2 ? 1 : -1;
      const frame = Math.floor(tick * 5 + idx) % 2 === 0 ? 'idle' : 'walk1';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(px - 12, GY - 6, 24, 3);
      K8.Sprites.draw(ctx, 'hero_' + ch.id + '_' + frame, px, GY - 5, facing, 2, 0);
    });

    // Agua refletindo fogueira e herois
    ctx.fillStyle = '#081221';
    ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = 'rgba(251,146,60,0.22)';
    for (let y = 2; y < 44; y += 4) {
      const wave = Math.round(Math.sin(tick * 4 + y) * 5);
      ctx.fillRect(W / 2 - 22 + wave, GY + y, 44 - y * 0.8, 2);
    }
    previewChars.forEach((ch, idx) => {
      const px = idx < 2 ? 150 + idx * 72 : 418 + (idx - 2) * 72;
      const wave = Math.round(Math.sin(tick * 3.5 + idx) * 2);
      ctx.fillStyle = ch.palette ? ch.palette.robe : 'rgba(148,163,184,0.3)';
      ctx.globalAlpha = 0.24;
      ctx.fillRect(px - 6 + wave, GY + 5, 12, 10);
      ctx.fillRect(px - 4 - wave, GY + 17, 8, 6);
      ctx.globalAlpha = 1;
    });

    // Brasao e titulo central em 1280x720
    drawCrownCrest(uiCtx, UW / 2, 108);
    T.text(uiCtx, 'REINO 8-BIT', UW / 2, 186, 66, '#facc15', 'center', '900');

    uiCtx.fillStyle = 'rgba(250, 204, 21, 0.55)';
    uiCtx.fillRect(UW / 2 - 260, 199, 520, 2);
    T.text(uiCtx, 'NOVAS TERRAS  •  4 CLASSES ÚNICAS & BOSS TESTE', UW / 2, 228, 20, '#e2e8f0', 'center', '700');

    // Botao Configuracoes no canto superior direito
    const hovCfg = inRect(hoverX, hoverY, BTN_TITLE_CFG);
    drawBevelButton(
      uiCtx,
      BTN_TITLE_CFG,
      hovCfg ? 'rgba(30, 41, 59, 0.96)' : 'rgba(15, 23, 42, 0.85)',
      hovCfg ? '#facc15' : '#475569',
      6,
      hovCfg
    );
    T.text(uiCtx, 'CONFIGS [O]', BTN_TITLE_CFG.x + BTN_TITLE_CFG.w / 2, 43, 14, hovCfg ? '#fef08a' : '#cbd5e1', 'center', '800');

    // Aviso estilizado ao clicar em ONLINE
    if (onlineNoticeTimer > 0) {
      T.box(uiCtx, UW / 2 - 280, 492, 560, 74, 'rgba(15, 23, 42, 0.96)', '#a855f7', 10);
      T.text(uiCtx, 'MODO CO-OP & ONLINE EM DESENVOLVIMENTO', UW / 2, 522, 16, '#f3e8ff', 'center', '900');
      T.text(uiCtx, 'Em breve você poderá defender o reino com amigos!', UW / 2, 548, 13, '#cbd5e1', 'center', '600');
    }

    // Botao UM JOGADOR
    const hovSingle = inRect(hoverX, hoverY, BTN_SINGLE);
    const pulseBorder = hovSingle ? '#ffffff' : (Math.floor(tick * 3) % 2 === 0 ? '#facc15' : '#fef08a');
    drawBevelButton(
      uiCtx,
      BTN_SINGLE,
      hovSingle ? '#16a34a' : 'rgba(21, 128, 61, 0.94)',
      pulseBorder,
      8,
      hovSingle
    );
    T.text(uiCtx, 'UM JOGADOR', BTN_SINGLE.x + BTN_SINGLE.w / 2, BTN_SINGLE.y + 36, 21, '#ffffff', 'center', '900');

    // Botao ONLINE (apenas visual por enquanto)
    const hovOnline = inRect(hoverX, hoverY, BTN_ONLINE);
    drawBevelButton(
      uiCtx,
      BTN_ONLINE,
      hovOnline ? 'rgba(30, 41, 59, 0.94)' : 'rgba(15, 23, 42, 0.90)',
      hovOnline ? '#a855f7' : '#64748b',
      8,
      hovOnline
    );
    T.text(uiCtx, 'ONLINE', BTN_ONLINE.x + BTN_ONLINE.w / 2 - 30, BTN_ONLINE.y + 36, 21, hovOnline ? '#f3e8ff' : '#cbd5e1', 'center', '900');
    T.box(uiCtx, BTN_ONLINE.x + BTN_ONLINE.w - 86, BTN_ONLINE.y + 16, 72, 24, '#3b0764', '#a855f7', 5);
    T.text(uiCtx, 'EM BREVE', BTN_ONLINE.x + BTN_ONLINE.w - 50, BTN_ONLINE.y + 33, 10, '#e9d5ff', 'center', '800');

    T.text(uiCtx, 'Clique em UM JOGADOR ou pressione ENTER para iniciar', UW / 2, 676, 14, '#94a3b8', 'center', '600');
    setCursor(hovCfg || hovSingle || hovOnline);
  }

  function handleTitleClick(mx, my, actions) {
    if (inRect(mx, my, BTN_TITLE_CFG)) {
      if (actions && actions.openSettings) actions.openSettings();
      return;
    }
    if (inRect(mx, my, BTN_SINGLE)) {
      if (actions && actions.goToSelect) actions.goToSelect();
      return;
    }
    if (inRect(mx, my, BTN_ONLINE)) {
      onlineNoticeTimer = 2.4;
      if (K8.Audio && K8.Audio.play) K8.Audio.play('select');
    }
  }

  function classCardLayout(count) {
    const gap = 20;
    const cw = Math.min(288, Math.floor((UW - 68 - gap * (count - 1)) / Math.max(1, count)));
    const startX = Math.floor((UW - cw * count - gap * (count - 1)) / 2);
    return { cw, gap, startX };
  }

  function renderSelect(ctx, uiCtx, tick, classes, selClassIdx) {
    ensureHoverListener();
    const T = K8.UI.Theme;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#070b1a');
    bgGrad.addColorStop(1, '#121a36');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 48; i++) {
      const sx = (i * 73) % W;
      const sy = (i * 41) % H;
      if (Math.floor(tick * 2 + i) % 3 !== 0) {
        ctx.fillStyle = 'rgba(255,255,230,0.45)';
        ctx.fillRect(sx, sy, 1, 1);
      }
    }

    // Botao Voltar (canto superior esquerdo)
    const hovBack = inRect(hoverX, hoverY, BTN_SELECT_BACK);
    drawBevelButton(
      uiCtx,
      BTN_SELECT_BACK,
      hovBack ? 'rgba(30, 41, 59, 0.96)' : 'rgba(15, 23, 42, 0.9)',
      hovBack ? '#facc15' : '#475569',
      6,
      hovBack
    );
    T.text(uiCtx, '← VOLTAR [ESC]', BTN_SELECT_BACK.x + BTN_SELECT_BACK.w / 2, 42, 14, hovBack ? '#fef08a' : '#cbd5e1', 'center', '800');

    T.text(uiCtx, 'ESCOLHA SUA CLASSE E HERÓI', UW / 2, 44, 32, '#facc15', 'center', '900');
    T.text(uiCtx, 'Um guardião exclusivo para cada estilo de combate', UW / 2, 70, 15, '#94a3b8', 'center', '600');

    // Botao Configs (canto superior direito)
    const hovCfg = inRect(hoverX, hoverY, BTN_SELECT_CFG);
    drawBevelButton(
      uiCtx,
      BTN_SELECT_CFG,
      hovCfg ? 'rgba(30, 41, 59, 0.96)' : 'rgba(15, 23, 42, 0.9)',
      hovCfg ? '#facc15' : '#475569',
      6,
      hovCfg
    );
    T.text(uiCtx, 'CONFIGS [O]', BTN_SELECT_CFG.x + BTN_SELECT_CFG.w / 2, 42, 14, hovCfg ? '#fef08a' : '#cbd5e1', 'center', '800');

    const { cw, gap, startX } = classCardLayout(classes.length);
    let hovAnyCard = false;

    classes.forEach((cls, i) => {
      const ch = cls.characters[0];
      const cx = startX + i * (cw + gap);
      const cy = 92;
      const chH = 428;
      const active = i === selClassIdx;
      const hovered = inRect(hoverX, hoverY, { x: cx, y: cy, w: cw, h: chH });
      if (hovered) hovAnyCard = true;
      const pulse = active ? (Math.sin(tick * 5) * 0.5 + 0.5) : 0;

      const cardBorder = active ? (pulse > 0.5 ? '#fef08a' : cls.color) : (hovered ? '#94a3b8' : '#334155');
      T.box(
        uiCtx,
        cx,
        cy,
        cw,
        chH,
        active ? 'rgba(19, 32, 66, 0.96)' : (hovered ? 'rgba(17, 26, 52, 0.94)' : 'rgba(13, 20, 40, 0.90)'),
        cardBorder,
        10
      );

      // Cabecalho da classe + atalho [1-4]
      T.box(uiCtx, cx + 12, cy + 12, cw - 24, 38, active ? cls.color : '#1e293b', active ? '#fef08a' : '#475569', 6);
      T.text(uiCtx, cls.name.toUpperCase(), cx + cw / 2, cy + 38, 19, active ? '#09090b' : cls.color, 'center', '900');
      T.text(uiCtx, '[' + (i + 1) + ']', cx + cw - 24, cy + 36, 12, active ? '#09090b' : '#94a3b8', 'right', '800');

      // Vitrine iluminada (sprite 8-bit 5x nitido diretamente no uiCtx)
      T.box(uiCtx, cx + 24, cy + 60, cw - 48, 138, active ? '#091124' : '#0b1020', active ? '#64748b' : '#1e293b', 8);

      const cxMid = cx + cw / 2;
      const pedY = cy + 182;
      const glow = uiCtx.createRadialGradient(cxMid, cy + 130, 6, cxMid, cy + 130, 68);
      glow.addColorStop(0, active ? cls.color + '66' : cls.color + '22');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      uiCtx.fillStyle = glow;
      uiCtx.fillRect(cx + 26, cy + 62, cw - 52, 134);

      // Particulas tematicas da classe quando ativo ou em hover
      if (active || hovered) {
        const pCol = cls.color;
        for (let p = 0; p < 6; p++) {
          const life = (tick * 0.9 + p * 0.17) % 1;
          const px = cxMid + Math.sin(tick * 3 + p * 1.9) * 54;
          const py = pedY - 12 - life * 104;
          uiCtx.fillStyle = pCol;
          uiCtx.globalAlpha = (1 - life) * 0.85;
          uiCtx.fillRect(Math.round(px), Math.round(py), 4, 4);
        }
        uiCtx.globalAlpha = 1;
      }

      uiCtx.fillStyle = active ? '#eab308' : '#475569';
      uiCtx.fillRect(cxMid - 48, pedY, 96, 6);
      uiCtx.fillStyle = '#334155';
      uiCtx.fillRect(cxMid - 56, pedY + 6, 112, 6);

      const animStep = Math.floor(tick * 6) % 3;
      const frame = (active || hovered) ? (animStep === 0 ? 'idle' : (animStep === 1 ? 'walk1' : 'walk2')) : 'idle';
      const preferredScale = (ch.visual && ch.visual.uiScale) || 5;
      const scale = K8.Sprites.hasHeroArt(ch.id) ? Math.min(4, preferredScale) : preferredScale;
      uiCtx.save();
      uiCtx.beginPath();
      uiCtx.rect(cx + 25, cy + 61, cw - 50, 136);
      uiCtx.clip();
      uiCtx.imageSmoothingEnabled = false;
      K8.Sprites.draw(uiCtx, 'hero_' + ch.id + '_' + frame, cxMid, pedY + 2, 1, scale, 0);
      uiCtx.restore();

      T.text(uiCtx, ch.name.split(',')[0], cxMid, cy + 220, 20, active ? '#fef08a' : '#e2e8f0', 'center', '900');
      const realmLabel = ch.kingdomName || (ch.visual && ch.visual.themeLabel) || ch.title;
      T.text(uiCtx, realmLabel, cxMid, cy + 239, 12, cls.color, 'center', '700');

      const stats = [
        ['VIDA', ch.hp / 240, '#ef4444', ch.hp],
        ['DANO', ch.damage / 38, '#f97316', ch.damage],
        ['VELOC', ch.speed / 130, '#22c55e', ch.speed],
        ['ALCANCE', ch.range / 260, '#38bdf8', ch.range],
      ];
      stats.forEach(([lbl, pct, col, val], si) => {
        const sy = cy + 256 + si * 22;
        const barWidth = cw - 136;
        T.text(uiCtx, lbl, cx + 16, sy + 12, 12, '#cbd5e1', 'left', '700');
        uiCtx.fillStyle = '#1e293b';
        uiCtx.fillRect(cx + 82, sy + 3, barWidth, 10);
        uiCtx.fillStyle = col;
        uiCtx.fillRect(cx + 82, sy + 3, Math.min(barWidth, Math.round(barWidth * pct)), 10);
        T.text(uiCtx, String(val), cx + cw - 16, sy + 12, 12, '#f8fafc', 'right', '700');
      });

      drawWeaponBadge(uiCtx, ch.weaponType, cx + 16, cy + 350, cls.color);
      T.text(uiCtx, ch.specialName, cx + 46, cy + 366, 14, '#38bdf8', 'left', '800');
      T.wrapText(uiCtx, ch.specialDesc, cx + 16, cy + 388, cw - 32, 15, 12, '#cbd5e1', 'left', '600');

      if (active) {
        T.box(uiCtx, cx + cw / 2 - 74, cy + chH - 16, 148, 24, '#eab308', '#fef08a', 6);
        T.text(uiCtx, '✓ SELECIONADO', cxMid, cy + chH + 1, 12, '#09090b', 'center', '900');
      }
    });

    T.box(uiCtx, 34, 542, UW - 68, 84, 'rgba(15, 23, 42, 0.92)', '#475569', 8);
    T.text(uiCtx, 'OBJETIVO: Evolua a Fogueira, recrute aldeões, derrube árvores [E], erga muralhas e destrua os 2 Portais!', UW / 2, 572, 16, '#fde047', 'center', '700');
    T.text(uiCtx, 'A/D ou ←/→: Mover / Escolher  |  SHIFT: Correr  |  E / S: Construir & Recrutar  |  ESPAÇO / J: Atacar  |  K: Especial  |  B: Boss Teste', UW / 2, 602, 14, '#cbd5e1', 'center', '600');

    const hovRandom = inRect(hoverX, hoverY, BTN_SELECT_RANDOM);
    drawBevelButton(
      uiCtx,
      BTN_SELECT_RANDOM,
      hovRandom ? '#334155' : '#1e293b',
      hovRandom ? '#fef08a' : '#38bdf8',
      8,
      hovRandom
    );
    T.text(uiCtx, 'ALEATÓRIO', BTN_SELECT_RANDOM.x + BTN_SELECT_RANDOM.w / 2, 677, 16, '#e0f2fe', 'center', '900');

    const hovStart = inRect(hoverX, hoverY, BTN_SELECT_START);
    drawBevelButton(
      uiCtx,
      BTN_SELECT_START,
      hovStart ? '#16a34a' : '#15803d',
      hovStart ? '#ffffff' : '#facc15',
      8,
      hovStart
    );
    T.text(uiCtx, 'INICIAR AVENTURA [ENTER]', BTN_SELECT_START.x + BTN_SELECT_START.w / 2, 678, 21, '#ffffff', 'center', '900');

    setCursor(hovBack || hovCfg || hovAnyCard || hovRandom || hovStart);
  }

  function handleSelectClick(mx, my, classes, actions) {
    if (inRect(mx, my, BTN_SELECT_BACK)) {
      if (actions && actions.goToTitle) actions.goToTitle();
      return;
    }
    if (inRect(mx, my, BTN_SELECT_CFG)) {
      if (actions && actions.openSettings) actions.openSettings();
      return;
    }

    const { cw, gap, startX } = classCardLayout(classes.length);
    if (my >= 92 && my <= 526) {
      classes.forEach((_, i) => {
        const cx = startX + i * (cw + gap);
        if (mx >= cx && mx <= cx + cw) {
          if (actions && actions.selectClass) actions.selectClass(i);
        }
      });
    }
    if (inRect(mx, my, BTN_SELECT_RANDOM)) {
      if (actions && actions.selectClass && classes.length > 0) {
        const randIdx = Math.floor(Math.random() * classes.length);
        actions.selectClass(randIdx);
      }
      return;
    }
    if (inRect(mx, my, BTN_SELECT_START)) {
      if (actions && actions.startGame) actions.startGame();
    }
  }

  function renderPause(uiCtx) {
    setCursor(false);
    const T = K8.UI.Theme;
    uiCtx.fillStyle = 'rgba(0,0,0,0.68)';
    uiCtx.fillRect(0, 0, UW, UH);
    T.box(uiCtx, UW / 2 - 260, UH / 2 - 110, 520, 220, 'rgba(15, 23, 42, 0.96)', '#facc15', 12);
    T.text(uiCtx, 'JOGO PAUSADO', UW / 2, UH / 2 - 54, 30, '#facc15', 'center', '900');

    uiCtx.fillStyle = '#334155';
    uiCtx.fillRect(UW / 2 - 200, UH / 2 - 34, 400, 2);

    T.box(uiCtx, UW / 2 - 210, UH / 2 - 12, 130, 44, '#15803d', '#86efac', 6);
    T.text(uiCtx, '[ESC] Continuar', UW / 2 - 145, UH / 2 + 15, 13, '#ffffff', 'center', '800');

    T.box(uiCtx, UW / 2 - 65, UH / 2 - 12, 130, 44, '#1e293b', '#38bdf8', 6);
    T.text(uiCtx, '[R] Herói', UW / 2, UH / 2 + 15, 13, '#e0f2fe', 'center', '800');

    T.box(uiCtx, UW / 2 + 80, UH / 2 - 12, 130, 44, '#1e293b', '#94a3b8', 6);
    T.text(uiCtx, '[O] Configs', UW / 2 + 145, UH / 2 + 15, 13, '#cbd5e1', 'center', '800');

    T.text(uiCtx, 'Use as teclas indicadas para navegar', UW / 2, UH / 2 + 72, 13, '#94a3b8', 'center', '600');
  }

  function renderEnd(uiCtx, isWin, world, player) {
    setCursor(false);
    const T = K8.UI.Theme;
    uiCtx.fillStyle = 'rgba(9, 9, 11, 0.88)';
    uiCtx.fillRect(0, 0, UW, UH);
    T.box(uiCtx, UW / 2 - 370, UH / 2 - 155, 740, 310, 'rgba(15, 23, 42, 0.96)', isWin ? '#facc15' : '#ef4444', 12);

    T.text(uiCtx, isWin ? 'REINO LIBERTADO!' : 'A COROA CAIU...', UW / 2, UH / 2 - 96, 34, isWin ? '#facc15' : '#ef4444', 'center', '900');

    // Retrato 8-bit do heroi usado na partida
    if (player && player.char) {
      T.box(uiCtx, UW / 2 - 320, UH / 2 - 66, 92, 92, '#091124', (player.cls && player.cls.color) || '#475569', 8);
      uiCtx.save();
      uiCtx.imageSmoothingEnabled = false;
      K8.Sprites.draw(uiCtx, 'hero_' + player.char.id + '_idle', UW / 2 - 274, UH / 2 + 14, 1, 3, 0);
      uiCtx.restore();
    }

    const summaryX = player && player.char ? UW / 2 - 205 : UW / 2;
    const align = player && player.char ? 'left' : 'center';
    T.text(
      uiCtx,
      isWin
        ? 'Você destruiu os Portais da Ganância em ' + world.day + ' dias!'
        : 'Você sobreviveu por ' + world.day + ' dias com ' + player.char.name + '.',
      summaryX,
      UH / 2 - 28,
      20,
      '#e2e8f0',
      align,
      '700'
    );
    if (player && player.char) {
      T.text(
        uiCtx,
        'Classe: ' + player.cls.name + '  •  Moedas restantes: ' + player.coins,
        summaryX,
        UH / 2 + 6,
        15,
        '#fde047',
        align,
        '700'
      );
    }

    T.box(uiCtx, UW / 2 - 210, UH / 2 + 64, 420, 48, '#1e293b', isWin ? '#facc15' : '#94a3b8', 8);
    T.text(uiCtx, 'Pressione ENTER ou R para escolher outro herói', UW / 2, UH / 2 + 94, 16, '#f8fafc', 'center', '800');
  }

  return {
    renderTitle,
    handleTitleClick,
    renderSelect,
    handleSelectClick,
    renderPause,
    renderEnd,
  };
})();
