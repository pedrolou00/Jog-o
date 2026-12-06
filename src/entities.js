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
  this.dir = 1;

  this.maxHp = charDef.hp;
  this.hp = charDef.hp;
  this.coins = 8; // Moedas iniciais estilo Kingdom
  this.stamina = 100;
  this.maxStamina = 100;
  this.mounted = false;

  this.atkCd = 0;
  this.specCd = 0;
  this.invuln = 0;
  this.swingTimer = 0;
  this.shieldTimer = 0; // Bram special
  this.frenzyTimer = 0; // Kira special
  this.dashTimer = 0;   // Theron special
};

K8.Player.prototype.update = function (dt, input, world) {
  const GY = K8.CONFIG.GROUND_Y;

  if (this.atkCd > 0) this.atkCd -= dt;
  if (this.specCd > 0) this.specCd -= dt;
  if (this.invuln > 0) this.invuln -= dt;
  if (this.swingTimer > 0) this.swingTimer -= dt;
  if (this.shieldTimer > 0) this.shieldTimer -= dt;
  if (this.frenzyTimer > 0) this.frenzyTimer -= dt;

  // Regeneracao passiva leve perto da fogueira de dia
  if (!world.isNight && Math.abs(this.x - world.base.x) < 70 && this.hp < this.maxHp) {
    this.hp = Math.min(this.maxHp, this.hp + dt * 4);
  }

  // Movimento horizontal
  let move = 0;
  if (input.left) move -= 1;
  if (input.right) move += 1;
  if (move !== 0) this.dir = move;

  const isSprinting = input.sprint && move !== 0 && this.stamina > 2;
  if (isSprinting) {
    this.stamina = Math.max(0, this.stamina - dt * 28);
  } else {
    this.stamina = Math.min(this.maxStamina, this.stamina + dt * 22);
  }

  let spd = this.char.speed;
  if (this.mounted) spd *= 1.38;
  if (isSprinting) spd *= 1.48;
  if (this.frenzyTimer > 0) spd *= 1.25;

  if (this.dashTimer > 0) {
    this.dashTimer -= dt;
    this.vx = this.dir * 290;
    this.damageNearbyMelee(world, this.char.damage * 1.4, 34, 65, true);
  } else {
    this.vx = move * spd;
  }

  this.x += this.vx * dt;
  this.x = Math.max(80, Math.min(K8.CONFIG.WORLD_WIDTH - 80, this.x));
  this.y = GY;

  if (isSprinting && Math.random() < 0.35) {
    world.spawnParticles(this.x - this.dir * 5, GY - 1, '#a8a29e', 1, 22);
  }

  // Ataque primario (J / Espaco / Clique Esq)
  if (input.attack && this.atkCd <= 0) {
    this.performAttack(world);
  }

  // Habilidade especial da classe/personagem (K / Clique Dir)
  if (input.special && this.specCd <= 0) {
    this.performSpecial(world);
  }
};

K8.Player.prototype.damageNearbyMelee = function (world, dmg, reach, knockback, hitPortal) {
  const minX = this.dir > 0 ? this.x - 10 : this.x - reach;
  const maxX = this.dir > 0 ? this.x + reach : this.x + 10;
  let hitAny = false;

  world.enemies.forEach((e) => {
    if (e.x >= minX && e.x <= maxX && Math.abs(e.y - this.y) < 35) {
      if (!e.hitBySwing) {
        e.hp -= dmg;
        e.vx = this.dir * knockback;
        e.hitBySwing = 0.14;
        world.spawnParticles(e.x, e.y - 8, '#fde047', 4, 70);
        world.addText(e.x, e.y - 16, '-' + Math.round(dmg), '#fca5a5');
        hitAny = true;
      }
    }
  });

  if (hitPortal) {
    world.portals.forEach((pt) => {
      if (!pt.destroyed && pt.x >= minX - 12 && pt.x <= maxX + 12) {
        if (!pt.hitCool) {
          pt.hitCool = 0.18;
          if (world.damagePortal) world.damagePortal(pt, Math.round(dmg));
        }
      }
    });
  }

  if (world.boss && world.boss.hp > 0) {
    const b = world.boss;
    if (b.x >= minX - 10 && b.x <= maxX + 10 && !b.hitCool) {
      b.hp -= dmg;
      b.vx = this.dir * (knockback * 0.35);
      b.hitCool = 0.16;
      b.hitFlash = 0.12;
      world.spawnParticles(b.x, b.y - 16, '#fde047', 6, 80);
      world.addText(b.x, b.y - 32, '-' + Math.round(dmg), '#fca5a5');
      hitAny = true;
    }
  }

  if (hitAny) K8.Audio.play('hit');
};

