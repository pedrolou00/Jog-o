// Mapa de destinos do reino.
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.WorldMap = (function () {
  const regions = [
    { id: 'commander', x: 54, y: 64, name: 'Fortaleza do Comandante', detail: 'Duelo com o Comandante Careca', color: '#efa276' },
    { id: 'campaign', x: 132, y: 87, name: 'Vale da Coroa', detail: 'Campanha do reino', color: '#ffe19a' },
    { id: 'isaac', x: 202, y: 84, name: 'Posto de Isaac', detail: 'Duelo com Isaac Nigan', color: '#edba8d' },
    { id: 'pennywise', x: 232, y: 51, name: 'Bosque dos Balões', detail: 'Duelo com Pennywise', color: '#f1a4c0' },
  ];
  const map = { x: 80, y: 111, scale: 4, w: 280, h: 110 };
  const back = { x: 80, y: 600, w: 165, h: 48 };
  const enter = { x: 985, y: 600, w: 215, h: 48 };
  let landscape = null;
  const approvedLandscape = new Image();
  approvedLandscape.src = 'src/visuals/art/world-map-pine-crown.png';
  const outpostArt = new Image();
  outpostArt.src = 'src/visuals/art/construction-stages.png';

  function polygon(ctx, points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fill();
  }

  function route(ctx, points, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.stroke();
  }

  function tree(ctx, x, y, tall) {
    ctx.fillStyle = '#554135';
    ctx.fillRect(x - 1, y - 4, 2, 4);
    polygon(ctx, [[x, y - tall], [x - 5, y - 3], [x + 5, y - 3]], '#274435');
    polygon(ctx, [[x, y - tall], [x - 3, y - 5], [x + 1, y - 6]], '#507450');
  }

  function getLandscape() {
    if (landscape) return landscape;
    landscape = document.createElement('canvas');
    landscape.width = map.w;
    landscape.height = map.h;
    const ctx = landscape.getContext('2d');
    ctx.fillStyle = '#293d4a';
    ctx.fillRect(0, 0, map.w, map.h);
    const shore = [[0, 37], [18, 24], [48, 17], [78, 19], [108, 8], [151, 13], [174, 25], [204, 14], [254, 16], [280, 31], [280, 96], [249, 99], [219, 92], [185, 102], [135, 97], [100, 106], [74, 92], [34, 91], [0, 102]];
    polygon(ctx, shore.map(([x, y]) => [x, y + 4]), '#6e5a43');
    polygon(ctx, shore, '#65774e');
    polygon(ctx, [[0, 38], [38, 25], [80, 28], [109, 13], [154, 21], [177, 38], [158, 90], [115, 100], [87, 86], [39, 85], [0, 94]], '#788452');
    polygon(ctx, [[174, 31], [209, 18], [255, 20], [280, 33], [280, 92], [245, 96], [219, 86], [185, 96], [159, 83]], '#455b49');
    polygon(ctx, [[11, 40], [23, 29], [35, 38], [44, 29], [56, 38], [66, 33], [73, 43], [18, 44]], '#5e6550');
    polygon(ctx, [[18, 38], [23, 29], [30, 36], [25, 34]], '#a5a07a');
    polygon(ctx, [[40, 36], [44, 29], [50, 34]], '#979475');
    polygon(ctx, [[207, 83], [219, 73], [229, 75], [242, 67], [256, 73], [267, 85], [243, 89]], '#536450');
    route(ctx, [[219, 79], [228, 81], [243, 75], [254, 79]], '#69775b', 2);
    const stream = [[151, 0], [145, 18], [152, 36], [176, 50], [175, 67], [189, 80], [179, 110]];
    route(ctx, stream, '#405e61', 13);
    route(ctx, stream, '#3d687c', 9);
    route(ctx, [[150, 13], [150, 24], [159, 37]], '#6291a0', 1);
    route(ctx, [[180, 82], [178, 95]], '#6291a0', 1);

    const trail = [[45, 54], [65, 56], [83, 67], [104, 65], [137, 74], [154, 66], [176, 65], [192, 55], [217, 52], [232, 43]];
    route(ctx, trail, '#514a35', 6);
    route(ctx, trail, '#bba478', 4);
    for (let x = 169; x < 184; x += 2) {
      ctx.fillStyle = x % 4 === 1 ? '#c09766' : '#99764d';
      ctx.fillRect(x, 62, 2, 7);
    }
    let seed = 615;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 135; i++) {
      const x = 8 + Math.floor(random() * 265);
      const y = 20 + Math.floor(random() * 70);
      if (regions.some((r) => Math.abs(r.x - x) < 19 && Math.abs(r.y - y) < 18)) continue;
      if (trail.some(([tx, ty]) => Math.hypot(tx - x, ty - y) < 11)) continue;
      if (stream.some(([rx, ry]) => Math.hypot(rx - x, ry - y) < 14)) continue;
      if ((x < 20 && y < 40) || (x > 260 && y < 32)) continue;
      if (i % 3 === 0) tree(ctx, x, y, 8 + Math.floor(random() * 7));
      else {
        ctx.fillStyle = i % 2 ? '#8a8b57' : '#5e714b';
        ctx.fillRect(x, y, 3, 1);
      }
    }

    // Silhuetas diferentes para reconhecer os três destinos pelo mapa.
    ctx.fillStyle = '#554547';
    ctx.fillRect(34, 39, 22, 15);
    ctx.fillStyle = '#9a8070';
    ctx.fillRect(33, 34, 6, 20);
    ctx.fillRect(51, 34, 6, 20);
    ctx.fillRect(39, 40, 12, 3);
    ctx.fillStyle = '#ba9b83';
    for (const x of [33, 37, 51, 55]) ctx.fillRect(x, 32, 2, 3);
    ctx.fillRect(34, 39, 3, 1);
    ctx.fillRect(52, 38, 3, 1);
    ctx.fillStyle = '#432f36';
    ctx.fillRect(43, 46, 5, 8);
    for (const [x, y] of [[132, 61], [141, 65], [124, 67]]) {
      ctx.fillStyle = '#a78b64';
      ctx.fillRect(x - 3, y - 3, 7, 6);
      polygon(ctx, [[x - 5, y - 3], [x, y - 8], [x + 6, y - 3]], '#79483e');
      ctx.fillStyle = '#cbab72';
      ctx.fillRect(x + 1, y - 1, 2, 2);
    }
    ctx.fillStyle = '#382d47';
    ctx.fillRect(228, 34, 8, 11);
    polygon(ctx, [[224, 35], [232, 26], [241, 35]], '#663c56');
    ctx.fillStyle = '#b75867';
    ctx.fillRect(240, 27, 4, 5);
    ctx.fillStyle = '#c1a28b';
    ctx.fillRect(242, 32, 1, 5);
    return landscape;
  }

  function render(ctx, tick, selected, hero) {
    const T = K8.UI.Theme;
    const active = regions[selected];
    ctx.fillStyle = '#171c24';
    ctx.fillRect(0, 0, 1280, 720);
    T.text(ctx, 'MAPA DO REINO', 80, 66, 32, '#f4e3bf', 'left', '900');
    T.text(ctx, hero.name, 1200, 65, 19, '#d8cbb5', 'right', '800');
    T.box(ctx, map.x - 4, map.y - 4, map.w * map.scale + 8, map.h * map.scale + 8, '#34434d', '#8b7658', 5);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(approvedLandscape.naturalWidth ? approvedLandscape : getLandscape(),
      map.x, map.y, map.w * map.scale, map.h * map.scale);
    const outpost = regions[2];
    if (outpostArt.naturalWidth) {
      const x = map.x + outpost.x * map.scale;
      const y = map.y + outpost.y * map.scale;
      ctx.drawImage(outpostArt, 384, 993, 192, 63, x - 52, y - 42, 104, 34);
    }
    ctx.restore();
    for (const [index, region] of regions.entries()) {
      const x = map.x + region.x * map.scale;
      const y = map.y + region.y * map.scale;
      if (index === selected) {
        ctx.strokeStyle = region.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 13 + Math.sin(tick * 4) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      polygon(ctx, [[x, y - 8], [x + 8, y], [x, y + 8], [x - 8, y]], '#27242a');
      polygon(ctx, [[x, y - 5], [x + 5, y], [x, y + 5], [x - 5, y]], region.color);
      T.box(ctx, x - 103, y + 20, 206, 31, 'rgba(27,31,35,.88)', index === selected ? region.color : '#716956', 5);
      T.text(ctx, region.name, x, y + 40, 14, '#fff1d7', 'center', '800');
    }
    T.box(ctx, back.x, back.y, back.w, back.h, '#242a33', '#716956', 6);
    T.text(ctx, 'Voltar [Esc]', back.x + back.w / 2, back.y + 30, 16, '#e0d5be', 'center', '750');
    T.text(ctx, active.detail, 640, 628, 20, active.color, 'center', '800');
    T.box(ctx, enter.x, enter.y, enter.w, enter.h, '#685133', active.color, 6);
    T.text(ctx, 'Entrar [Enter]', enter.x + enter.w / 2, enter.y + 30, 17, '#fff4dc', 'center', '850');
  }

  function hitTest(x, y) {
    const inside = (rect) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
    if (inside(back)) return 'back';
    if (inside(enter)) return 'enter';
    const index = regions.findIndex((region) => inside({
      x: map.x + region.x * map.scale - 103,
      y: map.y + region.y * map.scale - 30,
      w: 206, h: 81,
    }));
    return index < 0 ? null : index;
  }

  return { regions, render, hitTest };
})();
