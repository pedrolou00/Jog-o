(function () {
  const assets = Object.fromEntries(
    ['checkpoint', 'tavern', 'stall', 'cart', 'campfire', 'river', 'bridge', 'sign'].map(name => {
      const image = new Image();
      image.src = 'src/scenarios/stage1/assets/' + name + '.png';
      return [name, image];
    }),
  );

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
