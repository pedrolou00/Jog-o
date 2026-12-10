(function () {
// Cenário independente do Bosque dos Balões.
window.K8 = window.K8 || {};

K8.Scenarios.register('balloon_forest', {
  standalone: true,
  updateMode: 'exclusive',
  worldWidth: K8.Scenarios.BalloonForestRender.worldWidth,
  advanceTime: false,
  showNarrative: false,

  entrancePhase: 'outside',
  transitionTimer: 0,
  entranceX(world) {
    return K8.Scenarios.BalloonForestRender.getSceneStart(4, world.width) + 520;
  },
  interiorStart(world) {
    return K8.Scenarios.BalloonForestRender.getSceneStart(5, world.width);
  },

  enter({ world, player, audio, dialogues, showBanner }) {
    this.entrancePhase = 'outside';
    this.transitionTimer = 0;
    world.cameraX = 0;
    world.equipmentX = -10000;
    world.portals.length = 0;
    world.enemies.length = 0;
    world.animals.length = 0;
    world.villagers.length = 0;
    world.soldiers.length = 0;
    world.projectiles.length = 0;
    world.base.x = -10000;
    world.camps = [];
    world.walls = [];
    world.towers = [];
    world.boss = null;
    world.bossArena = null;
    world.isNight = true;
    world.timeOfDay = 0.78;
    player.x = 100;
    player.y = K8.CONFIG.GROUND_Y;
    player.dir = 1;
    dialogues?.clear?.();
    audio?.setMood?.('night');
    audio?.playScenarioMusic?.(
      'balloon_forest',
      'src/scenarios/balloon_forest/assets/beneath-the-painted-canopy.mp3',
      { loop: true, volume: 0.24 },
    );
    showBanner('BOSQUE DOS BALÕES · SIGA PARA A DIREITA', 4);
  },

  update({ dt, world, player, input, width, audio, dialogues, showBanner, emitEvent }) {
    const entranceX = this.entranceX(world);
    if (this.entrancePhase === 'outside' && input.interactPressed && Math.abs(player.x - entranceX) < 110) {
      this.entrancePhase = 'fadeOut';
      this.transitionTimer = 0;
      audio?.play?.('select');
    }

    if (this.entrancePhase === 'fadeOut') {
      this.transitionTimer += dt;
      player.vx = 0;
      if (this.transitionTimer >= 0.48) {
        this.entrancePhase = 'fadeIn';
        this.transitionTimer = 0;
        player.x = this.interiorStart(world) + 130;
        player.y = K8.CONFIG.GROUND_Y;
        player.vx = 0;
        player.dir = 1;
        world.cameraX = this.interiorStart(world);
      }
    } else if (this.entrancePhase === 'fadeIn') {
      this.transitionTimer += dt;
      player.vx = 0;
      if (this.transitionTimer >= 0.52) {
        this.entrancePhase = 'inside';
        this.transitionTimer = 0;
        showBanner('CIRCO DOS BALÕES', 2.5);
      }
    } else {
      player.update(dt, input, world);
    }

    if (this.entrancePhase === 'outside' && player.x > entranceX + 70) {
      player.x = entranceX + 70;
      player.vx = 0;
    }
    const interiorStart = this.interiorStart(world);
    if (this.entrancePhase === 'inside') {
      player.x = Math.max(interiorStart + 40, player.x);
    }

    const finalStart = K8.Scenarios.BalloonForestRender.getSceneStart(6, world.width);
    const bossTriggerX = finalStart + 110;
    if (this.entrancePhase === 'inside' && !world.boss && player.x >= bossTriggerX) {
      const center = finalStart + 450;
      world.bossArena = {
        id: 'balloon_forest',
        center: finalStart + 430,
        minX: interiorStart + 40,
        maxX: world.width - 80,
        title: 'Circo dos Balões',
      };
      world.boss = new K8.PennywiseBoss(center);
      world.boss.dir = player.x >= center ? 1 : -1;
      world.boss.pendingFirstChase = true;
      world.boss.speakAndWait('spawn', 5.2);
      world.isNight = true;
      world.timeOfDay = 0.78;
      world.shake = 0.5;
      audio?.unlock?.();
      dialogues?.setBossFocus?.(true);
      audio?.play?.('pennywiseLaugh');
      audio?.playScenarioMusic?.('pennywise', 'src/engine/audio/pennywise-theme.mp3', { volume: 0.24 });
      world.spawnParticles(center, K8.CONFIG.GROUND_Y - 18, '#ef4444', 24, 110);
      this.updateMode = 'normal';
      showBanner('PENNYWISE SURGIU NO CIRCO!', 3.5);
      emitEvent?.('boss:spawned', { x: center, boss: 'pennywise', scenario: 'balloon_forest' });
      return;
    }

    if (world.boss?.hp > 0) {
      world.boss.update(dt, world, player);
      const { minX, maxX } = world.bossArena;
      player.x = Math.max(minX, Math.min(maxX, player.x));
      world.boss.x = Math.max(minX, Math.min(maxX, world.boss.x));
    }

    const cameraMinX = this.entrancePhase === 'outside' || this.entrancePhase === 'fadeOut' ? 0 : interiorStart;
    const cameraTarget = Math.max(cameraMinX, Math.min(world.width - width, player.x - width / 2));
    world.cameraX += (cameraTarget - world.cameraX) * Math.min(1, dt * 8);
    input.interactPressed = false;
    if (!world.boss) input.ultimatePressed = false;
  },

  renderWorld(context) {
    K8.Scenarios.BalloonForestRender.render(context);
  },

  renderScreenOverlay({ ctx }) {
    let alpha = 0;
    if (this.entrancePhase === 'fadeOut') alpha = Math.min(1, this.transitionTimer / 0.48);
    else if (this.entrancePhase === 'fadeIn') alpha = 1 - Math.min(1, this.transitionTimer / 0.52);
    if (alpha <= 0) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  },

  getInteractionPrompt({ world, player }) {
    const entranceX = this.entranceX(world);
    if (this.entrancePhase === 'outside' && Math.abs(player.x - entranceX) < 125) {
      return { x: entranceX, y: K8.CONFIG.GROUND_Y - 26, cost: 0, label: 'Entrar no circo' };
    }
    return null;
  },

  onPlayerDefeated({ world, player }) {
    if (!player.eaten) world.boss?.startDevour(player, world);
    return (world.boss?.devourTimer || 0) > 0;
  },

  isComplete() {
    return false;
  },
});
})();
