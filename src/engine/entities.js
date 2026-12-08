// ============================================================
// KINGDOM 8-BIT - Jogador, Aldeoes, Animais e Inimigos
// ============================================================
window.K8 = window.K8 || {};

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
  this.mounted = false;

  this.atkCd = 0;
  this.specCd = 0;
  this.ultCd = 0;
  this.ultFx = 0;
  this.invuln = 0;
  this.swingTimer = 0;
  this.swingDuration = 0;
  this.swingDir = 1;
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
};

K8.Player.prototype.update = function (dt, input, world) {
  const GY = K8.CONFIG.GROUND_Y;

  if (this.eaten) return;

  if (this.atkCd > 0) this.atkCd -= dt;
  if (this.specCd > 0) this.specCd -= dt;
  if (this.ultCd > 0) this.ultCd -= dt;
  if (this.ultFx > 0) this.ultFx -= dt;
  if (this.invuln > 0) this.invuln -= dt;
  if (this.swingTimer > 0) this.swingTimer -= dt;
  if (this.specialPoseTimer > 0) this.specialPoseTimer -= dt;
  if (this.shieldTimer > 0) this.shieldTimer -= dt;
  if (this.frenzyTimer > 0) this.frenzyTimer -= dt;

  if (this.grabbedByBoss || this.trappedInMouth) {
    if (this.grabbedByBoss) this.y = GY;
    this.jumping = false;
    this.vx = 0;
    this.dashTimer = 0;
    this.swingTimer = 0;
    return;
  }

  // Atordoado / lancado para cima pelo golpe no chao do Comandante
  if (this.stunTimer > 0 || (this.y < GY && !this.jumping)) {
    this.jumping = false;
    if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);
    this.vy += 420 * dt;
    this.y += this.vy * dt;
    this.x += this.vx * dt;
    this.vx *= Math.pow(0.22, dt);
    this.x = Math.max(80, Math.min(K8.CONFIG.WORLD_WIDTH - 80, this.x));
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
    this.knockbackTimer = Math.max(0, this.knockbackTimer - dt);
    this.x += this.vx * dt;
    this.vx *= Math.pow(0.06, dt);
    this.x = Math.max(80, Math.min(K8.CONFIG.WORLD_WIDTH - 80, this.x));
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

  const isSprinting = Boolean(input.sprint) && move !== 0 && this.stamina > 2;
  if (isSprinting) {
    this.stamina = Math.max(0, this.stamina - dt * 28);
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
  const maxX = world.bossArena?.maxX ?? K8.CONFIG.WORLD_WIDTH - 80;
  this.x = Math.max(minX, Math.min(maxX, this.x));
  const distance = Math.abs(this.x - dashStart);
  this.walkDistance = (this.walkDistance + distance) % 144;
  if (input.jumpPressed && !this.jumping && !this.mounted && !this.halved && !dashing && this.y >= GY) {
    this.jumping = true;
    this.vy = -178;
  }
  if (this.jumping) {
    this.y += this.vy * dt + K8.CONFIG.GRAVITY * dt * dt / 2;
    this.vy += K8.CONFIG.GRAVITY * dt;
    if (this.y >= GY && this.vy >= 0) {
      this.jumping = false;
      this.y = GY;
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

K8.Player.prototype.damageNearbyMelee = function (world, dmg, reach, knockback, hitPortal, swingHits, originX = this.x, ultimate = false) {
  const minX = Math.min(this.x, originX) - (this.dir > 0 ? 10 : reach);
  const maxX = Math.max(this.x, originX) + (this.dir > 0 ? reach : 10);
  const overlaps = (target, halfWidth) => target.x + halfWidth >= minX && target.x - halfWidth <= maxX;
  const canHit = (target) => !swingHits?.has(target);
  const damage = Math.round(dmg);
  let hitAny = false;

  world.enemies.forEach((e) => {
    if (e.hp > 0 && overlaps(e, K8.enemyHitbox(e).halfWidth) && Math.abs(e.y - this.y) < 35 && canHit(e)) {
      if (ultimate || e.hitBySwing <= 0) {
        e.hp -= damage;
        e.vx = this.dir * knockback;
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
      b.vx = this.dir * (knockback * 0.35);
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
      s.vx = this.dir * (knockback * 0.45);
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
let NEXT_UID = 1;

K8.Villager = function (role, x) {
  this.id = NEXT_UID++;
  this.role = role || 'idle'; // idle | archer | builder | knight
  this.x = x;
  this.y = K8.CONFIG.GROUND_Y;
  this.vx = 0;
  this.dir = 1;
  this.maxHp = role === 'knight' ? 85 : 35;
  this.hp = this.maxHp;
  this.cd = Math.random() * 0.5;
  this.patrolSide = Math.random() < 0.5 ? -1 : 1;
};

K8.Villager.prototype.update = function (dt, world) {
  const CX = K8.CONFIG.CENTER_X;
  if (this.cd > 0) this.cd -= dt;
  if (this.stunTimer > 0) {
    this.stunTimer = Math.max(0, this.stunTimer - dt);
    this.x += (this.vx || 0) * dt;
    this.vx = (this.vx || 0) * Math.pow(0.06, dt);
    this.x = Math.max(90, Math.min(K8.CONFIG.WORLD_WIDTH - 90, this.x));
    return;
  }

  // Idle procura ferramentas compradas nas oficinas
  if (this.role === 'idle') {
    const stand = world.stands.find((s) => s.stock > 0 && (!s.reqBase || world.base.level >= s.reqBase));
    if (stand) {
      this.moveToward(stand.x, 42, dt);
      if (Math.abs(this.x - stand.x) < 10 && stand.stock > 0) {
        stand.stock--;
        this.role = stand.type;
        this.maxHp = this.role === 'knight' ? 85 : 40;
        this.hp = this.maxHp;
        K8.Audio.play('recruit');
        const roleNames = { archer: 'ARQUEIRO', builder: 'CONSTRUTOR', knight: 'CAVALEIRO' };
        world.addText(this.x, this.y - 18, (roleNames[this.role] || this.role.toUpperCase()) + '!', '#4ade80');
      }
      return;
    }
    const target = CX + this.patrolSide * 28;
    if (Math.abs(this.x - target) > 8) this.moveToward(target, 34, dt);
    else this.vx = 0;
    return;
  }

  // Construtor: repara muralhas, derruba arvores marcadas
  if (this.role === 'builder') {
    const damagedWall = world.walls.find((w) => w.level > 0 && w.hp < w.maxHp);
    if (damagedWall && (!world.isNight || Math.abs(damagedWall.x - CX) < 260)) {
      this.moveToward(damagedWall.x, 48, dt);
      if (Math.abs(this.x - damagedWall.x) < 14 && this.cd <= 0) {
        this.cd = 0.5;
        damagedWall.hp = Math.min(damagedWall.maxHp, damagedWall.hp + 15);
        world.spawnParticles(damagedWall.x, this.y - 10, '#fde047', 3, 40);
      }
      return;
    }

    const markedTree = !world.isNight && world.trees.find((t) => t.alive && !t.falling && t.marked);
    if (markedTree) {
      this.moveToward(markedTree.x, 50, dt);
      if (Math.abs(this.x - markedTree.x) < 12 && this.cd <= 0) {
        this.cd = 0.45;
        markedTree.chopProgress += 1;
        world.spawnParticles(markedTree.x, this.y - 10, '#a16207', 4, 45);
        if (markedTree.chopProgress >= 3) {
          markedTree.falling = true;
          markedTree.fallDir = markedTree.x >= this.x ? 1 : -1;
          markedTree.fallAngle = 0;
          markedTree.fallVel = 0.35;
          K8.Audio.play('build');
        }
      }
      return;
    }

    // Recolhe perto da base
    const home = CX + this.patrolSide * 45;
    if (Math.abs(this.x - home) > 10) this.moveToward(home, 42, dt);
    else this.vx = 0;
    return;
  }

  // Arqueiro: atira na Ganancia ou caca animais de dia
  if (this.role === 'archer') {
    const targetEnemy = world.enemies.find((e) => Math.abs(e.x - this.x) < 175);
    if (targetEnemy) {
      this.vx = 0;
      this.dir = targetEnemy.x >= this.x ? 1 : -1;
      if (this.cd <= 0) {
        this.cd = 0.95;
        world.projectiles.push({
          fromPlayer: true,
          kind: 'arrow',
          x: this.x + this.dir * 5,
          y: this.y - 9,
          vx: this.dir * 250,
          vy: -16,
          gravity: 45,
          damage: world.shrineBuffTimer > 0 ? 15 : 11,
          pierce: 1,
          life: 0.9,
        });
      }
      return;
    }

    if (!world.isNight) {
      const prey = world.animals.find((a) => Math.abs(a.x - this.x) < 180);
      if (prey) {
        this.dir = prey.x >= this.x ? 1 : -1;
        if (Math.abs(prey.x - this.x) > 110) {
          this.moveToward(prey.x, 45, dt);
        } else {
          this.vx = 0;
          if (this.cd <= 0) {
            this.cd = 1.1;
            world.projectiles.push({
              fromPlayer: true,
              kind: 'arrow',
              x: this.x + this.dir * 5,
              y: this.y - 9,
              vx: this.dir * 240,
              vy: -12,
              gravity: 40,
              damage: 10,
              pierce: 1,
              life: 0.85,
            });
          }
        }
        return;
      }
    }

    // Guarda atras da muralha do seu lado
    const defX = world.getActiveDefenseLine(this.patrolSide) - this.patrolSide * 22;
    if (Math.abs(this.x - defX) > 12) this.moveToward(defX, 48, dt);
    else {
      this.vx = 0;
      this.dir = this.patrolSide;
    }
    return;
  }

  // Cavaleiro: patrulha na frente da muralha e combate corpo a corpo
  if (this.role === 'knight') {
    const enemy = world.enemies.find((e) => Math.abs(e.x - this.x) < 140);
    if (enemy) {
      if (Math.abs(enemy.x - this.x) > 18) {
        this.moveToward(enemy.x, 62, dt);
      } else {
        this.vx = 0;
        this.dir = enemy.x >= this.x ? 1 : -1;
        if (this.cd <= 0) {
          this.cd = 0.65;
          enemy.hp -= world.shrineBuffTimer > 0 ? 22 : 16;
          enemy.vx = this.dir * 65;
          world.spawnParticles(enemy.x, enemy.y - 8, '#e2e8f0', 4, 50);
        }
      }
      return;
    }

    const postX = world.getActiveDefenseLine(this.patrolSide) + this.patrolSide * 18;
    if (Math.abs(this.x - postX) > 10) this.moveToward(postX, 52, dt);
    else {
      this.vx = 0;
      this.dir = this.patrolSide;
    }
  }
};

K8.Villager.prototype.moveToward = function (tx, spd, dt) {
  const dx = tx - this.x;
  this.dir = dx >= 0 ? 1 : -1;
  this.vx = this.dir * spd;
  this.x += this.vx * dt;
};

// ============================================================
// INIMIGO GANANCIA (GREED)
// ============================================================
K8.Enemy = function (kind, x, side, dayScale, guardian) {
  this.id = NEXT_UID++;
  this.kind = kind || 'greedling'; // greedling | masked | breeder
  this.x = x;
  this.y = K8.CONFIG.GROUND_Y;
  this.dir = side < 0 ? 1 : -1;
  this.vx = 0;
  this.guardian = !!guardian;

  const mult = 1 + (dayScale - 1) * 0.28;
  if (this.kind === 'greedling') {
    this.maxHp = Math.round(44 * mult);
    this.speed = 74;
    this.damage = 14;
  } else if (this.kind === 'masked') {
    this.maxHp = Math.round(95 * mult);
    this.speed = 62;
    this.damage = 22;
  } else {
    this.maxHp = Math.round(240 * mult);
    this.speed = 44;
    this.damage = 34;
  }
  this.hp = this.maxHp;
  this.atkCd = 0;
  this.frozenTimer = 0;
  this.hitBySwing = 0;
  this.walking = false;
};

K8.Enemy.prototype.update = function (dt, world, player) {
  this.walking = false;
  if (this.atkCd > 0) this.atkCd -= dt;
  if (this.frozenTimer > 0) this.frozenTimer -= dt;
  if (this.hitBySwing > 0) this.hitBySwing = Math.max(0, this.hitBySwing - dt);

  // Friccao de knockback
  this.x += this.vx * dt;
  this.vx *= Math.pow(0.05, dt);

  // De dia, invasores noturnos fogem de volta para o portal (guardioes do portal ficam!)
  if (!world.isNight && !this.guardian) {
    const targetPortal = this.x < K8.CONFIG.CENTER_X ? world.portals[0] : world.portals[1];
    this.dir = targetPortal.x >= this.x ? 1 : -1;
    this.x += this.dir * this.speed * 1.3 * dt;
    this.walking = true;
    if (Math.abs(this.x - targetPortal.x) < 18) {
      this.hp = 0;
      this.fled = true;
    }
    return;
  }

  const slow = this.frozenTimer > 0 ? 0.35 : 1;
  // Guardiao foca no jogador ou aldeoes proximos ao portal
  const targetX = this.guardian ? player.x : K8.CONFIG.CENTER_X;
  const toCenter = targetX >= this.x ? 1 : -1;
  this.dir = toCenter;

  // Verifica muralha bloqueando o caminho
  const blockingWall = world.walls.find(
    (w) => w.level > 0 && w.hp > 0 && Math.abs(w.x - this.x) < 14
  );
  if (blockingWall) {
    if (this.atkCd <= 0) {
      this.atkCd = 0.85;
      blockingWall.hp = Math.max(0, blockingWall.hp - this.damage);
      world.spawnParticles(blockingWall.x, this.y - 10, '#a8a29e', 4, 50);
      if (blockingWall.hp <= 0) {
        K8.Audio.play('build');
        world.addText(blockingWall.x, this.y - 24, 'MURALHA CAIU!', '#ef4444');
      }
    }
    return;
  }

  // Verifica jogador por perto
  if (Math.abs(player.x - this.x) < 16) {
    if (this.atkCd <= 0) {
      this.atkCd = 0.9;
      if (player.shieldTimer > 0) {
        // Escudo de Bram reflete e empurra!
        this.hp -= 18;
        this.vx = -toCenter * 130;
        K8.Audio.play('hammer');
        world.addText(player.x, player.y - 24, 'BLOQUEADO!', '#38bdf8');
      } else if (player.invuln <= 0) {
        player.hp -= this.damage;
        player.invuln = 0.65;
        K8.Audio.play('playerHit');
        world.shake = 0.22;
        if (player.coins > 0) {
          player.coins--;
          world.spawnCoin(player.x, player.y - 14, -toCenter * 60, -110);
        }
        world.addText(player.x, player.y - 24, '-' + this.damage + ' VIDA', '#ef4444');
      }
    }
    return;
  }

  // Verifica aldeoes por perto
  const victim = world.villagers.find((v) => Math.abs(v.x - this.x) < 14);
  if (victim) {
    if (this.atkCd <= 0) {
      this.atkCd = 0.9;
      victim.hp -= this.damage;
      world.spawnParticles(victim.x, victim.y - 8, '#ef4444', 3, 40);
    }
    return;
  }

  // Ataca base central se chegou no centro
  if (world.base.level > 0 && Math.abs(world.base.x - this.x) < 22) {
    if (this.atkCd <= 0) {
      this.atkCd = 1.0;
      world.base.hp = Math.max(0, world.base.hp - this.damage);
      world.spawnParticles(world.base.x, this.y - 12, '#f97316', 4, 50);
    }
    return;
  }

  // Avanca em direcao ao reino
  this.x += toCenter * this.speed * slow * dt;
  this.walking = true;
};

// ============================================================
// ANIMAIS (COELHO & CERVO - CAÇA DIURNA)
// ============================================================
K8.Animal = function (kind, x) {
  this.kind = kind || 'rabbit';
  this.x = x;
  this.y = K8.CONFIG.GROUND_Y;
  this.dir = Math.random() < 0.5 ? -1 : 1;
  this.vx = 0;
  this.hp = kind === 'deer' ? 24 : 8;
  this.moveTimer = 1 + Math.random() * 2;
};

K8.Animal.prototype.update = function (dt) {
  this.moveTimer -= dt;
  if (this.moveTimer <= 0) {
    this.moveTimer = 1.2 + Math.random() * 2.2;
    if (Math.random() < 0.45) {
      this.vx = 0;
    } else {
      this.dir = Math.random() < 0.5 ? -1 : 1;
      this.vx = this.dir * (this.kind === 'deer' ? 42 : 28);
    }
  }
  this.x += this.vx * dt;
  this.x = Math.max(320, Math.min(K8.CONFIG.WORLD_WIDTH - 320, this.x));
};

// ============================================================
// BOSS TESTE: COMANDANTE CARECA (3 FASES: COMBATE -> BONECAS -> TANQUE)
// ============================================================
K8.Boss = function (x) {
  this.name = 'COMANDANTE CARECA';
  this.subtitle = 'Fase 1 • Combate Corpo a Corpo';
  this.x = x;
  this.y = K8.CONFIG.GROUND_Y;
  this.vx = 0;
  this.dir = -1;
  this.maxHp = 1100;
  this.hp = 1100;
  this.speed = 58;
  this.phase = 1; // 1: Combate (sprites novos) | 2: Lancador de Bonecas | 3: Tanque
  this.introTimer = 0;
  this.combatSkillIdx = 0;
  this.combatCd = 1.1;
  this.combatAction = null; // 'punch' | 'kick' | 'dash' | 'slam' | 'guard' | 'laugh'
  this.combatTimer = 0;
  this.combatHitDone = false;
  this.guardTimer = 0;
  this.throwCd = 1.4;
  this.throwAnim = 0;
  this.throwWindup = 0;
  this.dollMisses = 0;
  this.tankMode = false;
  this.tankIntro = 0;
  this.tankActionIdx = 0;
  this.tankChargeTimer = 0;
  this.tankChargeHit = false;
  this.tankWindupMode = 'shell';
  this.hitFlash = 0;
  this.hitCool = 0;
  this.frozenTimer = 0;
};

K8.Boss.prototype.beginDollPhase = function (world) {
  if (this.phase >= 2 || this.hp > this.maxHp * 0.65) return;
  this.phase = 2;
  this.subtitle = 'Fase 2 • Arremessador de Bonecas';
  this.combatAction = null;
  this.combatTimer = 0;
  this.guardTimer = 0;
  this.throwCd = 1.0;
  this.throwWindup = 0;
  this.throwAnim = 0;
  world.shake = 0.35;
  world.spawnParticles(this.x, this.y - 16, '#f472b6', 20, 90);
  world.addText(this.x, this.y - 44, 'FASE 2: LANÇADOR DE BONECAS!', '#f472b6');
  K8.Dialogues?.playCommanderVoice('phase2');
};

K8.Boss.prototype.beginTankPhase = function (world) {
  if (this.tankMode || this.hp > this.maxHp * 0.32) return;
  this.phase = 3;
  this.tankMode = true;
  this.tankIntro = 1.15;
  this.subtitle = 'Fase 3 • Comandante no Tanque';
  this.hp = this.maxHp;
  this.combatAction = null;
  this.combatTimer = 0;
  this.guardTimer = 0;
  this.throwWindup = 0;
  this.throwAnim = 0;
  this.throwCd = 1.8;
  this.vx = 0;
  this.frozenTimer = 0;
  world.shake = 0.45;
  world.spawnParticles(this.x, this.y - 8, '#caa581', 24, 100);
  world.addText(this.x, this.y - 56, 'FASE 3: MODO TANQUE!', '#fbbf24');
  K8.Events?.emit('boss:tank', { x: this.x });
};

K8.Boss.prototype.takeDamage = function (amount, world) {
  if (this.hp <= 0 || this.tankIntro > 0 || this.introTimer > 0) return false;
  const dmg = this.guardTimer > 0 ? Math.max(1, Math.round(amount * 0.35)) : amount;
  if (this.guardTimer > 0) {
    world.addText(this.x, this.y - 40, 'BLOQUEADO!', '#94a3b8');
    world.spawnParticles(this.x + this.dir * 8, this.y - 18, '#e2e8f0', 6, 60);
  }
  this.hp -= dmg;
  this.beginDollPhase(world);
  this.beginTankPhase(world);
  return true;
};

K8.Boss.prototype.triggerCombatSkill = function (world, player) {
  const skills = ['punch', 'kick', 'dash', 'slam', 'guard', 'laugh'];
  const skill = skills[this.combatSkillIdx % skills.length];
  this.combatSkillIdx++;
  this.combatAction = skill;
  this.combatHitDone = false;

  if (skill === 'punch') {
    this.combatTimer = 0.38;
    this.combatCd = 0.95;
    this.vx = this.dir * 95;
    K8.Audio.play('slash');
    K8.Dialogues?.playCommanderVoice('punch');
    world.addText(this.x, this.y - 40, 'SOCO DIRETO!', '#fde047');
  } else if (skill === 'kick') {
    this.combatTimer = 0.44;
    this.combatCd = 1.05;
    this.vx = this.dir * 85;
    K8.Audio.play('slash');
    K8.Dialogues?.playCommanderVoice('kick');
    world.addText(this.x, this.y - 40, 'CHUTE ALTO!', '#fb923c');
  } else if (skill === 'dash') {
    this.combatTimer = 0.52;
    this.combatCd = 1.1;
    this.vx = this.dir * 195;
    K8.Audio.play('hit');
    K8.Dialogues?.playCommanderVoice('dash');
    world.addText(this.x, this.y - 40, 'INVESTIDA!', '#4ade80');
  } else if (skill === 'slam') {
    this.combatTimer = 0.65;
    this.combatCd = 1.6;
    this.vx = 0;
    K8.Dialogues?.playCommanderVoice('slam');
    world.addText(this.x, this.y - 44, 'ESMAGAR CHÃO!', '#ef4444');
  } else if (skill === 'guard') {
    this.combatTimer = 0.75;
    this.guardTimer = 0.75;
    this.combatCd = 0.85;
    this.vx = 0;
    K8.Dialogues?.playCommanderVoice('guard');
    world.addText(this.x, this.y - 40, 'GUARDA!', '#94a3b8');
  } else if (skill === 'laugh') {
    this.combatTimer = 0.7;
    this.combatCd = 0.8;
    this.vx = 0;
    K8.Dialogues?.playCommanderVoice('laugh');
    world.addText(this.x, this.y - 42, 'HAHAHA! A COROA É MINHA!', '#facc15');
  }
};

K8.Boss.prototype.update = function (dt, world, player) {
  if (this.introTimer > 0) {
    this.introTimer = Math.max(0, this.introTimer - dt);
    this.walking = false;
    this.vx = 0;
    return;
  }
  if (this.tankIntro > 0) {
    this.tankIntro = Math.max(0, this.tankIntro - dt);
    this.vx = 0;
    this.frozenTimer = 0;
    return;
  }
  if (this.combatCd > 0) this.combatCd -= dt;
  if (this.guardTimer > 0) this.guardTimer = Math.max(0, this.guardTimer - dt);
  if (this.throwCd > 0) this.throwCd -= dt;
  if (this.throwAnim > 0) this.throwAnim -= dt;
  if (this.hitFlash > 0) this.hitFlash -= dt;
  if (this.hitCool > 0) this.hitCool = Math.max(0, this.hitCool - dt);
  if (this.frozenTimer > 0) this.frozenTimer -= dt;

  // Friccao de knockback / investida
  this.x += this.vx * dt;
  this.vx *= Math.pow(0.05, dt);

  const dx = player.x - this.x;
  const dist = Math.abs(dx);
  const centerDx = world.base.x - this.x;
  const centerDist = Math.abs(centerDx);
  const slow = this.frozenTimer > 0 ? 0.45 : 1;
  const previousX = this.x;

  // Nao consegue passar por muralhas sem destrui-las primeiro
  const toCenterDir = centerDx >= 0 ? 1 : -1;
  const blockingWall = world.walls.find(
    (w) => w.level > 0 && w.hp > 0 && Math.abs(w.x - this.x) < 22 && (w.x - this.x) * toCenterDir >= -4
  );
  if (blockingWall && !this.tankChargeTimer) {
    this.dir = blockingWall.x >= this.x ? 1 : -1;
    this.walking = false;
    if (this.phase === 1) {
      if (this.combatCd <= 0) {
        this.combatCd = 0.75;
        blockingWall.hp = Math.max(0, blockingWall.hp - 48);
        this.combatAction = 'slam';
        this.combatTimer = 0.4;
        K8.Audio.play('hammer');
        world.spawnParticles(blockingWall.x, this.y - 12, '#a8a29e', 10, 80);
        if (blockingWall.hp <= 0) {
          K8.Audio.play('build');
          world.addText(blockingWall.x, this.y - 28, 'MURALHA DESTRUÍDA!', '#ef4444');
        }
      }
    } else if (this.throwCd <= 0) {
      this.throwCd = 0.9;
      blockingWall.hp = Math.max(0, blockingWall.hp - (this.tankMode ? 85 : 50));
      this.throwAnim = 0.25;
      K8.Audio.play(this.tankMode ? 'tankShell' : 'dollThrow');
      world.spawnParticles(blockingWall.x, this.y - 12, '#fb923c', 10, 80);
      if (blockingWall.hp <= 0) {
        K8.Audio.play('build');
        world.addText(blockingWall.x, this.y - 28, 'MURALHA DESTRUÍDA!', '#ef4444');
      }
    }
    return;
  }

  // FASE 1: Combate corpo a corpo indo para o centro pegar a coroa
  if (this.phase === 1) {
    if (this.combatTimer > 0) {
      this.walking = false;
      this.combatTimer = Math.max(0, this.combatTimer - dt * slow);
      const elapsed = (this.combatAction === 'slam' ? 0.65 : 0.45) - this.combatTimer;

      if (!this.combatHitDone) {
        if (this.combatAction === 'punch' && elapsed >= 0.14) {
          this.combatHitDone = true;
          if (dist < 48 && player.invuln <= 0) {
            const dmg = player.shieldTimer > 0 ? 7 : 20;
            player.hp = Math.max(0, player.hp - dmg);
            player.invuln = 0.65;
            player.launchUp(-95, 1.35, this.dir * 120);
            K8.Audio.play('playerHit');
            world.addText(player.x, player.y - 24, '-' + dmg + ' ATORDOADO!', '#ef4444');
          }
        } else if (this.combatAction === 'kick' && elapsed >= 0.16) {
          this.combatHitDone = true;
          if (dist < 52 && player.invuln <= 0) {
            const dmg = player.shieldTimer > 0 ? 9 : 25;
            player.hp = Math.max(0, player.hp - dmg);
            player.invuln = 0.65;
            player.knockbackTimer = 0.36;
            player.vx = this.dir * 340;
            K8.Audio.play('playerHit');
            world.addText(player.x, player.y - 24, '-' + dmg + ' CHUTÃO!', '#fb923c');
          }
        } else if (this.combatAction === 'dash') {
          world.villagers.forEach((v) => {
            if (!v.stunTimer && Math.abs(v.x - this.x) < 28 && (v.x - this.x) * this.dir >= -6) {
              v.stunTimer = 1.6;
              v.vx = this.dir * 150;
              world.addText(v.x, v.y - 18, 'DERRUBADO!', '#fb923c');
            }
          });
          if (dist < 34 && player.invuln <= 0) {
            this.combatHitDone = true;
            const dmg = player.shieldTimer > 0 ? 8 : 22;
            player.hp = Math.max(0, player.hp - dmg);
            player.invuln = 0.7;
            player.launchUp(-130, 1.45, this.dir * 170);
            K8.Audio.play('playerHit');
            world.addText(player.x, player.y - 24, '-' + dmg + ' DERRUBADO!', '#ef4444');
          }
        } else if (this.combatAction === 'slam' && elapsed >= 0.25) {
          this.combatHitDone = true;
          world.shake = 0.6;
          K8.Audio.play('hammer');
          world.spawnParticles(this.x, this.y - 4, '#d6d3d1', 26, 130);
          world.spawnParticles(this.x, this.y - 2, '#facc15', 14, 95);
          if (dist < 82) {
            const dmg = player.shieldTimer > 0 ? 9 : 24;
            player.hp = Math.max(0, player.hp - dmg);
            player.invuln = 0.85;
            player.launchUp(-240, 1.55, (dx >= 0 ? 1 : -1) * 85);
            K8.Audio.play('playerHit');
            world.addText(player.x, player.y - 28, 'ATORDOADO!', '#facc15');
          }
        }
      }
      if (this.combatTimer === 0) this.combatAction = null;
      this.x = Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, this.x));
      return;
    }

    // Anda na direcao do centro para pegar a coroa; se o jogador estiver perto, combate!
    if (dist < 76) {
      this.dir = dx >= 0 ? 1 : -1;
      if (dist > 38) this.x += this.dir * this.speed * 1.1 * slow * dt;
      if (this.combatCd <= 0) this.triggerCombatSkill(world, player);
    } else {
      const targetDir = centerDist > 26 ? (centerDx >= 0 ? 1 : -1) : (dx >= 0 ? 1 : -1);
      this.dir = targetDir;
      if (centerDist > 26) {
        this.x += this.dir * this.speed * slow * dt;
      } else if (this.combatCd <= 0) {
        // Chegou no centro: usa habilidades tentando pegar a coroa
        this.triggerCombatSkill(world, player);
      }
    }
    this.x = Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, this.x));
    this.walking = this.x !== previousX;
    return;
  }

  // FASE 2 & 3: Lancador de Bonecas / Modo Tanque
  if (this.tankMode && this.tankChargeTimer > 0) {
    this.tankChargeTimer = Math.max(0, this.tankChargeTimer - dt * slow);
    this.vx = this.dir * 235 * slow;
    this.walking = true;
    if (Math.random() < dt * 18) {
      world.spawnParticles(this.x - this.dir * 18, this.y - 2, '#94a3b8', 2, 45);
    }
    if (!this.tankChargeHit && Math.abs(player.x - this.x) < 34 && player.invuln <= 0) {
      this.tankChargeHit = true;
      const dmg = player.shieldTimer > 0 ? 9 : 26;
      player.hp = Math.max(0, player.hp - dmg);
      player.invuln = 0.75;
      player.launchUp(-175, 1.35, this.dir * 220);
      world.shake = 0.45;
      K8.Audio.play('playerHit');
      world.addText(player.x, player.y - 28, '-' + dmg + ' ATROPELADO!', '#ef4444');
    }
    this.x = Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, this.x));
    return;
  }

  this.dir = dx >= 0 ? 1 : -1;

  if (this.throwWindup > 0) {
    this.walking = false;
    this.throwWindup = Math.max(0, this.throwWindup - dt * slow);
    if (this.throwWindup === 0) {
      if (this.tankMode) {
        if (this.tankWindupMode === 'charge') {
          this.tankChargeTimer = 0.85;
          this.tankChargeHit = false;
          K8.Audio.play('tankShell');
          K8.Dialogues?.playCommanderVoice('tank_charge');
        } else {
          this.fireTankShell(world, player);
        }
      } else {
        this.releaseDoll(world, player);
      }
    }
    return;
  }

  // Mantem distancia media ou avanca para jogar a boneca
  if (dist > 145) {
    this.x += this.dir * this.speed * slow * dt;
  } else if (dist < 65) {
    this.x -= this.dir * (this.speed * 0.7) * slow * dt;
  }
  this.x = Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, this.x));
  this.walking = this.x !== previousX;

  // Arremessa uma boneca ou dispara/acelera o tanque na direcao do jogador!
  if (this.throwCd <= 0 && dist < 340) {
    this.throwCd = this.hp < this.maxHp * 0.45 ? 1.45 : 2.1;
    this.throwWindup = this.tankMode ? 0.58 : 0.42;
    if (this.tankMode) {
      this.tankActionIdx++;
      this.tankWindupMode = this.tankActionIdx % 2 === 0 ? 'charge' : 'shell';
      world.addText(
        this.x,
        this.y - 55,
        this.tankWindupMode === 'charge' ? 'ACELERANDO TANQUE!' : 'PREPARAR… FOGO!',
        this.tankWindupMode === 'charge' ? '#f97316' : '#f472b6'
      );
    } else {
      world.addText(this.x, this.y - 36, this.dollMisses >= 2 ? 'CHUVA DE BONECAS!' : 'LÁ VAI A BONECA!', '#f472b6');
    }
  }
};

K8.Boss.prototype.fireTankShell = function (world, player) {
  this.throwAnim = 0.24;
  const x = this.x + this.dir * Math.min(32, Math.abs(player.x - this.x) * 0.75);
  const y = this.y - 27;
  const dx = player.x - x;
  const flight = Math.max(0.16, Math.abs(dx) / 270);
  K8.Audio.play('tankShell');
  K8.Dialogues?.playCommanderVoice('tank_fire');
  world.shake = 0.22;
  world.projectiles.push({ fromPlayer: false, kind: 'tankShell', x, y, vx: dx / flight,
    vy: (player.y - 10 - y) / flight, damage: 30, life: 1.4 });
};

K8.Boss.prototype.releaseDollRain = function (world, player) {
  this.throwAnim = 0.35;
  K8.Audio.play('special');
  K8.Audio.play('dollThrow');
  K8.Dialogues?.playCommanderVoice('doll_rain');
  world.shake = 0.35;
  const count = 7;
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * 34;
    const tx = Math.max(100, Math.min(K8.CONFIG.WORLD_WIDTH - 100, player.x + offset));
    world.projectiles.push({
      fromPlayer: false,
      kind: 'doll',
      isRain: true,
      x: tx,
      y: this.y - 125 - (i % 3) * 18,
      vx: (Math.random() - 0.5) * 28,
      vy: 30 + i * 8,
      gravity: 340,
      damage: 18,
      spin: 0,
      life: 2.2,
    });
  }
};

