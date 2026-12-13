(function () {
// Arena leste do Pennywise.
window.K8 = window.K8 || {};

function spawnPennywise(context, position) {
  const { world, player, audio, dialogues, emitEvent } = context;
  const spawnSide = player.x > K8.CONFIG.CENTER_X ? -1 : 1;
  const bossX = Math.max(140, Math.min(K8.CONFIG.WORLD_WIDTH - 140, position ?? player.x + spawnSide * 170));
  world.enemies = [];
  world.soldiers = [];
  const boss = new K8.PennywiseBoss(bossX);
  boss.dir = player.x >= bossX ? 1 : -1;
  boss.pendingFirstChase = true;
  world.boss = boss;
  world.shake = 0.5;
  audio.unlock?.();
  dialogues?.setBossFocus?.(true);
  audio.play('pennywiseLaugh');
  audio.playScenarioMusic?.('pennywise', 'src/engine/audio/pennywise-theme.mp3', { volume: 0.24 });
  boss.speakAndWait('spawn', 5.2);
  world.spawnParticles(bossX, K8.CONFIG.GROUND_Y - 18, '#ef4444', 24, 110);
  emitEvent('boss:spawned', { x: bossX, boss: 'pennywise' });
}

K8.Scenarios.register('pennywise', {
  enter(context) {
    const arena = K8.ScenarioRules.prepareBossArena({ ...context, side: 'east' });
    spawnPennywise(context, arena.maxX - 20);
    context.showBanner('DERROTE O CHEFE · ' + context.region.location.toUpperCase(), 3.5);
  },

  retryEntry({ world }) {
    return world?.boss?.isPennywise && world.boss.hp > 0
      ? { retryPennywise: true, label: 'VOLTAR À LUTA CONTRA PENNYWISE' }
      : null;
  },

  onMiniGameResult({ won, world, player, audio, showBanner }) {
    if (won) {
      audio.play('marioWin');
      if (world.boss) {
        world.boss.enraged = true;
        world.boss.subtitle = 'A Coisa • Fúria Descontrolada';
      }
      showBanner('VOCÊ ESCAPOU DO PESADELO! PENNYWISE ESTÁ FURIOSO!', 3.2);
    } else {
      player.hp = 0;
      world.boss?.startDevour(player, world);
      showBanner('VOCÊ PERDEU NO PESADELO! PENNYWISE TE DEVOROU!', 3.2);
    }
    return true;
  },

  onPlayerDefeated({ world, player }) {
    if (!player.eaten) world.boss?.startDevour(player, world);
    return (world.boss?.devourTimer || 0) > 0;
  },
});

})();
