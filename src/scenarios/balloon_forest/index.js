(function () {
// Cenário independente do Bosque dos Balões.
window.K8 = window.K8 || {};

const PRIEST_INTRO_DIALOGUE = [
  { startAt: 0, duration: 6.408, file: 'priest-dialogue-01.mp3', speaker: 'PADRE', portrait: null, accent: '#c084fc', text: 'Sejam bem-vindos, meus filhos. Não é comum receber visitantes por estas terras...' },
  { startAt: 6.758, duration: 5.112, file: 'priest-dialogue-02.mp3', speaker: 'DIEGO', portrait: 'theron', accent: '#fde047', text: 'Estamos procurando respostas. Você sabe o que está acontecendo nesta região?' },
  { startAt: 12.320, duration: 7.392, file: 'priest-dialogue-03.mp3', speaker: 'PADRE', portrait: null, accent: '#c084fc', text: '(Sorri discretamente.) Ah... respostas. Todos procuram respostas. Mas nem todos estão preparados para encontrá-las.' },
  { startAt: 20.262, duration: 2.424, file: 'priest-dialogue-04.mp3', speaker: 'PEDRO', portrait: 'kael', accent: '#7dd3fc', text: 'E aquelas criaturas? De onde estão vindo?' },
  { startAt: 23.136, duration: 8.904, file: 'priest-dialogue-05.mp3', speaker: 'PADRE', portrait: null, accent: '#c084fc', text: 'Existem coisas neste mundo que jamais deveriam ter sido despertadas. E vocês... parecem estar despertando algo.' },
  { startAt: 32.490, duration: 1.512, file: 'priest-dialogue-06.mp3', speaker: 'DIEGO', portrait: 'theron', accent: '#fde047', text: 'O que quer dizer com isso?' },
  { startAt: 34.602, duration: 5.856, file: 'priest-dialogue-07.mp3', speaker: 'PADRE', portrait: null, accent: '#c084fc', text: 'Sabe o que fazemos quando encontramos alguém com uma fé menor?' },
  { startAt: 44.352, duration: 3.648, file: 'priest-dialogue-08.mp3', speaker: 'PADRE', portrait: null, accent: '#c084fc', text: 'Nós a devoramos.' },
];

const PRIEST_INTRO_SUBTITLES = [
  ...PRIEST_INTRO_DIALOGUE.slice(0, 7).map((line, index) => ({
    ...line,
    duration: [6.758, 5.562, 7.942, 2.874, 9.354, 2.112, 5.856][index],
  })),
  { duration: 3.894, speaker: 'PADRE', portrait: null, accent: '#c084fc', text: 'O sorriso dele aumenta lentamente.' },
  { ...PRIEST_INTRO_DIALOGUE[7], duration: 3.648 },
];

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
  cryptSnake: null,
  cryptSnakeDefeated: false,
  companions: [],
  fallingDummies: [],
  dummyAmbushTriggered: false,
  checkpointActive: false,
  checkpointPromptShown: false,
  cryptStoneProgress: 0,
  cryptStonePushCount: 20,
  balloonElapsed: 0,
  handGrab: null,
  handTrapSpots: [],
  priestIntroDuration: 48,
  priestReturnMusicTimer: 0,
  priestReturnMusicPending: false,
  priestDialogueClips: [],
  priestDialogueIndex: -1,
  churchEntranceX(world) {
    return K8.Scenarios.BalloonForestRender.churchEntranceX;
  },
  churchExitX() {
    // A porta da imagem interna fica no arco aberto à esquerda.
    return 55;
  },
  toolboxX() {
    return 190;
  },
  createGroundHandSpots(world, startX) {
    const render = K8.Scenarios.BalloonForestRender;
    const ground = K8.CONFIG.GROUND_Y;
    const { right: pitRight } = render.getPitGapBounds();
    const cryptX = render.getCryptTunnelX();
    const saveTorchX = render.getSaveTorchX();
    const start = Math.max(pitRight + 120, startX + 75);
    const end = this.churchEntranceX(world) - 260;
    const spots = [];
    for (let x = start + Math.random() * 35; x < end; x += 80 + Math.random() * 50) {
      const candidateX = Math.round(x + (Math.random() - 0.5) * 42);
      const onGround = render.getPlatformFloor({ x: candidateX, previousY: ground }) === ground;
      const nearLandmark = Math.abs(candidateX - cryptX) < 175 || Math.abs(candidateX - saveTorchX) < 85;
      if (onGround && !nearLandmark) {
        spots.push({
          x: candidateX,
          phase: 'waiting',
          timer: 0,
          spawnDelay: 0.2 + Math.random() * 4.2,
          stayDuration: 2.7 + Math.random() * 0.6,
          escapePresses: 0,
        });
      }
    }
    return spots;
  },
  livingTreeX() {
    return this.treeX || (K8.Scenarios.BalloonForestRender.getExteriorSceneStart(2) + 450);
  },

  enter({ world, player, audio, dialogues, showBanner, entry }) {
    const respawnAtChurch = entry?.respawnAtChurch === true;
    const respawnAtCircus = entry?.respawnAtCircus === true;
    const respawnAtCheckpoint = entry?.respawnAtCheckpoint === true;
    const retrying = respawnAtChurch || respawnAtCircus || respawnAtCheckpoint;
    if (!retrying) this.cryptSnakeDefeated = false;
    this.cryptStoneProgress = retrying && this.cryptSnakeDefeated ? 1 : 0;
    this.checkpointActive = respawnAtCheckpoint;
    this.checkpointPromptShown = false;
    this.updateMode = 'exclusive';
    this.entrancePhase = respawnAtCircus ? 'inside' : 'outside';
    this.churchPhase = respawnAtChurch ? 'inside' : 'outside';
    this.transitionTimer = 0;
    this.treePhase = 'dormant';
    this.treeTimer = 0;
    this.treeTargetX = 0;
    this.treeX = K8.Scenarios.BalloonForestRender.getExteriorSceneStart(2) + 450;
    this.treeStepTimer = 0;
    this.stopPriestDialogueClips();
    this.loadPriestDialogueClips();
    this.priestReturnMusicTimer = respawnAtChurch ? 48 : 0;
    this.priestReturnMusicPending = respawnAtChurch;
    this.churchPriest = this.createChurchPriest();
    this.cryptSnake = this.createCryptSnake(K8.Scenarios.BalloonForestRender.getCryptTunnelX());
    if (this.cryptSnakeDefeated && retrying) {
      this.cryptSnake.phase = 'defeated';
    }
    player.trappedBySnake = false;
    player.knockdownTimer = 0;
    this.companions = [];
    this.fallingDummies = [];
    this.dummyAmbushTriggered = respawnAtCheckpoint;
    this.balloonElapsed = 0;
    this.handGrab = null;
    this.handTrapSpots = [];
    world.width = respawnAtChurch
      ? K8.Scenarios.BalloonForestRender.churchInteriorWorldWidth
      : respawnAtCircus
        ? K8.Scenarios.BalloonForestRender.interiorWorldWidth
        : K8.Scenarios.BalloonForestRender.worldWidth;
    world.cameraX = 0;
    world.balloonForestCheckpointActive = this.checkpointActive;
    world.cryptStoneProgress = this.cryptStoneProgress;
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
    const circusStart = K8.Scenarios.BalloonForestRender.getInteriorSceneStart(1);
    const torchX = K8.Scenarios.BalloonForestRender.getSaveTorchX();
    player.x = respawnAtChurch ? 150 : respawnAtCircus ? circusStart + 290 : respawnAtCheckpoint ? torchX - 82 : 100;
    if (!respawnAtChurch && !respawnAtCircus) {
      this.handTrapSpots = this.createGroundHandSpots(world, player.x);
    }
    if (respawnAtCheckpoint) world.cameraX = Math.max(0, player.x - K8.CONFIG.CENTER_X);
    player.y = K8.CONFIG.GROUND_Y;
    player.dir = 1;
    this.createCompanions(player);
    dialogues?.clear?.();
    audio?.setMood?.('night');
    if (respawnAtChurch) {
      const priest = this.churchPriest;
      priest.phase = 'combat';
      priest.giant = true;
      priest.scaleProgress = 1;
      priest.frame = 0;
      priest.dir = Math.sign(player.x - priest.x) || -1;
      world.bossArena = {
        id: 'balloon_forest_church',
        center: 450,
        minX: 40,
        maxX: world.width - 40,
        title: 'Igreja Abandonada',
      };
      world.boss = priest;
      audio?.stopScenarioMusic?.('balloon_forest');
      showBanner('VOCÊ RENASCEU · O PADRE DEVORADOR VOLTOU!', 3.5);
    } else if (respawnAtCircus) {
      const center = circusStart + 450;
      const boss = new K8.PennywiseBoss(center);
      boss.dir = -1;
      boss.pendingFirstChase = true;
      boss.speakAndWait('spawn', 5.2);
      world.bossArena = {
        id: 'balloon_forest', center: circusStart + 430,
        minX: 40, maxX: world.width - 80, title: 'Circo dos Balões',
      };
      world.boss = boss;
      world.cameraX = Math.max(0, player.x - K8.CONFIG.CENTER_X);
      this.updateMode = 'normal';
      audio?.stopScenarioMusic?.('balloon_forest');
      audio?.playScenarioMusic?.('pennywise', 'src/engine/audio/pennywise-theme.mp3', { volume: 0.24 });
      audio?.play?.('pennywiseLaugh');
      dialogues?.setBossFocus?.(true);
      showBanner('VOCÊ RENASCEU · ENFRENTE PENNYWISE NOVAMENTE!', 3.5);
    } else if (respawnAtCheckpoint) {
      audio?.playScenarioMusic?.(
        'balloon_forest',
        'src/scenarios/balloon_forest/assets/the-organists-cursed-waltz.mp3',
        { loop: true, volume: 0.24 },
      );
      showBanner('VOCÊ RENASCEU NA TOCHA ASSOMBRADA', 3.5);
    } else {
      audio?.playScenarioMusic?.(
        'balloon_forest',
        'src/scenarios/balloon_forest/assets/the-organists-cursed-waltz.mp3',
        { loop: true, volume: 0.24 },
      );
      showBanner('BOSQUE DOS BALÕES · SIGA PARA A DIREITA', 4);
    }
  },

  retryEntry({ world }) {
    if (this.entrancePhase === 'inside' && world?.boss?.isPennywise && world.boss.hp > 0) {
      return { respawnAtCircus: true, label: 'VOLTAR À LUTA CONTRA PENNYWISE' };
    }
    const priest = this.churchPriest;
    const fightInProgress = this.churchPhase === 'inside' &&
      ['transform', 'combat', 'spider_transform', 'spider', 'spider_death'].includes(priest?.phase) &&
      (world?.boss === priest || priest.phase === 'transform');
    if (fightInProgress) return { respawnAtChurch: true, label: 'RENASCER NA IGREJA' };
    if (this.checkpointActive && this.entrancePhase === 'outside' && this.churchPhase === 'outside') {
      return { respawnAtCheckpoint: true, label: 'RENASCER NA TOCHA ASSOMBRADA' };
    }
    return null;
  },

  update({ dt, world, player, input, width, audio, dialogues, showBanner, emitEvent, openEquipment }) {
    if (this.entrancePhase === 'outside' && this.churchPhase === 'outside') {
      this.balloonElapsed += dt;
    }
    this.updateScenarioParticles(dt, world);
    this.updateFallingDummies(dt, world, player);
    const handGrabbed = this.updateGroundHand(dt, { world, player, input, audio });
    if (this.priestReturnMusicPending) {
      this.priestReturnMusicTimer = Math.max(0, this.priestReturnMusicTimer - dt);
      if (this.priestReturnMusicTimer === 0) {
        this.priestReturnMusicPending = false;
        audio?.unlock?.();
        audio?.playScenarioMusic?.(
          'balloon_forest',
          'src/scenarios/balloon_forest/assets/seven-bells-for-the-damned.mp3',
          { loop: true, volume: 0.14 },
        );
      }
    }
    const churchEntranceX = this.churchEntranceX(world);
    const cryptTunnelX = K8.Scenarios.BalloonForestRender.getCryptTunnelX();
    const nearCryptStone = this.entrancePhase === 'outside' && this.churchPhase === 'outside' &&
      this.cryptStoneProgress < 1 && Math.abs(player.x - cryptTunnelX) <= 78;
    if (nearCryptStone && input.interactPressed) {
      this.cryptStoneProgress = Math.min(1, this.cryptStoneProgress + 1 / this.cryptStonePushCount);
      world.cryptStoneProgress = this.cryptStoneProgress;
      input.interactPressed = false;
      if (this.cryptStoneProgress >= 1) {
        audio?.play?.('build');
        this.startCryptSnake(world, audio, showBanner);
      } else {
        audio?.play?.('select');
      }
    }
    if (this.entrancePhase === 'outside' && this.churchPhase === 'outside' &&
        input.interactPressed && Math.abs(player.x - this.toolboxX()) < 78) {
      input.interactPressed = false;
      openEquipment?.();
      return;
    }
    if (this.churchPhase === 'outside' && this.entrancePhase === 'outside' && input.interactPressed && Math.abs(player.x - churchEntranceX) < 110) {
      this.churchPhase = 'enterFadeOut';
      this.transitionTimer = 0;
      audio?.play?.('select');
    } else if (this.churchPhase === 'inside' && this.churchPriest?.phase !== 'intro' && input.interactPressed && Math.abs(player.x - this.churchExitX()) < 115) {
      this.churchPhase = 'exitFadeOut';
      this.transitionTimer = 0;
      audio?.stopScenarioMusic?.('balloon_forest');
      this.stopPriestDialogueClips();
      dialogues?.clear?.();
      if (world.boss === this.churchPriest) {
        world.boss = null;
        world.bossArena = null;
      }
      if (this.churchPriest && this.churchPriest.phase !== 'defeated') {
        this.churchPriest = this.createChurchPriest();
      }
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
    } else if (this.churchPhase === 'inside' && this.churchPriest?.phase === 'intro') {
      player.vx = 0;
    } else if (player.knockdownTimer > 0) {
      player.knockdownTimer = Math.max(0, player.knockdownTimer - dt);
      player.update(dt, {
        left: false, right: false, sprint: false, jumpPressed: false,
        attack: false, special: false, ultimatePressed: false, interactPressed: false,
      }, world);
    } else if (!handGrabbed) {
      player.update(dt, input, world);
    }

    if (this.entrancePhase === 'outside' && this.churchPhase === 'outside' &&
        this.cryptStoneProgress < 1 && player.x > cryptTunnelX - 44) {
      player.x = cryptTunnelX - 44;
      player.vx = 0;
    }
    player.pushingCart = nearCryptStone && this.cryptStoneProgress < 1;
    if (player.pushingCart) {
      player.dir = 1;
      player.vx = 0;
      player.pushDistance = (player.pushDistance || 0) + dt * 46;
    }
    world.cryptStonePromptInReach = nearCryptStone;
    world.cryptStoneProgress = this.cryptStoneProgress;

    this.recoverPlayerFromLake(player, showBanner);
    this.updateSaveCheckpoint({ player, audio, showBanner, world });

    if (this.entrancePhase === 'outside' && this.churchPhase === 'outside') {
      this.updateCryptSnake({ dt, world, player, companions: this.companions, audio, showBanner });
    }
    if (this.churchPhase === 'inside') {
      player.x = Math.max(40, Math.min(world.width - 40, player.x));
      this.updateChurchPriest({ dt, world, player, companions: this.companions, audio, dialogues, showBanner });
    }
    if (this.entrancePhase === 'inside') {
      player.x = Math.max(40, player.x);
    }

    // Enquanto o cenário é exclusivo, ele próprio simula o grupo e os
    // projéteis. Na luta do circo o controlador principal assume essa parte;
    // deixar os dois caminhos ativos fazia os NPCs atacarem e avançarem os
    // projéteis duas vezes por quadro.
    if (this.updateMode === 'exclusive') {
      this.updateCompanions({ dt, world, player });
      this.updatePlayerProjectiles(dt, world);
    }
    this.updateDummyCombat(dt, world, player);

    if (world.boss?.isPennywise) world.boss.companions = this.companions;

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

  afterPlayerUpdate({ dt, world, player }) {
    if (world.boss?.isPennywise) world.boss.companions = this.companions;
    if (this.updateMode !== 'exclusive') this.updateCompanions({ dt, world, player });
    return false;
  },

  onKeyDown({ event }) {
    if (this.handGrab?.phase === 'holding' && K8.UI?.Settings?.matches?.('interact', event.code)) {
      if (!event.repeat) {
        this.handGrab.escapePresses = Math.min(10, this.handGrab.escapePresses + 1);
        event.preventDefault();
      }
      return true;
    }
    if (this.churchPriest?.phase === 'intro' &&
        (event.code === 'Escape' || K8.UI?.Settings?.matches?.('dialogue', event.code))) {
      event.preventDefault();
      return true;
    }
    return false;
  },

  createCompanions(player) {
    const registry = K8.CharacterRegistry;
    this.companions = registry.getAllClasses()
      .map((characterClass) => ({ characterClass, hero: characterClass.characters?.[0] }))
      .filter(({ hero }) => hero && hero.id !== player.char.id)
      .map(({ characterClass, hero }, index) => {
        const companion = new K8.Player(characterClass, hero);
        companion.partyId = `balloon-forest-companion-${index}`;
        companion.partyIndex = index;
        companion.x = player.x - player.dir * (48 + index * 28);
        companion.y = K8.CONFIG.GROUND_Y;
        companion.dir = player.dir;
        companion.partyAttackCd = Math.random() * 0.5;
        return companion;
      });
  },

  getPlatformFloor({ world, x, previousY }) {
    if (this.entrancePhase !== 'outside' || this.churchPhase !== 'outside') return K8.CONFIG.GROUND_Y;
    return K8.Scenarios.BalloonForestRender.getPlatformFloor({
      world,
      x,
      previousY,
      elapsed: this.balloonElapsed,
    });
  },

  updateScenarioParticles(dt, world) {
    for (let index = world.particles.length - 1; index >= 0; index--) {
      const particle = world.particles[index];
      particle.life -= dt;
      particle.vy += 220 * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.life <= 0) world.particles.splice(index, 1);
    }
  },

  updateGroundHand(dt, { world, player, audio }) {
    const outside = this.entrancePhase === 'outside' && this.churchPhase === 'outside';
    const ground = K8.CONFIG.GROUND_Y;
    if (!outside) {
      this.handGrab = null;
      return false;
    }

    const viewLeft = world.cameraX - 60;
    const viewRight = world.cameraX + K8.CONFIG.WIDTH + 60;
    this.handTrapSpots.forEach((trap) => {
      if (trap.x < viewLeft || trap.x > viewRight) return;
      if (trap.phase === 'waiting') {
        trap.timer += dt;
        if (trap.timer >= trap.spawnDelay) {
          trap.phase = 'emerging';
          trap.timer = 0;
        }
      } else if (trap.phase === 'emerging') {
        trap.timer += dt;
        if (trap.timer >= 0.82) {
          trap.phase = 'idle';
          trap.timer = 0;
        }
      } else if (trap.phase === 'idle') {
        trap.timer += dt;
        if (trap.timer >= trap.stayDuration) {
          trap.phase = 'retreating';
          trap.timer = 0;
        }
      } else if (trap.phase === 'retreating') {
        trap.timer += dt;
        if (trap.timer >= 0.82) {
          trap.phase = 'gone';
          trap.timer = 0;
        }
      }
    });

    if (this.handGrab?.phase === 'holding') {
      player.x = this.handGrab.caughtX;
      player.y = ground;
      player.vx = 0;
      player.vy = 0;
      player.jumping = false;
      player.pushingCart = false;
      if (this.handGrab.escapePresses >= 10) {
        this.handGrab.phase = 'retreating';
        this.handGrab.timer = 0;
        this.handGrab = null;
        audio?.play?.('select');
        return false;
      }
      return true;
    }

    const grounded = !player.jumping && Math.abs(player.y - ground) < 5;
    if (grounded) {
      const trap = this.handTrapSpots.find((spot) =>
        spot.phase === 'idle' && Math.abs(player.x - spot.x) <= 8);
      if (trap) {
        trap.phase = 'holding';
        trap.escapePresses = 0;
        trap.caughtX = player.x;
        this.handGrab = trap;
        player.vx = 0;
        player.vy = 0;
        player.pushingCart = false;
        return true;
      }
    }
    return false;
  },

  recoverPlayerFromLake(player, showBanner) {
    if (this.entrancePhase !== 'outside' || this.churchPhase !== 'outside') return;
    const { left, right } = K8.Scenarios.BalloonForestRender.getPitGapBounds();
    if (player.x < left || player.x > right || player.y < K8.CONFIG.GROUND_Y + 120) return;
    player.hp = Math.max(1, player.hp - Math.round(player.maxHp * 0.18));
    player.x = left - 34;
    player.y = K8.CONFIG.GROUND_Y;
    player.vx = 0;
    player.vy = 0;
    player.jumping = false;
    player.invuln = Math.max(player.invuln || 0, 0.9);
    showBanner('VOCÊ CAIU NO LAGO · VOLTANDO À MARGEM', 2.5);
  },

  shouldCompanionJump(companion, targetX) {
    if (companion.jumping || Math.abs(targetX - companion.x) < 38) return false;
    const render = K8.Scenarios.BalloonForestRender;
    const { left, right } = render.getPitGapBounds();
    const direction = Math.sign(targetX - companion.x);
    const balloons = render.getMovingBalloons(this.balloonElapsed);
    const current = balloons.find((balloon) =>
      companion.x >= balloon.left - 2 && companion.x <= balloon.right + 2 &&
      Math.abs(companion.y - balloon.y) < 3);
    if (direction > 0) {
      if (companion.x >= left - 30 && companion.x <= right - 24) {
        return !current || companion.x >= current.x - 8;
      }
      return companion.x < left && companion.x >= left - 34;
    }
    if (companion.x <= right + 30 && companion.x >= left + 24) {
      return !current || companion.x <= current.x + 8;
    }
    return companion.x > right && companion.x <= right + 34;
  },

  updateCompanions({ dt, world, player }) {
    if (!this.companions?.length) return;
    if (this.churchPhase === 'inside' && this.churchPriest?.phase === 'intro') {
      this.companions.forEach((companion) => { companion.vx = 0; });
      return;
    }
    const boss = world.boss?.hp > 0 && world.boss.phase !== 'spider_death' ? world.boss : null;
    this.companions.forEach((companion) => {
      if (companion.knockdownTimer > 0) {
        companion.knockdownTimer = Math.max(0, companion.knockdownTimer - dt);
        companion.update(dt, {
          left: false, right: false, sprint: false, jumpPressed: false,
          attack: false, special: false, ultimatePressed: false,
        }, world);
        return;
      }
      if (companion.hp <= 0) {
        companion.vx = 0;
        return;
      }
      companion.partyAttackCd = Math.max(0, (companion.partyAttackCd || 0) - dt);
      if (Math.abs(companion.x - player.x) > 260) {
        companion.x = player.x - player.dir * (48 + companion.partyIndex * 28);
        companion.y = K8.CONFIG.GROUND_Y;
      }

      let target = null;
      if (boss) target = boss;
      else {
        target = world.enemies
          .filter((enemy) => enemy.hp > 0 && Math.abs(enemy.x - player.x) < 250)
          .sort((a, b) => Math.abs(a.x - companion.x) - Math.abs(b.x - companion.x))[0] || null;
      }

      const ranged = ['arrow', 'bolt', 'fireball', 'arcane'].includes(companion.char.weaponType);
      const attackRange = ranged ? Math.min(235, Math.max(150, companion.char.range * 0.8)) : companion.char.range + 24;
      let targetX = player.x - player.dir * (48 + companion.partyIndex * 28);
      let attack = false;
      if (target) {
        const dx = target.x - companion.x;
        const distance = Math.abs(dx);
        companion.dir = Math.sign(dx) || companion.dir;
        const classId = companion.cls.characters?.[0]?.id;
        const combatSpacing = ranged ? Math.max(68, attackRange * 0.68) : Math.max(22, Math.min(34, attackRange * 0.55));
        targetX = target.x - companion.dir * combatSpacing;
        if (distance <= attackRange && companion.partyAttackCd <= 0) {
          attack = true;
          companion.partyAttackCd = Math.max(0.55, companion.char.attackCooldown);
        }

        const specialRange = ({ ignis: 250, kael: 720, theron: 170, bram: 250, assassino: 210 })[classId] || attackRange;
        const ultimateRange = ({ ignis: 350, kael: 720, theron: 105, bram: 68, assassino: 235 })[classId] || attackRange;
        var useSpecial = Boolean(companion.char.specialCooldown > 0 && companion.specCd <= 0 && distance <= specialRange);
        var useUltimate = Boolean(companion.char.ultimate && companion.ultCd <= 0 && distance <= ultimateRange);
      } else {
        var useSpecial = false;
        var useUltimate = false;
      }

      const left = targetX < companion.x - 10;
      const right = targetX > companion.x + 10;
      const projectileStart = world.projectiles.length;
      const addText = world.addText;
      world.addText = () => {};
      try {
        companion.update(dt, {
          left,
          right,
          sprint: Math.abs(targetX - companion.x) > 100,
          jumpPressed: this.shouldCompanionJump(companion, targetX),
          attack,
          special: useSpecial,
          ultimatePressed: useUltimate,
        }, world);
      } finally {
        world.addText = addText;
      }
      for (let i = projectileStart; i < world.projectiles.length; i++) {
        const projectile = world.projectiles[i];
        projectile.balloonForestCompanion = true;
        // Companion meteor skills must reach their impact point in the boss arena.
        if (projectile.kind === 'meteor' && projectile.vy > 0) {
          const impactTime = Math.max(0, (K8.CONFIG.GROUND_Y - projectile.y) / projectile.vy);
          projectile.life = Math.max(projectile.life || 0, impactTime + 0.08);
        }
      }
    });

    if (this.entrancePhase === 'outside' && this.churchPhase === 'outside') {
      const { left, right } = K8.Scenarios.BalloonForestRender.getPitGapBounds();
      this.companions.forEach((companion) => {
        if (companion.y < K8.CONFIG.GROUND_Y + 120 || companion.x < left || companion.x > right) return;
        companion.x = player.x - player.dir * (48 + companion.partyIndex * 28);
        companion.y = K8.CONFIG.GROUND_Y;
        companion.vx = 0;
        companion.vy = 0;
        companion.jumping = false;
      });
    }

    const cryptTunnelX = K8.Scenarios.BalloonForestRender.getCryptTunnelX();
    this.companions.forEach((companion) => {
      const closeToCrypt = this.entrancePhase === 'outside' && this.churchPhase === 'outside' &&
        this.cryptStoneProgress < 1 && companion.x >= cryptTunnelX - 190 && companion.x <= cryptTunnelX + 55;
      companion.pushingCart = closeToCrypt;
      if (!closeToCrypt) return;
      if (companion.x > cryptTunnelX - 66) {
        companion.x = cryptTunnelX - 66 - companion.partyIndex * 28;
        companion.vx = 0;
      }
      companion.y = K8.CONFIG.GROUND_Y;
      companion.jumping = false;
      companion.dir = 1;
      companion.pushDistance = (companion.pushDistance || 0) + dt * 46;
    });

    if (this.updateMode === 'exclusive') this.updateCompanionProjectiles(dt, world);
  },

  updateCompanionProjectiles(dt, world) {
    for (let i = world.projectiles.length - 1; i >= 0; i--) {
      const projectile = world.projectiles[i];
      if (!projectile.balloonForestCompanion) continue;
      projectile.life -= dt;
      projectile.vy = (projectile.vy || 0) + (projectile.gravity || 0) * dt;
      projectile.x += projectile.vx * dt;
      projectile.y += projectile.vy * dt;
      const boss = world.boss?.phase === 'spider_death' ? null : world.boss;
      const bossHeight = boss?.isCryptSnake ? 132 : (boss?.tankMode ? 52 : 42);
      const hitBoss = boss?.hp > 0 && Math.abs(projectile.x - boss.x) < (boss?.isCryptSnake ? 68 : (boss.tankMode ? 32 : 18)) &&
        projectile.y >= boss.y - bossHeight && projectile.y <= boss.y + 4;
      const enemy = world.enemies.find((candidate) => candidate.hp > 0 &&
        Math.abs(projectile.x - candidate.x) < 20 && projectile.y >= candidate.y - 32 && projectile.y <= candidate.y + 4);
      const impact = projectile.life <= 0 || projectile.y >= K8.CONFIG.GROUND_Y;
      if (projectile.aoe && (hitBoss || enemy || impact)) {
        const radius = projectile.aoe;
        world.enemies.forEach((candidate) => {
          if (candidate.hp <= 0 || Math.abs(projectile.x - candidate.x) > radius) return;
          candidate.hp -= projectile.damage;
        });
        if (boss?.hp > 0 && Math.abs(projectile.x - boss.x) <= radius + (boss.tankMode ? 28 : 14)) boss.takeDamage(projectile.damage, world);
        world.spawnParticles(projectile.x, Math.min(projectile.y, K8.CONFIG.GROUND_Y - 4), '#fb923c', 12, 100);
        world.shake = Math.max(world.shake || 0, 0.18);
        world.projectiles.splice(i, 1);
        continue;
      }
      if (hitBoss && boss.takeDamage(projectile.damage, world)) {
        world.spawnParticles(projectile.x, projectile.y, '#fde047', 4, 55);
        world.projectiles.splice(i, 1);
      } else if (enemy) {
        enemy.hp -= projectile.damage;
        world.spawnParticles(projectile.x, projectile.y, '#fde047', 4, 55);
        world.projectiles.splice(i, 1);
      } else if (impact) {
        world.projectiles.splice(i, 1);
      }
    }
  },

  updatePlayerProjectiles(dt, world) {
    for (let i = world.projectiles.length - 1; i >= 0; i--) {
      const projectile = world.projectiles[i];
      if (!projectile.fromPlayer || projectile.balloonForestCompanion) continue;

      const travelTime = Math.min(dt, Math.max(0, projectile.life ?? dt));
      projectile.life = (projectile.life ?? dt) - travelTime;
      if (projectile.gravity) projectile.vy += projectile.gravity * travelTime;
      if (projectile.homing && world.boss?.hp > 0) {
        const angle = Math.atan2((world.boss.y - 14) - projectile.y, world.boss.x - projectile.x);
        projectile.vx += Math.cos(angle) * 420 * travelTime;
        projectile.vy += Math.sin(angle) * 420 * travelTime;
      }

      const startX = projectile.x;
      const startY = projectile.y;
      projectile.x += projectile.vx * travelTime;
      projectile.y += projectile.vy * travelTime;
      const boss = world.boss?.hp > 0 ? world.boss : null;
      const impact = projectile.y >= K8.CONFIG.GROUND_Y - 2 || projectile.life <= 0;
      const spiderBoss = boss && ['spider', 'spider_death'].includes(boss.phase);
      const snakeBoss = Boolean(boss?.isCryptSnake);
      const bossHeight = snakeBoss ? 132 : (spiderBoss ? 128 : (boss?.giant ? 215 : 58));
      const halfWidth = projectile.aoe ? projectile.aoe + 30 : (snakeBoss ? 68 : (spiderBoss ? 64 : 34));
      const bossMinY = boss ? boss.y - bossHeight : 0;
      const crossedBoss = boss && !projectile.hitTargets?.has(boss) &&
        Math.max(startX, projectile.x) >= boss.x - halfWidth && Math.min(startX, projectile.x) <= boss.x + halfWidth &&
        Math.max(startY, projectile.y) >= bossMinY && Math.min(startY, projectile.y) <= boss.y + 4;
      const crossedDummy = this.fallingDummies.find((dummy) => dummy.hp > 0 && dummy.landed &&
        Math.max(startX, projectile.x) >= dummy.x - 18 && Math.min(startX, projectile.x) <= dummy.x + 18 &&
        Math.max(startY, projectile.y) >= dummy.y - 68 && Math.min(startY, projectile.y) <= dummy.y + 4);
      if (crossedBoss) {
        if (boss.takeDamage(projectile.damage, world)) {
          world.spawnParticles(projectile.x, projectile.y, projectile.aoe ? '#fb923c' : '#fde047', projectile.aoe ? 12 : 5, projectile.aoe ? 95 : 55);
        }
        world.projectiles.splice(i, 1);
      } else if (crossedDummy) {
        crossedDummy.hp = Math.max(0, crossedDummy.hp - projectile.damage);
        crossedDummy.hitFlash = 0.14;
        world.spawnParticles(projectile.x, projectile.y, '#fde047', 5, 62);
        world.addText(crossedDummy.x, crossedDummy.y - 42, `-${projectile.damage}`, '#fca5a5');
        world.projectiles.splice(i, 1);
      } else if (impact) {
        if (projectile.aoe && boss && Math.abs(projectile.x - boss.x) <= projectile.aoe + 30 && boss.takeDamage(projectile.damage, world)) {
          world.spawnParticles(projectile.x, K8.CONFIG.GROUND_Y - 4, '#fb923c', 14, 105);
          world.shake = Math.max(world.shake || 0, 0.2);
        }
        if (projectile.aoe) {
          this.fallingDummies.forEach((dummy) => {
            if (dummy.hp <= 0 || !dummy.landed || Math.abs(projectile.x - dummy.x) > projectile.aoe + 18) return;
            dummy.hp = Math.max(0, dummy.hp - projectile.damage);
            dummy.hitFlash = 0.14;
            world.addText(dummy.x, dummy.y - 42, `-${projectile.damage}`, '#fca5a5');
            world.spawnParticles(dummy.x, dummy.y - 20, '#fde047', 6, 68);
          });
        }
        world.projectiles.splice(i, 1);
      }
    }
  },

  renderForeground({ ctx, world, tick, player }) {
    if (this.entrancePhase === 'outside' && this.churchPhase === 'outside') {
      K8.Scenarios.BalloonForestRender.drawFallingDummies(ctx, world, tick, this.fallingDummies);
      K8.Scenarios.BalloonForestRender.drawCryptStonePrompt(
        ctx, world, this.cryptStoneProgress,
        Math.abs(player.x - K8.Scenarios.BalloonForestRender.getCryptTunnelX()) <= 78,
      );
    }
    if (this.entrancePhase === 'outside' && this.churchPhase === 'outside') {
      const x = Math.round(this.toolboxX() - world.cameraX);
      const ground = K8.CONFIG.GROUND_Y;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(0,0,0,.38)';
      ctx.beginPath();
      ctx.ellipse(x, ground - 1, 27, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2418';
      ctx.fillRect(x - 24, ground - 31, 48, 28);
      ctx.fillStyle = '#79502f';
      ctx.fillRect(x - 21, ground - 35, 42, 8);
      ctx.fillStyle = '#97663a';
      ctx.fillRect(x - 19, ground - 28, 38, 20);
      ctx.fillStyle = '#4d321f';
      ctx.fillRect(x - 19, ground - 10, 38, 3);
      ctx.fillStyle = '#bd9658';
      ctx.fillRect(x - 3, ground - 27, 6, 17);
      ctx.fillRect(x - 24, ground - 29, 4, 22);
      ctx.fillRect(x + 20, ground - 29, 4, 22);
      ctx.fillStyle = '#e7c36b';
      ctx.fillRect(x - 2, ground - 21, 4, 4);
      ctx.fillStyle = '#29251d';
      ctx.fillRect(x - 15, ground - 23, 7, 3);
      ctx.fillRect(x + 8, ground - 23, 7, 3);
      ctx.strokeStyle = 'rgba(244,214,150,.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 23.5, ground - 30.5, 47, 27);
      ctx.restore();
    }
    this.companions
      .slice()
      .sort((a, b) => a.x - b.x)
      .forEach((companion) => {
        companion.render(ctx, world, tick);
        const showHealth = this.fallingDummies.some((dummy) => dummy.landed && dummy.hp > 0) ||
          (this.churchPhase === 'inside' && ['combat', 'spider_transform', 'spider'].includes(this.churchPriest?.phase)) ||
          (this.cryptSnake?.phase === 'combat' && this.cryptSnake.hp > 0) ||
          (world.boss?.isPennywise && world.boss.hp > 0);
        if (!showHealth) return;
        const x = Math.round(companion.x - world.cameraX);
        const y = Math.round(companion.y - 48);
        const ratio = Math.max(0, companion.hp / companion.maxHp);
        ctx.fillStyle = 'rgba(12, 10, 10, 0.88)';
        ctx.fillRect(x - 16, y, 32, 5);
        ctx.fillStyle = ratio > 0.35 ? '#4ade80' : '#ef4444';
        ctx.fillRect(x - 15, y + 1, Math.round(30 * ratio), 3);
        ctx.strokeStyle = '#171717';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 16, y, 32, 5);
      });
  },

  renderAfterPlayer({ ctx, world, player }) {
    if (this.entrancePhase !== 'outside' || this.churchPhase !== 'outside') return;
    this.handTrapSpots
      .filter((hand) => ['emerging', 'idle', 'holding', 'retreating'].includes(hand.phase))
      .forEach((hand) => K8.Scenarios.BalloonForestRender.drawGroundHand(
        ctx, world, hand, this.balloonElapsed,
      ));
  },

  updateSaveCheckpoint({ player, audio, showBanner, world }) {
    if (this.entrancePhase !== 'outside' || this.churchPhase !== 'outside') return;
    const torchX = K8.Scenarios.BalloonForestRender.getSaveTorchX();
    if (this.dummyAmbushTriggered && this.fallingDummies.length === 0 &&
        Math.abs(player.x - torchX) < 30 && !this.checkpointActive) {
      this.checkpointActive = true;
      world.balloonForestCheckpointActive = true;
      this.checkpointPromptShown = false;
      audio?.play?.('build');
      showBanner('TOCHA ASSOMBRADA · PROGRESSO SALVO', 4);
      return;
    }
    if (this.dummyAmbushTriggered && this.fallingDummies.length > 0 &&
        Math.abs(player.x - torchX) < 42 && !this.checkpointPromptShown) {
      this.checkpointPromptShown = true;
      showBanner('DERROTE OS BONECOS PARA SALVAR O PROGRESSO', 3);
    }
  },

  spawnFallingDummies(world) {
    if (this.dummyAmbushTriggered) return;
    this.dummyAmbushTriggered = true;
    const { right } = K8.Scenarios.BalloonForestRender.getPitGapBounds();
    const center = right + 325;
    const spread = 190;
    this.fallingDummies = Array.from({ length: 8 }, (_, index) => ({
      id: `balloon-forest-dummy-${index}`,
      x: center - spread + (spread * 2 * index / 7) + (index % 2 ? 14 : -14),
      y: -78 - (index % 3) * 24,
      vy: 0,
      delay: index * 0.3,
      animationTime: 0,
      frameOffset: index * 0.55,
      landed: false,
      hp: 300,
      maxHp: 300,
      dir: index % 2 ? -1 : 1,
      vx: 0,
      walking: false,
      hitBySwing: 0,
      hitFlash: 0,
      attackCooldown: 0.5 + (index % 3) * 0.18,
      attackTimer: 0,
      isBalloonForestDummy: true,
      kind: 'dummy',
      update() {},
    }));
    world.shake = Math.max(world.shake || 0, 0.22);
  },

  updateFallingDummies(dt, world, player) {
    const { right: pitRight } = K8.Scenarios.BalloonForestRender.getPitGapBounds();
    if (!this.dummyAmbushTriggered && this.entrancePhase === 'outside' && this.churchPhase === 'outside' &&
        player.x >= pitRight + 45) {
      this.spawnFallingDummies(world);
    }
    if (!this.fallingDummies?.length) return;
    const floor = K8.CONFIG.GROUND_Y;
    this.fallingDummies.forEach((dummy) => {
      if (dummy.hp <= 0 || dummy.landed) return;
      dummy.delay = Math.max(0, dummy.delay - dt);
      if (dummy.delay > 0) return;
      dummy.animationTime += dt;
      dummy.vy = Math.min(330, dummy.vy + 620 * dt);
      dummy.y += dummy.vy * dt;
      if (dummy.y >= floor) {
        dummy.y = floor;
        dummy.vy = 0;
        dummy.landed = true;
        if (!world.enemies.includes(dummy)) world.enemies.push(dummy);
        world.spawnParticles(dummy.x, floor - 3, '#bca77a', 7, 44);
      }
    });
    this.fallingDummies = this.fallingDummies.filter((dummy) => {
      if (dummy.hp > 0) return true;
      const index = world.enemies.indexOf(dummy);
      if (index >= 0) world.enemies.splice(index, 1);
      if (!dummy.deathParticles) {
        dummy.deathParticles = true;
        world.spawnParticles(dummy.x, floor - 18, '#9b754b', 12, 70);
      }
      return false;
    });
  },

  updateDummyCombat(dt, world, player) {
    if (this.entrancePhase !== 'outside' || this.churchPhase !== 'outside') return;
    const targets = [player, ...this.companions].filter((member) => member && member.hp > 0 && !member.eaten);
    [player, ...this.companions].forEach((member) => {
      if (member) member.partyHitCooldown = Math.max(0, (member.partyHitCooldown || 0) - dt);
    });
    this.fallingDummies.forEach((dummy) => {
      if (!dummy.landed || dummy.hp <= 0) return;
      dummy.attackCooldown = Math.max(0, dummy.attackCooldown - dt);
      dummy.attackTimer = Math.max(0, dummy.attackTimer - dt);
      dummy.hitBySwing = Math.max(0, dummy.hitBySwing - dt);
      dummy.hitFlash = Math.max(0, dummy.hitFlash - dt);
      const target = targets
        .filter((member) => Math.abs(member.x - dummy.x) < 260)
        .sort((a, b) => Math.abs(a.x - dummy.x) - Math.abs(b.x - dummy.x))[0];
      if (!target) {
        dummy.vx = 0;
        dummy.walking = false;
        return;
      }
      const dx = target.x - dummy.x;
      dummy.dir = Math.sign(dx) || dummy.dir;
      if (Math.abs(dx) > 30) {
        dummy.walking = true;
        dummy.vx = dummy.dir * 54;
        dummy.x += dummy.vx * dt;
      } else {
        dummy.walking = false;
        dummy.vx = 0;
        if (dummy.attackCooldown <= 0 && (target.partyHitCooldown || 0) <= 0) {
          dummy.attackCooldown = 1.05;
          dummy.attackTimer = 0.32;
          target.hp = Math.max(0, target.hp - 22);
          target.partyHitCooldown = 0.72;
          target.hitFlash = 0.16;
          target.vx = dummy.dir * 82;
          if (target.hp === 0 && target !== player) target.defeatAt = 0;
          world.spawnParticles(target.x, target.y - 16, '#a26c46', 6, 48);
          world.addText(target.x, target.y - 27, '-22', '#fca5a5');
          K8.Audio?.play?.('hit');
        }
      }
    });
  },

  loadPriestDialogueClips() {
    if (!window.Audio) return;
    this.priestDialogueClips = PRIEST_INTRO_DIALOGUE.map((line) => {
      const clip = new window.Audio(`src/scenarios/balloon_forest/assets/${line.file}`);
      clip.preload = 'auto';
      clip.load();
      return clip;
    });
    this.priestDialogueIndex = -1;
  },

  stopPriestDialogueClips({ preserveIndex = -1 } = {}) {
    this.priestDialogueClips?.forEach((clip, index) => {
      if (index === preserveIndex) return;
      clip.pause();
      clip.currentTime = 0;
    });
    if (this.priestFallbackClip && this.priestFallbackIndex !== preserveIndex) {
      this.priestFallbackClip.pause();
      this.priestFallbackClip = null;
      this.priestFallbackIndex = -1;
    }
    this.priestDialogueIndex = -1;
  },

  startPriestIntroDialogues(dialogues) {
    this.stopPriestDialogueClips();
    dialogues?.clear?.();
    PRIEST_INTRO_SUBTITLES.forEach((line) => {
      dialogues?.enqueue?.({
        speaker: line.speaker,
        speakerPortraitId: line.portrait,
        voiceId: 'muted-scene-clip',
        text: line.text,
        accentColor: line.accent,
        duration: line.duration,
        muteVoice: true,
        locked: true,
      });
    });
  },

  playPriestIntroAudioAt(elapsed) {
    let targetIndex = this.priestDialogueIndex;
    while (targetIndex + 1 < PRIEST_INTRO_DIALOGUE.length && elapsed >= PRIEST_INTRO_DIALOGUE[targetIndex + 1].startAt) targetIndex++;
    if (targetIndex <= this.priestDialogueIndex) return;
    this.priestDialogueClips?.[this.priestDialogueIndex]?.pause();
    if (this.priestFallbackClip && this.priestFallbackIndex !== targetIndex) {
      this.priestFallbackClip.pause();
      this.priestFallbackClip.currentTime = 0;
      this.priestFallbackClip = null;
      this.priestFallbackIndex = -1;
    }
    this.priestDialogueIndex = targetIndex;
    const clip = this.priestDialogueClips?.[targetIndex];
    if (clip) {
      clip.volume = Math.min(1, (K8.Audio?.getVolume?.('master') ?? 1) * (K8.Audio?.getVolume?.('sfx') ?? 1));
      clip.currentTime = 0;
      const beginPlayback = () => {
        if (this.priestDialogueIndex !== targetIndex || this.priestFallbackIndex === targetIndex) return;
        clip.play().then(() => {
          window.setTimeout(() => {
            if (this.priestDialogueIndex === targetIndex && (clip.paused || clip.currentTime < 0.08)) playNativeFallback();
          }, 350);
        }).catch(() => playNativeFallback());
      };
      const playNativeFallback = () => {
        if (this.priestDialogueIndex !== targetIndex || !window.Audio || this.priestFallbackIndex === targetIndex) return;
        // A delayed AudioContext.resume() can race with the fallback timer.
        // Never start a duplicate if the amplified element is already advancing.
        if (!clip.paused && clip.currentTime >= 0.08) return;
        this.priestFallbackClip?.pause?.();
        const fallback = new window.Audio(clip.src);
        fallback.volume = clip.volume;
        this.priestFallbackClip = fallback;
        this.priestFallbackIndex = targetIndex;
        fallback.play().catch((error) => {
          console.warn(`Falha ao reproduzir fala do padre (${PRIEST_INTRO_DIALOGUE[targetIndex].file}):`, error);
          if (this.priestFallbackClip === fallback) {
            this.priestFallbackClip = null;
            this.priestFallbackIndex = -1;
          }
        });
      };
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      // The game is commonly opened as file://index.html. MediaElementSource
      // can silence local files because file:// has an opaque origin, so keep
      // the father's clips on native HTMLAudio in that mode.
      const canAmplifyVoice = window.location?.protocol !== 'file:';
      if (PRIEST_INTRO_DIALOGUE[targetIndex].speaker === 'PADRE' && AudioContextClass && canAmplifyVoice) {
        try {
          this.priestVoiceContext ||= new AudioContextClass();
          if (!clip.priestVoiceGainNode) {
            const source = this.priestVoiceContext.createMediaElementSource(clip);
            const gain = this.priestVoiceContext.createGain();
            gain.gain.value = 2.6;
            source.connect(gain);
            gain.connect(this.priestVoiceContext.destination);
            clip.priestVoiceGainNode = gain;
          }
          const ready = this.priestVoiceContext.state === 'running'
            ? Promise.resolve()
            : this.priestVoiceContext.resume();
          if (this.priestVoiceContext.state !== 'running') {
            window.setTimeout(() => {
              if (this.priestVoiceContext?.state !== 'running') playNativeFallback();
            }, 300);
          }
          ready.then(() => {
            if (this.priestVoiceContext.state === 'running') beginPlayback();
            else playNativeFallback();
          }).catch(playNativeFallback);
        } catch (_) {
          playNativeFallback();
        }
      } else {
        beginPlayback();
      }
    }
  },

  renderWorld(context) {
    K8.Scenarios.BalloonForestRender.render({
      ...context,
      inside: this.entrancePhase === 'fadeIn' || this.entrancePhase === 'inside',
      churchInside: ['enterFadeIn', 'inside', 'exitFadeOut'].includes(this.churchPhase),
      churchPriest: this.churchPriest,
      cryptSnake: this.cryptSnake,
      livingTree: {
        x: this.livingTreeX(),
        phase: this.treePhase,
        timer: this.treeTimer,
        facing: Math.sign(context.player.x - this.livingTreeX()) || 1,
      },
      balloonElapsed: this.balloonElapsed,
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
      hp: 6000,
      maxHp: 6000,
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
      bolts: [],
      spiderAction: 'crawl',
      spiderActionTimer: 0,
      spiderAttackCooldown: 0,
      spiderFrameTimer: 0,
      spiderVy: 0,
      spiderVictim: null,
      spiderTargetDir: 1,
      spiderComboNext: 'web',
      spiderLeapDir: 1,
      spiderLeapSpeed: 290,
      spiderTransformPlayed: false,
      update() {},
      render() {},
      takeDamage(amount, world) {
        if (!['combat', 'spider_transform', 'spider'].includes(this.phase) || this.hp <= 0) return false;
        this.hp = Math.max(0, this.hp - amount);
        this.hitFlash = 0.14;
        world?.spawnParticles?.(this.x, K8.CONFIG.GROUND_Y - 85, '#c084fc', 8, 85);
        if (this.hp <= 0) {
          // Mantém o chefe vivo durante a animação de morte; a interface global
          // encerra qualquer chefe assim que o HP chega a zero.
          this.hp = 1;
          this.phase = 'spider_death';
          this.y = K8.CONFIG.GROUND_Y;
          this.timer = 0;
          this.spiderFrameTimer = 0;
          this.spiderVictim = null;
          this.bolts.length = 0;
          if (world) {
            world.shake = 0.55;
            world.spawnParticles(this.x, K8.CONFIG.GROUND_Y - 90, '#65ff3f', 28, 105);
          }
        } else if (this.phase === 'combat' && this.hp <= this.maxHp * 0.45) {
          this.phase = 'spider_transform';
          this.timer = 0;
          this.giant = true;
          this.spiderAction = 'transform';
          this.spiderActionTimer = 0;
        this.spiderFrameTimer = 0;
        this.spiderHumanFrame = this.frame;
          this.bolts.length = 0;
          if (world) {
            world.shake = Math.max(world.shake || 0, 0.7);
            world.spawnParticles(this.x, K8.CONFIG.GROUND_Y - 70, '#a855f7', 24, 120);
          }
        }
        return true;
      },
    };
    return priest;
  },

  updateChurchPriest({ dt, world, player, companions = [], audio, dialogues, showBanner }) {
    const priest = this.churchPriest;
    if (!priest || priest.phase === 'defeated') return;

    if (priest.hitCool > 0) priest.hitCool = Math.max(0, priest.hitCool - dt);
    if (priest.hitFlash > 0) priest.hitFlash = Math.max(0, priest.hitFlash - dt);

    if (priest.phase === 'spider_death') {
      const beforeFrame = Math.floor(priest.timer / 0.22);
      priest.timer += dt;
      priest.spiderFrameTimer += dt;
      if (priest.timer > 0.55 && Math.floor(priest.timer / 0.22) !== beforeFrame) {
        world.spawnParticles(priest.x + (Math.random() - 0.5) * 74, K8.CONFIG.GROUND_Y - 35 - Math.random() * 95, '#65ff3f', 5, 55);
      }
      if (priest.timer >= 2.2) {
        priest.hp = 0;
        priest.phase = 'defeated';
        world.boss = null;
        world.bossArena = null;
        world.shake = Math.max(world.shake || 0, 0.5);
        world.spawnParticles(priest.x, K8.CONFIG.GROUND_Y - 65, '#65ff3f', 34, 125);
        showBanner('O PADRE DEVORADOR FOI DERROTADO!', 3.5);
      }
      return;
    }

    const targets = [player, ...companions].filter((member) => member && member.hp > 0 && !member.eaten);
    [player, ...companions].forEach((member) => {
      if (!member) return;
      member.partyHitCooldown = Math.max(0, (member.partyHitCooldown || 0) - dt);
      if (member.trappedInWeb) {
        member.trappedInWebTimer = Math.max(0, (member.trappedInWebTimer || 0) - dt);
        if (member.trappedInWebTimer === 0) member.trappedInWeb = false;
      }
    });
    const target = targets.sort((a, b) => Math.abs(a.x - priest.x) - Math.abs(b.x - priest.x))[0] || player;
    const dist = Math.abs(target.x - priest.x);

    if (priest.phase === 'spider_transform') {
      priest.timer += dt;
      priest.dir = Math.sign(target.x - priest.x) || priest.dir;
      if (!priest.spiderTransformPlayed) {
        priest.spiderTransformPlayed = true;
        audio?.play?.('pennywiseRoar');
      }
      if (priest.timer >= 1.2) {
        priest.phase = 'spider';
        priest.timer = 0;
        priest.spiderAction = 'crawl';
        priest.spiderActionTimer = 0;
        priest.spiderFrameTimer = 0;
        priest.spiderAttackCooldown = 0.8;
        priest.spiderComboNext = 'web';
        priest.spiderTargetDir = Math.sign(target.x - priest.x) || priest.dir;
        showBanner('O PADRE REVELOU SUA FORMA ARANHA!', 2.8);
      }
      return;
    }

    if (priest.phase === 'spider') {
      priest.spiderFrameTimer += dt;
      priest.spiderActionTimer += dt;
      priest.spiderAttackCooldown = Math.max(0, priest.spiderAttackCooldown - dt);
      const comboTarget = priest.spiderComboNext === 'leap' && priest.spiderVictim &&
        priest.spiderVictim.hp > 0 && !priest.spiderVictim.eaten ? priest.spiderVictim : target;
      const spiderDist = Math.abs(comboTarget.x - priest.x);
      if (priest.spiderAction === 'crawl') {
        // O ciclo da forma aranha é teia, salto e mordida. A direção e o alvo
        // ficam travados durante cada golpe para a animação acompanhar a ação.
        priest.dir = Math.sign(comboTarget.x - priest.x) || priest.dir;
        priest.y = K8.CONFIG.GROUND_Y;
        if (priest.spiderAttackCooldown <= 0 && priest.spiderComboNext === 'web' && spiderDist < 500) {
          priest.spiderAction = 'web';
          priest.spiderActionTimer = 0;
          priest.spiderVictim = comboTarget;
          priest.spiderTargetDir = Math.sign(comboTarget.x - priest.x) || priest.dir;
          priest.dir = priest.spiderTargetDir;
          audio?.play?.('pennywiseGrab');
        } else if (priest.spiderAttackCooldown <= 0 && priest.spiderComboNext === 'leap' && spiderDist <= 340) {
          priest.spiderAction = 'leap';
          priest.spiderActionTimer = 0;
          priest.spiderVictim = comboTarget;
          priest.spiderTargetDir = Math.sign(comboTarget.x - priest.x) || priest.dir;
          // Mira uma área aleatória perto do alvo preso, para variar a queda
          // sem perder a chance de alcançar quem foi atingido pela teia.
          const landingOffset = (Math.random() < 0.5 ? -1 : 1) * (48 + Math.random() * 70);
          priest.spiderLandingX = Math.max(60, Math.min(world.width - 60, comboTarget.x + landingOffset));
          priest.spiderLeapDir = Math.sign(priest.spiderLandingX - priest.x) || priest.spiderTargetDir;
          priest.spiderLeapSpeed = Math.min(340, Math.max(175, Math.abs(priest.spiderLandingX - priest.x)));
          priest.spiderComboNext = 'bite';
          priest.spiderVy = -525;
          priest.dir = priest.spiderLeapDir;
          audio?.play?.('pennywiseLeap');
          world.shake = Math.max(world.shake || 0, 0.16);
        } else {
          priest.x = Math.max(60, Math.min(world.width - 60, priest.x + priest.dir * 105 * dt));
        }
      } else if (priest.spiderAction === 'leap') {
        priest.spiderVy += 1050 * dt;
        priest.y += priest.spiderVy * dt;
        priest.x = Math.max(60, Math.min(world.width - 60, priest.x + priest.spiderLeapDir * priest.spiderLeapSpeed * dt));
        if (priest.y >= K8.CONFIG.GROUND_Y) {
          priest.y = K8.CONFIG.GROUND_Y;
          priest.spiderVy = 0;
          priest.spiderAction = 'bite_windup';
          priest.spiderActionTimer = 0;
          priest.spiderVictim = null;
          audio?.play?.('pennywiseGrab');
          world.shake = Math.max(world.shake || 0, 0.2);
        }
      } else if (priest.spiderAction === 'bite_windup') {
        // Só escolhe a vítima depois de cair e abrir a boca; qualquer alvo
        // próximo pode ser mordido, inclusive aliados que estejam ao lado.
        priest.y = K8.CONFIG.GROUND_Y;
        const nearby = targets
          .filter((member) => member.hp > 0 && !member.eaten && Math.abs(member.x - priest.x) <= 138)
          .sort((a, b) => Math.abs(a.x - priest.x) - Math.abs(b.x - priest.x))[0];
        if (nearby) priest.dir = Math.sign(nearby.x - priest.x) || priest.dir;
        if (priest.spiderActionTimer >= 0.56) {
          const victim = targets
            .filter((member) => member.hp > 0 && !member.eaten && Math.abs(member.x - priest.x) <= 138)
            .sort((a, b) => Math.abs(a.x - priest.x) - Math.abs(b.x - priest.x))[0];
          if (victim) {
            priest.spiderVictim = victim;
            priest.spiderAction = 'devour';
            priest.spiderActionTimer = 0;
            victim.vx = 0;
            victim.vy = 0;
            victim.jumping = false;
            victim.knockupActive = false;
            victim.trappedInMouth = true;
            victim.partyHitCooldown = Math.max(victim.partyHitCooldown || 0, 1.2);
            audio?.play?.('pennywiseBite');
            world.shake = Math.max(world.shake || 0, 0.45);
            world.spawnParticles(victim.x, victim.y - 20, '#65ff3f', 15, 82);
            targets.filter((member) => member !== victim && Math.abs(member.x - priest.x) < 142 && (member.partyHitCooldown || 0) <= 0).forEach((member) => {
              member.hp = Math.max(0, member.hp - 62);
              member.partyHitCooldown = 0.9;
              member.launchUp?.(-205, 1.2, Math.sign(member.x - priest.x) * 135);
              if (member.hp === 0 && member !== player) member.defeatAt = 0;
            });
          } else {
            priest.spiderAction = 'recover';
            priest.spiderActionTimer = 0;
            priest.spiderAttackCooldown = 1.1;
          }
        }
      } else if (priest.spiderAction === 'devour') {
        const victim = priest.spiderVictim;
        if (victim && victim.hp > 0) {
          victim.x += (priest.x - victim.x) * Math.min(1, dt * 7);
          victim.y = K8.CONFIG.GROUND_Y;
        }
        if (priest.spiderActionTimer >= 0.72) {
          if (victim) {
            victim.hp = 0;
            victim.eaten = true;
            victim.trappedInMouth = false;
            if (victim !== player) victim.defeatAt = 0;
          }
          priest.spiderVictim = null;
          priest.spiderAction = 'recover';
          priest.spiderActionTimer = 0;
          priest.spiderAttackCooldown = 2.2;
        }
      } else if (priest.spiderAction === 'web') {
        priest.dir = priest.spiderTargetDir || priest.dir;
        if (priest.spiderActionTimer >= 0.55) {
          const webTarget = priest.spiderVictim;
          const webHit = webTarget && webTarget.hp > 0 && !webTarget.eaten &&
            Math.abs(webTarget.x - priest.x) < 510;
          if (webHit) {
            webTarget.hp = Math.max(0, webTarget.hp - 28);
            webTarget.partyHitCooldown = 0.35;
            webTarget.vx = 0;
            webTarget.vy = 0;
            webTarget.stunTimer = Math.max(webTarget.stunTimer || 0, 3);
            webTarget.trappedInWebTimer = Math.max(webTarget.trappedInWebTimer || 0, 3);
            webTarget.jumping = false;
            webTarget.knockupActive = false;
            webTarget.trappedInWeb = true;
            if (webTarget.hp === 0 && webTarget !== player) webTarget.defeatAt = 0;
            world.spawnParticles(webTarget.x, webTarget.y - 22, '#e2e8f0', 24, 50);
          }
          if (!webHit) priest.spiderVictim = null;
          priest.spiderAction = 'recover';
          priest.spiderActionTimer = 0;
          priest.spiderComboNext = 'leap';
          priest.spiderAttackCooldown = 0.25;
        }
      } else if (priest.spiderAction === 'recover' && priest.spiderActionTimer >= 0.62) {
        priest.spiderAction = 'crawl';
        priest.spiderActionTimer = 0;
        if (priest.spiderComboNext !== 'leap') priest.spiderVictim = null;
        if (priest.spiderComboNext === 'bite') priest.spiderComboNext = 'web';
      }
      return;
    }

    if (priest.phase === 'idle_back') {
      priest.frame = 0;
      priest.dir = 1;
      if (dist < 210) {
        priest.phase = 'intro';
        priest.timer = 0;
        priest.dir = Math.sign(player.x - priest.x) || -1;
        audio?.playScenarioMusic?.(
          'balloon_forest',
          'src/scenarios/balloon_forest/assets/seven-bells-for-the-damned.mp3',
          { loop: true, volume: 0.14 },
        );
        this.startPriestIntroDialogues(dialogues);
        this.playPriestIntroAudioAt(0);
      }
      return;
    }

    if (priest.phase === 'intro') {
      priest.timer += dt;
      priest.frame = 0;
      priest.dir = Math.sign(player.x - priest.x) || -1;
      this.playPriestIntroAudioAt(priest.timer);
      if (priest.timer >= this.priestIntroDuration) {
        priest.phase = 'transform';
        priest.timer = 0;
        this.stopPriestDialogueClips({ preserveIndex: PRIEST_INTRO_DIALOGUE.length - 1 });
        dialogues?.clear?.();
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
      const victim = [player, ...companions].find((member) => member && member.hp > 0 && !member.eaten &&
        Math.abs(bolt.x - member.x) < 22 && Math.abs(bolt.y - (member.y - 16)) < 24 && (member.partyHitCooldown || 0) <= 0);
      if (victim) {
        victim.hp = Math.max(0, victim.hp - 18);
        if (victim.hp === 0 && victim !== player) victim.defeatAt = 0;
        victim.partyHitCooldown = 0.28;
        victim.launchUp?.(-115, 1, Math.sign(bolt.vx) * 130);
        world.spawnParticles(victim.x, victim.y - 14, '#9333ea', 10, 75);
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
      priest.dir = Math.sign(target.x - priest.x) || priest.dir;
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
        if (!priest.slamHit && Math.abs(target.x - (priest.x + priest.dir * 42)) < 78 && target.y >= K8.CONFIG.GROUND_Y - 28 && target.hp > 0 && (target.partyHitCooldown || 0) <= 0) {
          priest.slamHit = true;
          target.hp = Math.max(0, target.hp - 38);
          if (target.hp === 0 && target !== player) target.defeatAt = 0;
          target.partyHitCooldown = 0.42;
          target.launchUp?.(-200, 1.35, priest.dir * 240);
        }
      }
    } else if (priest.action === 'slam') {
      priest.frame = 3;
      if (priest.actionTimer >= 0.36) {
        priest.action = 'recover';
        priest.actionTimer = 0;
      }
    } else if (priest.action === 'pounce_prep') {
      priest.dir = Math.sign(target.x - priest.x) || priest.dir;
      priest.frame = 5;
      if (priest.actionTimer >= 0.42) {
        priest.action = 'pounce';
        priest.actionTimer = 0;
        audio?.play?.('pennywiseRoar');
      }
    } else if (priest.action === 'pounce') {
      priest.frame = priest.actionTimer < 0.22 ? 5 : 2;
      priest.x = Math.max(70, Math.min(world.width - 70, priest.x + priest.dir * 335 * dt));
      if (!priest.pounceHit && Math.abs(target.x - priest.x) < 44 && target.y >= K8.CONFIG.GROUND_Y - 26 && target.hp > 0 && (target.partyHitCooldown || 0) <= 0) {
        priest.pounceHit = true;
        target.hp = Math.max(0, target.hp - 32);
        if (target.hp === 0 && target !== player) target.defeatAt = 0;
        target.partyHitCooldown = 0.42;
        target.launchUp?.(-220, 1.4, priest.dir * 260);
        world.shake = Math.max(world.shake || 0, 0.38);
      }
      if (priest.actionTimer >= 0.48) {
        priest.action = 'recover';
        priest.actionTimer = 0;
      }
    } else if (priest.action === 'roar') {
      priest.dir = Math.sign(target.x - priest.x) || priest.dir;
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

  createCryptSnake(tunnelX) {
    return {
      isCryptSnake: true,
      name: 'Serpente da Cripta',
      x: tunnelX,
      y: K8.CONFIG.GROUND_Y,
      vx: 0,
      dir: -1,
      phase: 'hidden',
      timer: 0,
      emergeProgress: 0,
      frame: 0,
      hp: 2600,
      maxHp: 2600,
      invulnTimer: 0,
      tankMode: true,
      hitCool: 0,
      hitFlash: 0,
      frozenTimer: 0,
      action: 'slither',
      actionTimer: 0,
      stepTimer: 0,
      spitDone: false,
      lungeHitTargets: new Set(),
      constrictTarget: null,
      constrictTick: 0,
      constrictHits: 0,
      burrowTargetX: tunnelX,
      burrowErupted: false,
      acidOrbs: [],
      acidPools: [],
      update() {},
      render() {},
      takeDamage(amount, world) {
        if (this.phase !== 'combat' || this.invulnTimer > 0 || this.hp <= 0) return false;
        this.hp = Math.max(0, this.hp - amount);
        this.hitFlash = 0.14;
        if (this.action === 'constrict') {
          this.constrictHits += 1;
          if (this.constrictHits >= 3) {
            if (this.constrictTarget) this.constrictTarget.trappedBySnake = false;
            this.constrictTarget = null;
            this.action = 'recover';
            this.actionTimer = 0;
            world?.addText?.(this.x, K8.CONFIG.GROUND_Y - 110, 'SOLTO!', '#86efac');
          }
        }
        world?.spawnParticles?.(this.x, K8.CONFIG.GROUND_Y - 62, '#a3e635', 8, 85);
        if (this.hp <= 0) {
          if (this.constrictTarget) this.constrictTarget.trappedBySnake = false;
          this.constrictTarget = null;
          this.phase = 'dying';
          this.timer = 0;
          this.acidOrbs.length = 0;
          K8.Scenarios.get('balloon_forest').cryptSnakeDefeated = true;
          if (world) {
            world.boss = null;
            world.bossArena = null;
            world.shake = 0.6;
            world.spawnParticles(this.x, K8.CONFIG.GROUND_Y - 58, '#84cc16', 36, 130);
            world.spawnParticles(this.x, K8.CONFIG.GROUND_Y - 35, '#991b1b', 24, 95);
          }
        }
        return true;
      },
    };
  },

  startCryptSnake(world, audio, showBanner) {
    const snake = this.cryptSnake;
    if (!snake || snake.phase !== 'hidden') return;
    snake.phase = 'emerge';
    snake.timer = 0;
    snake.emergeProgress = 0;
    snake.frame = 0;
    snake.dir = -1;
    audio?.play?.('pennywiseRoar');
    world.shake = 0.55;
    world.spawnParticles(snake.x, K8.CONFIG.GROUND_Y - 34, '#84cc16', 28, 115);
    world.spawnParticles(snake.x, K8.CONFIG.GROUND_Y - 18, '#57534e', 20, 95);
    showBanner('ALGO ENORME SAIU DA CRIPTA!', 3.2);
  },

  updateCryptSnake({ dt, world, player, companions = [], audio, showBanner }) {
    const snake = this.cryptSnake;
    if (!snake || snake.phase === 'hidden' || snake.phase === 'defeated') return;

    if (snake.hitCool > 0) snake.hitCool = Math.max(0, snake.hitCool - dt);
    if (snake.hitFlash > 0) snake.hitFlash = Math.max(0, snake.hitFlash - dt);
    if (snake.invulnTimer > 0) snake.invulnTimer = Math.max(0, snake.invulnTimer - dt);

    const targets = [player, ...companions].filter((m) => m && m.hp > 0);

    // Atualiza poças de veneno ácido (pressiona os 4 jogadores a se moverem)
    for (let i = snake.acidPools.length - 1; i >= 0; i--) {
      const pool = snake.acidPools[i];
      pool.life -= dt;
      pool.tickTimer = (pool.tickTimer || 0) - dt;
      if (pool.tickTimer <= 0) {
        pool.tickTimer = 0.6;
        targets.forEach((hero) => {
          if (Math.abs(hero.x - pool.x) <= pool.radius && hero.y >= K8.CONFIG.GROUND_Y - 16) {
            hero.hp = Math.max(0, hero.hp - 6);
            world.addText(hero.x, hero.y - 28, '-6', '#a3e635');
            world.spawnParticles(hero.x, K8.CONFIG.GROUND_Y - 4, '#84cc16', 4, 45);
          }
        });
      }
      if (pool.life <= 0) snake.acidPools.splice(i, 1);
    }

    // Atualiza projéteis parabólicos de ácido
    for (let i = snake.acidOrbs.length - 1; i >= 0; i--) {
      const orb = snake.acidOrbs[i];
      orb.vy += 420 * dt;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      let hitHero = false;
      targets.forEach((hero) => {
        if (!hitHero && Math.abs(orb.x - hero.x) < 20 && Math.abs(orb.y - (hero.y - 16)) < 24) {
          hitHero = true;
          hero.hp = Math.max(0, hero.hp - 12);
          world.addText(hero.x, hero.y - 28, '-12', '#a3e635');
        }
      });
      if (hitHero || orb.y >= K8.CONFIG.GROUND_Y - 2) {
        snake.acidPools.push({ x: orb.x, radius: 34, life: 3.2, tickTimer: 0.25 });
        world.spawnParticles(orb.x, K8.CONFIG.GROUND_Y - 4, '#84cc16', 10, 75);
        snake.acidOrbs.splice(i, 1);
      }
    }

    if (snake.phase === 'emerge') {
      snake.timer += dt;
      snake.emergeFrame = Math.min(11, Math.floor((snake.timer / 3.0) * 12));
      if (snake.timer < 2.2 && Math.random() < dt * 8) {
        world.spawnParticles(snake.x + (Math.random() - 0.5) * 30, K8.CONFIG.GROUND_Y - 8, '#57534e', 2, 42);
      }
      if (snake.timer >= 3.0) {
        snake.phase = 'combat';
        snake.invulnTimer = 0.8;
        snake.x = K8.Scenarios.BalloonForestRender.getCryptTunnelX() - 28;
        snake.frame = 3;
        snake.action = 'slither';
        snake.actionTimer = 0;
        const tunnelX = K8.Scenarios.BalloonForestRender.getCryptTunnelX();
        const { right: pitRight } = K8.Scenarios.BalloonForestRender.getPitGapBounds();
        const churchX = this.churchEntranceX(world);
        world.bossArena = {
          id: 'balloon_forest_crypt',
          center: tunnelX,
          minX: Math.max(pitRight + 70, tunnelX - 430),
          maxX: Math.min(churchX - 180, tunnelX + 430),
          title: 'Cripta da Serpente',
        };
        world.boss = snake;
        showBanner('SERPENTE DA CRIPTA DESPERTOU!', 2.8);
      }
      return;
    }

    if (snake.phase === 'dying') {
      snake.timer += dt;
      snake.frame = 12 + Math.min(3, Math.floor(snake.timer / 0.3));
      if (snake.timer >= 1.2) {
        snake.phase = 'defeated';
        showBanner('A SERPENTE DA CRIPTA FOI DERROTADA!', 3.5);
      }
      return;
    }

    if (snake.phase !== 'combat' || !targets.length) return;

    if (snake.frozenTimer > 0) {
      snake.frozenTimer = Math.max(0, snake.frozenTimer - dt);
      snake.frame = 0;
      return;
    }

    const arenaMin = world.bossArena?.minX ?? 1200;
    const arenaMax = world.bossArena?.maxX ?? 2600;
    const sortedByDist = targets.slice().sort((a, b) => Math.abs(a.x - snake.x) - Math.abs(b.x - snake.x));
    const nearest = sortedByDist[0];
    const farthest = sortedByDist[sortedByDist.length - 1];
    const distNearest = Math.abs(nearest.x - snake.x);

    snake.actionTimer += dt;
    if (snake.action === 'slither') {
      snake.dir = Math.sign(nearest.x - snake.x) || snake.dir;
      snake.frame = 4 + (Math.floor(snake.actionTimer * 8) % 4);
      snake.x = Math.max(arenaMin + 55, Math.min(arenaMax - 55, snake.x + snake.dir * 155 * dt));
      snake.stepTimer += dt;
      if (snake.stepTimer >= 0.32) {
        snake.stepTimer = 0;
        world.spawnParticles(snake.x, K8.CONFIG.GROUND_Y - 3, '#4d7c0f', 4, 28);
      }
      if (distNearest < 115 && snake.actionTimer >= 0.65) {
        snake.action = Math.random() < 0.35 && snake.hp < snake.maxHp * 0.85 ? 'constrict' : 'lunge_windup';
        snake.actionTimer = 0;
        snake.lungeHitTargets.clear();
        if (snake.action === 'constrict') {
          snake.constrictTarget = nearest;
          snake.constrictTick = 0;
          snake.constrictHits = 0;
          nearest.trappedBySnake = true;
          audio?.play?.('pennywiseGrab');
        }
      } else if (snake.actionTimer >= 1.75) {
        const useBurrow = snake.hp < snake.maxHp * 0.7 && Math.random() < 0.45;
        snake.action = useBurrow ? 'burrow_down' : 'acid_spit';
        snake.actionTimer = 0;
        snake.spitDone = false;
        snake.burrowErupted = false;
        snake.burrowTargetX = Math.max(arenaMin + 60, Math.min(arenaMax - 60, farthest.x));
      }
    } else if (snake.action === 'lunge_windup') {
      snake.dir = Math.sign(nearest.x - snake.x) || snake.dir;
      snake.frame = snake.actionTimer < 0.21 ? 8 : 9;
      if (snake.actionTimer >= 0.42) {
        snake.action = 'lunge_strike';
        snake.actionTimer = 0;
        audio?.play?.('pennywiseRoar');
      }
    } else if (snake.action === 'lunge_strike') {
      snake.frame = snake.actionTimer < 0.2 ? 10 : 11;
      snake.x = Math.max(arenaMin + 55, Math.min(arenaMax - 55, snake.x + snake.dir * 365 * dt));
      targets.forEach((hero) => {
        if (snake.lungeHitTargets.has(hero) || hero.y < K8.CONFIG.GROUND_Y - 34) return;
        if (Math.abs(hero.x - snake.x) < 68) {
          snake.lungeHitTargets.add(hero);
          hero.hp = Math.max(0, hero.hp - 18);
          hero.vx = snake.dir * 260;
          hero.vy = -170;
          hero.knockdownTimer = 2.0;
          world.addText(hero.x, hero.y - 30, '-18 DERRUBADO!', '#ef4444');
          world.shake = Math.max(world.shake || 0, 0.35);
        }
      });
      if (snake.actionTimer >= 0.42) {
        snake.action = 'recover';
        snake.actionTimer = 0;
      }
    } else if (snake.action === 'acid_spit') {
      snake.dir = Math.sign(nearest.x - snake.x) || snake.dir;
      snake.frame = snake.actionTimer < 0.35 ? 2 : (snake.actionTimer < 0.7 ? 10 : 3);
      if (!snake.spitDone && snake.actionTimer >= 0.42) {
        snake.spitDone = true;
        audio?.play?.('portalHit');
        const spreadTargets = targets.length >= 2 ? targets : [
          { x: player.x - 90 },
          { x: player.x },
          { x: player.x + 90 },
          { x: player.x + 170 },
        ];
        spreadTargets.slice(0, 4).forEach((t, idx) => {
          const destX = Math.max(arenaMin + 40, Math.min(arenaMax - 40, t.x + (idx - 1.5) * 18));
          const flightTime = 0.65 + idx * 0.08;
          const startY = K8.CONFIG.GROUND_Y - 92;
          const vx = (destX - snake.x) / flightTime;
          const vy = ((K8.CONFIG.GROUND_Y - 4 - startY) - 0.5 * 420 * flightTime * flightTime) / flightTime;
          snake.acidOrbs.push({ x: snake.x + snake.dir * 32, y: startY, vx, vy });
        });
      }
      if (snake.actionTimer >= 0.95) {
        snake.action = 'recover';
        snake.actionTimer = 0;
      }
    } else if (snake.action === 'constrict') {
      const victim = snake.constrictTarget;
      snake.frame = Math.floor(snake.actionTimer * 4) % 2 === 0 ? 3 : 11;
      if (!victim || victim.hp <= 0 || snake.actionTimer >= 2.2) {
        if (victim) victim.trappedBySnake = false;
        snake.constrictTarget = null;
        snake.action = 'recover';
        snake.actionTimer = 0;
      } else {
        victim.x += (snake.x - victim.x) * Math.min(1, dt * 10);
        victim.vx = 0;
        snake.constrictTick += dt;
        if (snake.constrictTick >= 0.5) {
          snake.constrictTick = 0;
          victim.hp = Math.max(0, victim.hp - 5);
          world.addText(victim.x, victim.y - 30, '-5', '#a3e635');
        }
      }
    } else if (snake.action === 'burrow_down') {
      snake.frame = 12 + Math.min(2, Math.floor(snake.actionTimer / 0.15));
      if (snake.actionTimer >= 0.45) {
        snake.action = 'burrow_travel';
        snake.actionTimer = 0;
        world.spawnParticles(snake.x, K8.CONFIG.GROUND_Y - 4, '#57534e', 16, 85);
      }
    } else if (snake.action === 'burrow_travel') {
      snake.burrowTargetX += (farthest.x - snake.burrowTargetX) * Math.min(1, dt * 3.5);
      if (Math.random() < dt * 14) {
        world.spawnParticles(snake.burrowTargetX + (Math.random() - 0.5) * 32, K8.CONFIG.GROUND_Y - 2, '#78716c', 2, 35);
      }
      if (snake.actionTimer >= 0.85) {
        snake.x = Math.max(arenaMin + 55, Math.min(arenaMax - 55, snake.burrowTargetX));
        snake.dir = Math.sign(nearest.x - snake.x) || snake.dir;
        snake.action = 'burrow_erupt';
        snake.actionTimer = 0;
        snake.burrowErupted = false;
      }
    } else if (snake.action === 'burrow_erupt') {
      snake.frame = 11;
      if (!snake.burrowErupted) {
        snake.burrowErupted = true;
        audio?.play?.('pennywiseRoar');
        world.shake = 0.55;
        world.spawnParticles(snake.x, K8.CONFIG.GROUND_Y - 12, '#84cc16', 28, 125);
        world.spawnParticles(snake.x, K8.CONFIG.GROUND_Y - 6, '#57534e', 20, 105);
        targets.forEach((hero) => {
          if (Math.abs(hero.x - snake.x) < 76 && hero.y >= K8.CONFIG.GROUND_Y - 34) {
            hero.hp = Math.max(0, hero.hp - 20);
            hero.vy = -230;
            hero.vx = (Math.sign(hero.x - snake.x) || 1) * 190;
            world.addText(hero.x, hero.y - 32, '-20', '#ef4444');
          }
        });
      }
      if (snake.actionTimer >= 0.45) {
        snake.action = 'recover';
        snake.actionTimer = 0;
      }
    } else if (snake.action === 'recover') {
      snake.frame = 0;
      if (snake.actionTimer >= 0.45) {
        snake.action = 'slither';
        snake.actionTimer = 0;
      }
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

  getInteractionPrompt({ world, player, openEquipment }) {
    if (this.entrancePhase === 'outside' && this.churchPhase === 'outside' && Math.abs(player.x - this.toolboxX()) < 78) {
      return {
        x: this.toolboxX(), y: K8.CONFIG.GROUND_Y - 40, cost: 0,
        label: 'Abrir caixa de ferramentas', action: () => openEquipment?.(),
      };
    }
    if (this.churchPhase === 'inside' && Math.abs(player.x - this.churchExitX()) < 125) {
      return { x: this.churchExitX(), y: K8.CONFIG.GROUND_Y - 26, cost: 0, label: 'Sair da igreja' };
    }
    const churchEntranceX = this.churchEntranceX(world);
    if (this.churchPhase === 'outside' && this.entrancePhase === 'outside' && Math.abs(player.x - churchEntranceX) < 125) {
      return { x: churchEntranceX, y: K8.CONFIG.GROUND_Y - 26, cost: 0, label: 'Entrar na igreja' };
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
