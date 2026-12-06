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

  function renderTitle(ctx, uiCtx, tick, classes) {
    const T = K8.UI.Theme;

    const grad = ctx.createLinearGradient(0, 0, 0, GY);
    grad.addColorStop(0, '#070b1a');
    grad.addColorStop(1, '#261d52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GY);

    for (let i = 0; i < 60; i++) {
      const sx = (i * 67) % W;
      const sy = 12 + (i * 37) % 165;
      if (Math.floor(tick * 3 + i) % 3 !== 0) {
        ctx.fillStyle = 'rgba(255,255,230,0.8)';
        ctx.fillRect(sx, sy, 1, 1);
      }
    }

    // Lua cheia
    ctx.fillStyle = 'rgba(254,240,138,0.16)';
    ctx.fillRect(W / 2 - 26, 20, 52, 52);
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

    // Fogueira
    const f = Math.floor(tick * 10) % 3;
    ctx.fillStyle = 'rgba(251,146,60,0.22)';
    ctx.fillRect(W / 2 - 52, GY - 56, 104, 56);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(W / 2 - 7, GY - 15 - f, 14, 11 + f);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(W / 2 - 3, GY - 11, 6, 7);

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

    // Agua refletindo
    ctx.fillStyle = '#081221';
    ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = 'rgba(251,146,60,0.22)';
    for (let y = 2; y < 44; y += 4) {
      const wave = Math.round(Math.sin(tick * 4 + y) * 5);
      ctx.fillRect(W / 2 - 22 + wave, GY + y, 44 - y * 0.8, 2);
    }

    // Textos nitidos em 1280x720
    T.text(uiCtx, 'REINO 8-BIT', UW / 2, 185, 64, '#facc15', 'center', '900');
    T.text(uiCtx, 'NOVAS TERRAS  •  4 CLASSES ÚNICAS & BOSS TESTE', UW / 2, 224, 22, '#e2e8f0', 'center', '700');

    // Botao Configuracoes no canto superior direito
    T.box(uiCtx, UW - 210, 18, 190, 40, 'rgba(15, 23, 42, 0.85)', '#475569', 6);
    T.text(uiCtx, 'CONFIGS [O]', UW - 115, 44, 15, '#cbd5e1', 'center', '800');

    if (Math.floor(tick * 2.5) % 2 === 0) {
      T.box(uiCtx, UW / 2 - 220, 610, 440, 52, 'rgba(15, 23, 42, 0.92)', '#facc15', 8);
      T.text(uiCtx, 'PRESSIONE ENTER OU CLIQUE PARA JOGAR', UW / 2, 643, 20, '#fef08a', 'center', '800');
    }
  }

  function handleTitleClick(mx, my, actions) {
    if (mx >= UW - 210 && mx <= UW - 20 && my >= 18 && my <= 58) {
      if (actions && actions.openSettings) actions.openSettings();
      return;
    }
    if (actions && actions.goToSelect) actions.goToSelect();
  }

  function renderSelect(ctx, uiCtx, tick, classes, selClassIdx) {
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

    T.text(uiCtx, 'ESCOLHA SUA CLASSE E HERÓI', UW / 2, 46, 32, '#facc15', 'center', '900');
    T.text(uiCtx, 'Um guardião exclusivo para cada estilo de combate', UW / 2, 72, 15, '#94a3b8', 'center', '600');

    // Botao Configs
    T.box(uiCtx, UW - 190, 18, 156, 36, 'rgba(15, 23, 42, 0.9)', '#475569', 6);
    T.text(uiCtx, 'CONFIGS [O]', UW - 112, 42, 14, '#cbd5e1', 'center', '800');

    // 4 cards lado a lado em 1280x720
    const cw = 288;
    const gap = 20;
    const startX = 34;

    classes.forEach((cls, i) => {
      const ch = cls.characters[0];
      const cx = startX + i * (cw + gap);
      const cy = 92;
      const chH = 428;
      const active = i === selClassIdx;

      T.box(uiCtx, cx, cy, cw, chH, active ? 'rgba(19, 32, 66, 0.94)' : 'rgba(13, 20, 40, 0.90)', active ? cls.color : '#334155', 10);

      // Cabecalho da classe
      T.box(uiCtx, cx + 12, cy + 12, cw - 24, 38, active ? cls.color : '#1e293b', active ? '#fef08a' : '#475569', 6);
      T.text(uiCtx, cls.name.toUpperCase(), cx + cw / 2, cy + 38, 19, active ? '#09090b' : cls.color, 'center', '900');

      // Vitrine iluminada (sprite 8-bit 5x nitido diretamente no uiCtx)
      T.box(uiCtx, cx + 24, cy + 60, cw - 48, 146, active ? '#091124' : '#0b1020', active ? '#475569' : '#1e293b', 8);

      const cxMid = cx + cw / 2;
      const pedY = cy + 190;
      const glow = uiCtx.createRadialGradient(cxMid, cy + 135, 6, cxMid, cy + 135, 68);
      glow.addColorStop(0, active ? cls.color + '55' : cls.color + '22');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      uiCtx.fillStyle = glow;
      uiCtx.fillRect(cx + 26, cy + 62, cw - 52, 142);

      uiCtx.fillStyle = active ? '#eab308' : '#475569';
      uiCtx.fillRect(cxMid - 48, pedY, 96, 6);
      uiCtx.fillStyle = '#334155';
      uiCtx.fillRect(cxMid - 56, pedY + 6, 112, 6);

      const frame = active && Math.floor(tick * 5) % 2 === 1 ? 'walk1' : 'idle';
      const scale = (ch.visual && ch.visual.uiScale) || 5;
      uiCtx.save();
      uiCtx.imageSmoothingEnabled = false;
      K8.Sprites.draw(uiCtx, 'hero_' + ch.id + '_' + frame, cxMid, pedY + 2, 1, scale, 0);
      uiCtx.restore();

      T.text(uiCtx, ch.name.split(',')[0], cxMid, cy + 228, 20, active ? '#fef08a' : '#e2e8f0', 'center', '900');
      const themeTxt = (ch.visual && ch.visual.themeLabel) || ch.title;
      T.text(uiCtx, themeTxt, cxMid, cy + 248, 12, cls.color, 'center', '700');

      const stats = [
        ['VIDA', ch.hp / 240, '#ef4444', ch.hp],
        ['DANO', ch.damage / 38, '#f97316', ch.damage],
        ['VELOC', ch.speed / 130, '#22c55e', ch.speed],
        ['ALCANCE', ch.range / 260, '#38bdf8', ch.range],
      ];
      stats.forEach(([lbl, pct, col, val], si) => {
        const sy = cy + 266 + si * 22;
        T.text(uiCtx, lbl, cx + 16, sy + 12, 12, '#cbd5e1', 'left', '700');
        uiCtx.fillStyle = '#1e293b';
        uiCtx.fillRect(cx + 82, sy + 3, 152, 10);
        uiCtx.fillStyle = col;
        uiCtx.fillRect(cx + 82, sy + 3, Math.min(152, Math.round(152 * pct)), 10);
        T.text(uiCtx, String(val), cx + 272, sy + 12, 12, '#f8fafc', 'right', '700');
      });

      T.text(uiCtx, '★ ' + ch.specialName, cx + 16, cy + 368, 14, '#38bdf8', 'left', '800');
      T.wrapText(uiCtx, ch.specialDesc, cx + 16, cy + 388, cw - 32, 16, 12, '#cbd5e1', 'left', '600');

      if (active) {
        T.box(uiCtx, cx + cw / 2 - 74, cy + chH - 16, 148, 24, '#eab308', '#fef08a', 6);
        T.text(uiCtx, '✓ SELECIONADO', cxMid, cy + chH + 1, 12, '#09090b', 'center', '900');
      }
    });

    T.box(uiCtx, 34, 542, UW - 68, 84, 'rgba(15, 23, 42, 0.92)', '#475569', 8);
    T.text(uiCtx, 'OBJETIVO: Evolua a Fogueira, recrute aldeões, derrube árvores [E], erga muralhas e destrua os 2 Portais!', UW / 2, 572, 16, '#fde047', 'center', '700');
    T.text(uiCtx, 'A/D ou ←/→: Mover / Escolher  |  SHIFT: Correr  |  E / S: Construir & Recrutar  |  ESPAÇO / J: Atacar  |  K: Especial  |  B: Boss Teste', UW / 2, 602, 14, '#cbd5e1', 'center', '600');

    T.box(uiCtx, UW / 2 - 200, 642, 400, 56, '#15803d', '#facc15', 8);
    T.text(uiCtx, 'INICIAR AVENTURA [ENTER]', UW / 2, 678, 22, '#ffffff', 'center', '900');
  }

  function handleSelectClick(mx, my, classes, actions) {
    if (mx >= UW - 190 && mx <= UW - 34 && my >= 18 && my <= 54) {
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
    if (my >= 640 && my <= 702 && mx >= UW / 2 - 200 && mx <= UW / 2 + 200) {
      if (actions && actions.startGame) actions.startGame();
    }
  }

  function renderPause(uiCtx) {
    const T = K8.UI.Theme;
    uiCtx.fillStyle = 'rgba(0,0,0,0.62)';
    uiCtx.fillRect(0, 0, UW, UH);
    T.box(uiCtx, UW / 2 - 240, UH / 2 - 90, 480, 180, '#0f172a', '#facc15', 10);
    T.text(uiCtx, 'JOGO PAUSADO', UW / 2, UH / 2 - 30, 28, '#facc15', 'center', '900');
    T.text(uiCtx, 'ESC: Continuar  |  R: Trocar Herói  |  O: Configs', UW / 2, UH / 2 + 24, 17, '#e2e8f0', 'center', '600');
  }

  function renderEnd(uiCtx, isWin, world, player) {
    const T = K8.UI.Theme;
    uiCtx.fillStyle = 'rgba(9, 9, 11, 0.85)';
    uiCtx.fillRect(0, 0, UW, UH);
    T.box(uiCtx, UW / 2 - 360, UH / 2 - 130, 720, 260, '#0f172a', isWin ? '#facc15' : '#ef4444', 12);
    T.text(uiCtx, isWin ? 'REINO LIBERTADO!' : 'A COROA CAIU...', UW / 2, UH / 2 - 55, 34, isWin ? '#facc15' : '#ef4444', 'center', '900');
    T.text(
      uiCtx,
      isWin
        ? 'Você destruiu os Portais da Ganância em ' + world.day + ' dias!'
        : 'Você sobreviveu por ' + world.day + ' dias com ' + player.char.name + '.',
      UW / 2,
      UH / 2 + 5,
      20,
      '#e2e8f0',
      'center',
      '600'
    );
    T.text(uiCtx, 'Pressione ENTER ou R para escolher outro herói', UW / 2, UH / 2 + 65, 17, '#94a3b8', 'center', '700');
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
