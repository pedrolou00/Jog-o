(function () {
// Entidade separada para manter cada responsabilidade de gameplay isolada.
window.K8 = window.K8 || {};

K8.Enemy = function (kind, x, side, dayScale, guardian) {
  this.id = K8.nextEntityId();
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
  this.running = false;
  this.turnTimer = 0;
  this.attackAnimation = 0;
  this.alternateAttack = false;
  this.inMelee = false;
};

function faceEnemy(enemy, direction) {
  if (enemy.dir === direction) return;
  enemy.dir = direction;
  enemy.turnTimer = 0.22;
}

function startEnemyAttack(enemy, cooldown) {
  enemy.atkCd = cooldown;
  enemy.attackAnimation = 0.38;
  enemy.alternateAttack = !enemy.alternateAttack;
}

function moveEnemy(enemy, world, distance) {
  const previousX = enemy.x;
  const nextX = previousX + distance;
  enemy.x = enemy.routeEnemy
    ? (world.scenario?.constrainEnemyX?.({ previousX, nextX, enemy }) ?? nextX)
    : nextX;
  return enemy.x !== previousX;
}

K8.Enemy.prototype.update = function (dt, world, player) {
  this.walking = false;
  this.running = false;
  this.inMelee = false;
  this.turnTimer = Math.max(0, this.turnTimer - dt);
  this.attackAnimation = Math.max(0, this.attackAnimation - dt);
  if (this.atkCd > 0) this.atkCd -= dt;
  if (this.frozenTimer > 0) this.frozenTimer -= dt;
  if (this.hitBySwing > 0) this.hitBySwing = Math.max(0, this.hitBySwing - dt);

  // Friccao de knockback
  if (moveEnemy(this, world, this.vx * dt)) this.vx *= Math.pow(0.05, dt);
  else this.vx = 0;

  // De dia, invasores noturnos fogem de volta para o portal (guardioes do portal ficam!)
  if (!world.isNight && !this.guardian) {
    const targetPortal = this.x < K8.CONFIG.CENTER_X ? world.portals[0] : world.portals[1];
    faceEnemy(this, targetPortal.x >= this.x ? 1 : -1);
    this.x += this.dir * this.speed * 1.3 * dt;
    this.walking = true;
    this.running = true;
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
  faceEnemy(this, toCenter);

  // Verifica muralha bloqueando o caminho
  const blockingWall = world.walls.find(
    (w) => w.level > 0 && w.hp > 0 && Math.abs(w.x - this.x) < 14
  );
  if (blockingWall) {
    this.inMelee = true;
    if (this.atkCd <= 0) {
      startEnemyAttack(this, 0.85);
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
  const verticalReach = this.routeEnemy ? world.scenario?.enemyMeleeVerticalReach : undefined;
  const playerWithinReach = verticalReach === undefined || Math.abs(player.y - this.y) <= verticalReach;
  if (playerWithinReach && Math.abs(player.x - this.x) < 16) {
    this.inMelee = true;
    if (this.atkCd <= 0) {
      startEnemyAttack(this, 0.9);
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
    this.inMelee = true;
    if (this.atkCd <= 0) {
      startEnemyAttack(this, 0.9);
      victim.hp -= this.damage;
      world.spawnParticles(victim.x, victim.y - 8, '#ef4444', 3, 40);
    }
    return;
  }

  // Ataca base central se chegou no centro
  if (world.base.level > 0 && Math.abs(world.base.x - this.x) < 22) {
    this.inMelee = true;
    if (this.atkCd <= 0) {
      startEnemyAttack(this, 1);
      world.base.hp = Math.max(0, world.base.hp - this.damage);
      world.spawnParticles(world.base.x, this.y - 12, '#f97316', 4, 50);
    }
    return;
  }

  // Avanca em direcao ao reino
  this.walking = moveEnemy(this, world, toCenter * this.speed * slow * dt);
  this.running = this.walking && slow === 1 && Math.abs(targetX - this.x) > 48;
};

// ============================================================
// ANIMAIS (COELHO & CERVO - CAÇA DIURNA)
// ============================================================

})();