K8.Player.prototype.performAttack = function (world) {
  const cdMult = this.frenzyTimer > 0 ? 0.65 : 1;
  const dmgMult = (world.shrineBuffTimer > 0 ? 1.3 : 1) * (this.frenzyTimer > 0 ? 1.2 : 1);
  const dmg = Math.round(this.char.damage * dmgMult);
  this.atkCd = this.char.attackCooldown * cdMult;
  this.swingTimer = 0.22;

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
    K8.Audio.play('bow');
    world.projectiles.push({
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
    });
  } else {
    // Corpo a corpo (Guerreiro / Tank)
    K8.Audio.play(w === 'hammer' || w === 'greatshield' ? 'hammer' : 'slash');
    const kb = (w === 'hammer' || w === 'greatshield') ? 145 : 75;
    this.damageNearbyMelee(world, dmg, this.char.range, kb, true);
    world.spawnParticles(this.x + this.dir * 16, this.y - 10, this.char.palette.trim, 5, 50);
  }
};

K8.Player.prototype.performSpecial = function (world) {
  this.specCd = this.char.specialCooldown;
  K8.Audio.play('special');
  const id = this.char.id;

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
    if (world.boss && world.boss.hp > 0 && Math.abs(world.boss.x - this.x) < 125) {
      world.boss.hp -= 30;
      world.boss.frozenTimer = 2.5;
      world.boss.hitFlash = 0.15;
      world.addText(world.boss.x, world.boss.y - 34, '-30 CONGELADO', '#38bdf8');
    }
  } else if (id === 'kael') {
    // Saraivada Real (6 flechas)
    world.addText(this.x, this.y - 26, 'SARAIVADA REAL!', '#a3e635');
    for (let i = 0; i < 6; i++) {
      world.projectiles.push({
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
  } else if (id === 'theron') {
    // Investida Giratoria
    world.addText(this.x, this.y - 26, 'INVESTIDA SOLAR!', '#fde047');
    this.dashTimer = 0.28;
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
    if (world.boss && world.boss.hp > 0 && Math.abs(world.boss.x - this.x) < 110) {
      world.boss.hp -= 35;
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

K8.Player.prototype.render = function (ctx, world, tick) {
  const cam = world.cameraX;
  const sx = Math.round(this.x - cam);
  const sy = Math.round(this.y);

  // Sombra em duas camadas no chao
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(sx - (this.mounted ? 12 : 8), sy - 2, this.mounted ? 24 : 16, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fillRect(sx - (this.mounted ? 9 : 6), sy - 1, this.mounted ? 18 : 12, 2);

  // Piscar se invulneravel
  if (this.invuln > 0 && Math.floor(tick * 20) % 2 === 0) return;

  const moving = Math.abs(this.vx) > 5;
  const stepFrame = moving ? (Math.floor(tick * 10) % 2 === 0 ? 'walk1' : 'walk2') : 'idle';
  const bob = moving ? Math.round(Math.sin(tick * 16) * 1) : 0;

  // Rastro espectral durante a Investida de Theron
  if (this.dashTimer > 0) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    K8.Sprites.draw(ctx, 'hero_' + this.char.id + '_walk1', sx - this.dir * 8, sy, this.dir, 1, 0);
    ctx.globalAlpha = 0.18;
    K8.Sprites.draw(ctx, 'hero_' + this.char.id + '_walk2', sx - this.dir * 16, sy, this.dir, 1, 0);
    ctx.restore();
  }

  // Capa / cachecol 8-bit esvoacante atras do heroi
  const capeSway = Math.round(Math.sin(tick * (moving ? 14 : 4)) * (moving ? 2 : 1));
  const capeX = sx - this.dir * (this.mounted ? 11 : 7) - (moving ? this.dir * 3 : 0);
  const capeY = sy - (this.mounted ? 22 : 16) + capeSway;
  ctx.fillStyle = this.char.palette.robe;
  ctx.fillRect(capeX - (this.dir > 0 ? 3 : 0), capeY, 4, 7);
  ctx.fillStyle = this.char.palette.trim;
  ctx.fillRect(capeX - (this.dir > 0 ? 4 : -1), capeY + 5, 3, 2);

  if (this.mounted) {
    const hKey = moving && Math.floor(tick * 12) % 2 === 0 ? 'horse_gallop' : 'horse_idle';
    K8.Sprites.draw(ctx, hKey, sx, sy, this.dir, 1, bob);
    K8.Sprites.draw(ctx, 'hero_' + this.char.id + '_idle', sx - this.dir * 2, sy - 7, this.dir, 1, bob);
  } else {
    K8.Sprites.draw(ctx, 'hero_' + this.char.id + '_' + stepFrame, sx, sy, this.dir, 1, 0);
  }

  // Brilho caracteristico da arma/classe em 8 bits
  const yOff = this.mounted ? -7 + bob : 0;
  if (this.char.id === 'ignis') {
    const fl = Math.floor(tick * 10) % 2;
    ctx.fillStyle = fl ? '#fde047' : '#fb923c';
    ctx.fillRect(sx + this.dir * 6, sy - 19 + yOff - fl, 2, 2);
  } else if (this.char.id === 'bram' && Math.floor(tick * 5) % 4 === 0) {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(sx + this.dir * 6, sy - 13 + yOff, 2, 2);
  } else if (this.char.id === 'theron' && Math.floor(tick * 6) % 4 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + this.dir * 6, sy - 22 + yOff, 2, 2);
  }

  // Aura dourada da bencao do Santuario
  if (world.shrineBuffTimer > 0) {
    const sp = Math.round(Math.sin(tick * 6) * 2);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.5)';
    ctx.fillRect(sx - 9, sy - 25 + yOff, 18, 1);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx + sp, sy - 27 + yOff, 2, 2);
  }

  // Efeito visual de escudo (Bram) ou frenesi (Kira)
  if (this.shieldTimer > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - 12, sy - 25, 24, 25);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.fillRect(sx - 11, sy - 24, 22, 23);
  }
  if (this.frenzyTimer > 0) {
    ctx.strokeStyle = '#ef4444';
    ctx.strokeRect(sx - 11, sy - 24, 22, 24);
  }

  // Arco de golpe corpo a corpo ou brilho de magia
  if (this.swingTimer > 0) {
    if (this.cls.id === 'guerreiro' || this.cls.id === 'tank') {
      const progress = 1 - this.swingTimer / 0.22;
      ctx.fillStyle = '#ffffff';
      const ax = this.dir > 0 ? sx + 10 : sx - 26;
      const ay = sy - 20 + Math.round(progress * 10);
      ctx.fillRect(ax, ay, 16, 2);
      ctx.fillStyle = this.char.palette.trim;
      ctx.fillRect(ax + (this.dir > 0 ? 3 : 0), ay + 2, 13, 5);
    } else {
      ctx.fillStyle = this.char.palette.gem;
      ctx.fillRect(sx + this.dir * 11, sy - 14, 4, 4);
    }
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
};

K8.Enemy.prototype.update = function (dt, world, player) {
  if (this.atkCd > 0) this.atkCd -= dt;
  if (this.frozenTimer > 0) this.frozenTimer -= dt;
  if (this.hitBySwing > 0) this.hitBySwing -= dt;

  // Friccao de knockback
  this.x += this.vx * dt;
  this.vx *= Math.pow(0.05, dt);

  // De dia, invasores noturnos fogem de volta para o portal (guardioes do portal ficam!)
  if (!world.isNight && !this.guardian) {
    const targetPortal = this.x < K8.CONFIG.CENTER_X ? world.portals[0] : world.portals[1];
    this.dir = targetPortal.x >= this.x ? 1 : -1;
    this.x += this.dir * this.speed * 1.3 * dt;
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
// BOSS TESTE: COMANDANTE CARECA DE FARDA VERDE (JOGA BONECAS!)
// ============================================================
K8.Boss = function (x) {
  this.name = 'COMANDANTE CARECA';
  this.subtitle = 'Boss Teste • Arremessador de Bonecas';
  this.x = x;
  this.y = K8.CONFIG.GROUND_Y;
  this.vx = 0;
  this.dir = -1;
  this.maxHp = 450;
  this.hp = 450;
  this.speed = 46;
  this.throwCd = 1.4;
  this.throwAnim = 0;
  this.hitFlash = 0;
  this.hitCool = 0;
  this.frozenTimer = 0;
};

K8.Boss.prototype.update = function (dt, world, player) {
  if (this.throwCd > 0) this.throwCd -= dt;
  if (this.throwAnim > 0) this.throwAnim -= dt;
  if (this.hitFlash > 0) this.hitFlash -= dt;
  if (this.hitCool > 0) this.hitCool -= dt;
  if (this.frozenTimer > 0) this.frozenTimer -= dt;

  // Friccao de knockback
  this.x += this.vx * dt;
  this.vx *= Math.pow(0.05, dt);

  const dx = player.x - this.x;
  const dist = Math.abs(dx);
  this.dir = dx >= 0 ? 1 : -1;
  const slow = this.frozenTimer > 0 ? 0.45 : 1;

  // Mantem distancia media ou avanca para jogar a boneca
  if (dist > 145) {
    this.x += this.dir * this.speed * slow * dt;
  } else if (dist < 65) {
    this.x -= this.dir * (this.speed * 0.7) * slow * dt;
  }
  this.x = Math.max(120, Math.min(K8.CONFIG.WORLD_WIDTH - 120, this.x));

  // Arremessa uma boneca na direcao do jogador!
  if (this.throwCd <= 0 && dist < 340) {
    this.throwCd = this.hp < this.maxHp * 0.45 ? 1.45 : 2.1;
    this.throwAnim = 0.35;
    K8.Audio.play('dollThrow');

    // Calcula arco parabolico mirando no jogador
    const flightTime = Math.max(0.55, Math.min(1.15, dist / 210));
    const vx = dx / flightTime;
    const vy = -0.5 * 360 * flightTime;

    world.projectiles.push({
      fromPlayer: false,
      kind: 'doll',
      x: this.x + this.dir * 12,
      y: this.y - 22,
      vx,
      vy,
      gravity: 360,
      damage: 16,
      spin: 0,
      life: 2.2,
    });
    world.addText(this.x, this.y - 36, 'LÁ VAI A BONECA!', '#f472b6');
  }
};

K8.Boss.prototype.render = function (ctx, world, tick) {
  const cam = world.cameraX;
  const sx = Math.round(this.x - cam);
  const sy = Math.round(this.y);
  if (sx < -60 || sx > K8.CONFIG.WIDTH + 60) return;

  // Sombra grande no chao
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(sx - 12, sy - 1, 24, 3);

  // Aura de Boss
  ctx.fillStyle = 'rgba(74, 222, 128, 0.14)';
  ctx.fillRect(sx - 15, sy - 32, 30, 32);

  let spriteKey = 'boss_careca_idle';
  if (this.throwAnim > 0) spriteKey = 'boss_careca_throw';
  else if (Math.abs(this.vx) < 10 && Math.floor(tick * 6) % 2 === 1) spriteKey = 'boss_careca_walk';

  K8.Sprites.draw(ctx, spriteKey, sx, sy, this.dir, 1, 0);

  if (this.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(sx - 11, sy - 26, 22, 26);
  }
  if (this.frozenTimer > 0) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(sx - 11, sy - 26, 22, 26);
  }
};
