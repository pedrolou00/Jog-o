(function () {
// Cenário independente do Bosque dos Balões.
window.K8 = window.K8 || {};

K8.Scenarios.register('balloon_forest', {
  standalone: true,
  updateMode: 'exclusive',
  showNarrative: false,

  enter({ world, player, audio, dialogues, showBanner }) {
    world.cameraX = 0;
    world.equipmentX = -10000;
    world.portals.length = 0;
    world.enemies.length = 0;
    world.animals.length = 0;
    world.villagers.length = 0;
    world.isNight = true;
    world.timeOfDay = 0.78;
    player.x = 100;
    player.y = K8.CONFIG.GROUND_Y;
    player.dir = 1;
    dialogues?.clear?.();
    audio?.setMood?.('night');
    showBanner('BOSQUE DOS BALÕES · SIGA PARA A DIREITA', 4);
  },

  update({ dt, world, player, input, width }) {
    player.update(dt, input, world);
    const cameraTarget = Math.max(0, Math.min(K8.CONFIG.WORLD_WIDTH - width, player.x - width / 2));
    world.cameraX += (cameraTarget - world.cameraX) * Math.min(1, dt * 8);
    input.interactPressed = false;
    input.ultimatePressed = false;
  },

  renderWorld(context) {
    K8.Scenarios.BalloonForestRender.render(context);
  },

  getInteractionPrompt() {
    return null;
  },

  isComplete() {
    return false;
  },
});
})();
