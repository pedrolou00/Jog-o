(function () {
  const art = new Image();
  art.src = 'src/scenarios/stage1/assets/enemy-hideouts.png';
  const gray = new Image();
  const red = new Image();
  gray.src = 'src/visuals/art/hooded-raider-gray.png';
  red.src = 'src/visuals/art/hooded-raider-red.png';

  const buildings = {
    stall: { x: 805, height: 55, src: [16, 228, 662, 431], door: 0.585 },
    storehouse: { x: 1595, height: 101, src: [697, 73, 801, 588], door: 0.465 },
    guardpost: { x: 4820, height: 92, src: [1510, 45, 645, 615], door: 0.52 },
  };

  function draw({ ctx, world }) {
    if (!art.naturalWidth) return;
    const ground = K8.CONFIG.GROUND_Y;
    for (const [id, { x, height, src, door }] of Object.entries(buildings)) {
      const width = Math.round(height * src[2] / src[3]);
      const screenX = Math.round(x - world.cameraX - width * door);
      if (screenX + width < 0 || screenX > K8.CONFIG.WIDTH) continue;
      K8.Sprites.drawReadableFrame(ctx, 'stage1:hideout:' + id, art, src,
        screenX, ground - height + 1, width, height);
    }
  }

  function spawn(world, name, enemy, delay = 0) {
    const { x } = buildings[name];
    const updateEnemy = enemy.update;
    let elapsed = -delay;
    enemy.x = x;
    enemy.dir = -1;
    enemy.update = function (dt, currentWorld, player) {
      elapsed += dt;
      if (elapsed < 0.48) {
        this.x = x - Math.max(0, elapsed - 0.14) * 38;
        return;
      }
      delete this.renderCustom;
      this.update = updateEnemy;
      updateEnemy.call(this, dt, currentWorld, player);
    };
    enemy.renderCustom = function (ctx, currentWorld) {
      if (elapsed <= 0) return;
      const frame = [1, 2, 3, 2][Math.min(3, Math.floor(elapsed * 10))];
      const masked = this.kind === 'masked';
      const image = masked ? red : gray;
      const hips = masked ? [139, 111, 124, 123] : [143, 133, 138, 134];
      const pixels = masked ? 0.167 : 0.17;
      const size = Math.round(256 * pixels);
      const screenX = Math.round(this.x - currentWorld.cameraX);
      ctx.save();
      ctx.globalAlpha *= Math.min(1, elapsed / 0.28);
      ctx.translate(screenX, Math.round(this.y));
      ctx.scale(this.dir, 1);
      if (image.naturalWidth) {
        K8.Sprites.drawReadableFrame(ctx, 'stage1:hideout-enemy:' + this.kind + ':' + frame, image,
          [frame * 256, 0, 256, 256], -Math.round(hips[frame] * pixels),
          -Math.round((masked ? 237 : 232) * pixels), size, size);
      } else {
        K8.Sprites.draw(ctx, 'greed_' + this.kind + '_walk' + (frame % 2 + 1), 0, 0, 1, 1, 0);
      }
      ctx.restore();
    };
    world.enemies.push(enemy);
    return enemy;
  }

  K8.Scenarios.Stage1Hideouts = { buildings, draw, spawn };
})();
