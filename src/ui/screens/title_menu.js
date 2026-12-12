// ============================================================
// UI [NICOLAS]: MENU PRINCIPAL, SELEÇÃO DE HERÓIS E TELAS
// ============================================================
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.Menu = (function () {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const GY = K8.CONFIG.GROUND_Y;
  const UW = W * K8.CONFIG.UI_SCALE;
  const UH = H * K8.CONFIG.UI_SCALE;

  let lastTick = 0;
  const campWalk = ['walk1', 'walk2', 'walk3', 'walk4'];
  let hoverX = -1;
  let hoverY = -1;
  let hoverBound = false;
  let currentCursor = 'default';
  let panX = 0;
  let panY = 0;

  const menuBgArt = new Image();
  menuBgArt.src = 'src/visuals/art/menu-camp-empty.png';

  const BTN_TITLE_CFG = { x: 966, y: 18, w: 218, h: 38 };
  // Coordenadas na imagem original do acampamento.
  const CAMP_W = 1024;
  const CAMP_H = 571;
  const heroes = {
    kael: { feet: [322, 363], hit: [277, 240, 91, 126] },
    assassino: { feet: [419, 448], hit: [374, 326, 88, 126] },
    ignis: { feet: [419, 310], hit: [375, 188, 89, 126] },
    theron: { feet: [634, 323], hit: [585, 194, 84, 133] },
    bram: { feet: [713, 421], hit: [672, 277, 87, 148] },
  };
  const campConversation = [
    ['kael', 'Encontrei pegadas do outro lado da trilha.'],
    ['ignis', 'Recentes? A terra ainda está úmida.'],
    ['theron', 'Então mantemos a fogueira baixa e saímos ao amanhecer.'],
    ['bram', 'Eu fico no primeiro turno. Descansem.'],
    ['assassino', 'Certo. Mas deixem um pedaço do assado para mim.'],
  ];
  const CAMP_LINE_SECONDS = 4;

  function campPoint(x, y) {
    const zoom = 1.035;
    return [UW * ((1 - zoom) / 2 + x * zoom / CAMP_W) + panX * 2,
      UH * ((1 - zoom) / 2 + y * zoom / CAMP_H) + panY * 2];
  }

  function hitHero(mx, my, hero) {
    const [x, y, w, h] = hero.hit;
    const [left, top] = campPoint(x, y);
    const [right, bottom] = campPoint(x + w, y + h);
    return inRect(mx, my, { x: left, y: top, w: right - left, h: bottom - top });
  }

  function ensureHoverListener() {
    if (hoverBound) return;
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return;
    hoverBound = true;
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      hoverX = ((e.clientX - rect.left) / rect.width) * UW;
      hoverY = ((e.clientY - rect.top) / rect.height) * UH;
    });
    canvas.addEventListener('mouseleave', () => {
      hoverX = -1;
      hoverY = -1;
    });
  }

  function setCursor(pointer) {
    const next = pointer ? 'pointer' : 'default';
    if (next === currentCursor) return;
    currentCursor = next;
    const canvas = document.getElementById('gameCanvas');
    if (canvas) canvas.style.cursor = next;
  }

  function inRect(mx, my, r) {
    return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
  }

  function drawPixelRpgButton(uiCtx, r, bg, border, innerLight, innerDark, cornerAccent, hovered) {
    uiCtx.save();
    uiCtx.imageSmoothingEnabled = false;
    const x = Math.round(r.x);
    const y = Math.round(r.y);
    const w = Math.round(r.w);
    const h = Math.round(r.h);

    // Sombra dura pixelada
    uiCtx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    uiCtx.fillRect(x + 2, y + 4, w, h);

    // Contorno externo escuro em degraus
    uiCtx.fillStyle = '#09090b';
    uiCtx.fillRect(x + 4, y - 2, w - 8, h + 4);
    uiCtx.fillRect(x - 2, y + 4, w + 4, h - 8);
    uiCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

    // Borda metalica / dourada
    uiCtx.fillStyle = border;
    uiCtx.fillRect(x + 4, y, w - 8, h);
    uiCtx.fillRect(x, y + 4, w, h - 8);
    uiCtx.fillRect(x + 2, y + 2, w - 4, h - 4);

    // Fundo interno
    uiCtx.fillStyle = bg;
    uiCtx.fillRect(x + 4, y + 4, w - 8, h - 8);

    // Chanfro 3D em pixel art
    uiCtx.fillStyle = hovered ? 'rgba(255,255,255,0.28)' : (innerLight || 'rgba(255,255,255,0.16)');
    uiCtx.fillRect(x + 6, y + 4, w - 12, 3);
    uiCtx.fillRect(x + 4, y + 6, 3, h - 12);

    uiCtx.fillStyle = innerDark || 'rgba(0,0,0,0.4)';
    uiCtx.fillRect(x + 6, y + h - 7, w - 12, 3);
    uiCtx.fillRect(x + w - 7, y + 6, 3, h - 12);

    if (cornerAccent) {
      uiCtx.fillStyle = cornerAccent;
      uiCtx.fillRect(x + 2, y + 2, 6, 6);
      uiCtx.fillRect(x + w - 8, y + 2, 6, 6);
      uiCtx.fillRect(x + 2, y + h - 8, 6, 6);
      uiCtx.fillRect(x + w - 8, y + h - 8, 6, 6);
      uiCtx.fillStyle = '#fef08a';
      uiCtx.fillRect(x + 4, y + 4, 2, 2);
      uiCtx.fillRect(x + w - 6, y + 4, 2, 2);
      uiCtx.fillRect(x + 4, y + h - 6, 2, 2);
      uiCtx.fillRect(x + w - 6, y + h - 6, 2, 2);
    }
    uiCtx.restore();
  }

  function drawCrownCrest(uiCtx, cx, cy) {
    uiCtx.save();
    uiCtx.fillStyle = '#facc15';
    uiCtx.fillRect(cx - 20, cy + 8, 40, 6);
    uiCtx.fillRect(cx - 20, cy - 2, 7, 10);
    uiCtx.fillRect(cx - 4, cy - 8, 8, 16);
    uiCtx.fillRect(cx + 13, cy - 2, 7, 10);
    uiCtx.fillStyle = '#fef08a';
    uiCtx.fillRect(cx - 2, cy - 6, 4, 4);
    uiCtx.fillStyle = '#ef4444';
    uiCtx.fillRect(cx - 2, cy + 9, 4, 4);
    uiCtx.restore();
  }

  function drawWeaponBadge(uiCtx, weaponType, x, y, color) {
    uiCtx.save();
    uiCtx.fillStyle = '#091124';
    uiCtx.strokeStyle = color || '#38bdf8';
    uiCtx.lineWidth = 1.5;
    uiCtx.beginPath();
    uiCtx.roundRect(x, y, 22, 22, 4);
    uiCtx.fill();
    uiCtx.stroke();

    if (weaponType === 'fireball') {
      uiCtx.fillStyle = '#fb923c';
      uiCtx.fillRect(x + 8, y + 5, 6, 8);
      uiCtx.fillStyle = '#fde047';
      uiCtx.fillRect(x + 9, y + 7, 4, 4);
      uiCtx.fillStyle = '#78350f';
      uiCtx.fillRect(x + 10, y + 13, 2, 5);
    } else if (weaponType === 'arrow') {
      uiCtx.strokeStyle = '#a3e635';
      uiCtx.lineWidth = 2;
      uiCtx.beginPath();
      uiCtx.arc(x + 9, y + 11, 6, -Math.PI * 0.45, Math.PI * 0.45);
      uiCtx.stroke();
      uiCtx.fillStyle = '#fef08a';
      uiCtx.fillRect(x + 6, y + 10, 11, 2);
    } else if (weaponType === 'slash' || weaponType === 'dagger') {
      uiCtx.fillStyle = '#e2e8f0';
      uiCtx.fillRect(x + 10, y + 4, 3, 11);
      uiCtx.fillStyle = '#facc15';
      uiCtx.fillRect(x + 7, y + 14, 9, 2);
      uiCtx.fillStyle = '#78350f';
      uiCtx.fillRect(x + 10, y + 16, 3, 3);
    } else {
      uiCtx.fillStyle = '#94a3b8';
      uiCtx.fillRect(x + 6, y + 5, 10, 6);
      uiCtx.fillStyle = '#38bdf8';
      uiCtx.fillRect(x + 8, y + 7, 6, 2);
      uiCtx.fillStyle = '#78350f';
      uiCtx.fillRect(x + 10, y + 11, 2, 7);
    }
    uiCtx.restore();
  }

  function drawCampAtmosphere(ctx, tick) {
    const x = Math.round(W * 0.502 + panX);
    const y = Math.round(H * 0.602 + panY);
    const flicker = 0.65 + 0.21 * Math.sin(tick * 12) + 0.14 * Math.sin(tick * 21);

    ctx.save();
    ctx.translate(x, y + 11);
    ctx.scale(1, 0.41);
    ctx.globalCompositeOperation = 'lighter';
    const groundLight = ctx.createRadialGradient(0, 0, 4, 0, 0, 143);
    groundLight.addColorStop(0, 'rgba(255, 153, 65, ' + (0.24 + flicker * 0.12) + ')');
    groundLight.addColorStop(0.48, 'rgba(212, 96, 31, .11)');
    groundLight.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = groundLight;
    ctx.fillRect(-143, -143, 286, 286);
    ctx.restore();

    for (let i = 0; i < 7; i++) {
      const age = (tick * 0.26 + i / 7) % 1;
      const sx = Math.round(x + age * 36 + Math.sin(tick * 1.3 + i) * (3 + age * 9));
      const sy = Math.round(y - 51 - age * 66);
      const radius = 4 + age * 17;
      const puff = ctx.createRadialGradient(sx, sy, 1, sx, sy, radius);
      puff.addColorStop(0, 'rgba(116, 115, 121, ' + Math.sin(age * Math.PI) * 0.15 + ')');
      puff.addColorStop(1, 'rgba(116, 115, 121, 0)');
      ctx.fillStyle = puff;
      ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
    }

    const flameColors = ['#e97028', '#ffad3e', '#ffd46a', '#fff1aa'];
    ctx.save();
    ctx.globalAlpha = 0.36;
    // Línguas de luz deixam o desenho original visível entre as chamas.
    for (let column = -8; column <= 8; column++) {
      const center = 1 - Math.abs(column) / 9;
      const sway = Math.sin(tick * 13 + column * 0.48) * 8 + Math.sin(tick * 21 - column * 0.31) * 4;
      const height = Math.max(3, Math.round((5 + center * 37 + sway * center) / 2) * 2);
      const base = y - 8 - Math.round((1 - center) * 10) - Math.round(Math.sin(tick * 12 + column) * 2);
      const px = x + column * 2;
      for (let band = 0; band < flameColors.length; band++) {
        const bandHeight = Math.max(1, Math.round(height * (1 - band * 0.24)));
        ctx.fillStyle = flameColors[band];
        ctx.fillRect(px, base - bandHeight, 2, Math.max(0, bandHeight - band * 2));
      }
    }
    ctx.restore();

    for (let i = 0; i < 20; i++) {
      const age = (tick * (0.38 + (i % 3) * 0.06) + i * 0.173) % 1;
      const sx = Math.round(x + Math.sin(tick * 2.1 + i * 2.6) * (10 + age * 28) + age * 11);
      const sy = Math.round(y - 13 - age * (53 + i % 5 * 8));
      ctx.fillStyle = 'rgba(255, ' + (age < 0.3 ? '211, 110' : '133, 57') + ', ' + (1 - age) * 0.86 + ')';
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
    return flicker;
  }

  function renderTitle(ctx, uiCtx, tick, classes, selected, departure = null, heroCtx = uiCtx) {
    ensureHoverListener();
    const T = K8.UI.Theme;
    const dt = lastTick > 0 ? Math.min(0.1, Math.max(0, tick - lastTick)) : 0;
    lastTick = tick;

    // Parallax suave com o mouse + respiracao da cena
    const targetPanX = hoverX >= 0 ? ((hoverX / UW) - 0.5) * -10 : Math.sin(tick * 0.5) * 3;
    const targetPanY = hoverY >= 0 ? ((hoverY / UH) - 0.5) * -5 : Math.cos(tick * 0.4) * 1.5;
    if (!departure) panX += (targetPanX - panX) * Math.min(1, dt * 5 || 0.15);
    if (!departure) panY += (targetPanY - panY) * Math.min(1, dt * 5 || 0.15);

    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, W, H);

    if (menuBgArt.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const zoom = 1.035;
      const dw = W * zoom;
      const dh = H * zoom;
      const dx = (W - dw) / 2 + panX;
      const dy = (H - dh) / 2 + panY;
      ctx.drawImage(menuBgArt, dx, dy, dw, dh);
      ctx.fillStyle = '#18201f';
      ctx.fillRect(dx + dw * 0.346, dy + dh * 0.227, dw * 0.309, dh * 0.027);
      ctx.fillStyle = '#e7e5dc';
      ctx.font = 'bold 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NOVAS TERRAS', dx + dw * 0.5, dy + dh * 0.248);
      ctx.restore();
    }

    const flicker = drawCampAtmosphere(ctx, tick);

    // Vagalumes flutuando na floresta
    for (let f = 0; f < 18; f++) {
      const fx = Math.round(((f * 89 + tick * (f % 2 === 0 ? 9 : -7)) % W + W) % W);
      const fy = Math.round(28 + ((f * 53) % 270) + Math.sin(tick * 1.8 + f) * 10);
      const alpha = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(tick * 3.2 + f * 1.7));
      ctx.fillStyle = f % 3 === 0 ? `rgba(134, 239, 172, ${alpha.toFixed(2)})` : `rgba(253, 224, 71, ${alpha.toFixed(2)})`;
      ctx.fillRect(fx, fy, 2, 2);
    }

    const lineTime = tick % CAMP_LINE_SECONDS;
    const talk = departure || lineTime > CAMP_LINE_SECONDS - 0.3
      ? null : campConversation[Math.floor(tick / CAMP_LINE_SECONDS) % campConversation.length];
    const speaker = talk && classes.find(cls => cls.characters[0].id === talk[0]);
    const poses = classes.map(cls => cls.characters[0].id)
      .filter(id => departure?.hero.id !== id || departure.elapsed < 0.16)
      .map((id, index) => {
        const [x, y] = campPoint(...heroes[id].feet);
        const frame = Math.floor(tick * 1.7 + index * 0.54) % 2 ? 'idle2' : 'idle';
        return { id, x, y, facing: heroes[id].feet[0] > 510 ? -1 : 1, frame };
      })
      .sort((a, b) => a.y - b.y);
    for (const { id, x, y, facing, frame } of poses) {
      const scale = campHeroScale(id);
      heroCtx.fillStyle = 'rgba(6, 9, 12, .30)';
      heroCtx.beginPath();
      heroCtx.ellipse(x, y, 4.7 * scale, 3, 0, 0, Math.PI * 2);
      heroCtx.fill();
      const isSpeaking = talk?.[0] === id;
      const emphasis = isSpeaking ? Math.sin(lineTime * 10) * 0.022 : 0;
      heroCtx.save();
      heroCtx.translate(Math.round(x), Math.round(y));
      heroCtx.rotate(facing * emphasis);
      const fireDistance = Math.hypot((x - UW * 0.5) / 1.25, y - UH * 0.61);
      const lit = Math.max(0, 1 - fireDistance / 260);
      heroCtx.filter = `brightness(${(1 + lit * flicker * 0.13).toFixed(3)}) sepia(${(lit * 0.12).toFixed(3)})`;
      K8.Sprites.draw(heroCtx, 'nomad_' + id + '_' + frame, 0, 0, facing, scale, 0, 'camp');
      heroCtx.restore();
    }

    const hoveredClass = departure ? null : classes.find(cls => hitHero(hoverX, hoverY, heroes[cls.characters[0].id]));
    if (hoveredClass) {
      const hero = hoveredClass.characters[0];
      const [x, y, w] = heroes[hero.id].hit;
      const [bx, by] = campPoint(x + w / 2, y - 32);
      T.box(uiCtx, bx - 110, by, 220, 32, 'rgba(9, 13, 26, 0.92)', hoveredClass.color, 6);
      T.text(uiCtx, hero.name, bx, by + 21, 14, hoveredClass.color, 'center', '900');
    } else if (!departure && !speaker && classes[selected]) {
      const cls = classes[selected];
      const [x, y, w, h] = heroes[cls.characters[0].id].hit;
      const [cx, cy] = campPoint(x + w / 2, y + h);
      T.text(uiCtx, '▼', cx, cy + 18, 15, '#facc15', 'center', '900');
    }

    // Botao Configuracoes no canto superior direito (estilo pixel art da arte)
    const hovCfg = inRect(hoverX, hoverY, BTN_TITLE_CFG);
    drawPixelRpgButton(
      uiCtx,
      BTN_TITLE_CFG,
      hovCfg ? '#1e293b' : '#0f172a',
      hovCfg ? '#facc15' : '#475569',
      'rgba(255,255,255,0.14)',
      'rgba(0,0,0,0.55)',
      null,
      hovCfg
    );
    T.text(uiCtx, 'CONFIGS [O]', BTN_TITLE_CFG.x + BTN_TITLE_CFG.w / 2, BTN_TITLE_CFG.y + 24, 14, hovCfg ? '#fef08a' : '#cbd5e1', 'center', '800');

    if (speaker) {
      T.box(uiCtx, UW / 2 - 306, UH - 122, 612, 51, 'rgba(22, 16, 15, .91)', '#93754a', 7);
      T.text(uiCtx, speaker.characters[0].name, UW / 2, UH - 103, 13, speaker.color, 'center', '850');
      T.text(uiCtx, talk[1], UW / 2, UH - 83, 17, '#faebce', 'center', '700');
    }
    if (!departure) {
      T.text(uiCtx, 'Clique em um herói para viajar', UW / 2, UH - 45, 17, '#f9eac2', 'center', '800');
    }
    setCursor(!departure && (hovCfg || Boolean(hoveredClass)));
  }

  function handleTitleClick(mx, my, classes, actions) {
    if (inRect(mx, my, BTN_TITLE_CFG)) {
      actions.openSettings();
      return;
    }
    const index = classes.findIndex(cls => hitHero(mx, my, heroes[cls.characters[0].id]));
    if (index >= 0) actions.chooseHero(index);
  }

  function campHeroScale(id) {
    const scales = { ignis: 5.8, kael: 5.7, theron: 6.0, bram: 6.4, assassino: 5.6 };
    return scales[id];
  }

  function renderDeparture(ctx, uiCtx, tick, classes, index, elapsed, heroCtx = uiCtx) {
    const hero = classes[index].characters[0];
    renderTitle(ctx, uiCtx, tick, classes, index, { hero, elapsed }, heroCtx);
    if (elapsed < 0.16) return;

    const [startX, startY] = campPoint(...heroes[hero.id].feet);
    const [pathX, pathY] = campPoint(519, 454);
    const [fireX] = campPoint(510, 319);
    const side = startX < fireX ? -1 : 1;
    const facing = -side;
    const walkingTime = Math.max(0, elapsed - 1.02);
    const travel = Math.min(1, walkingTime / 1.98);
    const progress = travel * travel * (2 - travel);
    const remaining = 1 - progress;

    // A curva segura o herói do lado da fogueira até chegar à trilha.
    const edgeX = side < 0 ? Math.min(startX, fireX - 115) : Math.max(startX, fireX + 115);
    const x = Math.round(remaining ** 3 * startX + 3 * remaining ** 2 * progress * edgeX +
      (3 * remaining * progress ** 2 + progress ** 3) * pathX);
    const y = Math.round(remaining ** 3 * startY + 3 * remaining ** 2 * progress * (startY + 90) +
      3 * remaining * progress ** 2 * (pathY + 48) + progress ** 3 * (UH + 215));

    const rise = Math.min(1, (elapsed - 0.16) / 0.5);
    const straighten = rise * rise * (3 - 2 * rise);
    const settle = Math.max(0, 1 - Math.abs(elapsed - 0.81) / 0.17);
    const cadence = 8 + 4 * Math.min(1, walkingTime / 0.42);
    const step = Math.floor(walkingTime * cadence) % 8;
    const frame = travel > 0 ? campWalk[Math.floor(step / 2)] : 'idle';
    const scale = campHeroScale(hero.id);
    const bob = travel > 0 ? -Math.round(Math.sin(step * Math.PI / 4) ** 2 * 2) : 0;

    heroCtx.save();
    heroCtx.imageSmoothingEnabled = false;
    heroCtx.translate(x, y);
    heroCtx.fillStyle = 'rgba(5, 8, 14, .42)';
    heroCtx.beginPath();
    heroCtx.ellipse(0, 1, scale * 5.2, 4, 0, 0, Math.PI * 2);
    heroCtx.fill();
    // O peso passa para a frente antes de levantar, com os pés fixos no chão.
    heroCtx.rotate(facing * ((1 - straighten) * 0.16 + settle * 0.038));
    K8.Sprites.draw(heroCtx, 'nomad_' + hero.id + '_' + frame, 0, 0, facing, scale, bob, 'camp');
    heroCtx.restore();
  }

  const equipmentRows = { x: UW / 2 - 252, y: 243, w: 504, h: 38, gap: 8 };
  const equipmentNames = ['Cajado', 'Arco', 'Espada', 'Escudo', 'Adaga'];

  function hitEquipment(x, y) {
    const row = equipmentRows;
    const position = y - row.y;
    if (x < row.x || x > row.x + row.w || position < 0) return -1;
    const index = Math.floor(position / (row.h + row.gap));
    return index < equipmentNames.length && position % (row.h + row.gap) < row.h ? index : -1;
  }

  function renderEquipment(uiCtx, classes, found) {
    const T = K8.UI.Theme;
    const row = equipmentRows;
    const hover = hitEquipment(hoverX, hoverY);
    setCursor(hover >= 0);
    uiCtx.fillStyle = 'rgba(5,9,14,.78)';
    uiCtx.fillRect(0, 0, UW, UH);
    T.box(uiCtx, row.x - 30, 153, row.w + 60, 360, '#131b21', '#bdaa82', 10);
    T.text(uiCtx, 'Escolha sua classe', UW / 2, 188, 25, '#f3dfb6', 'center', '900');
    T.text(uiCtx, 'Selecione o equipamento que combina com seu estilo de combate', UW / 2, 215, 14, '#e2d4b8', 'center', '700');
    classes.forEach((cls, i) => {
      const y = row.y + i * (row.h + row.gap);
      T.box(uiCtx, row.x, y, row.w, row.h, i === hover ? '#30404b' : '#1c2832', cls.color, 5);
      T.text(uiCtx, (i + 1) + '  ' + equipmentNames[i] + ' · ' + cls.name, row.x + 16, y + 25, 15, '#f8fafc', 'left', '800');
      if (Array.isArray(found) && found.includes(cls.id)) {
        T.text(uiCtx, 'Já obtido', row.x + row.w - 14, y + 24, 12, '#d6c496', 'right', '700');
      }
    });
    T.text(uiCtx, 'Esc para voltar', UW / 2, 490, 13, '#d5c9b0', 'center', '700');
  }

  function renderPause(uiCtx, selectedIndex = 0) {
    ensureHoverListener();
    const pointerHover = pauseHitTest(hoverX, hoverY);
    const hover = pointerHover >= 0 ? pointerHover : selectedIndex;
    setCursor(pointerHover >= 0);
    const T = K8.UI.Theme;
    uiCtx.fillStyle = 'rgba(4,6,9,.72)';
    uiCtx.fillRect(0, 0, UW, UH);
    const x = UW / 2 - 310, y = UH / 2 - 216, w = 620, h = 432;
    uiCtx.save(); uiCtx.shadowColor = 'rgba(0,0,0,.75)'; uiCtx.shadowBlur = 24;
    T.box(uiCtx, x, y, w, h, 'rgba(29,24,20,.97)', '#c69c54', 13); uiCtx.restore();
    T.box(uiCtx, x + 12, y + 12, w - 24, h - 24, 'rgba(48,35,26,.74)', '#665039', 9);
    T.text(uiCtx, 'JOGO PAUSADO', UW / 2, y + 56, 30, '#ffe1a0', 'center', '900');
    uiCtx.fillStyle = 'rgba(216,178,105,.55)'; uiCtx.fillRect(x + 74, y + 76, w - 148, 2);
    const buttons = [
      ['CONTINUAR', 'ESC', '#9a7d47'], ['VOLTAR AO MAPA', 'R', '#80623d'],
      ['CONFIGURAÇÕES', 'O', '#80623d'], ['MENU PRINCIPAL', '', '#604635'],
    ];
    buttons.forEach(([label, key, color], i) => {
      const by = y + 94 + i * 70;
      const hovered = hover === i;
      T.box(uiCtx, UW / 2 - 245, by, 490, 58, hovered || i === 0 ? 'rgba(116,76,37,.98)' : 'rgba(17,19,22,.98)', hovered || i === 0 ? '#e6c06c' : '#92784d', 7);
      if (key) {
        T.box(uiCtx, UW / 2 - 225, by + 12, key === 'ESC' ? 58 : 42, 34, 'rgba(12,17,23,.98)', '#d5b66d', 5);
        T.text(uiCtx, key, UW / 2 - (key === 'ESC' ? 196 : 204), by + 34, 12, '#ffe8b0', 'center', '900');
      }
      T.text(uiCtx, label, UW / 2 + 8, by + 36, 16, '#f4e4c4', 'center', '850');
    });
    T.text(uiCtx, 'Selecione uma opção ou use os atalhos exibidos', UW / 2, y + 398, 12, '#c8b99c', 'center', '650');
  }

  function pauseHitTest(mx, my) {
    const x = UW / 2 - 245, y = UH / 2 - 216 + 94;
    if (mx < x || mx > x + 490) return -1;
    const row = Math.floor((my - y) / 70);
    return row >= 0 && row < 4 && my <= y + row * 70 + 58 ? row : -1;
  }

  function renderEnd(uiCtx, isWin, world, player) {
    ensureHoverListener();
    const actionHover = !isWin && endActionHitTest(hoverX, hoverY);
    setCursor(actionHover);
    const T = K8.UI.Theme;
    uiCtx.fillStyle = 'rgba(9, 9, 11, 0.88)';
    uiCtx.fillRect(0, 0, UW, UH);
    T.box(uiCtx, UW / 2 - 370, UH / 2 - 155, 740, 310, 'rgba(15, 23, 42, 0.96)', isWin ? '#facc15' : '#ef4444', 12);

    const ending = world.scenario?.endText;
    const heading = (isWin ? ending?.win : ending?.loss) ?? (world.bossArena ? (isWin ? 'CHEFE DERROTADO!' : 'O HERÓI CAIU...') : isWin ? 'REINO LIBERTADO!' : 'A COROA CAIU...');
    T.text(uiCtx, heading, UW / 2, UH / 2 - 96, 34, isWin ? '#facc15' : '#ef4444', 'center', '900');

    // Retrato 8-bit do heroi usado na partida
    if (player && player.char) {
      T.box(uiCtx, UW / 2 - 320, UH / 2 - 66, 92, 92, '#091124', (player.cls && player.cls.color) || '#475569', 8);
      uiCtx.save();
      uiCtx.imageSmoothingEnabled = false;
      K8.Sprites.draw(uiCtx, 'nomad_' + player.char.id + '_idle', UW / 2 - 274, UH / 2 + 14, 1, 3, 0);
      uiCtx.restore();
    }

    const summaryX = player && player.char ? UW / 2 - 205 : UW / 2;
    const align = player && player.char ? 'left' : 'center';
    T.text(
      uiCtx,
      (isWin ? ending?.winSummary : ending?.lossSummary) ?? (world.bossArena ? world.bossArena.title : isWin
        ? 'Você destruiu os Portais da Ganância em ' + world.day + ' dias!'
        : 'Você sobreviveu por ' + world.day + ' dias com ' + player.char.name + '.'),
      summaryX,
      UH / 2 - 28,
      20,
      '#e2e8f0',
      align,
      '700'
    );
    if (player && player.char) {
      T.text(
        uiCtx,
        'Classe: ' + player.cls.name + '  •  Moedas restantes: ' + player.coins,
        summaryX,
        UH / 2 + 6,
        15,
        '#fde047',
        align,
        '700'
      );
    }

    const retry = !isWin ? world.scenario?.retryEntry?.({ world, player }) : null;
    T.box(uiCtx, UW / 2 - 210, UH / 2 + 64, 420, 48,
      actionHover ? 'rgba(116,76,37,.98)' : 'rgba(48,35,26,.98)', isWin ? '#facc15' : '#c69c54', 8);
    const actionLabel = isWin
      ? (ending?.retry || 'Pressione ENTER ou R para voltar ao mapa')
      : retry?.label ? 'CLIQUE OU ENTER PARA ' + retry.label
        : ending?.retry || 'CLIQUE OU ENTER PARA VOLTAR AO MAPA';
    T.text(uiCtx, actionLabel, UW / 2, UH / 2 + 94, 14, '#ffe5ad', 'center', '850');
  }

  function endActionHitTest(mx, my) {
    return inRect(mx, my, { x: UW / 2 - 210, y: UH / 2 + 64, w: 420, h: 48 });
  }

  return {
    renderTitle,
    handleTitleClick,
    renderDeparture,
    renderEquipment,
    hitEquipment,
    renderPause,
    pauseHitTest,
    renderEnd,
    endActionHitTest,
  };
})();

