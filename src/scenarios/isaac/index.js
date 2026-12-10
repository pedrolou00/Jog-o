(function () {
// Arena leste de Isaac Nigan, com entrada narrativa própria.
window.K8 = window.K8 || {};

K8.Scenarios.register('isaac', {
  enter(context) {
    const arena = K8.ScenarioRules.prepareBossArena({ ...context, side: 'east' });
    const boss = new K8.IsaacNiganBoss(arena.maxX - 20);
    context.world.boss = boss;
    context.world.bossArena.gateX = boss.gateX;
    context.emitEvent('boss:spawned', { x: boss.x, boss: 'isaac' });
    if (context.dialogues?.playIsaacIntro) context.dialogues.playIsaacIntro(() => boss.finishIntro());
    else boss.finishIntro();
    context.showBanner('ISAAC NIGAN · [F] PARA PULAR A ENTRADA', 5.5);
  },

  beforeBossUpdate({ world, audio, dialogues }) {
    if (world.boss?.introTimer > 0 && audio?.isMuted?.()) {
      world.boss.introTimer = 0;
      dialogues?.stopIsaacIntro?.();
    }
  },

  onKeyDown({ event, world, dialogues }) {
    if (event.code !== 'KeyF' || !(world.boss?.introTimer > 0)) return false;
    world.boss.finishIntro();
    dialogues?.stopIsaacIntro?.();
    return true;
  },
});

})();
