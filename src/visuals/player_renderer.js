// ============================================================
// VISUAL [NICOLAS]: RENDERIZAÇÃO E ANIMAÇÕES DO PERSONAGEM
// ============================================================
window.K8 = window.K8 || {};

K8.PlayerRenderer = (function () {
  const PLAYER_SCALE = 1.2;
  const walkFrames = ['walk1', 'walk2', 'walk3', 'walk4'];
  const runFrames = ['run1', 'run2', 'run3', 'run4'];
  const attackFrames = ['attack1', 'attack2', 'attack3', 'attack4', 'attack5'];
  const fallFrames = ['fall1', 'fall2', 'fall3', 'fall4'];
  function renderWeapon(ctx, id, x, y, facing, progress, mounted, reach) {
    const release = progress < 0.54;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    if (id === 'kael') {
      const grip = release ? 14 : 9;
      ctx.strokeStyle = '#241d19';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(grip - 3, -21);
      ctx.quadraticCurveTo(grip + 8, -13, grip - 2, -5);
      ctx.stroke();
      ctx.strokeStyle = '#8aa345';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = '#ded7ad';
      ctx.beginPath();
      ctx.moveTo(grip - 3, -21);
      ctx.lineTo(grip - (release ? 2 : 5), -13);
      ctx.lineTo(grip - 2, -5);
      ctx.stroke();
      if (progress < 0.19) {
        ctx.fillStyle = '#fff3ab';
        ctx.fillRect(grip + 3, -13, 5, 1);
      }
    } else if (id === 'ignis' && release) {
      const size = Math.max(1, Math.round(5 * (1 - progress * 1.7)));
      const handY = mounted ? -16 : -14;
      ctx.fillStyle = '#a51c36';
      ctx.fillRect(15 - size, handY - size, size * 2, size * 2);
      ctx.fillStyle = '#ff5b45';
      ctx.fillRect(15 - size + 1, handY - size + 1, size, size + 1);
      ctx.fillStyle = '#fff2ad';
      ctx.fillRect(15, handY, 2, 2);
    } else if (release && (id === 'theron' || id === 'bram' || id === 'assassino')) {
      const shield = id === 'bram';
      const dagger = id === 'assassino';
      const span = Math.min(reach, shield ? 27 : dagger ? 24 : 37);
      ctx.globalAlpha *= 1 - progress;
      ctx.fillStyle = shield ? '#f2b94d' : dagger ? '#b8a7b5' : '#478cff';
      for (let i = 0; i < 5; i++) {
        const dx = Math.round(span * (0.62 + (2 - Math.abs(i - 2)) * 0.17));
        const dy = (shield ? -22 : -24) + i * (dagger ? 2 : 3) + Math.round(progress * 5);
        ctx.fillRect(dx - (shield ? 2 : 5), dy, shield ? 3 : 7, shield ? 3 : 2);
        ctx.fillStyle = shield ? '#fff0af' : dagger ? '#eee5ed' : '#a9daff';
      }
    }
    ctx.restore();
  }

  function renderHeldEquipment(ctx, kit, x, y, facing, progress) {
    const swinging = progress !== null;
    ctx.save();
    const reaching = swinging && progress < 0.62;
    ctx.translate(x + facing * (reaching ? 14 : 5), y - (reaching ? 18 : 15));
    ctx.scale(facing, 1);
    if (kit === 'kael') {
      if (!swinging) renderWeapon(ctx, kit, 0, 14, 1, 0.9, false, 0);
    } else if (kit === 'ignis') {
      ctx.fillStyle = '#78563c';
      ctx.fillRect(1, -13, 2, 24);
      ctx.fillStyle = '#ee8660';
      ctx.fillRect(0, -15, 4, 4);
    } else if (kit === 'bram') {
      ctx.fillStyle = '#b09357';
      ctx.fillRect(-1, -7, 9, 13);
      ctx.fillStyle = '#545866';
      ctx.fillRect(1, -5, 5, 9);
      ctx.fillStyle = '#e5bc73';
      ctx.fillRect(3, -3, 1, 5);
    } else {
      ctx.rotate(swinging ? -1.6 + progress * 2.2 : -0.35);
      ctx.fillStyle = '#ded6c3';
      ctx.fillRect(0, 1, 2, kit === 'theron' ? 15 : 7);
      ctx.fillStyle = '#906746';
      ctx.fillRect(-2, 0, 6, 2);
    }
    ctx.restore();
  }

  function renderCartPush(ctx, player, x, ground, scale) {
    const distance = player.pushDistance;
    const stride = distance * Math.PI / 22;
    const pressing = Math.sin(stride) >= 0;
    const step = pressing ? 'walk1' : 'walk3';
    const pushPose = pressing ? 'attack1' : 'attack';
    const bob = Math.round(Math.sin(stride * 2) * 0.65);
    const hip = Math.round(13 * scale / PLAYER_SCALE);
    const key = 'nomad_' + player.char.id + '_';

    // Keep the feet planted while the alternating walk poses provide a slow,
    // readable pushing rhythm instead of the faster run cycle.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 29, ground - hip, 58, hip + 2);
    ctx.clip();
    K8.Sprites.draw(ctx, key + step, x + (step === 'walk1' ? -1 : 1), ground, 1, scale, 0, true);
    ctx.restore();

    // Use the hero's own illustrated reach and strike frames as a two-beat
    // push pose. This keeps the hands, sleeves, face, and shading in the
    // original artwork instead of painting replacement limbs over it.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 26, ground - 48, 53, 48 - hip + 0.5);
    ctx.clip();
    ctx.translate(x + 2, ground - hip + bob);
    ctx.transform(1, 0, -0.13, 1, 0, 0);
    K8.Sprites.draw(ctx, key + pushPose, 0, hip, 1, scale, 0, true);
    ctx.restore();
  }

  function render(player, ctx, world, tick) {
    if (player.eaten) return;
    const playerScale = world.scenario?.playerVisualScale ?? PLAYER_SCALE;

    const cam = world.cameraX;
    const sx = Math.round(player.x - cam);
    const sy = Math.round(player.y);
    const groundY = world.scenario?.getPlatformFloor?.({ world, x: player.x, previousY: player.y }) ?? K8.CONFIG.GROUND_Y;
    const pedroDagger = player.usesPedroDaggerCombo?.();
    const stunned = player.stunTimer > 0 || (!player.jumping && player.y < groundY - 1) || player.grabbedByBoss || player.trappedInMouth;

    // Sombra em duas camadas no chao
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(sx - (player.mounted ? 12 : 8), groundY - 2, player.mounted ? 24 : 16, 3);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(sx - (player.mounted ? 9 : 6), groundY - 1, player.mounted ? 18 : 12, 2);

    if (player.defeatAt !== undefined) {
      const fall = fallFrames[Math.min(3, Math.floor((tick - player.defeatAt) / 0.12))];
      K8.Sprites.draw(ctx, 'nomad_' + player.char.id + '_' + fall, sx, groundY, player.dir, playerScale, 0, true);
      return;
    }

    // Indica invulnerabilidade sem apagar a silhueta do herói.
    const hitFlash = player.invuln > 0 && player.dashTimer <= 0 && Math.floor(tick * 20) % 2 === 0;

    const moving = Math.abs(player.vx) > 5;
    if (moving && !stunned && !player.jumping && groundY === K8.CONFIG.GROUND_Y) world.renderGrassStep?.(ctx, sx, Math.sign(player.vx), player.walkDistance || 0);
    const sprinting = Math.abs(player.vx) > player.char.speed * (player.mounted ? 1.38 : 1) * 1.35;
    const stepFrame = moving ? K8.Sprites.walkFrame(tick, sprinting ? 16 : 12) : 'idle';
    const illustrated = K8.Sprites.hasHeroArt(player.char.id);
    const attacking = player.swingTimer > 0;
    const attackProgress = attacking ? 1 - player.swingTimer / (player.swingDuration || 0.22) : 0;
    const facing = attacking ? player.swingDir || player.dir : player.dir;
    // O ciclo segue a distância percorrida, sem reiniciar quando o relógio muda.
    const distance = player.walkDistance || 0;
    const step = walkFrames[Math.floor(distance / 9) % walkFrames.length];
    const runFrame = runFrames[Math.floor(distance / 12) % runFrames.length];
    const bob = moving && !player.jumping ? -Math.round(Math.sin(distance * Math.PI / 9) ** 2) : 0;
    const saddleOffset = -19;
    let heroFrame = stepFrame;
    if (illustrated) {
      if (player.mounted) heroFrame = 'mounted';
      else if (attacking) heroFrame = attackFrames[Math.min(4, Math.floor(attackProgress * 5))];
      else if (player.specialPoseTimer > 0) heroFrame = 'attack';
      else if (player.jumping) heroFrame = 'jump';
      else if (player.dashTimer > 0 || sprinting) heroFrame = runFrame;
      else if (moving) heroFrame = step;
      else heroFrame = 'idle';
    }
    // Poeira 8-bit nos pes / cascos ao correr ou cavalgar
    if (moving && !stunned && !player.jumping && (sprinting || player.mounted)) {
      for (let d = 0; d < 3; d++) {
        const phase = (tick * 4 + d * 0.33) % 1;
        const dx = sx - player.dir * Math.round(4 + phase * 14);
        const dy = sy - Math.round(1 + phase * 5);
        ctx.fillStyle = phase < 0.5 ? 'rgba(203, 213, 225, 0.55)' : 'rgba(148, 163, 184, 0.3)';
        ctx.fillRect(dx, dy, phase < 0.6 ? 2 : 1, phase < 0.6 ? 2 : 1);
      }
    }

    // Rastro espectral durante a Investida
    if (player.dashTimer > 0 && !pedroDagger) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      K8.Sprites.draw(ctx, 'nomad_' + player.char.id + '_walk1', sx - player.dir * 8, sy, player.dir, 1, 0);
      ctx.globalAlpha = 0.18;
      K8.Sprites.draw(ctx, 'nomad_' + player.char.id + '_walk2', sx - player.dir * 16, sy, player.dir, 1, 0);
      ctx.restore();
    }

    // Capa / cachecol 8-bit esvoacante atras do heroi
    const vis = player.char.visual || {};
    if (!illustrated && vis.capeEnabled !== false) {
      const capeSway = moving ? (stepFrame === 'walk1' ? -1 : bob + 1) : Math.floor(tick * 3) % 2;
      const capeX = sx - player.dir * (player.mounted ? 11 : 7) - (moving ? player.dir * 3 : 0);
      const capeY = sy - (player.mounted ? 22 : 16) + capeSway;
      ctx.fillStyle = player.char.palette.robe;
      ctx.fillRect(capeX - (player.dir > 0 ? 3 : 0), capeY, 4, 7);
      ctx.fillStyle = player.char.palette.trim;
      ctx.fillRect(capeX - (player.dir > 0 ? 4 : -1), capeY + 5, 3, 2);
    }

    ctx.save();
    if (hitFlash) ctx.globalAlpha *= 0.86;
    let daggerInSprite = false;
    if (player.halved) {
      // Sem metade do corpo, deitado se arrastando no chao!
      const crawlBob = moving ? Math.round(Math.sin(tick * 10) * 1) : 0;
      ctx.translate(sx, sy - 6 + crawlBob);
      ctx.rotate((-Math.PI / 2) * facing);
      // Recorta apenas a metade superior do corpo (cintura para cima)
      ctx.beginPath();
      ctx.rect(-24, -26, 48, 22);
      ctx.clip();
      K8.Sprites.draw(ctx, 'nomad_' + player.char.id + '_' + (illustrated ? 'ready' : 'idle'), 0, 14, facing, playerScale, 0, true);
      // Corte sangrento na cintura
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-5, -6, 10, 3);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-4, -5, 8, 2);
    } else if (stunned && !pedroDagger) {
      // Personagem deitado voando para cima / caindo atordoado
      ctx.translate(sx, sy - 10);
      ctx.rotate((-Math.PI / 2) * facing);
      K8.Sprites.draw(ctx, 'nomad_' + player.char.id + '_' + (illustrated ? 'ready' : 'idle'), 0, 14, facing, playerScale, 0, true);
    } else if (player.pushingCart) {
      renderCartPush(ctx, player, sx, sy, playerScale);
    } else if (player.mounted) {
      const hKey = moving && Math.floor(tick * 12) % 2 === 0 ? 'horse_gallop' : 'horse_idle';
      K8.Sprites.draw(ctx, hKey, sx, sy, facing, 1, bob);
      // Sela / manta na cor da classe do heroi
      ctx.fillStyle = player.char.palette.robe;
      ctx.fillRect(sx - 5, sy + saddleOffset - 2 + bob, 10, 4);
      ctx.fillStyle = player.char.palette.trim;
      ctx.fillRect(sx - 5, sy + saddleOffset + 1 + bob, 10, 1);
      K8.Sprites.draw(ctx, 'nomad_' + player.char.id + '_' + (illustrated ? 'mounted' : 'idle'), sx - facing * 2, sy + saddleOffset, facing, playerScale, bob, true);
    } else {
      const customPose = K8.PedroMotion?.draw(ctx, player, {
        x: sx, y: sy, facing, scale: playerScale, tick, sprinting, stunned,
      });
      daggerInSprite = customPose === 'dagger';
      if (!customPose) {
        K8.Sprites.draw(ctx, 'nomad_' + player.char.id + '_' + heroFrame,
          sx, sy, facing, playerScale, attacking ? 0 : bob, true);
      }
    }
    ctx.restore();

    if (stunned) {
      for (let s = 0; s < 3; s++) {
        const ang = tick * 8 + s * (Math.PI * 2 / 3);
        const stx = sx + Math.round(Math.cos(ang) * 10);
        const sty = sy - 19 + Math.round(Math.sin(ang) * 3);
        ctx.fillStyle = s % 2 === 0 ? '#fde047' : '#ffffff';
        ctx.fillRect(stx, sty, 2, 2);
      }
    }

    const yOff = (player.mounted ? saddleOffset : 0) + bob - 2;
    const kitId = player.cls.characters?.[0].id ?? (player.char.weaponType === 'dagger' ? 'assassino' : null);
    if (kitId && !daggerInSprite && !stunned && !player.halved && !player.pushingCart) {
      renderHeldEquipment(ctx, kitId, sx, sy + yOff, facing, attacking ? attackProgress : null);
    }

    if (player.ultFx > 0 && !stunned) {
      const progress = 1 - player.ultFx / 0.85;
      ctx.save();
      ctx.globalAlpha *= 1 - progress;
      ctx.fillStyle = player.char.palette.trim;
      for (let i = 0; i < 8; i++) {
        const angle = tick * 5 + i * Math.PI / 4;
        const radius = 12 + progress * 25;
        ctx.fillRect(sx + Math.round(Math.cos(angle) * radius), sy - 10 + Math.round(Math.sin(angle) * radius * 0.38), 3, 2);
      }
      ctx.restore();
    }

    // Aura dourada da bencao do Santuario
    if (world.shrineBuffTimer > 0) {
      const sp = Math.round(Math.sin(tick * 6) * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.5)';
      ctx.fillRect(sx - 9, sy - 25 + yOff, 18, 1);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx + sp, sy - 27 + yOff, 2, 2);
    }

    // Efeito visual de escudo ou frenesi com particulas orbitando
    if (player.shieldTimer > 0) {
      const golden = illustrated && kitId === 'bram';
      ctx.strokeStyle = golden ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 12, sy - 25, 24, 25);
      ctx.fillStyle = golden ? 'rgba(250, 204, 21, 0.18)' : 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(sx - 11, sy - 24, 22, 23);
      const orbX = sx + Math.round(Math.cos(tick * 6) * 13);
      const orbY = sy - 13 + Math.round(Math.sin(tick * 6) * 6);
      ctx.fillStyle = golden ? '#fef3c7' : '#e0f2fe';
      ctx.fillRect(orbX, orbY, 2, 2);
    }
    if (player.frenzyTimer > 0) {
      ctx.strokeStyle = '#ef4444';
      ctx.strokeRect(sx - 11, sy - 24, 22, 24);
      const spX = sx + Math.round(Math.sin(tick * 12) * 11);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(spX, sy - 26, 2, 2);
    }

    if (kitId && attacking && !daggerInSprite) {
      renderWeapon(ctx, kitId, sx, sy + yOff, facing, attackProgress, player.mounted, player.char.range);
    }
  }

  return { render };
})();