K8.Boss.prototype.releaseDoll = function (world, player) {
  if (this.dollMisses >= 2) {
    this.dollMisses = 0;
    this.releaseDollRain(world, player);
    return;
  }
  this.throwAnim = 0.29;
  K8.Audio.play('dollThrow');
  K8.Dialogues?.playCommanderVoice('doll');

  const x = this.x + this.dir * 17;
  const dx = player.x - x;
  const flightTime = Math.max(0.55, Math.min(1.15, Math.abs(dx) / 210));
  world.projectiles.push({
    fromPlayer: false,
    kind: 'doll',
    x,
    y: this.y - 22,
    vx: dx / flightTime,
    vy: -0.5 * 360 * flightTime,
    gravity: 360,
    damage: 22,
    spin: 0,
    life: 2.2,
  });
};

K8.Boss.prototype.render = function (ctx, world, tick) {
  const cam = world.cameraX;
  const sx = Math.round(this.x - cam);
  const sy = Math.round(this.y);
  if (sx < -60 || sx > K8.CONFIG.WIDTH + 60) return;

  if (this.tankMode) {
    const frame = this.tankIntro > 0.55 ? 'charge' : this.tankIntro > 0 ? 'intro'
      : this.throwAnim > 0 ? 'fire' : this.hitFlash > 0 ? 'hit'
        : this.hp <= this.maxHp * 0.23 ? 'burning' : this.walking ? 'charge' : 'idle';
    const recoil = this.throwAnim > 0 ? this.dir * 2 : 0;
    K8.Sprites.draw(ctx, 'boss_tank_' + frame, sx - recoil, sy, this.dir, 1, 0);
    return;
  }

  // Sombra grande no chao
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(sx - 12, sy - 1, 24, 3);

  ctx.save();
  if (this.hitFlash > 0) ctx.globalAlpha = 0.65;
  const hitJitter = this.hitFlash > 0 ? -this.dir : 0;

  if (this.phase === 1) {
    let frame = this.walking ? (Math.floor(tick * 8) % 2 === 0 ? 'combat_dash' : 'combat_idle') : 'combat_idle';
    if (this.combatAction === 'punch') frame = 'combat_punch';
    else if (this.combatAction === 'kick') frame = 'combat_kick';
    else if (this.combatAction === 'dash') frame = 'combat_dash';
    else if (this.combatAction === 'slam') frame = 'combat_slam';
    else if (this.combatAction === 'guard') frame = 'combat_guard';
    else if (this.combatAction === 'laugh') frame = 'combat_laugh';
    K8.Sprites.draw(ctx, 'boss_careca_' + frame, sx + hitJitter, sy, this.dir, 1, 0);
  } else {
    let frame = this.walking ? K8.Sprites.walkFrame(tick, this.frozenTimer > 0 ? 5 : 9) : 'idle';
    if (this.throwWindup > 0) frame = this.throwWindup > 0.27 && this.hp < this.maxHp * 0.45 ? 'summon' : 'windup';
    else if (this.throwAnim > 0) frame = 'throw';
    else if (!this.walking && this.throwCd < 0.95 && this.throwCd > 0.60) frame = 'hold';
    else if (!this.walking && this.throwCd < 1.25 && this.throwCd >= 0.95) frame = 'taunt';
    K8.Sprites.draw(ctx, 'boss_careca_' + frame, sx + hitJitter, sy, this.dir, 1, 0);
  }
  ctx.restore();

  if (this.frozenTimer > 0) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(sx - 11, sy - 26, 22, 26);
  }
};

