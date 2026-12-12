// ============================================================
// UI [NICOLAS]: HUD IN-GAME, MINIMAPA, PROMPTS, DIÁLOGO E MISSÃO VISUAL
// ============================================================
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.HUD = (function () {
  const W = K8.CONFIG.WIDTH;
  const S = K8.CONFIG.UI_SCALE;
  const UW = W * S;
  const UH = K8.CONFIG.HEIGHT * S;

  function renderLowHpVignette(uiCtx, player) {
    if (!player || player.hp <= 0 || player.hp / player.maxHp > 0.28) return;
    const pulse = 0.22 + 0.14 * Math.sin(performance.now() * 0.008);
    const grad = uiCtx.createRadialGradient(UW / 2, UH / 2, UH * 0.34, UW / 2, UH / 2, UW * 0.62);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
    grad.addColorStop(1, `rgba(220, 38, 38, ${pulse.toFixed(3)})`);
    uiCtx.fillStyle = grad;
    uiCtx.fillRect(0, 0, UW, UH);
  }

  function renderWorldOverlays(uiCtx, world, player, nearbyPrompt, bannerText, bannerTimer, view = { x: 0, y: 0, zoom: 1 }, tick = 0) {
    const T = K8.UI.Theme;
    const worldToX = (x) => (x - world.cameraX - view.x) * view.zoom * S;
    const worldToY = (y) => (y - view.y) * view.zoom * S;

    renderLowHpVignette(uiCtx, player);

    // Textos flutuantes nitidos em 1280x720
    world.floatingTexts.forEach((ft) => {
      const sx = worldToX(ft.x);
      const sy = worldToY(ft.y);
      if (sx < -80 || sx > UW + 80) return;
      const fadeDuration = ft.isDamageNumber ? 0.24 : 0.32;
      uiCtx.save();
      uiCtx.globalAlpha = Math.min(1, Math.max(0, ft.life / fadeDuration));
      T.text(uiCtx, ft.text, sx, sy, 16, ft.color, 'center', '800');
      uiCtx.restore();
    });

    // Prompt de interacao flutuante
    if (nearbyPrompt) {
      const bw = Math.max(210, nearbyPrompt.label.length * 10 + 56);
      const sx = Math.max(bw / 2 + 8, Math.min(UW - bw / 2 - 8, worldToX(nearbyPrompt.x)));
      const sy = Math.max(68, worldToY(nearbyPrompt.y));
      T.box(uiCtx, sx - bw / 2, sy - 58, bw, 50, 'rgba(9,9,11,0.92)', player.coins >= nearbyPrompt.cost ? '#facc15' : '#ef4444', 6);
      T.text(uiCtx, '[E] ' + nearbyPrompt.label, sx, sy - 33, 15, '#f8fafc', 'center', '700');

      const dots = Math.min(nearbyPrompt.cost, 12);
      const startX = sx - (dots * 12) / 2;
      for (let i = 0; i < dots; i++) {
        uiCtx.fillStyle = i < player.coins ? '#fde047' : '#52525b';
        uiCtx.fillRect(startX + i * 12, sy - 21, 8, 8);
      }
      if (nearbyPrompt.cost > 12) {
        T.text(uiCtx, 'x' + nearbyPrompt.cost, sx + dots * 6 + 18, sy - 13, 13, '#fde047', 'left', '800');
      }
    }

    const coinX = renderPanels(uiCtx, world, player);
    for (const coin of world.coinPickups || []) {
      const phase = (tick - coin.tick) / 0.63;
      if (phase < 0 || phase >= 1) continue;
      const progress = phase * phase * (3 - 2 * phase);
      const startX = worldToX(coin.x);
      const startY = worldToY(coin.y);
      const x = startX + (coinX - startX) * progress;
      const y = startY + (33 - startY) * progress - Math.sin(Math.PI * phase) * 27;
      const size = Math.round(9 * S * view.zoom * (1 - progress) + 23 * progress);
      K8.Sprites.drawCoin(uiCtx, x, y, size, phase * Math.PI * 4);
    }
    if (world.scenario?.showNarrative !== false) {
      renderQuestCard(uiCtx, world);
      renderDialogueBox(uiCtx);
    }
    renderBossBar(uiCtx, world);

    if (player && player.grabbedByBoss) {
      const pct = Math.min(1, (player.grabEscapeClicks || 0) / (player.grabEscapeNeeded || 8));
      T.box(uiCtx, UW / 2 - 220, 474, 440, 62, 'rgba(24, 6, 10, 0.94)', '#ef4444', 8);
      T.text(uiCtx, 'CLIQUE ESQUERDO RÁPIDO PARA SOLTAR! (' + (player.grabEscapeClicks || 0) + '/' + (player.grabEscapeNeeded || 8) + ')', UW / 2, 498, 15, '#fecaca', 'center', '900');
      uiCtx.fillStyle = '#27272a';
      uiCtx.fillRect(UW / 2 - 180, 510, 360, 14);
      uiCtx.fillStyle = '#ef4444';
      uiCtx.fillRect(UW / 2 - 180, 510, Math.round(360 * pct), 14);
    }

    if (bannerTimer > 0) {
      T.box(uiCtx, UW / 2 - 360, 102, 720, 44, 'rgba(9,9,11,0.88)', '#facc15', 8);
      T.text(uiCtx, bannerText, UW / 2, 130, 18, '#fef08a', 'center', '800');
    }
  }

  function renderCounters(ctx, villagers, coins) {
    const totals = { idle: 0, knight: 0, archer: 0 };
    for (const { role } of villagers) {
      if (Object.hasOwn(totals, role)) totals[role]++;
    }
    const counters = [['coin', coins], ...Object.entries(totals)];
    const widths = counters.map(([, count]) => Math.max(62, 38 + String(count).length * 11));
    const width = widths.reduce((sum, value) => sum + value, 0);
    let x = Math.round((UW - width) / 2);
    const coinX = x + 20;
    const T = K8.UI.Theme;
    T.box(ctx, x, 12, width, 42, 'rgba(9,9,11,0.84)', '#475569', 7);
    for (const [index, [role, count]] of counters.entries()) {
      if (role === 'coin') {
        K8.Sprites.drawCoin(ctx, coinX, 33, 23);
      } else {
        const portraitSize = role === 'knight' ? 23 : 25;
        K8.Sprites.drawNpcPortrait(ctx, role, x + 20, 20 + (25 - portraitSize) / 2, portraitSize);
      }
      T.text(ctx, String(count), x + 37, 39, 16, role === 'coin' ? '#fef08a' : '#f8fafc', 'left', '800');
      x += widths[index];
    }
    return coinX;
  }

  function renderDayClock(ctx, world, x, y) {
    const time = world.timeOfDay;
    const night = world.isNight;
    const blood = night && world.isBloodMoon;
    const dusk = !night && time >= 0.45;
    const dawn = !night && time < 0.14;
    const phase = blood ? 'LUA DE SANGUE' : night ? 'NOITE'
      : dusk ? 'ENTARDECER' : dawn ? 'AMANHECER' : time < 0.29 ? 'MANHÃ' : 'TARDE';
    const sky = blood ? '#381635' : night ? '#101c3a' : dawn ? '#785166' : dusk ? '#634067' : '#366786';
    const glow = blood ? '#fb7185' : night ? '#bdcff4' : dawn || dusk ? '#ffc37a' : '#ffe493';
    const daylight = K8.CONFIG.DAY_RATIO;
    const progress = Math.max(0, Math.min(1, night ? (time - daylight) / (1 - daylight) : time / daylight));
    const width = 44;
    const radius = width / 2;
    const horizon = y + 32;
    const cx = x + Math.round(7 + progress * (width - 14));
    const cy = horizon - Math.round(Math.sin(progress * Math.PI) * 16);
    const animationTime = time * K8.CONFIG.DAY_DURATION;

    ctx.save();
    ctx.beginPath();
    ctx.arc(x + radius, y + radius, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, width, width);
    if (night) {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = Math.sin(animationTime * 3 + i * 2.1) > 0 ? '#c5cdea' : '#5d6b93';
        ctx.fillRect(x + 4 + (i * 19 % 36), y + 5 + (i * 7 % 21), 1, 1);
      }
    } else {
      ctx.fillStyle = dawn || dusk ? '#b97d86' : '#83aec2';
      for (let i = 0; i < 2; i++) {
        const cloudX = x + Math.floor((i * 41 + animationTime * 1.5) % (width + 16)) - 14;
        ctx.fillRect(cloudX, y + 6 + i * 7, 14, 2);
        ctx.fillRect(cloudX + 4, y + 5 + i * 7, 7, 1);
      }
    }
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 4, cy - 2, 9, 5);
    ctx.fillRect(cx - 2, cy - 4, 5, 9);
    if (night && !blood) {
      ctx.fillStyle = sky;
      ctx.fillRect(cx + 1, cy - 4, 5, 5);
      ctx.fillRect(cx + 3, cy + 1, 2, 1);
    }
    ctx.fillStyle = blood ? '#4f253a' : night ? '#202947' : dawn || dusk ? '#bd7668' : '#5e8b8b';
    ctx.fillRect(x, horizon, width, 1);
    ctx.fillStyle = '#192632';
    ctx.fillRect(x, horizon + 1, width, y + width - horizon - 1);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(x + radius, y + radius, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#63708a';
    ctx.lineWidth = 1;
    ctx.stroke();

    const T = K8.UI.Theme;
    T.text(ctx, 'DIA ' + world.day, x + 55, y + 17, 12, '#f8fafc', 'left', '800');
    T.text(ctx, phase, x + 55, y + 34, 12, glow, 'left', '800');
  }

  function renderPanels(uiCtx, world, player) {
    const T = K8.UI.Theme;

    // Painel esquerdo: Retrato 8-bit + Heroi, Vida, Especial, Stamina
    const specReady = player.specCd <= 0;
    const hasBuff = player.shieldTimer > 0 || player.frenzyTimer > 0 || world.shrineBuffTimer > 0;
    const panelBorder = player.frenzyTimer > 0 ? '#ef4444' : (player.shieldTimer > 0 ? '#38bdf8' : player.cls.color);
    T.box(uiCtx, 14, 12, 396, 86, 'rgba(9,9,11,0.86)', panelBorder, 8);

    // Retrato 8-bit do heroi
    const portBorder = specReady ? '#facc15' : (hasBuff ? '#38bdf8' : '#475569');
    T.box(uiCtx, 22, 20, 66, 68, '#091124', portBorder, 6);
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;
    const portraitScale = K8.Sprites.hasHeroArt(player.char.id) ? 1.9 : 2.5;
    K8.Sprites.draw(uiCtx, 'nomad_' + player.char.id + '_idle', 55, 80, 1, portraitScale, 0);
    uiCtx.restore();

    const px = 98;
    T.text(uiCtx, player.char.name.split(',')[0] + ' (' + player.cls.name + ')', px, 33, 15, '#f8fafc', 'left', '800');

    // Badge de buff ativo
    if (player.shieldTimer > 0) {
      T.text(uiCtx, 'ESCUDO', 398, 33, 11, '#38bdf8', 'right', '800');
    } else if (player.frenzyTimer > 0) {
      T.text(uiCtx, 'FRENESI', 398, 33, 11, '#f87171', 'right', '800');
    } else if (world.shrineBuffTimer > 0) {
      T.text(uiCtx, 'BÊNÇÃO', 398, 33, 11, '#fde047', 'right', '800');
    }

    uiCtx.fillStyle = '#27272a';
    uiCtx.fillRect(px, 42, 210, 13);
    uiCtx.fillStyle = player.hp / player.maxHp <= 0.28 ? '#f87171' : '#ef4444';
    uiCtx.fillRect(px, 42, Math.max(0, Math.round(210 * (player.hp / player.maxHp))), 13);
    T.text(uiCtx, Math.ceil(player.hp) + '/' + player.maxHp, px + 218, 53, 13, '#ffffff', 'left', '700');

    const skills = player.char.specialCooldown > 0 ? [['Q', 'Especial', player.specCd, player.char.specialCooldown, '#38bdf8']] : [];
    if (player.char.ultimate) skills.push(['R', 'Ultimate', player.ultCd, player.char.ultimate.cooldown, '#facc15']);
    for (const [index, [key, label, cooldown, duration, color]] of skills.entries()) {
      const x = px + index * 145;
      const ratio = 1 - Math.max(0, cooldown) / duration;
      T.text(uiCtx, '[' + key + '] ' + label + (cooldown > 0 ? ' ' + Math.ceil(cooldown) + 's' : ''),
        x, 69, 12, cooldown > 0 ? '#94a3b8' : color, 'left', '800');
      uiCtx.fillStyle = '#27272a';
      uiCtx.fillRect(x, 72, 122, 4);
      uiCtx.fillStyle = color;
      uiCtx.fillRect(x, 72, Math.round(122 * Math.max(0, ratio)), 4);
    }

    uiCtx.fillStyle = '#27272a';
    uiCtx.fillRect(px, 82, 145, 4);
    uiCtx.fillStyle = '#facc15';
    uiCtx.fillRect(px, 82, Math.round(145 * (player.stamina / player.maxStamina)), 4);

    const clockX = UW - 186;
    T.box(uiCtx, clockX, 12, 172, 58, 'rgba(9,9,11,0.84)', '#475569', 8);
    renderDayClock(uiCtx, world, clockX + 9, 19);

    return renderCounters(uiCtx, world.villagers, player.coins);
  }

  // Texto GRANDE no fundo (sobre a agua, abaixo do chao y=556) para nao atrapalhar o jogador!
  function renderQuestCard(uiCtx, world) {
    if (world.bossArena) return;
    if (K8.UI.Settings && !K8.UI.Settings.isQuestHudVisible()) return;
    if (!K8.Quests || !K8.Quests.getActiveSummary) return;
    const q = K8.Quests.getActiveSummary();
    if (!q) return;

    const T = K8.UI.Theme;
    const bossActive = !!(world && world.boss && world.boss.hp > 0);
    const barY = bossActive ? 566 : 644;
    const barW = 1140;
    const barX = UW / 2 - barW / 2;

    T.box(uiCtx, barX, barY, barW, 62, 'rgba(6, 10, 22, 0.56)', 'rgba(250, 204, 21, 0.45)', 10);
    T.text(uiCtx, (q.kingdomName ? q.kingdomName.toUpperCase() + '  •  ' : '') + q.title.toUpperCase(), UW / 2, barY + 23, 15, '#fde047', 'center', '800');
    T.text(uiCtx, q.objectiveText, UW / 2, barY + 49, 20, '#f8fafc', 'center', '800');
  }

  // Caixa visual de Dialogo (posicionada acima do campo visual central)
  function renderDialogueBox(uiCtx) {
    if (!K8.Dialogues || !K8.Dialogues.getCurrent) return;
    const dlg = K8.Dialogues.getCurrent();
    if (!dlg) return;

    const T = K8.UI.Theme;
    const bw = 680;
    const bh = 68;
    const bx = UW / 2 - bw / 2;
    const by = 154;

    T.box(uiCtx, bx, by, bw, bh, 'rgba(10, 15, 30, 0.92)', dlg.accentColor || '#facc15', 8);

    // Retrato opcional do heroi se houver speakerPortraitId
    let textX = bx + 18;
    if (dlg.speakerPortraitId) {
      T.box(uiCtx, bx + 12, by + 9, 56, 56, '#091124', '#475569', 6);
      uiCtx.save();
      uiCtx.imageSmoothingEnabled = false;
      const portraitScale = K8.Sprites.hasHeroArt(dlg.speakerPortraitId) ? 1.75 : 2;
      K8.Sprites.draw(uiCtx, 'hero_' + dlg.speakerPortraitId + '_idle', bx + 40, by + 62, 1, portraitScale, 0);
      uiCtx.restore();
      textX = bx + 80;
    }

    T.text(uiCtx, dlg.speaker + (dlg.speakerTitle ? ' — ' + dlg.speakerTitle : ''), textX, by + 24, 14, dlg.accentColor || '#fde047', 'left', '800');
    T.text(uiCtx, dlg.text, textX, by + 48, 15, '#f8fafc', 'left', '600');
    T.text(uiCtx, dlg.locked ? 'DIÁLOGO AUTOMÁTICO' : '[F] Avançar', bx + bw - 14, by + 64, 11, '#94a3b8', 'right', '700');
  }

  function renderBossBar(uiCtx, world) {
    if (!world.boss || world.boss.hp <= 0) return;
    const T = K8.UI.Theme;
    const b = world.boss;
    const isPw = !!b.isPennywise;
    T.box(uiCtx, UW / 2 - 260, 626, 520, 66, isPw ? 'rgba(26, 8, 12, 0.94)' : 'rgba(9, 20, 14, 0.92)', isPw ? '#ef4444' : '#4ade80', 8);
    T.text(uiCtx, (isPw || world.bossArena ? '' : 'BOSS TESTE: ') + b.name + '  (' + Math.ceil(b.hp) + '/' + b.maxHp + ')', UW / 2, 650, 17, isPw ? '#fca5a5' : '#86efac', 'center', '800');
    uiCtx.fillStyle = '#1e293b';
    uiCtx.fillRect(UW / 2 - 230, 662, 460, 16);
    uiCtx.fillStyle = isPw ? '#dc2626' : '#22c55e';
    uiCtx.fillRect(UW / 2 - 230, 662, Math.max(0, Math.round(460 * (b.hp / b.maxHp))), 16);
    uiCtx.strokeStyle = isPw ? '#7f1d1d' : '#14532d';
    uiCtx.lineWidth = 2;
    uiCtx.strokeRect(UW / 2 - 230, 662, 460, 16);
  }

  return { renderWorldOverlays };
})();
