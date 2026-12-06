// ============================================================
// NARRATIVA [PEDRO]: SISTEMA E FILA DE DIÁLOGOS
// ============================================================
window.K8 = window.K8 || {};

K8.Dialogues = (function () {
  const queue = [];
  let current = null;

  function enqueue(entry) {
    if (!entry || !entry.text) return;
    queue.push({
      speaker: entry.speaker || 'Narrador',
      speakerTitle: entry.speakerTitle || '',
      speakerPortraitId: entry.speakerPortraitId || null,
      text: entry.text,
      accentColor: entry.accentColor || '#facc15',
      duration: entry.duration || 5.0,
      remaining: entry.duration || 5.0,
    });
    if (!current) current = queue.shift();
  }

  function advance() {
    current = queue.length > 0 ? queue.shift() : null;
  }

  function clear() {
    queue.length = 0;
    current = null;
  }

  function update(dt) {
    if (!current) return;
    current.remaining -= dt;
    if (current.remaining <= 0) {
      advance();
    }
  }

  function getCurrent() {
    return current;
  }

  return {
    enqueue,
    advance,
    clear,
    update,
    getCurrent,
  };
})();
