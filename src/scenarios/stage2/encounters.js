(function () {
  const sections = [
    {
      at: 1110, length: 620, name: 'Dique dos Saqueadores',
      sources: [{ type: 'camp', offset: 225 }],
      waves: [
        { source: 0, roster: ['greedling', 'masked', 'greedling'], seats: [-62, -34, 23], lookout: true },
        { source: 0, roster: ['greedling', 'masked'], seats: [56, 76], standing: true },
      ],
      switches: [350, 465], hint: 'ACIONE AS DUAS TRAVAS NA ORDEM I → II',
    },
    {
      at: 2650, length: 840, name: 'Casa das Bombas',
      sources: [{ type: 'ruin', offset: 260 }],
      waves: [
        { source: 0, roster: ['masked', 'greedling', 'masked'] },
        { source: 0, roster: ['greedling', 'masked', 'greedling'] },
      ],
      switches: [380, 645], time: 8, spikes: [480, 540],
      hint: 'ATIVE I E CORRA ATÉ II ANTES QUE A PRESSÃO CAIA',
    },
    {
      at: 4510, length: 880, name: 'Pátio Alagado',
      sources: [{ type: 'camp', offset: 206 }, { type: 'ruin', offset: 445 }],
      waves: [
        { source: 0, roster: ['greedling', 'masked', 'greedling'], seats: [-62, -34, 23], lookout: true },
        { source: 1, roster: ['masked', 'masked'] },
      ],
      switches: [628, 366, 714], spikes: [489, 552],
      hint: 'ACIONE I À DIREITA, VOLTE PARA II E SIGA ATÉ III',
    },
    {
      at: 6140, length: 1040, name: 'Barragem do Guardião',
      sources: [{ type: 'ruin', offset: 310 }],
      waves: [
        { source: 0, roster: ['masked', 'greedling', 'masked'] },
        { source: 0, roster: ['masked', 'greedling', 'guardian'] },
      ],
      switches: [760], hint: 'ACIONE A ÚLTIMA ALAVANCA PARA ABRIR A COMPORTA FINAL',
    },
  ];

  function extendMarsh(config) {
    let added = 0;
    const arenas = sections.map(section => {
      const start = section.at + added;
      added += section.length;
      const gateX = start + section.length - 53;
      const sources = section.sources.map(source => ({ type: source.type, x: start + source.offset }));
      const waves = section.waves.map(wave => ({ ...wave, source: sources[wave.source] }));
      const total = waves.reduce((sum, wave) => sum + wave.roster.length, 0);
      return { ...section, start, gateX, sources, waves, total };
    });
    const shift = x => x + sections.reduce((delta, section) => delta + (x >= section.at ? section.length : 0), 0);
    const at = item => ({ ...item, x: shift(item.x) });
    const span = item => {
      const center = (item.left + item.right) / 2;
      const delta = shift(center) - center;
      return { ...item, left: item.left + delta, right: item.right + delta };
    };
    const ridge = config.climbScenery.ridge;
    const arenaGates = arenas.map((arena, index) => ({
      x: arena.gateX,
      width: 38,
      height: 62,
      encounterIndex: index,
      levers: arena.switches.map(offset => ({
        x: arena.start + offset, height: 12,
        ...(index === arenas.length - 1 ? { label: 'Última alavanca' } : {}),
      })),
      hint: 'DERROTE TODOS OS INIMIGOS E RESOLVA O MECANISMO',
      openBanner: index === arenas.length - 1 ? 'A COMPORTA ABRIU · SIGA ATÉ A ARENA' : 'COMPORTA ABERTA · SIGA EM FRENTE',
    }));
    const arenaSpikes = arenas.flatMap((arena, encounterIndex) => !arena.spikes ? [] : [{
      left: arena.start + arena.spikes[0], right: arena.start + arena.spikes[1],
      encounterIndex, art: 'thorns', period: 3.8, activeFor: 0, phase: encounterIndex * 0.9,
      reach: 30, damage: 16, hitText: 'ESPINHOS DO MECANISMO · ESPERE AS PONTAS BAIXAREM',
      particle: config.accent,
    }]);
    const finalGate = arenaGates[arenaGates.length - 1];
    const arenaLeft = Math.max(finalGate.x + 850, config.worldWidth + added);
    const patriotaArena = {
      gateX: finalGate.x, left: arenaLeft, trigger: arenaLeft + 65, bossX: arenaLeft + 467,
    };
    const checkpoints = [...config.checkpoints.map(at), ...arenas.map(arena => ({
      x: arena.start + 24, banner: 'PONTO DE CONTROLE · ' + arena.name.toUpperCase(),
    })), { x: arenaLeft + 30, banner: 'PONTO DE CONTROLE · ARENA DO PATRIOTA' }].sort((a, b) => a.x - b.x);

    return {
      ...config,
      final: null,
      waves: [],
      arenas,
      patriotaArena,
      checkpoints,
      worldWidth: arenaLeft + K8.CONFIG.WIDTH + 40,
      gaps: config.gaps.map(span),
      hiddenPits: config.hiddenPits.map(span),
      rockIslands: config.rockIslands.map(island => ({
        ...span(island),
        artX: island.artX + shift(island.left) - island.left,
      })),
      platforms: config.platforms.map(platform => ({
        ...span(platform), ...(platform.rootX === undefined ? {} : { rootX: shift(platform.rootX) }),
      })),
      hazards: [...config.hazards.map(span), ...arenaSpikes],
      gates: [...config.gates.map(gate => ({ ...at(gate), levers: gate.levers.map(at) })), ...arenaGates],
      groves: [
        ...config.groves.map(at),
        ...arenas.flatMap((arena, index) => [
          { x: arena.start + 88, variant: index % 3, height: 116, flip: true },
          { x: arena.gateX - 98, variant: (index + 1) % 3, height: 139, flip: false },
        ]),
      ],
      climbScenery: {
        ...config.climbScenery,
        tree: at(config.climbScenery.tree),
        ridge: {
          ...at(ridge),
          placements: ridge.placements.map(piece => ({
            ...piece, offset: shift(ridge.x + piece.offset) - shift(ridge.x),
          })),
        },
      },
    };
  }

  const movement = (value, lower, upper) => Math.max(lower, Math.min(upper, value));
  const atlas = new Image();
  atlas.src = 'src/scenarios/stage2/assets/encounter-hideouts.png';
  const campfireArt = new Image();
  campfireArt.src = 'src/scenarios/stage2/assets/encounter-campfire.png';
  const props = {
    camp: { rect: [17, 313, 709, 334], width: 154, anchor: 0.49 },
    ruin: { rect: [726, 16, 1190, 637], width: 210, anchor: 0.47 },
  };
  const sitting = [[1934, 143, 201, 218], [1941, 398, 196, 244]];
  const lookoutArt = new Image();
  lookoutArt.src = 'src/visuals/art/hooded-raider-gray.png';

  function drawSprite(ctx, rect, x, foot, width, anchor = 0.5) {
    const height = Math.round(width * rect[3] / rect[2]);
    ctx.drawImage(atlas, ...rect, Math.round(x - width * anchor), foot - height, width, height);
  }

  function drawFire(ctx, x, ground, tick) {
    if (!campfireArt.naturalWidth) return;
    const glow = ctx.createRadialGradient(x, ground - 4, 0, x, ground - 4, 27);
    glow.addColorStop(0, 'rgba(245,135,48,0.19)');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 27, ground - 31, 54, 54);

    const frame = Math.floor(tick * 7) % 3;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(campfireArt, frame * 58, 0, 56, 56, x - 14, ground - 24, 28, 28);
    ctx.restore();
    ctx.drawImage(campfireArt, 0, 58, 50, 15, x - 12, ground, 25, 8);
    ctx.save();
    ctx.fillStyle = '#eb8f43';
    for (let n = 0; n < 2; n++) {
      const age = (tick * 0.9 + n * 0.47) % 1;
      ctx.globalAlpha = (1 - age) * 0.8;
      ctx.fillRect(x + Math.round(Math.sin(age * 5 + n) * 5), ground - 13 - Math.round(age * 15), 1, 1);
    }
    ctx.restore();
  }

  function drawHideouts(ctx, world, tick) {
    const ground = K8.CONFIG.GROUND_Y;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (const state of world.road.encounters) {
      const { arena } = state;
      for (const source of arena.sources) {
        const x = Math.round(source.x - world.cameraX);
        const prop = props[source.type];
        if (x < -prop.width || x > K8.CONFIG.WIDTH + prop.width) continue;
        if (source.type === 'camp') {
          const fireX = x - 9;
          if (atlas.naturalWidth && campfireArt.naturalWidth) {
            ctx.drawImage(campfireArt, 54, 58, 104, 23, fireX - 26, ground - 7, 52, 11);
          }
          if (atlas.naturalWidth) drawSprite(ctx, prop.rect, x, ground + 6, prop.width, prop.anchor);
          drawFire(ctx, fireX, ground, tick + source.x / 100);
        } else if (atlas.naturalWidth) {
          drawSprite(ctx, prop.rect, x, ground + 3, prop.width, prop.anchor);
        }
      }

      for (const [index, wave] of arena.waves.entries()) {
        if (!wave.seats || !atlas.naturalWidth || index < state.wave) continue;
        const x = wave.source.x - world.cameraX;
        if (x < -94 || x > K8.CONFIG.WIDTH + 94) continue;
        wave.seats.forEach((offset, seat) => {
          if (state.phase === 'combat' && index === state.wave && seat < state.emitted) return;
          const waking = index === state.wave && state.phase === 'combat';
          const foot = ground + 1;
          ctx.save();
          ctx.translate(Math.round(x + offset), foot);
          ctx.scale(offset > 0 || (wave.lookout && seat === 0) ? -1 : 1, 1);
          if (lookoutArt.naturalWidth && (wave.standing || (wave.lookout && seat === 0))) {
            ctx.drawImage(lookoutArt, 0, 0, 256, 256, -24, -37, 41, 41);
          } else {
            drawSprite(ctx, sitting[Number(waking)], 0, 0, 24);
          }
          ctx.restore();
        });
      }
    }
    ctx.restore();
  }

  function spawnMarauder(world, state, wave, index, audio) {
    const type = wave.roster[index];
    const guardian = type === 'guardian';
    const x = wave.source.x + (wave.seats?.[index] ?? (index % 3 - 1) * 8);
    const foe = new K8.Enemy(guardian ? 'masked' : type, x, 1, 1, true);
    foe.routeEnemy = true;
    foe.encounterBounds = [state.arena.start + 49, state.arena.gateX - 36];
    // Stagger the first swing so arrivals remain readable as they fan out.
    foe.atkCd = 0.6 + index * 0.12;
    if (guardian) {
      foe.maxHp = foe.hp = 146;
      foe.speed = 58;
      foe.damage = 22;
      audio?.play('bossSpawn');
    }
    state.active.push(foe);
    world.enemies.push(foe);
  }

  function updateEncounter(context, state) {
    const { dt, world, player, showBanner, audio } = context;
    const { arena, gate } = state;
    if (state.phase === 'done') return;
    if (state.phase === 'waiting') {
      if (player.x < arena.start + 75) return;
      state.phase = 'combat';
      state.until = world.road.elapsed + 0.52;
      showBanner(arena.name.toUpperCase() + ' · ' + arena.total + ' INIMIGOS', 3);
    }

    if (state.phase === 'combat') {
      const wave = arena.waves[state.wave];
      if (state.emitted < wave.roster.length && world.road.elapsed >= state.until) {
        spawnMarauder(world, state, wave, state.emitted, audio);
        state.emitted++;
        state.until = world.road.elapsed + (wave.source.type === 'camp' ? 0.28 : 0.46);
      }
      const alive = state.active.filter(foe => foe.hp > 0).length;
      gate.combatRemaining = arena.total - state.spawned - state.emitted + alive;
      if (alive || state.emitted < wave.roster.length) return;
      state.spawned += state.emitted;
      state.active.length = 0;
      state.emitted = 0;
      state.wave++;
      if (state.wave < arena.waves.length) {
        state.until = world.road.elapsed + 0.85;
        showBanner(arena.waves[state.wave].roster.includes('guardian') ? 'REFORÇOS · O GUARDIÃO ESTÁ CHEGANDO' : 'REFORÇOS A CAMINHO', 2.5);
        return;
      }
      state.phase = 'puzzle';
      gate.sealed = false;
      showBanner(arena.hint, 5);
    }

    if (gate.progress >= gate.levers.length) {
      state.phase = 'done';
      gate.timerLabel = null;
      return;
    }
    if (!arena.time || gate.progress === 0) return;
    state.deadline ??= world.road.elapsed + arena.time;
    const remaining = Math.ceil(state.deadline - world.road.elapsed);
    gate.timerLabel = remaining > 0 ? remaining + ' S' : null;
    if (remaining > 0) return;
    gate.progress = 0;
    state.deadline = null;
    showBanner('A PRESSÃO CAIU · VOLTE AO MECANISMO I', 4);
  }

  const pitOpeningTime = 0.32;

  function updateHiddenPits({ dt, world, player, audio, showBanner, restart }) {
    const route = world.road;
    const ground = K8.CONFIG.GROUND_Y;
    if (route.pitFall) {
      const fall = route.pitFall;
      fall.elapsed += dt;
      player.x = fall.x;
      player.y = ground + (55 + K8.CONFIG.GRAVITY * fall.elapsed / 2) * fall.elapsed;
      player.vx = 0;
      player.jumping = true;
      if (player.y > K8.CONFIG.HEIGHT + 12) {
        showBanner('O CHÃO DESMORONOU · VOLTANDO AO ÚLTIMO PONTO DE CONTROLE', 3);
        restart(route.checkpointIndex);
        return true;
      }
      return false;
    }

    for (const pit of route.hiddenPits) {
      const inside = player.x > pit.left && player.x < pit.right;
      const onGround = inside && !player.jumping && player.y >= ground - 2;
      if (pit.elapsed === null && onGround) {
        pit.elapsed = 0;
        world.spawnParticles(player.x, ground + 1, '#8b5634', 8, 54);
      }
      if (pit.elapsed === null) continue;
      const wasOpen = pit.elapsed >= pitOpeningTime;
      pit.elapsed = Math.min(pitOpeningTime, pit.elapsed + dt);
      if (pit.elapsed < pitOpeningTime) continue;
      if (!wasOpen) {
        world.spawnParticles((pit.left + pit.right) / 2, ground + 2, '#815031', 16, 74);
        audio?.play('playerHit');
      }
      if (onGround) {
        route.pitFall = { x: player.x, elapsed: 0 };
        player.jumping = true;
        break;
      }
    }
    return false;
  }

  K8.Scenarios.makeSwampExpedition = function (base) {
    const config = extendMarsh(base);
    const stage = K8.Scenarios.makeExpedition(config);
    const patriota = K8.Scenarios.createPatriotaEncounter(config.patriotaArena);
    return {
      ...stage,
      getCameraView: patriota.getCameraView,
      lockInput: patriota.lockInput,
      leave: patriota.leave,
      onPlayerDefeated: patriota.leave,
      onBossDefeated: patriota.onBossDefeated,
      renderScreenOverlay: patriota.renderScreenOverlay,
      enter(context) {
        stage.enter(context);
        const { world, player } = context;
        const beyondGate = player.x > config.patriotaArena.gateX;
        world.road.patriota = { phase: 'waiting', approachStarted: beyondGate };
        if (beyondGate) {
          context.audio?.stopScenarioMusic?.('stage2');
          context.audio?.stopScenarioMusic?.('stage2-patriota');
        } else {
          context.audio?.playScenarioMusic?.('stage2', 'src/scenarios/stage2/assets/Beneath_the_Toxic_Mire.mp3',
            { loop: true, volume: 0.26 });
        }
        world.road.hiddenPits = config.hiddenPits.map(pit => ({ ...pit, elapsed: null, openingTime: pitOpeningTime }));
        for (const gate of world.road.gates) {
          if (gate.x >= player.x) continue;
          gate.progress = gate.levers.length;
          gate.openTime = 1;
        }
        world.road.encounters = config.arenas.map(arena => {
          const gate = world.road.gates.find(item => item.x === arena.gateX);
          const completed = player.x > arena.gateX;
          gate.sealed = !completed;
          gate.combatRemaining = completed ? 0 : arena.total;
          return { arena, gate, phase: completed ? 'done' : 'waiting', wave: completed ? arena.waves.length : 0,
            emitted: 0, spawned: 0, active: [], until: 0, deadline: null };
        });
      },
      afterPlayerUpdate(context) {
        const route = context.world.road;
        if (updateHiddenPits(context)) return true;
        if (route.pitFall) return false;
        // Only one encounter can start before the earlier gates have been opened.
        const index = route.encounters.findIndex(state => state.phase !== 'done');
        if (index >= 0 && !route.logFall) updateEncounter(context, route.encounters[index]);
        for (const hazard of route.hazards) {
          if (hazard.encounterIndex !== undefined) {
            hazard.activeFor = route.encounters[hazard.encounterIndex].phase === 'puzzle' ? 1.25 : 0;
          }
        }
        patriota.update(context);
        return stage.afterPlayerUpdate(context);
      },
      constrainEnemyX({ previousX, nextX, enemy }) {
        const bounds = enemy?.encounterBounds;
        return stage.constrainEnemyX({ previousX, nextX: bounds ? movement(nextX, ...bounds) : nextX });
      },
      renderWorld(context) {
        stage.renderWorld({ ...context, beforeEntities: () => {
          drawHideouts(context.ctx, context.world, context.tick);
          patriota.renderScenery(context);
        } });
      },
    };
  };
})();
