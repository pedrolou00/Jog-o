(function () {
  let nextId = 1;

  window.K8 = window.K8 || {};
  K8.nextEntityId = () => nextId++;
})();
