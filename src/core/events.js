// ============================================================
// CORE: BARRAMENTO DE EVENTOS (DESACOPLAMENTO ENTRE MÓDULOS)
// ============================================================
window.K8 = window.K8 || {};

K8.Events = (function () {
  const listeners = {};

  function on(eventName, handler) {
    if (!listeners[eventName]) listeners[eventName] = [];
    listeners[eventName].push(handler);
    return function unsubscribe() {
      off(eventName, handler);
    };
  }

  function off(eventName, handler) {
    if (!listeners[eventName]) return;
    listeners[eventName] = listeners[eventName].filter((fn) => fn !== handler);
  }

  function emit(eventName, payload) {
    const list = listeners[eventName];
    if (!list || list.length === 0) return;
    list.slice().forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        if (window.console && console.error) console.error('[K8.Events]', eventName, err);
      }
    });
  }

  function clear() {
    Object.keys(listeners).forEach((k) => delete listeners[k]);
  }

  return { on, off, emit, clear };
})();
