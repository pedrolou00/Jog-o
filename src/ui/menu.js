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
  let panX = 0;
  let panY = 0;

  const menuBgArt = new Image();
  menuBgArt.src = 'src/visuals/art/menu-bg.jpg';

  // Coordenadas dos botoes (1280x720) alinhadas ao novo menu
  const BTN_SINGLE = { x: UW / 2 - 216, y: 528, w: 210, h: 54 };
  const BTN_ONLINE = { x: UW / 2 + 6, y: 528, w: 210, h: 54 };
  const BTN_TITLE_CFG = { x: 966, y: 18, w: 218, h: 38 };

  const HERO_HOTSPOTS = [
    { id: 'kael', label: 'KAEL • ARQUEIRO', color: '#4ade80', x: 300, y: 190, w: 120, h: 170 },
    { id: 'assassino', label: 'KAI • ASSASSINO', color: '#e879f9', x: 350, y: 365, w: 120, h: 165 },
    { id: 'ignis', label: 'IGNIS • MAGO', color: '#fb923c', x: 455, y: 175, w: 125, h: 175 },
    { id: 'theron', label: 'THERON • GUERREIRO', color: '#38bdf8', x: 750, y: 175, w: 135, h: 175 },
    { id: 'bram', label: 'BRAM • TANK', color: '#facc15', x: 985, y: 210, w: 145, h: 245 },
  ];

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

  function drawPixelRpgButton(uiCtx, r, bg, border, innerLight, innerDark, cornerAccent, hovered) {
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;
    const x = Math.round(r.x);
    const y = Math.round(r.y);
    const w = Math.round(r.w);
    const h = Math.round(r.h);

    // Sombra dura pixelada
    uiCtx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    uiCtx.fillRect(x + 2, y + 4, w, h);

    // Contorno externo escuro em degraus
    uiCtx.fillStyle = '#09090b';
    uiCtx.fillRect(x + 4, y - 2, w - 8, h + 4);
    uiCtx.fillRect(x - 2, y + 4, w + 4, h - 8);
    uiCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

    // Borda metalica / dourada
    uiCtx.fillStyle = border;
    uiCtx.fillRect(x + 4, y, w - 8, h);
    uiCtx.fillRect(x, y + 4, w, h - 8);
    uiCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

    // Fundo interno
    uiCtx.fillStyle = bg;
    uiCtx.fillRect(x + 4, y + 4, w - 8, h - 8);

    // Chanfro 3D em pixel art
    uiCtx.fillStyle = hovered ? 'rgba(255,255,255,0.28)' : (innerLight || 'rgba(255,255,255,0.16)');
    uiCtx.fillRect(x + 6, y + 4, w - 12, 3);
    uiCtx.fillRect(x + 4, y + 6, 3, h - 12);

    uiCtx.fillStyle = innerDark || 'rgba(0,0,0,0.4)';
    uiCtx.fillRect(x + 6, y + h - 7, w - 12, 3);
    uiCtx.fillRect(x + w - 7, y + 6, 3, h - 12);

    if (cornerAccent) {
      uiCtx.fillStyle = cornerAccent;
      uiCtx.fillRect(x + 2, y + 2, 6, 6);
      uiCtx.fillRect(x + w - 8, y + 2, 6, 6);
      uiCtx.fillRect(x + 2, y + h - 8, 6, 6);
      uiCtx.fillRect(x + w - 8, y + h - 8, 6, 6);
      uiCtx.fillStyle = '#fef08a';
      uiCtx.fillRect(x + 4, y + 4, 2, 2);
      uiCtx.fillRect(x + w - 6, y + 4, 2, 2);
      uiCtx.fillRect(x + 4, y + h - 6, 2, 2);
      uiCtx.fillRect(x + w - 6, y + h - 6, 2, 2);
    }
    uiCtx.restore();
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

    // Parallax suave com o mouse + respiracao da cena
    const targetPanX = hoverX >= 0 ? ((hoverX / UW) - 0.5) * -10 : Math.sin(tick * 0.5) * 3;
    const targetPanY = hoverY >= 0 ? ((hoverY / UH) - 0.5) * -5 : Math.cos(tick * 0.4) * 1.5;
    panX += (targetPanX - panX) * Math.min(1, dt * 5 || 0.15);
    panY += (targetPanY - panY) * Math.min(1, dt * 5 || 0.15);

    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, W, H);

    if (menuBgArt.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const zoom = 1.035;
      const dw = W * zoom;
      const dh = H * zoom;
      const dx = (W - dw) / 2 + panX;
      const dy = (H - dh) / 2 + panY;
      ctx.drawImage(menuBgArt, dx, dy, dw, dh);
      ctx.restore();
    }

    // Luz pulsante da fogueira central (322, 198 em 640x360)
    const fireX = 322 + panX;
    const fireY = 198 + panY;
    const flicker = 0.85 + 0.15 * (Math.sin(tick * 11) * 0.6 + Math.sin(tick * 19) * 0.4);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fireGlow = ctx.createRadialGradient(fireX, fireY, 4, fireX, fireY, 92 * flicker);
    fireGlow.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
    fireGlow.addColorStop(0.4, 'rgba(249, 115, 22, 0.16)');
    fireGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fireGlow;
    ctx.fillRect(fireX - 96, fireY - 96, 192, 192);

    // Brilho magico no cajado do Mago, espada do Guerreiro e escudo do Tank
    const staffPulse = 0.25 + 0.2 * Math.sin(tick * 4.5);
    ctx.fillStyle = `rgba(239, 68, 68, ${staffPulse.toFixed(2)})`;
    ctx.fillRect(Math.round(244 + panX), Math.round(108 + panY), 4, 4);

    const swordPulse = 0.25 + 0.25 * Math.sin(tick * 5.2 + 1.2);
    ctx.fillStyle = `rgba(56, 189, 248, ${swordPulse.toFixed(2)})`;
    ctx.fillRect(Math.round(396 + panX), Math.round(182 + panY), 2, 14);

    const shieldPulse = 0.2 + 0.2 * Math.sin(tick * 3.8 + 2.4);
    ctx.fillStyle = `rgba(250, 204, 21, ${shieldPulse.toFixed(2)})`;
    ctx.fillRect(Math.round(538 + panX), Math.round(202 + panY), 5, 5);
    ctx.restore();

    // Brasas e faiscas subindo da fogueira
    for (let e = 0; e < 16; e++) {
      const life = (tick * 0.55 + e * 0.17) % 1;
      const ex = Math.round(fireX + Math.sin(tick * 2.8 + e * 2.3) * (6 + life * 16));
      const ey = Math.round(fireY + 6 - life * 76);
      ctx.fillStyle = life < 0.45 ? 'rgba(254, 240, 138, 0.9)' : `rgba(251, 146, 60, ${(1 - life).toFixed(2)})`;
      ctx.fillRect(ex, ey, e % 4 === 0 ? 2 : 1, e % 4 === 0 ? 2 : 1);
    }

    // Vagalumes flutuando na floresta
    for (let f = 0; f < 18; f++) {
      const fx = Math.round(((f * 89 + tick * (f % 2 === 0 ? 9 : -7)) % W + W) % W);
      const fy = Math.round(28 + ((f * 53) % 270) + Math.sin(tick * 1.8 + f) * 10);
      const alpha = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(tick * 3.2 + f * 1.7));
      ctx.fillStyle = f % 3 === 0 ? `rgba(134, 239, 172, ${alpha.toFixed(2)})` : `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
      ctx.fillRect(fx, fy, 2, 2);
    }

    // Hotspots interativos dos herois ao redor da fogueira
    let hoveredHero = null;
    HERO_HOTSPOTS.forEach((hs) => {
      const rx = hs.x + panX * 2;
      const ry = hs.y + panY * 2;
      if (inRect(hoverX, hoverY, { x: rx, y: ry, w: hs.w, h: hs.h })) {
        hoveredHero = hs;
      }
    });
    if (hoveredHero) {
      const bx = hoveredHero.x + hoveredHero.w / 2 + panX * 2;
      const by = Math.max(76, hoveredHero.y - 42 + panY * 2);
      T.box(uiCtx, bx - 108, by, 216, 38, 'rgba(9, 13, 26, 0.92)', hoveredHero.color, 6);
      T.text(uiCtx, hoveredHero.label, bx, by + 17, 13, hoveredHero.color, 'center', '900');
      T.text(uiCtx, 'Clique para selecionar', bx, by + 32, 10, '#cbd5e1', 'center', '700');
    }

    // Botao Configuracoes no canto superior direito (estilo pixel art da arte)
    const hovCfg = inRect(hoverX, hoverY, BTN_TITLE_CFG);
    drawPixelRpgButton(
      uiCtx,
      BTN_TITLE_CFG,
      hovCfg ? '#1e293b' : '#0f172a',
      hovCfg ? '#facc15' : '#475569',
      'rgba(255,255,255,0.14)',
      'rgba(0,0,0,0.55)',
      null,
      hovCfg
    );
    T.text(uiCtx, 'CONFIGS [O]', BTN_TITLE_CFG.x + BTN_TITLE_CFG.w / 2, BTN_TITLE_CFG.y + 24, 14, hovCfg ? '#fef08a' : '#cbd5e1', 'center', '800');

    // Aviso estilizado ao clicar em ONLINE
    if (onlineNoticeTimer > 0) {
      drawPixelRpgButton(
        uiCtx,
        { x: UW / 2 - 280, y: 438, w: 560, h: 74 },
        '#0f172a',
        '#a855f7',
        'rgba(216,180,254,0.18)',
        'rgba(0,0,0,0.6)',
        null,
        false
      );
      T.text(uiCtx, 'MODO CO-OP & ONLINE EM DESENVOLVIMENTO', UW / 2, 468, 16, '#f3e8ff', 'center', '900');
      T.text(uiCtx, 'Em breve você poderá defender o reino com amigos!', UW / 2, 494, 13, '#cbd5e1', 'center', '600');
    }

    // Botao UM JOGADOR em pixel art RPG (verde esmeralda + moldura dourada)
    const hovSingle = inRect(hoverX, hoverY, BTN_SINGLE);
    const pulseBorder = hovSingle ? '#fef08a' : (Math.floor(tick * 3) % 2 === 0 ? '#facc15' : '#eab308');
    drawPixelRpgButton(
      uiCtx,
      BTN_SINGLE,
      hovSingle ? '#16a34a' : '#15803d',
      pulseBorder,
      'rgba(187, 247, 208, 0.35)',
      'rgba(5, 46, 22, 0.78)',
      '#22c55e',
      hovSingle
    );
    T.text(uiCtx, 'UM JOGADOR', BTN_SINGLE.x + BTN_SINGLE.w / 2, BTN_SINGLE.y + 34, 20, '#ffffff', 'center', '900');

    // Botao ONLINE em pixel art RPG (ferro escuro + tag EM BREVE)
    const hovOnline = inRect(hoverX, hoverY, BTN_ONLINE);
    drawPixelRpgButton(
      uiCtx,
      BTN_ONLINE,
      hovOnline ? '#1e293b' : '#0f172a',
      hovOnline ? '#a855f7' : '#475569',
      'rgba(255,255,255,0.10)',
      'rgba(2, 6, 23, 0.65)',
      null,
      hovOnline
    );
    T.text(uiCtx, 'ONLINE', BTN_ONLINE.x + BTN_ONLINE.w / 2 - 28, BTN_ONLINE.y + 34, 20, hovOnline ? '#f3e8ff' : '#cbd5e1', 'center', '900');
    drawPixelRpgButton(
      uiCtx,
      { x: BTN_ONLINE.x + BTN_ONLINE.w - 78, y: BTN_ONLINE.y + 15, w: 66, h: 23 },
      '#3b0764',
      '#a855f7',
      'rgba(216,180,254,0.2)',
      'rgba(0,0,0,0.45)',
      null,
      false
    );
    T.text(uiCtx, 'EM BREVE', BTN_ONLINE.x + BTN_ONLINE.w - 45, BTN_ONLINE.y + 31, 9, '#f3e8ff', 'center', '800');

    T.text(uiCtx, 'Clique em UM JOGADOR ou pressione ENTER para iniciar', UW / 2, 612, 14, '#e2e8f0', 'center', '700');
    setCursor(hovCfg || hovSingle || hovOnline || Boolean(hoveredHero));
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
      return;
    }
    const clickedHero = HERO_HOTSPOTS.find((hs) =>
      inRect(mx, my, { x: hs.x + panX * 2, y: hs.y + panY * 2, w: hs.w, h: hs.h })
    );
    if (clickedHero && actions && actions.goToSelect) {
      if (actions.selectClassById) actions.selectClassById(clickedHero.id);
      actions.goToSelect();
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
    T.text(uiCtx, 'A/D ou ←/→: Mover / Escolher  |  SHIFT: Correr  |  E / S: Construir & Recrutar  |  ESPAÇO / J: Atacar  |  Q: Especial  |  R: Ultimate  |  B: Boss Teste', UW / 2, 602, 14, '#cbd5e1', 'center', '600');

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
    T.text(uiCtx, 'ABRIR MAPA [ENTER]', BTN_SELECT_START.x + BTN_SELECT_START.w / 2, 678, 21, '#ffffff', 'center', '900');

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

    const heading = world.bossArena ? (isWin ? 'CHEFE DERROTADO!' : 'O HERÓI CAIU...') : isWin ? 'REINO LIBERTADO!' : 'A COROA CAIU...';
    T.text(uiCtx, heading, UW / 2, UH / 2 - 96, 34, isWin ? '#facc15' : '#ef4444', 'center', '900');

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
      world.bossArena ? world.bossArena.title : isWin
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
    T.text(uiCtx, world.bossArena ? 'Pressione ENTER ou R para voltar ao mapa' : 'Pressione ENTER ou R para escolher outro herói', UW / 2, UH / 2 + 94, 16, '#f8fafc', 'center', '800');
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
