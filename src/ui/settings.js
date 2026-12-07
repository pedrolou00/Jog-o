// ============================================================
// UI [NICOLAS]: CONFIGURAÇÕES DE ÁUDIO, TELA CHEIA E PREFERÊNCIAS
// ============================================================
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.Settings = (function () {
  let open = false;
  let showQuestsHud = false;
  let crtEnabled = false;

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
    return open;
  }

  function setOpen(val) {
    open = !!val;
  }

  function isOpen() {
    return open;
  }

  function isQuestHudVisible() {
    return showQuestsHud;
  }

  function render(uiCtx, UW, UH) {
    if (!open) return;
    const T = K8.UI.Theme;
    uiCtx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    uiCtx.fillRect(0, 0, UW, UH);

    const bw = 580;
    const bh = 468;
    const bx = UW / 2 - bw / 2;
    const by = UH / 2 - bh / 2;

    T.box(uiCtx, bx, by, bw, bh, '#0f172a', '#facc15', 10);
    T.text(uiCtx, 'CONFIGURAÇÕES & CONTROLES', UW / 2, by + 44, 24, '#facc15', 'center', '900');

    const muted = K8.Audio && K8.Audio.isMuted();
    const musicOn = K8.Audio && K8.Audio.isMusicEnabled();

    // Botao 1: Som Geral
    T.box(uiCtx, bx + 50, by + 68, bw - 100, 42, '#1e293b', muted ? '#ef4444' : '#22c55e', 6);
    T.text(uiCtx, 'SOM GERAL: ' + (muted ? 'DESLIGADO' : 'LIGADO') + '  [M]', UW / 2, by + 95, 16, '#f8fafc', 'center', '800');

    // Botao 2: Musica
    T.box(uiCtx, bx + 50, by + 120, bw - 100, 42, '#1e293b', musicOn ? '#38bdf8' : '#64748b', 6);
    T.text(uiCtx, 'MÚSICA DE FUNDO: ' + (musicOn ? 'LIGADA' : 'DESLIGADA'), UW / 2, by + 147, 16, '#f8fafc', 'center', '800');

    // Botao 3: Exibir Missoes na HUD
    T.box(uiCtx, bx + 50, by + 172, bw - 100, 42, '#1e293b', showQuestsHud ? '#facc15' : '#64748b', 6);
    T.text(uiCtx, 'PAINEL DE MISSÕES: ' + (showQuestsHud ? 'VISÍVEL' : 'OCULTO'), UW / 2, by + 199, 16, '#f8fafc', 'center', '800');

    // Botao 4: Efeito CRT / Scanlines
    T.box(uiCtx, bx + 50, by + 224, bw - 100, 42, '#1e293b', crtEnabled ? '#38bdf8' : '#64748b', 6);
    T.text(uiCtx, 'EFEITO CRT / SCANLINES: ' + (crtEnabled ? 'LIGADO' : 'DESLIGADO') + '  [C]', UW / 2, by + 251, 16, '#f8fafc', 'center', '800');

    // Guia rapido de controles
    T.box(uiCtx, bx + 50, by + 280, bw - 100, 112, 'rgba(9, 14, 28, 0.9)', '#334155', 8);
    T.text(uiCtx, 'GUIA RÁPIDO DE CONTROLES', UW / 2, by + 304, 14, '#fde047', 'center', '800');
    T.text(uiCtx, 'A / D ou ← / → : Mover      •      SHIFT : Correr / Galopar', UW / 2, by + 328, 13, '#cbd5e1', 'center', '600');
    T.text(uiCtx, 'ESPAÇO / J : Atacar        •      K : Habilidade Especial', UW / 2, by + 350, 13, '#cbd5e1', 'center', '600');
    T.text(uiCtx, 'E / S : Construir / Recrutar   •   F : Diálogo   •   B : Boss', UW / 2, by + 372, 13, '#cbd5e1', 'center', '600');

    // Fechar
    T.box(uiCtx, UW / 2 - 120, by + 408, 240, 42, '#15803d', '#fef08a', 6);
    T.text(uiCtx, 'FECHAR [O]', UW / 2, by + 435, 17, '#ffffff', 'center', '800');
  }

  function handleClick(mx, my, UW, UH) {
    if (!open) return false;
    const bw = 580;
    const bh = 468;
    const bx = UW / 2 - bw / 2;
    const by = UH / 2 - bh / 2;

    if (mx >= bx + 50 && mx <= bx + bw - 50) {
      if (my >= by + 68 && my <= by + 110) {
        if (K8.Audio) K8.Audio.toggleMute();
        syncButtons();
        return true;
      }
      if (my >= by + 120 && my <= by + 162) {
        if (K8.Audio) K8.Audio.toggleMusic();
        return true;
      }
      if (my >= by + 172 && my <= by + 214) {
        showQuestsHud = !showQuestsHud;
        return true;
      }
      if (my >= by + 224 && my <= by + 266) {
        toggleCrt();
        return true;
      }
    }
    if (my >= by + 408 && my <= by + 450 && mx >= UW / 2 - 120 && mx <= UW / 2 + 120) {
      open = false;
      return true;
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
    render,
    handleClick,
  };
})();
