(function () {
// Regras reutilizáveis pelas etapas que usam o combate padrão do reino.
window.K8 = window.K8 || {};
K8.ScenarioRules = K8.ScenarioRules || {};

K8.ScenarioRules.portalsDestroyed = function ({ world }) {
  return world.portals.length > 0 && world.portals.every((portal) => portal.destroyed);
};


K8.ScenarioRules.prepareBossArena = function ({ region, world, player, audio, viewWidth, side }) {
  const west = side === 'west';
  const center = west ? 610 : K8.CONFIG.WORLD_WIDTH - 610;
  const minX = center - 208;
  const maxX = center + 208;
  world.bossArena = { id: region.id, center, minX, maxX, title: region.location };
  world.timeOfDay = west ? 0.53 : 0.75;
  world.isNight = !west;
  audio?.setMood?.(world.isNight ? 'night' : 'day');
  world.base.x = center;
  world.shrine.x = world.stable.x = world.farm.x = -1000;
  world.camps = [];
  world.stands = [];
  world.walls = [];
  world.towers = [];
  world.portals = [];
  world.trees = world.trees.filter((tree) => !tree.towerSite);
  world.buildingSites = [[center, 215]];
  player.x = west ? maxX - 20 : minX + 20;
  player.dir = west ? -1 : 1;
  world.equipmentX = player.x;
  world.cameraX = center - viewWidth / 2;
  return { center, minX, maxX };
};

})();