// ============================================================
// EXERCITO DO COMANDANTE CARECA (SOLDADOS DE ESCUDO & ATIRADORES)
// ============================================================
K8.Soldier = function (kind, variant, x, dir) {
  this.kind = kind; // 'shield' | 'shooter'
  this.variant = variant; // 'shield_pistol'|'shield_baton'|'shield_advance'|'shield_brace'|'rifle_1'|'rifle_2'|'sniper'|'rifle_3'
  this.x = x;
  this.y = K8.CONFIG.GROUND_Y;
  this.vx = 0;
  this.dir = dir || 1;
  this.isSniper = variant === 'sniper';
  this.maxHp = kind === 'shield' ? 85 : (this.isSniper ? 40 : 48);
  this.hp = this.maxHp;
  this.speed = kind === 'shield' ? 46 : (this.isSniper ? 34 : 42);
  this.atkCd = 0.5 + Math.random() * 0.6;
  this.hitFlash = 0;
  this.walking = false;
  this.bracing = false;
};

K8.Soldier.prototype.update = function (dt, world, player) {
  if (this.hp <= 0) return;
  if (this.atkCd > 0) this.atkCd -= dt;
  if (this.hitFlash > 0) this.hitFlash -= dt;

  this.x += this.vx * dt;
  this.vx *= Math.pow(0.05, dt);

  if (world.boss && world.boss.introTimer > 0) {
    this.walking = false;
    return;
  }

  const toCenter = K8.CONFIG.CENTER_X >= this.x ? 1 : -1;
  this.dir = toCenter;
  this.bracing = false;

  // Verifica muralha bloqueando na frente — nao passa sem destruir!
  const wallTouch = world.walls.find(
    (w) => w.level > 0 && w.hp > 0 && Math.abs(w.x - this.x) < 16 && (w.x - this.x) * toCenter >= -3
  );
  const wallInRange = world.walls.find(
    (w) => w.level > 0 && w.hp > 0 && (w.x - this.x) * toCenter > 0 && Math.abs(w.x - this.x) < (this.isSniper ? 210 : (this.kind === 'shooter' ? 140 : 18))
  );

  // Alvo vivo mais proximo (aldeao ou jogador)
  let target = null;
  let targetDist = this.kind === 'shield' ? 24 : (this.isSniper ? 245 : 165);
  const pDist = Math.abs(player.x - this.x);
  if (player.hp > 0 && pDist < targetDist && (player.x - this.x) * toCenter >= -24) {
    target = player;
    targetDist = pDist;
  }
  world.villagers.forEach((v) => {
    if (v.hp <= 0) return;
    const vd = Math.abs(v.x - this.x);
    if (vd < targetDist && (v.x - this.x) * toCenter >= -20) {
      target = v;
      targetDist = vd;
    }
  });

  if (wallTouch || (this.kind === 'shooter' && wallInRange && (!target || Math.abs(wallInRange.x - this.x) < targetDist))) {
    const w = wallTouch || wallInRange;
    this.dir = w.x >= this.x ? 1 : -1;
    this.walking = false;
    if (this.kind === 'shield') this.bracing = true;
    if (this.atkCd <= 0) {
      if (this.kind === 'shooter') {
        this.atkCd = this.isSniper ? 1.85 : 1.05;
        K8.Audio.play(this.isSniper ? 'sniperShot' : 'gunshot');
        world.projectiles.push({
          fromPlayer: false,
          kind: 'bullet',
          x: this.x + this.dir * 10,
          y: this.y - 13,
          vx: this.dir * (this.isSniper ? 380 : 280),
          vy: 0,
          damage: this.isSniper ? 16 : 9,
          life: 0.9,
        });
      } else {
        this.atkCd = 0.85;
        w.hp = Math.max(0, w.hp - 18);
        K8.Audio.play('hit');
        world.spawnParticles(w.x, this.y - 10, '#a8a29e', 5, 55);
        if (w.hp <= 0) {
          K8.Audio.play('build');
          world.addText(w.x, this.y - 24, 'MURALHA CAIU!', '#ef4444');
        }
      }
    }
    return;
  }

  if (target) {
    this.dir = target.x >= this.x ? 1 : -1;
    this.walking = false;
    if (this.kind === 'shield') {
      if (targetDist > 16) {
        this.x += this.dir * this.speed * dt;
        this.walking = true;
      } else if (this.atkCd <= 0) {
        this.atkCd = 0.9;
        if (target === player) {
          if (player.shieldTimer > 0) {
            K8.Audio.play('hammer');
          } else if (player.invuln <= 0) {
            player.hp = Math.max(0, player.hp - 10);
            player.invuln = 0.5;
            K8.Audio.play(this.variant === 'shield_pistol' ? 'gunshot' : 'playerHit');
            world.addText(player.x, player.y - 22, '-10', '#f87171');
          }
        } else {
          target.hp -= 12;
          K8.Audio.play(this.variant === 'shield_pistol' ? 'gunshot' : 'hit');
        }
      }
    } else {
      if (this.atkCd <= 0) {
        this.atkCd = this.isSniper ? 1.9 : 1.05;
        K8.Audio.play(this.isSniper ? 'sniperShot' : 'gunshot');
        world.projectiles.push({
          fromPlayer: false,
          kind: 'bullet',
          x: this.x + this.dir * 10,
          y: this.y - (this.isSniper ? 11 : 14),
          vx: this.dir * (this.isSniper ? 380 : 285),
          vy: 0,
          damage: this.isSniper ? 15 : 8,
          life: 1.0,
        });
      }
    }
    return;
  }

  // Sem obstaculos: avanca na direcao do centro
  if (Math.abs(K8.CONFIG.CENTER_X - this.x) > 22) {
    this.x += toCenter * this.speed * dt;
    this.walking = true;
  } else {
    this.walking = false;
  }
};

