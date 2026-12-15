(function () {
  const assets = 'src/scenarios/stage2/assets/';
  const musicId = 'stage2-patriota';
  const sprite = new Image();
  sprite.src = assets + 'patriota.png';
  const poses = {
    idle: [89, 13, 145, 293, 70],
    walk: [[404, 12, 175, 296, 92], [724, 15, 140, 294, 65], [1017, 15, 180, 295, 90]],
    run: [[33, 331, 244, 269, 126], [375, 337, 209, 264, 107],
      [667, 343, 243, 264, 128], [997, 343, 207, 258, 105]],
    brace: [351, 634, 225, 267, 110],
    air: [69, 625, 184, 273, 93],
    punch: [659, 637, 268, 263, 108],
    recover: [1007, 639, 195, 262, 100],
    down: [636, 1115, 315, 104, 198],
  };
  const lines = {
    intro: 'hahahaha olha so é so nao mata, acabou porra',
    charge: 'me da que eu te dou outra',
    rupture: 'nao vao pegar meu celular',
  };
  const introVoiceAt = 1.8;
  const introPullBack = 7.35;
  const introEnd = 8.75;
  const voiceDurations = { charge: 2.88, rupture: 4.68 };
  const chargeWindup = 0.78;
  const chargeDuration = 0.78;
  const ruptureWindup = 0.55;
  const ruptureLanding = 1.24;
  const waveSpeed = 252;
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const ease = t => {
    const u = clamp(t, 0, 1);
    return u * u * (3 - 2 * u);
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  function drawPose(ctx, world, boss, pose, alpha = 1, offset = 0) {
    if (!sprite.naturalWidth) return;
    const [sx, sy, sw, sh, anchor] = pose;
    const scale = 0.18;
    ctx.save();
    ctx.translate(Math.round(boss.x - world.cameraX + offset), Math.round(boss.y));
    ctx.scale(boss.dir, 1);
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    if (boss.hitFlash > 0 && alpha === 1) ctx.filter = 'brightness(1.55)';
    ctx.drawImage(sprite, sx, sy, sw, sh, -Math.round(anchor * scale), -Math.round(sh * scale),
      Math.round(sw * scale), Math.round(sh * scale));
    ctx.restore();
  }

  function hitPlayer(world, player, damage, direction) {
    if (player.invuln > 0 || player.hp <= 0) return;
    player.hp = Math.max(0, player.hp - damage);
    player.invuln = 0.65;
    world.addText(player.x, player.y - 27, '-' + damage, '#ffb18d');
    world.spawnParticles(player.x, player.y - 10, '#de916c', 7, 76);
    player.x = clamp(player.x + direction * 12, world.bossArena.minX, world.bossArena.maxX);
    K8.Audio.play('playerHit');
  }

  class Patriota {
    constructor(arena) {
      this.name = 'O Patriota';
      this.x = arena.bossX;
      this.y = K8.CONFIG.GROUND_Y;
      this.dir = -1;
      this.hp = this.maxHp = 540;
      this.vx = this.hitFlash = this.hitCool = this.frozenTimer = 0;
      this.specialDelay = 1.25;
      this.nextSpecial = 'charge';
      this.pose = poses.idle;
    }

    beginTankPhase() {}

    takeDamage(damage) {
      if (this.hp <= 0) return false;
      this.hp = Math.max(0, this.hp - damage);
      return true;
    }

    startAttack(kind, player, bounds) {
      this.dir = player.x < this.x ? -1 : 1;
      this.attack = { kind, elapsed: 0, from: this.x, hit: false, landed: false };
      if (voiceDurations[kind]) {
        this.caption = { kind, remaining: voiceDurations[kind] };
        K8.Dialogues?.playPatriotaVoice?.(kind);
      }
      if (kind === 'charge') {
        const distance = Math.max(135, Math.abs(player.x - this.x) + 50);
        this.attack.to = clamp(this.x + this.dir * Math.min(480, distance), bounds.minX, bounds.maxX);
      }
    }

    update(dt, world, player) {
      const ground = K8.CONFIG.GROUND_Y;
      const bounds = world.bossArena;
      this.hitFlash = Math.max(0, this.hitFlash - dt);
      this.hitCool = Math.max(0, this.hitCool - dt);
      if (this.caption) {
        this.caption.remaining -= dt;
        if (this.caption.remaining <= 0) this.caption = null;
      }
      if (this.frozenTimer > 0) {
        this.frozenTimer -= dt;
        return;
      }
      this.specialDelay -= dt;
      if (!this.attack && this.specialDelay <= 0) {
        this.startAttack(this.nextSpecial, player, bounds);
        this.nextSpecial = this.nextSpecial === 'charge' ? 'rupture' : 'charge';
        this.specialDelay = 5.4;
      }
      if (!this.attack) {
        const delta = player.x - this.x;
        if (Math.abs(delta) > 1) this.dir = Math.sign(delta);
        if (Math.abs(delta) < 28) {
          this.startAttack('jab', player, bounds);
        } else {
          this.x = clamp(this.x + this.dir * Math.min(Math.abs(delta), 53 * dt), bounds.minX, bounds.maxX);
          this.pose = poses.walk[Math.floor(world.road.elapsed * 8) % poses.walk.length];
        }
        return;
      }

      const attack = this.attack;
      const t = attack.elapsed += dt;
      this.pose = poses.brace;
      if (attack.kind === 'charge' && t >= chargeWindup) {
        const progress = clamp((t - chargeWindup) / chargeDuration, 0, 1);
        const oldX = this.x;
        this.x = lerp(attack.from, attack.to, progress);
        const nearPath = player.x >= Math.min(oldX, this.x) - 23 && player.x <= Math.max(oldX, this.x) + 23;
        if (!attack.hit && nearPath && player.y > ground - 24 && t < chargeWindup + chargeDuration + dt) {
          attack.hit = true;
          hitPlayer(world, player, 25, this.dir);
        }
        this.pose = progress >= 1 ? poses.recover
          : progress > 0.65 ? poses.punch : poses.run[Math.floor(t * 18) % poses.run.length];
        if (t >= chargeWindup + chargeDuration + 0.58) this.attack = null;
      } else if (attack.kind === 'rupture' && t >= ruptureWindup) {
        if (t < ruptureLanding) {
          const lift = Math.sin(Math.PI * (t - ruptureWindup) / (ruptureLanding - ruptureWindup));
          this.y = ground - lift * 56;
          this.pose = poses.air;
        } else {
          this.y = ground;
          this.pose = poses.recover;
          if (!attack.landed) {
            attack.landed = true;
            world.spawnParticles(this.x, ground - 1, '#c99357', 22, 95);
            K8.Audio.play('hit');
          }
          const age = t - ruptureLanding;
          const distance = Math.abs(player.x - attack.from);
          const front = 9 + age * waveSpeed;
          if (!attack.hit && age <= 0.88 && distance <= front + 14 &&
              distance >= Math.max(0, front - waveSpeed * dt - 20) && player.y >= ground - 12) {
            attack.hit = true;
            hitPlayer(world, player, 30, player.x < this.x ? -1 : 1);
          }
          if (age > 1.1) this.attack = null;
        }
      } else if (attack.kind === 'jab' && t >= 0.34) {
        this.pose = t < 0.48 ? poses.punch : poses.recover;
        const dx = (player.x - this.x) * this.dir;
        if (!attack.hit && t < 0.48 && dx >= -6 && dx < 37 && player.y > ground - 21) {
          attack.hit = true;
          hitPlayer(world, player, 13, this.dir);
        }
        if (t >= 0.82) this.attack = null;
      }
    }

    render(ctx, world) {
      const ground = K8.CONFIG.GROUND_Y;
      const x = this.x - world.cameraX;
      const attack = this.attack;
      ctx.save();
      ctx.fillStyle = 'rgba(11,19,21,0.46)';
      ctx.beginPath();
      ctx.ellipse(x, ground + 1, 16, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      if (attack?.kind === 'charge') {
        if (attack.elapsed < chargeWindup) {
          const from = attack.from - world.cameraX;
          const to = attack.to - world.cameraX;
          ctx.fillStyle = 'rgba(239,126,82,0.5)';
          ctx.fillRect(Math.min(from, to), ground - 3, Math.max(6, Math.abs(to - from)), 4);
        } else if (attack.elapsed < chargeWindup + chargeDuration) {
          drawPose(ctx, world, this, this.pose, 0.19, -this.dir * 22);
          drawPose(ctx, world, this, this.pose, 0.1, -this.dir * 40);
        }
      } else if (attack?.kind === 'rupture') {
        const origin = attack.from - world.cameraX;
        const age = attack.elapsed - ruptureLanding;
        if (age < 0) {
          ctx.strokeStyle = '#e6a260';
          ctx.fillStyle = 'rgba(228,102,59,0.22)';
          ctx.beginPath();
          ctx.ellipse(origin, ground, 32, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (age < 0.88) {
          ctx.globalAlpha = 1 - age / 0.88;
          for (const dir of [-1, 1]) {
            const front = origin + dir * (9 + age * waveSpeed);
            const arena = world.bossArena;
            if (front + world.cameraX < arena.minX || front + world.cameraX > arena.maxX) continue;
            ctx.fillStyle = '#9cd5b3';
            ctx.fillRect(front - 12, ground - 2, 24, 2);
            ctx.fillStyle = '#e6bd6f';
            ctx.fillRect(front - 6, ground - 6, 12, 3);
            ctx.fillRect(front - 2, ground - 10, 4, 4);
          }
          ctx.globalAlpha = 1;
        }
      }
      drawPose(ctx, world, this, this.pose);
      ctx.restore();
    }
  }

  K8.Scenarios.createPatriotaEncounter = function (arena) {
    function update({ dt, world, player, audio, showBanner }) {
      const state = world.road.patriota;
      if (state.phase === 'waiting') {
        const gate = world.road.gates.find(item => item.x === arena.gateX);
        if (!gate || gate.progress < gate.levers.length || gate.sealed) return;
        if (!state.approachStarted) {
          state.approachStarted = true;
          audio?.stopScenarioMusic?.('stage2');
        }
        if (gate.openTime < 1 || player.x < arena.trigger) return;
        state.phase = 'intro';
        state.elapsed = 0;
        state.boss = new Patriota(arena);
        state.entryCamera = world.cameraX;
        world.bossArena = {
          id: 'patriota', title: 'O Patriota',
          minX: arena.left + 16, maxX: arena.left + K8.CONFIG.WIDTH - 16,
          center: arena.left + K8.CONFIG.WIDTH / 2,
        };
        player.dir = 1;
      }
      if (state.phase === 'intro') {
        state.elapsed += dt;
        if (!state.introVoiceStarted && state.elapsed >= introVoiceAt) {
          state.introVoiceStarted = true;
          K8.Dialogues?.playPatriotaVoice?.('intro');
        }
        if (state.elapsed < introEnd) return;
        state.phase = 'combat';
        world.boss = state.boss;
        audio?.playScenarioMusic?.(musicId, assets + 'Before_the_Final_Blow.mp3', { loop: true, volume: 0.30 });
        showBanner('O PATRIOTA', 1.6);
      } else if (state.phase === 'defeated') {
        state.elapsed += dt;
        if (state.elapsed >= 1.35) {
          world.road.complete = true;
          world.bossArena = null;
        }
      }
    }

    return {
      update,
      leave({ world, audio }) {
        audio?.stopScenarioMusic?.(musicId);
        K8.Dialogues?.stopPatriotaVoice?.();
        if (world.road?.patriota?.boss) world.road.patriota.boss.caption = null;
      },
      lockInput({ world }) {
        return ['intro', 'defeated'].includes(world.road?.patriota.phase);
      },
      getCameraView({ world }) {
        const state = world.road?.patriota;
        if (!state || state.phase === 'waiting') return null;
        if (state.phase !== 'intro') return { left: arena.left, zoom: 1, fixed: true };
        const approach = ease(state.elapsed / 0.85);
        const close = ease((state.elapsed - 0.65) / 2.0) * (1 - ease((state.elapsed - introPullBack) / 1.4));
        const wideLeft = lerp(state.entryCamera, arena.left, approach);
        return {
          left: lerp(wideLeft, arena.bossX - K8.CONFIG.WIDTH / 2, close),
          zoom: lerp(1, 1.75, close), fixed: true,
        };
      },
      onBossDefeated({ world, boss, audio, showBanner, emitEvent }) {
        const state = world.road.patriota;
        if (boss !== state.boss) return false;
        audio?.stopScenarioMusic?.(musicId);
        K8.Dialogues?.stopPatriotaVoice?.();
        audio?.play('bossDefeat');
        world.projectiles.length = 0;
        world.boss = null;
        state.phase = 'defeated';
        state.elapsed = 0;
        boss.y = K8.CONFIG.GROUND_Y;
        showBanner('O PATRIOTA FOI DERROTADO', 2);
        emitEvent('boss:defeated', { day: world.day, arena: 'patriota', boss: boss.name });
        return true;
      },
      renderScenery({ ctx, world }) {
        const state = world.road.patriota;
        if (state.phase !== 'intro' && state.phase !== 'defeated') return;
        const laughing = state.phase === 'intro' && state.elapsed > 2.0 && state.elapsed < 3.0;
        if (laughing) {
          const hop = Math.abs(Math.sin(state.elapsed * 14)) * 1.5;
          drawPose(ctx, world, { ...state.boss, y: state.boss.y - hop }, poses.idle);
        } else {
          drawPose(ctx, world, state.boss, state.phase === 'intro' ? poses.idle : poses.down);
        }
      },
      renderScreenOverlay({ ctx, world }) {
        const state = world.road.patriota;
        let line;
        if (state.phase === 'intro') {
          const bars = 18 * ease(state.elapsed * 2) * (1 - ease((state.elapsed - introPullBack) / 1.4));
          const width = K8.CONFIG.WIDTH * K8.CONFIG.UI_SCALE;
          const height = K8.CONFIG.HEIGHT * K8.CONFIG.UI_SCALE;
          ctx.fillStyle = '#0d151d';
          ctx.fillRect(0, 0, width, bars);
          ctx.fillRect(0, height - bars, width, bars);
          if (state.elapsed >= introVoiceAt && state.elapsed < introPullBack) line = lines.intro;
        } else if (state.phase === 'combat') {
          line = lines[state.boss.caption?.kind];
        }
        if (!line) return;
        const center = K8.CONFIG.WIDTH * K8.CONFIG.UI_SCALE / 2;
        const T = K8.UI.Theme;
        T.box(ctx, center - 302, 563, 604, 40, 'rgba(12,18,25,0.93)', '#897454', 5);
        T.text(ctx, line, center, 589, 21, '#fff0cf', 'center', '800');
      },
    };
  };
})();
