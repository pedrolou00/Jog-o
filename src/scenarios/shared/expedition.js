(function () {
  window.K8 = window.K8 || {};
  K8.Scenarios = K8.Scenarios || {};

  const checkpointArt = new Image();
  checkpointArt.src = 'src/scenarios/stage1/assets/checkpoint.png';

  function makeExpedition(config) {
    const backdrop = new Image();
    backdrop.src = config.backdrop;
    const obstacleArt = config.obstacles ? new Image() : null;
    if (obstacleArt) obstacleArt.src = config.obstacles;

    function enter({ world, player, showBanner, viewWidth, entry }) {
      const checkpointIndex = Number.isInteger(entry) && entry >= 0 && entry < config.checkpoints.length ? entry : -1;
      const checkpoint = config.checkpoints[checkpointIndex];
      player.x = checkpoint?.x ?? 120;
      player.y = K8.CONFIG.GROUND_Y;
      player.dir = 1;
      world.cameraX = Math.max(0, player.x - viewWidth / 2);
      world.timeOfDay = config.night ? 0.76 : 0.30;
      world.isNight = Boolean(config.night);
      world.isBloodMoon = false;
      world.base.x = world.farm.x = world.shrine.x = world.stable.x = -10000;
      world.equipmentX = -10000;
      world.walls.length = 0;
      world.towers.length = 0;
      world.stands.length = 0;
      world.camps.length = 0;
      world.portals.length = 0;
      world.villagers.length = 0;
      world.animals.length = 0;
      world.trees.length = 0;
      world.bushes.length = 0;
      world.flowers.length = 0;
      world.enemies.length = 0;
      world.soldiers.length = 0;
      world.projectiles.length = 0;
      world.boss = null;
      world.bossArena = null;
      world.buildingSites = [];
      world.townBounds = null;
      world.base.level = 0;
      world.road = {
        elapsed: 0,
        checkpointIndex,
        checkpoints: config.checkpoints,
        hazards: config.hazards.map(hazard => ({ ...hazard, struck: false })),
        gates: config.gates.map(gate => ({ ...gate, progress: 0, openTime: 0 })),
        collapsed: new Set(),
        collapseTimers: new Map(),
        wavesSpawned: new Set(),
        gustNotified: new Set(),
        guardian: null,
        reward: null,
        exitUnlocked: false,
        complete: false,
      };
      world.road.tutorialElapsed = 0;
      world.road.startMessageShown = Boolean(checkpoint);
      showBanner(checkpoint ? checkpoint.banner : 'A/D MOVER · ESPAÇO PULAR · J ATACAR · E ACIONAR MECANISMOS', 5);
    }

    function platformHeight(platform, route) {
      const motion = platform.motion
        ? Math.round(Math.sin(route.elapsed * platform.motion.speed + platform.motion.phase) * platform.motion.amplitude * 1.8)
        : 0;
      return platform.height + motion;
    }

    function platformBounds(platform) {
      const width = Math.max(platform.right - platform.left, platform.minimumWidth || 30);
      const center = (platform.left + platform.right) / 2;
      return { left: center - width / 2, right: center + width / 2, width };
    }

    function getPlatformFloor({ world, x, previousY }) {
      const route = world.road;
      if (!route) return K8.CONFIG.GROUND_Y;
      let floor = K8.CONFIG.GROUND_Y;
      for (const [index, platform] of config.platforms.entries()) {
        const bounds = platformBounds(platform);
        if (route.collapsed.has(index) || x < bounds.left || x > bounds.right) continue;
        const top = K8.CONFIG.GROUND_Y - platformHeight(platform, route);
        if (previousY <= top + 1) floor = Math.min(floor, top);
      }
      return floor;
    }

    function getInteractionPrompt({ world, player, showBanner, audio }) {
      const route = world.road;
      if (!route) return null;
      const ground = K8.CONFIG.GROUND_Y;
      for (const gate of route.gates) {
        if (gate.progress >= gate.levers.length) continue;
        for (const [leverIndex, lever] of gate.levers.entries()) {
          if (leverIndex < gate.progress || Math.abs(player.x - lever.x) > 38 || player.jumping) continue;
          return {
            x: lever.x,
            y: ground - 55,
            cost: 0,
            label: 'Alavanca ' + ['I', 'II', 'III'][leverIndex],
            action() {
              if (leverIndex !== gate.progress) {
                showBanner('SEQUÊNCIA ERRADA · PROCURE O MECANISMO ' + (gate.progress + 1), 3);
                audio?.play('error');
                return;
              }
              gate.progress++;
              gate.openTime = 0.7;
              audio?.play('build');
              showBanner(gate.progress === gate.levers.length ? gate.openBanner : 'MECANISMO ATIVADO · ACIONE O PRÓXIMO', 3.5);
              world.spawnParticles(lever.x, ground - lever.height - 8, config.accent, 8, 55);
            },
          };
        }
      }
      return null;
    }

    function spawnEnemies(world, x, kind, count, dayScale = 1) {
      for (let i = 0; i < count; i++) {
        const enemy = new K8.Enemy(kind, x + i * 24, 1, dayScale, true);
        enemy.routeEnemy = true;
        world.enemies.push(enemy);
      }
    }

    function update({ dt, world, player, input, previousX, showBanner, audio, restart }) {
      const route = world.road;
      const ground = K8.CONFIG.GROUND_Y;
      route.elapsed += dt;
      route.tutorialElapsed += dt;

      if (!route.startMessageShown && route.checkpointIndex < 0 && route.tutorialElapsed >= 5) {
        route.startMessageShown = true;
        showBanner(config.intro, 4.5);
      }

      // Checkpoints activate on contact, before the next obstacle begins.
      for (const [index, checkpoint] of route.checkpoints.entries()) {
        if (index <= route.checkpointIndex || Math.abs(player.x - checkpoint.x) > 18) continue;
        route.checkpointIndex = index;
        audio?.play('build');
        showBanner(checkpoint.banner, 4);
      }

      // Ordered mechanisms open the road and prevent bypassing the challenge.
      for (const gate of route.gates) {
        if (gate.progress >= gate.levers.length) {
          gate.openTime = Math.min(1, gate.openTime + dt / 0.7);
          continue;
        }
        const half = gate.width / 2;
        if (player.x >= gate.x - half - 9 && player.x <= gate.x + half + 9) {
          player.x = previousX <= gate.x ? gate.x - half - 10 : gate.x + half + 10;
          player.vx = 0;
          if (!gate.hinted) {
            gate.hinted = true;
            showBanner(gate.hint, 5);
          }
        }
      }

      // Fragile surfaces give a short, readable window before they collapse.
      for (const [index, platform] of config.platforms.entries()) {
        if (!platform.collapse || route.collapsed.has(index)) continue;
        const bounds = platformBounds(platform);
        const standing = player.x >= bounds.left && player.x <= bounds.right &&
          Math.abs(player.y - (ground - platformHeight(platform, route))) < 2;
        if (standing && !route.collapseTimers.has(index)) route.collapseTimers.set(index, platform.collapse);
        if (!route.collapseTimers.has(index)) continue;
        const left = Math.max(0, route.collapseTimers.get(index) - dt);
        route.collapseTimers.set(index, left);
        if (left <= 0) {
          route.collapsed.add(index);
          route.collapseTimers.delete(index);
          world.spawnParticles((platform.left + platform.right) / 2, ground - platform.height, config.debris, 9, 80);
        }
      }

      // Mountain crosswinds push the hero sideways; leaning against them helps.
      for (const [index, gust] of (config.gusts || []).entries()) {
        if (player.x < gust.left || player.x > gust.right) continue;
        if (!route.gustNotified.has(index)) {
          route.gustNotified.add(index);
          showBanner(gust.banner, 4);
        }
        const resisting = (gust.push > 0 && input?.left) || (gust.push < 0 && input?.right);
        player.x += gust.push * dt * (resisting ? 0.28 : 1);
      }

      // Water and ravines punish missed jumps; return to the last lit checkpoint.
      const gap = config.gaps.find(item => player.x > item.left && player.x < item.right);
      if (gap && !player.jumping && player.y >= ground - 1) {
        showBanner(gap.fallText || 'VOCÊ CAIU · VOLTANDO AO ÚLTIMO PONTO DE CONTROLE', 3);
        restart(route.checkpointIndex);
        return true;
      }

      // Timed hazards telegraph their active window and damage only once per touch.
      for (const hazard of route.hazards) {
        const phase = (route.elapsed + (hazard.phase || 0)) % hazard.period;
        const active = phase < hazard.activeFor;
        const inZone = player.x >= hazard.left && player.x <= hazard.right &&
          player.y >= ground - (hazard.reach || 24);
        if (active && inZone && !hazard.struck && player.invuln <= 0) {
          player.hp -= hazard.damage;
          player.invuln = 0.78;
          hazard.struck = true;
          world.shake = Math.max(world.shake, 0.18);
          world.spawnParticles(player.x, player.y - 9, hazard.particle || config.accent, 8, 64);
          showBanner(hazard.hitText || 'PERIGO!', 1.4);
          audio?.play('playerHit');
        }
        if (!active) hazard.struck = false;
      }

      // Enemy groups enter in deliberate waves instead of appearing all at once.
      for (const [index, wave] of config.waves.entries()) {
        if (route.wavesSpawned.has(index) || player.x < wave.x) continue;
        route.wavesSpawned.add(index);
        spawnEnemies(world, wave.x + 46, wave.kind, wave.count, wave.scale || 1);
        world.shake = 0.14;
        showBanner(wave.banner, 3);
      }

      const final = config.final;
      if (!route.guardian && player.x >= final.trigger) {
        const enemy = new K8.Enemy(final.kind, final.x, 1, 1, true);
        enemy.routeEnemy = true;
        enemy.maxHp = final.hp;
        enemy.hp = final.hp;
        enemy.damage = final.damage;
        enemy.speed = final.speed;
        route.guardian = enemy;
        world.enemies.push(enemy);
        world.shake = 0.42;
        audio?.play('bossSpawn');
        showBanner(final.banner, 5);
      }
      if (route.guardian && route.guardian.hp <= 0 && !route.reward) {
        route.reward = { x: route.guardian.x, collected: false };
        world.spawnParticles(route.reward.x, ground - 18, config.accent, 24, 120);
        showBanner(final.rewardBanner, 5);
      }
      if (route.reward && !route.reward.collected && Math.abs(player.x - route.reward.x) < 15) {
        route.reward.collected = true;
        route.exitUnlocked = true;
        world.spawnParticles(route.reward.x, ground - 18, '#f4d27a', 12, 72);
        audio?.play('victory');
        showBanner(final.exitBanner, 4);
      }

      if (route.exitUnlocked && player.x >= config.worldWidth - 105) {
        route.complete = true;
        showBanner(config.completeBanner, 3.5);
      }
      player.x = Math.min(player.x, config.worldWidth - 70);
      return false;
    }

    function drawBackdrop(ctx, world, tick) {
      const W = K8.CONFIG.WIDTH;
      const H = K8.CONFIG.GROUND_Y;
      const canvasHeight = K8.CONFIG.HEIGHT;
      ctx.fillStyle = config.sky;
      ctx.fillRect(0, 0, W, canvasHeight);
      if (!backdrop.naturalWidth || !backdrop.naturalHeight) {
        world.renderBackground(ctx, world.tick || 0);
        return;
      }
      const sourceWidth = Math.round(backdrop.naturalWidth * 0.60);
      const sourceHeight = Math.min(backdrop.naturalHeight,
        Math.round(sourceWidth * H / W));
      const sourceY = Math.max(0, Math.min(backdrop.naturalHeight - sourceHeight,
        Math.round(backdrop.naturalHeight * (config.backdropY || 0.19))));
      const maxCamera = Math.max(1, world.width - W);
      const progress = Math.max(0, Math.min(1, world.cameraX / maxCamera));
      const sourceX = Math.round((backdrop.naturalWidth - sourceWidth) * progress);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(backdrop, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, W, H);
      const reflectionHeight = canvasHeight - H;
      if (config.waterReflection) {
        const reflectionSourceHeight = Math.min(backdrop.naturalHeight,
          Math.round(sourceWidth * reflectionHeight / W));
        const reflectionSourceY = backdrop.naturalHeight - reflectionSourceHeight;
        ctx.drawImage(backdrop, sourceX, reflectionSourceY, sourceWidth, reflectionSourceHeight,
          0, H, W, reflectionHeight);
      } else {
        // Keep the area below ground opaque. Forest and village art has no
        // matching waterline, so reflecting its bottom edge produced stray
        // trees and fragments from the panorama under the playable floor.
        const underground = ctx.createLinearGradient(0, H, 0, canvasHeight);
        underground.addColorStop(0, config.materials.default.shadow);
        underground.addColorStop(0.24, config.materials.default.body);
        underground.addColorStop(1, '#15151d');
        ctx.fillStyle = underground;
        ctx.fillRect(0, H, W, reflectionHeight);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, H, W, reflectionHeight);
        ctx.clip();
        const baseColors = [config.materials.default.shadow, config.materials.default.body, config.materials.stone?.shadow || config.materials.default.shadow];
        const rowHeight = 9;
        for (let row = 0; row < Math.ceil(reflectionHeight / rowHeight); row++) {
          const y = H + row * rowHeight;
          const offset = row % 2 ? 12 : 0;
          for (let x = -28 + offset; x < W; x += 28) {
            const seed = Math.abs((Math.floor((x + world.cameraX * 0.18) / 13) * 17 + row * 23) % 11);
            ctx.globalAlpha = 0.2 + seed * 0.018;
            ctx.fillStyle = baseColors[seed % baseColors.length];
            ctx.fillRect(x, y + (seed % 3), 17 + seed % 9, 5 + seed % 4);
            ctx.fillStyle = '#d4b28a';
            ctx.globalAlpha = 0.07;
            ctx.fillRect(x + 2, y + 1 + seed % 2, 5 + seed % 6, 1);
          }
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }
      ctx.restore();
      ctx.fillStyle = config.atmosphere;
      ctx.fillRect(0, 0, W, H);
      if (config.waterReflection) {
        const underwater = ctx.createLinearGradient(0, H, 0, canvasHeight);
        underwater.addColorStop(0, 'rgba(9, 42, 52, 0.45)');
        underwater.addColorStop(1, 'rgba(3, 15, 25, 0.75)');
        ctx.fillStyle = underwater;
        ctx.fillRect(0, H, W, reflectionHeight);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, H, W, reflectionHeight);
        ctx.clip();
        for (let i = 0; i < 24; i++) {
          const x = ((i * 61 + tick * (8 + i % 3 * 3) - world.cameraX * 0.18) % (W + 80) + W + 80) % (W + 80) - 40;
          const y = H + 10 + ((i * 17 + Math.sin(tick * 1.7 + i) * 5) % Math.max(1, reflectionHeight - 16));
          ctx.globalAlpha = 0.08 + (Math.sin(tick * 2 + i) + 1) * 0.035;
          ctx.fillStyle = i % 3 === 0 ? '#8fe1d9' : '#4d9eab';
          ctx.fillRect(x, y, 20 + i % 4 * 7, 1 + i % 2);
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }
      if (config.fog) {
        const fog = ctx.createLinearGradient(0, H - 65, 0, H);
        fog.addColorStop(0, 'rgba(0,0,0,0)');
        fog.addColorStop(1, config.fog);
        ctx.fillStyle = fog;
        ctx.fillRect(0, H - 65, W, 65);
      }
    }

    function drawBackground({ ctx, world, player, tick }) {
      drawBackdrop(ctx, world, tick);
      world.renderStructures(ctx, tick);
      world.renderEntitiesAndEffects(ctx, tick);
    }

    function drawPlatform(ctx, x, y, width, type, timer, tick) {
      const palette = config.materials[type] || config.materials.default;
      if (obstacleArt?.naturalWidth && config.swampSprites && ['floating', 'stone'].includes(type)) {
        const variants = type === 'floating'
          ? [[126, 738, 190, 132], [278, 662, 260, 176], [538, 733, 182, 133]]
          : [[115, 790, 202, 92], [345, 789, 206, 94], [492, 793, 190, 88]];
        const [sx, sy, sw, sh] = variants[Math.abs(Math.floor(x / 17)) % variants.length];
        const height = Math.max(type === 'floating' ? 25 : 19, width * sh / sw);
        const bounce = type === 'floating' ? Math.sin(tick * 2 + (x + width / 2) * 0.08) * 1.5 : 0;
        ctx.drawImage(obstacleArt, sx, sy, sw, sh,
          x - 4, y - height + bounce, width + 8, height);
        if (timer !== undefined && timer < 0.28 && Math.floor(tick * 14) % 2 === 0) {
          ctx.fillStyle = 'rgba(255,213,110,0.7)';
          ctx.fillRect(x - width / 2, y - 2, width, 2);
        }
        return;
      }
      const collapsing = timer !== undefined;
      const shake = collapsing && timer < 0.7 ? Math.sin(tick * 39) * Math.min(2.5, (0.7 - timer) * 5) : 0;
      x = Math.round(x + shake);
      const flashing = collapsing && timer < 0.3 && Math.floor(tick * 15) % 2 === 0;
      const wood = ['floating', 'reed', 'roof', 'plank', 'branch', 'timber'].includes(type);
      ctx.fillStyle = palette.shadow;
      ctx.fillRect(x - 4, y + 1, width + 8, 10);
      ctx.fillStyle = flashing ? '#f5d46c' : palette.body;
      ctx.fillRect(x, y + 4, width, 6);
      if (wood) {
        ctx.fillStyle = palette.detail;
        ctx.fillRect(x - 2, y + 2, width + 4, 3);
        ctx.fillStyle = palette.top;
        ctx.fillRect(x, y, width, 4);
        for (let px = x + 2; px < x + width - 2; px += 8) {
          ctx.fillStyle = palette.body;
          ctx.fillRect(px, y + 1, 1, 3);
          ctx.fillStyle = palette.detail;
          ctx.fillRect(px + 2, y + 5, 3, 1);
        }
        ctx.fillStyle = '#ead092';
        ctx.fillRect(x + 3, y + 1, 2, 1);
        ctx.fillRect(x + width - 5, y + 1, 2, 1);
        if (width > 34) {
          ctx.fillStyle = palette.shadow;
          ctx.fillRect(x + 5, y + 10, 3, 6);
          ctx.fillRect(x + width - 8, y + 10, 3, 6);
        }
      } else {
        ctx.fillStyle = palette.top;
        ctx.fillRect(x - 2, y + 1, width + 4, 4);
        ctx.fillStyle = palette.detail;
        ctx.fillRect(x + 2, y + 1, Math.max(2, width - 4), 1);
        for (let px = x + 3; px < x + width - 2; px += 9) {
          ctx.fillStyle = palette.body;
          ctx.fillRect(px, y + 6, 5, 2);
          ctx.fillStyle = palette.detail;
          ctx.fillRect(px + 1, y + 5, 2, 1);
        }
        if (width > 34) {
          ctx.fillStyle = palette.shadow;
          ctx.fillRect(x + 5, y + 10, 4, 7);
          ctx.fillRect(x + width - 9, y + 10, 4, 7);
        }
      }
      if (collapsing) {
        ctx.fillStyle = timer < 0.3 ? '#fff1a8' : '#251f1e';
        ctx.fillRect(x + Math.floor(width * 0.32), y + 4, 2, 4);
        ctx.fillRect(x + Math.floor(width * 0.67), y + 3, 2, 5);
      }
    }

    function drawGate(ctx, sx, gate, ground) {
      const open = gate.progress >= gate.levers.length;
      const half = gate.width / 2;
      const top = ground - gate.height;
      if (obstacleArt?.naturalWidth && config.swampSprites) {
        const artW = 118;
        const artH = 104;
        ctx.drawImage(obstacleArt, 20, 0, 690, 515, sx - artW / 2, ground - artH, artW, artH);
        if (open) {
          const doorX = sx - 19;
          const doorY = ground - 56;
          ctx.fillStyle = '#10292c';
          ctx.fillRect(doorX, doorY, 38, 50);
          ctx.fillStyle = '#40717a';
          ctx.fillRect(doorX + 3, doorY + 3, 32, 2);
          const lift = Math.round(58 * gate.openTime);
          ctx.drawImage(obstacleArt, 270, 225, 265, 278, sx - 22, doorY - lift, 44, 54);
        }
        ctx.fillStyle = '#221d1a';
        ctx.fillRect(sx - 28, ground - artH - 17, 56, 13);
        ctx.strokeStyle = config.accent;
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - 28, ground - artH - 17, 56, 13);
        ctx.fillStyle = '#fff0c7';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(open ? 'ABERTO' : `E · ${Math.min(gate.progress + 1, gate.levers.length)}/${gate.levers.length}`, sx, ground - artH - 8);
        return;
      }
      const postW = 10;
      ctx.fillStyle = config.materials.default.shadow;
      ctx.fillRect(sx - half - postW - 4, top - 4, postW + 3, gate.height + 9);
      ctx.fillRect(sx + half + 1, top - 4, postW + 3, gate.height + 9);
      ctx.fillStyle = config.materials.default.body;
      ctx.fillRect(sx - half - postW, top - 2, postW, gate.height + 5);
      ctx.fillRect(sx + half + 2, top - 2, postW, gate.height + 5);
      ctx.fillStyle = config.materials.default.top;
      ctx.fillRect(sx - half - postW - 2, top - 6, gate.width + postW * 2 + 4, 7);
      ctx.fillStyle = config.materials.default.detail;
      ctx.fillRect(sx - half - postW, top - 5, gate.width + postW * 2, 2);
      for (let py = top + 5; py < ground - 4; py += 10) {
        ctx.fillStyle = config.materials.default.detail;
        ctx.fillRect(sx - half - postW + 2, py, 5, 1);
        ctx.fillRect(sx + half + 4, py + 3, 4, 1);
      }
      // A small sign makes the gate's puzzle objective readable before contact.
      ctx.fillStyle = '#241e20';
      ctx.fillRect(sx - 27, top - 23, 54, 13);
      ctx.strokeStyle = config.accent;
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 27, top - 23, 54, 13);
      ctx.fillStyle = '#fff0c7';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(open ? 'ABERTO' : `E · ${Math.min(gate.progress + 1, gate.levers.length)}/${gate.levers.length}`, sx, top - 14);
      if (open) {
        const lift = Math.round(gate.height * gate.openTime);
        ctx.fillStyle = config.materials.default.body;
        ctx.fillRect(sx - half, top - lift, gate.width, 5);
        ctx.fillStyle = config.materials.default.detail;
        for (let x = sx - half + 5; x < sx + half; x += 12) ctx.fillRect(x, top - lift + 1, 3, 3);
        return;
      }
      ctx.fillStyle = config.gateColor;
      ctx.fillRect(sx - half, top + 2, gate.width, gate.height - 2);
      ctx.fillStyle = config.materials.default.shadow;
      ctx.fillRect(sx - half + 3, top + 2, 3, gate.height - 3);
      for (let x = sx - half + 9; x < sx + half - 3; x += 9) {
        ctx.fillStyle = config.materials.default.top;
        ctx.fillRect(x, top + 4, 3, gate.height - 6);
        ctx.fillStyle = config.materials.default.shadow;
        ctx.fillRect(x + 3, top + 4, 1, gate.height - 6);
      }
      ctx.fillStyle = config.materials.default.detail;
      ctx.fillRect(sx - half, top + 4, gate.width, 3);
      ctx.fillRect(sx - half, ground - 9, gate.width, 4);
      ctx.fillStyle = config.accent;
      ctx.fillRect(sx - 3, top + 15, 6, 9);
      ctx.fillRect(sx - 5, top + 18, 10, 3);
    }

    function drawForeground({ ctx, world, tick }) {
      const road = world.road;
      const ground = K8.CONFIG.GROUND_Y;
      const screen = x => Math.round(x - world.cameraX);
      const onscreen = x => x >= -80 && x <= K8.CONFIG.WIDTH + 80;
      ctx.save();

      // Cut visible chasms into the otherwise continuous ground strip. Their
      // rocky rims and moving water make every jump's takeoff and landing clear.
      for (const gap of config.gaps) {
        const left = screen(gap.left);
        const right = screen(gap.right);
        const width = right - left;
        if (!onscreen(left + width / 2)) continue;
        const pitTop = ground - 2;
        const pitBottom = Math.min(K8.CONFIG.HEIGHT + 20, ground + 95);
        const style = config.gapStyle || 'cliff';
        const colors = style === 'water'
          ? ['#142d38', '#205768', '#45a5aa']
          : style === 'roots'
            ? ['#171725', '#342c3d', '#574052']
            : style === 'ruins'
              ? ['#211d22', '#443337', '#765142']
              : ['#201f27', '#3c3c48', '#77716b'];
        const gradient = ctx.createLinearGradient(0, pitTop, 0, pitBottom);
        gradient.addColorStop(0, colors[0]);
        gradient.addColorStop(0.68, colors[1]);
        gradient.addColorStop(1, colors[2]);
        ctx.fillStyle = gradient;
        ctx.fillRect(left, pitTop, width, pitBottom - pitTop);
        for (let side = 0; side < 2; side++) {
          const edge = side ? right - 13 : left;
          ctx.fillStyle = config.materials.stone?.shadow || '#27252b';
          ctx.fillRect(edge, pitTop, 13, pitBottom - pitTop);
          for (let py = pitTop + 7; py < pitBottom - 3; py += 13) {
            const inset = ((py / 13) | 0) % 2 ? 2 : 0;
            ctx.fillStyle = config.materials.stone?.body || '#695450';
            ctx.fillRect(edge + inset, py, 10 - inset, 8);
            ctx.fillStyle = config.materials.stone?.top || '#9b8065';
            ctx.fillRect(edge + inset + 1, py, 7 - inset, 2);
            ctx.fillStyle = config.materials.stone?.detail || '#c6a27a';
            ctx.fillRect(edge + inset + 2, py + 3, 2, 1);
          }
        }
        ctx.fillStyle = config.materials.stone?.top || '#a28d72';
        ctx.fillRect(left - 3, pitTop, 16, 4);
        ctx.fillRect(right - 13, pitTop, 16, 4);
        ctx.fillStyle = config.materials.stone?.detail || '#d2b68a';
        ctx.fillRect(left + 2, pitTop - 1, 6, 2);
        ctx.fillRect(right - 9, pitTop - 1, 6, 2);
        if (style === 'water') {
          const waterY = ground + (config.swampSprites ? 20 : 34) + Math.sin(tick * 2.4 + gap.left) * 2;
          const waterLeft = left + (config.swampSprites ? 5 : 13);
          const waterWidth = Math.max(0, width - (config.swampSprites ? 10 : 26));
          const pool = ctx.createLinearGradient(0, waterY, 0, pitBottom);
          pool.addColorStop(0, config.swampSprites ? '#397783' : '#247b89');
          pool.addColorStop(0.18, config.swampSprites ? '#1e5261' : '#205768');
          pool.addColorStop(1, config.swampSprites ? '#102d3a' : '#45a5aa');
          ctx.fillStyle = pool;
          ctx.fillRect(waterLeft, waterY, waterWidth, pitBottom - waterY);
          if (config.swampSprites) {
            // A broken, irregular waterline prevents the pit from reading as a flat blue panel.
            ctx.fillStyle = '#9adbd0';
            for (let n = 0; n < Math.ceil(waterWidth / 13); n++) {
              const wx = waterLeft + n * 13;
              const ripple = Math.sin(tick * 3.2 + n * 1.7 + gap.left * 0.01) * 2;
              ctx.globalAlpha = 0.55 + (Math.sin(tick * 2 + n) + 1) * 0.12;
              ctx.fillRect(wx + ripple, waterY + 1 + (n % 3), 7 + n % 4 * 2, 1);
              if (n % 2 === 0) {
                ctx.fillStyle = '#4da2a5';
                ctx.fillRect(wx + 3 - ripple, waterY + 10 + (n % 4) * 3, 8, 1);
                ctx.fillStyle = '#9adbd0';
              }
            }
            ctx.globalAlpha = 1;
          } else {
            ctx.fillStyle = '#7be0dc';
            for (let wx = left + 18; wx < right - 18; wx += 25) {
              const shift = Math.sin(tick * 3 + wx * 0.07) * 3;
              ctx.fillRect(wx + shift, waterY + 4 + (wx % 3) * 2, 11, 2);
              ctx.fillRect(wx + 6 - shift, waterY + 15 + (wx % 5), 5, 1);
            }
          }
        } else if (style === 'roots') {
          ctx.strokeStyle = '#8e5d55';
          ctx.lineWidth = 3;
          for (let root = 0; root < 4; root++) {
            const rx = left + 18 + ((root * 43 + gap.left) % Math.max(1, width - 36));
            ctx.beginPath();
            ctx.moveTo(rx, pitTop + 2);
            ctx.quadraticCurveTo(rx + Math.sin(tick + root) * 8, pitTop + 35, rx - 6, pitTop + 58);
            ctx.stroke();
          }
        }
        if (obstacleArt?.naturalWidth && config.swampSprites) {
          const bridgeSource = { x: 836, y: 183, w: 676, h: 265 };
          const bridgeWidth = width + 28;
          const bridgeHeight = bridgeWidth * bridgeSource.h / bridgeSource.w;
          ctx.drawImage(obstacleArt, bridgeSource.x, bridgeSource.y, bridgeSource.w, bridgeSource.h,
            left - 14, ground - bridgeHeight * 0.43, bridgeWidth, bridgeHeight);
        }
        // Chevron marks are a clear jump cue on both lips of the gap.
        ctx.fillStyle = config.accent;
        for (let n = 0; n < 2; n++) {
          const ax = left - 20 - n * 10;
          ctx.fillRect(ax, ground - 13, 7, 2);
          ctx.fillRect(ax + 5, ground - 16, 2, 3);
          ctx.fillRect(ax + 5, ground - 11, 2, 3);
        }
      }

      for (const [index, platform] of config.platforms.entries()) {
        const bounds = platformBounds(platform);
        const left = screen(bounds.left);
        const width = bounds.width;
        if (!onscreen(left + width / 2) || road.collapsed.has(index)) continue;
        const y = ground - platformHeight(platform, road);
        drawPlatform(ctx, left, y, width, platform.type || 'default', road.collapseTimers.get(index), tick);
      }

      for (const gust of config.gusts || []) {
        const left = screen(gust.left);
        const width = gust.right - gust.left;
        if (!onscreen(left + width / 2)) continue;
        ctx.fillStyle = 'rgba(209,224,234,0.52)';
        for (let x = left + 4; x < left + width - 8; x += 28) {
          const y = ground - 54 + ((Math.floor(tick * 8 + x) % 3) * 7);
          const direction = Math.sign(gust.push);
          ctx.fillRect(x, y, 13, 1);
          ctx.fillRect(x + (direction > 0 ? 10 : 0), y - 2, 1, 2);
          ctx.fillRect(x + (direction > 0 ? 10 : 0), y + 1, 1, 2);
        }
      }

      for (const hazard of road.hazards) {
        const left = screen(hazard.left);
        const width = hazard.right - hazard.left;
        if (!onscreen(left + width / 2)) continue;
        const phase = (road.elapsed + (hazard.phase || 0)) % hazard.period;
        const active = phase < hazard.activeFor;
        const warning = phase >= hazard.period - 0.8;
        const top = ground - (hazard.reach || 24);
        ctx.fillStyle = active ? hazard.activeColor || config.hazard : warning ? hazard.warningColor || '#e3c16e' : config.hazardMuted;
        ctx.globalAlpha = active ? 0.9 : warning ? 0.72 + (Math.sin(tick * 13) + 1) * 0.12 : 0.52;
        ctx.fillRect(left, ground - 4, width, 4);
        ctx.fillRect(left, top + 4, width, 2);
        if (active) {
          ctx.fillStyle = hazard.coreColor || '#fff0a6';
          for (let i = 0; i < width; i += 14) {
            const flicker = Math.sin(tick * 16 + i) * 3;
            ctx.fillRect(left + i + 3, top - 5 - flicker, 4, 8 + i % 4 * 2);
            ctx.fillRect(left + i + 1, top + 1, 8, 2);
          }
        } else if (warning) {
          ctx.fillStyle = '#fff0a5';
          ctx.fillRect(left + Math.floor(width / 2) - 4, top - 7, 8, 7);
          ctx.fillStyle = '#3b2823';
          ctx.fillRect(left + Math.floor(width / 2) - 1, top - 5, 2, 3);
          ctx.fillRect(left + Math.floor(width / 2) - 1, top - 1, 2, 1);
        }
        ctx.globalAlpha = 1;
        const signX = left - 17;
        ctx.fillStyle = config.materials.default.shadow;
        ctx.fillRect(signX, ground - 30, 3, 29);
        ctx.fillStyle = warning || active ? '#b94e3d' : config.materials.default.body;
        ctx.fillRect(signX - 5, ground - 42, 14, 12);
        ctx.fillStyle = '#fff0c7';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', signX + 2, ground - 33);
      }

      for (const gate of road.gates) {
        const sx = screen(gate.x);
        if (onscreen(sx)) drawGate(ctx, sx, gate, ground);
        for (const [index, lever] of gate.levers.entries()) {
          const lx = screen(lever.x);
          if (!onscreen(lx)) continue;
          const active = index < gate.progress;
          const current = index === gate.progress && gate.progress < gate.levers.length;
          const pulse = 0.65 + (Math.sin(tick * 5 + index) + 1) * 0.14;
          ctx.fillStyle = config.materials.stone?.shadow || '#29252a';
          ctx.fillRect(lx - 13, ground - 10, 26, 11);
          ctx.fillStyle = config.materials.stone?.body || '#6b5b50';
          ctx.fillRect(lx - 11, ground - 11, 22, 7);
          ctx.fillStyle = config.materials.stone?.top || '#b8a27d';
          ctx.fillRect(lx - 12, ground - 14, 24, 4);
          ctx.fillStyle = current ? config.accent : active ? '#83d59c' : config.materials.default.shadow;
          ctx.globalAlpha = current ? pulse : 1;
          ctx.fillRect(lx - 3, ground - 29 - (current ? Math.sin(tick * 4) * 2 : 0), 6, 15);
          ctx.fillRect(lx - 7, ground - 33 - (current ? Math.sin(tick * 4) * 2 : 0), 14, 7);
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#fff1ce';
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(['I', 'II', 'III'][index], lx, ground - 40);
          if (current) {
            ctx.fillStyle = 'rgba(255,223,133,0.28)';
            ctx.fillRect(lx - 19, ground - 47, 38, 2);
          }
        }
      }

      for (const [index, point] of road.checkpoints.entries()) {
        const sx = screen(point.x);
        if (!onscreen(sx)) continue;
        if (obstacleArt?.naturalWidth && config.swampSprites) {
          const flameOffset = Math.sin(tick * 9 + index) * 1.8;
          ctx.save();
          ctx.globalAlpha = index <= road.checkpointIndex ? 1 : 0.78;
          ctx.drawImage(obstacleArt, 1000, 530, 360, 490, sx - 21, ground - 57 - flameOffset, 42, 57 + flameOffset);
          ctx.restore();
          ctx.fillStyle = index <= road.checkpointIndex ? 'rgba(255,151,54,0.23)' : 'rgba(255,151,54,0.1)';
          ctx.beginPath();
          ctx.arc(sx, ground - 27, 25 + Math.sin(tick * 5 + index) * 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (checkpointArt.naturalWidth) ctx.drawImage(checkpointArt, sx - 15, ground - 30, 30, 31);
        ctx.fillStyle = '#392a22';
        ctx.fillRect(sx - 18, ground - 5, 36, 5);
        ctx.fillStyle = '#886244';
        ctx.fillRect(sx - 15, ground - 8, 30, 4);
        ctx.fillStyle = '#e89b48';
        ctx.fillRect(sx - 2, ground - 25, 4, 15);
        const flame = Math.sin(tick * 8 + index) * 2;
        ctx.fillStyle = index <= road.checkpointIndex ? '#ffd475' : '#ba6540';
        ctx.fillRect(sx - 4, ground - 26 - flame, 8, 9 + flame);
        ctx.fillStyle = '#fff0a5';
        ctx.fillRect(sx - 1, ground - 23 - flame, 3, 6);
        if (index <= road.checkpointIndex) {
          ctx.fillStyle = 'rgba(255,164,70,0.18)';
          ctx.fillRect(sx - 20, ground - 36, 40, 30);
        }
        if (index <= road.checkpointIndex) {
          ctx.fillStyle = config.accent;
          ctx.fillRect(sx - 2, ground - 18, 4, 5);
        }
      }

      const finalX = screen(config.final.x);
      if (onscreen(finalX)) {
        ctx.fillStyle = config.materials.default.shadow;
        ctx.fillRect(finalX - 18, ground - 6, 36, 7);
        ctx.fillStyle = config.materials.default.body;
        ctx.fillRect(finalX - 12, ground - 35, 24, 30);
        ctx.fillStyle = config.materials.default.top;
        ctx.fillRect(finalX - 17, ground - 39, 34, 7);
        ctx.fillStyle = config.accent;
        ctx.fillRect(finalX - 4, ground - 58, 8, 18);
        ctx.fillRect(finalX - 12, ground - 53, 24, 8);
        ctx.fillStyle = '#fff0bd';
        ctx.fillRect(finalX - 2, ground - 55, 4, 4);
        ctx.fillStyle = '#e69b57';
        ctx.fillRect(finalX - 2, ground - 35, 4, 25);
        const glow = 0.4 + (Math.sin(tick * 4) + 1) * 0.08;
        ctx.globalAlpha = glow;
        ctx.fillStyle = config.accent;
        ctx.fillRect(finalX - 20, ground - 65, 40, 2);
        ctx.globalAlpha = 1;
      }
      if (road.reward && !road.reward.collected) {
        const x = screen(road.reward.x);
        if (onscreen(x)) {
          ctx.fillStyle = '#57402a';
          ctx.fillRect(x - 4, ground - 11, 8, 8);
          ctx.fillStyle = '#f5d679';
          ctx.fillRect(x - 3, ground - 16, 6, 8);
          ctx.fillStyle = '#fff3c4';
          ctx.fillRect(x - 1, ground - 15, 2, 6);
        }
      }

      const exitX = screen(config.worldWidth - 90);
      if (onscreen(exitX)) {
        ctx.fillStyle = config.materials.default.shadow;
        ctx.fillRect(exitX, ground - 42, 5, 43);
        ctx.fillStyle = road.exitUnlocked ? config.accent : config.hazardMuted;
        ctx.fillRect(exitX + 5, ground - 41, 28, 16);
        ctx.fillStyle = '#f7e9ca';
        ctx.fillRect(exitX + 10, ground - 36, 17, 2);
        ctx.fillRect(exitX + 10, ground - 31, 12, 2);
      }
      ctx.restore();
    }

    return {
      standalone: true,
      worldWidth: config.worldWidth,
      playerVisualScale: 1.2,
      showNarrative: false,
      heroDialogue: false,
      showBase: false,
      advanceTime: false,
      mapDetail: config.mapDetail,
      nextRegion: config.nextRegion,
      enter,
      getPlatformFloor,
      getInteractionPrompt,
      afterPlayerUpdate: update,
      renderWorld: drawBackground,
      renderForeground: drawForeground,
      retryEntry: ({ world }) => world.road?.checkpointIndex ?? -1,
      isComplete: ({ world }) => Boolean(world.road?.complete),
    };
  }

  K8.Scenarios.makeExpedition = makeExpedition;
})();
