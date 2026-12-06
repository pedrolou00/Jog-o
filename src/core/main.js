// ============================================================
// CORE: INTEGRADOR PRINCIPAL & LOOP DO JOGO (ORQUESTRADOR)
// ============================================================
window.K8 = window.K8 || {};

K8.Game = (function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const GY = K8.CONFIG.GROUND_Y;
  const UW = W * K8.CONFIG.UI_SCALE;
  const UH = H * K8.CONFIG.UI_SCALE;

  let canvas, ctx;
  let uiCanvas, uiCtx;
  let state = 'title'; // 'title' | 'select' | 'play' | 'pause' | 'victory' | 'gameover'
  let tick = 0;
  let lastTime = 0;
  let victoryRevealUntil = 0;

  let selClassIdx = 0;
  let world = null;
  let player = null;
  let bannerText = '';
  let bannerTimer = 0;

  const keys = {};
  const input = {
    left: false,
    right: false,
    sprint: false,
    attack: false,
    special: false,
    interactPressed: false,
  };
  let mouseDownLeft = false;
  let mouseDownRight = false;

  function emitEvent(name, payload) {
    if (K8.Events) K8.Events.emit(name, payload);
  }

  function showBanner(txt, dur) {
    bannerText = txt;
    bannerTimer = dur || 3.0;
  }

  function spawnTestBoss() {
    if (state !== 'play' || !world || !player) return;
    if (world.boss && world.boss.hp > 0) {
      world.addText(world.boss.x, world.boss.y - 38, 'O CHEFE JÁ ESTÁ EM CAMPO!', '#4ade80');
      return;
    }
    const spawnSide = player.x > K8.CONFIG.CENTER_X ? -1 : 1;
    const bx = Math.max(150, Math.min(K8.CONFIG.WORLD_WIDTH - 150, player.x + spawnSide * 210));
    world.boss = new K8.Boss(bx);
    world.shake = 0.4;
    K8.Audio.play('bossSpawn');
    world.spawnParticles(bx, GY - 18, '#4ade80', 22, 110);
    showBanner('BOSS TESTE APARECEU: COMANDANTE CARECA!', 3.4);
    emitEvent('boss:spawned', { x: bx });
  }

  function startNewGame(classIdxOverride) {
    if (typeof classIdxOverride === 'number') selClassIdx = classIdxOverride;
    const classes = K8.CharacterRegistry.getAllClasses();
    const cls = classes[selClassIdx] || classes[0];
    const ch = cls.characters[0];

    world = new K8.World(cls.id);
    player = new K8.Player(cls, ch);

    world.villagers.push(new K8.Villager('idle', K8.CONFIG.CENTER_X - 24));
    world.villagers.push(new K8.Villager('idle', K8.CONFIG.CENTER_X + 24));

    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      world.animals.push(new K8.Animal(i % 3 === 0 ? 'deer' : 'rabbit', K8.CONFIG.CENTER_X + side * (260 + i * 110)));
    }

    state = 'play';
    K8.Audio.unlock();
    K8.Audio.startMusic();
    K8.Audio.setMood('day');
    K8.Audio.play('dawn');
    showBanner('DIA 1 — ACENDA A FOGUEIRA OU APERTE [B] PARA O BOSS TESTE!', 4.0);
    emitEvent('game:started', { heroId: ch.id, classId: cls.id, day: 1 });
  }

  // Interface publica entregue ao menu do Nicolas (desacoplado da narrativa)
  const menuActions = {
    goToSelect() {
      state = 'select';
      K8.Audio.play('select');
    },
    selectClass(i) {
      selClassIdx = i;
      K8.Audio.play('select');
    },
    startGame() {
      startNewGame();
    },
    openSettings() {
      if (K8.UI && K8.UI.Settings) K8.UI.Settings.toggleOpen();
    },
  };

  function getNearbyPrompt() {
    if (!world || !player) return null;
    const px = player.x;

    for (const c of world.camps) {
      if (c.available > 0 && Math.abs(px - c.x) < 26) {
        return {
          x: c.x, y: GY - 34, cost: 1, label: 'Recrutar Aldeão',
          action: () => {
            c.available--;
            world.villagers.push(new K8.Villager('idle', c.x));
            K8.Audio.play('recruit');
            world.addText(c.x, GY - 24, '+1 ALDEÃO', '#4ade80');
            emitEvent('villager:recruited', { x: c.x });
          },
        };
      }
    }

    if (Math.abs(px - world.base.x) < 30) {
      const tier = K8.BASE_TIERS[world.base.level];
      if (tier.cost > 0) {
        return {
          x: world.base.x, y: GY - 40 - world.base.level * 8, cost: tier.cost,
          label: 'Evoluir: ' + K8.BASE_TIERS[world.base.level + 1].name,
          action: () => {
            world.base.level++;
            const nt = K8.BASE_TIERS[world.base.level];
            world.base.maxHp = nt.maxHp;
            world.base.hp = nt.maxHp;
            K8.Audio.play('build');
            world.spawnParticles(world.base.x, GY - 20, '#facc15', 16, 90);
            showBanner(nt.name.toUpperCase() + ' CONSTRUÍDO!', 2.4);
            emitEvent('base:upgraded', { level: world.base.level, name: nt.name });
          },
        };
      }
    }

    for (const st of world.stands) {
      if (st.reqBase && world.base.level < st.reqBase) continue;
      if (Math.abs(px - st.x) < 22 && st.stock < 4) {
        return {
          x: st.x, y: GY - 28, cost: st.cost, label: 'Forjar ' + st.label,
          action: () => {
            st.stock++;
            K8.Audio.play('build');
            world.addText(st.x, GY - 24, '+1 ' + st.label.split(' ')[0], '#fde047');
            emitEvent('stand:bought', { type: st.type });
          },
        };
      }
    }

    for (const wl of world.walls) {
      if (Math.abs(px - wl.x) < 22) {
        const tier = K8.WALL_TIERS[wl.level];
        if (wl.level > 0 && wl.hp < wl.maxHp * 0.85) {
          return {
            x: wl.x, y: GY - 38, cost: 2, label: 'Reparar Muralha',
            action: () => {
              wl.hp = wl.maxHp;
              K8.Audio.play('build');
              world.addText(wl.x, GY - 28, 'MURALHA REPARADA!', '#4ade80');
            },
          };
        }
        if (tier.cost > 0 && world.base.level >= tier.reqBase) {
          return {
            x: wl.x, y: GY - 36, cost: tier.cost,
            label: 'Erguer ' + K8.WALL_TIERS[wl.level + 1].name,
            action: () => {
              wl.level++;
              const nt = K8.WALL_TIERS[wl.level];
              wl.maxHp = nt.maxHp;
              wl.hp = nt.maxHp;
              K8.Audio.play('build');
              world.spawnParticles(wl.x, GY - 15, '#cbd5e1', 12, 70);
              emitEvent('structure:built', { kind: 'wall', level: wl.level });
            },
          };
        }
      }
    }

    for (const tw of world.towers) {
      if (Math.abs(px - tw.x) < 22) {
        const tier = K8.TOWER_TIERS[tw.level];
        if (tier.cost > 0 && world.base.level >= tier.reqBase) {
          return {
            x: tw.x, y: GY - 50, cost: tier.cost,
            label: 'Construir ' + K8.TOWER_TIERS[tw.level + 1].name,
            action: () => {
              tw.level++;
              K8.Audio.play('build');
              world.spawnParticles(tw.x, GY - 24, '#fde047', 12, 75);
              emitEvent('structure:built', { kind: 'tower', level: tw.level });
            },
          };
        }
      }
    }

    if (Math.abs(px - world.farm.x) < 24 && world.farm.level < 2 && world.base.level >= 1) {
      const cost = world.farm.level === 0 ? 4 : 7;
      return {
        x: world.farm.x, y: GY - 34, cost,
        label: world.farm.level === 0 ? 'Construir Fazenda' : 'Melhorar Moinho',
        action: () => {
          world.farm.level++;
          K8.Audio.play('build');
          world.addText(world.farm.x, GY - 28, 'FAZENDA NV.' + world.farm.level, '#4ade80');
        },
      };
    }

    if (!world.stable.unlocked && Math.abs(px - world.stable.x) < 26 && world.base.level >= 1) {
      return {
        x: world.stable.x, y: GY - 34, cost: world.stable.cost,
        label: 'Montaria: Cavalo Real',
        action: () => {
          world.stable.unlocked = true;
          player.mounted = true;
          K8.Audio.play('recruit');
          showBanner('CAVALO REAL DESBLOQUEADO! (+38% VELOCIDADE)', 2.6);
        },
      };
    }

    if (Math.abs(px - world.shrine.x) < 24 && world.shrine.cooldown <= 0 && world.base.level >= 1) {
      return {
        x: world.shrine.x, y: GY - 34, cost: world.shrine.cost,
        label: 'Bênção do Santuário (+Dano & Cura)',
        action: () => {
          world.shrine.cooldown = 45;
          world.shrineBuffTimer = 35;
          player.hp = player.maxHp;
          K8.Audio.play('special');
          showBanner('BÊNÇÃO REAL ATIVA! (+30% DANO)', 2.4);
        },
      };
    }

    for (const tr of world.trees) {
      if (tr.alive && !tr.marked && Math.abs(px - tr.x) < 18) {
        return {
          x: tr.x, y: GY - tr.h - 10, cost: 1,
          label: 'Derrubar Árvore (+3 Moedas)',
          action: () => {
            tr.marked = true;
            K8.Audio.play('coinDrop');
          },
        };
      }
    }

    return null;
  }

  function tryInteract() {
    const prompt = getNearbyPrompt();
    if (!prompt) return;
    if (player.coins >= prompt.cost) {
      player.coins -= prompt.cost;
      K8.Audio.play('coinDrop');
      prompt.action();
    } else {
      K8.Audio.play('hit');
      world.addText(player.x, player.y - 26, 'PRECISA DE ' + prompt.cost + ' MOEDAS!', '#fca5a5');
    }
  }

  function explodeAOE(x, y, radius, dmg) {
    world.shake = 0.25;
    K8.Audio.play('fireball');
    world.spawnParticles(x, y - 4, '#fb923c', 16, 120);
    world.enemies.forEach((e) => {
      if (Math.abs(e.x - x) <= radius) {
        e.hp -= dmg;
        e.vx = (e.x >= x ? 1 : -1) * 90;
        world.addText(e.x, e.y - 16, '-' + dmg, '#fb923c');
      }
    });
    if (world.boss && Math.abs(world.boss.x - x) <= radius + (world.boss.tankMode ? 28 : 14) && world.boss.takeDamage(dmg, world)) {
      world.boss.hitFlash = 0.14;
      world.addText(world.boss.x, world.boss.y - 32, '-' + dmg, '#fb923c');
    }
    world.portals.forEach((pt) => {
      if (!pt.destroyed && Math.abs(pt.x - x) <= radius + 12) {
        world.damagePortal(pt, dmg);
      }
    });
  }

  function updatePlay(dt) {
    if (bannerTimer > 0) bannerTimer -= dt;
    if (world.shake > 0) world.shake -= dt;
    if (world.shrine.cooldown > 0) world.shrine.cooldown -= dt;
    if (world.shrineBuffTimer > 0) world.shrineBuffTimer -= dt;
    if (K8.Dialogues) K8.Dialogues.update(dt);

    const prevNight = world.isNight;
    world.timeOfDay += dt / K8.CONFIG.DAY_DURATION;
    if (world.timeOfDay >= 1) {
      world.timeOfDay -= 1;
      world.day++;
      world.isBloodMoon = world.day % 4 === 0;
      K8.Audio.play('dawn');
      K8.Audio.setMood('day');
      showBanner('AMANHECER DO DIA ' + world.day, 2.6);
      emitEvent('day:dawn', { day: world.day, isBloodMoon: world.isBloodMoon });

      const baseInc = K8.BASE_TIERS[world.base.level].income;
      const farmInc = world.farm.level * 4;
      const totalInc = baseInc + farmInc;
      if (totalInc > 0) {
        for (let i = 0; i < totalInc; i++) {
          world.spawnCoin(world.base.x + (Math.random() - 0.5) * 26, GY - 22);
        }
        world.addText(world.base.x, GY - 44, '+' + totalInc + ' MOEDAS (RENDA)', '#fde047');
      }
    }

    world.isNight = world.timeOfDay >= K8.CONFIG.DAY_RATIO;
    if (!prevNight && world.isNight) {
      K8.Audio.play('night');
      K8.Audio.setMood('night');
      showBanner(world.isBloodMoon ? 'LUA DE SANGUE! ONDA FORTE SE APROXIMA!' : 'ANOITECEU! DEFENDA AS MURALHAS!', world.isBloodMoon ? 3.2 : 2.8);
      world.portals.forEach((p) => { p.spawnTimer = 1.0; });
      emitEvent('night:started', { day: world.day, isBloodMoon: world.isBloodMoon });
    }

    player.update(dt, input, world);

    if (input.attack && (player.cls.id === 'guerreiro' || player.cls.id === 'tank') && player.swingTimer > 0.16) {
      world.animals.forEach((a) => {
        if (Math.abs(a.x - player.x) < 40) a.hp -= 20;
      });
    }

    if (input.interactPressed) {
      tryInteract();
      input.interactPressed = false;
    }

    const targetCam = Math.max(0, Math.min(K8.CONFIG.WORLD_WIDTH - W, player.x - W / 2));
    world.cameraX += (targetCam - world.cameraX) * Math.min(1, dt * 8);

    // Particulas ambientais na fogueira e santuario
    if (Math.random() < dt * 8) {
      world.spawnParticles(world.base.x + (Math.random() - 0.5) * 8, GY - 10, Math.random() < 0.5 ? '#fde047' : '#fb923c', 1, 24);
    }
    if (world.shrine.cooldown <= 0 && Math.random() < dt * 4) {
      world.spawnParticles(world.shrine.x + (Math.random() - 0.5) * 14, GY - 22, '#38bdf8', 1, 18);
    }

    // Fisica de queda das arvores derrubadas
    world.trees.forEach((tr) => {
      if (tr.falling) {
        tr.fallVel += dt * 4.5;
        tr.fallAngle += tr.fallDir * tr.fallVel * dt;
        if (Math.abs(tr.fallAngle) >= Math.PI / 2) {
          tr.falling = false;
          tr.alive = false;
          tr.stump = true;
          world.shake = Math.max(world.shake, 0.16);
          K8.Audio.play('build');
          for (let k = 0; k < 3; k++) {
            world.spawnParticles(tr.x + tr.fallDir * (12 + k * 10), GY - 4, k === 0 ? '#78350f' : '#22c55e', 6, 75);
          }
          for (let c = 0; c < 3; c++) {
            world.spawnCoin(tr.x + tr.fallDir * 14, GY - 12);
          }
          world.addText(tr.x, GY - 22, '+3 MOEDAS', '#fde047');
          emitEvent('tree:chopped', { x: tr.x });
        }
      }
    });

    world.camps.forEach((c) => {
      if (c.available < 2) {
        c.timer -= dt;
        if (c.timer <= 0) {
          c.available++;
          c.timer = 16;
        }
      }
    });

    if (!world.isNight && world.animals.length < 12) {
      world.bushes.forEach((b) => {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.timer = 16 + Math.random() * 14;
          if (Math.random() < 0.55) {
            world.animals.push(new K8.Animal(Math.random() < 0.25 ? 'deer' : 'rabbit', b.x));
          }
        }
      });
    }

    if (world.isNight) {
      const waveRate = Math.max(1.2, 4.1 - world.day * 0.42) * (world.isBloodMoon ? 0.62 : 1);
      world.portals.forEach((pt) => {
        if (pt.destroyed) return;
        pt.spawnTimer -= dt;
        if (pt.spawnTimer <= 0 && world.enemies.length < 36) {
          pt.spawnTimer = waveRate + Math.random() * 1.1;
          const count = (world.isBloodMoon || world.day >= 3) && Math.random() < 0.45 ? 2 : 1;
          for (let k = 0; k < count; k++) {
            const r = Math.random();
            let kind = 'greedling';
            if ((world.day >= 2 && r > 0.5) || r > 0.78) kind = 'masked';
            if ((world.day >= 3 || world.isBloodMoon) && r > 0.84) kind = 'breeder';
            world.enemies.push(new K8.Enemy(kind, pt.x + k * 8 * -pt.side, pt.side, world.day, false));
          }
        }
      });
    }

    world.portals.forEach((pt) => {
      if (pt.hitFlash > 0) pt.hitFlash -= dt;
      if (pt.hitCool > 0) pt.hitCool -= dt;
      if (pt.defendCd > 0) pt.defendCd -= dt;
      if (!pt.destroyed && pt.hp <= 0) {
        pt.destroyed = true;
        pt.destroyedAt = tick;
        K8.Audio.play('victory');
        world.shake = 0.45;
        world.spawnParticles(pt.x, GY - 20, '#e879f9', 30, 140);
        for (let i = 0; i < 10; i++) world.spawnCoin(pt.x, GY - 24);
        showBanner('PORTAL DA GANÂNCIA DESTRUÍDO!', 3.2);
        const destroyedCount = world.portals.filter((p) => p.destroyed).length;
        emitEvent('portal:destroyed', {
          portalId: pt.id,
          destroyedCount,
          remaining: world.portals.length - destroyedCount,
        });
      }
    });

    if (world.portals.every((pt) => pt.destroyed)) {
      state = 'victory';
      victoryRevealUntil = tick + 2.7;
      emitEvent('game:victory', { day: world.day });
      return;
    }

    if (world.boss) {
      world.boss.beginTankPhase(world);
      if (world.boss.hp > 0) {
        world.boss.update(dt, world, player);
      } else {
        K8.Audio.play('bossDefeat');
        world.shake = 0.5;
        world.spawnParticles(world.boss.x, GY - 16, '#4ade80', 30, 140);
        for (let i = 0; i < 15; i++) world.spawnCoin(world.boss.x, GY - 20);
        showBanner('BOSS TESTE DERROTADO! +15 MOEDAS!', 3.2);
        emitEvent('boss:defeated', { day: world.day });
        world.boss = null;
      }
    }

    world.towers.forEach((tw) => {
      if (tw.level <= 0) return;
      tw.cd = (tw.cd || 0) - dt;
      if (tw.cd <= 0) {
        const target = world.enemies.find((e) => Math.abs(e.x - tw.x) < 220) ||
          (world.boss && Math.abs(world.boss.x - tw.x) < 220 ? world.boss : null);
        if (target) {
          tw.cd = tw.level === 1 ? 1.15 : 0.65;
          const dir = target.x >= tw.x ? 1 : -1;
          world.projectiles.push({
            fromPlayer: true,
            kind: 'arrow',
            x: tw.x,
            y: GY - (tw.level === 1 ? 38 : 50),
            vx: dir * 265,
            vy: 15,
            gravity: 35,
            damage: 14,
            pierce: 1,
            life: 0.9,
          });
        }
      }
    });

    world.villagers.forEach((v) => v.update(dt, world));
    world.villagers = world.villagers.filter((v) => v.hp > 0);

    world.animals.forEach((a) => a.update(dt));
    for (let i = world.animals.length - 1; i >= 0; i--) {
      const a = world.animals[i];
      if (a.hp <= 0) {
        const drop = a.kind === 'deer' ? 3 : 1;
        for (let c = 0; c < drop; c++) world.spawnCoin(a.x, GY - 10);
        world.spawnParticles(a.x, GY - 5, '#fef08a', 5, 50);
        world.animals.splice(i, 1);
      }
    }

    world.enemies.forEach((e) => e.update(dt, world, player));
    for (let i = world.enemies.length - 1; i >= 0; i--) {
      const e = world.enemies[i];
      if (e.hp <= 0) {
        if (!e.fled) {
          world.spawnParticles(e.x, GY - 8, '#c084fc', 8, 75);
          if (e.kind === 'breeder') {
            const side = e.x < K8.CONFIG.CENTER_X ? -1 : 1;
            world.enemies.push(new K8.Enemy('greedling', e.x - 8, side, world.day, e.guardian));
            world.enemies.push(new K8.Enemy('greedling', e.x + 8, side, world.day, e.guardian));
          }
          if (Math.random() < 0.65 || e.kind !== 'greedling') {
            world.spawnCoin(e.x, GY - 12);
          }
        }
        world.enemies.splice(i, 1);
      }
    }

    for (let i = world.projectiles.length - 1; i >= 0; i--) {
      const p = world.projectiles[i];
      p.life -= dt;
      if (p.gravity) p.vy += p.gravity * dt;

      if (p.homing && (world.enemies.length > 0 || world.boss)) {
        let best = null, bd = 150;
        world.enemies.forEach((e) => {
          const d = Math.hypot(e.x - p.x, (e.y - 8) - p.y);
          if (d < bd) { bd = d; best = e; }
        });
        if (world.boss && world.boss.hp > 0) {
          const d = Math.hypot(world.boss.x - p.x, (world.boss.y - 14) - p.y);
          if (d < bd) best = world.boss;
        }
        if (best) {
          const ang = Math.atan2((best.y - 10) - p.y, best.x - p.x);
          p.vx += Math.cos(ang) * 420 * dt;
          p.vy += Math.sin(ang) * 420 * dt;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let remove = p.life <= 0;

      if (!p.fromPlayer) {
        if (Math.abs(p.x - player.x) < 13 && Math.abs(p.y - (player.y - 12)) < 16) {
          if (player.shieldTimer > 0) {
            K8.Audio.play('hammer');
            world.addText(player.x, player.y - 28, p.kind === 'tankShell' ? 'DISPARO BLOQUEADO!' : 'BONECA BLOQUEADA!', '#38bdf8');
          } else if (player.invuln <= 0) {
            player.hp -= p.damage;
            player.invuln = 0.65;
            world.shake = 0.25;
            K8.Audio.play('playerHit');
            world.addText(player.x, player.y - 26, '-' + p.damage + ' VIDA', '#f472b6');
          }
          world.spawnParticles(p.x, p.y, p.kind === 'tankShell' ? '#fb923c' : '#ec4899', 10, 90);
          remove = true;
        } else if (p.y >= GY - 2) {
          world.spawnParticles(p.x, GY - 4, p.kind === 'tankShell' ? '#fb923c' : '#f472b6', 8, 70);
          remove = true;
        }
      } else {
        if (p.y >= GY) {
          if (p.aoe) explodeAOE(p.x, GY, p.aoe, p.damage);
          remove = true;
        }

        if (!remove) {
          for (const e of world.enemies) {
            if (Math.abs(e.x - p.x) < 10 && Math.abs((e.y - 7) - p.y) < 12) {
              if (p.aoe) {
                explodeAOE(p.x, p.y, p.aoe, p.damage);
                remove = true;
                break;
              } else {
                e.hp -= p.damage;
                e.vx = (p.vx >= 0 ? 1 : -1) * 45;
                world.spawnParticles(p.x, p.y, '#fde047', 4, 55);
                world.addText(e.x, e.y - 18, '-' + p.damage, '#fca5a5');
                K8.Audio.play('hit');
                p.pierce = (p.pierce || 1) - 1;
                if (p.pierce <= 0) { remove = true; break; }
              }
            }
          }
        }

        if (!remove && world.boss && world.boss.hp > 0) {
          const b = world.boss;
          if (Math.abs(b.x - p.x) < (b.tankMode ? 28 : 14) && p.y > GY - (b.tankMode ? 49 : 30)) {
            if (p.aoe) {
              explodeAOE(p.x, p.y, p.aoe, p.damage);
            } else if (b.takeDamage(p.damage, world)) {
              b.hitFlash = 0.1;
              world.spawnParticles(p.x, p.y, '#fde047', 6, 70);
              world.addText(b.x, b.y - 32, '-' + p.damage, '#fca5a5');
              K8.Audio.play('hit');
            }
            remove = true;
          }
        }

        if (!remove) {
          for (const pt of world.portals) {
            if (!pt.destroyed && Math.abs(pt.x - p.x) < 16 && p.y > GY - 48) {
              world.damagePortal(pt, p.damage);
              remove = true;
              break;
            }
          }
        }

        if (!remove) {
          for (const a of world.animals) {
            if (Math.abs(a.x - p.x) < 9 && Math.abs((a.y - 5) - p.y) < 10) {
              a.hp -= p.damage;
              remove = true;
              break;
            }
          }
        }
      }

      if (remove) world.projectiles.splice(i, 1);
    }

    for (let i = world.coins.length - 1; i >= 0; i--) {
      const c = world.coins[i];
      c.age += dt;
      c.vy += K8.CONFIG.GRAVITY * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.y >= GY - 2) {
        c.y = GY - 2;
        c.vy = -c.vy * 0.35;
        c.vx *= 0.7;
        if (Math.abs(c.vy) < 15) c.vy = 0;
      }
      if (c.age > c.pickupDelay && Math.abs(c.x - player.x) < 18) {
        player.coins++;
        K8.Audio.play('coin');
        world.coins.splice(i, 1);
      }
    }

    updateParticles(dt);

    for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
      const ft = world.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 18 * dt;
      if (ft.life <= 0) world.floatingTexts.splice(i, 1);
    }

    if (player.hp <= 0) {
      state = 'gameover';
      K8.Audio.play('gameover');
      emitEvent('game:gameover', { day: world.day });
    }
  }

  function updateParticles(dt) {
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const pt = world.particles[i];
      pt.life -= dt;
      pt.vy += 220 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) world.particles.splice(i, 1);
    }
  }

  function renderPlay() {
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
    }
    world.renderBackground(ctx, tick);
    world.renderStructures(ctx, tick);
    world.renderEntitiesAndEffects(ctx, tick);
    player.render(ctx, world, tick);
    ctx.restore();

    world.renderWaterReflection(ctx, canvas, tick);
    K8.UI.HUD.renderWorldOverlays(uiCtx, world, player, getNearbyPrompt(), bannerText, bannerTimer);
    if (state === 'pause') K8.UI.Menu.renderPause(uiCtx);
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    tick += dt;

    input.left = !!(keys['KeyA'] || keys['ArrowLeft']);
    input.right = !!(keys['KeyD'] || keys['ArrowRight']);
    input.sprint = !!(keys['ShiftLeft'] || keys['ShiftRight']);
    input.attack = !!(keys['Space'] || keys['KeyJ'] || mouseDownLeft);
    input.special = !!(keys['KeyK'] || mouseDownRight);

    const settingsOpen = K8.UI && K8.UI.Settings && K8.UI.Settings.isOpen();
    if (state === 'play' && !settingsOpen) updatePlay(dt);

    uiCtx.clearRect(0, 0, UW, UH);

    const classes = K8.CharacterRegistry.getAllClasses();
    if (state === 'title') K8.UI.Menu.renderTitle(ctx, uiCtx, tick, classes);
    else if (state === 'select') K8.UI.Menu.renderSelect(ctx, uiCtx, tick, classes, selClassIdx);
    else if (state === 'play' || state === 'pause') renderPlay();
    else if (state === 'victory') {
      if (tick < victoryRevealUntil) {
        world.shake = Math.max(0, world.shake - dt);
        updateParticles(dt);
        renderPlay();
      } else {
        K8.UI.Menu.renderEnd(uiCtx, true, world, player);
      }
    }
    else if (state === 'gameover') K8.UI.Menu.renderEnd(uiCtx, false, world, player);

    if (K8.UI && K8.UI.Settings) K8.UI.Settings.render(uiCtx, UW, UH);

    requestAnimationFrame(loop);
  }

  function init() {
    canvas = document.getElementById('gameCanvas');
    canvas.width = UW;
    canvas.height = UH;
    ctx = canvas.getContext('2d');
    ctx.setTransform(K8.CONFIG.UI_SCALE, 0, 0, K8.CONFIG.UI_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;

    uiCanvas = document.getElementById('uiCanvas');
    uiCanvas.width = UW;
    uiCanvas.height = UH;
    uiCtx = uiCanvas.getContext('2d');

    K8.CharacterRegistry.init();
    K8.Sprites.init();
    if (K8.Quests && K8.Quests.init) K8.Quests.init();
    if (K8.Story && K8.Story.init) K8.Story.init();

    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
      K8.Audio.unlock();

      if (e.code === 'KeyM') {
        K8.Audio.toggleMute();
        if (K8.UI && K8.UI.Settings) K8.UI.Settings.syncButtons();
      }
      if (e.code === 'KeyO') {
        if (K8.UI && K8.UI.Settings) K8.UI.Settings.toggleOpen();
        return;
      }
      if (K8.UI && K8.UI.Settings && K8.UI.Settings.isOpen()) {
        if (e.code === 'Escape') K8.UI.Settings.setOpen(false);
        return;
      }

      if (state === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') menuActions.goToSelect();
        return;
      }

      if (state === 'select') {
        const classes = K8.CharacterRegistry.getAllClasses();
        if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          menuActions.selectClass((selClassIdx + 1) % classes.length);
        } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          menuActions.selectClass((selClassIdx + classes.length - 1) % classes.length);
        } else if (e.code === 'Enter' || e.code === 'Space') {
          startNewGame();
        }
        return;
      }

      if (state === 'play') {
        if (e.code === 'KeyE' || e.code === 'KeyS' || e.code === 'ArrowDown') {
          input.interactPressed = true;
        } else if (e.code === 'KeyF' && K8.Dialogues) {
          K8.Dialogues.advance();
        } else if (e.code === 'KeyB') {
          spawnTestBoss();
        } else if (e.code === 'Escape') {
          state = 'pause';
        }
      } else if (state === 'pause') {
        if (e.code === 'Escape') state = 'play';
        else if (e.code === 'KeyR') state = 'select';
      } else if (state === 'victory' || state === 'gameover') {
        if (e.code === 'Enter' || e.code === 'KeyR') state = 'select';
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });

    canvas.addEventListener('mousedown', (e) => {
      K8.Audio.unlock();
      const rect = canvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * UW;
      const my = ((e.clientY - rect.top) / rect.height) * UH;

      if (K8.UI && K8.UI.Settings && K8.UI.Settings.isOpen()) {
        K8.UI.Settings.handleClick(mx, my, UW, UH);
        return;
      }

      const classes = K8.CharacterRegistry.getAllClasses();
      if (state === 'title') {
        K8.UI.Menu.handleTitleClick(mx, my, menuActions);
        return;
      }
      if (state === 'select') {
        K8.UI.Menu.handleSelectClick(mx, my, classes, menuActions);
        return;
      }
      if (state === 'play') {
        if (e.button === 0) mouseDownLeft = true;
        if (e.button === 2) mouseDownRight = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) mouseDownLeft = false;
      if (e.button === 2) mouseDownRight = false;
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    requestAnimationFrame(loop);
  }

  return { init, spawnTestBoss, startNewGame };
})();

window.addEventListener('DOMContentLoaded', () => {
  K8.Game.init();
});
