// ============================================================
// NARRATIVA [PEDRO]: MISSÃO PRINCIPAL (GUIA DE ALDEÕES E CONSTRUÇÃO)
// ============================================================
window.K8 = window.K8 || {};

K8.Quests = (function () {
  const state = {
    kingdomName: 'Reino 8-Bit',
    baseLevel: 0,
    recruitedCount: 0,
    hasBuilder: false,
    hasArcher: false,
    builtCount: 0,
    portalsDestroyed: 0,
    portalsTotal: 2,
  };

  function reset(heroId) {
    const hero = heroId && K8.CharacterRegistry ? K8.CharacterRegistry.getById(heroId) : null;
    state.kingdomName = (hero && hero.kingdomName) || 'Reino 8-Bit';
    state.baseLevel = 0;
    state.recruitedCount = 0;
    state.hasBuilder = false;
    state.hasArcher = false;
    state.builtCount = 0;
    state.portalsDestroyed = 0;
    state.portalsTotal = 2;
  }

  function init() {
    if (!K8.Events) return;
    K8.Events.on('game:started', (p) => reset(p && p.heroId));
    K8.Events.on('base:upgraded', (p) => {
      if (p && typeof p.level === 'number') state.baseLevel = p.level;
    });
    K8.Events.on('villager:recruited', () => {
      state.recruitedCount++;
    });
    K8.Events.on('stand:bought', (p) => {
      if (!p) return;
      if (p.type === 'builder') state.hasBuilder = true;
      if (p.type === 'archer') state.hasArcher = true;
    });
    K8.Events.on('structure:built', () => {
      state.builtCount++;
    });
    K8.Events.on('portal:destroyed', (p) => {
      state.portalsDestroyed = p && typeof p.destroyedCount === 'number'
        ? p.destroyedCount
        : state.portalsDestroyed + 1;
    });
  }

  function getActiveSummary() {
    if (state.baseLevel === 0) {
      return {
        kingdomName: state.kingdomName,
        title: 'Passo 1 — Acender o Reino',
        objectiveText: 'Vá até a fogueira no centro e aperte [E] (3 moedas) para liberar as oficinas.',
        stepCurrent: 1,
        stepTotal: 5,
      };
    }

    if (state.recruitedCount === 0) {
      return {
        kingdomName: state.kingdomName,
        title: 'Passo 2 — Contratar Aldeões',
        objectiveText: 'Vá até um acampamento na floresta (esquerda/direita) e aperte [E] (1 moeda) para contratar.',
        stepCurrent: 2,
        stepTotal: 5,
      };
    }

    if (!state.hasBuilder || !state.hasArcher) {
      let text = 'Compre Martelo (esquerda, 3 moedas) e Arco (direita, 2 moedas) com [E] para definir Construtor e Arqueiro.';
      if (state.hasBuilder && !state.hasArcher) {
        text = 'Falta o Arqueiro! Vá à oficina da direita e aperte [E] (2 moedas) para comprar um Arco.';
      } else if (!state.hasBuilder && state.hasArcher) {
        text = 'Falta o Construtor! Vá à oficina da esquerda e aperte [E] (3 moedas) para comprar um Martelo.';
      }
      return {
        kingdomName: state.kingdomName,
        title: 'Passo 3 — Definir Construtor e Arqueiro',
        objectiveText: text,
        stepCurrent: 3,
        stepTotal: 5,
      };
    }

    if (state.builtCount === 0) {
      return {
        kingdomName: state.kingdomName,
        title: 'Passo 4 — Como Construir',
        objectiveText: 'Chegue perto de um monte de terra (muralha) ou rocha (torre) e aperte [E] — seu Construtor fará a obra!',
        stepCurrent: 4,
        stepTotal: 5,
      };
    }

    if (state.portalsDestroyed < state.portalsTotal) {
      return {
        kingdomName: state.kingdomName,
        title: 'Missão Final — Portais da Ganância (' + state.portalsDestroyed + '/' + state.portalsTotal + ')',
        objectiveText: 'Continue expandindo muralhas/torres com [E] e destrua os 2 Portais nas pontas do mapa!',
        stepCurrent: 5,
        stepTotal: 5,
      };
    }

    return {
      kingdomName: state.kingdomName,
      title: 'Vitória do Reino',
      objectiveText: 'Todos os Portais da Ganância foram destruídos!',
      stepCurrent: 5,
      stepTotal: 5,
    };
  }

  return {
    init,
    reset,
    getActiveSummary,
  };
})();
