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
    const structureArt = config.structures ? new Image() : null;
    if (structureArt) structureArt.src = config.structures.source;
    const climbArt = config.climbScenery ? new Image() : null;
    if (climbArt) climbArt.src = config.climbScenery.source;
    const branchArt = config.climbScenery?.branch ? new Image() : null;
    if (branchArt) branchArt.src = config.climbScenery.branch;
    const ledgeArt = config.climbScenery?.ledges ? new Image() : null;
    if (ledgeArt) ledgeArt.src = config.climbScenery.ledges;

    function drawStructure(ctx, name, x, y, width, anchor = 1, renderHeight) {
      const rect = config.structures?.[name];
      if (!structureArt?.naturalWidth || !rect) return false;
      const height = renderHeight ?? Math.round(width * rect[3] / rect[2]);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(structureArt, ...rect, Math.round(x - width / 2),
        Math.round(y - height * anchor), width, height);
      ctx.restore();
      return true;
    }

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

    function constrainEnemyX({ previousX, nextX }) {
      let closestX = nextX;
      for (const { left, right } of config.gaps) {
        // Keep a little space between the enemy's feet and the bank edge.
        if (nextX > previousX && previousX <= left && closestX > left - 3) {
          closestX = Math.max(previousX, left - 3);
        } else if (nextX < previousX && previousX >= right && closestX < right + 3) {
          closestX = Math.min(previousX, right + 3);
        }
      }
      return closestX;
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
              gate.openTime = config.walkThroughGates ? 0 : 0.7;
              audio?.play('build');
              if (gate.progress < gate.levers.length) {
                showBanner('MECANISMO ATIVADO · ACIONE O PRÓXIMO', 3.5);
              } else if (!config.walkThroughGates) {
                showBanner(gate.openBanner, 3.5);
              }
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
        const raising = gate.progress >= gate.levers.length;
        if (raising) {
          const wasOpen = gate.openTime === 1;
          gate.openTime = Math.min(1, gate.openTime + dt / 0.7);
          if (!config.walkThroughGates || gate.openTime === 1) {
            if (config.walkThroughGates && !wasOpen) showBanner(gate.openBanner, 3.5);
            continue;
          }
        }
        const half = gate.width / 2;
        const left = gate.x - half - 9;
        const right = gate.x + half + 9;
        const crossesGate = config.walkThroughGates &&
          ((previousX < left && player.x > right) || (previousX > right && player.x < left));
        if (crossesGate || (player.x >= left && player.x <= right)) {
          player.x = previousX <= gate.x ? gate.x - half - 10 : gate.x + half + 10;
          player.vx = 0;
          if (!raising && !gate.hinted) {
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
      for (const [index, vine] of (config.backdropVines || []).entries()) {
        const [vx, vy, vw, vh] = vine;
        if (vx + vw < sourceX || vx > sourceX + sourceWidth ||
            vy + vh < sourceY || vy > sourceY + sourceHeight) continue;
        const scaleX = W / sourceWidth, scaleY = H / sourceHeight;
        const x = (vx - sourceX) * scaleX, y = (vy - sourceY) * scaleY;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, Math.max(0, y), vw * scaleX, Math.min(y + vh * scaleY, H) - Math.max(0, y));
        ctx.clip();
        for (let row = 0; row < vh; row += 6) {
          const depth = row / vh;
          const shift = Math.sin(tick * 1.55 + index * 1.7 - depth * 2)
            * depth * depth * Math.min(1, (1 - depth) * 9) * 5;
          const stripHeight = Math.min(6, vh - row);
          const middle = Math.round(vw / 2);
          const bend = (middle + shift) * scaleX;
          const stripY = Math.round(y + row * scaleY);
          const drawHeight = Math.round(y + (row + stripHeight) * scaleY) - stripY;
          ctx.drawImage(backdrop, vx, vy + row, middle, stripHeight, x, stripY, bend, drawHeight);
          ctx.drawImage(backdrop, vx + middle, vy + row, vw - middle, stripHeight,
            x + bend, stripY, vw * scaleX - bend, drawHeight);
        }
        ctx.restore();
      }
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

    function drawClimbScenery(ctx, camera, ground) {
      if (!climbArt?.naturalWidth) return;
      const { tree, ridge } = config.climbScenery;
      const draw = (piece, x, width, height) => {
        if (x + width < 0 || x > K8.CONFIG.WIDTH) return;
        ctx.drawImage(climbArt, ...piece.rect, Math.round(x), ground + 1 - height, width, height);
      };
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      draw(tree, tree.x - camera - tree.width * tree.anchor, tree.width, tree.height);
      ctx.globalAlpha = 0.85;
      draw(ridge, ridge.x - camera - 161, 147, 79);
      draw(ridge, ridge.x - camera - 58, ridge.width, ridge.height);
      ctx.restore();
    }

    function drawBackground({ ctx, world, player, tick }) {
      drawBackdrop(ctx, world, tick);
      if (config.riverCrossings) {
        // Leave the animated water layer visible through the gaps in the terrain.
        ctx.save();
        ctx.beginPath();
        let left = 0;
        for (const gap of config.gaps) {
          const edge = Math.min(K8.CONFIG.WIDTH, Math.round(gap.left - world.cameraX));
          if (edge > left) ctx.rect(left, -32, edge - left, K8.CONFIG.HEIGHT + 64);
          left = Math.max(left, Math.round(gap.right - world.cameraX));
        }
        if (left < K8.CONFIG.WIDTH) ctx.rect(left, -32, K8.CONFIG.WIDTH - left, K8.CONFIG.HEIGHT + 64);
        ctx.clip();
        world.renderStructures(ctx, tick);
        ctx.restore();
      } else {
        world.renderStructures(ctx, tick);
      }
      drawClimbScenery(ctx, world.cameraX, K8.CONFIG.GROUND_Y);
      world.renderEntitiesAndEffects(ctx, tick);
    }

    function drawSwampMoss(ctx, x, y, seed, scale = 1) {
      if (!config.swampStructureTexture) return;
      const shade = ['#526b43', '#71824d', '#89945a'][Math.abs(seed) % 3];
      ctx.fillStyle = '#344a38';
      ctx.fillRect(x, y + scale, 4 * scale, scale);
      ctx.fillStyle = shade;
      ctx.fillRect(x + scale, y, 2 * scale, scale);
      ctx.fillRect(x + 2 * scale, y + scale, scale, scale);
    }

    function drawSwampPlatformWear(ctx, x, y, width, type, height) {
      if (!config.swampStructureTexture) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 3, y - height + 1, width + 6, height + 10);
      ctx.clip();
      if (['floating', 'reed', 'roof', 'plank', 'branch', 'timber'].includes(type)) {
        ctx.fillStyle = 'rgba(48,37,29,0.56)';
        for (let px = x + 7; px < x + width - 4; px += 13) {
          ctx.fillRect(px, y - height + 2, 1, Math.max(3, height - 3));
          ctx.fillStyle = 'rgba(217,177,111,0.42)';
          ctx.fillRect(px + 2, y - height + 3, 1, Math.max(2, height - 6));
          ctx.fillStyle = 'rgba(48,37,29,0.56)';
        }
        for (let px = x + 5; px < x + width - 5; px += 23) {
          ctx.fillStyle = '#3c332b';
          ctx.fillRect(px, y - height + 3, 2, 2);
          ctx.fillStyle = '#c7a46c';
          ctx.fillRect(px, y - height + 3, 1, 1);
        }
        for (let index = 0, px = x + 12; px < x + width - 10; px += 31, index++) {
          drawSwampMoss(ctx, px, y - 1, index + width, 1);
          if (index % 2 === 0) {
            ctx.fillStyle = '#526b43';
            ctx.fillRect(px + 1, y + 2, 2, 3);
            ctx.fillRect(px + 4, y + 1, 2, 4);
          }
        }
      } else {
        for (let index = 0, px = x + 6; px < x + width - 5; px += 19, index++) {
          const offset = index % 2 ? 3 : 0;
          ctx.fillStyle = 'rgba(39,39,39,0.72)';
          ctx.fillRect(px + offset, y - height + 4, 1, 4);
          ctx.fillRect(px + offset, y - height + 7, 4, 1);
          ctx.fillStyle = 'rgba(210,196,163,0.48)';
          ctx.fillRect(px + offset + 1, y - height + 5, 1, 2);
        }
        for (let index = 0, px = x + 4; px < x + width - 4; px += 27, index++) {
          drawSwampMoss(ctx, px, y - height + 1, index, 1);
          if (index % 2 === 0) drawSwampMoss(ctx, px + 8, y - height + 2, index + 1, 1);
        }
      }
      ctx.restore();
    }

    function drawSwampGateWear(ctx, sx, ground, half, height) {
      if (!config.swampStructureTexture) return;
      drawSwampMoss(ctx, sx - half - 8, ground - 8, 0, 2);
      drawSwampMoss(ctx, sx + half + 2, ground - 7, 1, 2);
      ctx.fillStyle = '#354039';
      ctx.fillRect(sx - half - 4, ground - height + 23, 2, 1);
      ctx.fillRect(sx + half + 2, ground - height + 34, 2, 1);
      ctx.fillStyle = '#a58e63';
      ctx.fillRect(sx - half - 3, ground - height + 23, 1, 1);
      ctx.fillRect(sx + half + 3, ground - height + 34, 1, 1);
    }

    function drawPlatform(ctx, x, y, width, type, timer, tick) {
      const palette = config.materials[type] || config.materials.default;
      const sprite = type === 'stone' && timer !== undefined ? 'cracked' : type;
      const shakeX = timer !== undefined && timer < 0.45 ? Math.round(Math.sin(tick * 36)) : 0;
      if (['floating', 'reed', 'stone'].includes(type) &&
          drawStructure(ctx, sprite, x + width / 2 + shakeX, y, width + 4, 0.13)) {
        if (timer !== undefined && timer < 0.28 && Math.floor(tick * 14) % 2 === 0) {
          ctx.fillStyle = 'rgba(255,213,110,0.7)';
          ctx.fillRect(x + 4, y, width - 8, 1);
        }
        return;
      }
      if (obstacleArt?.naturalWidth && config.swampSprites && ['floating', 'stone'].includes(type)) {
        const variants = type === 'floating'
          ? [[126, 738, 190, 132], [278, 662, 260, 176], [538, 733, 182, 133]]
          : [[115, 790, 202, 92], [345, 789, 206, 94], [492, 793, 190, 88]];
        const [sx, sy, sw, sh] = variants[Math.abs(Math.floor(x / 17)) % variants.length];
        const height = Math.max(type === 'floating' ? 25 : 19, width * sh / sw);
        const bounce = type === 'floating' ? Math.sin(tick * 2 + (x + width / 2) * 0.08) * 1.5 : 0;
        ctx.drawImage(obstacleArt, sx, sy, sw, sh,
          x - 4, y - height + bounce, width + 8, height);
        drawSwampPlatformWear(ctx, x - 4, y + bounce, width + 8, type, height);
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
      drawSwampPlatformWear(ctx, x, y + 17, width, type, 17);
      if (collapsing) {
        ctx.fillStyle = timer < 0.3 ? '#fff1a8' : '#251f1e';
        ctx.fillRect(x + Math.floor(width * 0.32), y + 4, 2, 4);
        ctx.fillRect(x + Math.floor(width * 0.67), y + 3, 2, 5);
      }
    }

    function texturedGateBounds(sx, ground) {
      const [, , , height] = config.structures.gate;
      const [doorX, , doorWidth] = config.structures.gateDoor;
      const scale = config.walkThroughGates ? 0.41 : 0.37;
      return {
        scale,
        x: Math.round(sx - (doorX + doorWidth / 2) * scale),
        y: Math.round(ground - height * scale),
      };
    }

    function drawGateOverlap({ ctx, world, player }) {
      if (!config.walkThroughGates || !structureArt?.naturalWidth || !world.road) return;
      const [ax, ay, , ah] = config.structures.gate;
      const [postWidth, postTop] = config.structures.gateDoor;
      for (const gate of world.road.gates) {
        if (gate.openTime < 1 || Math.abs(player.x - gate.x) > 45) continue;
        const { x, y, scale } = texturedGateBounds(Math.round(gate.x - world.cameraX), K8.CONFIG.GROUND_Y);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(structureArt, ax, ay + postTop, postWidth, ah - postTop,
          x, y + postTop * scale, postWidth * scale, (ah - postTop) * scale);
        ctx.restore();
      }
    }

    function drawTexturedGate(ctx, sx, ground, progress) {
      const [ax, ay, aw, ah] = config.structures.gate;
      const [dx, dy, dw, dh] = config.structures.gateDoor;
      const { x, y, scale } = texturedGateBounds(sx, ground);
      const strip = (u, v, w, h) => ctx.drawImage(structureArt, ax + u, ay + v, w, h,
        x + u * scale, y + v * scale, w * scale, h * scale);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (progress <= 0) {
        strip(0, 0, aw, ah);
      } else if (config.walkThroughGates) {
        // Draw the moving leaf behind the frame, recessed above the opening.
        const eased = progress * progress * (3 - 2 * progress);
        const lift = Math.round((dh - 10) * eased);
        const beamBottom = 77;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x + dx * scale, y + beamBottom * scale, dw * scale, (ah - beamBottom) * scale);
        ctx.clip();
        ctx.drawImage(structureArt, ax + dx, ay + dy, dw, dh,
          x + dx * scale, y + (dy - lift) * scale, dw * scale, dh * scale);
        ctx.restore();
        strip(0, 0, aw, dy);
        strip(0, dy, dx, ah - dy);
        strip(dx + dw, dy, aw - dx - dw, ah - dy);
      } else {
        strip(0, 0, aw, dy);
        strip(0, dy, dx, ah - dy);
        strip(dx + dw, dy, aw - dx - dw, ah - dy);
        const visible = Math.round(dh * (1 - progress));
        if (visible > 0) {
          ctx.drawImage(structureArt, ax + dx, ay + dy + dh - visible, dw, visible,
            x + dx * scale, y + dy * scale, dw * scale, visible * scale);
        }
      }
      ctx.restore();
      return ah * scale;
    }

    function drawGate(ctx, sx, gate, ground) {
      const open = gate.progress >= gate.levers.length;
      const half = gate.width / 2;
      const top = ground - gate.height;
      if (structureArt?.naturalWidth || (obstacleArt?.naturalWidth && config.swampSprites)) {
        const artW = 118;
        const artH = structureArt?.naturalWidth
          ? drawTexturedGate(ctx, sx, ground, open ? gate.openTime : 0)
          : 104;
        if (!structureArt?.naturalWidth) {
          ctx.drawImage(obstacleArt, 20, 0, 690, 515, sx - artW / 2, ground - artH, artW, artH);
          drawSwampGateWear(ctx, sx, ground, 28, artH);
        }
        if (open && !structureArt?.naturalWidth) {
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
        const label = open && config.walkThroughGates && gate.openTime < 1 ? 'ABRINDO' : open
          ? 'ABERTO' : `E · ${Math.min(gate.progress + 1, gate.levers.length)}/${gate.levers.length}`;
        ctx.fillText(label, sx, ground - artH - 8);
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
      drawSwampGateWear(ctx, sx, ground, half, gate.height);
    }

    function drawSwampBridge(ctx, left, ground, width, tick, worldX) {
      const textured = Boolean(structureArt?.naturalWidth);
      const art = textured ? structureArt : obstacleArt;
      const [sourceX, sourceY, sourceWidth, sourceHeight] = textured
        ? config.structures.bridge : [836, 183, 676, 265];
      const bridgeHeight = width * sourceHeight / sourceWidth;
      const top = ground - bridgeHeight * (textured ? 0.48 : 0.43);
      const ropeBottom = textured ? 90 : 97;
      const deckTop = textured ? 112 : 121;
      const angle = tick * 3.8 + worldX * 0.005;
      const firstPost = textured ? 0.18 : 33 / 222;
      const lastPost = textured ? 0.78 : 183 / 222;
      const amplitude = Math.min(3, width * 0.019);
      let stripStart = 0;
      let ropeSway = 0, deckSway = 0;

      function drawStrip(end) {
        const start = Math.round(stripStart * sourceWidth / width);
        const sw = Math.round(end * sourceWidth / width) - start;
        const dx = left + stripStart;
        const dw = end - stripStart;
        if (ropeSway === 0 && deckSway === 0) {
          ctx.drawImage(art, sourceX + start, sourceY, sw, sourceHeight,
            dx, top, dw, bridgeHeight);
          return;
        }
        const ropeHeight = ropeBottom * bridgeHeight / sourceHeight;
        const ropeEdge = ropeHeight + ropeSway;
        const deckEdge = deckTop * bridgeHeight / sourceHeight + deckSway;
        ctx.drawImage(art, sourceX + start, sourceY, sw, ropeBottom,
          dx, top + ropeSway, dw, ropeHeight);
        // Keep the rope and deck connected where their movement meets.
        ctx.drawImage(art, sourceX + start, sourceY + ropeBottom, sw, deckTop - ropeBottom,
          dx, top + ropeEdge, dw, deckEdge - ropeEdge);
        ctx.drawImage(art, sourceX + start, sourceY + deckTop, sw, sourceHeight - deckTop,
          dx, top + deckEdge, dw, bridgeHeight + deckSway - deckEdge);
      }

      for (let x = 1; x < width; x++) {
        const position = x / width;
        const span = Math.max(0, Math.min(1, (position - firstPost) / (lastPost - firstPost)));
        const flex = 2 * Math.min(span, 1 - span);
        const deckPhase = position < 0.5 ? 0 : Math.PI / 3;
        const nextDeck = Math.round(amplitude * flex * Math.sin(angle + deckPhase));
        const nextRope = Math.round(amplitude * 0.45 * Math.sin(Math.PI * span)
          * Math.sin(angle - Math.PI / 5));
        if (nextDeck === deckSway && nextRope === ropeSway) continue;
        drawStrip(x);
        stripStart = x;
        deckSway = nextDeck;
        ropeSway = nextRope;
      }
      drawStrip(width);
    }

    function crossingWaterY(ground, gap, tick) {
      return ground + 8 + Math.round(Math.sin(tick * 2.4 + gap.left * 0.03));
    }

    function drawRiverCrossing(ctx, left, right, ground, waterY, tick) {
      const width = right - left;
      for (const side of [-1, 1]) {
        const edge = side < 0 ? left : right;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(edge + side * 7, ground);
        ctx.lineTo(edge, ground);
        ctx.lineTo(edge - side * 2, ground + 7);
        ctx.lineTo(edge - side * 6, ground + 13);
        ctx.lineTo(edge - side * 9, waterY + 13);
        ctx.lineTo(edge + side * 8, waterY + 15);
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = '#40372d';
        ctx.fillRect(edge - 11, ground, 22, waterY - ground + 15);
        drawStructure(ctx, 'cracked', edge + side * 8, ground + 1, 49, 0.15, 23);
        ctx.fillStyle = 'rgba(16,48,57,0.54)';
        ctx.fillRect(edge - 11, waterY, 22, 15);
        ctx.restore();
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(left + 5, waterY - 1, width - 10, 19);
      ctx.clip();
      const tint = ctx.createLinearGradient(0, waterY - 1, 0, waterY + 18);
      tint.addColorStop(0, 'rgba(32,99,104,0.22)');
      tint.addColorStop(1, 'rgba(32,99,104,0)');
      ctx.fillStyle = tint;
      ctx.fillRect(left + 5, waterY - 1, width - 10, 19);
      for (let i = 0; i < width / 12; i++) {
        const x = left + ((i * 23 + Math.floor(tick * 15)) % width);
        ctx.fillStyle = i % 2 ? 'rgba(98,160,156,0.55)' : 'rgba(132,195,180,0.38)';
        ctx.fillRect(x, waterY + (i * 7) % 17, 4 + i % 5, 1);
      }
      ctx.restore();
    }

    function drawRiverPlatform(ctx, x, y, width, type, waterY, tick, fragile) {
      const name = type === 'floating' ? 'floating' : fragile ? 'cracked' : 'stone';
      const [sx, sy, sw, sh] = config.structures[name];
      const artWidth = width + 2;
      const top = y - 2;
      const bottom = waterY + 3;
      const artHeight = bottom - top;
      const capSource = Math.round(sh * (type === 'floating' ? 0.32 : 0.52));
      const capHeight = Math.round(capSource * artWidth / sw);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(structureArt, sx, sy, sw, capSource, x - 1, top, artWidth, capHeight);
      ctx.drawImage(structureArt, sx, sy + capSource, sw, sh - capSource,
        x - 1, top + capHeight, artWidth, artHeight - capHeight);
      const ripple = Math.round(Math.sin(tick * 3 + y) * 2);
      ctx.fillStyle = 'rgba(12,48,57,0.46)';
      ctx.fillRect(x + 2, waterY + 1, width - 4, 2);
      ctx.fillStyle = 'rgba(122,194,182,0.63)';
      ctx.fillRect(x - 3 + ripple, bottom - 1, 7, 1);
      ctx.fillRect(x + width - 6 - ripple, bottom, 8, 1);
      ctx.restore();
    }

    function drawClimbBranch(ctx, platform, x, y, width, ground, camera) {
      if (!branchArt?.naturalWidth) return false;
      const root = Math.round(platform.rootX - camera);
      const direction = root > x + width / 2 ? -1 : 1;
      const origin = direction === 1 ? x : x + width;
      const connector = Math.max(0, (origin - root) * direction);
      const sourceWidth = branchArt.naturalWidth;
      const sourceHeight = branchArt.naturalHeight;
      const shoulder = Math.round(sourceWidth * 0.30);
      const height = 14;
      const surfaceOffset = 4;
      const rise = Math.min(ground - y - 7, 12 + Math.round(connector * 0.05));
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(origin, y);
      ctx.scale(direction, 1);
      if (connector > 0) {
        for (let offset = 0; offset < connector; offset += 2) {
          const span = Math.min(2, connector - offset);
          const ratio = offset / connector;
          const sx = Math.floor(ratio * shoulder);
          const sw = Math.max(1, Math.ceil((offset + span) * shoulder / connector) - sx);
          const drop = Math.round(rise * (1 - ratio) ** 2);
          ctx.drawImage(branchArt, sx, 0, sw, sourceHeight,
            offset - connector, drop - surfaceOffset, span, height);
        }
      }
      ctx.drawImage(branchArt, shoulder, 0, sourceWidth - shoulder, sourceHeight,
        0, -surfaceOffset, width, height);
      ctx.restore();
      return true;
    }

    function drawClimbPlatform(ctx, platform, x, y, width, ground, camera) {
      if (!config.climbScenery) return false;
      if (platform.type === 'branch') return drawClimbBranch(ctx, platform, x, y, width, ground, camera);
      const height = ground - y + 1;
      if (height <= 0) return false;
      if (platform.type === 'reed') {
        return drawStructure(ctx, 'reed', x + width / 2, y, width, 0.1, Math.round(height / 0.9));
      }
      if (!['ridge', 'stone'].includes(platform.type)) return false;
      if (!ledgeArt?.naturalWidth) {
        return drawStructure(ctx, platform.collapse ? 'cracked' : 'stone',
          x + width / 2, y, width + 4, 0, height);
      }
      const cellWidth = ledgeArt.naturalWidth / 3;
      const variant = Math.floor(platform.left / 14) % 3;
      const spriteHeight = Math.round(height / 0.88);
      const landingOffset = spriteHeight - height;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(ledgeArt, variant * cellWidth, 0, cellWidth, ledgeArt.naturalHeight,
        x - 4, y - landingOffset, width + 8, spriteHeight);
      ctx.restore();
      return true;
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
        if (config.riverCrossings) {
          drawRiverCrossing(ctx, left, right, ground, crossingWaterY(ground, gap, tick), tick);
          continue;
        }
        const pitTop = ground - 2;
        const pitBottom = Math.min(K8.CONFIG.HEIGHT + 20, ground + 95);
        const style = config.gapStyle || 'cliff';
        const openCrossing = style === 'water' && gap.bridge === false;
        const bankBottom = openCrossing ? ground + 28 : pitBottom;
        const colors = style === 'water'
          ? ['#142d38', '#205768', '#45a5aa']
          : style === 'roots'
            ? ['#171725', '#342c3d', '#574052']
            : style === 'ruins'
              ? ['#211d22', '#443337', '#765142']
              : ['#201f27', '#3c3c48', '#77716b'];
        const gradient = ctx.createLinearGradient(0, pitTop, 0, pitBottom);
        gradient.addColorStop(0, colors[0]);
        gradient.addColorStop(openCrossing ? 0.18 : 0.68, colors[1]);
        gradient.addColorStop(openCrossing ? 0.55 : 1, openCrossing ? 'rgba(18,52,65,0)' : colors[2]);
        ctx.fillStyle = gradient;
        ctx.fillRect(left, pitTop, width, pitBottom - pitTop);
        for (let side = 0; side < 2; side++) {
          const edge = side ? right - 13 : left;
          if (structureArt?.naturalWidth) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(edge, pitTop, 13, bankBottom - pitTop);
            ctx.clip();
            ctx.fillStyle = '#34332e';
            ctx.fillRect(edge, pitTop, 13, bankBottom - pitTop);
            for (let row = 0, py = pitTop; py < bankBottom; row++, py += 10) {
              drawStructure(ctx, row % 2 ? 'stone' : 'cracked',
                edge + 6 + (side ? 1 : -1) * (row % 3), py, 31, 0.1);
            }
            ctx.restore();
            continue;
          }
          ctx.fillStyle = config.materials.stone?.shadow || '#27252b';
          ctx.fillRect(edge, pitTop, 13, pitBottom - pitTop);
          for (let row = 0, py = pitTop + 7; py < pitBottom - 3; py += 13, row++) {
            const inset = ((py / 13) | 0) % 2 ? 2 : 0;
            ctx.fillStyle = config.materials.stone?.body || '#695450';
            ctx.fillRect(edge + inset, py, 10 - inset, 8);
            ctx.fillStyle = config.materials.stone?.top || '#9b8065';
            ctx.fillRect(edge + inset + 1, py, 7 - inset, 2);
            ctx.fillStyle = config.materials.stone?.detail || '#c6a27a';
            ctx.fillRect(edge + inset + 2, py + 3, 2, 1);
            if (config.swampStructureTexture && row % 3 === side) {
              drawSwampMoss(ctx, edge + 2 + (row % 5), py + 6, row + side, 1);
            }
          }
        }
        ctx.fillStyle = config.materials.stone?.top || '#a28d72';
        ctx.fillRect(left - 3, pitTop, 16, 4);
        ctx.fillRect(right - 13, pitTop, 16, 4);
        ctx.fillStyle = config.materials.stone?.detail || '#d2b68a';
        ctx.fillRect(left + 2, pitTop - 1, 6, 2);
        ctx.fillRect(right - 9, pitTop - 1, 6, 2);
        if (style === 'water') {
          const surfaceOffset = openCrossing ? 8 : config.swampSprites ? 20 : 34;
          const waterY = ground + surfaceOffset + Math.sin(tick * 2.4 + gap.left) * 2;
          const waterLeft = left + (config.swampSprites ? 5 : 13);
          const waterWidth = Math.max(0, width - (config.swampSprites ? 10 : 26));
          const pool = ctx.createLinearGradient(0, waterY, 0, pitBottom);
          pool.addColorStop(0, config.swampSprites ? '#397783' : '#247b89');
          pool.addColorStop(0.18, config.swampSprites ? '#1e5261' : '#205768');
          pool.addColorStop(openCrossing ? 0.6 : 1, openCrossing ? 'rgba(18,52,65,0)' : config.swampSprites ? '#102d3a' : '#45a5aa');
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
        if (gap.bridge !== false && (structureArt?.naturalWidth || (obstacleArt?.naturalWidth && config.swampSprites))) {
          drawSwampBridge(ctx, left - 14, ground, width + 28, tick, gap.left);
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
        const center = bounds.left + width / 2;
        const river = config.riverCrossings && config.gaps.find(gap => gap.left < center && center < gap.right);
        if (river && structureArt?.naturalWidth && (platform.type === 'floating' || platform.type === 'stone')) {
          const collapse = road.collapseTimers.get(index);
          const shaking = collapse !== undefined && collapse < 0.45;
          const lip = left + (shaking ? Math.round(Math.sin(tick * 36)) : 0);
          drawRiverPlatform(ctx, lip, y, width, platform.type,
            crossingWaterY(ground, river, tick), tick, Boolean(platform.collapse));
          continue;
        }
        if (drawClimbPlatform(ctx, platform, left, y, width, ground, world.cameraX)) {
          const collapse = road.collapseTimers.get(index);
          if (collapse !== undefined && collapse < 0.28 && Math.floor(tick * 14) % 2 === 0) {
            ctx.fillStyle = 'rgba(255,213,110,0.65)';
            ctx.fillRect(left + 4, y, width - 8, 1);
          }
          continue;
        }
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
        const texturedThorns = hazard.art === 'thorns' && drawStructure(ctx,
          active ? 'thornsActive' : 'thornsIdle',
          left + width / 2, ground + 1, width, 1, active ? ground - top + 1 : undefined);
        if (!texturedThorns) {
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
        }
        const signX = left - 17;
        if (drawStructure(ctx, 'warning', signX, ground + 1, 28)) {
          if (warning || active) {
            ctx.fillStyle = active ? '#ee8b55' : '#f7ce75';
            ctx.fillRect(signX - 1, ground - 25, 2, 5);
            ctx.fillRect(signX - 1, ground - 19, 2, 2);
          }
          continue;
        }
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
          if (drawStructure(ctx, 'wheel', lx, ground + 1, 35)) {
            ctx.fillStyle = current ? config.accent : active ? '#83d59c' : '#68635a';
            ctx.globalAlpha = current ? pulse : 1;
            ctx.fillRect(lx - 2, ground - 10, 4, 2);
            ctx.globalAlpha = 1;
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fff1ce';
            ctx.fillText(['I', 'II', 'III'][index], lx, ground - 39);
            continue;
          }
          ctx.fillStyle = config.materials.stone?.shadow || '#29252a';
          ctx.fillRect(lx - 13, ground - 10, 26, 11);
          ctx.fillStyle = config.materials.stone?.body || '#6b5b50';
          ctx.fillRect(lx - 11, ground - 11, 22, 7);
          ctx.fillStyle = config.materials.stone?.top || '#b8a27d';
          ctx.fillRect(lx - 12, ground - 14, 24, 4);
          if (config.swampStructureTexture) {
            drawSwampMoss(ctx, lx - 10, ground - 13, index, 1);
            ctx.fillStyle = '#3c3730';
            ctx.fillRect(lx - 7, ground - 8, 2, 1);
            ctx.fillRect(lx + 5, ground - 8, 2, 1);
          }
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
        if (drawStructure(ctx, 'checkpoint', sx, ground + 1, 40)) {
          const lit = index <= road.checkpointIndex;
          const light = ctx.createRadialGradient(sx, ground - 44, 1, sx, ground - 44, 27);
          light.addColorStop(0, lit ? 'rgba(255,157,56,0.23)' : 'rgba(255,157,56,0.09)');
          light.addColorStop(1, 'rgba(255,157,56,0)');
          ctx.fillStyle = light;
          ctx.fillRect(sx - 27, ground - 71, 54, 54);
          for (let spark = 0; spark < (lit ? 4 : 2); spark++) {
            const age = (tick * 0.9 + spark * 0.29 + index * 0.13) % 1;
            ctx.globalAlpha = (1 - age) * 0.8;
            ctx.fillStyle = '#ffc777';
            ctx.fillRect(Math.round(sx + Math.sin(age * 4 + spark * 3) * 7),
              Math.round(ground - 47 - age * 23), 1, 1);
          }
          ctx.globalAlpha = 1;
          continue;
        }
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
      if (onscreen(finalX) && !drawStructure(ctx, 'seal', finalX, ground + 1, 64)) {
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
      if (onscreen(exitX) && drawStructure(ctx, 'exit', exitX + 14, ground + 1, 43)) {
        if (road.exitUnlocked) {
          const glow = ctx.createRadialGradient(exitX + 31, ground - 37, 0, exitX + 31, ground - 37, 12);
          glow.addColorStop(0, 'rgba(100,226,211,0.4)');
          glow.addColorStop(1, 'rgba(100,226,211,0)');
          ctx.fillStyle = glow;
          ctx.fillRect(exitX + 19, ground - 49, 24, 24);
        }
      } else if (onscreen(exitX)) {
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
      constrainEnemyX: config.riverCrossings ? constrainEnemyX : undefined,
      enemyMeleeVerticalReach: config.riverCrossings ? 18 : undefined,
      getInteractionPrompt,
      afterPlayerUpdate: update,
      renderWorld: drawBackground,
      renderForeground: drawForeground,
      renderAfterPlayer: config.walkThroughGates ? drawGateOverlap : undefined,
      retryEntry: ({ world }) => world.road?.checkpointIndex ?? -1,
      isComplete: ({ world }) => Boolean(world.road?.complete),
    };
  }

  K8.Scenarios.makeExpedition = makeExpedition;
})();
