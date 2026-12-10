(function () {
// Registro simples de cenários: o núcleo conhece o contrato, não cada fase.
window.K8 = window.K8 || {};

K8.Scenarios = (function () {
  const scenarios = new Map();

  function register(id, scenario) {
    if (!id || !scenario) throw new Error('Cenário precisa de id e definição.');
    scenarios.set(id, scenario);
  }

  function get(id) {
    return scenarios.get(id) || null;
  }

  function restorePlayerProgress(context) {
    for (const scenario of scenarios.values()) scenario.restorePlayerProgress?.(context);
  }

  return { register, get, restorePlayerProgress };
})();

})();
