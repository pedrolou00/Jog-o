// ============================================================
// UI [NICOLAS]: CONFIGURAÇÕES DE ÁUDIO, TELA CHEIA E PREFERÊNCIAS
// ============================================================
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.Settings = (function () {
  let open = false;
  let showQuestsHud = false;
  let crtEnabled = false;
  let tab = 'audio';
  let pendingAction = null;
  let notice = '';
  let draggingChannel = null;
  let capturedKey = null;
  const actions = [
    ['left', 'Mover à esquerda', 'KeyA'], ['right', 'Mover à direita', 'KeyD'],
    ['jump', 'Pular', 'KeyW'], ['sprint', 'Correr', 'ShiftLeft'],
    ['attack', 'Atacar', 'Space'], ['special', 'Habilidade especial', 'KeyQ'],
    ['ultimate', 'Habilidade suprema', 'KeyR'], ['interact', 'Interagir / construir', 'KeyE'],
    ['dialogue', 'Avançar diálogo', 'KeyF'],
  ];
  const bindings = Object.fromEntries(actions.map(([id, , key]) => [id, key]));
  try {
    const saved = JSON.parse(localStorage.getItem('k8.controls') || '{}');
    actions.forEach(([id]) => { if (typeof saved[id] === 'string') bindings[id] = saved[id]; });
  } catch (_) {}
  const reservedKeys = new Set(['Escape', 'KeyM', 'KeyO', 'KeyC', 'KeyR', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  const panel = (UW, UH) => ({ x: UW / 2 - 350, y: UH / 2 - 320, w: 700, h: 640 });
  const keyLabel = (code) => ({ Space: 'ESPAÇO', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT' }[code] || code?.replace(/^Key/, '').replace(/^Digit/, '') || '—');

  function syncButtons() {
    const muteBtn = document.getElementById('btnMute');
    if (muteBtn && K8.Audio) {
      muteBtn.textContent = 'SOM: ' + (K8.Audio.isMuted() ? 'DESLIGADO' : 'LIGADO') + ' [M]';
    }
    const crtBtn = document.getElementById('btnCrt');
    if (crtBtn) {
      crtBtn.textContent = 'CRT: ' + (crtEnabled ? 'LIGADO' : 'DESLIGADO') + ' [C]';
      crtBtn.classList.toggle('active', crtEnabled);
    }
    const frame = document.getElementById('gameFrame');
    if (frame) {
      frame.classList.toggle('crt-active', crtEnabled);
    }
  }

  function toggleCrt() {
    crtEnabled = !crtEnabled;
    syncButtons();
    return crtEnabled;
  }

  function isCrtEnabled() {
    return crtEnabled;
  }

  function toggleFullscreen() {
    const el = document.getElementById('gameFrame');
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  function toggleOpen() {
    open = !open;
    pendingAction = null;
    return open;
  }

  function setOpen(val) {
    open = !!val;
    pendingAction = null;
  }

  function isOpen() {
    return open;
  }

  function isQuestHudVisible() {
    return showQuestsHud;
  }

  function getKey(action) { return bindings[action]; }
  function matches(action, code) { return bindings[action] === code; }
  function isBinding() { return pendingAction !== null; }
  function beginRebind(action) { pendingAction = action; notice = 'Pressione uma tecla...'; }
  function handleBindingKey(event) {
    if (!pendingAction) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.code === 'Escape') { pendingAction = null; notice = ''; return true; }
    if (reservedKeys.has(event.code) && bindings[pendingAction] !== event.code) { notice = 'Tecla reservada para os menus.'; return true; }
    if (actions.some(([id]) => id !== pendingAction && bindings[id] === event.code)) { notice = 'Essa tecla já está em uso.'; return true; }
    bindings[pendingAction] = event.code;
    capturedKey = event.code;
    try { localStorage.setItem('k8.controls', JSON.stringify(bindings)); } catch (_) {}
    pendingAction = null;
    notice = 'Tecla atualizada.';
    return true;
  }

  window.addEventListener('keydown', (event) => {
    if (pendingAction) handleBindingKey(event);
    else if (capturedKey === event.code) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('keyup', (event) => {
    if (capturedKey !== event.code) return;
    event.preventDefault(); event.stopImmediatePropagation(); capturedKey = null;
  }, true);
  window.addEventListener('pointermove', (event) => {
    if (!open || !draggingChannel) return;
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const p = panel(K8.CONFIG.WIDTH * K8.CONFIG.UI_SCALE, K8.CONFIG.HEIGHT * K8.CONFIG.UI_SCALE);
    const x = ((event.clientX - rect.left) / rect.width) * K8.CONFIG.WIDTH * K8.CONFIG.UI_SCALE;
    K8.Audio?.setVolume?.(draggingChannel, Math.max(0, Math.min(1, (x - (p.x + 60)) / (p.w - 120))));
  });
  window.addEventListener('pointerup', () => { draggingChannel = null; });

  function keycap(T, ctx, x, y, label, active) {
    T.box(ctx, x, y, 84, 34, active ? 'rgba(126,76,36,.98)' : 'rgba(12,17,23,.98)', active ? '#f4c96b' : '#92784d', 5);
    T.text(ctx, label, x + 42, y + 23, 13, '#ffe8b0', 'center', '900');
  }

  function slider(T, ctx, UW, UH, channel, label, y) {
    const p = panel(UW, UH);
    const left = p.x + 60, width = p.w - 120;
    const value = K8.Audio?.getVolume?.(channel) ?? 1;
    T.text(ctx, label, left, y, 16, '#f3dfb6', 'left', '800');
    T.text(ctx, Math.round(value * 100) + '%', left + width, y, 14, '#ffe3a0', 'right', '800');
    ctx.fillStyle = 'rgba(8,12,16,.95)'; ctx.fillRect(left, y + 16, width, 12);
    ctx.fillStyle = '#b17a3d'; ctx.fillRect(left, y + 16, width * value, 12);
    ctx.fillStyle = '#f5d486'; ctx.beginPath(); ctx.arc(left + width * value, y + 22, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 2; ctx.stroke();
  }

  function render(uiCtx, UW, UH) {
    if (!open) return;
    const T = K8.UI.Theme;
    uiCtx.fillStyle = 'rgba(0, 0, 0, 0.76)';
    uiCtx.fillRect(0, 0, UW, UH);
    const p = panel(UW, UH);
    uiCtx.save(); uiCtx.shadowColor = 'rgba(0,0,0,.7)'; uiCtx.shadowBlur = 22;
    T.box(uiCtx, p.x, p.y, p.w, p.h, 'rgba(29,24,20,.98)', '#c69c54', 12); uiCtx.restore();
    T.box(uiCtx, p.x + 12, p.y + 12, p.w - 24, p.h - 24, 'rgba(48,35,26,.72)', '#665039', 8);
    T.text(uiCtx, 'CONFIGURAÇÕES', UW / 2, p.y + 48, 26, '#ffe1a0', 'center', '900');
    [['audio', 'ÁUDIO'], ['controls', 'CONTROLES']].forEach(([id, label], i) => {
      const x = p.x + 40 + i * 310;
      T.box(uiCtx, x, p.y + 72, 300, 42, tab === id ? 'rgba(112,70,35,.98)' : 'rgba(15,19,24,.95)', tab === id ? '#e0b863' : '#756044', 6);
      T.text(uiCtx, label, x + 150, p.y + 99, 15, '#ffe5ad', 'center', '850');
    });
    if (tab === 'audio') {
      T.text(uiCtx, 'VOLUME', p.x + 60, p.y + 158, 14, '#d7bc83', 'left', '900');
      slider(T, uiCtx, UW, UH, 'master', 'Geral', p.y + 195);
      slider(T, uiCtx, UW, UH, 'music', 'Música', p.y + 270);
      slider(T, uiCtx, UW, UH, 'sfx', 'Efeitos sonoros', p.y + 345);
      const muted = K8.Audio?.isMuted(), musicOn = K8.Audio?.isMusicEnabled();
      T.box(uiCtx, p.x + 50, p.y + 416, 286, 48, 'rgba(14,18,22,.96)', muted ? '#c96955' : '#8fbd79', 6);
      T.text(uiCtx, 'SOM GERAL: ' + (muted ? 'DESLIGADO' : 'LIGADO'), p.x + 193, p.y + 446, 14, '#f4e7cb', 'center', '800');
      T.box(uiCtx, p.x + 364, p.y + 416, 286, 48, 'rgba(14,18,22,.96)', musicOn ? '#8fbd79' : '#77716a', 6);
      T.text(uiCtx, 'MÚSICA: ' + (musicOn ? 'LIGADA' : 'DESLIGADA'), p.x + 507, p.y + 446, 14, '#f4e7cb', 'center', '800');
      T.box(uiCtx, p.x + 50, p.y + 476, 286, 46, 'rgba(14,18,22,.96)', showQuestsHud ? '#d2ad57' : '#766b58', 6);
      T.text(uiCtx, 'MISSÕES NA HUD: ' + (showQuestsHud ? 'SIM' : 'NÃO'), p.x + 193, p.y + 504, 13, '#f4e7cb', 'center', '800');
      T.box(uiCtx, p.x + 364, p.y + 476, 286, 46, 'rgba(14,18,22,.96)', crtEnabled ? '#8eb7d6' : '#766b58', 6);
      T.text(uiCtx, 'EFEITO CRT: ' + (crtEnabled ? 'LIGADO' : 'DESLIGADO'), p.x + 507, p.y + 504, 13, '#f4e7cb', 'center', '800');
    } else {
      T.text(uiCtx, 'ESCOLHA UMA AÇÃO E PRESSIONE A NOVA TECLA', UW / 2, p.y + 142, 13, '#d7bc83', 'center', '800');
      actions.forEach(([id, label], i) => {
        const col = i < 5 ? 0 : 1, row = i < 5 ? i : i - 5;
        const x = p.x + 34 + col * 326, y = p.y + 164 + row * 66;
        T.box(uiCtx, x, y, 310, 56, 'rgba(14,18,22,.96)', pendingAction === id ? '#f4c96b' : '#786044', 6);
        T.text(uiCtx, label, x + 12, y + 22, 12, '#eadcc3', 'left', '750');
        keycap(T, uiCtx, x + 212, y + 11, pendingAction === id ? '...' : keyLabel(bindings[id]), pendingAction === id);
      });
      T.text(uiCtx, 'Atalhos de menu e teclas direcionais permanecem reservados.', UW / 2, p.y + 520, 12, '#b8a98f', 'center', '650');
    }
    T.box(uiCtx, UW / 2 - 250, p.y + 552, 220, 46, 'rgba(48,38,29,.98)', '#92784d', 6);
    T.text(uiCtx, 'RESTAURAR PADRÕES', UW / 2 - 140, p.y + 582, 12, '#e4d1ac', 'center', '800');
    T.box(uiCtx, UW / 2 + 30, p.y + 552, 220, 46, 'rgba(112,70,35,.98)', '#e0b863', 6);
    T.text(uiCtx, 'VOLTAR [O]', UW / 2 + 140, p.y + 582, 15, '#ffe5ad', 'center', '900');
    if (notice) T.text(uiCtx, notice, UW / 2, p.y + 628, 12, '#f5cf79', 'center', '750');
  }

  function handleClick(mx, my, UW, UH) {
    if (!open) return false;
    const p = panel(UW, UH);
    if (my >= p.y + 72 && my <= p.y + 114) {
      if (mx >= p.x + 40 && mx <= p.x + 340) tab = 'audio';
      else if (mx >= p.x + 350 && mx <= p.x + 660) tab = 'controls';
      return true;
    }
    if (tab === 'audio') {
      for (const [channel, y] of [['master', p.y + 195], ['music', p.y + 270], ['sfx', p.y + 345]]) {
        if (my >= y + 8 && my <= y + 38) {
          const left = p.x + 60, width = p.w - 120;
          K8.Audio?.setVolume?.(channel, Math.max(0, Math.min(1, (mx - left) / width)));
          draggingChannel = channel;
          return true;
        }
      }
      if (my >= p.y + 416 && my <= p.y + 464) {
        if (mx < UW / 2) { K8.Audio?.toggleMute?.(); syncButtons(); } else K8.Audio?.toggleMusic?.();
        return true;
      }
      if (my >= p.y + 476 && my <= p.y + 522) {
        if (mx < UW / 2) showQuestsHud = !showQuestsHud; else toggleCrt();
        return true;
      }
    } else {
      for (let i = 0; i < actions.length; i++) {
        const col = i < 5 ? 0 : 1, row = i < 5 ? i : i - 5;
        const x = p.x + 34 + col * 326, y = p.y + 164 + row * 66;
        if (mx >= x && mx <= x + 310 && my >= y && my <= y + 56) { beginRebind(actions[i][0]); return true; }
      }
    }
    if (my >= p.y + 552 && my <= p.y + 598 && mx >= UW / 2 - 250 && mx <= UW / 2 - 30) {
      pendingAction = null;
      if (tab === 'controls') {
        actions.forEach(([id, , code]) => { bindings[id] = code; });
        try { localStorage.setItem('k8.controls', JSON.stringify(bindings)); } catch (_) {}
      } else {
        K8.Audio?.setVolume?.('master', 1); K8.Audio?.setVolume?.('music', 1); K8.Audio?.setVolume?.('sfx', 1);
        if (K8.Audio?.isMuted?.()) K8.Audio.toggleMute();
        if (!K8.Audio?.isMusicEnabled?.()) K8.Audio.toggleMusic();
        showQuestsHud = false; crtEnabled = false; syncButtons();
      }
      notice = 'Padrões restaurados.';
      return true;
    }
    if (my >= p.y + 552 && my <= p.y + 598 && mx >= UW / 2 + 30 && mx <= UW / 2 + 250) {
      open = false; pendingAction = null;
    }
    return true;
  }

  return {
    syncButtons,
    toggleFullscreen,
    toggleCrt,
    isCrtEnabled,
    toggleOpen,
    setOpen,
    isOpen,
    isQuestHudVisible,
    getKey,
    matches,
    isBinding,
    handleBindingKey,
    render,
    handleClick,
  };
})();
