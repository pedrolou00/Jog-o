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
  churchPhase: 'outside',
  transitionTimer: 0,
  treePhase: 'dormant',
  treeTimer: 0,
  treeTargetX: 0,
  treeX: 0,
  treeStepTimer: 0,
  churchPriest: null,
  priestClips: {},
  entranceX(world) {
    return K8.Scenarios.BalloonForestRender.getExteriorSceneStart(6) + 640;
  },
  churchEntranceX(world) {
    return K8.Scenarios.BalloonForestRender.getExteriorSceneStart(5) + 730;
  },
  churchExitX() {
    // A porta da imagem interna fica no arco aberto à esquerda.
    return 55;
  },
  livingTreeX() {
    return this.treeX || (K8.Scenarios.BalloonForestRender.getExteriorSceneStart(2) + 450);
  },

  enter({ world, player, audio, dialogues, showBanner }) {
    this.entrancePhase = 'outside';
    this.churchPhase = 'outside';
    this.transitionTimer = 0;
    this.treePhase = 'dormant';
    this.treeTimer = 0;
    this.treeTargetX = 0;
    this.treeX = K8.Scenarios.BalloonForestRender.getExteriorSceneStart(2) + 450;
    this.treeStepTimer = 0;
    this.stopPriestAudio();
    this.churchPriest = this.createChurchPriest();
    world.width = K8.Scenarios.BalloonForestRender.worldWidth;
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
      'src/scenarios/balloon_forest/assets/the-organists-cursed-waltz.mp3',
      { loop: true, volume: 0.24 },
    );
    showBanner('BOSQUE DOS BALÕES · SIGA PARA A DIREITA', 4);
  },

  update({ dt, world, player, input, width, audio, dialogues, showBanner, emitEvent }) {
    const entranceX = this.entranceX(world);
    const churchEntranceX = this.churchEntranceX(world);
    if (this.churchPhase === 'outside' && this.entrancePhase === 'outside' && input.interactPressed && Math.abs(player.x - churchEntranceX) < 110) {
      this.churchPhase = 'enterFadeOut';
      this.transitionTimer = 0;
      audio?.play?.('select');
    } else if (this.churchPhase === 'inside' && input.interactPressed && Math.abs(player.x - this.churchExitX()) < 115) {
      this.churchPhase = 'exitFadeOut';
      this.transitionTimer = 0;
      this.stopPriestAudio();
      if (world.boss === this.churchPriest) {
        world.boss = null;
        world.bossArena = null;
      }
      if (this.churchPriest && this.churchPriest.phase !== 'defeated') {
        this.churchPriest = this.createChurchPriest();
      }
      audio?.play?.('select');
    }

    if (this.churchPhase === 'outside' && this.entrancePhase === 'outside' && input.interactPressed && Math.abs(player.x - entranceX) < 110) {
      this.entrancePhase = 'fadeOut';
      this.transitionTimer = 0;
      audio?.play?.('select');
    }

    const churchTransitioning = ['enterFadeOut', 'enterFadeIn', 'exitFadeOut', 'exitFadeIn'].includes(this.churchPhase);
    if (churchTransitioning) {
      this.transitionTimer += dt;
      player.vx = 0;
      if (this.churchPhase === 'enterFadeOut' && this.transitionTimer >= 0.48) {
        this.churchPhase = 'enterFadeIn';
        this.transitionTimer = 0;
        world.width = K8.Scenarios.BalloonForestRender.churchInteriorWorldWidth;
        player.x = this.churchExitX() + 18;
        player.y = K8.CONFIG.GROUND_Y;
        player.vx = 0;
        player.dir = 1;
        world.cameraX = 0;
      } else if (this.churchPhase === 'enterFadeIn' && this.transitionTimer >= 0.52) {
        this.churchPhase = 'inside';
        this.transitionTimer = 0;
        showBanner('IGREJA ABANDONADA', 2.5);
      } else if (this.churchPhase === 'exitFadeOut' && this.transitionTimer >= 0.48) {
        this.churchPhase = 'exitFadeIn';
        this.transitionTimer = 0;
        world.width = K8.Scenarios.BalloonForestRender.worldWidth;
        player.x = churchEntranceX - 18;
        player.y = K8.CONFIG.GROUND_Y;
        player.vx = 0;
        player.dir = -1;
        world.cameraX = Math.max(0, Math.min(world.width - width, player.x - width / 2));
      } else if (this.churchPhase === 'exitFadeIn' && this.transitionTimer >= 0.52) {
        this.churchPhase = 'outside';
        this.transitionTimer = 0;
        audio?.playScenarioMusic?.(
          'balloon_forest',
          'src/scenarios/balloon_forest/assets/the-organists-cursed-waltz.mp3',
          { loop: true, volume: 0.24 },
        );
      }
    } else if (this.entrancePhase === 'fadeOut') {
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

    if (this.entrancePhase === 'outside' && this.churchPhase === 'outside') {
      this.updateLivingTree({ dt, world, player, audio, showBanner });
    }

    if (this.entrancePhase === 'outside' && this.churchPhase === 'outside' && player.x > entranceX + 70) {
      player.x = entranceX + 70;
      player.vx = 0;
    }
    if (this.churchPhase === 'inside') {
      player.x = Math.max(40, Math.min(world.width - 40, player.x));
      this.updateChurchPriest({ dt, world, player, audio, showBanner });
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
      churchInside: ['enterFadeIn', 'inside', 'exitFadeOut'].includes(this.churchPhase),
      churchPriest: this.churchPriest,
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

  createChurchPriest() {
    const priest = {
      name: 'Padre Devorador',
      x: 655,
      y: K8.CONFIG.GROUND_Y,
      vx: 0,
      dir: 1,
      phase: 'idle_back',
      timer: 0,
      frame: 0,
      giant: false,
      scaleProgress: 0,
      hp: 360,
      maxHp: 360,
      tankMode: true,
      hitCool: 0,
      hitFlash: 0,
      frozenTimer: 0,
      action: 'chase',
      actionTimer: 0,
      stepTimer: 0,
      boltCount: 0,
      slamHit: false,
      pounceHit: false,
      speechDone: false,
      bolts: [],
      update() {},
      render() {},
      takeDamage(amount, world) {
        if (this.phase !== 'combat' || this.hp <= 0) return false;
        this.hp = Math.max(0, this.hp - amount);
        this.hitFlash = 0.14;
        world?.spawnParticles?.(this.x, K8.CONFIG.GROUND_Y - 85, '#c084fc', 8, 85);
        if (this.hp <= 0) {
          this.phase = 'defeated';
          this.bolts.length = 0;
          if (world) {
            world.boss = null;
            world.bossArena = null;
            world.shake = 0.55;
            world.spawnParticles(this.x, K8.CONFIG.GROUND_Y - 90, '#7c3aed', 36, 130);
            world.spawnParticles(this.x, K8.CONFIG.GROUND_Y - 50, '#18181b', 24, 95);
          }
        }
        return true;
      },
    };
    return priest;
  },

  stopPriestAudio() {
    Object.values(this.priestClips).forEach((clip) => {
      if (!clip) return;
      clip.onended = null;
      clip.pause();
      clip.currentTime = 0;
    });
  },

  playPriestAudio(key, src, onEnded) {
    if (!window.Audio || K8.Audio?.isMuted?.()) return false;
    let clip = this.priestClips[key];
    if (!clip) {
      clip = new window.Audio(src);
      clip.volume = 1.0;
      if (window.location?.protocol !== 'file:') {
        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) {
            this.priestAudioCtx = this.priestAudioCtx || new AudioCtx();
            if (this.priestAudioCtx.state === 'suspended') this.priestAudioCtx.resume().catch(() => {});
            const source = this.priestAudioCtx.createMediaElementSource(clip);
            const gain = this.priestAudioCtx.createGain();
            gain.gain.value = 2.4;
            source.connect(gain);
            gain.connect(this.priestAudioCtx.destination);
          }
        } catch (_) {}
      }
      this.priestClips[key] = clip;
    }
    clip.volume = 1.0;
    clip.onended = () => {
      if (onEnded) onEnded();
    };
    clip.currentTime = 0;
    clip.play().catch(() => {});
    return true;
  },

  updateChurchPriest({ dt, world, player, audio, showBanner }) {
    const priest = this.churchPriest;
    if (!priest || priest.phase === 'defeated') return;

    if (priest.hitCool > 0) priest.hitCool = Math.max(0, priest.hitCool - dt);
    if (priest.hitFlash > 0) priest.hitFlash = Math.max(0, priest.hitFlash - dt);

    const dist = Math.abs(player.x - priest.x);
    if (priest.phase === 'idle_back') {
      priest.frame = 0;
      priest.dir = 1;
      if (dist < 210) {
        priest.phase = 'stare';
        priest.timer = 0;
        priest.dir = Math.sign(player.x - priest.x) || -1;
        audio?.stopScenarioMusic?.('balloon_forest');
      }
      return;
    }

    if (priest.phase === 'stare') {
      priest.timer += dt;
      priest.frame = 0;
      priest.dir = Math.sign(player.x - priest.x) || -1;
      if (priest.timer >= 3.0) {
        priest.phase = 'speech1';
        priest.timer = 0;
        priest.speechDone = false;
        showBanner('Padre: "Você sabe o que fazemos com quem tem fé menor...?"', 4.5);
        const started = this.playPriestAudio(
          'speech1',
          'src/scenarios/balloon_forest/assets/priest-speech-1.mp3',
          () => { priest.speechDone = true; },
        );
        if (!started) priest.speechDone = false;
      }
      return;
    }

    if (priest.phase === 'speech1') {
      priest.timer += dt;
      priest.dir = Math.sign(player.x - priest.x) || -1;
      priest.frame = Math.floor(priest.timer * 2.2) % 2 === 0 ? 1 : 5;
      if (priest.speechDone || priest.timer >= 6.5) {
        priest.phase = 'speech2';
        priest.timer = 0;
        priest.speechDone = false;
        showBanner('Padre: "NÓS A DEVORAMOS!"', 3.0);
        this.playPriestAudio(
          'speech2',
          'src/scenarios/balloon_forest/assets/priest-speech-2.mp3',
          () => { priest.speechDone = true; },
        );
      }
      return;
    }

    if (priest.phase === 'speech2') {
      priest.timer += dt;
      priest.dir = Math.sign(player.x - priest.x) || -1;
      priest.frame = 4;
      if (Math.random() < dt * 10) {
        world.spawnParticles(priest.x + (Math.random() - 0.5) * 26, K8.CONFIG.GROUND_Y - 12, '#7c3aed', 2, 40);
      }
      if ((priest.speechDone && priest.timer >= 2.6) || priest.timer >= 3.4) {
        priest.phase = 'transform';
        priest.timer = 0;
        priest.giant = true;
        priest.scaleProgress = 0;
        priest.frame = 4;
        world.shake = 0.65;
        audio?.play?.('pennywiseRoar');
        world.spawnParticles(priest.x, K8.CONFIG.GROUND_Y - 40, '#7c3aed', 32, 135);
      }
      return;
    }

    if (priest.phase === 'transform') {
      priest.timer += dt;
      priest.scaleProgress = Math.min(1, priest.timer / 1.0);
      priest.frame = 4;
      if (priest.timer >= 1.0) {
        priest.phase = 'combat';
        priest.action = 'chase';
        priest.actionTimer = 0;
        priest.stepTimer = 0;
        priest.scaleProgress = 1;
        world.bossArena = {
          id: 'balloon_forest_church',
          center: 450,
          minX: 40,
          maxX: world.width - 40,
          title: 'Igreja Abandonada',
        };
        world.boss = priest;
        showBanner('O PADRE DEVORADOR DESPERTOU!', 2.8);
      }
      return;
    }

    if (priest.phase !== 'combat') return;

    // Atualiza projéteis sombrios
    for (let i = priest.bolts.length - 1; i >= 0; i--) {
      const bolt = priest.bolts[i];
      bolt.x += bolt.vx * dt;
      bolt.life -= dt;
      if (Math.abs(bolt.x - player.x) < 22 && Math.abs(bolt.y - (player.y - 16)) < 24 && player.hp > 0) {
        player.hp = Math.max(0, player.hp - 14);
        player.vx = Math.sign(bolt.vx) * 180;
        world.addText(player.x, player.y - 28, '-14', '#c084fc');
        world.spawnParticles(player.x, player.y - 14, '#9333ea', 10, 75);
        priest.bolts.splice(i, 1);
        continue;
      }
      if (bolt.life <= 0 || bolt.x < 10 || bolt.x > world.width - 10) {
        priest.bolts.splice(i, 1);
      }
    }

    if (priest.frozenTimer > 0) {
      priest.frozenTimer = Math.max(0, priest.frozenTimer - dt);
      priest.frame = 0;
      return;
    }

    priest.actionTimer += dt;
    if (priest.action === 'chase') {
      priest.dir = Math.sign(player.x - priest.x) || priest.dir;
      priest.frame = Math.floor(priest.actionTimer * 5.5) % 2 === 0 ? 2 : 0;
      priest.x = Math.max(70, Math.min(world.width - 70, priest.x + priest.dir * 148 * dt));
      priest.stepTimer += dt;
      if (priest.stepTimer >= 0.36) {
        priest.stepTimer = 0;
        audio?.play?.('pennywiseStep');
        world.shake = Math.max(world.shake || 0, 0.09);
        world.spawnParticles(priest.x, K8.CONFIG.GROUND_Y - 2, '#57534e', 6, 36);
      }
      if (dist < 92) {
        priest.action = 'windup';
        priest.actionTimer = 0;
        priest.slamHit = false;
      } else if (priest.actionTimer >= 2.6) {
        priest.action = Math.random() < 0.55 ? 'pounce_prep' : 'roar';
        priest.actionTimer = 0;
        priest.pounceHit = false;
        priest.boltCount = 0;
      }
    } else if (priest.action === 'windup') {
      priest.frame = 1;
      if (priest.actionTimer >= 0.38) {
        priest.action = 'slam';
        priest.actionTimer = 0;
        world.shake = Math.max(world.shake || 0, 0.45);
        audio?.play?.('pennywiseGrab');
        world.spawnParticles(priest.x + priest.dir * 46, K8.CONFIG.GROUND_Y - 4, '#78716c', 18, 95);
        if (!priest.slamHit && Math.abs(player.x - (priest.x + priest.dir * 42)) < 78 && player.y >= K8.CONFIG.GROUND_Y - 28 && player.hp > 0) {
          priest.slamHit = true;
          player.hp = Math.max(0, player.hp - 22);
          player.vx = priest.dir * 240;
          player.vy = -160;
          world.addText(player.x, player.y - 30, '-22', '#ef4444');
        }
      }
    } else if (priest.action === 'slam') {
      priest.frame = 3;
      if (priest.actionTimer >= 0.36) {
        priest.action = 'recover';
        priest.actionTimer = 0;
      }
    } else if (priest.action === 'pounce_prep') {
      priest.dir = Math.sign(player.x - priest.x) || priest.dir;
      priest.frame = 5;
      if (priest.actionTimer >= 0.42) {
        priest.action = 'pounce';
        priest.actionTimer = 0;
        audio?.play?.('pennywiseRoar');
      }
    } else if (priest.action === 'pounce') {
      priest.frame = priest.actionTimer < 0.22 ? 5 : 2;
      priest.x = Math.max(70, Math.min(world.width - 70, priest.x + priest.dir * 335 * dt));
      if (!priest.pounceHit && Math.abs(player.x - priest.x) < 44 && player.y >= K8.CONFIG.GROUND_Y - 26 && player.hp > 0) {
        priest.pounceHit = true;
        player.hp = Math.max(0, player.hp - 18);
        player.vx = priest.dir * 260;
        player.vy = -170;
        world.addText(player.x, player.y - 30, '-18', '#ef4444');
        world.shake = Math.max(world.shake || 0, 0.38);
      }
      if (priest.actionTimer >= 0.48) {
        priest.action = 'recover';
        priest.actionTimer = 0;
      }
    } else if (priest.action === 'roar') {
      priest.dir = Math.sign(player.x - priest.x) || priest.dir;
      priest.frame = 4;
      if (priest.boltCount === 0 && priest.actionTimer >= 0.25) {
        priest.boltCount = 1;
        priest.bolts.push({ x: priest.x + priest.dir * 38, y: K8.CONFIG.GROUND_Y - 22, vx: priest.dir * 230, life: 3.5 });
        audio?.play?.('portalHit');
      } else if (priest.boltCount === 1 && priest.actionTimer >= 0.62) {
        priest.boltCount = 2;
        priest.bolts.push({ x: priest.x + priest.dir * 38, y: K8.CONFIG.GROUND_Y - 46, vx: priest.dir * 245, life: 3.5 });
        audio?.play?.('portalHit');
      }
      if (priest.actionTimer >= 0.95) {
        priest.action = 'chase';
        priest.actionTimer = 0;
      }
    } else if (priest.action === 'recover') {
      priest.frame = 0;
      if (priest.actionTimer >= 0.42) {
        priest.action = 'chase';
        priest.actionTimer = 0;
      }
    }

    if (priest.hp <= 0) {
      showBanner('O PADRE DEVORADOR FOI DERROTADO!', 3.5);
    }
  },

  renderScreenOverlay({ ctx }) {
    let alpha = 0;
    if (this.churchPhase === 'enterFadeOut' || this.churchPhase === 'exitFadeOut' || this.entrancePhase === 'fadeOut') {
      alpha = Math.min(1, this.transitionTimer / 0.48);
    } else if (this.churchPhase === 'enterFadeIn' || this.churchPhase === 'exitFadeIn' || this.entrancePhase === 'fadeIn') {
      alpha = 1 - Math.min(1, this.transitionTimer / 0.52);
    }
    if (alpha <= 0) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  },

  getInteractionPrompt({ world, player }) {
    if (this.churchPhase === 'inside' && Math.abs(player.x - this.churchExitX()) < 125) {
      return { x: this.churchExitX(), y: K8.CONFIG.GROUND_Y - 26, cost: 0, label: 'Sair da igreja' };
    }
    const churchEntranceX = this.churchEntranceX(world);
    if (this.churchPhase === 'outside' && this.entrancePhase === 'outside' && Math.abs(player.x - churchEntranceX) < 125) {
      return { x: churchEntranceX, y: K8.CONFIG.GROUND_Y - 26, cost: 0, label: 'Entrar na igreja' };
    }
    const entranceX = this.entranceX(world);
    if (this.entrancePhase === 'outside' && Math.abs(player.x - entranceX) < 125) {
      return { x: entranceX, y: K8.CONFIG.GROUND_Y - 26, cost: 0, label: 'Entrar no circo' };
    }
    return null;
  },

  onPlayerDefeated({ world, player }) {
    if (this.treePhase === 'swallow' && this.treeTimer < 1.2) return true;
    if (!player.eaten) world.boss?.startDevour?.(player, world);
    return (world.boss?.devourTimer || 0) > 0;
  },

  isComplete() {
    return false;
  },
});
})();
