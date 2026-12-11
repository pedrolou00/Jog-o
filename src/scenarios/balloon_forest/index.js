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
  companions: [],
  priestIntroDuration: 48,
  priestReturnMusicTimer: 0,
  priestReturnMusicPending: false,
  priestDialogueClips: [],
  priestDialogueIndex: -1,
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

  enter({ world, player, audio, dialogues, showBanner, entry }) {
    const respawnAtChurch = entry?.respawnAtChurch === true;
    this.updateMode = 'exclusive';
    this.entrancePhase = 'outside';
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
    this.companions = [];
    world.width = respawnAtChurch
      ? K8.Scenarios.BalloonForestRender.churchInteriorWorldWidth
      : K8.Scenarios.BalloonForestRender.worldWidth;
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
    player.x = respawnAtChurch ? 150 : 100;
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
    const priest = this.churchPriest;
    const fightInProgress = this.churchPhase === 'inside' &&
      ['transform', 'combat'].includes(priest?.phase) &&
      (world?.boss === priest || priest.phase === 'transform');
    return fightInProgress ? { respawnAtChurch: true, label: 'RENASCER NA IGREJA' } : null;
  },

  update({ dt, world, player, input, width, audio, dialogues, showBanner, emitEvent }) {
    if (this.priestReturnMusicPending) {
      if (this.churchPriest?.phase === 'defeated') {
        this.priestReturnMusicPending = false;
      } else {
        this.priestReturnMusicTimer = Math.max(0, this.priestReturnMusicTimer - dt);
        if (this.priestReturnMusicTimer === 0) {
          this.priestReturnMusicPending = false;
          audio?.playScenarioMusic?.(
            'balloon_forest',
            'src/scenarios/balloon_forest/assets/seven-bells-for-the-damned.mp3',
            { loop: true, volume: 0.14 },
          );
        }
      }
    }
    const entranceX = this.entranceX(world);
    const churchEntranceX = this.churchEntranceX(world);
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
    } else if (this.churchPhase === 'inside' && this.churchPriest?.phase === 'intro') {
      player.vx = 0;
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
      this.updateChurchPriest({ dt, world, player, companions: this.companions, audio, dialogues, showBanner });
    }
    if (this.entrancePhase === 'inside') {
      player.x = Math.max(40, player.x);
    }

    this.updateCompanions({ dt, world, player });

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
    this.updateCompanions({ dt, world, player });
    return false;
  },

  onKeyDown({ event }) {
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

  updateCompanions({ dt, world, player }) {
    if (!this.companions?.length) return;
    if (this.churchPhase === 'inside' && this.churchPriest?.phase === 'intro') {
      this.companions.forEach((companion) => { companion.vx = 0; });
      return;
    }
    const boss = world.boss?.hp > 0 ? world.boss : null;
    this.companions.forEach((companion) => {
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
        const bossSpacing = ranged ? Math.max(72, attackRange * 0.62) : 30;
        if (boss) targetX = target.x - companion.dir * bossSpacing;
        if (distance <= attackRange && companion.partyAttackCd <= 0) {
          attack = true;
          companion.partyAttackCd = Math.max(0.55, companion.char.attackCooldown);
        } else if (!boss && (!ranged || distance > attackRange * 0.72)) {
          const side = companion.partyIndex % 2 === 0 ? -1 : 1;
          targetX = target.x + side * 18;
        }

        const specialRange = ({ ignis: 250, kael: 720, theron: 170, bram: 250, assassino: 210 })[classId] || attackRange;
        const ultimateRange = ({ ignis: 350, kael: 720, theron: 110, bram: 90, assassino: 235 })[classId] || attackRange;
        var useSpecial = Boolean(boss && companion.char.specialCooldown > 0 && companion.specCd <= 0 && distance <= specialRange);
        var useUltimate = Boolean(boss && companion.char.ultimate && companion.ultCd <= 0 && distance <= ultimateRange);
      } else {
        var useSpecial = false;
        var useUltimate = false;
      }

      const left = targetX < companion.x - 10;
      const right = targetX > companion.x + 10;
      const projectileStart = world.projectiles.length;
      companion.update(dt, {
        left,
        right,
        sprint: Math.abs(targetX - companion.x) > 100,
        jumpPressed: false,
        attack,
        special: useSpecial,
        ultimatePressed: useUltimate,
      }, world);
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
      const boss = world.boss;
      const bossHeight = boss?.tankMode ? 52 : 42;
      const hitBoss = boss?.hp > 0 && Math.abs(projectile.x - boss.x) < (boss.tankMode ? 32 : 18) &&
        projectile.y >= boss.y - bossHeight && projectile.y <= boss.y + 4;
      const enemy = world.enemies.find((candidate) => candidate.hp > 0 &&
        Math.abs(projectile.x - candidate.x) < 20 && projectile.y >= candidate.y - 32 && projectile.y <= candidate.y + 4);
      const impact = projectile.life <= 0 || projectile.y >= K8.CONFIG.GROUND_Y;
      if (projectile.aoe && (hitBoss || enemy || impact)) {
        const radius = projectile.aoe;
        world.enemies.forEach((candidate) => {
          if (candidate.hp <= 0 || Math.abs(projectile.x - candidate.x) > radius) return;
          candidate.hp -= projectile.damage;
          world.addText(candidate.x, candidate.y - 18, `-${projectile.damage}`, '#fb923c');
        });
        if (boss?.hp > 0 && Math.abs(projectile.x - boss.x) <= radius + (boss.tankMode ? 28 : 14) && boss.takeDamage(projectile.damage, world)) {
          world.addText(boss.x, boss.y - 32, `-${projectile.damage}`, '#fb923c');
        }
        world.spawnParticles(projectile.x, Math.min(projectile.y, K8.CONFIG.GROUND_Y - 4), '#fb923c', 12, 100);
        world.shake = Math.max(world.shake || 0, 0.18);
        world.projectiles.splice(i, 1);
        continue;
      }
      if (hitBoss && boss.takeDamage(projectile.damage, world)) {
        world.spawnParticles(projectile.x, projectile.y, '#fde047', 4, 55);
        world.addText(boss.x, boss.y - 32, `-${projectile.damage}`, '#fca5a5');
        world.projectiles.splice(i, 1);
      } else if (enemy) {
        enemy.hp -= projectile.damage;
        world.spawnParticles(projectile.x, projectile.y, '#fde047', 4, 55);
        world.addText(enemy.x, enemy.y - 18, `-${projectile.damage}`, '#fca5a5');
        world.projectiles.splice(i, 1);
      } else if (impact) {
        world.projectiles.splice(i, 1);
      }
    }
  },

  renderForeground({ ctx, world, tick }) {
    this.companions
      .slice()
      .sort((a, b) => a.x - b.x)
      .forEach((companion) => {
        companion.render(ctx, world, tick);
        if (this.churchPhase !== 'inside' || this.churchPriest?.phase !== 'combat') return;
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

  updateChurchPriest({ dt, world, player, companions = [], audio, dialogues, showBanner }) {
    const priest = this.churchPriest;
    if (!priest || priest.phase === 'defeated') return;

    if (priest.hitCool > 0) priest.hitCool = Math.max(0, priest.hitCool - dt);
    if (priest.hitFlash > 0) priest.hitFlash = Math.max(0, priest.hitFlash - dt);

    const targets = [player, ...companions].filter((member) => member && member.hp > 0 && !member.eaten);
    [player, ...companions].forEach((member) => {
      if (member) member.partyHitCooldown = Math.max(0, (member.partyHitCooldown || 0) - dt);
    });
    const target = targets.sort((a, b) => Math.abs(a.x - priest.x) - Math.abs(b.x - priest.x))[0] || player;
    const dist = Math.abs(target.x - priest.x);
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
        victim.vx = Math.sign(bolt.vx) * 180;
        world.addText(victim.x, victim.y - 28, '-18', '#c084fc');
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
          target.vx = priest.dir * 240;
          target.vy = -160;
          world.addText(target.x, target.y - 30, '-38', '#ef4444');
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
        target.vx = priest.dir * 260;
        target.vy = -170;
        world.addText(target.x, target.y - 30, '-32', '#ef4444');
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
