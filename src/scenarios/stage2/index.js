(function () {
// Segunda fase: destruir os Portais da Ganância.
window.K8 = window.K8 || {};

K8.Scenarios.register('stage2', {
  enter({ showBanner }) {
    showBanner('FASE 2 · DESTRUA OS PORTAIS DA GANÂNCIA', 4);
  },

  isComplete: K8.ScenarioRules.portalsDestroyed,
});

})();