K8.Soldier.prototype.render = function (ctx, world, tick) {
  const cam = world.cameraX;
  const sx = Math.round(this.x - cam);
  const sy = Math.round(this.y);
  if (sx < -40 || sx > K8.CONFIG.WIDTH + 40) return;

  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(sx - 8, sy - 1, 16, 2);

  ctx.save();
  if (this.hitFlash > 0) ctx.globalAlpha = 0.65;
  const spriteKey = this.bracing ? 'soldier_shield_brace' : 'soldier_' + this.variant;
  const bob = this.walking && !this.isSniper ? (Math.floor(tick * 10) % 2 === 0 ? 0 : -1) : 0;
  K8.Sprites.draw(ctx, spriteKey, sx, sy, this.dir, 1, bob);
  ctx.restore();
};

// ============================================================
// BOSS TESTE 2: PENNYWISE (A COISA)
// ============================================================
K8.PennywiseBoss = function (x) {
  this.isPennywise = true;
  this.name = 'PENNYWISE';
  this.subtitle = 'A Coisa • Terror de Derry';
  this.x = x;
  this.y = K8.CONFIG.GROUND_Y;
  this.vx = 0;
  this.dir = -1;
  this.maxHp = 3500;
  this.hp = 3500;
  this.speed = 60;
  this.skillIdx = 0;
  this.enraged = false;
  this.comboSkill = null;
  this.comboRemaining = 0;
  this.actionCd = 1.2;
  this.action = null; // 'grab' | 'balloon' | 'deadlights' | 'dash' | 'bite'
  this.actionTimer = 0;
  this.grabState = 'none'; // 'none' | 'extend' | 'pulling'
  this.grabTimer = 0;
  this.armReach = 0;
  this.biteAnimTimer = 0;
  this.biteAnimDuration = 1.6;
  this.pendingBiteVoice = false;
  this.devourTimer = 0;
  this.giantTimer = 0;
  this.giantScale = 1;
  this.stepSoundCd = 0;
  this.leapTimer = 0;
  this.leapVy = 0;
  this.leapVx = 0;
  this.marioTriggered = false;
  this.speechWait = false;
  this.speechTimeout = 0;
  this.pendingFirstChase = false;
  this.hitFlash = 0;
  this.hitCool = 0;
  this.frozenTimer = 0;
  this.walking = false;
};

