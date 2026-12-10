// Tela visual do modo online enquanto salas e conexão estão em desenvolvimento.
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.OnlineMenu = (function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const UW = W * K8.CONFIG.UI_SCALE;
  const UH = H * K8.CONFIG.UI_SCALE;
  const back = { x: 22, y: 18, w: 154, h: 42 };
  const actions = [
    { x: 478, y: 268, w: 382, h: 108 },
    { x: 478, y: 365, w: 382, h: 112 },
  ];
  const background = new Image();
  background.src = 'src/ui/screens/assets/online-menu.jpg';
  let pointerX = -1;
  let pointerY = -1;
  let hover = -1;
  let easedHover = [0, 0];
  let panX = 0;
  let panY = 0;
  let lastTick = 0;
  let listenersReady = false;

  function inside(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function hitTest(x, y) {
    if (inside(x, y, back)) return 'back';
    const action = actions.findIndex((rect) => inside(x, y, rect));
    return action < 0 ? null : action;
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
      const target = hitTest(pointerX, pointerY);
      hover = typeof target === 'number' ? target : -1;
      canvas.style.cursor = target !== null ? 'pointer' : 'default';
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
    const pulse = 1 + Math.sin(tick * 3.1) * 0.045;
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const rx = rect.w * 0.65 * pulse;
    const ry = rect.h * 1.35 * pulse;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    glow.addColorStop(0, `${color}${Math.round(strength * 43).toString(16).padStart(2, '0')}`);
    glow.addColorStop(0.62, `${color}${Math.round(strength * 17).toString(16).padStart(2, '0')}`);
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
    const targetPanX = pointerX >= 0 ? ((pointerX / UW) - 0.5) * -5 : Math.sin(tick * 0.3) * 1.5;
    const targetPanY = pointerY >= 0 ? ((pointerY / UH) - 0.5) * -3 : Math.cos(tick * 0.24);
    panX += (targetPanX - panX) * Math.min(1, dt * 3.5);
    panY += (targetPanY - panY) * Math.min(1, dt * 3.5);
    easedHover = easedHover.map((value, index) => value + ((index === focus ? 1 : 0) - value) * Math.min(1, dt * 7));

    ctx.fillStyle = '#0b1720';
    ctx.fillRect(0, 0, W, H);
    if (background.complete && background.naturalWidth > 0) {
      const zoom = 1.035 + Math.sin(tick * 0.21) * 0.003;
      const dw = W * zoom;
      const dh = H * zoom;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(background, (W - dw) / 2 + panX, (H - dh) / 2 + panY, dw, dh);
      ctx.restore();
    }

    for (let i = 0; i < 12; i++) {
      const x = ((i * 61 + tick * (i % 2 ? 6 : -4)) % W + W) % W;
      const y = 68 + ((i * 37 + tick * 2) % 197);
      ctx.fillStyle = `rgba(199, 236, 223, ${(0.12 + 0.14 * (0.5 + 0.5 * Math.sin(tick * 2 + i))).toFixed(2)})`;
      ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
    }

    actions.forEach((rect, index) => drawGlow(uiCtx, rect, easedHover[index], tick,
      index === 0 ? '#ffc24c' : '#d3e4f1'));

    const T = K8.UI.Theme;
    T.box(uiCtx, back.x, back.y, back.w, back.h, 'rgba(12, 20, 28, .90)', '#c8b07d', 7);
    T.text(uiCtx, '‹  VOLTAR', back.x + back.w / 2, back.y + 27, 14, '#fff0c9', 'center', '850');

    T.box(uiCtx, UW / 2 - 226, UH - 55, 452, 38, 'rgba(11, 17, 25, .88)', '#b49b68', 7);
    T.text(uiCtx, 'MODO ONLINE · EM DESENVOLVIMENTO', UW / 2, UH - 30, 13, '#f6d994', 'center', '850');

    if (noticeTimer > 0) {
      uiCtx.save();
      uiCtx.globalAlpha = Math.min(1, noticeTimer * 2);
      T.box(uiCtx, UW / 2 - 285, 482, 570, 70, 'rgba(12, 17, 27, .95)', '#e3c27c', 9);
      T.text(uiCtx, 'EM DESENVOLVIMENTO', UW / 2, 510, 18, '#ffe5a3', 'center', '900');
      T.text(uiCtx, 'Esta opção estará disponível em uma próxima etapa.', UW / 2, 535, 13, '#e5dfd3', 'center', '700');
      uiCtx.restore();
    }
  }

  return { render, hitTest };
})();
