(function () {
// Arena oeste do Comandante Careca.
window.K8 = window.K8 || {};

function spawnCommander(context) {
  const { world, player, audio, dialogues, emitEvent } = context;
  const portalX = world.bossArena.minX - 18;
  const towardCenter = portalX < world.bossArena.center ? 1 : -1;
  const bossX = Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, portalX + towardCenter * 38));
  const boss = new K8.Boss(bossX);
  boss.dir = towardCenter;
  boss.introTimer = 0;
  world.boss = boss;
  world.enemies = [];
  world.soldiers = [];
  world.shake = 0.4;
  dialogues?.setBossFocus?.(true);
  audio.play('bossSpawn');
  audio.playScenarioMusic?.('commander', 'src/engine/audio/boss-careca.mp3', { volume: 0.18 });
  world.spawnParticles(bossX, K8.CONFIG.GROUND_Y - 18, '#4ade80', 22, 110);
  emitEvent('boss:spawned', { x: bossX });
}

K8.Scenarios.register('commander', {
  enter(context) {
    const arena = K8.ScenarioRules.prepareBossArena({ ...context, side: 'west' });
    spawnCommander(context, arena);
    context.showBanner('DERROTE O CHEFE · ' + context.region.location.toUpperCase(), 3.5);
  },
});

})();
