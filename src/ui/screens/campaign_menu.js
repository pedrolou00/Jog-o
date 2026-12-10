// Tela de campanhas: inicia uma campanha nova e mantém os espaços de save inativos.
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.CampaignMenu = (function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const UW = W * K8.CONFIG.UI_SCALE;
  const UH = H * K8.CONFIG.UI_SCALE;
  const options = [
    { key: 'new', rect: { x: 481, y: 216, w: 387, h: 104 } },
    { key: 0, rect: { x: 481, y: 324, w: 387, h: 77 } },
    { key: 1, rect: { x: 481, y: 402, w: 387, h: 81 } },
    { key: 2, rect: { x: 481, y: 484, w: 387, h: 84 } },
    { key: 'back', rect: { x: 554, y: 574, w: 244, h: 90 } },
  ];
  const background = new Image();
  background.src = 'src/ui/screens/assets/campaign-menu.jpg';
  let pointerX = -1;
  let pointerY = -1;
  let hover = -1;
  let easedHover = [1, 0, 0, 0, 0];
  let panX = 0;
  let panY = 0;
  let lastTick = 0;
  let listenersReady = false;

  function optionAt(x, y) {
    return options.findIndex(({ rect }) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h);
  }

  function hitTest(x, y) {
    const index = optionAt(x, y);
    return index < 0 ? null : options[index].key;
  }

  function ensurePointerListeners() {
    if (listenersReady) return;
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return;
    listenersReady = true;
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / rect.width) * UW;
      pointerY = ((event.clientY - rect.top) / rect.height) * UH;
      hover = optionAt(pointerX, pointerY);
      canvas.style.cursor = hover >= 0 ? 'pointer' : 'default';
    });
    canvas.addEventListener('mouseleave', () => {
      pointerX = -1;
      pointerY = -1;
      hover = -1;
      canvas.style.cursor = 'default';
    });
  }

  function drawGlow(ctx, rect, strength, tick, color) {
    if (strength < 0.015) return;
    const pulse = 1 + Math.sin(tick * 3.1) * 0.05;
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const rx = rect.w * 0.64 * pulse;
    const ry = rect.h * 1.3 * pulse;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    glow.addColorStop(0, `${color}${Math.round(strength * 42).toString(16).padStart(2, '0')}`);
    glow.addColorStop(0.64, `${color}${Math.round(strength * 18).toString(16).padStart(2, '0')}`);
    glow.addColorStop(1, `${color}00`);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = glow;
    ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    ctx.restore();
  }

  function render(ctx, uiCtx, tick, selected, noticeTimer) {
    ensurePointerListeners();
    const dt = lastTick > 0 ? Math.min(0.1, Math.max(0, tick - lastTick)) : 0.016;
    lastTick = tick;
    const focus = hover >= 0 ? hover : selected;
    const targetPanX = pointerX >= 0 ? ((pointerX / UW) - 0.5) * -5 : Math.sin(tick * 0.28) * 1.5;
    const targetPanY = pointerY >= 0 ? ((pointerY / UH) - 0.5) * -3 : Math.cos(tick * 0.22);
    panX += (targetPanX - panX) * Math.min(1, dt * 3.5);
    panY += (targetPanY - panY) * Math.min(1, dt * 3.5);
    easedHover = easedHover.map((value, index) => value + ((index === focus ? 1 : 0) - value) * Math.min(1, dt * 7));

    ctx.fillStyle = '#1c211c';
    ctx.fillRect(0, 0, W, H);
    if (background.complete && background.naturalWidth > 0) {
      const zoom = 1.035 + Math.sin(tick * 0.2) * 0.003;
      const dw = W * zoom;
      const dh = H * zoom;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(background, (W - dw) / 2 + panX, (H - dh) / 2 + panY, dw, dh);
      ctx.restore();
    }

    // Poeira dourada sutil acompanha o vento sobre a plantação.
    for (let i = 0; i < 12; i++) {
      const x = ((i * 57 + tick * (i % 2 ? 5 : -3)) % W + W) % W;
      const y = 63 + ((i * 31 + tick * 1.4) % 240);
      ctx.fillStyle = `rgba(255, 222, 144, ${(0.1 + 0.12 * (0.5 + 0.5 * Math.sin(tick * 1.9 + i))).toFixed(2)})`;
      ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
    }

    options.forEach(({ rect }, index) => drawGlow(uiCtx, rect, easedHover[index], tick,
      index === focus ? '#ffcc69' : '#b59a67'));

    const T = K8.UI.Theme;
    T.box(uiCtx, UW / 2 - 303, UH - 49, 606, 34, 'rgba(16, 20, 21, .88)', '#b79e6d', 7);
    T.text(uiCtx, 'SALVAMENTO DE CAMPANHA EM DESENVOLVIMENTO', UW / 2, UH - 27, 12, '#f4dda9', 'center', '800');

    if (noticeTimer > 0) {
      uiCtx.save();
      uiCtx.globalAlpha = Math.min(1, noticeTimer * 2);
      T.box(uiCtx, UW / 2 - 280, 623, 560, 67, 'rgba(15, 20, 24, .96)', '#dfbd76', 8);
      T.text(uiCtx, 'PROGRESSO EM DESENVOLVIMENTO', UW / 2, 650, 17, '#ffe4a3', 'center', '900');
      T.text(uiCtx, 'Os espaços de campanha ainda não podem ser carregados.', UW / 2, 674, 12, '#e5dccb', 'center', '700');
      uiCtx.restore();
    }
  }

  function selectedKey(index) {
    return options[Math.max(0, Math.min(options.length - 1, index))].key;
  }

  return { render, hitTest, selectedKey, optionAt };
})();
