(function () {
// Campanha principal: proteger o reino destruindo os portais.
window.K8 = window.K8 || {};

K8.Scenarios.register('camp', {
  enter({ showBanner }) {
    showBanner('ACAMPAMENTO INICIAL · DEFENDA O REINO E DESTRUA OS PORTAIS', 4);
  },

  isComplete: K8.ScenarioRules.portalsDestroyed,
});

})();
