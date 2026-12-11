(function () {
  const assets = Object.fromEntries(
    ['checkpoint', 'tavern', 'stall', 'rubble', 'cart', 'campfire', 'firewood-simple', 'flame-cycle', 'river', 'waterfall', 'bridge', 'sign', 'scaffold', 'pillar', 'gate', 'lever'].map(name => {
      const image = new Image();
      image.src = 'src/scenarios/stage1/assets/' + name + '.png';
      return [name, image];
    }),
  );

  const construction = new Image();
  construction.src = 'src/visuals/art/construction-refined.png';

  function drawCreekWaterfall(ctx, image, x, ground, width) {
    if (!image.naturalWidth || !image.naturalHeight) return;
    const top = ground + 5;
    const height = K8.CONFIG.HEIGHT - top;
    // Use only the water curtain: the existing bridge piers and terrain frame
    // every gap, so generated side rocks cannot collide with their silhouettes.
    const sourceX = Math.round(image.naturalWidth * 0.22);
    const sourceWidth = Math.round(image.naturalWidth * 0.56);
    const sourceY = Math.round(image.naturalHeight * 0.105);
    const sourceHeight = image.naturalHeight - sourceY;
    ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, top, width, height);
  }

  function renderRoadScenery({ ctx, world, tick }) {
    const ground = K8.CONFIG.GROUND_Y;
    const width = K8.CONFIG.WIDTH;
    const underTop = ground + 22;
    const under = ctx.createLinearGradient(0, underTop, 0, K8.CONFIG.HEIGHT);
    under.addColorStop(0, '#382a2d');
    under.addColorStop(0.45, '#29252d');
    under.addColorStop(1, '#171b25');
    ctx.fillStyle = under;
    ctx.fillRect(0, underTop, width, K8.CONFIG.HEIGHT - underTop);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, underTop, width, K8.CONFIG.HEIGHT - underTop);
    ctx.clip();
    for (let row = 0; row < 6; row++) {
      const y = underTop + row * 11;
      const offset = row % 2 ? 13 : 0;
      for (let x = -30 + offset - Math.round(world.cameraX * 0.42) % 28; x < width; x += 28) {
        const seed = Math.abs((Math.floor((x + world.cameraX) / 7) * 13 + row * 19) % 9);
        ctx.globalAlpha = 0.18 + seed * 0.018;
        ctx.fillStyle = ['#211f29', '#4c3432', '#55404a'][seed % 3];
        ctx.fillRect(x, y + seed % 3, 18 + seed % 9, 6 + seed % 4);
        ctx.globalAlpha = 0.1;
        ctx.fillStyle = '#d0a981';
        ctx.fillRect(x + 2, y + 1 + seed % 2, 4 + seed % 5, 1);
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    for (const { x, name, height } of world.road.buildings) {
      const screenX = Math.round(x - world.cameraX);
      if (screenX < -85 || screenX > width + 85) continue;
      const image = assets[name];
      if (image.naturalWidth) {
        const w = Math.round(height * image.naturalWidth / image.naturalHeight);
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, screenX - Math.floor(w / 2), ground + 1 - height, w, height);
        ctx.restore();
      }
      for (let i = 0; i < 4; i++) {
        const rise = (tick * 8 + i * 8) % 32;
        ctx.fillStyle = 'rgba(53,46,45,' + (1 - rise / 32) * 0.5 + ')';
        ctx.fillRect(screenX + 12 + Math.round(Math.sin(i + rise * 0.2) * 4),
          ground - Math.round(height * 0.62) - Math.floor(rise), 3 + i, 2 + i);
      }
    }
  }

  function drawScaffold(ctx, image, x, top, width, height) {
    const iw = image.naturalWidth;
    const ih = image.naturalHeight;
    const pixel = width / iw;
    const deck = Math.round(ih * 0.16);
    const footing = Math.min(Math.round(ih * 0.21), Math.floor(height / pixel) - deck);
    const braceEnd = Math.round(ih * 0.56);
    const shaftEnd = ih - footing;
    const baseY = top + height - footing * pixel;
    const middleStart = top + deck * pixel;

    ctx.drawImage(image, 0, 0, iw, deck, x, top, width, deck * pixel);
    let y = middleStart;
    let sourceY = deck;
    let sourceEnd = braceEnd;
    // Short platforms use fewer planks; taller ones repeat the straight shaft.
    while (baseY - y > 0.01) {
      const rows = Math.min(sourceEnd - sourceY, (baseY - y) / pixel);
      const section = rows * pixel;
      ctx.drawImage(image, 0, sourceY, iw, rows, x, y, width, section);
      y += section;
      sourceY = braceEnd;
      sourceEnd = shaftEnd;
    }
    ctx.drawImage(image, 0, shaftEnd, iw, footing, x, baseY, width, footing * pixel);
  }

  function gateBounds(gate, x, ground, puzzle) {
    const height = (puzzle.height ?? 78) + 1;
    const width = height * gate.naturalWidth / gate.naturalHeight;
    return { left: x - width / 2, top: ground + 1 - height, width, height };
  }

  function drawPortcullis(ctx, bounds, lift) {
    const { left, top, width, height } = bounds;
    const openingX = left + width * 0.265;
    const openingWidth = width * 0.47;
    const openingTop = top + height * 0.475;
    const openingHeight = height * 0.525;
    const eased = lift * lift * (3 - 2 * lift);
    const grateY = openingTop - openingHeight * eased;

    ctx.save();
    ctx.beginPath();
    ctx.rect(openingX, openingTop, openingWidth, openingHeight);
    ctx.clip();
    for (let i = 0; i < 5; i++) {
      const x = Math.round(openingX + openingWidth * (i + 0.5) / 5);
      ctx.fillStyle = '#242126';
      ctx.fillRect(x, grateY, 3, openingHeight - 2);
      ctx.fillStyle = '#8b857e';
      ctx.fillRect(x, grateY, 1, openingHeight - 3);
    }
    for (const row of [0.24, 0.65, 0.90]) {
      const y = Math.round(grateY + openingHeight * row);
      ctx.fillStyle = '#342e2e';
      ctx.fillRect(openingX, y, openingWidth, 3);
      ctx.fillStyle = '#75695d';
      ctx.fillRect(openingX, y, openingWidth, 1);
    }
    ctx.restore();
  }

  function renderGateOverlap({ ctx, world, player }) {
    const gate = assets.gate;
    if (!gate.naturalWidth) return;
    const ground = K8.CONFIG.GROUND_Y;
    const iw = gate.naturalWidth;
    const ih = gate.naturalHeight;
    for (const puzzle of world.road.puzzles) {
      if (puzzle.lift < 1 || Math.abs(player.x - puzzle.x) > 42) continue;
      const x = Math.round(puzzle.x - world.cameraX);
      const { left, top, height } = gateBounds(gate, x, ground, puzzle);
      const scale = height / ih;
      const nearWidth = Math.round(iw * 0.27);
      const postTop = Math.round(ih * 0.48);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(gate, 0, postTop, nearWidth, ih - postTop,
        left, top + postTop * scale, nearWidth * scale, (ih - postTop) * scale);
      ctx.restore();
    }
  }

  function drawPuzzleProps(ctx, road, ground, screen, visible) {
    for (const { left, right, height, stone } of road.platforms) {
      const x = screen(left);
      const w = right - left;
      const y = ground - height;
      if (!visible(x)) continue;
      const image = stone ? assets.pillar : assets.scaffold;
      if (image.naturalWidth) {
        if (stone) {
          const pillarHeight = w * image.naturalHeight / image.naturalWidth;
          ctx.drawImage(image, x, y, w, pillarHeight);
        } else {
          drawScaffold(ctx, image, x, y, w, height + 1);
        }
        continue;
      }
      if (stone) {
        if (construction.naturalWidth) ctx.drawImage(construction, 567, 595, 101, 89, x, y, w, height + 17);
        ctx.fillStyle = '#a69881';
        ctx.fillRect(x + 1, y, w - 2, 2);
        continue;
      }
      ctx.fillStyle = '#382c28';
      ctx.fillRect(x + 6, y, 5, height);
      ctx.fillRect(x + w - 11, y, 5, height);
      if (construction.naturalWidth) {
        ctx.drawImage(construction, 567, 595, 101, 89, x + 4, ground - 10, 10, 11);
        ctx.drawImage(construction, 567, 595, 101, 89, x + w - 14, ground - 10, 10, 11);
        ctx.drawImage(construction, 333, 615, 70, 43, x, y, w, 7);
      }
      ctx.fillStyle = '#ae7f4c';
      ctx.fillRect(x, y, w, 2);
      ctx.fillStyle = '#4f3428';
      for (let i = 5; i < w; i += 7) ctx.fillRect(x + i, y + 2, 1, 4);
    }

    for (const puzzle of road.puzzles) {
      const x = screen(puzzle.x);
      if (visible(x)) {
        const open = puzzle.lift >= 1;
        const h = puzzle.height ?? 78;
        const gate = assets.gate;
        if (gate.naturalWidth) {
          const bounds = gateBounds(gate, x, ground, puzzle);
          const { left, top, width, height } = bounds;
          if (!open) drawPortcullis(ctx, bounds, puzzle.lift);
          ctx.drawImage(gate, left, top, width, height);
        } else if (construction.naturalWidth) {
          ctx.drawImage(construction, 567, 595, 101, 89, x - 15, ground - h, 8, h + 1);
          ctx.drawImage(construction, 567, 595, 101, 89, x + 8, ground - h, 8, h + 1);
          if (!open) ctx.drawImage(construction, 323, 594, 97, 91, x - 8, ground - h + 5, 17, h - 4);
        }
        ctx.fillStyle = open ? '#95b974' : '#dc9957';
        ctx.fillRect(x - 3, ground - h - 2, 7, 3);
      }
      for (const [i, lever] of puzzle.levers.entries()) {
        const lx = screen(lever.x);
        if (!visible(lx)) continue;
        const ly = ground - lever.height;
        const pulled = i < puzzle.progress;
        if (assets.lever.naturalWidth) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.scale(pulled ? -1 : 1, 1);
          const width = 16 * assets.lever.naturalWidth / assets.lever.naturalHeight;
          ctx.drawImage(assets.lever, -width / 2, -16, width, 16);
          ctx.restore();
          ctx.fillStyle = pulled ? '#a5c374' : '#e6a55d';
          ctx.fillRect(lx - 1, ly - 4, 2, 2);
        } else {
          ctx.fillStyle = '#504038';
          ctx.fillRect(lx - 5, ly - 5, 10, 5);
          ctx.fillStyle = '#b88a5b';
          ctx.fillRect(lx - 4, ly - 5, 8, 1);
          ctx.strokeStyle = '#343137';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(lx, ly - 4);
          ctx.lineTo(lx + (pulled ? 5 : -4), ly - 12);
          ctx.stroke();
          ctx.fillStyle = pulled ? '#a5c374' : '#e6a55d';
          ctx.fillRect(lx + (pulled ? 3 : -6), ly - 14, 4, 3);
        }
        if (puzzle.levers.length > 1) {
          ctx.font = 'bold 8px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(['I', 'II', 'III'][i], lx, ly - 17);
        }
      }
    }
  }

  const flameFrames = [
    [39, 180, 440, 245], [546, 138, 439, 287], [1055, 96, 443, 329],
    [39, 611, 440, 305], [546, 690, 439, 225], [1056, 707, 442, 209],
  ];

  function drawFlame(ctx, flame, x, baseY, time) {
    const [left, top, width, height] = flameFrames[Math.floor(time * 11) % flameFrames.length];
    const scale = 20 / 440;
    const drawWidth = width * scale;
    const drawHeight = height * scale;
    ctx.drawImage(flame, left, top, width, height, x - drawWidth / 2, baseY - drawHeight, drawWidth, drawHeight);
  }

  function drawCheckpointFire(ctx, x, ground, lit, time) {
    const { 'firewood-simple': firewood, 'flame-cycle': flame, campfire } = assets;
    if (!firewood.naturalWidth || !flame.naturalWidth) {
      if (lit && campfire.naturalWidth) ctx.drawImage(campfire, x - 11, ground - 21, 22, 22);
      return;
    }

    const width = 22;
    const logHeight = width * firewood.naturalHeight / firewood.naturalWidth;
    const logY = ground + 1 - logHeight;
    if (lit) drawFlame(ctx, flame, x, logY + logHeight * 0.64, time);

    ctx.drawImage(firewood, x - width / 2, logY, width, logHeight);
    ctx.save();
    if (lit) {
      const light = ctx.createRadialGradient(x, logY + 4, 0, x, logY + 4, 8);
      const warmth = 0.32 + Math.sin(time * 10) * 0.045 + Math.sin(time * 17) * 0.025;
      light.addColorStop(0, 'rgba(249,146,51,' + warmth + ')');
      light.addColorStop(1, 'rgba(249,146,51,0)');
      ctx.fillStyle = light;
      ctx.fillRect(x - 8, logY, 16, logHeight);
    }
    for (let i = 0; i < (lit ? 2 : 1); i++) {
      const age = (time * (lit ? 1.35 : 0.42) + i / 3) % 1;
      const drift = Math.round(Math.sin(time * 3 + i) * age * 8);
      const y = logY - age * (lit ? 22 : 9);
      ctx.globalAlpha = (1 - age) * (lit ? 0.85 : 0.22);
      ctx.fillStyle = lit ? '#ffc460' : '#b2a59c';
      ctx.fillRect(x + drift + (i - 1) * 3, Math.round(y), lit ? 1 : 2, 1);
    }
    ctx.restore();
  }

  function drawMovingCart(ctx, screenX, ground, distance) {
    const cart = assets.cart;
    ctx.drawImage(cart, screenX - 32, ground - 21, 64, 22);
    const radius = 6.2;
    for (const center of [0.18, 0.67]) {
      const axleX = screenX - 32 + center * 64;
      const axleY = ground - 21 + 0.67 * 22;
      const sampleRadius = cart.naturalWidth * 0.097;
      ctx.save();
      ctx.translate(axleX, axleY);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#392619';
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      ctx.rotate(distance / radius);
      ctx.drawImage(cart, cart.naturalWidth * center - sampleRadius,
        cart.naturalHeight * 0.67 - sampleRadius, sampleRadius * 2, sampleRadius * 2,
        -radius, -radius, radius * 2, radius * 2);
      ctx.restore();
    }
  }

  function renderRoadProps({ ctx, world, tick }) {
    const road = world.road;
    const ground = K8.CONFIG.GROUND_Y;
    const width = K8.CONFIG.WIDTH;
    const screen = x => Math.round(x - world.cameraX);
    const visible = x => x >= -64 && x <= width + 64;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    for (const { left, right, planks, ditch } of road.rivers) {
      const l = screen(left);
      const r = screen(right);
      if (!visible(l) && !visible(r)) continue;
      const w = r - l;
      if (ditch) {
        const earth = ctx.createLinearGradient(0, ground, 0, ground + 22);
        earth.addColorStop(0, '#2c211e');
        earth.addColorStop(1, '#120e13');
        ctx.fillStyle = earth;
        ctx.fillRect(l, ground, w, 22);
        ctx.fillStyle = '#69503a';
        for (let i = 0; i < 4; i++) {
          ctx.fillRect(l, ground + i * 4, 4 + i % 2 * 3, 2);
          ctx.fillRect(r - 5 - i % 2 * 2, ground + i * 4, 5 + i % 2 * 2, 2);
        }
        ctx.fillStyle = '#9a7450';
        ctx.fillRect(l - 2, ground, 6, 2);
        ctx.fillRect(r - 3, ground, 6, 2);
        continue;
      }
      ctx.fillStyle = '#1c2937';
      ctx.fillRect(l, ground, w, 5);
      ctx.fillStyle = '#123654';
      ctx.fillRect(l, ground + 5, w, 17);
      if (assets.river.naturalWidth) {
        ctx.drawImage(assets.river, 365, 55, 1325, 120, l, ground + 5, w, 17);
      }
      drawCreekWaterfall(ctx, assets.waterfall, l, ground, w);
      if (!assets.bridge.naturalWidth) continue;
      for (const [edge, direction] of [[l, 1], [r, -1]]) {
        ctx.save();
        ctx.translate(edge, ground);
        ctx.scale(direction, 1);
        ctx.drawImage(assets.bridge, -42, -8, planks + 42, 26);
        ctx.restore();
      }
    }

    const rubble = road.rubbleCrossing;
    const rubbleX = screen(rubble.left);
    if (visible(rubbleX)) {
      if (assets.rubble.naturalWidth) {
        const height = rubble.height / 0.69;
        const width = height * assets.rubble.naturalWidth / assets.rubble.naturalHeight;
        ctx.drawImage(assets.rubble, rubbleX - width * 0.31, ground - height + 1, width, height);
      } else if (construction.naturalWidth) {
        ctx.drawImage(construction, 567, 595, 101, 89, rubbleX, ground - rubble.height, rubble.right - rubble.left, rubble.height + 1);
      }
    }
    for (const x of road.carts) {
      const sx = screen(x);
      if (visible(sx) && assets.cart.naturalWidth) ctx.drawImage(assets.cart, sx - 32, ground - 21, 64, 22);
    }
    const pushCartX = screen(road.rubbleCrossing.cartX);
    if (visible(pushCartX) && assets.cart.naturalWidth) drawMovingCart(ctx, pushCartX, ground, road.rubbleCrossing.travel);
    for (const [i, { x }] of [world.base, ...road.checkpoints].entries()) {
      const sx = screen(x);
      if (visible(sx)) drawCheckpointFire(ctx, sx, ground, i === 0 || i - 1 <= road.checkpoint, tick + i * 0.63);
    }
    drawPuzzleProps(ctx, road, ground, screen, visible);
    for (const coin of road.jumpCoins) {
      const x = screen(coin.x);
      if (!coin.collected && visible(x)) K8.Sprites.drawCoin(ctx, x, ground - 28 + Math.sin(tick * 5 + coin.x) * 2, 9, tick * 5);
    }
    if (road.dagger && visible(screen(road.dagger.x))) {
      const x = screen(road.dagger.x);
      const y = ground - 13 + Math.sin(tick * 5) * 2;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#37252b';
      ctx.fillRect(-2, -10, 4, 15);
      ctx.fillStyle = '#bfc9cc';
      ctx.fillRect(-1, -9, 2, 8);
      ctx.fillStyle = '#f1e3ca';
      ctx.fillRect(0, -8, 1, 6);
      ctx.fillStyle = '#bd8c49';
      ctx.fillRect(-3, -1, 6, 2);
      ctx.fillStyle = '#774c3a';
      ctx.fillRect(-1, 1, 2, 4);
      ctx.restore();
      ctx.fillStyle = '#ffe7a3';
      ctx.fillRect(x + Math.round(Math.sin(tick * 4) * 8), ground - 25, 1, 1);
    }
    const exit = screen(road.exitX);
    if (visible(exit)) {
      if (assets.sign.naturalWidth) ctx.drawImage(assets.sign, exit - 23, ground - 48, 46, 49);
      ctx.font = 'bold 8px sans-serif';
      ctx.fillStyle = '#f7ddb5';
      ctx.textAlign = 'center';
      ctx.fillText('FASE 2', exit, ground - 27);
    }
    ctx.restore();
  }

  K8.Scenarios.Stage1Render = { renderRoadProps, renderRoadScenery, renderGateOverlap };
})();
