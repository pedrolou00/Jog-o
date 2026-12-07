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

  function renderWorldOverlays(uiCtx, world, player, nearbyPrompt, bannerText, bannerTimer, view = { x: 0, y: 0, zoom: 1 }) {
    const T = K8.UI.Theme;
    const worldToX = (x) => (x - world.cameraX - view.x) * view.zoom * S;
    const worldToY = (y) => (y - view.y) * view.zoom * S;

    renderLowHpVignette(uiCtx, player);

    // Textos flutuantes nitidos em 1280x720
    world.floatingTexts.forEach((ft) => {
      const sx = worldToX(ft.x);
      const sy = worldToY(ft.y);
      if (sx < -80 || sx > UW + 80) return;
      T.text(uiCtx, ft.text, sx, sy, 16, ft.color, 'center', '800');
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

    renderPanels(uiCtx, world, player);
    renderQuestCard(uiCtx, world);
    renderDialogueBox(uiCtx);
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
    K8.Sprites.draw(uiCtx, 'hero_' + player.char.id + '_idle', 55, 80, 1, portraitScale, 0);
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

    const specPct = specReady ? 1 : 1 - player.specCd / player.char.specialCooldown;
    uiCtx.fillStyle = '#27272a';
    uiCtx.fillRect(px, 61, 145, 9);
    uiCtx.fillStyle = specReady ? '#38bdf8' : '#64748b';
    uiCtx.fillRect(px, 61, Math.round(145 * specPct), 9);
    T.text(uiCtx, specReady ? '[K] ESPECIAL PRONTO' : 'ESP: ' + Math.ceil(player.specCd) + 's', px + 153, 70, 12, specReady ? '#38bdf8' : '#94a3b8', 'left', '700');

    uiCtx.fillStyle = '#27272a';
    uiCtx.fillRect(px, 76, 145, 5);
    uiCtx.fillStyle = '#facc15';
    uiCtx.fillRect(px, 76, Math.round(145 * (player.stamina / player.maxStamina)), 5);

    // Painel central: Dia + Minimapa do Reino
    T.box(uiCtx, UW / 2 - 175, 12, 350, 86, 'rgba(9,9,11,0.84)', '#475569', 8);
    const phaseColor = world.isNight ? (world.isBloodMoon ? '#f43f5e' : '#93c5fd') : '#fde047';
    const phaseTxt = world.isNight ? (world.isBloodMoon ? 'LUA DE SANGUE' : 'NOITE') : 'DIA';
    T.text(uiCtx, 'DIA ' + world.day + '  •  ' + phaseTxt, UW / 2, 33, 16, phaseColor, 'center', '800');

    const mx = UW / 2 - 150, my = 43, mw = 300;
    uiCtx.fillStyle = '#1e293b';
    uiCtx.fillRect(mx, my, mw, 18);
    const toMap = (wx) => mx + Math.round((wx / K8.CONFIG.WORLD_WIDTH) * mw);
    uiCtx.fillStyle = '#facc15';
    uiCtx.fillRect(toMap(world.base.x) - 3, my + 2, 6, 14);
    if (world.shrine) {
      uiCtx.fillStyle = '#fef08a';
      uiCtx.fillRect(toMap(world.shrine.x) - 2, my + 4, 4, 10);
    }
    if (world.towers) {
      world.towers.forEach((tw) => {
        if (tw.level > 0) {
          uiCtx.fillStyle = '#38bdf8';
          uiCtx.fillRect(toMap(tw.x) - 1, my + 3, 3, 12);
        }
      });
    }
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
    T.text(uiCtx, 'BASE   •   PORTAIS   •   VOCÊ', UW / 2, 89, 10, '#94a3b8', 'center', '600');

    // Painel direito: Moedas & Exercito
    T.box(uiCtx, UW - 354, 12, 340, 80, 'rgba(9,9,11,0.82)', '#eab308', 8);
    T.text(uiCtx, 'MOEDAS: ' + player.coins, UW - 340, 34, 18, '#fef08a', 'left', '800');

    const cnt = { idle: 0, archer: 0, builder: 0, knight: 0 };
    world.villagers.forEach((v) => cnt[v.role]++);
    T.text(uiCtx, 'ARQ: ' + cnt.archer, UW - 340, 56, 13, '#4ade80', 'left', '700');
    T.text(uiCtx, 'CON: ' + cnt.builder, UW - 260, 56, 13, '#facc15', 'left', '700');
    T.text(uiCtx, 'CAV: ' + cnt.knight, UW - 180, 56, 13, '#38bdf8', 'left', '700');
    T.text(uiCtx, 'ALD: ' + cnt.idle, UW - 100, 56, 13, '#cbd5e1', 'left', '700');

    const muted = K8.Audio ? K8.Audio.isMuted() : false;
    T.text(uiCtx, '[B] Boss  •  [M] Som: ' + (muted ? 'DESL' : 'LIG') + '  •  [O] Configs', UW - 340, 77, 12, '#94a3b8', 'left', '600');
  }

  // Texto GRANDE no fundo (sobre a agua, abaixo do chao y=556) para nao atrapalhar o jogador!
  function renderQuestCard(uiCtx, world) {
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
    T.text(uiCtx, '[F] Avançar', bx + bw - 14, by + 64, 11, '#94a3b8', 'right', '700');
  }

  function renderBossBar(uiCtx, world) {
    if (!world.boss || world.boss.hp <= 0) return;
    const T = K8.UI.Theme;
    const b = world.boss;
    const isPw = !!b.isPennywise;
    T.box(uiCtx, UW / 2 - 260, 626, 520, 66, isPw ? 'rgba(26, 8, 12, 0.94)' : 'rgba(9, 20, 14, 0.92)', isPw ? '#ef4444' : '#4ade80', 8);
    T.text(uiCtx, (isPw ? '' : 'BOSS TESTE: ') + b.name + '  (' + Math.ceil(b.hp) + '/' + b.maxHp + ')', UW / 2, 650, 17, isPw ? '#fca5a5' : '#86efac', 'center', '800');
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
