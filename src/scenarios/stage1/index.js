(function () {
// Regras próprias da primeira fase do reino.
window.K8 = window.K8 || {};

K8.Scenarios.register('stage1', {
  enter({ world, showBanner }) {
    // A Fase 1 ensina a erguer o acampamento; não há portais nesta etapa.
    world.portals.length = 0;
    showBanner('FASE 1 · ACENDA A FOGUEIRA DO ACAMPAMENTO', 4);
  },

  isComplete({ world }) {
    return world.base.level >= 1;
  },
});

})();
