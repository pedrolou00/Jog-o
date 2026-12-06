// ============================================================
// UI [NICOLAS]: CONFIGURAÇÕES DE ÁUDIO, TELA CHEIA E PREFERÊNCIAS
// ============================================================
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.Settings = (function () {
  let open = false;
  let showQuestsHud = true;

  function syncButtons() {
    const muteBtn = document.getElementById('btnMute');
    if (muteBtn && K8.Audio) {
      muteBtn.textContent = 'SOM: ' + (K8.Audio.isMuted() ? 'DESLIGADO' : 'LIGADO') + ' [M]';
    }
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
    uiCtx.fillStyle = 'rgba(0, 0, 0, 0.68)';
    uiCtx.fillRect(0, 0, UW, UH);

    const bw = 520;
    const bh = 320;
    const bx = UW / 2 - bw / 2;
    const by = UH / 2 - bh / 2;

    T.box(uiCtx, bx, by, bw, bh, '#0f172a', '#facc15', 10);
    T.text(uiCtx, 'CONFIGURAÇÕES', UW / 2, by + 46, 26, '#facc15', 'center', '900');

    const muted = K8.Audio && K8.Audio.isMuted();
    const musicOn = K8.Audio && K8.Audio.isMusicEnabled();

    // Botao 1: Som Geral
    T.box(uiCtx, bx + 60, by + 76, 400, 44, '#1e293b', muted ? '#ef4444' : '#22c55e', 6);
    T.text(uiCtx, 'SOM GERAL: ' + (muted ? 'DESLIGADO' : 'LIGADO') + '  [M]', UW / 2, by + 105, 17, '#f8fafc', 'center', '800');

    // Botao 2: Musica
    T.box(uiCtx, bx + 60, by + 132, 400, 44, '#1e293b', musicOn ? '#38bdf8' : '#64748b', 6);
    T.text(uiCtx, 'MÚSICA DE FUNDO: ' + (musicOn ? 'LIGADA' : 'DESLIGADA'), UW / 2, by + 161, 17, '#f8fafc', 'center', '800');

    // Botao 3: Exibir Missoes na HUD
    T.box(uiCtx, bx + 60, by + 188, 400, 44, '#1e293b', showQuestsHud ? '#facc15' : '#64748b', 6);
    T.text(uiCtx, 'PAINEL DE MISSÕES: ' + (showQuestsHud ? 'VISÍVEL' : 'OCULTO'), UW / 2, by + 217, 17, '#f8fafc', 'center', '800');

    // Fechar
    T.box(uiCtx, bx + 140, by + 252, 240, 42, '#15803d', '#fef08a', 6);
    T.text(uiCtx, 'FECHAR [O]', UW / 2, by + 279, 17, '#ffffff', 'center', '800');
  }

  function handleClick(mx, my, UW, UH) {
    if (!open) return false;
    const bw = 520;
    const bh = 320;
    const bx = UW / 2 - bw / 2;
    const by = UH / 2 - bh / 2;

    if (mx >= bx + 60 && mx <= bx + 460) {
      if (my >= by + 76 && my <= by + 120) {
        if (K8.Audio) K8.Audio.toggleMute();
        syncButtons();
        return true;
      }
      if (my >= by + 132 && my <= by + 176) {
        if (K8.Audio) K8.Audio.toggleMusic();
        return true;
      }
      if (my >= by + 188 && my <= by + 232) {
        showQuestsHud = !showQuestsHud;
        return true;
      }
    }
    if (my >= by + 252 && my <= by + 294 && mx >= bx + 140 && mx <= bx + 380) {
      open = false;
      return true;
    }
    return true;
  }

  return {
    syncButtons,
    toggleFullscreen,
    toggleOpen,
    setOpen,
    isOpen,
    isQuestHudVisible,
    render,
    handleClick,
  };
})();