K8.PennywiseBoss.prototype.speakAndWait = function (voiceName, fallbackSec) {
  this.speechWait = true;
  this.speechTimeout = fallbackSec || 5.0;
  if (K8.Dialogues && K8.Dialogues.playPennywiseVoice) {
    K8.Dialogues.playPennywiseVoice(voiceName, () => {
      this.speechWait = false;
      this.speechTimeout = 0;
    });
  } else {
    this.speechWait = false;
    this.speechTimeout = 0;
  }
};

K8.PennywiseBoss.prototype.startGiantChase = function (world, withVoice = true) {
  this.giantTimer = 3.8;
  this.giantScale = 1.65;
  this.stepSoundCd = 0;
  K8.Audio.play('pennywiseRoar');
  K8.Audio?.playPennywiseChase?.(
    () => {
      this.giantTimer = 0;
      this.giantScale = 1;
      this.actionCd = this.enraged ? 0.45 : 1.1;
    },
    (dur) => {
      if (this.giantTimer > 0) this.giantTimer = dur;
    }
  );
  world.shake = 0.45;
  if (withVoice) world.addText(this.x, this.y - 54, 'EU VOU TE COMER!', '#ef4444');
};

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

K8.PennywiseBoss.prototype.beginTankPhase = function () {};

K8.PennywiseBoss.prototype.takeDamage = function (amount, world) {
  if (this.hp <= 0 || this.devourTimer > 0) return false;
  this.hp -= amount;
  if (this.hp > 0 && this.hp <= this.maxHp * 0.5 && !this.marioTriggered) {
    this.marioTriggered = true;
    this.grabState = 'none';
    this.giantTimer = 0;
    this.giantScale = 1;
    K8.Audio?.stopPennywiseChase?.();
    K8.Audio.play('hammer');
    K8.Audio.play('pennywiseRoar');
    K8.Dialogues?.playPennywiseVoice?.('mario');
    if (world) {
      world.shake = 0.9;
      world.spawnParticles(this.x, this.y - 6, '#ef4444', 28, 130);
      world.addText(this.x, this.y - 48, 'HORA DO PESADELO!', '#ef4444');
    }
    if (!world?.bossArena) K8.Game?.startPennywiseDream?.();
  }
  return true;
};

