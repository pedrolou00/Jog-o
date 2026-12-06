// ============================================================
// REINO 8-BIT: NOVAS TERRAS - Loop Principal, UI HD e Boss Teste
// ============================================================
window.K8 = window.K8 || {};

K8.Game = (function () {
  const W = K8.CONFIG.WIDTH;       // 640
  const H = K8.CONFIG.HEIGHT;      // 360
  const GY = K8.CONFIG.GROUND_Y;   // 278
  const UW = W * K8.CONFIG.UI_SCALE; // 1280
  const UH = H * K8.CONFIG.UI_SCALE; // 720
  const S = K8.CONFIG.UI_SCALE;      // 2

  let canvas, ctx;
  let uiCanvas, uiCtx;
  let state = 'title'; // 'title' | 'select' | 'play' | 'pause' | 'victory' | 'gameover'
  let tick = 0;
  let lastTime = 0;

  let selClassIdx = 0;
  let selCharIdx = 0;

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
  }

  function startNewGame() {
    const cls = K8.CLASSES[selClassIdx];
    const ch = cls.characters[0];
    world = new K8.World();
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
  }

  // ============================================================
  // INTERAÇÃO ESTILO KINGDOM (Gastar Moedas com E / S)
  // ============================================================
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

  // ============================================================
  // UPDATE DO JOGO
  // ============================================================
  function updatePlay(dt) {
    if (bannerTimer > 0) bannerTimer -= dt;
    if (world.shake > 0) world.shake -= dt;
    if (world.shrine.cooldown > 0) world.shrine.cooldown -= dt;
    if (world.shrineBuffTimer > 0) world.shrineBuffTimer -= dt;

    const prevNight = world.isNight;
    world.timeOfDay += dt / K8.CONFIG.DAY_DURATION;
    if (world.timeOfDay >= 1) {
      world.timeOfDay -= 1;
      world.day++;
      world.isBloodMoon = world.day % 4 === 0;
      K8.Audio.play('dawn');
      K8.Audio.setMood('day');
      showBanner('AMANHECER DO DIA ' + world.day, 2.6);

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
      if (world.isBloodMoon) {
        showBanner('LUA DE SANGUE! ONDA FORTE SE APROXIMA!', 3.2);
      } else {
        showBanner('ANOITECEU! DEFENDA AS MURALHAS!', 2.8);
      }
      world.portals.forEach((p) => { p.spawnTimer = 1.0; });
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
        K8.Audio.play('victory');
        world.shake = 0.45;
        world.spawnParticles(pt.x, GY - 20, '#e879f9', 30, 140);
        for (let i = 0; i < 10; i++) world.spawnCoin(pt.x, GY - 24);
        showBanner('PORTAL DA GANÂNCIA DESTRUÍDO!', 3.2);
      }
    });

    if (world.portals.every((pt) => pt.destroyed)) {
      state = 'victory';
      K8.Audio.play('victory');
      return;
    }

    // Atualizar Boss Teste (Comandante Careca)
    if (world.boss) {
      if (world.boss.hp > 0) {
        world.boss.update(dt, world, player);
      } else {
        K8.Audio.play('bossDefeat');
        world.shake = 0.5;
        world.spawnParticles(world.boss.x, GY - 16, '#4ade80', 30, 140);
        for (let i = 0; i < 15; i++) world.spawnCoin(world.boss.x, GY - 20);
        showBanner('BOSS TESTE DERROTADO! +15 MOEDAS!', 3.2);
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

    // Atualizar projeteis (inclui boneca do Boss Teste)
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

      // Projetil inimigo (Boneca do Boss Careca!)
      if (!p.fromPlayer) {
        if (Math.abs(p.x - player.x) < 13 && Math.abs(p.y - (player.y - 12)) < 16) {
          if (player.shieldTimer > 0) {
            K8.Audio.play('hammer');
            world.addText(player.x, player.y - 28, 'BONECA BLOQUEADA!', '#38bdf8');
          } else if (player.invuln <= 0) {
            player.hp -= p.damage;
            player.invuln = 0.65;
            world.shake = 0.25;
            K8.Audio.play('playerHit');
            world.addText(player.x, player.y - 26, '-' + p.damage + ' VIDA', '#f472b6');
          }
          world.spawnParticles(p.x, p.y, '#ec4899', 10, 90);
          remove = true;
        } else if (p.y >= GY - 2) {
          world.spawnParticles(p.x, GY - 4, '#f472b6', 8, 70);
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

        // Acerta o Boss Teste
        if (!remove && world.boss && world.boss.hp > 0) {
          const b = world.boss;
          if (Math.abs(b.x - p.x) < 14 && p.y > GY - 30) {
            if (p.aoe) {
              explodeAOE(p.x, p.y, p.aoe, p.damage);
            } else {
              b.hp -= p.damage;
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

    for (let i = world.particles.length - 1; i >= 0; i--) {
      const pt = world.particles[i];
      pt.life -= dt;
      pt.vy += 220 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) world.particles.splice(i, 1);
    }
    for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
      const ft = world.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 18 * dt;
      if (ft.life <= 0) world.floatingTexts.splice(i, 1);
    }

    if (player.hp <= 0) {
      state = 'gameover';
      K8.Audio.play('gameover');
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
    if (world.boss && world.boss.hp > 0 && Math.abs(world.boss.x - x) <= radius + 14) {
      world.boss.hp -= dmg;
      world.boss.hitFlash = 0.14;
      world.addText(world.boss.x, world.boss.y - 32, '-' + dmg, '#fb923c');
    }
    world.portals.forEach((pt) => {
      if (!pt.destroyed && Math.abs(pt.x - x) <= radius + 12) {
        world.damagePortal(pt, dmg);
      }
    });
  }

  // ============================================================
  // AUXILIARES DE UI NITIDA EM 1280x720 (uiCtx)
  // ============================================================
  function uiBox(x, y, w, h, bg, border, radius) {
    const r = radius || 6;
    uiCtx.fillStyle = bg || 'rgba(10, 15, 30, 0.88)';
    uiCtx.strokeStyle = border || '#facc15';
    uiCtx.lineWidth = 2;
    uiCtx.beginPath();
    uiCtx.roundRect(x, y, w, h, r);
    uiCtx.fill();
    uiCtx.stroke();
  }

  function uiText(txt, x, y, size, color, align, weight) {
    uiCtx.font = `${weight || '700'} ${size}px "Segoe UI", Tahoma, sans-serif`;
    uiCtx.textAlign = align || 'center';
    uiCtx.fillStyle = 'rgba(0,0,0,0.85)';
    uiCtx.fillText(txt, x + 2, y + 2);
    uiCtx.fillStyle = color || '#f8fafc';
    uiCtx.fillText(txt, x, y);
  }

  function uiWrapText(txt, x, y, maxW, lineH, size, color, align, weight) {
    uiCtx.font = `${weight || '600'} ${size}px "Segoe UI", Tahoma, sans-serif`;
    uiCtx.textAlign = align || 'left';
    const words = txt.split(' ');
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (uiCtx.measureText(test).width > maxW && line) {
        uiText(line, x, curY, size, color, align, weight);
        line = words[i];
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line) uiText(line, x, curY, size, color, align, weight);
  }

  // ============================================================
  // RENDERIZAÇÃO DAS TELAS (Mundo 640x360 + UI HD 1280x720)
  // ============================================================
  function renderTitle() {
    // Mundo 8-bit 640x360
    const grad = ctx.createLinearGradient(0, 0, 0, GY);
    grad.addColorStop(0, '#070b1a');
    grad.addColorStop(1, '#261d52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GY);

    for (let i = 0; i < 60; i++) {
      const sx = (i * 67) % W;
      const sy = 12 + (i * 37) % 165;
      if (Math.floor(tick * 3 + i) % 3 !== 0) {
        ctx.fillStyle = 'rgba(255,255,230,0.8)';
        ctx.fillRect(sx, sy, 1, 1);
      }
    }

    // Lua cheia
    ctx.fillStyle = 'rgba(254,240,138,0.16)';
    ctx.fillRect(W / 2 - 26, 20, 52, 52);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(W / 2 - 16, 30, 32, 32);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(W / 2 - 11, 35, 22, 22);

    // Montanhas e floresta
    ctx.fillStyle = '#141736';
    for (let i = 0; i < 5; i++) {
      const mx = i * 145 - 20;
      ctx.beginPath();
      ctx.moveTo(mx, GY);
      ctx.lineTo(mx + 75, GY - 82);
      ctx.lineTo(mx + 160, GY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#133124';
    ctx.fillRect(0, GY - 22, W, 22);
    ctx.fillStyle = '#1e4d2b';
    ctx.fillRect(0, GY - 6, W, 6);

    // Fogueira
    const f = Math.floor(tick * 10) % 3;
    ctx.fillStyle = 'rgba(251,146,60,0.22)';
    ctx.fillRect(W / 2 - 52, GY - 56, 104, 56);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(W / 2 - 7, GY - 15 - f, 14, 11 + f);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(W / 2 - 3, GY - 11, 6, 7);

    // 4 classes + Boss Teste espreitando a direita!
    const previewChars = [
      K8.CLASSES[0].characters[0],
      K8.CLASSES[1].characters[0],
      K8.CLASSES[2].characters[0],
      K8.CLASSES[3].characters[0],
    ];
    previewChars.forEach((ch, idx) => {
      const px = idx < 2 ? 150 + idx * 72 : 418 + (idx - 2) * 72;
      const facing = idx < 2 ? 1 : -1;
      const frame = Math.floor(tick * 5 + idx) % 2 === 0 ? 'idle' : 'walk1';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(px - 12, GY - 6, 24, 3);
      K8.Sprites.draw(ctx, 'hero_' + ch.id + '_' + frame, px, GY - 5, facing, 2, 0);
    });

    // Agua refletindo
    ctx.fillStyle = '#081221';
    ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = 'rgba(251,146,60,0.22)';
    for (let y = 2; y < 44; y += 4) {
      const wave = Math.round(Math.sin(tick * 4 + y) * 5);
      ctx.fillRect(W / 2 - 22 + wave, GY + y, 44 - y * 0.8, 2);
    }

    // Textos nitidos em 1280x720
    uiText('REINO 8-BIT', UW / 2, 185, 64, '#facc15', 'center', '900');
    uiText('NOVAS TERRAS  •  4 CLASSES ÚNICAS & BOSS TESTE', UW / 2, 224, 22, '#e2e8f0', 'center', '700');

    if (Math.floor(tick * 2.5) % 2 === 0) {
      uiBox(UW / 2 - 220, 610, 440, 52, 'rgba(15, 23, 42, 0.92)', '#facc15', 8);
      uiText('PRESSIONE ENTER OU CLIQUE PARA JOGAR', UW / 2, 643, 20, '#fef08a', 'center', '800');
    }
  }

  function renderSelect() {
    // Fundo atmosferico 8-bit atras da interface
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#070b1a');
    bgGrad.addColorStop(1, '#121a36');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 48; i++) {
      const sx = (i * 73) % W;
      const sy = (i * 41) % H;
      if (Math.floor(tick * 2 + i) % 3 !== 0) {
        ctx.fillStyle = 'rgba(255,255,230,0.45)';
        ctx.fillRect(sx, sy, 1, 1);
      }
    }

    uiText('ESCOLHA SUA CLASSE E HERÓI', UW / 2, 46, 32, '#facc15', 'center', '900');
    uiText('Um guardião exclusivo para cada estilo de combate', UW / 2, 72, 15, '#94a3b8', 'center', '600');

    // 4 cards lado a lado (1 personagem por categoria) em 1280x720
    const cw = 288;
    const gap = 20;
    const startX = 34;

    K8.CLASSES.forEach((cls, i) => {
      const ch = cls.characters[0];
      const cx = startX + i * (cw + gap);
      const cy = 92;
      const chH = 428;
      const active = i === selClassIdx;

      uiBox(cx, cy, cw, chH, active ? 'rgba(19, 32, 66, 0.94)' : 'rgba(13, 20, 40, 0.90)', active ? cls.color : '#334155', 10);

      // Cabecalho da classe
      uiBox(cx + 12, cy + 12, cw - 24, 38, active ? cls.color : '#1e293b', active ? '#fef08a' : '#475569', 6);
      uiText(cls.name.toUpperCase(), cx + cw / 2, cy + 38, 19, active ? '#09090b' : cls.color, 'center', '900');

      // Vitrine iluminada do personagem (desenhado diretamente no uiCtx com pixel art 5x!)
      uiBox(cx + 24, cy + 60, cw - 48, 146, active ? '#091124' : '#0b1020', active ? '#475569' : '#1e293b', 8);

      const cxMid = cx + cw / 2;
      const pedY = cy + 190;
      const glow = uiCtx.createRadialGradient(cxMid, cy + 135, 6, cxMid, cy + 135, 68);
      glow.addColorStop(0, active ? cls.color + '55' : cls.color + '22');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      uiCtx.fillStyle = glow;
      uiCtx.fillRect(cx + 26, cy + 62, cw - 52, 142);

      // Pedestal de pedra/ouro
      uiCtx.fillStyle = active ? '#eab308' : '#475569';
      uiCtx.fillRect(cxMid - 48, pedY, 96, 6);
      uiCtx.fillStyle = '#334155';
      uiCtx.fillRect(cxMid - 56, pedY + 6, 112, 6);

      // Sprite 8-bit 5x nitido (sem suavizacao) diretamente na camada superior
      const frame = active && Math.floor(tick * 5) % 2 === 1 ? 'walk1' : 'idle';
      uiCtx.save();
      uiCtx.imageSmoothingEnabled = false;
      K8.Sprites.draw(uiCtx, 'hero_' + ch.id + '_' + frame, cxMid, pedY + 2, 1, 5, 0);
      uiCtx.restore();

      // Nome e titulo do heroi
      uiText(ch.name.split(',')[0], cxMid, cy + 230, 20, active ? '#fef08a' : '#e2e8f0', 'center', '900');
      uiText(ch.title, cxMid, cy + 250, 13, cls.color, 'center', '700');

      // Barras de atributos
      const stats = [
        ['VIDA', ch.hp / 240, '#ef4444', ch.hp],
        ['DANO', ch.damage / 38, '#f97316', ch.damage],
        ['VELOC', ch.speed / 130, '#22c55e', ch.speed],
        ['ALCANCE', ch.range / 260, '#38bdf8', ch.range],
      ];
      stats.forEach(([lbl, pct, col, val], si) => {
        const sy = cy + 266 + si * 22;
        uiText(lbl, cx + 16, sy + 12, 12, '#cbd5e1', 'left', '700');
        uiCtx.fillStyle = '#1e293b';
        uiCtx.fillRect(cx + 82, sy + 3, 152, 10);
        uiCtx.fillStyle = col;
        uiCtx.fillRect(cx + 82, sy + 3, Math.min(152, Math.round(152 * pct)), 10);
        uiText(String(val), cx + 272, sy + 12, 12, '#f8fafc', 'right', '700');
      });

      // Especial
      uiText('★ ' + ch.specialName, cx + 16, cy + 368, 14, '#38bdf8', 'left', '800');
      uiWrapText(ch.specialDesc, cx + 16, cy + 388, cw - 32, 16, 12, '#cbd5e1', 'left', '600');

      if (active) {
        uiBox(cx + cw / 2 - 74, cy + chH - 16, 148, 24, '#eab308', '#fef08a', 6);
        uiText('✓ SELECIONADO', cxMid, cy + chH + 1, 12, '#09090b', 'center', '900');
      }
    });

    uiBox(34, 542, UW - 68, 84, 'rgba(15, 23, 42, 0.92)', '#475569', 8);
    uiText('OBJETIVO: Evolua a Fogueira, recrute aldeões, derrube árvores [E], erga muralhas e destrua os 2 Portais!', UW / 2, 572, 16, '#fde047', 'center', '700');
    uiText('A/D ou ←/→: Mover / Escolher  |  SHIFT: Correr  |  E / S: Construir & Recrutar  |  ESPAÇO / J: Atacar  |  K: Especial  |  B: Boss Teste', UW / 2, 602, 14, '#cbd5e1', 'center', '600');

    uiBox(UW / 2 - 200, 642, 400, 56, '#15803d', '#facc15', 8);
    uiText('INICIAR AVENTURA [ENTER]', UW / 2, 678, 22, '#ffffff', 'center', '900');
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

    // Agua com reflexo em tempo real!
    world.renderWaterReflection(ctx, canvas, tick);

    // Textos flutuantes nitidos em 1280x720 (uiCtx)
    world.floatingTexts.forEach((ft) => {
      const sx = (ft.x - world.cameraX) * S;
      const sy = ft.y * S;
      if (sx < -80 || sx > UW + 80) return;
      uiText(ft.text, sx, sy, 16, ft.color, 'center', '800');
    });

    // Prompt de interacao flutuante nitido
    const prompt = getNearbyPrompt();
    if (prompt) {
      const sx = (prompt.x - world.cameraX) * S;
      const sy = prompt.y * S;
      const bw = Math.max(210, prompt.label.length * 10 + 56);
      uiBox(sx - bw / 2, sy - 58, bw, 50, 'rgba(9,9,11,0.92)', player.coins >= prompt.cost ? '#facc15' : '#ef4444', 6);
      uiText('[E] ' + prompt.label, sx, sy - 33, 15, '#f8fafc', 'center', '700');

      const dots = Math.min(prompt.cost, 12);
      const startX = sx - (dots * 12) / 2;
      for (let i = 0; i < dots; i++) {
        uiCtx.fillStyle = i < player.coins ? '#fde047' : '#52525b';
        uiCtx.fillRect(startX + i * 12, sy - 21, 8, 8);
      }
      if (prompt.cost > 12) {
        uiText('x' + prompt.cost, sx + dots * 6 + 18, sy - 13, 13, '#fde047', 'left', '800');
      }
    }

    renderHUD();

    // Barra do Boss Teste quando ativo!
    if (world.boss && world.boss.hp > 0) {
      const b = world.boss;
      uiBox(UW / 2 - 260, 626, 520, 66, 'rgba(9, 20, 14, 0.92)', '#4ade80', 8);
      uiText('BOSS TESTE: ' + b.name + '  (' + Math.ceil(b.hp) + '/' + b.maxHp + ')', UW / 2, 650, 17, '#86efac', 'center', '800');
      uiCtx.fillStyle = '#1e293b';
      uiCtx.fillRect(UW / 2 - 230, 662, 460, 16);
      uiCtx.fillStyle = '#22c55e';
      uiCtx.fillRect(UW / 2 - 230, 662, Math.max(0, Math.round(460 * (b.hp / b.maxHp))), 16);
      uiCtx.strokeStyle = '#14532d';
      uiCtx.lineWidth = 2;
      uiCtx.strokeRect(UW / 2 - 230, 662, 460, 16);
    }

    if (bannerTimer > 0) {
      uiBox(UW / 2 - 360, 102, 720, 44, 'rgba(9,9,11,0.88)', '#facc15', 8);
      uiText(bannerText, UW / 2, 130, 18, '#fef08a', 'center', '800');
    }

    if (state === 'pause') {
      uiCtx.fillStyle = 'rgba(0,0,0,0.62)';
      uiCtx.fillRect(0, 0, UW, UH);
      uiBox(UW / 2 - 220, UH / 2 - 80, 440, 160, '#0f172a', '#facc15', 10);
      uiText('JOGO PAUSADO', UW / 2, UH / 2 - 20, 28, '#facc15', 'center', '900');
      uiText('ESC: Continuar  |  R: Trocar Herói', UW / 2, UH / 2 + 28, 17, '#e2e8f0', 'center', '600');
    }
  }

  function renderHUD() {
    // Painel esquerdo: Heroi, Vida, Especial, Stamina
    uiBox(14, 12, 340, 80, 'rgba(9,9,11,0.82)', player.cls.color, 8);
    uiText(player.char.name.split(',')[0] + ' (' + player.cls.name + ')', 26, 33, 16, '#f8fafc', 'left', '800');

    // Barra VIDA
    uiCtx.fillStyle = '#27272a';
    uiCtx.fillRect(26, 42, 210, 13);
    uiCtx.fillStyle = '#ef4444';
    uiCtx.fillRect(26, 42, Math.max(0, Math.round(210 * (player.hp / player.maxHp))), 13);
    uiText(Math.ceil(player.hp) + '/' + player.maxHp, 246, 53, 13, '#ffffff', 'left', '700');

    // Barra Especial
    const specReady = player.specCd <= 0;
    const specPct = specReady ? 1 : 1 - player.specCd / player.char.specialCooldown;
    uiCtx.fillStyle = '#27272a';
    uiCtx.fillRect(26, 61, 140, 9);
    uiCtx.fillStyle = specReady ? '#38bdf8' : '#64748b';
    uiCtx.fillRect(26, 61, Math.round(140 * specPct), 9);
    uiText(specReady ? '[K] ESPECIAL PRONTO' : 'ESP: ' + Math.ceil(player.specCd) + 's', 176, 70, 12, specReady ? '#38bdf8' : '#94a3b8', 'left', '700');

    // Stamina
    uiCtx.fillStyle = '#27272a';
    uiCtx.fillRect(26, 76, 140, 5);
    uiCtx.fillStyle = '#facc15';
    uiCtx.fillRect(26, 76, Math.round(140 * (player.stamina / player.maxStamina)), 5);

    // Painel central: Dia + Minimapa do Reino
    uiBox(UW / 2 - 175, 12, 350, 80, 'rgba(9,9,11,0.82)', '#475569', 8);
    const phaseColor = world.isNight ? (world.isBloodMoon ? '#f43f5e' : '#93c5fd') : '#fde047';
    const phaseTxt = world.isNight ? (world.isBloodMoon ? 'LUA DE SANGUE' : 'NOITE') : 'DIA';
    uiText('DIA ' + world.day + '  •  ' + phaseTxt, UW / 2, 33, 16, phaseColor, 'center', '800');

    const mx = UW / 2 - 150, my = 43, mw = 300;
    uiCtx.fillStyle = '#1e293b';
    uiCtx.fillRect(mx, my, mw, 18);
    const toMap = (wx) => mx + Math.round((wx / K8.CONFIG.WORLD_WIDTH) * mw);
    uiCtx.fillStyle = '#facc15';
    uiCtx.fillRect(toMap(world.base.x) - 3, my + 2, 6, 14);
    world.walls.forEach((wl) => {
      if (wl.level > 0 && wl.hp > 0) {
        uiCtx.fillStyle = '#cbd5e1';
        uiCtx.fillRect(toMap(wl.x) - 1, my + 4, 3, 10);
      }
    });
    world.portals.forEach((pt) => {
      if (!pt.destroyed) {
        uiCtx.fillStyle = '#d946ef';
        uiCtx.fillRect(toMap(pt.x) - 3, my + 2, 6, 14);
      }
    });
    if (world.boss && world.boss.hp > 0) {
      uiCtx.fillStyle = '#22c55e';
      uiCtx.fillRect(toMap(world.boss.x) - 3, my + 1, 6, 16);
    }
    uiCtx.fillStyle = '#38bdf8';
    uiCtx.fillRect(toMap(player.x) - 2, my, 4, 18);

    uiCtx.fillStyle = '#09090b';
    uiCtx.fillRect(mx, 69, mw, 7);
    uiCtx.fillStyle = world.isNight ? '#818cf8' : '#fbbf24';
    uiCtx.fillRect(mx, 69, Math.round(mw * world.timeOfDay), 7);

    // Painel direito: Moedas & Exercito
    uiBox(UW - 354, 12, 340, 80, 'rgba(9,9,11,0.82)', '#eab308', 8);
    uiText('MOEDAS: ' + player.coins, UW - 340, 34, 18, '#fef08a', 'left', '800');

    const cnt = { idle: 0, archer: 0, builder: 0, knight: 0 };
    world.villagers.forEach((v) => cnt[v.role]++);
    uiText('ARQ: ' + cnt.archer, UW - 340, 56, 13, '#4ade80', 'left', '700');
    uiText('CON: ' + cnt.builder, UW - 260, 56, 13, '#facc15', 'left', '700');
    uiText('CAV: ' + cnt.knight, UW - 180, 56, 13, '#38bdf8', 'left', '700');
    uiText('ALD: ' + cnt.idle, UW - 100, 56, 13, '#cbd5e1', 'left', '700');

    uiText('[B] Boss Teste  •  [M] Som: ' + (K8.Audio.isMuted() ? 'DESL' : 'LIG') + '  •  [ESC] Pausa', UW - 340, 77, 12, '#94a3b8', 'left', '600');
  }

  function renderEnd(isWin) {
    uiCtx.fillStyle = 'rgba(9, 9, 11, 0.85)';
    uiCtx.fillRect(0, 0, UW, UH);
    uiBox(UW / 2 - 360, UH / 2 - 130, 720, 260, '#0f172a', isWin ? '#facc15' : '#ef4444', 12);
    uiText(isWin ? 'REINO LIBERTADO!' : 'A COROA CAIU...', UW / 2, UH / 2 - 55, 34, isWin ? '#facc15' : '#ef4444', 'center', '900');
    uiText(
      isWin
        ? 'Você destruiu os Portais da Ganância em ' + world.day + ' dias!'
        : 'Você sobreviveu por ' + world.day + ' dias com ' + player.char.name + '.',
      UW / 2,
      UH / 2 + 5,
      20,
      '#e2e8f0',
      'center',
      '600'
    );
    uiText('Pressione ENTER ou R para escolher outro herói', UW / 2, UH / 2 + 65, 17, '#94a3b8', 'center', '700');
  }

  // ============================================================
  // LOOP PRINCIPAL & EVENTOS
  // ============================================================
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    tick += dt;

    input.left = !!(keys['KeyA'] || keys['ArrowLeft']);
    input.right = !!(keys['KeyD'] || keys['ArrowRight']);
    input.sprint = !!(keys['ShiftLeft'] || keys['ShiftRight']);
    input.attack = !!(keys['Space'] || keys['KeyJ'] || mouseDownLeft);
    input.special = !!(keys['KeyK'] || mouseDownRight);

    if (state === 'play') updatePlay(dt);

    uiCtx.clearRect(0, 0, UW, UH);

    if (state === 'title') renderTitle();
    else if (state === 'select') renderSelect();
    else if (state === 'play' || state === 'pause') renderPlay();
    else if (state === 'victory') renderEnd(true);
    else if (state === 'gameover') renderEnd(false);

    requestAnimationFrame(loop);
  }

  function handleSelectClick(mx, my) {
    // Coordenadas em 1280x720 (4 cards lado a lado)
    const cw = 288;
    const gap = 20;
    const startX = 34;
    if (my >= 92 && my <= 526) {
      K8.CLASSES.forEach((_, i) => {
        const cx = startX + i * (cw + gap);
        if (mx >= cx && mx <= cx + cw) {
          selClassIdx = i;
          selCharIdx = 0;
          K8.Audio.play('select');
        }
      });
    }
    if (my >= 640 && my <= 702 && mx >= UW / 2 - 200 && mx <= UW / 2 + 200) {
      startNewGame();
    }
  }

  function init() {
    canvas = document.getElementById('gameCanvas');
    canvas.width = W;
    canvas.height = H;
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    uiCanvas = document.getElementById('uiCanvas');
    uiCanvas.width = UW;
    uiCanvas.height = UH;
    uiCtx = uiCanvas.getContext('2d');

    K8.Sprites.init();

    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
      K8.Audio.unlock();

      if (e.code === 'KeyM') {
        K8.Audio.toggleMute();
      }

      if (state === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          state = 'select';
          K8.Audio.play('select');
        }
        return;
      }

      if (state === 'select') {
        if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          selClassIdx = (selClassIdx + 1) % K8.CLASSES.length;
          selCharIdx = 0;
          K8.Audio.play('select');
        } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          selClassIdx = (selClassIdx + K8.CLASSES.length - 1) % K8.CLASSES.length;
          selCharIdx = 0;
          K8.Audio.play('select');
        } else if (e.code === 'Enter' || e.code === 'Space') {
          startNewGame();
        }
        return;
      }

      if (state === 'play') {
        if (e.code === 'KeyE' || e.code === 'KeyS' || e.code === 'ArrowDown') {
          input.interactPressed = true;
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

      if (state === 'title') {
        state = 'select';
        K8.Audio.play('select');
        return;
      }
      if (state === 'select') {
        handleSelectClick(mx, my);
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

  return { init, spawnTestBoss };
})();

window.addEventListener('DOMContentLoaded', () => {
  K8.Game.init();
});
