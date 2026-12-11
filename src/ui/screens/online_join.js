// Prévia da tela para entrar em uma sala; ainda sem conexão online real.
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.OnlineJoin = (function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const UW = W * K8.CONFIG.UI_SCALE;
  const UH = H * K8.CONFIG.UI_SCALE;
  const panel = { x: UW / 2 - 230, y: 34, w: 460, h: 640 };
  const back = { x: 22, y: 18, w: 154, h: 42 };
  const nameField = { x: panel.x + 40, y: 185, w: panel.w - 80, h: 62 };
  const codeField = { x: panel.x + 40, y: 325, w: panel.w - 80, h: 78 };
  const actions = [
    { x: UW / 2 - 130, y: 536, w: 260, h: 66 },
    { x: UW / 2 - 130, y: 613, w: 260, h: 42 },
  ];
  const background = new Image();
  background.src = 'src/ui/screens/assets/online-menu.jpg';
  let pointerX = -1;
  let pointerY = -1;
  let hover = -1;
  let easedHover = [1, 0];
  let panX = 0;
  let panY = 0;
  let lastTick = 0;
  let listenersReady = false;
  let editing = null;
  let name = '';
  let code = '';

  try {
    name = localStorage.getItem('k8.online.displayName') || '';
  } catch (_) {
    name = '';
  }

  function inside(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function hitTest(x, y) {
    if (inside(x, y, back)) return 'back';
    if (inside(x, y, nameField)) return 'name';
    if (inside(x, y, codeField)) return 'code';
    const index = actions.findIndex((rect) => inside(x, y, rect));
    return index < 0 ? null : index;
  }

  function startEditing(field) {
    if (field === 'name' || field === 'code') editing = field;
  }

  function isEditing() {
    return editing !== null;
  }

  function handleEditKey(event) {
    if (!editing) return false;
    if (event.key === 'Enter' || event.key === 'Escape') {
      editing = null;
      name = name.trim();
      try { localStorage.setItem('k8.online.displayName', name); } catch (_) {}
    } else if (event.key === 'Backspace') {
      if (editing === 'name') name = name.slice(0, -1);
      else code = code.slice(0, -1);
      event.preventDefault();
      if (editing === 'name') {
        try { localStorage.setItem('k8.online.displayName', name); } catch (_) {}
      }
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      if (editing === 'name' && name.length < 20) {
        name += event.key;
        try { localStorage.setItem('k8.online.displayName', name); } catch (_) {}
        event.preventDefault();
      } else if (editing === 'code' && code.length < 12 && /^[a-z0-9-]$/i.test(event.key)) {
        code += event.key.toUpperCase();
        event.preventDefault();
      }
    }
    return true;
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

  function drawGlow(ctx, rect, strength, color, tick) {
    if (strength < 0.015) return;
    const pulse = 1 + Math.sin(tick * 3) * 0.045;
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const radius = rect.w * 0.62 * pulse;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
    glow.addColorStop(0, `${color}${Math.round(strength * 38).toString(16).padStart(2, '0')}`);
    glow.addColorStop(1, `${color}00`);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = glow;
    ctx.fillRect(cx - radius, cy - rect.h, radius * 2, rect.h * 2);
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

    const T = K8.UI.Theme;
    T.box(uiCtx, back.x, back.y, back.w, back.h, 'rgba(12, 20, 28, .92)', '#c8b07d', 7);
    T.text(uiCtx, '‹  VOLTAR', back.x + back.w / 2, back.y + 27, 14, '#fff0c9', 'center', '850');
    uiCtx.save();
    uiCtx.shadowColor = 'rgba(0, 0, 0, .55)';
    uiCtx.shadowBlur = 18;
    T.box(uiCtx, panel.x, panel.y, panel.w, panel.h, 'rgba(20, 23, 27, .96)', '#b99b64', 12);
    uiCtx.restore();
    T.box(uiCtx, panel.x + 12, panel.y + 12, panel.w - 24, panel.h - 24, 'rgba(47, 34, 26, .72)', '#69543a', 8);
    T.text(uiCtx, 'ENTRAR EM UMA SALA', UW / 2, 88, 24, '#ffe2a0', 'center', '900');
    T.text(uiCtx, 'Use o código recebido do anfitrião.', UW / 2, 116, 13, '#e7dcc8', 'center', '650');

    T.text(uiCtx, 'SEU NOME', nameField.x + 8, nameField.y - 9, 13, '#f4dda9', 'left', '850');
    T.box(uiCtx, nameField.x, nameField.y, nameField.w, nameField.h, 'rgba(15, 20, 26, .94)', editing === 'name' ? '#f0c46b' : '#8c7650', 8);
    const shownName = name || (editing === 'name' ? '' : 'Clique para digitar seu nome');
    T.text(uiCtx, shownName + (editing === 'name' && Math.floor(tick * 2) % 2 === 0 ? '▏' : ''), nameField.x + 18, nameField.y + 39, 17, name ? '#fff4d7' : '#b9ae99', 'left', name ? '850' : '600');

    T.text(uiCtx, 'CÓDIGO DA SALA', codeField.x + 8, codeField.y - 10, 13, '#f4dda9', 'left', '850');
    T.box(uiCtx, codeField.x, codeField.y, codeField.w, codeField.h, 'rgba(15, 20, 26, .94)', editing === 'code' ? '#f0c46b' : '#d4ad63', 8);
    T.text(uiCtx, code || (editing === 'code' ? '' : 'Digite o código da sala'), UW / 2, codeField.y + 49, code ? 23 : 16, code ? '#ffe5a3' : '#b9ae99', 'center', code ? '900' : '600');

    T.text(uiCtx, 'O progresso da campanha continua salvo no computador do anfitrião.', UW / 2, 454, 12, '#e7dcc8', 'center', '650');
    actions.forEach((rect, index) => drawGlow(uiCtx, rect, easedHover[index], index === 0 ? '#ffc24c' : '#c6d4e1', tick));
    T.box(uiCtx, actions[0].x, actions[0].y, actions[0].w, actions[0].h, 'rgba(111, 69, 32, .96)', '#e4bc6d', 8);
    T.text(uiCtx, 'ENTRAR', UW / 2, 579, 19, '#ffe4a3', 'center', '900');
    T.box(uiCtx, actions[1].x, actions[1].y, actions[1].w, actions[1].h, 'rgba(13, 19, 27, .92)', '#9d8d70', 6);
    T.text(uiCtx, 'CANCELAR', UW / 2, 640, 13, '#e6ddce', 'center', '800');
    T.text(uiCtx, 'PRÉVIA · ONLINE EM DESENVOLVIMENTO', UW / 2, 667, 10, '#f6d994', 'center', '850');

    if (noticeTimer > 0) {
      uiCtx.save();
      uiCtx.globalAlpha = Math.min(1, noticeTimer * 2);
      T.box(uiCtx, UW / 2 - 245, 306, 490, 66, 'rgba(12, 17, 27, .98)', '#e3c27c', 9);
      T.text(uiCtx, 'CONEXÃO EM DESENVOLVIMENTO', UW / 2, 333, 17, '#ffe5a3', 'center', '900');
      T.text(uiCtx, 'A entrada em salas estará disponível em uma próxima etapa.', UW / 2, 356, 12, '#e5dfd3', 'center', '700');
      uiCtx.restore();
    }
  }

  return { render, hitTest, startEditing, isEditing, handleEditKey };
})();
