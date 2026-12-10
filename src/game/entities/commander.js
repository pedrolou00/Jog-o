(function () {
// Entidade separada para manter cada responsabilidade de gameplay isolada.
window.K8 = window.K8 || {};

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

})();
