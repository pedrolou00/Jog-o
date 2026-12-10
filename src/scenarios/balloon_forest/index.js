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
  treePhase: 'dormant',
  treeTimer: 0,
  treeTargetX: 0,
  treeX: 0,
  treeStepTimer: 0,
  entranceX(world) {
    return K8.Scenarios.BalloonForestRender.getExteriorSceneStart(4) + 640;
  },
  livingTreeX() {
    return this.treeX || (K8.Scenarios.BalloonForestRender.getExteriorSceneStart(1) + 450);
  },

  enter({ world, player, audio, dialogues, showBanner }) {
    this.entrancePhase = 'outside';
    this.transitionTimer = 0;
    this.treePhase = 'dormant';
    this.treeTimer = 0;
    this.treeTargetX = 0;
    this.treeX = K8.Scenarios.BalloonForestRender.getExteriorSceneStart(1) + 450;
    this.treeStepTimer = 0;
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
        world.width = K8.Scenarios.BalloonForestRender.interiorWorldWidth;
        player.x = 130;
        player.y = K8.CONFIG.GROUND_Y;
        player.vx = 0;
        player.dir = 1;
        world.cameraX = 0;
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

    if (this.entrancePhase === 'outside') {
      this.updateLivingTree({ dt, world, player, audio, showBanner });
    }

    if (this.entrancePhase === 'outside' && player.x > entranceX + 70) {
      player.x = entranceX + 70;
      player.vx = 0;
    }
    if (this.entrancePhase === 'inside') {
      player.x = Math.max(40, player.x);
    }

    const finalStart = K8.Scenarios.BalloonForestRender.getInteriorSceneStart(1);
    const bossTriggerX = finalStart + 110;
    if (this.entrancePhase === 'inside' && !world.boss && player.x >= bossTriggerX) {
      const center = finalStart + 450;
      world.bossArena = {
        id: 'balloon_forest',
        center: finalStart + 430,
        minX: 40,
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

    const cameraTarget = Math.max(0, Math.min(world.width - width, player.x - width / 2));
    world.cameraX += (cameraTarget - world.cameraX) * Math.min(1, dt * 8);
    input.interactPressed = false;
    if (!world.boss) input.ultimatePressed = false;
  },

  renderWorld(context) {
    K8.Scenarios.BalloonForestRender.render({
      ...context,
      inside: this.entrancePhase === 'fadeIn' || this.entrancePhase === 'inside',
      livingTree: {
        x: this.livingTreeX(),
        phase: this.treePhase,
        timer: this.treeTimer,
        facing: Math.sign(context.player.x - this.livingTreeX()) || 1,
      },
    });
  },

  updateLivingTree({ dt, world, player, audio, showBanner }) {
    const distance = Math.abs(player.x - this.livingTreeX());
    if (this.treePhase === 'dormant' && distance < 230) {
      this.treePhase = 'awakening';
      this.treeTimer = 0;
      audio?.play?.('portalHit');
      world.shake = Math.max(world.shake || 0, 0.18);
      world.spawnParticles(this.livingTreeX(), K8.CONFIG.GROUND_Y - 8, '#a3e635', 16, 55);
      showBanner('ALGO SE MEXE DENTRO DA ÁRVORE...', 2.4);
    }

    if (this.treePhase === 'awakening') {
      this.treeTimer += dt;
      if (this.treeTimer >= 1.05) {
        this.treePhase = 'waiting';
        this.treeTimer = 0;
        showBanner('A ÁRVORE DESPERTOU!', 1.8);
      }
    } else if (this.treePhase === 'waiting') {
      this.treeTimer += dt;
      if (this.treeTimer >= 6) {
        this.treePhase = 'walk';
        this.treeTimer = 0;
        this.treeStepTimer = 0;
        audio?.play?.('pennywiseRoar');
        world.shake = Math.max(world.shake || 0, 0.32);
        showBanner('A ÁRVORE VEM ATRÁS DE VOCÊ!', 2.6);
      }
    } else if (this.treePhase === 'walk') {
      this.treeTimer += dt;
      if (distance < 80) {
        this.treePhase = 'attack';
        this.treeTimer = 0;
        this.treeTargetX = player.x;
        audio?.play?.('pennywiseRoar');
        world.shake = Math.max(world.shake || 0, 0.42);
        world.spawnParticles(this.livingTreeX(), K8.CONFIG.GROUND_Y - 105, '#84cc16', 22, 90);
      } else {
        const direction = Math.sign(player.x - this.livingTreeX());
        this.treeX = Math.max(90, Math.min(world.width - 90, this.livingTreeX() + direction * 88 * dt));
        this.treeStepTimer += dt;
        if (this.treeStepTimer >= 0.42) {
          this.treeStepTimer = 0;
          audio?.play?.('pennywiseStep');
          world.shake = Math.max(world.shake || 0, 0.08);
          world.spawnParticles(this.livingTreeX(), K8.CONFIG.GROUND_Y - 3, '#78634a', 5, 28);
        }
      }
    } else if (this.treePhase === 'attack') {
      this.treeTimer += dt;
      if (distance > 225) {
        this.treePhase = 'recover';
        this.treeTimer = 0;
      } else if (this.treeTimer >= 0.48) {
        this.treePhase = 'grab';
        this.treeTimer = 0;
        player.trappedInMouth = true;
        player.vx = 0;
        audio?.play?.('pennywiseGrab');
        world.shake = Math.max(world.shake || 0, 0.55);
      }
    } else if (this.treePhase === 'grab') {
      this.treeTimer += dt;
      player.x += (this.livingTreeX() - player.x) * Math.min(1, dt * 7);
      player.y += (K8.CONFIG.GROUND_Y - 95 - player.y) * Math.min(1, dt * 5);
      if (this.treeTimer >= 0.72) {
        this.treePhase = 'swallow';
        this.treeTimer = 0;
        player.trappedInMouth = false;
        player.eaten = true;
        player.hp = 0;
        audio?.play?.('pennywiseBite');
        world.spawnParticles(this.livingTreeX(), K8.CONFIG.GROUND_Y - 150, '#a3e635', 28, 100);
      }
    } else if (this.treePhase === 'swallow') {
      this.treeTimer += dt;
      if (this.treeTimer >= 1.2) {
        this.treePhase = 'recover';
        this.treeTimer = 0;
      }
    } else if (this.treePhase === 'recover') {
      this.treeTimer += dt;
      if (this.treeTimer >= 0.8) {
        this.treePhase = 'walk';
        this.treeTimer = 0;
      }
    }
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
    if (this.treePhase === 'swallow' && this.treeTimer < 1.2) return true;
    if (!player.eaten) world.boss?.startDevour(player, world);
    return (world.boss?.devourTimer || 0) > 0;
  },

  isComplete() {
    return false;
  },
});
})();
