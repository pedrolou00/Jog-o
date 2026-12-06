// ============================================================
// NARRATIVA [PEDRO]: SISTEMA DE MISSÕES E PROGRESSÃO DE OBJETIVOS
// ============================================================
window.K8 = window.K8 || {};

K8.Quests = (function () {
  const state = {
    baseLevel: 0,
    portalsDestroyed: 0,
    portalsTotal: 2,
    bossDefeated: false,
    day: 1,
  };

  function reset() {
    state.baseLevel = 0;
    state.portalsDestroyed = 0;
    state.portalsTotal = 2;
    state.bossDefeated = false;
    state.day = 1;
  }

  function init() {
    if (!K8.Events) return;
    K8.Events.on('game:started', () => reset());
    K8.Events.on('day:dawn', (p) => {
      if (p && p.day) state.day = p.day;
    });
    K8.Events.on('base:upgraded', (p) => {
      if (p && typeof p.level === 'number') state.baseLevel = p.level;
    });
    K8.Events.on('portal:destroyed', (p) => {
      state.portalsDestroyed = p && typeof p.destroyedCount === 'number'
        ? p.destroyedCount
        : state.portalsDestroyed + 1;
    });
    K8.Events.on('boss:defeated', () => {
      state.bossDefeated = true;
    });
  }

  function getActiveSummary() {
    if (state.baseLevel === 0) {
      return {
        title: 'Chama Antiga',
        objectiveText: 'Acenda a Fogueira central com 3 moedas [E]',
        stepCurrent: 1,
        stepTotal: 4,
      };
    }
    if (state.baseLevel < 2) {
      return {
        title: 'Reconstruir o Acampamento',
        objectiveText: 'Recrute aldeões e evolua a base até Vila de Madeira',
        stepCurrent: 2,
        stepTotal: 4,
      };
    }
    if (state.portalsDestroyed < state.portalsTotal) {
      return {
        title: 'Guerra aos Portais',
        objectiveText: 'Destrua os Portais da Ganância (' + state.portalsDestroyed + '/' + state.portalsTotal + ')',
        stepCurrent: 3,
        stepTotal: 4,
      };
    }
    return {
      title: 'Reino em Paz',
      objectiveText: 'Todos os Portais da Ganância foram selados!',
      stepCurrent: 4,
      stepTotal: 4,
    };
  }

  return {
    init,
    reset,
    getActiveSummary,
  };
})();
