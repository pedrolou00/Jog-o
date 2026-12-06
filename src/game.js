// ============================================================
// KINGDOM 8-BIT: NOVAS TERRAS - Loop Principal, UI e Interações
// ============================================================
window.K8 = window.K8 || {};

K8.Game = (function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const GY = K8.CONFIG.GROUND_Y;

  let canvas, ctx;
  let state = 'title'; // 'title' | 'select' | 'play' | 'pause' | 'victory' | 'gameover'
  let tick = 0;
  let lastTime = 0;

  // Selecao de classe/personagem
  let selClassIdx = 0;
  let selCharIdx = 0;

  let world = null;
  let player = null;
  let bannerText = '';
  let bannerTimer = 0;

  // Input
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
    bannerTimer = dur || 2.8;
  }

  function startNewGame() {
    const cls = K8.CLASSES[selClassIdx];
    const ch = cls.characters[selCharIdx];
    world = new K8.World();
    player = new K8.Player(cls, ch);

    // Comeca com 2 aldeoes iniciais perto da fogueira
    world.villagers.push(new K8.Villager('idle', K8.CONFIG.CENTER_X - 24));
    world.villagers.push(new K8.Villager('idle', K8.CONFIG.CENTER_X + 24));

    // Coelhos e cervos iniciais
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      world.animals.push(new K8.Animal(i % 3 === 0 ? 'deer' : 'rabbit', K8.CONFIG.CENTER_X + side * (260 + i * 110)));
    }

    state = 'play';
    K8.Audio.unlock();
    K8.Audio.startMusic();
    K8.Audio.setMood('day');
    K8.Audio.play('dawn');
    showBanner('DIA 1 — ACENDA A FOGUEIRA E EXPANDA SEU REINO!', 3.6);
  }

  // ============================================================
  // SISTEMA DE INTERAÇÃO ESTILO KINGDOM (Gastar Moedas com E / S)
  // ============================================================
  function getNearbyPrompt() {
    if (!world || !player) return null;
    const px = player.x;

    // 1. Acampamentos de Errantes (1 moeda -> 1 aldeao)
    for (const c of world.camps) {
      if (c.available > 0 && Math.abs(px - c.x) < 26) {
        return {
          x: c.x,
          y: GY - 34,
          cost: 1,
          label: 'Recrutar Aldeão',
          action: () => {
            c.available--;
            world.villagers.push(new K8.Villager('idle', c.x));
            K8.Audio.play('recruit');
            world.addText(c.x, GY - 24, '+1 ALDEÃO', '#4ade80');
          },
        };
      }
    }

    // 2. Base Central (Fogueira -> Cidadela)
    if (Math.abs(px - world.base.x) < 30) {
      const tier = K8.BASE_TIERS[world.base.level];
      if (tier.cost > 0) {
        return {
          x: world.base.x,
          y: GY - 38 - world.base.level * 8,
          cost: tier.cost,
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

    // 3. Bancadas de Ferramentas
    for (const st of world.stands) {
      if (st.reqBase && world.base.level < st.reqBase) continue;
      if (Math.abs(px - st.x) < 22 && st.stock < 4) {
        return {
          x: st.x,
          y: GY - 28,
          cost: st.cost,
          label: 'Forjar ' + st.label,
          action: () => {
            st.stock++;
            K8.Audio.play('build');
            world.addText(st.x, GY - 24, '+1 ' + st.label.split(' ')[0], '#fde047');
          },
        };
      }
    }

    // 4. Muralhas
    for (const wl of world.walls) {
      if (Math.abs(px - wl.x) < 22) {
        const tier = K8.WALL_TIERS[wl.level];
        if (wl.level > 0 && wl.hp < wl.maxHp * 0.85) {
          return {
            x: wl.x,
            y: GY - 36,
            cost: 2,
            label: 'Reparar Muralha',
            action: () => {
              wl.hp = wl.maxHp;
              K8.Audio.play('build');
              world.addText(wl.x, GY - 28, 'MURALHA REPARADA!', '#4ade80');
            },
          };
        }
        if (tier.cost > 0 && world.base.level >= tier.reqBase) {
          return {
            x: wl.x,
            y: GY - 34,
            cost: tier.cost,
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

    // 5. Torres de Arqueiro
    for (const tw of world.towers) {
      if (Math.abs(px - tw.x) < 22) {
        const tier = K8.TOWER_TIERS[tw.level];
        if (tier.cost > 0 && world.base.level >= tier.reqBase) {
          return {
            x: tw.x,
            y: GY - 48,
            cost: tier.cost,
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

    // 6. Fazenda
    if (Math.abs(px - world.farm.x) < 24 && world.farm.level < 2 && world.base.level >= 1) {
      const cost = world.farm.level === 0 ? 4 : 7;
      return {
        x: world.farm.x,
        y: GY - 32,
        cost,
        label: world.farm.level === 0 ? 'Construir Fazenda' : 'Melhorar Moinho',
        action: () => {
          world.farm.level++;
          K8.Audio.play('build');
          world.addText(world.farm.x, GY - 28, 'FAZENDA NV.' + world.farm.level, '#4ade80');
        },
      };
    }

    // 7. Estabulo (Cavalo)
    if (!world.stable.unlocked && Math.abs(px - world.stable.x) < 26 && world.base.level >= 1) {
      return {
        x: world.stable.x,
        y: GY - 34,
        cost: world.stable.cost,
        label: 'Montaria: Cavalo Real',
        action: () => {
          world.stable.unlocked = true;
          player.mounted = true;
          K8.Audio.play('recruit');
          showBanner('CAVALO REAL DESBLOQUEADO! (+38% VELOCIDADE)', 2.6);
        },
      };
    }

    // 8. Santuario Real
    if (Math.abs(px - world.shrine.x) < 24 && world.shrine.cooldown <= 0 && world.base.level >= 1) {
      return {
        x: world.shrine.x,
        y: GY - 34,
        cost: world.shrine.cost,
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

    // 9. Marcar arvore para corte (1 moeda -> gera 3 moedas)
    for (const tr of world.trees) {
      if (tr.alive && !tr.marked && Math.abs(px - tr.x) < 18) {
        return {
          x: tr.x,
          y: GY - tr.h - 10,
          cost: 1,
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
      world.addText(player.x, player.y - 24, 'PRECISA DE ' + prompt.cost + ' MOEDAS!', '#fca5a5');
    }
  }

  // ============================================================
  // UPDATE DO MUNDO
  // ============================================================
  function updatePlay(dt) {
    if (bannerTimer > 0) bannerTimer -= dt;
    if (world.shake > 0) world.shake -= dt;
    if (world.shrine.cooldown > 0) world.shrine.cooldown -= dt;
    if (world.shrineBuffTimer > 0) world.shrineBuffTimer -= dt;

    // Avancar ciclo Dia/Noite
    const prevNight = world.isNight;
    world.timeOfDay += dt / K8.CONFIG.DAY_DURATION;
    if (world.timeOfDay >= 1) {
      world.timeOfDay -= 1;
      world.day++;
      world.isBloodMoon = world.day % 4 === 0;
      K8.Audio.play('dawn');
      K8.Audio.setMood('day');
      showBanner('AMANHECER DO DIA ' + world.day, 2.6);

      // Renda matinal da Base + Fazenda
      const baseInc = K8.BASE_TIERS[world.base.level].income;
      const farmInc = world.farm.level * 4;
      const totalInc = baseInc + farmInc;
      if (totalInc > 0) {
        for (let i = 0; i < totalInc; i++) {
          world.spawnCoin(world.base.x + (Math.random() - 0.5) * 26, GY - 22);
        }
        world.addText(world.base.x, GY - 42, '+' + totalInc + ' MOEDAS (RENDA)', '#fde047');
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
      // Agendar spawns dos portais
      world.portals.forEach((p) => { p.spawnTimer = 1.0; });
    }

    // Atualizar jogador
    player.update(dt, input, world);

    // Ataque corpo a corpo do jogador tambem caca animais
    if (input.attack && (player.cls.id === 'guerreiro' || player.cls.id === 'tank') && player.swingTimer > 0.16) {
      world.animals.forEach((a) => {
        if (Math.abs(a.x - player.x) < 40) a.hp -= 20;
      });
    }

    if (input.interactPressed) {
      tryInteract();
      input.interactPressed = false;
    }

    // Atualizar camera suave seguindo jogador
    const targetCam = Math.max(0, Math.min(K8.CONFIG.WORLD_WIDTH - W, player.x - W / 2));
    world.cameraX += (targetCam - world.cameraX) * Math.min(1, dt * 8);

    // Reabastecer acampamentos de errantes lentamente
    world.camps.forEach((c) => {
      if (c.available < 2) {
        c.timer -= dt;
        if (c.timer <= 0) {
          c.available++;
          c.timer = 16;
        }
      }
    });

    // Arbustos geram coelhos de dia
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

    // Portais geram inimigos a noite
    if (world.isNight) {
      const waveRate = Math.max(1.8, 5.2 - world.day * 0.35) * (world.isBloodMoon ? 0.65 : 1);
      world.portals.forEach((pt) => {
        if (pt.destroyed) return;
        pt.spawnTimer -= dt;
        if (pt.spawnTimer <= 0 && world.enemies.length < 28) {
          pt.spawnTimer = waveRate + Math.random() * 1.4;
          const r = Math.random();
          let kind = 'greedling';
          if (world.day >= 2 && r > 0.62) kind = 'masked';
          if ((world.day >= 3 || world.isBloodMoon) && r > 0.88) kind = 'breeder';
          world.enemies.push(new K8.Enemy(kind, pt.x, pt.side, world.day));
        }
      });
    }

    // Atualizar flash dos portais
    world.portals.forEach((pt) => {
      if (pt.hitFlash > 0) pt.hitFlash -= dt;
      if (pt.hitCool > 0) pt.hitCool -= dt;
      if (!pt.destroyed && pt.hp <= 0) {
        pt.destroyed = true;
        K8.Audio.play('victory');
        world.shake = 0.45;
        world.spawnParticles(pt.x, GY - 20, '#e879f9', 30, 140);
        for (let i = 0; i < 8; i++) world.spawnCoin(pt.x, GY - 24);
        showBanner('PORTAL DA GANÂNCIA DESTRUÍDO!', 3.0);
      }
    });

    // Checar vitoria (ambos os portais destruidos)
    if (world.portals.every((pt) => pt.destroyed)) {
      state = 'victory';
      K8.Audio.play('victory');
      return;
    }

    // Torres de arqueiro disparam automaticamente quando construidas
    world.towers.forEach((tw) => {
      if (tw.level <= 0) return;
      tw.cd = (tw.cd || 0) - dt;
      if (tw.cd <= 0) {
        const target = world.enemies.find((e) => Math.abs(e.x - tw.x) < 190);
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

    // Atualizar aldeoes
    world.villagers.forEach((v) => v.update(dt, world));
    world.villagers = world.villagers.filter((v) => v.hp > 0);

    // Atualizar animais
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

    // Atualizar inimigos
    world.enemies.forEach((e) => e.update(dt, world, player));
    for (let i = world.enemies.length - 1; i >= 0; i--) {
      const e = world.enemies[i];
      if (e.hp <= 0) {
        if (!e.fled) {
          world.spawnParticles(e.x, GY - 8, '#c084fc', 8, 75);
          if (Math.random() < 0.65 || e.kind !== 'greedling') {
            world.spawnCoin(e.x, GY - 12);
          }
        }
        world.enemies.splice(i, 1);
      }
    }

    // Atualizar projeteis
    for (let i = world.projectiles.length - 1; i >= 0; i--) {
      const p = world.projectiles[i];
      p.life -= dt;
      if (p.gravity) p.vy += p.gravity * dt;

      // Homing arcano de Lyra
      if (p.homing && world.enemies.length > 0) {
        let best = null, bd = 130;
        world.enemies.forEach((e) => {
          const d = Math.hypot(e.x - p.x, (e.y - 8) - p.y);
          if (d < bd) { bd = d; best = e; }
        });
        if (best) {
          const ang = Math.atan2((best.y - 8) - p.y, best.x - p.x);
          p.vx += Math.cos(ang) * 420 * dt;
          p.vy += Math.sin(ang) * 420 * dt;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let remove = p.life <= 0;

      // Impacto no chao (meteoros)
      if (p.y >= GY) {
        if (p.aoe) explodeAOE(p.x, GY, p.aoe, p.damage);
        remove = true;
      }

      if (!remove && p.fromPlayer) {
        // Acerta inimigos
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
              world.addText(e.x, e.y - 16, '-' + p.damage, '#fca5a5');
              K8.Audio.play('hit');
              p.pierce = (p.pierce || 1) - 1;
              if (p.pierce <= 0) { remove = true; break; }
            }
          }
        }

        // Acerta portais
        if (!remove) {
          for (const pt of world.portals) {
            if (!pt.destroyed && Math.abs(pt.x - p.x) < 16 && p.y > GY - 44) {
              pt.hp -= p.damage;
              pt.hitFlash = 0.12;
              K8.Audio.play('portalHit');
              world.spawnParticles(p.x, p.y, '#e879f9', 5, 70);
              world.addText(pt.x, GY - 42, '-' + p.damage, '#f0abfc');
              remove = true;
              break;
            }
          }
        }

        // Acerta animais (caça)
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

    // Atualizar moedas (fisica + coleta)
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

    // Particulas e textos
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

    // Derrota se jogador perder toda vida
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
    world.portals.forEach((pt) => {
      if (!pt.destroyed && Math.abs(pt.x - x) <= radius + 12) {
        pt.hp -= dmg;
        pt.hitFlash = 0.14;
        world.addText(pt.x, GY - 42, '-' + dmg, '#f0abfc');
      }
    });
  }

  // ============================================================
  // RENDERIZAÇÃO DAS TELAS E HUD 8-BIT
  // ============================================================
  function drawPixelBox(x, y, w, h, bg, border) {
    ctx.fillStyle = bg || 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = border || '#facc15';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function renderTitle() {
    // Fundo pixelado atmosferico noturno com estrelas e castelo
    const grad = ctx.createLinearGradient(0, 0, 0, GY);
    grad.addColorStop(0, '#090d1e');
    grad.addColorStop(1, '#261f52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GY);

    // Estrelas cintilantes
    for (let i = 0; i < 40; i++) {
      const sx = (i * 53) % W;
      const sy = 10 + (i * 29) % 120;
      if (Math.floor(tick * 3 + i) % 3 !== 0) {
        ctx.fillStyle = 'rgba(255,255,230,0.75)';
        ctx.fillRect(sx, sy, 1, 1);
      }
    }

    // Lua cheia com halo
    ctx.fillStyle = 'rgba(254,240,138,0.16)';
    ctx.fillRect(W / 2 - 22, 16, 44, 44);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(W / 2 - 14, 24, 28, 28);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(W / 2 - 10, 28, 20, 20);

    // Montanhas e pinheiros silhueta
    ctx.fillStyle = '#141736';
    for (let i = 0; i < 4; i++) {
      const mx = i * 130 - 10;
      ctx.beginPath();
      ctx.moveTo(mx, GY);
      ctx.lineTo(mx + 65, GY - 65);
      ctx.lineTo(mx + 140, GY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#143326';
    ctx.fillRect(0, GY - 18, W, 18);
    ctx.fillStyle = '#1e4d2b';
    ctx.fillRect(0, GY - 5, W, 5);

    // Fogueira central na tela inicial com halo quente
    const f = Math.floor(tick * 10) % 3;
    ctx.fillStyle = 'rgba(251,146,60,0.18)';
    ctx.fillRect(W / 2 - 42, GY - 48, 84, 48);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(W / 2 - 6, GY - 14 - f, 12, 10 + f);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(W / 2 - 3, GY - 10, 6, 6);

    // Desenhar os 4 arquetipos animados ao redor da fogueira
    const previewChars = [
      K8.CLASSES[0].characters[0],
      K8.CLASSES[1].characters[0],
      K8.CLASSES[2].characters[0],
      K8.CLASSES[3].characters[0],
    ];
    previewChars.forEach((ch, idx) => {
      const px = idx < 2 ? 120 + idx * 58 : 244 + (idx - 2) * 58;
      const facing = idx < 2 ? 1 : -1;
      const frame = Math.floor(tick * 5 + idx) % 2 === 0 ? 'idle' : 'walk1';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(px - 12, GY - 6, 24, 3);
      K8.Sprites.draw(ctx, 'hero_' + ch.id + '_' + frame, px, GY - 5, facing, 2, 0);
    });

    // Agua refletindo a fogueira e o ceu
    ctx.fillStyle = '#081221';
    ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = 'rgba(251,146,60,0.22)';
    for (let y = 2; y < 34; y += 4) {
      const wave = Math.round(Math.sin(tick * 4 + y) * 4);
      ctx.fillRect(W / 2 - 18 + wave, GY + y, 36 - y, 2);
    }

    // Titulo 8-bit
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = '#09090b';
    ctx.fillText('REINO 8-BIT', W / 2 + 2, 78);
    ctx.fillStyle = '#facc15';
    ctx.fillText('REINO 8-BIT', W / 2, 76);

    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('NOVAS TERRAS  •  4 CLASSES & 8 HERÓIS', W / 2, 94);

    // Botao iniciar piscante
    if (Math.floor(tick * 2.5) % 2 === 0) {
      drawPixelBox(W / 2 - 104, 224, 208, 24, '#1e293b', '#facc15');
      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('PRESSIONE ENTER OU CLIQUE', W / 2, 239);
    }
  }

  function renderSelect() {
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, W, H);

    // Cabecalho
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#facc15';
    ctx.fillText('ESCOLHA SUA CLASSE E PERSONAGEM', W / 2, 18);

    // Abas das 4 classes
    K8.CLASSES.forEach((cls, i) => {
      const bx = 22 + i * 112;
      const active = i === selClassIdx;
      drawPixelBox(bx, 26, 102, 22, active ? '#1e293b' : '#0f172a', active ? cls.color : '#334155');
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = active ? cls.color : '#94a3b8';
      ctx.fillText(cls.name.toUpperCase(), bx + 51, 40);
    });

    const curCls = K8.CLASSES[selClassIdx];

    // Cards dos 2 personagens da classe
    curCls.characters.forEach((ch, ci) => {
      const cx = 22 + ci * 222;
      const active = ci === selCharIdx;
      drawPixelBox(cx, 54, 214, 134, active ? '#152244' : '#0f172a', active ? '#facc15' : '#334155');

      // Pedestal do boneco
      ctx.fillStyle = active ? 'rgba(250,204,21,0.14)' : 'rgba(148,163,184,0.08)';
      ctx.fillRect(cx + 12, 128, 56, 8);

      // Sprite ampliado 3x animado quando selecionado
      const frame = active && Math.floor(tick * 5) % 2 === 1 ? 'walk1' : 'idle';
      K8.Sprites.draw(ctx, 'hero_' + ch.id + '_' + frame, cx + 40, 132, 1, 3, 0);

      ctx.textAlign = 'left';
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = active ? '#fef08a' : '#cbd5e1';
      ctx.fillText(ch.name, cx + 74, 70);

      ctx.font = '7px monospace';
      ctx.fillStyle = curCls.color;
      ctx.fillText(ch.title, cx + 74, 81);

      // Barras visuais de atributos em portugues
      const stats = [
        ['VIDA', ch.hp / 240, '#ef4444', ch.hp],
        ['DANO', ch.damage / 38, '#f97316', ch.damage],
        ['VEL ', ch.speed / 130, '#22c55e', ch.speed],
        ['ALC ', ch.range / 260, '#38bdf8', ch.range],
      ];
      stats.forEach(([lbl, pct, col, val], si) => {
        const sy = 92 + si * 11;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(lbl, cx + 74, sy + 5);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(cx + 98, sy, 84, 5);
        ctx.fillStyle = col;
        ctx.fillRect(cx + 98, sy, Math.min(84, Math.round(84 * pct)), 5);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(val, cx + 186, sy + 5);
      });

      ctx.fillStyle = '#38bdf8';
      ctx.fillText('ESPECIAL: ' + ch.specialName, cx + 10, 152);
      ctx.fillStyle = '#94a3b8';
      const words = ch.specialDesc.split(' ');
      let l1 = '', l2 = '';
      words.forEach((w) => {
        if ((l1 + w).length < 34) l1 += w + ' ';
        else l2 += w + ' ';
      });
      ctx.fillText(l1, cx + 10, 165);
      ctx.fillText(l2, cx + 10, 176);
    });

    // Rodape controles + objetivo
    drawPixelBox(22, 194, 436, 38, '#0f172a', '#475569');
    ctx.textAlign = 'center';
    ctx.font = '7px monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText('OBJETIVO: Evolua a Fogueira, recrute aldeões, erga muralhas e destrua os 2 Portais!', W / 2, 206);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('A/D: Mover | SHIFT: Correr | E/S: Gastar Moeda | ESPAÇO/J: Atacar | K: Especial', W / 2, 222);

    drawPixelBox(W / 2 - 84, 239, 168, 22, '#15803d', '#facc15');
    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('INICIAR AVENTURA [ENTER]', W / 2, 253);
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

    // Prompt de interacao flutuante (moedas estilo Kingdom)
    const prompt = getNearbyPrompt();
    if (prompt) {
      const sx = Math.round(prompt.x - world.cameraX);
      const sy = Math.round(prompt.y);
      const bw = Math.max(84, prompt.label.length * 4.6 + 24);
      drawPixelBox(sx - bw / 2, sy - 22, bw, 20, 'rgba(9,9,11,0.88)', player.coins >= prompt.cost ? '#facc15' : '#ef4444');
      ctx.textAlign = 'center';
      ctx.font = 'bold 7px monospace';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('[E] ' + prompt.label, sx, sy - 13);
      // Bolinhas de moeda
      for (let i = 0; i < Math.min(prompt.cost, 12); i++) {
        ctx.fillStyle = i < player.coins ? '#fde047' : '#52525b';
        ctx.fillRect(sx - (Math.min(prompt.cost, 12) * 4) / 2 + i * 4, sy - 8, 3, 3);
      }
      if (prompt.cost > 12) {
        ctx.fillStyle = '#fde047';
        ctx.fillText('x' + prompt.cost, sx + 30, sy - 5);
      }
    }

    ctx.restore();

    // Agua com reflexo em tempo real!
    world.renderWaterReflection(ctx, canvas, tick);

    // HUD 8-bit superior
    renderHUD();

    // Banner central de eventos
    if (bannerTimer > 0) {
      drawPixelBox(W / 2 - 140, 44, 280, 18, 'rgba(9,9,11,0.85)', '#facc15');
      ctx.textAlign = 'center';
      ctx.font = 'bold 7px monospace';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(bannerText, W / 2, 56);
    }

    if (state === 'pause') {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, W, H);
      drawPixelBox(W / 2 - 90, H / 2 - 30, 180, 60, '#0f172a', '#facc15');
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#facc15';
      ctx.fillText('JOGO PAUSADO', W / 2, H / 2 - 6);
      ctx.font = '7px monospace';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('ESC: Continuar  |  R: Reiniciar', W / 2, H / 2 + 14);
    }
  }

  function renderHUD() {
    // Painel esquerdo: Heroi, Vida, Especial, Stamina
    drawPixelBox(6, 5, 146, 33, 'rgba(9,9,11,0.78)', player.cls.color);
    ctx.textAlign = 'left';
    ctx.font = 'bold 7px monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(player.char.name.split(',')[0] + ' (' + player.cls.name + ')', 11, 14);

    // Barra HP
    ctx.fillStyle = '#27272a';
    ctx.fillRect(11, 17, 92, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(11, 17, Math.max(0, Math.round(92 * (player.hp / player.maxHp))), 5);
    ctx.font = '6px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(Math.ceil(player.hp) + '/' + player.maxHp, 107, 22);

    // Barra Especial
    const specReady = player.specCd <= 0;
    const specPct = specReady ? 1 : 1 - player.specCd / player.char.specialCooldown;
    ctx.fillStyle = '#27272a';
    ctx.fillRect(11, 25, 62, 4);
    ctx.fillStyle = specReady ? '#38bdf8' : '#64748b';
    ctx.fillRect(11, 25, Math.round(62 * specPct), 4);
    ctx.fillStyle = specReady ? '#38bdf8' : '#94a3b8';
    ctx.fillText(specReady ? '[K] PRONTO' : Math.ceil(player.specCd) + 's', 77, 29);

    // Stamina
    ctx.fillStyle = '#27272a';
    ctx.fillRect(11, 32, 62, 2);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(11, 32, Math.round(62 * (player.stamina / player.maxStamina)), 2);

    // Painel central: Dia + Minimapa do Reino
    drawPixelBox(W / 2 - 74, 5, 148, 33, 'rgba(9,9,11,0.78)', '#475569');
    ctx.textAlign = 'center';
    ctx.font = 'bold 7px monospace';
    ctx.fillStyle = world.isNight ? (world.isBloodMoon ? '#f43f5e' : '#93c5fd') : '#fde047';
    const phaseTxt = world.isNight ? (world.isBloodMoon ? 'LUA DE SANGUE' : 'NOITE') : 'DIA';
    ctx.fillText('DIA ' + world.day + ' • ' + phaseTxt, W / 2, 14);

    // Minimapa
    const mx = W / 2 - 64, my = 20, mw = 128;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(mx, my, mw, 8);
    const toMap = (wx) => mx + Math.round((wx / K8.CONFIG.WORLD_WIDTH) * mw);
    // Base
    ctx.fillStyle = '#facc15';
    ctx.fillRect(toMap(world.base.x) - 1, my + 1, 3, 6);
    // Muralhas
    world.walls.forEach((wl) => {
      if (wl.level > 0 && wl.hp > 0) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(toMap(wl.x), my + 2, 1, 4);
      }
    });
    // Portais
    world.portals.forEach((pt) => {
      if (!pt.destroyed) {
        ctx.fillStyle = '#d946ef';
        ctx.fillRect(toMap(pt.x) - 1, my + 1, 3, 6);
      }
    });
    // Jogador
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(toMap(player.x) - 1, my, 2, 8);

    // Barra de tempo do dia
    ctx.fillStyle = '#09090b';
    ctx.fillRect(mx, 31, mw, 3);
    ctx.fillStyle = world.isNight ? '#818cf8' : '#fbbf24';
    ctx.fillRect(mx, 31, Math.round(mw * world.timeOfDay), 3);

    // Painel direito: Moedas & Exercito
    drawPixelBox(W - 152, 5, 146, 33, 'rgba(9,9,11,0.78)', '#eab308');
    ctx.textAlign = 'left';
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = '#fef08a';
    ctx.fillText('MOEDAS: ' + player.coins, W - 146, 15);

    const cnt = { idle: 0, archer: 0, builder: 0, knight: 0 };
    world.villagers.forEach((v) => cnt[v.role]++);
    ctx.font = '6px monospace';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('ARQ:' + cnt.archer, W - 146, 26);
    ctx.fillStyle = '#facc15';
    ctx.fillText('CON:' + cnt.builder, W - 110, 26);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('CAV:' + cnt.knight, W - 74, 26);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('ALD:' + cnt.idle, W - 38, 26);

    ctx.fillStyle = '#94a3b8';
    ctx.fillText('[M] Som: ' + (K8.Audio.isMuted() ? 'DESL' : 'LIG') + '   [ESC] Pausa', W - 146, 34);
  }

  function renderEnd(isWin) {
    ctx.fillStyle = 'rgba(9, 9, 11, 0.88)';
    ctx.fillRect(0, 0, W, H);
    drawPixelBox(W / 2 - 150, H / 2 - 58, 300, 116, '#0f172a', isWin ? '#facc15' : '#ef4444');
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = isWin ? '#facc15' : '#ef4444';
    ctx.fillText(isWin ? 'REINO LIBERTADO!' : 'A COROA CAIU...', W / 2, H / 2 - 28);

    ctx.font = '8px monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(
      isWin
        ? 'Você destruiu os Portais da Ganância em ' + world.day + ' dias!'
        : 'Você sobreviveu por ' + world.day + ' dias com ' + player.char.name + '.',
      W / 2,
      H / 2 - 4
    );
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Pressione ENTER ou R para escolher outro herói', W / 2, H / 2 + 24);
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

    if (state === 'title') renderTitle();
    else if (state === 'select') renderSelect();
    else if (state === 'play' || state === 'pause') renderPlay();
    else if (state === 'victory') renderEnd(true);
    else if (state === 'gameover') renderEnd(false);

    requestAnimationFrame(loop);
  }

  function handleSelectClick(mx, my) {
    // Clique nas abas de classe
    if (my >= 30 && my <= 52) {
      K8.CLASSES.forEach((_, i) => {
        const bx = 22 + i * 112;
        if (mx >= bx && mx <= bx + 102) {
          selClassIdx = i;
          selCharIdx = 0;
          K8.Audio.play('select');
        }
      });
    }
    // Clique nos cards de personagem
    if (my >= 60 && my <= 188) {
      if (mx >= 22 && mx <= 236) { selCharIdx = 0; K8.Audio.play('select'); }
      if (mx >= 244 && mx <= 458) { selCharIdx = 1; K8.Audio.play('select'); }
    }
    // Clique no botao iniciar
    if (my >= 236 && mx >= W / 2 - 80 && mx <= W / 2 + 80) {
      startNewGame();
    }
  }

  function init() {
    canvas = document.getElementById('gameCanvas');
    canvas.width = W;
    canvas.height = H;
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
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
        } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'KeyW' || e.code === 'KeyS') {
          selCharIdx = 1 - selCharIdx;
          K8.Audio.play('select');
        } else if (e.code === 'Enter' || e.code === 'Space') {
          startNewGame();
        }
        return;
      }

      if (state === 'play') {
        if (e.code === 'KeyE' || e.code === 'KeyS' || e.code === 'ArrowDown') {
          input.interactPressed = true;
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
      const mx = ((e.clientX - rect.left) / rect.width) * W;
      const my = ((e.clientY - rect.top) / rect.height) * H;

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

  return { init };
})();

window.addEventListener('DOMContentLoaded', () => {
  K8.Game.init();
});
