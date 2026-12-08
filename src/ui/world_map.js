// Seleção de destinos no mapa do reino.
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.WorldMap = (function () {
  const width = K8.CONFIG.WIDTH * K8.CONFIG.UI_SCALE;
  const height = K8.CONFIG.HEIGHT * K8.CONFIG.UI_SCALE;
  const imageWidth = 1329;
  const imageHeight = 736;
  const mapArt = new Image();
  mapArt.src = 'src/visuals/art/world-map-stages.png';

  // Letreiros e construções clicáveis, em coordenadas da arte original.
  const regions = [
    { id: 'camp', name: 'Acampamento Inicial', detail: 'Campanha dos portais', hit: [103, 479, 174, 34] },
    { id: 'stage1', name: 'Fase 1', detail: 'Início', hit: [146, 676, 105, 32], sign: 'Fase 1: Início' },
    { id: 'stage2', name: 'Fase 2', detail: 'Portais da Ganância', hit: [334, 590, 65, 29], sign: 'Fase 2' },
    { id: 'stage3', name: 'Fase 3', hit: [274, 476, 66, 32], sign: 'Fase 3', pending: true },
    { id: 'stage4', name: 'Fase 4', hit: [454, 638, 70, 33], sign: 'Fase 4', pending: true },
    { id: 'stage5', name: 'Fase 5', hit: [426, 433, 67, 30], sign: 'Fase 5', pending: true },
    { id: 'commander', name: 'Comandante', location: 'Fortaleza do Comandante', hit: [804, 315, 189, 38],
      structure: [773, 206, 234, 109], boss: true },
    { id: 'pennywise', name: 'Pennywise', location: 'Bosque dos Balões', hit: [518, 145, 157, 35],
      structure: [504, 28, 172, 117], boss: true },
    { id: 'isaac', name: 'Isaac Nigan', location: 'Posto de Isaac', hit: [626, 442, 137, 39],
      structure: [558, 375, 153, 67], boss: true },
  ];
  // Trechos de terreno que cobrem os dois letreiros antigos gravados na imagem.
  const signPatches = [
    [425, 357, 57, 29, 383, 339],
    [475, 514, 58, 30, 410, 509],
  ];
  const back = [995, 9, 122, 34];
  const enter = [1124, 9, 144, 34];

  function scaleRect([x, y, w, h]) {
    return [x * width / imageWidth, y * height / imageHeight, w * width / imageWidth, h * height / imageHeight];
  }

  function drawStageSign(ctx, label, x, y, w, h) {
    x = Math.round(x);
    y = Math.round(y);
    w = Math.round(w);
    h = Math.round(h);
    ctx.fillStyle = '#2e2019';
    ctx.fillRect(x + Math.floor(w / 2) - 2, y + h - 1, 4, 9);
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#916848';
    ctx.fillRect(x + 2, y + 2, w - 4, h - 5);
    ctx.fillStyle = '#694830';
    ctx.fillRect(x + 3, y + 6, w - 6, h - 11);
    ctx.fillStyle = '#ad8056';
    ctx.fillRect(x + 5, y + 4, w - 11, 1);
    ctx.fillStyle = '#473022';
    ctx.fillRect(x + 3, y + h - 5, w - 6, 2);
    ctx.fillRect(x + 5, y + Math.floor(h / 2), 2, 2);
    ctx.fillRect(x + w - 7, y + Math.floor(h / 2), 2, 2);
    K8.UI.Theme.text(ctx, label, x + w / 2, y + h / 2 + 4, 12, '#fff0d2', 'center', '800');
  }

  function render(ctx, tick, selected) {
    const T = K8.UI.Theme;
    const active = regions[selected];
    const hasMap = mapArt.naturalWidth > 0;
    ctx.fillStyle = '#191a25';
    ctx.fillRect(0, 0, width, height);
    if (hasMap) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(mapArt, 0, 0, width, height);
      for (const [sx, sy, w, h, x, y] of signPatches) {
        ctx.drawImage(mapArt, sx, sy, w, h, ...scaleRect([x, y, w, h]));
      }
      ctx.restore();
    }

    for (const [index, region] of regions.entries()) {
      const [x, y, w, h] = scaleRect(region.hit);
      const focused = index === selected;
      if (region.sign) {
        drawStageSign(ctx, region.sign, x, y, w, h);
      } else if (!hasMap) {
        T.box(ctx, x, y, w, h, '#332a20', '#af9170', 4);
        T.text(ctx, region.name, x + w / 2, y + 19, 12, '#f4e3bf', 'center', '800');
      }
      if (focused) {
        ctx.strokeStyle = '#ffe68b';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
        ctx.fillStyle = '#ffe68b';
        const pointerY = Math.round(y - 8 + Math.sin(tick * 5) * 2);
        ctx.beginPath();
        ctx.moveTo(x + w / 2 - 5, pointerY - 5);
        ctx.lineTo(x + w / 2 + 5, pointerY - 5);
        ctx.lineTo(x + w / 2, pointerY + 3);
        ctx.fill();
      }
    }

    T.box(ctx, 991, 5, 287, 42, '#171720', '#544237', 5);
    T.box(ctx, ...back, '#282330', '#8f785d', 4);
    T.text(ctx, 'Voltar [Esc]', back[0] + back[2] / 2, 31, 14, '#f4e3bf', 'center', '800');
    T.box(ctx, ...enter, active.pending ? '#292630' : '#50391f', active.pending ? '#756553' : '#d2ad6d', 4);
    T.text(ctx, active.pending ? 'Em preparação' : 'Jogar [Enter]', enter[0] + enter[2] / 2, 31, 14, '#fff3d4', 'center', '850');

    T.box(ctx, 1111, 595, 155, 114, '#211c1b', '#a88760', 7);
    const detail = active.pending ? 'Em preparação' : active.location || active.detail;
    T.text(ctx, active.name, 1188, 635, active.id === 'camp' ? 13 : 19, '#fff0c7', 'center', '850');
    if (detail) T.text(ctx, detail, 1188, 660, 11, '#e5d1ac', 'center', '700');
  }

  function hitTest(x, y) {
    const inside = ([left, top, w, h]) => x >= left && x <= left + w && y >= top && y <= top + h;
    if (inside(back)) return 'back';
    if (inside(enter)) return 'enter';
    const label = regions.findIndex(region => inside(scaleRect(region.hit)));
    if (label >= 0) return label;
    const index = regions.findIndex(region => region.structure && inside(scaleRect(region.structure)));
    return index < 0 ? null : index;
  }

  return { regions, render, hitTest };
})();
