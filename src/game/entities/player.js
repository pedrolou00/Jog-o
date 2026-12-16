(function () {
// ============================================================
// KINGDOM 8-BIT - Jogador, Aldeoes, Animais e Inimigos
// ============================================================
window.K8 = window.K8 || {};

const pedroDaggerSteps = [
  { beats: [0.11, 0.37, 0.50, 0.68, 0.83], impactFrame: 3, cooldownScale: 1 },
  { beats: [0.20, 0.35, 0.54, 0.77], impactFrame: 2, cooldownScale: 1 },
  { beats: [0.24, 0.43, 0.57, 0.79], impactFrame: 2, cooldownScale: 1.23 },
];

K8.Player = function (cls, charDef) {
  this.cls = cls;
  this.char = charDef;
  this.x = K8.CONFIG.CENTER_X;
  this.y = K8.CONFIG.GROUND_Y;
  this.vx = 0;
  this.vy = 0;
  this.dir = 1;
  this.stunTimer = 0;
  this.knockupActive = false;
  this.jumping = false;
  this.knockbackTimer = 0;
  this.grabbedByBoss = false;
  this.grabEscapeClicks = 0;
  this.grabEscapeNeeded = 8;
  this.trappedInMouth = false;
  this.halved = false;
  this.biteCount = 0;
  this.eaten = false;

  this.maxHp = charDef.hp;
  this.hp = charDef.hp;
  this.coins = 8; // Moedas iniciais estilo Kingdom
  this.stamina = 100;
  this.maxStamina = 100;
  this.sprintExhausted = false;
  this.mounted = false;

  this.atkCd = 0;
  this.specCd = 0;
  this.ultCd = 0;
  this.ultFx = 0;
  this.invuln = 0;
  this.swingTimer = 0;
  this.swingDuration = 0;
  this.swingDir = 1;
  this.daggerComboStep = -1;
  this.daggerComboTime = 0;
  this.daggerStrike = null;
  this.specialDir = 1;
  this.queuedArrows = [];
  this.walkDistance = 0;
  this.specialPoseTimer = 0;
  this.shieldTimer = 0; // Bram special
  this.frenzyTimer = 0; // Kira special
  this.dashTimer = 0;   // Theron special
  this.dashHits = new Set();
  this.ultimateDash = null;
};

K8.Player.prototype.equipClass = function (cls) {
  const healthRatio = this.hp / this.maxHp;
  this.cls = cls;
  this.char = K8.CharacterRegistry.withLoadout(this.char, cls);
  this.maxHp = this.char.hp;
  this.hp = Math.min(this.maxHp, Math.max(1, Math.round(this.maxHp * healthRatio)));
  this.swingTimer = 0;
  this.resetDaggerCombo();
};

K8.Player.prototype.equipStarterDagger = function () {
  if (this.cls.id !== 'nomade' || this.char.weaponType !== 'unarmed') return;
  this.char = { ...this.char, weaponType: 'dagger', damage: 18, range: 32, attackCooldown: 0.30 };
};

K8.Player.prototype.usesPedroDaggerCombo = function () {
  return this.char.id === 'kael' && this.cls.id === 'nomade' &&
    this.char.weaponType === 'dagger' && !this.halved && !this.mounted;
};

K8.Player.prototype.resetDaggerCombo = function () {
  this.daggerComboStep = -1;
  this.daggerComboTime = 0;
  this.daggerStrike = null;
};

K8.Player.prototype.getDaggerComboPose = function () {
  const step = pedroDaggerSteps[this.daggerComboStep];
  if (!step || this.swingTimer <= 0) return null;
  const progress = 1 - this.swingTimer / this.swingDuration;
  const frame = step.beats.reduce((index, beat) => index + Number(progress >= beat), 0);
  const elapsed = this.swingDuration * (progress - step.beats[step.impactFrame - 1]);
  return { step: this.daggerComboStep, frame, elapsed };
};

K8.Player.prototype.launchUp = function (vy, stunDur, pushX) {
  if (this.shieldTimer > 0) return;
  this.vy = vy || -240;
  this.stunTimer = Math.max(this.stunTimer, stunDur || 1.5);
  this.vx = pushX || 0;
  this.knockupActive = true;
  this.jumping = false;
  this.dashTimer = 0;
  this.ultimateDash = null;
  this.swingTimer = 0;
  this.resetDaggerCombo();
};

K8.Player.prototype.update = function (dt, input, world) {
  const GY = K8.CONFIG.GROUND_Y;
  const worldWidth = world.width ?? K8.CONFIG.WORLD_WIDTH;

  if (this.eaten) return;

  if (this.atkCd > 0) this.atkCd -= dt;
  if (this.specCd > 0) this.specCd -= dt;
  if (this.ultCd > 0) this.ultCd -= dt;
  if (this.ultFx > 0) this.ultFx -= dt;
  if (this.invuln > 0) this.invuln -= dt;
  if (this.swingTimer > 0) this.swingTimer -= dt;
  if (this.daggerComboTime > 0) this.daggerComboTime -= dt;
  if (this.specialPoseTimer > 0) this.specialPoseTimer -= dt;
  if (this.shieldTimer > 0) this.shieldTimer -= dt;
  if (this.frenzyTimer > 0) this.frenzyTimer -= dt;

  if (this.grabbedByBoss || this.trappedInMouth) {
    if (this.grabbedByBoss) this.y = GY;
    this.jumping = false;
    this.vx = 0;
    this.dashTimer = 0;
    this.swingTimer = 0;
    this.resetDaggerCombo();
    return;
  }

  const startFloor = world.scenario?.getPlatformFloor?.({ world, x: this.x, previousY: this.y, grounded: !this.jumping }) ?? GY;
  // Follow the surface of a bobbing platform before checking whether the hero can jump.
  if (!this.jumping && this.stunTimer <= 0 && startFloor < GY && Math.abs(this.y - startFloor) <= 2) {
    this.y = startFloor;
  }

  // Atordoado / lancado para cima pelo golpe no chao do Comandante
  if (this.stunTimer > 0 || (this.y < startFloor && !this.jumping)) {
    this.resetDaggerCombo();
    this.jumping = false;
    if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);
    this.vy += 420 * dt;
    this.y += this.vy * dt;
    this.x += this.vx * dt;
    this.vx *= Math.pow(0.22, dt);
    this.x = Math.max(80, Math.min(worldWidth - 80, this.x));
    if (this.y >= GY) {
      this.y = GY;
      this.vy = 0;
    }
    if (this.stunTimer <= 0 && this.y >= GY) {
      this.knockupActive = false;
    }
    if (this.stunTimer > 0 || this.y < GY) return;
  }

  if (this.knockbackTimer > 0) {
    this.resetDaggerCombo();
    this.knockbackTimer = Math.max(0, this.knockbackTimer - dt);
    this.x += this.vx * dt;
    this.vx *= Math.pow(0.06, dt);
    this.x = Math.max(80, Math.min(worldWidth - 80, this.x));
    this.y = GY;
    this.vy = 0;
    this.jumping = false;
    return;
  }

  // Regeneracao passiva leve perto da fogueira de dia
  if (!world.bossArena && !world.isNight && Math.abs(this.x - world.base.x) < 70 && this.hp > 0 && this.hp < this.maxHp) {
    this.hp = Math.min(this.maxHp, this.hp + dt * 4);
  }

  // Movimento horizontal
  let move = 0;
  if (input.left) move -= 1;
  if (input.right) move += 1;
  if (move !== 0) this.dir = move;

  // Keep a held sprint from restarting every time walking restores a little stamina.
  if (!input.sprint) this.sprintExhausted = false;
  const wantsSprint = Boolean(input.sprint) && move !== 0 && !this.halved;
  if (wantsSprint && this.stamina <= 2) this.sprintExhausted = true;
  const isSprinting = wantsSprint && !this.sprintExhausted;
  if (isSprinting) {
    this.stamina = Math.max(0, this.stamina - dt * 28);
    if (this.stamina <= 2) this.sprintExhausted = true;
  } else {
    this.stamina = Math.min(this.maxStamina, this.stamina + dt * 22);
  }

  let spd = this.char.speed;
  if (this.halved) {
    this.mounted = false;
    spd = Math.min(34, this.char.speed * 0.28);
  } else {
    if (this.mounted) spd *= 1.38;
    if (isSprinting && !this.halved) spd *= 1.48;
    if (this.frenzyTimer > 0) spd *= 1.25;
  }

  const dashStart = this.x;
  const dashing = !this.halved && this.dashTimer > 0;
  const ultimateDash = dashing ? this.ultimateDash : null;
  if (dashing) {
    this.dashTimer -= dt;
    if (ultimateDash) this.dir = ultimateDash.direction;
    this.vx = this.dir * (ultimateDash ? 440 : 290);
  } else {
    this.vx = move * spd;
  }

  this.x += this.vx * dt;
  const minX = world.bossArena?.minX ?? 80;
  const maxX = world.bossArena?.maxX ?? worldWidth - 80;
  this.x = Math.max(minX, Math.min(maxX, this.x));
  const distance = Math.abs(this.x - dashStart);
  this.walkDistance = (this.walkDistance + distance) % 144;
  const floor = world.scenario?.getPlatformFloor?.({ world, x: this.x, previousY: this.y }) ?? GY;
  if (input.jumpPressed && !this.jumping && !this.mounted && !this.halved && !dashing && this.y >= startFloor) {
    this.jumping = true;
    this.vy = -178;
  } else if (!this.jumping && this.y < floor) {
    this.jumping = true;
    this.vy = 0;
  }
  if (this.jumping) {
    this.y += this.vy * dt + K8.CONFIG.GRAVITY * dt * dt / 2;
    this.vy += K8.CONFIG.GRAVITY * dt;
    if (this.y >= floor && this.vy >= 0) {
      this.jumping = false;
      this.y = floor;
      this.vy = 0;
    }
  }
  if (dashing) {
    this.damageNearbyMelee(world, this.char.damage * (ultimateDash ? 5 : 1.4), ultimateDash ? 42 : 34,
      ultimateDash ? 120 : 65, true, this.dashHits, dashStart, Boolean(ultimateDash));
  }
  if (this.dashTimer <= 0) this.ultimateDash = null;

  if (this.queuedArrows.length) {
    this.queuedArrows = this.queuedArrows.filter((shot) => {
      shot.delay -= dt;
      if (shot.delay > 0) return true;
      for (const arrow of shot.arrows) arrow.x += this.x - shot.originX;
      if (shot.bowSound) K8.Audio.play('bow');
      world.projectiles.push(...shot.arrows);
      return false;
    });
  }

  if (this.halved && move !== 0 && Math.random() < dt * 8) {
    world.spawnParticles(this.x - this.dir * 6, GY - 1, '#dc2626', 1, 18);
  }
  if (!this.halved && isSprinting && Math.random() < 0.35) {
    world.spawnParticles(this.x - this.dir * 5, GY - 1, '#a8a29e', 1, 22);
  }

  if (this.daggerStrike) {
    const strike = this.daggerStrike;
    if (this.hp <= 0 || !this.usesPedroDaggerCombo()) {
      this.resetDaggerCombo();
    } else if (this.swingTimer <= strike.contact) {
      this.daggerStrike = null;
      K8.Audio.play('slash');
      this.damageNearbyMelee(world, strike.damage, strike.reach, 75, true, null, this.x, false, strike.dir);
      world.spawnParticles(this.x + strike.dir * 16, this.y - 10, this.char.palette.trim, 5, 50);
    }
  }

  if (input.ultimatePressed && !this.halved && this.performUltimate(world)) return;
  if (this.ultFx > 0.43 || this.ultimateDash) return;

  // Ataque primario (J / Espaco / Clique Esq) - funciona mesmo sem metade do corpo
  if (input.attack && this.atkCd <= 0) {
    this.performAttack(world);
    if (this.halved) this.atkCd *= 1.35;
  }

  // Habilidade especial da classe/personagem (Q / Clique Dir)
  if (input.special && this.char.specialCooldown > 0 && this.specCd <= 0 && !this.ultimateDash) {
    this.performSpecial(world);
    if (this.halved) this.specCd *= 1.35;
  }
};

K8.enemyHitbox = function (enemy) {
  if (enemy.kind === 'breeder') return { halfWidth: 17, height: 25 };
  if (enemy.kind === 'masked') return { halfWidth: 11, height: 21 };
  return { halfWidth: 9, height: 17 };
};

K8.Player.prototype.damageNearbyMelee = function (world, dmg, reach, knockback, hitPortal, swingHits, originX = this.x, ultimate = false, direction = this.dir) {
  const minX = Math.min(this.x, originX) - (direction > 0 ? 10 : reach);
  const maxX = Math.max(this.x, originX) + (direction > 0 ? reach : 10);
  const overlaps = (target, halfWidth) => target.x + halfWidth >= minX && target.x - halfWidth <= maxX;
  const canHit = (target) => !swingHits?.has(target);
  const damage = Math.round(dmg);
  let hitAny = false;

  world.enemies.forEach((e) => {
    if (e.hp > 0 && overlaps(e, K8.enemyHitbox(e).halfWidth) && Math.abs(e.y - this.y) < 35 && canHit(e)) {
      if (ultimate || e.hitBySwing <= 0) {
        e.hp -= damage;
        e.vx = direction * knockback;
        e.hitBySwing = 0.14;
        swingHits?.add(e);
        world.spawnParticles(e.x, e.y - 8, '#fde047', 4, 70);
        world.addText(e.x, e.y - 16, '-' + damage, '#fca5a5');
        hitAny = true;
      }
    }
  });

  if (hitPortal) {
    world.portals.forEach((pt) => {
      if (!pt.destroyed && overlaps(pt, 18) && canHit(pt)) {
        if (ultimate || !(pt.hitCool > 0)) {
          pt.hitCool = 0.18;
          world.damagePortal(pt, damage);
          swingHits?.add(pt);
        }
      }
    });
  }

  if (world.boss && world.boss.hp > 0) {
    const b = world.boss;
    if (overlaps(b, b.tankMode ? 28 : 13) && (ultimate || !(b.hitCool > 0)) && canHit(b) && b.takeDamage(damage, world)) {
      swingHits?.add(b);
      b.vx = direction * (knockback * 0.35);
      b.hitCool = 0.16;
      b.hitFlash = 0.12;
      world.spawnParticles(b.x, b.y - 16, '#fde047', 6, 80);
      world.addText(b.x, b.y - 32, '-' + damage, '#fca5a5');
      hitAny = true;
    }
  }

  if (world.soldiers) {
    world.soldiers.forEach((s) => {
      if (s.hp <= 0 || !canHit(s) || !overlaps(s, 11)) return;
      const dmg = s.kind === 'shield' ? Math.max(1, Math.round(damage * 0.7)) : damage;
      s.hp -= dmg;
      s.hitFlash = 0.12;
      s.vx = direction * (knockback * 0.45);
      swingHits?.add(s);
      world.spawnParticles(s.x, s.y - 12, '#fde047', 4, 70);
      world.addText(s.x, s.y - 24, '-' + dmg, '#fca5a5');
      hitAny = true;
    });
  }

  world.animals.forEach((animal) => {
    if (animal.hp <= 0 || !canHit(animal) || !overlaps(animal, animal.kind === 'deer' ? 11 : 8)) return;
    animal.hp -= damage;
    swingHits?.add(animal);
    world.addText(animal.x, animal.y - 14, '-' + damage, '#fca5a5');
    hitAny = true;
  });

  if (hitAny) K8.Audio.play('hit');
};

K8.Player.prototype.performAttack = function (world) {
  const cdMult = this.frenzyTimer > 0 ? 0.65 : 1;
  const dmgMult = (world.shrineBuffTimer > 0 ? 1.3 : 1) * (this.frenzyTimer > 0 ? 1.2 : 1);
  const dmg = Math.round(this.char.damage * dmgMult);
  this.atkCd = this.char.attackCooldown * cdMult;
  this.swingDuration = Math.min(0.22, this.atkCd);
  this.swingTimer = this.swingDuration;
  this.swingDir = this.dir;

  if (this.usesPedroDaggerCombo()) {
    this.daggerComboStep = this.daggerComboTime > 0 ? (this.daggerComboStep + 1) % pedroDaggerSteps.length : 0;
    const step = pedroDaggerSteps[this.daggerComboStep];
    this.atkCd *= step.cooldownScale;
    this.swingDuration = this.swingTimer = this.atkCd;
    this.daggerComboTime = this.atkCd + 0.28;
    this.daggerStrike = {
      dir: this.swingDir, damage: dmg, reach: this.char.range,
      contact: this.swingDuration * (1 - step.beats[step.impactFrame - 1]),
    };
    return;
  }

  const w = this.char.weaponType;
  if (w === 'fireball' || w === 'arcane') {
    K8.Audio.play(w);
    world.projectiles.push({
      fromPlayer: true,
      kind: w,
      x: this.x + this.dir * 8,
      y: this.y - 11,
      vx: this.dir * (w === 'arcane' ? 275 : 230),
      vy: 0,
      damage: dmg,
      pierce: w === 'fireball' ? 2 : 1,
      homing: w === 'arcane',
      life: this.char.range / 230,
    });
  } else if (w === 'arrow' || w === 'bolt') {
    const arrow = {
      fromPlayer: true,
      kind: w,
      x: this.x + this.dir * 8,
      y: this.y - 11,
      vx: this.dir * (w === 'bolt' ? 320 : 285),
      vy: -14,
      gravity: 40,
      damage: dmg,
      pierce: w === 'bolt' ? 2 : 1,
      life: 1.1,
    };
    this.queuedArrows.push({ delay: this.swingDuration / 2, originX: this.x, bowSound: true, arrows: [arrow] });
  } else {
    // Corpo a corpo (Guerreiro / Tank)
    K8.Audio.play(w === 'hammer' || w === 'greatshield' ? 'hammer' : 'slash');
    const kb = (w === 'hammer' || w === 'greatshield') ? 145 : 75;
    this.damageNearbyMelee(world, dmg, this.char.range, kb, true);
    world.spawnParticles(this.x + this.dir * 16, this.y - 10, this.char.palette.trim, 5, 50);
  }
};

K8.Player.prototype.performSpecial = function (world) {
  const id = this.cls.characters?.[0].id;
  if (!id) return;
  this.specCd = this.char.specialCooldown;
  this.specialPoseTimer = 0.42;
  this.specialDir = this.dir;
  K8.Audio.play('special');

  if (id === 'ignis') {
    // Chuva de Meteoros
    world.addText(this.x, this.y - 26, 'CHUVA DE METEOROS!', '#fb923c');
    for (let i = 0; i < 5; i++) {
      world.projectiles.push({
        fromPlayer: true,
        kind: 'meteor',
        x: this.x + this.dir * (30 + i * 32),
        y: 35 - i * 18,
        vx: this.dir * 35,
        vy: 230,
        damage: 42,
        aoe: 36,
        life: 1.5,
      });
    }
  } else if (id === 'lyra') {
    // Nova Gelida
    world.addText(this.x, this.y - 26, 'NOVA GÉLIDA!', '#38bdf8');
    world.spawnParticles(this.x, this.y - 10, '#67e8f9', 20, 140);
    world.enemies.forEach((e) => {
      if (Math.abs(e.x - this.x) < 125) {
        e.hp -= 30;
        e.frozenTimer = 3.5;
        e.vx = (e.x >= this.x ? 1 : -1) * 90;
        world.addText(e.x, e.y - 16, 'CONGELADO', '#38bdf8');
      }
    });
    if (world.boss && Math.abs(world.boss.x - this.x) < 125 && world.boss.takeDamage(30, world)) {
      world.boss.frozenTimer = 2.5;
      world.boss.hitFlash = 0.15;
      world.addText(world.boss.x, world.boss.y - 34, '-30 CONGELADO', '#38bdf8');
    }
  } else if (id === 'kael') {
    // Saraivada Real (6 flechas)
    world.addText(this.x, this.y - 26, 'SARAIVADA REAL!', '#a3e635');
    const arrows = [];
    for (let i = 0; i < 6; i++) {
      arrows.push({
        fromPlayer: true,
        kind: 'arrow',
        x: this.x + this.dir * 6,
        y: this.y - 11,
        vx: this.dir * (255 + i * 18),
        vy: -45 + i * 14,
        gravity: 95,
        damage: 20,
        pierce: 1,
        life: 1.2,
      });
    }
    this.queuedArrows.push({ delay: this.specialPoseTimer / 2, originX: this.x, arrows });
  } else if (id === 'vesper') {
    // Virote Explosivo
    world.addText(this.x, this.y - 26, 'VIROTE EXPLOSIVO!', '#fb7185');
    world.projectiles.push({
      fromPlayer: true,
      kind: 'bolt',
      x: this.x + this.dir * 8,
      y: this.y - 11,
      vx: this.dir * 340,
      vy: 0,
      damage: 48,
      aoe: 45,
      pierce: 1,
      life: 1.0,
    });
  } else if (id === 'assassino') {
    world.addText(this.x, this.y - 30, 'PASSO SOMBRIO!', '#c4a7e7');
    world.spawnParticles(this.x, this.y - 7, '#857194', 12, 75);
    this.dashTimer = 0.32;
    this.dashHits.clear();
    this.invuln = 0.32;
  } else if (id === 'theron') {
    // Investida Giratoria
    world.addText(this.x, this.y - 26, 'INVESTIDA SOLAR!', '#fde047');
    this.dashTimer = 0.28;
    this.dashHits.clear();
    this.invuln = 0.35;
  } else if (id === 'kira') {
    // Grito de Guerra
    world.addText(this.x, this.y - 26, 'GRITO DE GUERRA!', '#ef4444');
    this.frenzyTimer = 5.0;
    world.spawnParticles(this.x, this.y - 10, '#fca5a5', 16, 100);
    world.villagers.forEach((v) => {
      if (Math.abs(v.x - this.x) < 160) {
        v.hp = Math.min(v.maxHp, v.hp + 20);
      }
    });
  } else if (id === 'bram') {
    // Egide Inabalavel
    world.addText(this.x, this.y - 26, 'ÉGIDE INABALÁVEL!', '#38bdf8');
    this.shieldTimer = 3.5;
    world.spawnParticles(this.x, this.y - 12, '#38bdf8', 14, 80);
  } else if (id === 'torin') {
    // Terremoto Runico
    world.addText(this.x, this.y - 26, 'TERREMOTO RÚNICO!', '#fbbf24');
    world.shake = 0.35;
    world.spawnParticles(this.x, this.y - 2, '#fbbf24', 22, 130);
    world.enemies.forEach((e) => {
      if (Math.abs(e.x - this.x) < 110) {
        e.hp -= 35;
        e.frozenTimer = 2.2;
        e.vx = (e.x >= this.x ? 1 : -1) * 140;
      }
    });
    if (world.boss && Math.abs(world.boss.x - this.x) < 110 && world.boss.takeDamage(35, world)) {
      world.boss.frozenTimer = 1.6;
      world.boss.hitFlash = 0.15;
      world.addText(world.boss.x, world.boss.y - 34, '-35', '#fbbf24');
    }
    // Repara muralhas proximas
    world.walls.forEach((wl) => {
      if (wl.level > 0 && Math.abs(wl.x - this.x) < 140) {
        wl.hp = Math.min(wl.maxHp, wl.hp + 60);
      }
    });
  }
};

K8.Player.prototype.performUltimate = function (world) {
  const ultimate = this.char.ultimate;
  if (!ultimate || this.ultCd > 0) return false;
  const { x, y, dir, char } = this;
  const id = this.cls.characters?.[0].id;
  this.ultCd = ultimate.cooldown;
  this.ultFx = 0.85;
  this.specialPoseTimer = 0.42;
  this.specialDir = dir;
  this.swingTimer = 0;
  K8.Audio.play('special');
  world.addText(x, y - 60, ultimate.name.toUpperCase(), char.palette.trim);
  world.spawnParticles(x, y - 12, char.palette.trim, 26, 110);
  world.shake = Math.max(world.shake || 0, 0.28);

  if (id === 'ignis') {
    for (let i = 0; i < 7; i++) {
      world.projectiles.push({
        fromPlayer: true, kind: 'meteor', x: x + dir * (28 + 49 * i), y: 130 - i * 12,
        vx: dir * 20, vy: 290, damage: 82, aoe: 52, life: 1.5,
      });
    }
  } else if (id === 'kael') {
    const arrow = {
      fromPlayer: true, kind: 'arrow', x: x + dir * 8, y: y - 9, vx: dir * 475,
      vy: 0, damage: 145, pierce: 8, life: 1.55, ultimate: true,
    };
    K8.Audio.play('bow');
    world.projectiles.push(arrow);
  } else if (id === 'theron') {
    this.damageNearbyMelee(world, 155, 95, 190, true, new Set(), x - dir * 95, true);
    this.invuln = Math.max(this.invuln, 0.5);
  } else if (id === 'bram') {
    this.shieldTimer = Math.max(this.shieldTimer, 7);
    this.damageNearbyMelee(world, 85, 70, 225, true, new Set(), x - dir * 70, true);
    for (const wall of world.walls) {
      if (wall.level > 0 && wall.hp > 0 && Math.abs(wall.x - x) <= 150) {
        wall.hp = Math.min(wall.maxHp, wall.hp + 100);
      }
    }
  } else if (id === 'assassino') {
    this.dashTimer = 0.48;
    this.ultimateDash = { direction: dir };
    this.dashHits.clear();
    this.invuln = Math.max(this.invuln, 0.55);
  }
  return true;
};

K8.Player.prototype.render = function (ctx, world, tick) {
  if (K8.PlayerRenderer && K8.PlayerRenderer.render) {
    K8.PlayerRenderer.render(this, ctx, world, tick);
  }
};

// ============================================================
// ALDEAO / ARQUEIRO / CONSTRUTOR / CAVALEIRO
// ============================================================


})();