K8.PennywiseBoss.prototype.startDevour = function (player, world) {
  if (this.devourTimer > 0) return;
  this.devourTimer = 2.3;
  this.grabState = 'none';
  player.grabbedByBoss = false;
  player.eaten = true;
  this.x = player.x + (player.x >= this.x ? -18 : 18);
  this.dir = player.x >= this.x ? 1 : -1;
  K8.Audio.play('pennywiseScream');
  K8.Audio.play('pennywiseBite');
  K8.Audio.play('pennywiseLaugh');
  K8.Dialogues?.playPennywiseVoice?.('devour');
  world.shake = 0.8;
  world.spawnParticles(player.x, player.y - 12, '#dc2626', 28, 120);
  world.addText(this.x, this.y - 46, 'VOCÊ VAI FLUTUAR!', '#ef4444');
};

K8.PennywiseBoss.prototype.update = function (dt, world, player) {
  if (this.devourTimer > 0) {
    this.devourTimer = Math.max(0, this.devourTimer - dt);
    this.walking = false;
    this.vx = 0;
    return;
  }
  if (this.biteAnimTimer > 0) {
    this.biteAnimTimer = Math.max(0, this.biteAnimTimer - dt);
    this.walking = false;
    player.trappedInMouth = true;
    player.x = this.x + this.dir * 12;
    player.y = this.y - 6;
    if (this.biteAnimTimer === 0) {
      player.trappedInMouth = false;
      player.y = K8.CONFIG.GROUND_Y;
      if (this.pendingBiteVoice) {
        this.pendingBiteVoice = false;
        this.speakAndWait('bite', 4.8);
      }
    }
    return;
  }
  if (this.actionCd > 0) this.actionCd -= dt;
  if (this.hitFlash > 0) this.hitFlash -= dt;
  if (this.hitCool > 0) this.hitCool = Math.max(0, this.hitCool - dt);
  if (this.frozenTimer > 0) this.frozenTimer -= dt;

  this.x += this.vx * dt;
  this.vx *= Math.pow(0.06, dt);

  const dx = player.x - this.x;
  const dist = Math.abs(dx);
  const slow = this.frozenTimer > 0 ? 0.45 : 1;

  // Fica parado falando apenas quando esta em speechWait (spawn ou pos-mordida)
  if (this.speechWait) {
    this.walking = false;
    this.vx = 0;
    this.dir = dx >= 0 ? 1 : -1;
    this.speechTimeout -= dt;
    if (this.speechTimeout <= 0 || !K8.Dialogues?.isCommanderSpeaking?.()) {
      this.speechWait = false;
      this.speechTimeout = 0;
      if (this.pendingFirstChase) {
        this.pendingFirstChase = false;
        this.startGiantChase(world);
      }
    }
    return;
  }

  if (this.pendingFirstChase) {
    this.pendingFirstChase = false;
    this.startGiantChase(world);
    return;
  }

  // Poder: Pular na direcao da pessoa e segurar ao cair!
  if (this.leapTimer > 0) {
    this.walking = false;
    this.leapTimer = Math.max(0, this.leapTimer - dt);
    this.x += this.leapVx * dt;
    this.x = Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, this.x));
    this.leapVy += 720 * dt;
    this.y = Math.min(K8.CONFIG.GROUND_Y, this.y + this.leapVy * dt);
    if (this.y >= K8.CONFIG.GROUND_Y || this.leapTimer === 0) {
      this.y = K8.CONFIG.GROUND_Y;
      this.leapTimer = 0;
      this.leapVy = 0;
      world.shake = 0.45;
      world.spawnParticles(this.x, this.y - 4, '#ef4444', 14, 90);
      if (Math.abs(player.x - this.x) < 46 && player.hp > 0 && !player.grabbedByBoss) {
        this.grabState = 'pulling';
        this.grabTimer = 3.2;
        this.armReach = Math.abs(player.x - this.x);
        player.grabbedByBoss = true;
        player.grabEscapeClicks = 0;
        player.grabEscapeNeeded = 8;
        K8.Audio.play('pennywiseScream');
        K8.Audio.play('pennywiseGrab');
        world.addText(player.x, player.y - 34, 'CLIQUE ESQUERDO PARA SOLTAR!', '#ef4444');
      } else {
        this.actionCd = 1.1;
      }
    }
    return;
  }
  this.y = K8.CONFIG.GROUND_Y;

  // Poder: Crescer gigante e correr muito rapido atras do jogador fazendo barulho!
  if (this.giantTimer > 0) {
    this.giantTimer = Math.max(0, this.giantTimer - dt);
    this.giantScale = 1.65;
    this.dir = dx >= 0 ? 1 : -1;
    this.walking = true;
    const chaseSpd = this.enraged ? 230 : 195;
    this.x += this.dir * chaseSpd * slow * dt;
    this.x = Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, this.x));
    this.stepSoundCd -= dt;
    if (this.stepSoundCd <= 0) {
      this.stepSoundCd = 0.28;
      K8.Audio.play('pennywiseStep');
      world.shake = Math.max(world.shake || 0, 0.16);
      world.spawnParticles(this.x, this.y - 2, '#7f1d1d', 3, 45);
    }
    if (dist < 28 && player.hp > 0) {
      this.giantTimer = 0;
      this.giantScale = 1;
      K8.Audio?.stopPennywiseChase?.();
      this.biteAnimDuration = 1.6;
      this.biteAnimTimer = 1.6;
      this.pendingBiteVoice = true;
      this.actionCd = 1.8;
      const dmg = 30;
      player.biteCount = (player.biteCount || 0) + 1;
      player.hp = player.biteCount >= 2 ? 0 : Math.max(0, player.hp - dmg);
      player.invuln = 1.0;
      player.mounted = false;
      player.halved = true;
      player.trappedInMouth = true;
      K8.Audio?.playPennywiseBite?.(
        (dur) => {
          this.biteAnimDuration = dur;
          if (this.biteAnimTimer > 0) this.biteAnimTimer = dur;
        },
        () => {
          this.biteAnimTimer = 0;
          player.trappedInMouth = false;
          player.y = K8.CONFIG.GROUND_Y;
          if (this.pendingBiteVoice) {
            this.pendingBiteVoice = false;
            this.speakAndWait('bite', 4.8);
          }
        }
      );
      world.shake = 0.75;
      world.spawnParticles(player.x, player.y - 12, '#dc2626', 28, 120);
      world.addText(player.x, player.y - 34, '-' + dmg + ' METADE DEVORADA!', '#ef4444');
    } else if (this.giantTimer === 0) {
      this.giantScale = 1;
      this.actionCd = 1.4;
    }
    return;
  }
  this.giantScale = 1;

  // Mecanica de puxar com o braco enorme e arrastar o jogador
  if (this.grabState === 'extend') {
    this.walking = false;
    this.armReach += 420 * dt;
    if (this.armReach >= Math.min(230, dist + 10)) {
      if (dist <= 230 && player.hp > 0) {
        this.grabState = 'pulling';
        this.grabTimer = 3.4;
        player.grabbedByBoss = true;
        player.grabEscapeClicks = 0;
        player.grabEscapeNeeded = 8;
        K8.Audio.play('pennywiseGrab');
        world.addText(player.x, player.y - 34, 'CLIQUE ESQUERDO PARA SOLTAR!', '#ef4444');
      } else {
        this.grabState = 'none';
        this.armReach = 0;
        this.actionCd = 1.1;
      }
    }
    return;
  }

  if (this.grabState === 'pulling') {
    this.walking = false;
    this.dir = dx >= 0 ? 1 : -1;
    this.grabTimer -= dt;

    // Jogador conseguiu se soltar clicando com o botao esquerdo!
    if (player.grabEscapeClicks >= player.grabEscapeNeeded) {
      player.grabbedByBoss = false;
      this.grabState = 'none';
      this.armReach = 0;
      this.actionCd = 1.4;
      this.vx = -this.dir * 80;
      world.addText(player.x, player.y - 30, 'SOLTOU!', '#4ade80');
      K8.Audio.play('slash');
      return;
    }

    // Arrasta o jogador na direcao do Pennywise
    const pullDir = this.x >= player.x ? 1 : -1;
    player.x += pullDir * 72 * dt;
    this.armReach = Math.abs(player.x - this.x);
    if (Math.random() < dt * 10) {
      world.spawnParticles(player.x, player.y - 2, '#94a3b8', 1, 20);
    }

    // Se acabou o tempo ou chegou na boca do Pennywise -> MORDE E ARRANCA METADE DO CORPO, DEPOIS FALA!
    if (this.grabTimer <= 0 || Math.abs(player.x - this.x) < 26) {
      player.grabbedByBoss = false;
      this.grabState = 'none';
      this.armReach = 0;
      this.biteAnimDuration = 1.6;
      this.biteAnimTimer = 1.6;
      this.pendingBiteVoice = true;
      this.actionCd = 1.7;
      const biteDmg = 34;
      player.biteCount = (player.biteCount || 0) + 1;
      player.hp = player.biteCount >= 2 ? 0 : Math.max(0, player.hp - biteDmg);
      player.invuln = 1.0;
      player.mounted = false;
      player.halved = true;
      player.trappedInMouth = true;
      K8.Audio?.playPennywiseBite?.(
        (dur) => {
          this.biteAnimDuration = dur;
          if (this.biteAnimTimer > 0) this.biteAnimTimer = dur;
        },
        () => {
          this.biteAnimTimer = 0;
          player.trappedInMouth = false;
          player.y = K8.CONFIG.GROUND_Y;
          if (this.pendingBiteVoice) {
            this.pendingBiteVoice = false;
            this.speakAndWait('bite', 4.8);
          }
        }
      );
      world.shake = 0.7;
      world.spawnParticles(player.x, player.y - 12, '#dc2626', 28, 120);
      world.addText(player.x, player.y - 34, '-' + biteDmg + ' MORDIDA BRUTAL!', '#ef4444');
    }
    return;
  }

  this.dir = dx >= 0 ? 1 : -1;

  if (this.actionTimer > 0) {
    this.walking = false;
    this.actionTimer = Math.max(0, this.actionTimer - dt * slow);
    if (this.action === 'dash' && dist < 30 && player.invuln <= 0) {
      player.hp = Math.max(0, player.hp - 18);
      player.invuln = 0.65;
      K8.Audio.play('pennywiseBite');
      world.spawnParticles(player.x, player.y - 12, '#ef4444', 12, 80);
      world.addText(player.x, player.y - 26, '-18', '#ef4444');
    } else if (this.action === 'deadlights' && dist < 105 && Math.random() < dt * 2.2 && player.invuln <= 0) {
      player.hp = Math.max(0, player.hp - 10);
      player.invuln = 0.5;
      world.addText(player.x, player.y - 26, '-10 LUZES DA MORTE', '#f87171');
    }
    if (this.actionTimer === 0) this.action = null;
    return;
  }

  // Movimento perseguindo o jogador (muito mais rapido apos sair da ilusao)
  const prevX = this.x;
  const moveSpd = this.enraged ? 86 : this.speed;
  if (dist > 62) {
    this.x += this.dir * moveSpd * slow * dt;
  }
  this.x = Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, this.x));
  this.walking = this.x !== prevX;

  // Faz o proximo golpe e fala ao mesmo tempo (apos a ilusao: combos duplos falando so uma vez!)
  const canRepeatCombo = this.comboRemaining > 0 && this.actionCd <= 0;
  if ((canRepeatCombo || (this.actionCd <= 0 && !K8.Dialogues?.isCommanderSpeaking?.())) && dist < 265) {
    let skill;
    let speakNow = true;
    if (canRepeatCombo) {
      skill = this.comboSkill;
      this.comboRemaining--;
      speakNow = false; // Na duplicidade fala apenas uma vez
    } else {
      const skills = ['leapGrab', 'grab', 'balloon', 'giantChase', 'dash', 'deadlights'];
      skill = skills[this.skillIdx % skills.length];
      this.skillIdx++;
      if (this.enraged && skill !== 'grab' && skill !== 'deadlights') {
        this.comboSkill = skill;
        this.comboRemaining = 1;
      } else {
        this.comboSkill = null;
        this.comboRemaining = 0;
      }
    }

    if (skill === 'leapGrab' && !player.grabbedByBoss) {
      this.dir = dx >= 0 ? 1 : -1;
      const flight = this.enraged ? 0.52 : 0.65;
      this.leapTimer = flight;
      this.leapVx = Math.max(-340, Math.min(340, dx / flight));
      this.leapVy = -0.5 * 720 * flight;
      this.actionCd = this.comboRemaining > 0 ? 0.28 : (this.enraged ? 0.85 : 1.2);
      K8.Audio.play('pennywiseLeap');
      K8.Audio.play('pennywiseScream');
      if (speakNow) {
        K8.Dialogues?.playPennywiseVoice?.('leap_grab');
        world.addText(this.x, this.y - 46, 'TE PEGUEI!', '#ef4444');
      }
    } else if (skill === 'giantChase' && !player.grabbedByBoss) {
      this.startGiantChase(world, speakNow);
    } else if (skill === 'grab' && !player.grabbedByBoss && dist > 35 && dist < 225) {
      this.grabState = 'extend';
      this.armReach = 12;
      this.action = 'grab';
      K8.Audio.play('pennywiseLaugh');
      if (speakNow) {
        K8.Dialogues?.playPennywiseVoice?.('grab');
        world.addText(this.x, this.y - 44, 'EU VOU TE PEGAR!', '#ef4444');
      }
    } else if (skill === 'balloon') {
      this.action = 'balloon';
      this.actionTimer = 0.5;
      this.actionCd = this.comboRemaining > 0 ? 0.35 : (this.enraged ? 0.95 : 1.6);
      K8.Audio.play('pennywiseLaugh');
      if (speakNow) {
        K8.Dialogues?.playPennywiseVoice?.('balloon');
        world.addText(this.x, this.y - 44, 'FLUTUE COM OS BALÕES!', '#ef4444');
      }
      for (let b = 0; b < 30; b++) {
        const bx = this.x + (Math.random() - 0.5) * 20;
        const by = this.y - 18 - (b % 4) * 5;
        let vx, vy;
        if (b < 14) {
          const tdx = player.x - bx;
          const tdy = (player.y - 12) - by;
          const len = Math.max(1, Math.hypot(tdx, tdy));
          const spd = 135 + Math.random() * 65;
          vx = (tdx / len) * spd + (Math.random() - 0.5) * 24;
          vy = (tdy / len) * spd + (Math.random() - 0.5) * 18;
        } else {
          const dirSign = b % 2 === 0 ? this.dir : -this.dir;
          vx = dirSign * (115 + Math.random() * 95);
          vy = 0;
        }
        world.projectiles.push({
          fromPlayer: false,
          kind: 'balloon',
          x: bx,
          y: by,
          vx,
          vy,
          gravity: 0,
          damage: 28,
          life: 4.5 + Math.random() * 0.7,
        });
      }
    } else if (skill === 'dash') {
      this.action = 'dash';
      this.actionTimer = 0.45;
      this.actionCd = this.comboRemaining > 0 ? 0.25 : (this.enraged ? 0.75 : 1.25);
      this.vx = this.dir * (this.enraged ? 380 : 330);
      K8.Audio.play('pennywiseGrab');
    } else {
      this.action = 'deadlights';
      this.actionTimer = 1.15;
      this.actionCd = this.enraged ? 0.95 : 1.5;
      K8.Audio.play('pennywiseLaugh');
      if (speakNow) {
        K8.Dialogues?.playPennywiseVoice?.('deadlights');
        world.addText(this.x, this.y - 46, 'LUZES DA MORTE!', '#f87171');
      }
      world.spawnParticles(this.x, this.y - 20, '#ef4444', 18, 95);
    }
  }
};

