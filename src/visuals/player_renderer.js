// ============================================================
// VISUAL [NICOLAS]: RENDERIZAÇÃO E ANIMAÇÕES DO PERSONAGEM
// ============================================================
window.K8 = window.K8 || {};

K8.PlayerRenderer = (function () {
  const gait = ['walk1', 'ready', 'walk2', 'ready'];
  const archerWalk = ['walk0', 'stride0', 'walk1', 'stride1', 'walk2', 'stride2', 'walk3', 'stride3'];

  function bowFrame(progress) {
    if (progress < 0.19) return 0;
    if (progress < 0.50) return 1;
    if (progress < 0.69) return 2;
    return 3;
  }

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

  function render(player, ctx, world, tick) {
    if (player.eaten) return;

    const cam = world.cameraX;
    const sx = Math.round(player.x - cam);
    const sy = Math.round(player.y);
    const groundY = K8.CONFIG.GROUND_Y;
    const stunned = player.stunTimer > 0 || player.y < groundY - 1 || player.grabbedByBoss || player.trappedInMouth;

    // Sombra em duas camadas no chao
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(sx - (player.mounted ? 12 : 8), groundY - 2, player.mounted ? 24 : 16, 3);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(sx - (player.mounted ? 9 : 6), groundY - 1, player.mounted ? 18 : 12, 2);

    // Indica invulnerabilidade sem apagar a silhueta do herói.
    const hitFlash = player.invuln > 0 && player.dashTimer <= 0 && Math.floor(tick * 20) % 2 === 0;

    const moving = Math.abs(player.vx) > 5;
    if (moving && !stunned) world.renderGrassStep?.(ctx, sx, Math.sign(player.vx), player.walkDistance || 0);
    const sprinting = Math.abs(player.vx) > player.char.speed * (player.mounted ? 1.38 : 1) * 1.35;
    const stepFrame = moving ? K8.Sprites.walkFrame(tick, sprinting ? 16 : 12) : 'idle';
    const illustrated = K8.Sprites.hasHeroArt(player.char.id);
    const animatedKael = player.char.id === 'kael' && !player.mounted && K8.Sprites.hasKaelArt();
    const attacking = player.swingTimer > 0;
    const attackProgress = attacking ? 1 - player.swingTimer / (player.swingDuration || 0.22) : 0;
    const volleyPose = animatedKael && player.specialPoseTimer > 0;
    const facing = volleyPose ? player.specialDir : attacking ? player.swingDir || player.dir : player.dir;
    // O ciclo segue a distância percorrida, sem reiniciar quando o relógio muda.
    const gaitPhase = Math.floor((player.walkDistance || 0) / 6) % 4;
    const bob = moving && stepFrame !== 'idle' && (!illustrated || player.mounted) ? -1 : 0;
    const saddleOffset = illustrated ? -10 : -7;
    let archerLean = 0;
    let archerLift = 0;
    let heroFrame = stepFrame;
    if (illustrated) {
      if (player.mounted) heroFrame = 'mounted';
      else if (attacking) heroFrame = attackProgress < 0.54 ? 'attack' : attackProgress < 0.79 ? 'walk1' : 'ready';
      else if (player.specialPoseTimer > 0) heroFrame = 'special';
      else if (player.dashTimer > 0) heroFrame = 'sprint';
      else if (moving) heroFrame = gait[gaitPhase] || 'ready';
      else heroFrame = 'ready';
    }
    if (animatedKael) {
      if (volleyPose) heroFrame = 'volley' + bowFrame(1 - player.specialPoseTimer / 0.42);
      else if (attacking) heroFrame = 'shot' + bowFrame(attackProgress);
      else {
        const { phase, pace, running } = player.archerGait || { phase: 0, pace: 0, running: 0 };
        const runningPose = moving && running > 0.55;
        heroFrame = runningPose ? 'run' + Math.floor(phase * 4)
          : moving ? archerWalk[Math.floor(phase * archerWalk.length)] : 'walk0';
        const sway = Math.sin(phase * 2 * Math.PI);
        const breathing = Math.sin(tick * 3.2) * 0.013;
        archerLean = breathing * (1 - pace) + (0.035 + sway * 0.024 + running * 0.045) * pace;
        archerLift = runningPose ? -1.2 * sway * sway : 0;
      }
    }

    // Poeira 8-bit nos pes / cascos ao correr ou cavalgar
    if (moving && (sprinting || player.mounted)) {
      for (let d = 0; d < 3; d++) {
        const phase = (tick * 4 + d * 0.33) % 1;
        const dx = sx - player.dir * Math.round(4 + phase * 14);
        const dy = sy - Math.round(1 + phase * 5);
        ctx.fillStyle = phase < 0.5 ? 'rgba(203, 213, 225, 0.55)' : 'rgba(148, 163, 184, 0.3)';
        ctx.fillRect(dx, dy, phase < 0.6 ? 2 : 1, phase < 0.6 ? 2 : 1);
      }
    }

    // Rastro espectral durante a Investida
    if (player.dashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      K8.Sprites.draw(ctx, 'hero_' + player.char.id + '_walk1', sx - player.dir * 8, sy, player.dir, 1, 0);
      ctx.globalAlpha = 0.18;
      K8.Sprites.draw(ctx, 'hero_' + player.char.id + '_walk2', sx - player.dir * 16, sy, player.dir, 1, 0);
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
    if (hitFlash) ctx.globalAlpha *= 0.68;
    if (player.halved) {
      // Sem metade do corpo, deitado se arrastando no chao!
      const crawlBob = moving ? Math.round(Math.sin(tick * 10) * 1) : 0;
      ctx.translate(sx, sy - 6 + crawlBob);
      ctx.rotate((-Math.PI / 2) * facing);
      // Recorta apenas a metade superior do corpo (cintura para cima)
      ctx.beginPath();
      ctx.rect(-24, -26, 48, 22);
      ctx.clip();
      K8.Sprites.draw(ctx, 'hero_' + player.char.id + '_' + (illustrated ? 'ready' : 'idle'), 0, 14, facing, 1, 0);
      // Corte sangrento na cintura
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-5, -6, 10, 3);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-4, -5, 8, 2);
    } else if (stunned) {
      // Personagem deitado voando para cima / caindo atordoado
      ctx.translate(sx, sy - 10);
      ctx.rotate((-Math.PI / 2) * facing);
      K8.Sprites.draw(ctx, 'hero_' + player.char.id + '_' + (illustrated ? 'ready' : 'idle'), 0, 14, facing, 1, 0);
    } else if (player.mounted) {
      const hKey = moving && Math.floor(tick * 12) % 2 === 0 ? 'horse_gallop' : 'horse_idle';
      K8.Sprites.draw(ctx, hKey, sx, sy, facing, 1, bob);
      // Sela / manta na cor da classe do heroi
      ctx.fillStyle = player.char.palette.robe;
      ctx.fillRect(sx - 5, sy - 12 + bob, 10, 4);
      ctx.fillStyle = player.char.palette.trim;
      ctx.fillRect(sx - 5, sy - 9 + bob, 10, 1);
      K8.Sprites.draw(ctx, 'hero_' + player.char.id + '_' + (illustrated ? 'mounted' : 'idle'), sx - facing * 2, sy + saddleOffset, facing, 1, bob);
    } else {
      if (animatedKael) {
        // Inclina o tronco em torno do apoio dos pés, sem deslocar a base.
        ctx.translate(sx, sy);
        ctx.transform(1, 0, -archerLean * facing, 1, 0, 0);
        K8.Sprites.draw(ctx, 'hero_' + player.char.id + '_' + heroFrame, 0, 0, facing, 1, archerLift);
      } else {
        K8.Sprites.draw(ctx, 'hero_' + player.char.id + '_' + heroFrame, sx, sy, facing, 1, attacking ? 0 : bob);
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

    // Brilho caracteristico da arma/classe em 8 bits
    const yOff = player.mounted ? saddleOffset + bob : 0;
    const aura = vis.auraEffect || player.char.id;
    if (!illustrated && (aura === 'fire_staff' || aura === 'ignis')) {
      const fl = Math.floor(tick * 10) % 2;
      ctx.fillStyle = fl ? '#fde047' : '#fb923c';
      ctx.fillRect(sx + player.dir * 6, sy - 19 + yOff - fl, 2, 2);
    } else if ((aura === 'rune_shield' || aura === 'bram') && Math.floor(tick * 5) % 4 === 0) {
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(sx + player.dir * 6, sy - 13 + yOff, 2, 2);
    } else if ((aura === 'sun_blade' || aura === 'theron') && Math.floor(tick * 6) % 4 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx + player.dir * 6, sy - 22 + yOff, 2, 2);
    } else if (!illustrated && (aura === 'forest_quiver' || aura === 'kael') && Math.floor(tick * 5) % 5 === 0) {
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(sx - player.dir * 5, sy - 17 + yOff, 2, 2);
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
      const golden = illustrated && player.char.id === 'bram';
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

    // Arco de golpe corpo a corpo ou brilho de magia
    // O arco e o clarão do Kael já fazem parte do atlas.
    if (attacking && illustrated && !animatedKael) {
      renderWeapon(ctx, player.char.id, sx, sy + yOff, facing, attackProgress, player.mounted, player.char.range);
    } else if (attacking && !illustrated && !animatedKael) {
      if (player.cls.id === 'guerreiro' || player.cls.id === 'tank' || player.cls.id === 'assassino') {
        const frame = Math.min(4, Math.floor(attackProgress * 5));
        for (let part = 0; part <= frame; part++) {
          const reach = Math.round(player.char.range * (0.63 + (part < 3 ? part : 4 - part) * 0.11));
          const y = sy - 22 + part * 3 + yOff;
          const x = sx + facing * reach;
          const tip = part === frame;
          ctx.fillStyle = tip ? '#ffffff' : player.char.palette.trim;
          ctx.fillRect(x - (facing > 0 ? 6 : 0), y, tip ? 7 : 5, tip ? 2 : 1);
        }
      } else if (!illustrated) {
        ctx.fillStyle = player.char.palette.gem;
        ctx.fillRect(sx + facing * 11, sy - 14 + yOff, 4, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + facing * 13, sy - 13 + yOff, 2, 2);
      }
    }
  }

  return { render };
})();
