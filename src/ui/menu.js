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

  function drawPixelRpgButton(uiCtx, r, bg, border, innerLight, innerDark, cornerAccent, hovered) {
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;
    const x = Math.round(r.x);
    const y = Math.round(r.y);
    const w = Math.round(r.w);
    const h = Math.round(r.h);

    // Contorno externo escuro em degraus (cantos chanfrados 4px)
    uiCtx.fillStyle = '#09090b';
    uiCtx.fillRect(x + 4, y - 2, w - 8, h + 4);
    uiCtx.fillRect(x - 2, y + 4, w + 4, h - 8);
    uiCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

    // Borda principal pixelada
    uiCtx.fillStyle = border;
    uiCtx.fillRect(x + 4, y, w - 8, h);
    uiCtx.fillRect(x, y + 4, w, h - 8);
    uiCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

    // Fundo interno
    uiCtx.fillStyle = bg;
    uiCtx.fillRect(x + 4, y + 4, w - 8, h - 8);

    // Chanfro interno (luz em cima/esquerda, sombra em baixo/direita)
    uiCtx.fillStyle = hovered ? 'rgba(255,255,255,0.28)' : (innerLight || 'rgba(255,255,255,0.16)');
    uiCtx.fillRect(x + 6, y + 4, w - 12, 3);
    uiCtx.fillRect(x + 4, y + 6, 3, h - 12);

    uiCtx.fillStyle = innerDark || 'rgba(0,0,0,0.35)';
    uiCtx.fillRect(x + 6, y + h - 7, w - 12, 3);
    uiCtx.fillRect(x + w - 7, y + 6, 3, h - 12);

    // Ornamentos nos 4 cantos (ex: verde esmeralda + dourado no botao principal)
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

  // Dado 16x16 em pixel art para o botao ALEATORIO
  function drawPixelDice(uiCtx, x, y) {
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;
    const px = Math.round(x);
    const py = Math.round(y);
    uiCtx.fillStyle = '#09090b';
    uiCtx.fillRect(px + 2, py, 12, 16);
    uiCtx.fillRect(px, py + 2, 16, 12);
    uiCtx.fillStyle = '#e2e8f0';
    uiCtx.fillRect(px + 2, py + 2, 12, 12);
    uiCtx.fillStyle = '#ffffff';
    uiCtx.fillRect(px + 2, py + 2, 10, 2);
    uiCtx.fillRect(px + 2, py + 2, 2, 10);
    uiCtx.fillStyle = '#94a3b8';
    uiCtx.fillRect(px + 4, py + 12, 10, 2);
    uiCtx.fillRect(px + 12, py + 4, 2, 10);
    // Pontos (face 5)
    uiCtx.fillStyle = '#0f172a';
    uiCtx.fillRect(px + 4, py + 4, 2, 2);
    uiCtx.fillRect(px + 10, py + 4, 2, 2);
    uiCtx.fillRect(px + 7, py + 7, 2, 2);
    uiCtx.fillRect(px + 4, py + 10, 2, 2);
    uiCtx.fillRect(px + 10, py + 10, 2, 2);
    uiCtx.restore();
  }

  // Moldura pixel art rustica para os cards de heroi (irregular/chanfrada)
  function drawPixelCardFrame(uiCtx, x, y, w, h, bg, borderOuter, borderInner, active) {
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;
    // Sombra dura deslocada
    uiCtx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    uiCtx.fillRect(x + 4, y + 6, w, h);

    // Contorno escuro externo em degraus
    uiCtx.fillStyle = '#09090b';
    uiCtx.fillRect(x + 4, y - 2, w - 8, h + 4);
    uiCtx.fillRect(x - 2, y + 4, w + 4, h - 8);
    uiCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

    // Borda principal
    uiCtx.fillStyle = borderOuter;
    uiCtx.fillRect(x + 4, y, w - 8, h);
    uiCtx.fillRect(x, y + 4, w, h - 8);
    uiCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

    // Fundo interno
    uiCtx.fillStyle = bg;
    uiCtx.fillRect(x + 4, y + 4, w - 8, h - 8);

    // Relevo interno
    uiCtx.fillStyle = borderInner;
    uiCtx.fillRect(x + 6, y + 4, w - 12, 2);
    uiCtx.fillRect(x + 4, y + 6, 2, h - 12);

    if (active) {
      // Detalhes irregulares dourados nos 4 cantos para card selecionado
      uiCtx.fillStyle = '#fef08a';
      uiCtx.fillRect(x + 2, y + 2, 8, 4);
      uiCtx.fillRect(x + 2, y + 2, 4, 8);
      uiCtx.fillRect(x + w - 10, y + 2, 8, 4);
      uiCtx.fillRect(x + w - 6, y + 2, 4, 8);
      uiCtx.fillRect(x + 2, y + h - 6, 8, 4);
      uiCtx.fillRect(x + 2, y + h - 10, 4, 8);
      uiCtx.fillRect(x + w - 10, y + h - 6, 8, 4);
      uiCtx.fillRect(x + w - 6, y + h - 10, 4, 8);
    }
    uiCtx.restore();
  }

  // Pequena base rustica em pixel art (pedra/grama/terra) sob os pes do heroi
  function drawHeroPedestalBase(uiCtx, cxMid, pedY, heroId, active) {
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;
    const bx = Math.round(cxMid - 54);
    const by = Math.round(pedY);
    // Sombra dura
    uiCtx.fillStyle = '#050811';
    uiCtx.fillRect(bx - 4, by + 10, 116, 4);
    // Camada de terra/pedra escura
    uiCtx.fillStyle = '#292524';
    uiCtx.fillRect(bx, by + 4, 108, 7);
    uiCtx.fillStyle = '#44403c';
    uiCtx.fillRect(bx + 6, by + 5, 16, 3);
    uiCtx.fillRect(bx + 44, by + 6, 22, 3);
    uiCtx.fillRect(bx + 82, by + 5, 14, 3);
    // Topo tematico (grama/pedra/dourado)
    const topCol = heroId === 'kael' ? '#15803d' : (heroId === 'ignis' ? '#7c2d12' : (heroId === 'theron' ? '#a16207' : '#475569'));
    const hiCol = heroId === 'kael' ? '#4ade80' : (heroId === 'ignis' ? '#ea580c' : (heroId === 'theron' ? '#facc15' : '#94a3b8'));
    uiCtx.fillStyle = topCol;
    uiCtx.fillRect(bx - 2, by, 112, 5);
    uiCtx.fillStyle = active ? hiCol : '#64748b';
    for (let gx = 0; gx < 108; gx += 8) {
      uiCtx.fillRect(bx + gx, by, 4, 2);
    }
    uiCtx.restore();
  }

  function drawCrownCrest(uiCtx, cx, cy) {
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;
    const x = Math.round(cx);
    const y = Math.round(cy);

    // Moldura dourada ornamentada em pixel art ao redor da coroa
    const fw = 76;
    const fh = 52;
    const fx = x - fw / 2;
    const fy = y - fh / 2 + 2;

    uiCtx.fillStyle = '#09090b';
    uiCtx.fillRect(fx - 2, fy + 4, fw + 4, fh - 8);
    uiCtx.fillRect(fx + 4, fy - 2, fw - 8, fh + 4);
    uiCtx.fillRect(fx + 2, fy + 2, fw - 4, fh - 4);

    uiCtx.fillStyle = '#ca8a04';
    uiCtx.fillRect(fx + 4, fy, fw - 8, fh);
    uiCtx.fillRect(fx, fy + 4, fw, fh - 8);

    uiCtx.fillStyle = '#0f172a';
    uiCtx.fillRect(fx + 4, fy + 4, fw - 8, fh - 8);

    // Borda dourada brilhante e cantos ornamentados
    uiCtx.fillStyle = '#facc15';
    uiCtx.fillRect(fx + 6, fy + 2, fw - 12, 2);
    uiCtx.fillRect(fx + 6, fy + fh - 4, fw - 12, 2);
    uiCtx.fillRect(fx + 2, fy + 6, 2, fh - 12);
    uiCtx.fillRect(fx + fw - 4, fy + 6, 2, fh - 12);

    // Gemas nos 4 cantos da moldura
    uiCtx.fillStyle = '#fef08a';
    uiCtx.fillRect(fx + 2, fy + 2, 6, 6);
    uiCtx.fillRect(fx + fw - 8, fy + 2, 6, 6);
    uiCtx.fillRect(fx + 2, fy + fh - 8, 6, 6);
    uiCtx.fillRect(fx + fw - 8, fy + fh - 8, 6, 6);
    uiCtx.fillStyle = '#22c55e';
    uiCtx.fillRect(fx + 4, fy + 4, 2, 2);
    uiCtx.fillRect(fx + fw - 6, fy + 4, 2, 2);
    uiCtx.fillRect(fx + 4, fy + fh - 6, 2, 2);
    uiCtx.fillRect(fx + fw - 6, fy + fh - 6, 2, 2);

    // Coroa amarela central em pixel art com contorno
    uiCtx.fillStyle = '#facc15';
    uiCtx.fillRect(x - 20, y + 8, 40, 6);
    uiCtx.fillRect(x - 20, y - 2, 7, 10);
    uiCtx.fillRect(x - 4, y - 9, 8, 17);
    uiCtx.fillRect(x + 13, y - 2, 7, 10);
    uiCtx.fillStyle = '#fef08a';
    uiCtx.fillRect(x - 2, y - 7, 4, 4);
    uiCtx.fillRect(x - 18, y, 3, 3);
    uiCtx.fillRect(x + 15, y, 3, 3);
    uiCtx.fillStyle = '#ef4444';
    uiCtx.fillRect(x - 2, y + 9, 4, 4);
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
    } else if (weaponType === 'slash') {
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

  function drawPixelDitherBand(ctx, yStart, height, colTop, colBot) {
    ctx.fillStyle = colTop;
    ctx.fillRect(0, yStart, W, height);
    ctx.fillStyle = colBot;
    for (let y = 0; y < height; y += 2) {
      const offset = (y / 2) % 2 === 0 ? 0 : 2;
      for (let x = offset; x < W; x += 4) {
        ctx.fillRect(x, yStart + y, 2, 2);
      }
    }
  }

  function drawPixelMountainLayer(ctx, baseLine, peaks, fillCol, rimCol) {
    for (let x = 0; x < W; x += 2) {
      let h = 0;
      for (let i = 0; i < peaks.length; i++) {
        const p = peaks[i];
        const dist = Math.abs(x - p.x);
        if (dist < p.halfW) {
          const ph = Math.floor((1 - dist / p.halfW) * p.h / 2) * 2;
          if (ph > h) h = ph;
        }
      }
      if (h > 0) {
        ctx.fillStyle = fillCol;
        ctx.fillRect(x, baseLine - h, 2, h);
        if (rimCol) {
          ctx.fillStyle = rimCol;
          ctx.fillRect(x, baseLine - h, 2, 2);
        }
      }
    }
  }

  function renderTitle(ctx, uiCtx, tick, classes) {
    ensureHoverListener();
    const T = K8.UI.Theme;
    const dt = lastTick > 0 ? Math.min(0.1, Math.max(0, tick - lastTick)) : 0;
    lastTick = tick;
    if (onlineNoticeTimer > 0) onlineNoticeTimer = Math.max(0, onlineNoticeTimer - dt);

    // 1. Ceu noturno em faixas pixeladas + dithering retro no horizonte
    ctx.fillStyle = '#060917';
    ctx.fillRect(0, 0, W, 64);
    drawPixelDitherBand(ctx, 64, 14, '#060917', '#0e1333');
    ctx.fillStyle = '#0e1333';
    ctx.fillRect(0, 78, W, 62);
    drawPixelDitherBand(ctx, 140, 14, '#0e1333', '#181a47');
    ctx.fillStyle = '#181a47';
    ctx.fillRect(0, 154, W, 56);
    drawPixelDitherBand(ctx, 210, 16, '#181a47', '#291d54');
    ctx.fillStyle = '#291d54';
    ctx.fillRect(0, 226, W, GY - 226);

    // Estrelas pixeladas de diferentes tamanhos piscando suavemente
    for (let i = 0; i < 82; i++) {
      const sx = (i * 67 + 11) % W;
      const sy = 8 + (i * 37) % 172;
      const blink = Math.sin(tick * (1.8 + (i % 4) * 0.6) + i * 1.3);
      if (blink > -0.35) {
        const bright = blink > 0.45;
        ctx.fillStyle = i % 5 === 0
          ? (bright ? '#fef08a' : 'rgba(254, 240, 138, 0.55)')
          : (bright ? '#f8fafc' : 'rgba(226, 232, 240, 0.45)');
        if (i % 13 === 0 && bright) {
          // Estrela em cruz (+)
          ctx.fillRect(sx - 1, sy, 3, 1);
          ctx.fillRect(sx, sy - 1, 1, 3);
        } else {
          const size = i % 9 === 0 ? 2 : 1;
          ctx.fillRect(sx, sy, size, size);
        }
      }
    }

    // Lua cheia pixelada com halo em degraus
    ctx.fillStyle = 'rgba(254,240,138,0.10)';
    ctx.fillRect(W / 2 - 28, 18, 56, 56);
    ctx.fillStyle = 'rgba(254,240,138,0.18)';
    ctx.fillRect(W / 2 - 22, 24, 44, 44);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(W / 2 - 14, 30, 28, 32);
    ctx.fillRect(W / 2 - 16, 32, 32, 28);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(W / 2 - 10, 34, 20, 24);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(W / 2 - 6, 38, 4, 4);
    ctx.fillRect(W / 2 + 4, 46, 5, 4);

    // Montanhas pixeladas em camadas
    drawPixelMountainLayer(
      ctx,
      GY - 14,
      [
        { x: 55, halfW: 85, h: 78 },
        { x: 195, halfW: 95, h: 94 },
        { x: 345, halfW: 90, h: 82 },
        { x: 485, halfW: 100, h: 98 },
        { x: 605, halfW: 80, h: 74 },
      ],
      '#121536',
      '#1e2352'
    );
    drawPixelMountainLayer(
      ctx,
      GY - 10,
      [
        { x: 10, halfW: 65, h: 50 },
        { x: 130, halfW: 72, h: 58 },
        { x: 265, halfW: 68, h: 52 },
        { x: 410, halfW: 78, h: 62 },
        { x: 550, halfW: 75, h: 56 },
      ],
      '#191b42',
      '#282c61'
    );

    // 2. Terreno pixel art: arbustos em silhueta, grama texturizada e terra escura
    ctx.fillStyle = '#0c1f19';
    ctx.fillRect(0, GY - 20, W, 20);
    for (let bx = 0; bx < W; bx += 14) {
      const bh = 6 + ((bx * 7) % 10);
      ctx.fillStyle = '#112c22';
      ctx.fillRect(bx, GY - 12 - bh, 12, bh + 6);
      ctx.fillStyle = '#163a2c';
      ctx.fillRect(bx + 2, GY - 14 - bh, 8, 4);
    }

    // Camada de grama texturizada + base de terra escura
    ctx.fillStyle = '#1e4d2b';
    ctx.fillRect(0, GY - 8, W, 6);
    for (let gx = 0; gx < W; gx += 4) {
      ctx.fillStyle = (gx / 4) % 2 === 0 ? '#2d6a3e' : '#163a21';
      ctx.fillRect(gx, GY - 9 - ((gx % 12 === 0) ? 2 : 0), 2, 3);
    }
    ctx.fillStyle = '#271b14';
    ctx.fillRect(0, GY - 2, W, 4);
    ctx.fillStyle = '#3b281c';
    for (let dx = 4; dx < W; dx += 18) {
      ctx.fillRect(dx, GY - 1, 4, 2);
    }

    // Fogueira 8-bit central animada (pedras, troncos, chamas, faiscas e brilho quente)
    const f = Math.floor(tick * 10) % 3;
    const fAlt = Math.floor(tick * 14) % 2;
    ctx.fillStyle = 'rgba(251, 146, 60, 0.12)';
    ctx.fillRect(W / 2 - 66, GY - 64, 132, 62);
    ctx.fillStyle = 'rgba(251, 146, 60, 0.20)';
    ctx.fillRect(W / 2 - 42, GY - 44, 84, 42);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
    ctx.fillRect(W / 2 - 22, GY - 28, 44, 26);

    // Anel de pedras e troncos cruzados
    ctx.fillStyle = '#475569';
    ctx.fillRect(W / 2 - 12, GY - 5, 24, 3);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(W / 2 - 10, GY - 5, 4, 2);
    ctx.fillRect(W / 2 + 6, GY - 5, 4, 2);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(W / 2 - 9, GY - 7, 18, 3);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(W / 2 - 7, GY - 8, 14, 2);

    // Chamas em camadas (vermelho, laranja, amarelo, nucleo claro)
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(W / 2 - 8, GY - 16 - f, 16, 10 + f);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(W / 2 - 6 + fAlt, GY - 19 - f, 11, 12 + f);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(W / 2 - 4, GY - 14 - fAlt, 8, 8);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(W / 2 - 2, GY - 11, 4, 4);

    for (let e = 0; e < 10; e++) {
      const life = ((tick * 0.8 + e * 0.19) % 1);
      const ex = Math.round(W / 2 + Math.sin(tick * 3.5 + e * 2.1) * (4 + life * 12));
      const ey = Math.round(GY - 15 - life * 50);
      ctx.fillStyle = life < 0.45 ? '#fef08a' : (life < 0.75 ? '#fb923c' : 'rgba(220, 38, 38, 0.7)');
      ctx.fillRect(ex, ey, 1, 1);
    }

    // 3. 4 classes voltadas para a fogueira com animacao idle sutil
    const previewChars = classes.map((c) => c.characters[0]);
    previewChars.forEach((ch, idx) => {
      const px = idx < 2 ? 150 + idx * 72 : 418 + (idx - 2) * 72;
      const facing = idx < 2 ? 1 : -1;
      const breathBob = Math.floor(tick * 3 + idx * 1.4) % 2 === 0 ? 0 : -1;
      const stepAlt = Math.floor(tick * 2.5 + idx) % 4 === 0 ? 'walk1' : 'idle';
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(px - 12, GY - 5, 24, 3);
      K8.Sprites.draw(ctx, 'hero_' + ch.id + '_' + stepAlt, px, GY - 5, facing, 2, breathBob);
    });

    // Agua refletindo fogueira e herois abaixo da margem
    ctx.fillStyle = '#081221';
    ctx.fillRect(0, GY + 2, W, H - (GY + 2));
    ctx.fillStyle = 'rgba(251,146,60,0.22)';
    for (let y = 4; y < 44; y += 4) {
      const wave = Math.round(Math.sin(tick * 4 + y) * 5);
      ctx.fillRect(W / 2 - 22 + wave, GY + y, 44 - y * 0.8, 2);
    }
    previewChars.forEach((ch, idx) => {
      const px = idx < 2 ? 150 + idx * 72 : 418 + (idx - 2) * 72;
      const wave = Math.round(Math.sin(tick * 3.5 + idx) * 2);
      ctx.fillStyle = ch.palette ? ch.palette.robe : 'rgba(148,163,184,0.3)';
      ctx.globalAlpha = 0.24;
      ctx.fillRect(px - 6 + wave, GY + 6, 12, 10);
      ctx.fillRect(px - 4 - wave, GY + 18, 8, 6);
      ctx.globalAlpha = 1;
    });

    // 4. Brasao ornamentado e titulo central em 1280x720
    drawCrownCrest(uiCtx, UW / 2, 106);
    T.text(uiCtx, 'REINO 8-BIT', UW / 2, 186, 66, '#facc15', 'center', '900');

    uiCtx.fillStyle = 'rgba(250, 204, 21, 0.55)';
    uiCtx.fillRect(UW / 2 - 260, 199, 520, 2);
    T.text(uiCtx, 'NOVAS TERRAS  •  4 CLASSES ÚNICAS & BOSS TESTE', UW / 2, 228, 20, '#e2e8f0', 'center', '700');

    // Botao Configuracoes no canto superior direito (borda chanfrada pixel art)
    const hovCfg = inRect(hoverX, hoverY, BTN_TITLE_CFG);
    drawPixelRpgButton(
      uiCtx,
      BTN_TITLE_CFG,
      hovCfg ? '#1e293b' : '#0f172a',
      hovCfg ? '#facc15' : '#475569',
      'rgba(255,255,255,0.14)',
      'rgba(0,0,0,0.45)',
      null,
      hovCfg
    );
    T.text(uiCtx, 'CONFIGS [O]', BTN_TITLE_CFG.x + BTN_TITLE_CFG.w / 2, 43, 14, hovCfg ? '#fef08a' : '#cbd5e1', 'center', '800');

    // Aviso estilizado ao clicar em ONLINE
    if (onlineNoticeTimer > 0) {
      T.box(uiCtx, UW / 2 - 280, 492, 560, 74, 'rgba(15, 23, 42, 0.96)', '#a855f7', 10);
      T.text(uiCtx, 'MODO CO-OP & ONLINE EM DESENVOLVIMENTO', UW / 2, 522, 16, '#f3e8ff', 'center', '900');
      T.text(uiCtx, 'Em breve você poderá defender o reino com amigos!', UW / 2, 548, 13, '#cbd5e1', 'center', '600');
    }

    // Botao UM JOGADOR (moldura dourada ornamentada + cantos verdes + fundo esmeralda)
    const hovSingle = inRect(hoverX, hoverY, BTN_SINGLE);
    const pulseBorder = hovSingle ? '#fef08a' : (Math.floor(tick * 3) % 2 === 0 ? '#facc15' : '#eab308');
    drawPixelRpgButton(
      uiCtx,
      BTN_SINGLE,
      hovSingle ? '#059669' : '#047857',
      pulseBorder,
      'rgba(167, 243, 208, 0.35)',
      'rgba(6, 78, 59, 0.75)',
      '#16a34a',
      hovSingle
    );
    T.text(uiCtx, 'UM JOGADOR', BTN_SINGLE.x + BTN_SINGLE.w / 2, BTN_SINGLE.y + 36, 21, '#ffffff', 'center', '900');

    // Botao ONLINE (visual secundario/desabilitado em pixel art + tag EM BREVE)
    const hovOnline = inRect(hoverX, hoverY, BTN_ONLINE);
    drawPixelRpgButton(
      uiCtx,
      BTN_ONLINE,
      hovOnline ? '#1e293b' : '#0f172a',
      hovOnline ? '#a855f7' : '#475569',
      'rgba(255,255,255,0.08)',
      'rgba(2, 6, 23, 0.65)',
      null,
      hovOnline
    );
    T.text(uiCtx, 'ONLINE', BTN_ONLINE.x + BTN_ONLINE.w / 2 - 30, BTN_ONLINE.y + 36, 21, hovOnline ? '#f3e8ff' : '#94a3b8', 'center', '900');
    drawPixelRpgButton(
      uiCtx,
      { x: BTN_ONLINE.x + BTN_ONLINE.w - 88, y: BTN_ONLINE.y + 16, w: 74, h: 26 },
      '#3b0764',
      '#a855f7',
      'rgba(216,180,254,0.2)',
      'rgba(0,0,0,0.4)',
      null,
      false
    );
    T.text(uiCtx, 'EM BREVE', BTN_ONLINE.x + BTN_ONLINE.w - 51, BTN_ONLINE.y + 33, 10, '#f3e8ff', 'center', '800');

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

  function renderSelect(ctx, uiCtx, tick, classes, selClassIdx) {
    ensureHoverListener();
    const T = K8.UI.Theme;
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;

    // 1. Fundo noturno com dithering manual + estrelas + montanhas em blocos
    ctx.fillStyle = '#060917';
    ctx.fillRect(0, 0, W, 96);
    drawPixelDitherBand(ctx, 96, 16, '#060917', '#0e1333');
    ctx.fillStyle = '#0e1333';
    ctx.fillRect(0, 112, W, 92);
    drawPixelDitherBand(ctx, 204, 16, '#0e1333', '#191b47');
    ctx.fillStyle = '#191b47';
    ctx.fillRect(0, 220, W, H - 220);

    for (let i = 0; i < 64; i++) {
      const sx = (i * 73 + 7) % W;
      const sy = (i * 41 + 5) % (H - 90);
      const blink = Math.sin(tick * (1.7 + (i % 3) * 0.6) + i);
      if (blink > -0.25) {
        ctx.fillStyle = i % 7 === 0 ? '#fef08a' : 'rgba(248, 250, 252, 0.72)';
        ctx.fillRect(sx, sy, i % 11 === 0 ? 2 : 1, i % 11 === 0 ? 2 : 1);
      }
    }

    drawPixelMountainLayer(
      ctx,
      H,
      [
        { x: 60, halfW: 110, h: 110 },
        { x: 240, halfW: 120, h: 132 },
        { x: 430, halfW: 115, h: 118 },
        { x: 590, halfW: 100, h: 98 },
      ],
      '#0e122b',
      '#1a2048'
    );
    drawPixelMountainLayer(
      ctx,
      H,
      [
        { x: 140, halfW: 95, h: 74 },
        { x: 340, halfW: 105, h: 86 },
        { x: 520, halfW: 100, h: 78 },
      ],
      '#141838',
      '#232959'
    );

    // Botao Voltar (canto superior esquerdo)
    const hovBack = inRect(hoverX, hoverY, BTN_SELECT_BACK);
    drawPixelRpgButton(
      uiCtx,
      BTN_SELECT_BACK,
      hovBack ? '#1e293b' : '#0f172a',
      hovBack ? '#facc15' : '#475569',
      'rgba(255,255,255,0.14)',
      'rgba(0,0,0,0.45)',
      null,
      hovBack
    );
    T.text(uiCtx, '← VOLTAR [ESC]', BTN_SELECT_BACK.x + BTN_SELECT_BACK.w / 2, 42, 13, hovBack ? '#fef08a' : '#cbd5e1', 'center', '800');

    // Titulo com contorno preto forte
    T.text(uiCtx, 'ESCOLHA SUA CLASSE E HERÓI', UW / 2 - 2, 44, 31, '#09090b', 'center', '900');
    T.text(uiCtx, 'ESCOLHA SUA CLASSE E HERÓI', UW / 2 + 2, 44, 31, '#09090b', 'center', '900');
    T.text(uiCtx, 'ESCOLHA SUA CLASSE E HERÓI', UW / 2, 42, 31, '#09090b', 'center', '900');
    T.text(uiCtx, 'ESCOLHA SUA CLASSE E HERÓI', UW / 2, 44, 31, '#facc15', 'center', '900');
    T.text(uiCtx, 'Um guardião exclusivo para cada estilo de combate', UW / 2, 70, 14, '#cbd5e1', 'center', '700');

    // Botao Configs (canto superior direito)
    const hovCfg = inRect(hoverX, hoverY, BTN_SELECT_CFG);
    drawPixelRpgButton(
      uiCtx,
      BTN_SELECT_CFG,
      hovCfg ? '#1e293b' : '#0f172a',
      hovCfg ? '#facc15' : '#475569',
      'rgba(255,255,255,0.14)',
      'rgba(0,0,0,0.45)',
      null,
      hovCfg
    );
    T.text(uiCtx, 'CONFIGS [O]', BTN_SELECT_CFG.x + BTN_SELECT_CFG.w / 2, 42, 13, hovCfg ? '#fef08a' : '#cbd5e1', 'center', '800');

    // 4 cards lado a lado em 1280x720
    const cw = 288;
    const gap = 20;
    const startX = 34;
    let hovAnyCard = false;

    classes.forEach((cls, i) => {
      const ch = cls.characters[0];
      const cx = startX + i * (cw + gap);
      const cy = 90;
      const chH = 436;
      const active = i === selClassIdx;
      const hovered = inRect(hoverX, hoverY, { x: cx, y: cy, w: cw, h: chH });
      if (hovered) hovAnyCard = true;
      const pulse = active ? (Math.floor(tick * 4) % 2) : 0;

      // Card selecionado: borda dourada grossa/irregular | Inativos: pedra/metal escuro
      const cardBg = active ? '#131d3b' : (hovered ? '#111a34' : '#0b101d');
      const borderOuter = active ? (pulse ? '#fef08a' : '#eab308') : (hovered ? '#94a3b8' : '#334155');
      const borderInner = active ? 'rgba(254, 240, 138, 0.28)' : (hovered ? 'rgba(148, 163, 184, 0.2)' : 'rgba(255,255,255,0.06)');
      drawPixelCardFrame(uiCtx, cx, cy, cw, chH, cardBg, borderOuter, borderInner, active);

      // Cabecalho da classe + atalho [1-4]
      const hdrBg = active ? cls.color : (hovered ? '#1e293b' : '#131926');
      const hdrBorder = active ? '#fef08a' : (hovered ? '#64748b' : '#293548');
      drawPixelRpgButton(
        uiCtx,
        { x: cx + 12, y: cy + 10, w: cw - 24, h: 32 },
        hdrBg,
        hdrBorder,
        'rgba(255,255,255,0.2)',
        'rgba(0,0,0,0.35)',
        null,
        false
      );
      T.text(uiCtx, cls.name.toUpperCase(), cx + cw / 2, cy + 32, 17, active ? '#09090b' : (hovered ? cls.color : '#94a3b8'), 'center', '900');
      T.text(uiCtx, '[' + (i + 1) + ']', cx + cw - 22, cy + 31, 11, active ? '#09090b' : '#64748b', 'right', '800');

      // Vitrine pixelada sem gradientes suaves
      drawPixelRpgButton(
        uiCtx,
        { x: cx + 22, y: cy + 50, w: cw - 44, h: 124 },
        active ? '#080e1f' : '#060a14',
        active ? '#475569' : '#1e293b',
        'rgba(255,255,255,0.05)',
        'rgba(0,0,0,0.6)',
        null,
        false
      );

      const cxMid = cx + cw / 2;
      const pedY = cy + 158;

      // Faiscas/particulas subindo da base do heroi (destaque especial no ativo ou hover)
      if (active || hovered) {
        const pCol = ch.id === 'ignis' ? '#fb923c' : (ch.id === 'kael' ? '#a3e635' : (ch.id === 'theron' ? '#fde047' : '#38bdf8'));
        const pCol2 = ch.id === 'ignis' ? '#fef08a' : pCol;
        for (let p = 0; p < 8; p++) {
          const life = (tick * 0.95 + p * 0.14) % 1;
          const px = cxMid + Math.round(Math.sin(tick * 3.2 + p * 1.9) * 48);
          const py = Math.round(pedY - 8 - life * 96);
          uiCtx.fillStyle = p % 2 === 0 ? pCol : pCol2;
          uiCtx.globalAlpha = (1 - life) * 0.9;
          uiCtx.fillRect(px, py, 4, 4);
        }
        uiCtx.globalAlpha = 1;
      }

      // Base rustica sob os pes do heroi (pedra/grama/terra em pixel art)
      drawHeroPedestalBase(uiCtx, cxMid, pedY, ch.id, active || hovered);

      const animStep = Math.floor(tick * 6) % 3;
      const frame = (active || hovered) ? (animStep === 0 ? 'idle' : (animStep === 1 ? 'walk1' : 'walk2')) : 'idle';
      const scale = (ch.visual && ch.visual.uiScale) || 5;
      uiCtx.save();
      uiCtx.imageSmoothingEnabled = false;
      if (!active && !hovered) uiCtx.globalAlpha = 0.78;
      K8.Sprites.draw(uiCtx, 'hero_' + ch.id + '_' + frame, cxMid, pedY + 2, 1, scale, 0);
      uiCtx.restore();

      // Nome e subtitulo descritivo com quebra de linha segura dentro do card
      T.text(uiCtx, ch.name.split(',')[0], cxMid, cy + 198, 19, active ? '#fef08a' : (hovered ? '#f8fafc' : '#94a3b8'), 'center', '900');

      const descTxt = ch.title + (ch.personality ? ' • ' + ch.personality : '');
      uiCtx.save();
      uiCtx.beginPath();
      uiCtx.rect(cx + 12, cy + 204, cw - 24, 44);
      uiCtx.clip();
      T.wrapText(uiCtx, descTxt, cxMid, cy + 216, cw - 30, 13, 10, active ? cls.color : (hovered ? '#cbd5e1' : '#64748b'), 'center', '700');
      uiCtx.restore();

      // Barras de status em blocos retangulares segmentados (sem gradiente)
      const stats = [
        ['VIDA', ch.hp / 240, '#ef4444', ch.hp],
        ['DANO', ch.damage / 38, '#f97316', ch.damage],
        ['VELOC', ch.speed / 130, '#22c55e', ch.speed],
        ['ALCANCE', ch.range / 260, '#38bdf8', ch.range],
      ];
      const totalBlocks = 10;
      const blockW = 12;
      const blockGap = 3;
      stats.forEach(([lbl, pct, col, val], si) => {
        const sy = cy + 256 + si * 20;
        T.text(uiCtx, lbl, cx + 16, sy + 11, 11, active || hovered ? '#cbd5e1' : '#64748b', 'left', '700');
        const filled = Math.min(totalBlocks, Math.max(1, Math.round(pct * totalBlocks)));
        for (let b = 0; b < totalBlocks; b++) {
          const bx = cx + 82 + b * (blockW + blockGap);
          uiCtx.fillStyle = b < filled ? (active || hovered ? col : '#475569') : '#151c2c';
          uiCtx.fillRect(bx, sy + 2, blockW, 10);
          if (b < filled && (active || hovered)) {
            uiCtx.fillStyle = 'rgba(255,255,255,0.28)';
            uiCtx.fillRect(bx, sy + 2, blockW, 2);
          }
        }
        T.text(uiCtx, String(val), cx + 272, sy + 11, 11, active || hovered ? '#f8fafc' : '#64748b', 'right', '700');
      });

      // Habilidade especial em retangulo escuro / pergaminho pixelado
      drawPixelRpgButton(
        uiCtx,
        { x: cx + 12, y: cy + 342, w: cw - 24, h: 74 },
        active ? '#16120e' : '#0c101b',
        active ? '#a16207' : '#1e293b',
        'rgba(250, 204, 21, 0.10)',
        'rgba(0,0,0,0.5)',
        null,
        false
      );
      drawWeaponBadge(uiCtx, ch.weaponType, cx + 20, cy + 350, active ? cls.color : '#475569');
      T.text(uiCtx, ch.specialName, cx + 48, cy + 365, 13, active ? '#fde047' : '#38bdf8', 'left', '800');
      uiCtx.save();
      uiCtx.beginPath();
      uiCtx.rect(cx + 18, cy + 372, cw - 36, 40);
      uiCtx.clip();
      T.wrapText(uiCtx, ch.specialDesc, cx + 20, cy + 384, cw - 40, 14, 11, active || hovered ? '#e2e8f0' : '#64748b', 'left', '600');
      uiCtx.restore();

      // Placa rustica "✓ SELECIONADO" com sombra dura na base do card
      if (active) {
        uiCtx.fillStyle = 'rgba(0,0,0,0.72)';
        uiCtx.fillRect(cx + cw / 2 - 72, cy + chH - 10, 152, 24);
        drawPixelRpgButton(
          uiCtx,
          { x: cx + cw / 2 - 76, y: cy + chH - 14, w: 152, h: 24 },
          '#ca8a04',
          '#fef08a',
          'rgba(255,255,255,0.35)',
          'rgba(113,63,18,0.8)',
          null,
          false
        );
        T.text(uiCtx, '✓ SELECIONADO', cxMid, cy + chH + 3, 12, '#09090b', 'center', '900');
      }
    });

    // Painel de objetivo & controles em pixel art
    drawPixelRpgButton(
      uiCtx,
      { x: 34, y: 544, w: UW - 68, h: 80 },
      '#0b1120',
      '#475569',
      'rgba(255,255,255,0.08)',
      'rgba(0,0,0,0.55)',
      null,
      false
    );
    T.text(uiCtx, 'OBJETIVO: Evolua a Fogueira, recrute aldeões, derrube árvores [E], erga muralhas e destrua os 2 Portais!', UW / 2, 574, 15, '#fde047', 'center', '700');
    T.text(uiCtx, 'A/D ou ←/→: Mover / Escolher  |  SHIFT: Correr  |  E / S: Construir & Recrutar  |  ESPAÇO / J: Atacar  |  K: Especial  |  B: Boss Teste', UW / 2, 603, 13, '#cbd5e1', 'center', '600');

    // Botao ALEATORIO (cinza com dado 16x16 em pixel art)
    const hovRandom = inRect(hoverX, hoverY, BTN_SELECT_RANDOM);
    drawPixelRpgButton(
      uiCtx,
      BTN_SELECT_RANDOM,
      hovRandom ? '#475569' : '#334155',
      hovRandom ? '#fef08a' : '#64748b',
      'rgba(255,255,255,0.22)',
      'rgba(15,23,42,0.75)',
      null,
      hovRandom
    );
    drawPixelDice(uiCtx, BTN_SELECT_RANDOM.x + 16, BTN_SELECT_RANDOM.y + 20);
    T.text(uiCtx, 'ALEATÓRIO', BTN_SELECT_RANDOM.x + 102, 677, 15, '#f8fafc', 'center', '900');

    // Botao principal INICIAR AVENTURA [ENTER] (verde volumoso, moldura dourada, relevo 3D pixel)
    const hovStart = inRect(hoverX, hoverY, BTN_SELECT_START);
    drawPixelRpgButton(
      uiCtx,
      BTN_SELECT_START,
      hovStart ? '#16a34a' : '#15803d',
      hovStart ? '#fef08a' : '#facc15',
      'rgba(187, 247, 208, 0.42)',
      'rgba(5, 46, 22, 0.82)',
      '#22c55e',
      hovStart
    );
    T.text(uiCtx, 'INICIAR AVENTURA [ENTER]', BTN_SELECT_START.x + BTN_SELECT_START.w / 2, 678, 20, '#ffffff', 'center', '900');

    uiCtx.restore();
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

    const cw = 288;
    const gap = 20;
    const startX = 34;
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
