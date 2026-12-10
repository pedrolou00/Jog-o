// Mapa interativo do reino com destinos animados.
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.WorldMap = (function () {
  const width = K8.CONFIG.WIDTH * K8.CONFIG.UI_SCALE;
  const height = K8.CONFIG.HEIGHT * K8.CONFIG.UI_SCALE;
  const imageWidth = width;
  const imageHeight = height;
  const mapArt = new Image();
  mapArt.src = 'src/visuals/art/world-map-kingdom-dynamic.jpg';

  // Hitboxes e focos acompanham letreiros e ícones presentes na arte.
  const regions = [
    { id: 'camp', name: 'Acampamento Inicial', detail: 'Campanha dos portais', hit: [252, 437, 145, 24], focus: [326, 451, 56], structure: [105, 166, 230, 205] },
    { id: 'stage1', name: 'Fase 1', detail: 'Início', hit: [202, 628, 135, 58], focus: [272, 655, 42], sign: 'Fase 1: Início' },
    { id: 'stage2', name: 'Fase 2', detail: 'Portais da Ganância', hit: [462, 583, 78, 54], focus: [501, 610, 38], sign: 'Fase 2' },
    { id: 'forgotten_castle', name: 'Castelo Esquecido', detail: 'Siga para a direita até o trono', hit: [480, 294, 112, 35], focus: [536, 315, 60], structure: [425, 205, 138, 125] },
    { id: 'stage3', name: 'Fase 3', detail: 'Nova região', hit: [366, 566, 76, 54], focus: [402, 593, 38], sign: 'Fase 3', pending: true },
    { id: 'stage4', name: 'Fase 4', detail: 'Nova região', hit: [293, 462, 77, 55], focus: [332, 490, 40], sign: 'Fase 4', pending: true },
    { id: 'stage5', name: 'Fase 5', detail: 'Nova região', hit: [436, 416, 78, 54], focus: [471, 438, 38], sign: 'Fase 5', pending: true },
    { id: 'commander', name: 'Comandante', location: 'Fortaleza do Comandante', hit: [723, 302, 246, 72], focus: [846, 335, 82], structure: [752, 204, 204, 190], boss: true },
    { id: 'balloon_forest', name: 'Bosque dos Balões', location: 'Bosque dos Balões', hit: [560, 140, 160, 48], focus: [640, 157, 70], structure: [463, 44, 247, 230] },
    { id: 'isaac', name: 'Isaac Nigan', location: 'Posto de Isaac', hit: [625, 424, 130, 40], focus: [675, 444, 58], structure: [591, 378, 170, 135], boss: true },
  ];
  const back = [995, 9, 122, 34];
  let contextEnter = [0, 0, 0, 0];
  const focusLevels = regions.map((_, index) => index === 0 ? 1 : 0);

  function scaleRect([x, y, w, h]) {
    return [x * width / imageWidth, y * height / imageHeight, w * width / imageWidth, h * height / imageHeight];
  }

  function drawGlow(ctx, region, strength, tick) {
    if (strength < 0.015) return;
    const [cx, cy, radius] = region.focus;
    const pulse = 1 + Math.sin(tick * 3.2) * 0.055;
    const x = cx * width / imageWidth;
    const y = cy * height / imageHeight;
    const rr = radius * pulse * width / imageWidth;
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
    ctx.fillStyle = '#191a25';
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

    // O cartão acompanha a placa selecionada e aparece junto ao destino.
    const [focusX, focusY, radius] = active.focus;
    const pointX = focusX * width / imageWidth;
    const pointY = focusY * height / imageHeight;
    const pointRadius = radius * width / imageWidth;
    const cardW = 250;
    const cardH = 76;
    const cardX = Math.max(12, Math.min(width - cardW - 12, pointX - cardW / 2));
    const cardY = Math.max(54, Math.min(height - cardH - 10, pointY - cardH - 36));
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
    const inside = ([left, top, w, h]) => x >= left && x <= left + w && y >= top && y <= top + h;
    if (inside(back)) return 'back';
    if (inside(contextEnter)) return 'enter';
    const label = regions.findIndex(region => inside(scaleRect(region.hit)));
    if (label >= 0) return label;
    const index = regions.findIndex(region => region.structure && inside(scaleRect(region.structure)));
    return index < 0 ? null : index;
  }

  return { regions, render, hitTest };
})();
