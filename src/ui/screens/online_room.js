// Prévia visual da sala de espera online; conexão e código real ainda não existem.
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.OnlineRoom = (function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const UW = W * K8.CONFIG.UI_SCALE;
  const UH = H * K8.CONFIG.UI_SCALE;
  const panel = { x: UW / 2 - 230, y: 34, w: 460, h: 640 };
  const back = { x: 22, y: 18, w: 154, h: 42 };
  const nameField = { x: panel.x + 40, y: 128, w: panel.w - 80, h: 62 };
  const actions = [
    { x: UW / 2 - 130, y: 536, w: 260, h: 66 },
    { x: UW / 2 - 130, y: 613, w: 260, h: 42 },
  ];
  const background = new Image();
  background.src = 'src/ui/screens/assets/online-menu.jpg';
  let pointerX = -1;
  let pointerY = -1;
  let hover = -1;
  let nameHovered = false;
  let roomNameEditing = false;
  let roomName = '';
  let easedHover = [1, 0];
  let panX = 0;
  let panY = 0;
  let lastTick = 0;
  let listenersReady = false;

  try {
    roomName = localStorage.getItem('k8.online.displayName') || '';
  } catch (_) {
    roomName = '';
  }

  function inside(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function hitTest(x, y) {
    if (inside(x, y, back)) return 'back';
    if (inside(x, y, nameField)) return 'name';
    const index = actions.findIndex((rect) => inside(x, y, rect));
    return index < 0 ? null : index;
  }

  function startNameEditing() {
    roomNameEditing = true;
  }

  function isNameEditing() {
    return roomNameEditing;
  }

  function handleNameKey(event) {
    if (!roomNameEditing) return false;
    if (event.key === 'Enter' || event.key === 'Escape') {
      roomNameEditing = false;
      roomName = roomName.trim();
      try { localStorage.setItem('k8.online.displayName', roomName); } catch (_) {}
    } else if (event.key === 'Backspace') {
      roomName = roomName.slice(0, -1);
      event.preventDefault();
      try { localStorage.setItem('k8.online.displayName', roomName); } catch (_) {}
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && roomName.length < 20) {
      roomName += event.key;
      event.preventDefault();
      try { localStorage.setItem('k8.online.displayName', roomName); } catch (_) {}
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
      nameHovered = target === 'name';
      canvas.style.cursor = target !== null ? 'pointer' : 'default';
    });
    canvas.addEventListener('mouseleave', () => {
      pointerX = -1;
      pointerY = -1;
      hover = -1;
      nameHovered = false;
      canvas.style.cursor = 'default';
    });
  }

  function drawGlow(ctx, rect, strength, color) {
    if (strength < 0.015) return;
    const pulse = 1 + Math.sin(lastTick * 3) * 0.045;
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
    T.text(uiCtx, 'SALA DE CAMPANHA', UW / 2, 82, 24, '#ffe2a0', 'center', '900');
    T.text(uiCtx, 'O anfitrião guarda o progresso desta campanha.', UW / 2, 108, 13, '#e7dcc8', 'center', '650');

    T.text(uiCtx, 'NOME DO ANFITRIÃO', nameField.x + 8, nameField.y - 8, 12, '#f4dda9', 'left', '850');
    T.box(uiCtx, nameField.x, nameField.y, nameField.w, nameField.h,
      'rgba(15, 20, 26, .94)', roomNameEditing ? '#f0c46b' : nameHovered ? '#d6b66e' : '#8c7650', 8);
    const shownName = roomName || (roomNameEditing ? '' : 'Clique para digitar seu nome');
    T.text(uiCtx, shownName + (roomNameEditing && Math.floor(tick * 2) % 2 === 0 ? '▏' : ''),
      nameField.x + 18, nameField.y + 38, 17, roomName ? '#fff4d7' : '#b9ae99', 'left', roomName ? '850' : '600');

    const infoX = panel.x + 40;
    const infoW = panel.w - 80;
    T.box(uiCtx, infoX, 207, infoW, 78, 'rgba(15, 20, 26, .92)', '#d4ad63', 8);
    T.text(uiCtx, 'CÓDIGO DA SALA · PRÉVIA', UW / 2, 232, 12, '#d9bd80', 'center', '800');
    T.text(uiCtx, 'A7K9 · 2Q', UW / 2, 266, 25, '#ffe5a3', 'center', '900');

    T.text(uiCtx, 'JOGADORES', infoX + 8, 315, 14, '#f4dda9', 'left', '850');
    const slots = [
      { y: 330, name: `${roomName || 'Você'} · Anfitrião`, filled: true },
      { y: 382, name: 'Aguardando jogador...', filled: false },
      { y: 434, name: 'Aguardando jogador...', filled: false },
      { y: 486, name: 'Aguardando jogador...', filled: false },
    ];
    slots.forEach((slot, index) => {
      const y = slot.y;
      T.box(uiCtx, infoX, y, infoW, 42, slot.filled ? 'rgba(87, 66, 39, .78)' : 'rgba(10, 14, 19, .68)', slot.filled ? '#c8a45e' : '#5c554b', 6);
      T.text(uiCtx, slot.filled ? '◆' : '○', infoX + 16, y + 27, 14, slot.filled ? '#ffd36e' : '#9b9488', 'left', '800');
      T.text(uiCtx, slot.name, infoX + 42, y + 27, 14, slot.filled ? '#fff1ce' : '#c1b9aa', 'left', slot.filled ? '800' : '600');
      if (!slot.filled) T.text(uiCtx, `${index}`, infoX + infoW - 16, y + 27, 12, '#a59b8b', 'right', '700');
    });

    actions.forEach((rect, index) => drawGlow(uiCtx, rect, easedHover[index], index === 0 ? '#ffc24c' : '#c6d4e1'));
    T.box(uiCtx, actions[0].x, actions[0].y, actions[0].w, actions[0].h, 'rgba(111, 69, 32, .96)', '#e4bc6d', 8);
    T.text(uiCtx, 'CONTINUAR', UW / 2, 579, 19, '#ffe4a3', 'center', '900');
    T.box(uiCtx, actions[1].x, actions[1].y, actions[1].w, actions[1].h, 'rgba(13, 19, 27, .92)', '#9d8d70', 6);
    T.text(uiCtx, 'CANCELAR', UW / 2, 640, 13, '#e6ddce', 'center', '800');
    T.text(uiCtx, 'PRÉVIA · ONLINE EM DESENVOLVIMENTO', UW / 2, 667, 10, '#f6d994', 'center', '850');

    if (noticeTimer > 0) {
      uiCtx.save();
      uiCtx.globalAlpha = Math.min(1, noticeTimer * 2);
      T.box(uiCtx, UW / 2 - 245, 283, 490, 66, 'rgba(12, 17, 27, .98)', '#e3c27c', 9);
      T.text(uiCtx, 'SALA ONLINE EM DESENVOLVIMENTO', UW / 2, 310, 17, '#ffe5a3', 'center', '900');
      T.text(uiCtx, 'Esta sala é apenas uma prévia visual.', UW / 2, 333, 12, '#e5dfd3', 'center', '700');
      uiCtx.restore();
    }
  }

  return { render, hitTest, startNameEditing, isNameEditing, handleNameKey };
})();
