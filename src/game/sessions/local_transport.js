export function createLocalTransportPair() {
  const listeners = [new Set(), new Set()];
  const open = [true, true];

  function endpoint(index) {
    const other = 1 - index;
    return Object.freeze({
      send(message) {
        if (!open[index] || !open[other]) return false;
        queueMicrotask(() => {
          if (open[other]) listeners[other].forEach((listener) => listener(message));
        });
        return true;
      },
      onMessage(listener) {
        if (typeof listener !== 'function') throw new TypeError('O listener precisa ser uma função.');
        listeners[index].add(listener);
        return () => listeners[index].delete(listener);
      },
      close() {
        open[index] = false;
        listeners[index].clear();
      },
      get connected() {
        return open[index] && open[other];
      },
    });
  }

  return [endpoint(0), endpoint(1)];
}

window.K8 = window.K8 || {};
K8.createLocalTransportPair = createLocalTransportPair;
