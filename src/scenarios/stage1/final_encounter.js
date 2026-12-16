(function () {
  const art = new Image();
  art.src = 'src/scenarios/stage1/assets/pedro-dagger-pickup.png';
  const daggerArt = new Image();
  daggerArt.src = 'src/scenarios/stage1/assets/starter-dagger.png';
  const unarmedArt = new Image();
  unarmedArt.src = 'src/scenarios/stage1/assets/guardian-unarmed.png';
  const poses = [
    [52, 87, 482, 603, 592, 251], [573, 215, 488, 475, 464, 251],
    [1128, 87, 446, 603, 592, 238], [1684, 18, 398, 672, 661, 242],
  ];
  const beats = [0.16, 0.43, 0.70];
  const combatBeats = [0.09, 0.24, 0.43];
  const awardDuration = 1.22;
  const guardianMoves = [
    { windup: 0.43, reach: 29, speed: 96, damage: 17, recovery: 0.62 },
    { windup: 0.61, reach: 51, speed: 146, damage: 23, recovery: 0.81 },
  ];
  const unarmedMoves = [
    { windup: 0.33, reach: 19, speed: 72, damage: 12, recovery: 0.48 },
    { windup: 0.46, reach: 31, speed: 114, damage: 17, recovery: 0.65 },
  ];
  const unarmedPoses = [
    [69, 117, 336, 485, 474, 180], [605, 114, 356, 486, 475, 181],
    [1145, 112, 370, 489, 477, 198], [1662, 117, 486, 485, 473, 218],
  ];

  function getMove(guardian) {
    return (guardian.disarmed ? unarmedMoves : guardianMoves)[guardian.moveIndex];
  }

  function drawUnarmedGuardian(ctx, world, tick) {
    const frame = this.phase === 'strike' ? 3 : this.phase === 'windup' ? 2
      : this.walking ? Math.floor(tick * 11) % 2 : 0;
    const [left, top, w, h, feet, anchor] = unarmedPoses[frame];
    const scale = 35 / 475;
    ctx.save();
    ctx.translate(Math.round(this.x - world.cameraX), Math.round(this.y));
    ctx.scale(this.dir, 1);
    K8.Sprites.drawReadableFrame(ctx, 'stage1:guardian-unarmed:' + frame, unarmedArt,
      [left, top, w, h], -Math.round(anchor * scale), -Math.round(feet * scale),
      Math.round(w * scale), Math.round(h * scale), true);
    ctx.restore();
  }

  function createGuardian(audio) {
    const enemy = new K8.Enemy('masked', 4788, 1, 1, true);
    enemy.hp = enemy.maxHp = 116;
    enemy.phase = 'approach';
    enemy.phaseTime = 0;
    enemy.moveIndex = 0;
    enemy.update = function (dt, world, player) {
      if (this.hp <= 0 || player.hp <= 0) return;
      this.hitBySwing = Math.max(0, this.hitBySwing - dt);
      this.turnTimer = Math.max(0, this.turnTimer - dt);
      this.attackAnimation = Math.max(0, this.attackAnimation - dt);
      this.frozenTimer = Math.max(0, this.frozenTimer - dt);
      this.walking = this.running = this.inMelee = false;
      this.phaseTime += dt;
      const delta = player.x - this.x;
      const move = getMove(this);
      if (this.disarmed && unarmedArt.naturalWidth) this.renderCustom = drawUnarmedGuardian;
      const slow = this.frozenTimer > 0 ? 0.35 : 1;
      if (this.phase !== 'strike') {
        this.x = clampX(this.x + this.vx * dt * 0.55);
        this.vx *= Math.pow(0.035, dt);
      }
      if (this.phase === 'approach') {
        this.dir = delta < 0 ? -1 : 1;
        if (Math.abs(delta) <= move.reach) {
          this.phase = 'windup';
          this.phaseTime = 0;
          this.inMelee = true;
          this.atkCd = 0.12;
        } else if (player.x > 4700) {
          const next = clampX(this.x + this.dir * 52 * slow * dt);
          this.running = this.walking = next !== this.x;
          this.x = next;
        }
        return;
      }
      if (this.phase === 'windup') {
        this.inMelee = true;
        if (this.phaseTime >= move.windup) {
          this.phase = 'strike';
          this.phaseTime = 0;
          this.attackAnimation = 0.38;
          this.alternateAttack = this.moveIndex === 1;
          this.connected = false;
          audio.play(this.disarmed ? 'hit' : 'slash');
        }
        return;
      }
      if (this.phase === 'strike') {
        this.x = clampX(this.x + this.dir * move.speed * slow * dt);
        const lead = (player.x - this.x) * this.dir;
        if (!this.connected && lead > -8 && lead < 20 && Math.abs(player.y - this.y) < 19) {
          this.connected = true;
          if (player.invuln <= 0 && player.shieldTimer <= 0) {
            player.hp = Math.max(0, player.hp - move.damage);
            player.invuln = 0.65;
            world.shake = 0.18;
            world.addText(player.x, player.y - 24, '-' + move.damage, '#ef4444');
            audio.play('playerHit');
          }
        }
        if (this.phaseTime >= 0.20) {
          this.phase = 'recover';
          this.phaseTime = 0;
        }
        return;
      }
      if (this.phaseTime >= move.recovery) {
        this.moveIndex = 1 - this.moveIndex;
        this.phase = 'approach';
        this.phaseTime = 0;
      }
    };
    return enemy;
  }

  function clampX(x) { return Math.max(4738, Math.min(4985, x)); }

  function update({ world, player, audio, showBanner, dt, saveRoad }) {
    const road = world.road;
    const ground = K8.CONFIG.GROUND_Y;
    if (!road.guardian && player.x >= 4690) {
      road.guardian = createGuardian(audio);
      K8.Scenarios.Stage1Hideouts.spawn(world, 'guardpost', road.guardian);
      showBanner('GUARDIÃO DA ESTRADA · ESQUIVE DO GOLPE, DEPOIS CONTRA-ATAQUE', 5);
    }
    const guardian = road.guardian;
    if (!guardian || road.daggerCollected) return;
    if (!guardian.disarmed && guardian.hp < guardian.maxHp / 2) {
      guardian.disarmed = true;
      guardian.phase = 'recover';
      guardian.phaseTime = -0.22;
      guardian.attackAnimation = 0;
      if (unarmedArt.naturalWidth) guardian.renderCustom = drawUnarmedGuardian;
      const x = Math.max(4705, Math.min(road.exitX - 35, guardian.x + guardian.dir * 12));
      road.dagger = { x, age: 0 };
      showBanner('GUARDIÃO DESARMADO · PEGUE A ADAGA CAÍDA', 3);
    }
    const dagger = road.dagger;
    if (!dagger) return;
    dagger.age += dt;
    if (!road.daggerAward && dagger.age >= 0.51 && !player.jumping &&
        Math.abs(player.x - dagger.x) <= 18 && Math.abs(player.y - ground) <= 5) {
      const dir = player.x === dagger.x ? player.dir : Math.sign(dagger.x - player.x);
      road.daggerAward = { elapsed: 0, dir, startX: player.x, x: dagger.x - dir * 20,
        combat: guardian.hp > 0, hp: player.hp };
      player.swingTimer = 0;
      player.dir = dir;
    }
    const award = road.daggerAward;
    if (!award) return;
    if (player.hp < award.hp) {
      road.daggerAward = null;
      if (award.grabbed) {
        road.dagger = null;
        road.daggerCollected = true;
      }
      return;
    }
    award.elapsed += dt;
    const step = Math.min(1, award.elapsed / 0.16);
    player.x = award.startX + (award.x - award.startX) * step;
    player.vx = 0;
    const activeBeats = award.combat ? combatBeats : beats;
    if (award.elapsed >= activeBeats[1] && !award.grabbed) {
      award.grabbed = true;
      player.equipStarterDagger();
      saveRoad(player.char.id, road.checkpoint, true);
      audio.play('victory');
      world.spawnParticles(dagger.x, ground - 10, '#d9ae62', 8, 36);
      showBanner('CONQUISTA · PRIMEIRA ADAGA', 2.8);
    }
    if (award.elapsed >= (award.combat ? 0.62 : awardDuration)) {
      road.dagger = road.daggerAward = null;
      road.daggerCollected = true;
    }
  }

  const daggerPixels = [
    '......o......',
    '.....oso.....',
    '.....oho.....',
    '....osheo....',
    '....osheo....',
    '...odsheo....',
    '...odsheo....',
    '...odsheo....',
    '...odsheo....',
    '...odsheo....',
    '...odsheo....',
    '...odsseo....',
    '...odssdo....',
    '.ooobbboooo..',
    'obbbgygbbbbo.',
    '.ogbbbbbboo..',
    '...ooroo.....',
    '....orlo.....',
    '....olro.....',
    '....orlo.....',
    '....olro.....',
    '...oobgoo....',
    '....oooo.....',
  ];
  const daggerColors = {
    o: '#252022', d: '#49525a', s: '#8397a1', h: '#c1cfd0', e: '#e1e7dc',
    b: '#895739', g: '#c09357', y: '#dfb97a', r: '#4f3029', l: '#ad7958',
  };

  function drawDagger(ctx, x, y, angle, size = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + 0.42);
    if (daggerArt.naturalWidth) {
      const height = Math.round(17 * size);
      const width = Math.round(height * daggerArt.naturalWidth / daggerArt.naturalHeight);
      K8.Sprites.drawReadableFrame(ctx, 'stage1:starter-dagger:' + height, daggerArt,
        [0, 0, daggerArt.naturalWidth, daggerArt.naturalHeight], -Math.round(width / 2), -Math.round(height * 0.68),
        width, height, true);
      ctx.restore();
      return;
    }
    ctx.scale(size * 0.68, size * 0.68);
    daggerPixels.forEach((row, iy) => Array.from(row).forEach((pixel, ix) => {
      if (!daggerColors[pixel]) return;
      ctx.fillStyle = daggerColors[pixel];
      ctx.fillRect(ix - 6, iy - 15, 1.03, 1.03);
    }));
    ctx.restore();
  }

  function drawDrop({ ctx, world, tick }) {
    const road = world.road;
    const dagger = road.dagger;
    const ground = K8.CONFIG.GROUND_Y;
    if (dagger && !road.daggerAward?.grabbed) {
      const x = Math.round(dagger.x - world.cameraX);
      const t = Math.min(1, dagger.age / 0.50);
      const bounce = t < 0.72 ? Math.sin((0.26 + t) * Math.PI) * 25 : Math.sin((t - 0.72) / 0.28 * Math.PI) * 5;
      const y = ground - 6 - bounce;
      ctx.fillStyle = 'rgba(33,22,18,.48)';
      ctx.fillRect(x - 8, ground - 1, 16, 2);
      drawDagger(ctx, x, y, (1 - t) * -5.5 + 0.32, 1.08);
      if (t === 1 && !road.daggerAward) {
        const shine = (tick * 1.6) % 1;
        if (shine < 0.24) {
          ctx.fillStyle = '#e6c781';
          ctx.fillRect(x + 5, ground - 15, 1, 5);
          ctx.fillRect(x + 3, ground - 13, 5, 1);
        }
      }
    }
    const guardian = road.guardian;
    if (guardian?.hp > 0 && guardian.phase === 'windup') {
      const move = getMove(guardian);
      const progress = Math.min(1, guardian.phaseTime / move.windup);
      const x = Math.round(guardian.x - world.cameraX);
      ctx.save();
      ctx.translate(x, ground - 2);
      ctx.scale(guardian.dir, 1);
      ctx.fillStyle = 'rgba(178, 82, 35, 0.42)';
      ctx.fillRect(2, -2, move.reach, 3);
      ctx.fillStyle = '#ecc772';
      ctx.fillRect(2, -1, Math.max(1, Math.round(move.reach * progress)), 2);
      ctx.fillRect(0, -43, 1, 5);
      ctx.fillRect(0, -36, 1, 1);
      ctx.restore();
    }
  }

  function drawPlayer({ ctx, player, world }) {
    const award = world.road?.daggerAward;
    if (!award) return false;
    const frame = (award.combat ? combatBeats : beats)
      .reduce((index, time) => index + Number(award.elapsed >= time), 0);
    const x = Math.round(player.x - world.cameraX);
    const y = Math.round(player.y);
    const scale = world.scenario?.playerVisualScale ?? 1.28;
    if (player.char.id === 'kael' && art.naturalWidth) {
      const [left, top, w, h, sole, anchor] = poses[frame];
      const ratio = 28 * scale / 661;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(award.dir, 1);
      K8.Sprites.drawReadableFrame(ctx, 'stage1:dagger-award:' + frame, art,
        [left, top, w, h], -Math.round(anchor * ratio), -Math.round(sole * ratio),
        Math.round(w * ratio), Math.round(h * ratio), true);
      ctx.restore();
    } else {
      const pose = ['walk2', 'attack1', 'attack3', 'ready'][frame];
      ctx.save();
      ctx.translate(x, y);
      if (frame < 2) ctx.scale(1, frame === 1 ? 0.79 : 0.91);
      K8.Sprites.draw(ctx, 'nomad_' + player.char.id + '_' + pose, 0, 0, award.dir, scale, 0, true);
      ctx.restore();
      if (frame >= 2) drawDagger(ctx, x + award.dir * 10, y - (frame === 3 ? 25 : 17), -0.28 * award.dir);
    }
    return true;
  }

  K8.Scenarios.Stage1FinalEncounter = { update, drawDrop, drawPlayer };
})();
