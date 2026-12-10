// Primeira tela: seleção entre campanha solo e modo online.
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.ModeSelect = (function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const UW = W * K8.CONFIG.UI_SCALE;
  const UH = H * K8.CONFIG.UI_SCALE;
  const choices = [
    { x: 490, y: 461, w: 360, h: 115 },
    { x: 494, y: 574, w: 352, h: 112 },
  ];
  const background = new Image();
  background.src = 'src/ui/screens/assets/mode-select.jpg';
  let pointerX = -1;
  let pointerY = -1;
  let hover = -1;
  let easedHover = [1, 0];
  let panX = 0;
  let panY = 0;
  let lastTick = 0;
  let listenersReady = false;

  function choiceAt(x, y) {
    return choices.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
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
      hover = choiceAt(pointerX, pointerY);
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
    const pulse = 1 + Math.sin(tick * 3.2) * 0.055;
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const radiusX = rect.w * 0.68 * pulse;
    const radiusY = rect.h * 1.5 * pulse;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radiusX);
    glow.addColorStop(0, `${color}${Math.round(strength * 46).toString(16).padStart(2, '0')}`);
    glow.addColorStop(0.62, `${color}${Math.round(strength * 19).toString(16).padStart(2, '0')}`);
    glow.addColorStop(1, `${color}00`);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = glow;
    ctx.fillRect(cx - radiusX, cy - radiusY, radiusX * 2, radiusY * 2);
    ctx.restore();
  }

  function render(ctx, uiCtx, tick, selected, noticeTimer) {
    ensurePointerListeners();
    const dt = lastTick > 0 ? Math.min(0.1, Math.max(0, tick - lastTick)) : 0.016;
    lastTick = tick;
    const focus = hover >= 0 ? hover : selected;
    const targetPanX = pointerX >= 0 ? ((pointerX / UW) - 0.5) * -5 : Math.sin(tick * 0.32) * 1.5;
    const targetPanY = pointerY >= 0 ? ((pointerY / UH) - 0.5) * -3 : Math.cos(tick * 0.27) * 1;
    panX += (targetPanX - panX) * Math.min(1, dt * 3.5);
    panY += (targetPanY - panY) * Math.min(1, dt * 3.5);
    easedHover = easedHover.map((value, index) => value + ((index === focus ? 1 : 0) - value) * Math.min(1, dt * 7));

    ctx.fillStyle = '#08111b';
    ctx.fillRect(0, 0, W, H);
    if (background.complete && background.naturalWidth > 0) {
      const zoom = 1.035 + Math.sin(tick * 0.22) * 0.003;
      const dw = W * zoom;
      const dh = H * zoom;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(background, (W - dw) / 2 + panX, (H - dh) / 2 + panY, dw, dh);
      ctx.restore();
    }

    // Luzes discretas dão movimento à água sem encobrir a arte nem os rótulos.
    for (let i = 0; i < 10; i++) {
      const x = ((i * 79 + tick * (i % 2 ? 8 : -5)) % W + W) % W;
      const y = 186 + (i * 29) % 52 + Math.sin(tick * 1.4 + i) * 3;
      ctx.fillStyle = `rgba(155, 224, 227, ${(0.12 + 0.16 * (0.5 + 0.5 * Math.sin(tick * 2.4 + i))).toFixed(2)})`;
      ctx.fillRect(Math.round(x), Math.round(y), i % 3 === 0 ? 3 : 2, 1);
    }

    choices.forEach((rect, index) => drawGlow(uiCtx, rect, easedHover[index], tick,
      index === 0 ? '#ffc34d' : '#c5d7e9'));

    if (noticeTimer > 0) {
      const T = K8.UI.Theme;
      const fade = Math.min(1, noticeTimer * 2);
      uiCtx.save();
      uiCtx.globalAlpha = fade;
      T.box(uiCtx, UW / 2 - 300, 312, 600, 78, 'rgba(12, 17, 27, .94)', '#e3c27c', 9);
      T.text(uiCtx, 'MODO ONLINE EM DESENVOLVIMENTO', UW / 2, 345, 20, '#ffe5a3', 'center', '900');
      T.text(uiCtx, 'A campanha cooperativa estará disponível em uma próxima etapa.', UW / 2, 370, 13, '#e5dfd3', 'center', '700');
      uiCtx.restore();
    }
  }

  return { render, choiceAt };
})();
