(function () {
// Entidade separada para manter cada responsabilidade de gameplay isolada.
window.K8 = window.K8 || {};

K8.IsaacNiganBoss = function (x) {
  this.name = 'Isaac Nigan';
  this.x = x;
  this.y = K8.CONFIG.GROUND_Y;
  this.dir = -1;
  this.hp = this.maxHp = 520;
  this.vx = 0;
  this.hitFlash = 0;
  this.hitCool = 0;
  this.introTimer = 19;
  this.gateX = x - 26;
  this.gateOpen = 0;
  this.gateRattle = 0;
  this.cooldown = 0.45;
  this.elapsed = 0;
  this.attack = null;
  this.combo = 0;
  this.walking = false;
  this.damageBurst = [];
  this.ambushUsed = false;
  this.ambushPending = false;
  this.ambush = null;
};

K8.IsaacNiganBoss.prototype.beginTankPhase = function () {};

K8.IsaacNiganBoss.prototype.finishIntro = function () {
  if (this.introTimer <= 0) return;
  this.introTimer = 0;
  this.gateOpen = 1;
  this.gateRattle = 0;
  this.x = this.gateX - 26;
  this.walking = false;
};

K8.IsaacNiganBoss.prototype.takeDamage = function (damage) {
  if (this.hp <= 0 || this.introTimer > 0 || this.ambush) return false;
  this.hp = Math.max(0, this.hp - damage);
  this.hitFlash = 0.12;
  if (this.hp > 0 && !this.ambushUsed) {
    this.damageBurst = this.damageBurst.filter((hit) => this.elapsed - hit.at <= 1.4);
    this.damageBurst.push({ at: this.elapsed, damage });
    this.ambushPending = this.damageBurst.reduce((total, hit) => total + hit.damage, 0) >= 115;
  }
  return true;
};

K8.IsaacNiganBoss.prototype.updateAmbush = function (dt, world, player) {
  const arena = world.bossArena;
  if (!arena) return false;
  if (this.ambushPending && !this.ambush) {
    this.ambushUsed = true;
    this.ambushPending = false;
    this.damageBurst = [];
    this.attack = null;
    this.vx = 0;
    this.walking = false;
    const trees = world.trees.filter((tree) => tree.alive && !tree.falling && tree.x >= arena.minX && tree.x <= arena.maxX);
    const farSide = player.x < arena.center ? 1 : -1;
    const preferred = player.x + farSide * 62;
    const tree = trees.reduce((nearest, candidate) =>
      !nearest || Math.abs(candidate.x - preferred) < Math.abs(nearest.x - preferred) ? candidate : nearest, null);
    const hideX = tree?.x ?? preferred;
    this.x = hideX;
    this.ambush = { remaining: 8.5, hideX };
    world.spawnParticles(hideX, this.y - 18, '#637054', 14, 70);
    world.addText(hideX, this.y - 44, 'ASSOBIO ENTRE AS ÁRVORES', '#cec1a5');
    const ambush = this.ambush;
    K8.Dialogues?.playIsaacWhistle?.(() => { ambush.remaining = Math.min(ambush.remaining, 0.18); });
  }
  if (!this.ambush) return false;
  this.ambush.remaining -= dt;
  if (this.ambush.remaining > 0) return true;
  const side = Math.sign(this.ambush.hideX - player.x) || (player.x < arena.center ? 1 : -1);
  this.x = Math.max(arena.minX, Math.min(arena.maxX, player.x + side * 47));
  this.dir = Math.sign(player.x - this.x) || -side;
  this.ambush = null;
  this.attack = { elapsed: 0, windup: 0.31, heavy: true, surprise: true, landed: false };
  world.spawnParticles(this.x, this.y - 12, '#7f8865', 14, 75);
  return true;
};

K8.IsaacNiganBoss.prototype.update = function (dt, world, player) {
  this.elapsed += dt;
  this.hitFlash = Math.max(0, this.hitFlash - dt);
  this.hitCool = Math.max(0, this.hitCool - dt);
  if (this.introTimer > 0) {
    const audioTime = K8.Dialogues?.getIsaacIntroTime?.() || 0;
    const knock = [5.90, 6.85, 7.80].find((at) => audioTime >= at && audioTime < at + 0.21);
    this.gateRattle = knock === undefined ? 0 : Math.round(Math.sin((audioTime - knock) * 68) * 2);
    this.gateOpen = Math.max(0, Math.min(1, (audioTime - 8.05) / 0.85));
    const entry = Math.max(0, Math.min(1, (audioTime - 8.8) / 1.35));
    this.x = this.gateX + 26 - entry * 52;
    this.walking = entry > 0 && entry < 1;
    if (this.introTimer <= dt) this.finishIntro();
    else this.introTimer -= dt;
    return;
  }
  if (this.updateAmbush(dt, world, player)) return;
  this.cooldown = Math.max(0, this.cooldown - dt);
  const distance = player.x - this.x;
  const enraged = this.hp < this.maxHp / 2;
  this.walking = false;
  this.x += this.vx * dt;
  this.vx *= Math.pow(0.035, dt);
  if (this.attack) {
    const attack = this.attack;
    attack.elapsed += dt;
    if (!attack.landed && attack.elapsed >= attack.windup) {
      attack.landed = true;
      const reach = attack.heavy ? 66 : 39;
      const offset = (player.x - this.x) * this.dir;
      if (attack.heavy) world.shake = Math.max(world.shake, 0.32);
      world.spawnParticles(this.x + this.dir * (attack.heavy ? 28 : 18), this.y - 4, '#c39463', attack.heavy ? 15 : 7, 80);
      K8.Audio.play(attack.heavy ? 'hammer' : 'slash');
      if (offset >= -9 && offset <= reach && Math.abs(player.y - this.y) < 25 &&
          player.invuln <= 0 && player.shieldTimer <= 0) {
        player.hp = Math.max(0, player.hp - (attack.surprise ? 40 : attack.heavy ? 34 : 21));
        player.invuln = 0.65;
        player.knockbackTimer = 0.18;
        player.vx = this.dir * (attack.heavy ? 140 : 100);
        K8.Audio.play('playerHit');
      }
    }
    if (attack.elapsed >= attack.windup + (attack.heavy ? 0.42 : 0.26)) {
      this.attack = null;
      this.cooldown = enraged ? 0.38 : 0.64;
    }
    return;
  }
  this.dir = Math.sign(distance) || this.dir;
  const heavy = this.combo % 3 === 2;
  if (Math.abs(distance) <= (heavy ? 59 : 33) && this.cooldown === 0) {
    this.combo++;
    this.attack = { elapsed: 0, windup: heavy ? 0.7 : 0.36, heavy, landed: false };
    if (heavy) world.addText(this.x, this.y - 52, 'GOLPE PESADO!', '#f6c887');
  } else if (Math.abs(distance) > 25) {
    this.walking = true;
    this.x += this.dir * (enraged ? 88 : 65) * dt;
  }
};

K8.IsaacNiganBoss.prototype.render = function (ctx, world, tick) {
  if (this.ambush || (this.introTimer > 0 && this.gateOpen < 0.72)) return;
  let frame = 1;
  if (this.introTimer > 0 && !this.walking) frame = 8 + Math.floor(this.elapsed * 1.6) % 4;
  else if (this.attack) {
    const { heavy, elapsed, windup } = this.attack;
    if (elapsed < windup) frame = heavy ? (elapsed < windup * 0.5 ? 12 : 13) : 4;
    else frame = heavy ? (elapsed < windup + 0.19 ? 14 : 15) : (elapsed < windup + 0.1 ? 5 : 6);
  } else if (this.walking) frame = Math.floor(tick * 10) % 4;
  ctx.save();
  if (this.hitFlash > 0 && Math.floor(tick * 25) % 2 === 0) ctx.globalAlpha *= 0.7;
  K8.Sprites.draw(ctx, 'boss_isaac_' + frame, Math.round(this.x - world.cameraX), this.y, this.dir, 1, 0);
  ctx.restore();
};


})();
