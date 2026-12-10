(function () {
  const assets = Object.fromEntries(
    ['checkpoint', 'tavern', 'stall', 'cart', 'campfire', 'river', 'bridge', 'sign', 'scaffold', 'pillar', 'gate', 'lever'].map(name => {
      const image = new Image();
      image.src = 'src/scenarios/stage1/assets/' + name + '.png';
      return [name, image];
    }),
  );

  const construction = new Image();
  construction.src = 'src/visuals/art/construction-refined.png';

  function renderRoadScenery({ ctx, world, tick }) {
    const ground = K8.CONFIG.GROUND_Y;
    const width = K8.CONFIG.WIDTH;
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

  function drawPuzzleProps(ctx, road, ground, screen, visible) {
    for (const { left, right, height, stone } of road.platforms) {
      const x = screen(left);
      const w = right - left;
      const y = ground - height;
      if (!visible(x)) continue;
      const image = stone ? assets.pillar : assets.scaffold;
      if (image.naturalWidth) {
        if (stone) {
          ctx.drawImage(image, x, y, w, height + 17);
        } else {
          const iw = image.naturalWidth;
          const ih = image.naturalHeight;
          const top = Math.round(ih * 0.16);
          const base = Math.round(ih * 0.21);
          ctx.drawImage(image, 0, 0, iw, top, x, y, w, 6);
          ctx.drawImage(image, 0, top, iw, ih - top - base, x, y + 6, w, height - 10);
          ctx.drawImage(image, 0, ih - base, iw, base, x, ground - 4, w, 5);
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
        const open = puzzle.progress === puzzle.levers.length;
        const h = puzzle.height ?? 62;
        if (assets.gate.naturalWidth) {
          ctx.drawImage(assets.gate, x - 26, ground - h, 52, h + 1);
          if (!open) {
            ctx.fillStyle = '#211e21';
            const barHeight = Math.round(h * 0.49);
            for (let bar = -10; bar <= 10; bar += 5) {
              ctx.fillRect(x + bar, ground - barHeight, 2, barHeight - 1);
              ctx.fillStyle = '#77726b';
              ctx.fillRect(x + bar, ground - barHeight, 1, barHeight - 1);
              ctx.fillStyle = '#211e21';
            }
            ctx.fillRect(x - 11, ground - 9, 23, 3);
            ctx.fillRect(x - 11, ground - Math.round(barHeight * 0.7), 23, 3);
          }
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
          ctx.drawImage(assets.lever, -8, -16, 16, 16);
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

  function renderRoadProps({ ctx, world, tick }) {
    const road = world.road;
    const ground = K8.CONFIG.GROUND_Y;
    const width = K8.CONFIG.WIDTH;
    const screen = x => Math.round(x - world.cameraX);
    const visible = x => x >= -64 && x <= width + 64;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    for (const { left, right, planks } of road.rivers) {
      const l = screen(left);
      const r = screen(right);
      if (!visible(l) && !visible(r)) continue;
      const w = r - l;
      ctx.fillStyle = '#1c2937';
      ctx.fillRect(l, ground, w, 5);
      ctx.fillStyle = '#123654';
      ctx.fillRect(l, ground + 5, w, 17);
      if (assets.river.naturalWidth) {
        ctx.drawImage(assets.river, 365, 55, 1325, 120, l, ground + 5, w, 17);
      }
      const seam = ctx.createLinearGradient(0, ground + 15, 0, ground + 22);
      seam.addColorStop(0, 'rgba(18,54,84,0)');
      seam.addColorStop(1, '#123654');
      ctx.fillStyle = seam;
      ctx.fillRect(l, ground + 15, w, 7);
      ctx.fillStyle = 'rgba(150,190,185,0.32)';
      for (let i = 0; i < 9; i++) {
        const offset = (i * 19 + Math.floor(tick * (6 + i % 3))) % w;
        ctx.fillRect(l + offset, ground + 7 + i * 3 % 11, Math.min(4, w - offset), 1);
      }
      if (!planks || !assets.bridge.naturalWidth) continue;
      for (const [edge, direction] of [[l, 1], [r, -1]]) {
        ctx.save();
        ctx.translate(edge, ground);
        ctx.scale(direction, 1);
        ctx.drawImage(assets.bridge, -42, -8, planks + 42, 26);
        ctx.restore();
      }
    }

    for (const x of road.carts) {
      const sx = screen(x);
      if (visible(sx) && assets.cart.naturalWidth) ctx.drawImage(assets.cart, sx - 32, ground - 21, 64, 22);
    }
    for (const [i, { x }] of [world.base, ...road.checkpoints].entries()) {
      const sx = screen(x);
      if (!visible(sx)) continue;
      const active = i === 0 || i - 1 === road.checkpoint;
      const fire = assets.campfire;
      if (fire.naturalWidth) {
        if (active) {
          const height = 31 + Math.round(Math.sin(tick * 13));
          ctx.drawImage(fire, sx - 20, ground + 1 - height, 40, height);
        } else {
          const y = Math.round(fire.naturalHeight * 0.72);
          ctx.drawImage(fire, 0, y, fire.naturalWidth, fire.naturalHeight - y, sx - 20, ground - 8, 40, 9);
        }
      }
      if (active) {
        const ember = Math.floor(tick * 9 + i * 5) % 13;
        ctx.fillStyle = '#efaa54';
        ctx.fillRect(sx + ember % 5 - 2, ground - 9 - ember, 1, 1);
      }
      if (i > 0) {
        ctx.fillStyle = '#51392a';
        ctx.fillRect(sx + 20, ground - 20, 2, 20);
        ctx.fillStyle = active ? '#efbc55' : '#9b7751';
        ctx.fillRect(sx + 16, ground - 24, 10, 8);
      }
    }
    drawPuzzleProps(ctx, road, ground, screen, visible);
    for (const coin of road.jumpCoins) {
      const x = screen(coin.x);
      if (!coin.collected && visible(x)) K8.Sprites.drawCoin(ctx, x, ground - 28 + Math.sin(tick * 5 + coin.x) * 2, 9, tick * 5);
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

  K8.Scenarios.Stage1Render = { renderRoadProps, renderRoadScenery };
})();
