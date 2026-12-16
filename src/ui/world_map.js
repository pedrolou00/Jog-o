// Mapa interativo do reino com destinos animados.
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.WorldMap = (function () {
  const width = K8.CONFIG.WIDTH * K8.CONFIG.UI_SCALE;
  const height = K8.CONFIG.HEIGHT * K8.CONFIG.UI_SCALE;
  // Coordenadas na resolução original do mapa; a arte não é recortada.
  const imageWidth = 1672;
  const imageHeight = 941;
  const mapArt = new Image();
  mapArt.src = 'src/visuals/art/world-map-fantasy-night.png';

  // Pontos e áreas clicáveis seguem os marcadores, placas e construções da nova arte.
  const regions = [
    {
      id: 'stage1', name: 'Fase 1', detail: 'Início',
      focus: [309, 868, 78], hitRadius: 42,
      hits: [[214, 844, 185, 48]],
    },
    {
      id: 'camp', name: 'Acampamento Inicial', detail: 'Ponto de partida',
      focus: [525, 868, 82], hitRadius: 44,
      hits: [[410, 844, 229, 48], [238, 728, 390, 112]],
    },
    { id: 'stage2', name: 'Fase 2', detail: 'Pântano das Correntes', focus: [687, 665, 36], hitRadius: 31 },
    { id: 'stage3', name: 'Fase 3', detail: 'Vila Sitiada', focus: [628, 501, 36], hitRadius: 31 },
    { id: 'stage4', name: 'Fase 4', detail: 'Mata dos Ecos', focus: [476, 387, 36], hitRadius: 31 },
    { id: 'stage5', name: 'Fase 5', detail: 'Subida da Fortaleza', focus: [511, 241, 36], hitRadius: 31 },
    {
      id: 'forgotten_castle', name: 'Vila da Coroa', detail: 'Castelo da Coroa',
      focus: [501, 121, 104], hitRadius: 0,
      hits: [[410, 185, 180, 43], [320, 25, 330, 200]],
    },
    { id: 'commander', name: 'Fase 6', location: 'Fortaleza do Comandante', focus: [767, 194, 39], hitRadius: 32, boss: true },
    { id: 'isaac', name: 'Fase 7', location: 'Posto de Isaac', focus: [1075, 229, 39], hitRadius: 32, boss: true },
    {
      id: 'balloon_forest', name: 'Bosque dos Balões', location: 'Bosque dos Balões',
      focus: [1397, 164, 92], hitRadius: 0,
      hits: [[1318, 211, 213, 45], [1245, 72, 252, 205]],
    },
  ];
  const back = [16, 12, 126, 36];
  let contextEnter = [0, 0, 0, 0];
  const focusLevels = regions.map((_, index) => index === 0 ? 1 : 0);

  function mapX(x) { return x * width / imageWidth; }
  function mapY(y) { return y * height / imageHeight; }
  function mapRadius(radius) { return radius * Math.min(width / imageWidth, height / imageHeight); }

  function scaleRect([x, y, w, h]) {
    return [mapX(x), mapY(y), w * width / imageWidth, h * height / imageHeight];
  }

  function inside([left, top, w, h], x, y) {
    return x >= left && x <= left + w && y >= top && y <= top + h;
  }

  function drawGlow(ctx, region, strength, tick) {
    if (strength < 0.015) return;
    const [cx, cy, radius] = region.focus;
    const pulse = 1 + Math.sin(tick * 3.2) * 0.055;
    const x = mapX(cx);
    const y = mapY(cy);
    const rr = mapRadius(radius) * pulse;
    ctx.save();
    ctx.globalAlpha = Math.min(0.8, strength * 0.68);
    const glow = ctx.createRadialGradient(x, y, rr * 0.08, x, y, rr);
    glow.addColorStop(0, 'rgba(255, 226, 133, 0.42)');
    glow.addColorStop(0.55, 'rgba(255, 190, 76, 0.16)');
    glow.addColorStop(1, 'rgba(255, 190, 76, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = Math.min(0.95, strength * 0.9);
    ctx.strokeStyle = region.pending ? '#d5d3ce' : '#ffe59a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, rr * (0.54 + Math.sin(tick * 4.2) * 0.035), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff0b0';
    ctx.shadowColor = '#ffbd58';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(x, y - rr * 0.72 + Math.sin(tick * 4.5) * 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function render(ctx, tick, selected) {
    const T = K8.UI.Theme;
    const active = regions[selected] || regions[0];
    ctx.fillStyle = '#101629';
    ctx.fillRect(0, 0, width, height);
    if (mapArt.complete && mapArt.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(mapArt, 0, 0, width, height);
      ctx.restore();
    }

    regions.forEach((region, index) => {
      focusLevels[index] += ((index === selected ? 1 : 0) - focusLevels[index]) * 0.13;
      drawGlow(ctx, region, focusLevels[index], tick);
    });

    T.box(ctx, ...back, 'rgba(25, 22, 30, 0.92)', '#c3a576', 5);
    T.text(ctx, 'Voltar [Esc]', back[0] + back[2] / 2, 31, 14, '#f4e3bf', 'center', '800');

    // O cartão acompanha o local selecionado e mantém o botão de entrada acessível.
    const [focusX, focusY, radius] = active.focus;
    const pointX = mapX(focusX);
    const pointY = mapY(focusY);
    const pointRadius = mapRadius(radius);
    const cardW = 250;
    const cardH = 76;
    const cardX = Math.max(154, Math.min(width - cardW - 12, pointX - cardW / 2));
    const cardY = Math.max(54, Math.min(height - cardH - 10, pointY - pointRadius - cardH - 12));
    contextEnter = [cardX + 64, cardY + 45, 122, 25];

    ctx.save();
    ctx.globalAlpha = 0.96;
    T.box(ctx, cardX, cardY, cardW, cardH, 'rgba(18, 20, 30, 0.94)', active.pending ? '#b6a995' : '#e7c477', 8);
    ctx.restore();
    const detail = K8.Scenarios?.get(active.id)?.mapDetail ?? (active.pending ? 'Em preparação' : active.location || active.detail);
    T.text(ctx, active.name, cardX + cardW / 2, cardY + 19, 14, '#fff0c7', 'center', '850');
    if (detail) T.text(ctx, detail, cardX + cardW / 2, cardY + 37, 11, '#e5d1ac', 'center', '700');
    T.box(ctx, ...contextEnter, active.pending ? '#292630' : '#50391f', active.pending ? '#756553' : '#d2ad6d', 5);
    T.text(ctx, active.pending ? 'Em preparação' : 'Jogar [Enter]', contextEnter[0] + contextEnter[2] / 2, contextEnter[1] + 17, 11, '#fff3d4', 'center', '850');
  }

  function hitTest(x, y) {
    if (inside(back, x, y)) return 'back';
    if (inside(contextEnter, x, y)) return 'enter';

    // Primeiro testa os marcadores numerados. Se uma placa estiver próxima, vence o ponto.
    let bestIndex = -1;
    let bestRatio = Infinity;
    regions.forEach((region, index) => {
      if (!region.hitRadius) return;
      const dx = x - mapX(region.focus[0]);
      const dy = y - mapY(region.focus[1]);
      const ratio = Math.hypot(dx, dy) / mapRadius(region.hitRadius);
      if (ratio <= 1 && ratio < bestRatio) {
        bestIndex = index;
        bestRatio = ratio;
      }
    });
    if (bestIndex >= 0) return bestIndex;

    // Depois placas e construções nomeadas, incluindo o acampamento inicial.
    for (let i = 0; i < regions.length; i++) {
      if ((regions[i].hits || []).some(rect => inside(scaleRect(rect), x, y))) return i;
    }
    return null;
  }

  return { regions, render, hitTest };
})();