K8.PennywiseBoss.prototype.render = function (ctx, world, tick) {
  const cam = world.cameraX;
  const sx = Math.round(this.x - cam);
  const sy = Math.round(this.y);
  if (sx < -80 || sx > K8.CONFIG.WIDTH + 80) return;

  // Braco enorme estendido puxando o jogador!
  if (this.grabState === 'extend' || this.grabState === 'pulling') {
    const handX = sx + this.dir * Math.round(this.armReach);
    const armY = sy - 16;
    const minX = Math.min(sx, handX);
    const len = Math.abs(handX - sx);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(minX, armY - 4, len, 8);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(minX, armY - 2, len, 4);
    ctx.fillStyle = '#dc2626';
    for (let rx = minX + 6; rx < minX + len - 6; rx += 12) {
      ctx.fillRect(rx, armY - 1, 4, 2);
    }
    // Garra gigante segurando o jogador
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(handX - 5, armY - 6, 10, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(handX + this.dir * 4, armY - 5, 3, 3);
    ctx.fillRect(handX + this.dir * 4, armY + 2, 3, 3);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(sx - 13, sy - 1, 26, 3);

  let frame = this.walking ? 'stalk' : 'idle';
  if (this.devourTimer > 0) {
    frame = this.devourTimer > 1.5 ? 'bite_wide' : (this.devourTimer > 0.7 ? 'bite_chomp' : 'bite_grin');
  } else if (this.speechWait) {
    frame = 'idle';
  } else if (this.biteAnimTimer > 0) {
    const dur = this.biteAnimDuration || 1.6;
    frame = this.biteAnimTimer > dur * 0.28 ? 'bite_wide' : 'bite_chomp';
  } else if (this.leapTimer > 0) {
    frame = 'bite_lunge';
  } else if (this.giantTimer > 0) {
    frame = Math.floor(tick * 8) % 2 === 0 ? 'bite_lunge' : 'bite_open';
  } else if (this.grabState !== 'none') {
    frame = 'cast';
  } else if (this.action === 'dash') {
    frame = 'dash';
  } else if (this.action === 'deadlights') {
    frame = 'deadlights';
  } else if (this.action === 'balloon') {
    frame = 'laugh';
  }

  ctx.save();
  if (this.hitFlash > 0) ctx.globalAlpha = 0.65;
  K8.Sprites.draw(ctx, 'pennywise_' + frame, sx, sy, this.dir, this.giantScale || 1, 0);
  ctx.restore();
};
