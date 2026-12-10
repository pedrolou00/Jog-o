import { nextEntityId } from './entity_id.js';

(function () {
// Entidade separada para manter cada responsabilidade de gameplay isolada.
window.K8 = window.K8 || {};

K8.Villager = function (role, x) {
  this.id = nextEntityId();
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

})();
