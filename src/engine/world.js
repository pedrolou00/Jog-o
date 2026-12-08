// ============================================================
// KINGDOM 8-BIT - Mundo, Parallax, Ciclo Dia/Noite e Reflexo na Água
// ============================================================
window.K8 = window.K8 || {};

const kingdomArt = new Image();
kingdomArt.src = 'src/visuals/art/forest-kingdom.png';
const constructionArt = new Image();
constructionArt.src = 'src/visuals/art/construction-stages.png';
const refinedConstructionArt = new Image();
refinedConstructionArt.src = 'src/visuals/art/construction-refined.png';
const stonePropsArt = new Image();
stonePropsArt.src = 'src/visuals/art/woodland-stone-props.png';
const landscapeArt = new Image();
landscapeArt.src = 'src/visuals/art/woodland-tiles.png';
const treeTextureArt = new Image();
treeTextureArt.src = 'src/visuals/art/woodland-tree-textures.png';
const refinedTreeArt = new Image();
refinedTreeArt.src = 'src/visuals/art/woodland-trees-refined.png';
const backdropArt = new Image();
backdropArt.src = 'src/visuals/art/woodland-backdrop.png';
const floraArt = new Image();
floraArt.src = 'src/visuals/art/woodland-flora.png';
const refinedFloraArt = new Image();
refinedFloraArt.src = 'src/visuals/art/forest-plants-refined.png';
const trailArt = new Image();
trailArt.src = 'src/visuals/art/woodland-trail.png';
const grassArt = new Image();
grassArt.src = 'src/visuals/art/woodland-grass.png';
const mossArt = new Image();
mossArt.src = 'src/visuals/art/woodland-moss.png';
const BANK_DEPTH = 22;
let bankFrames = null;
let openTrailTexture = null;
const BANK_WIND_FRAMES = 12;
const FOREST_REACH = 58;
const WORKSHOP_ART = { builder: 20, archer: 21, knight: 22 };
// Atlas stages store width scale, height scale and the visible height before scaling.
const CONSTRUCTION_SIZES = [
  [1.15, 1.05, 16], [1.60, 1.70, 28], [1.86, 1.72, 45], [1.80, 1.66, 58], [1.66, 1.66, 71.5],
  [1.45, 1.12, 9], [1.72, 1.65, 27.5], [1.76, 1.68, 49],
  [1.10, 1.12, 10.5], [1.57, 1.59, 29], [1.66, 1.65, 28.5], [1.68, 1.65, 37.5],
  [1.15, 1.12, 7], [1.67, 1.52, 53], [1.66, 1.57, 65], [1.14, 1.15, 10],
  [1.84, 1.81, 34], [1.84, 1.81, 34], [1.49, 1.65, 25.5], [1.69, 1.76, 27.5],
  [1.84, 1.86, 25.5], [1.84, 1.86, 26.5], [1.84, 1.80, 30], [1.49, 1.65, 25.5], [1.76, 1.60, 24.5],
];
const CONSTRUCTION_FOOTPRINTS = [13, 49, 59, 75, 91, 32, 51, 54, 24, 25, 30, 34, 20, 25, 33, 22, 45, 45, 32, 41, 32, 32, 32, 32, 57];
const TREE_ART = { oak: 0, ancientOak: 1, pine: 2, birch: 3 };
const TREE_KINDS = ['oak', 'ancientOak', 'pine', 'birch'];
// Recortes do atlas e posição horizontal do tronco ou centro da base.
const LANDSCAPE_PROPS = [
  [19, 8, 154, 152, 98], [46, 41, 143, 119, 90],
  [34, 4, 119, 156, 92], [43, 4, 107, 156, 95],
  [6, 41, 178, 118, 96], [5, 84, 181, 75, 96],
  [5, 68, 180, 91, 96], [6, 106, 180, 51, 96],
];
const kingdomTiles = {
  woods: [0, 0, 452, 379],
  turf: [0, 379, 245, 23],
  portal: [486, 0, 394, 404],
  tower: [882, 0, 236, 405],
  timber: [0, 403, 143, 113],
  stone: [144, 403, 86, 74],
  ruins: [231, 407, 809, 228],
  tree: [0, 521, 229, 234],
};

function drawKingdomTile(ctx, tile, x, y, w, h) {
  if (!kingdomArt.naturalWidth) return false;
  ctx.drawImage(kingdomArt, ...kingdomTiles[tile], x, y, w, h);
  return true;
}

const REFINED_CONSTRUCTION_FRAMES = [
  [101, 172, 52, 59], [295, 149, 155, 82], [527, 98, 182, 133], [762, 68, 212, 163],
  [0, 262, 252, 196], [315, 422, 116, 37], [535, 369, 163, 91], [779, 317, 177, 143],
  [81, 639, 94, 47], [323, 594, 97, 91], [567, 595, 101, 89], [809, 569, 117, 117],
  [84, 871, 86, 41], [313, 757, 121, 155], [557, 725, 123, 187], [821, 864, 97, 49],
  [40, 1025, 170, 114], [286, 1025, 170, 114], [556, 1044, 125, 96], [789, 1043, 163, 97],
  [55, 1238, 142, 102], [306, 1241, 137, 99], [548, 1226, 142, 114], [804, 1241, 131, 100],
  [13, 1452, 223, 100],
];

function drawConstruction(ctx, stage, x, ground) {
  const size = CONSTRUCTION_SIZES[stage];
  const refinedFrame = refinedConstructionArt.naturalWidth && REFINED_CONSTRUCTION_FRAMES[stage];
  if (!size || (!refinedFrame && !constructionArt.naturalWidth)) return false;
  const width = Math.round(96 * size[0]);
  const height = Math.round(88 * size[1]);
  const footprint = Math.round(CONSTRUCTION_FOOTPRINTS[stage] * size[0]);
  const contactY = ground + 1;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (refinedFrame) {
    const artHeight = Math.round(size[2] * size[1]);
    ctx.drawImage(refinedConstructionArt, ...refinedFrame,
      x - Math.floor(footprint / 2), contactY - artHeight, footprint, artHeight);
  } else {
    ctx.drawImage(constructionArt, (stage % 4) * 192, Math.floor(stage / 4) * 176, 192, 176,
      x - Math.floor(width / 2), contactY - height, width, height);
  }
  ctx.restore();
  return true;
}

K8.constructionTop = function (stage) {
  const [, scale, height] = CONSTRUCTION_SIZES[stage];
  const hasArt = constructionArt.naturalWidth || refinedConstructionArt.naturalWidth;
  return K8.CONFIG.GROUND_Y + Number(Boolean(hasArt)) - Math.round(height * (hasArt ? scale : 1));
};

const STONE_PROP_FRAMES = {
  pebbles: [81, 353, 282, 158],
  boulder: [493, 262, 425, 249],
  foundation: [1059, 331, 418, 180],
  rubble: [1602, 304, 497, 207],
};

function drawStoneProp(ctx, kind, x, ground, height, mirror = false) {
  const frame = STONE_PROP_FRAMES[kind];
  if (!stonePropsArt.naturalWidth || !frame) return false;
  const width = Math.round(height * frame[2] / frame[3]);
  ctx.save();
  ctx.translate(Math.round(x), ground);
  if (mirror) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(stonePropsArt, ...frame, -Math.floor(width / 2), 1 - height, width, height);
  ctx.restore();
  return true;
}

function drawLandscapeProp(ctx, tile, x, ground, height, mirror) {
  if (!landscapeArt.naturalWidth) return false;
  const [left, top, width, sourceHeight, anchor] = LANDSCAPE_PROPS[tile];
  const scale = height / sourceHeight;
  ctx.save();
  ctx.translate(x, ground);
  if (mirror) ctx.scale(-1, 1);
  ctx.drawImage(landscapeArt, tile % 4 * 192 + left, Math.floor(tile / 4) * 160 + top,
    width, sourceHeight, Math.round((left - anchor) * scale), -height, Math.round(width * scale), height);
  ctx.restore();
  return true;
}

// Retângulo do sprite e ponto de apoio horizontal do tronco.
const REFINED_TREE_FRAMES = [
  [51, 123, 436, 453, 215],
  [600, 119, 522, 457, 160],
  [1208, 115, 313, 461, 157],
  [1749, 119, 321, 457, 151],
];

function drawTexturedTree(ctx, tile, height, mirror, grounded) {
  const frame = refinedTreeArt.naturalWidth && REFINED_TREE_FRAMES[tile];
  if (frame) {
    const [left, top, width, sourceHeight, root] = frame;
    const scale = height / sourceHeight;
    ctx.save();
    if (mirror) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(refinedTreeArt, left, top, width, sourceHeight,
      -Math.round(root * scale), (grounded ? 1 : 0) - height, Math.round(width * scale), height);
    ctx.restore();
    return true;
  }
  if (!treeTextureArt.naturalWidth) return false;
  const scale = height / 192;
  const sourceX = tile * 320;
  const width = Math.round(320 * scale);
  const left = -Math.round(140 * scale);
  ctx.save();
  if (mirror) ctx.scale(-1, 1);
  if (grounded) {
    const depth = 3;
    const rootRows = 8;
    const rootDepth = Math.max(1, Math.round(rootRows * scale));
    ctx.drawImage(treeTextureArt, sourceX, 0, 320, 192 - rootRows,
      left, depth - height, width, height - rootDepth);
    ctx.globalAlpha *= 0.72;
    ctx.drawImage(treeTextureArt, sourceX, 192 - rootRows, 320, rootRows,
      left, depth - rootDepth, width, rootDepth);
  } else {
    ctx.drawImage(treeTextureArt, sourceX, 0, 320, 192, left, -height, width, height);
  }
  ctx.restore();
  return true;
}

function drawRepeatingLayer(ctx, draw, scroll, width, y, height) {
  const first = Math.floor(scroll / width);
  for (let i = first; i * width - scroll < K8.CONFIG.WIDTH; i++) {
    const mirrored = i % 2 !== 0;
    ctx.save();
    ctx.translate(i * width - scroll + (mirrored ? width : 0), y);
    if (mirrored) ctx.scale(-1, 1);
    draw(0, 0, width, height);
    ctx.restore();
  }
}

function getBankTexture(tick) {
  if (bankFrames) return bankFrames[Math.floor(tick * 12) % BANK_WIND_FRAMES];
  const width = 192;
  const height = BANK_DEPTH * 3;
  const texture = document.createElement('canvas');
  texture.width = width;
  texture.height = height;
  const ctx = texture.getContext('2d');
  // Máscara gradual para fazer as raízes aparecerem por baixo da grama.
  ctx.drawImage(landscapeArt, 192, 325, width, height, 0, 0, width, height);
  const roots = ctx.createLinearGradient(0, 0, 0, height);
  roots.addColorStop(0.27, 'rgba(0,0,0,0)');
  roots.addColorStop(0.68, 'rgba(0,0,0,0.38)');
  roots.addColorStop(1, 'rgba(0,0,0,0.56)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = roots;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'destination-over';
  ctx.drawImage(landscapeArt, 0, 321, width, height, 0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';
  const bankShadow = ctx.createLinearGradient(0, 0, 0, height);
  bankShadow.addColorStop(0.68, 'rgba(34,24,26,0)');
  bankShadow.addColorStop(1, 'rgba(34,24,26,0.45)');
  ctx.fillStyle = bankShadow;
  ctx.fillRect(0, 0, width, height);
  // Move apenas as lâminas do gramado. A deformação diminui junto às raízes.
  const grassDepth = 30;
  bankFrames = Array.from({ length: BANK_WIND_FRAMES }, (_, frame) => {
    const animated = document.createElement('canvas');
    animated.width = width;
    animated.height = height;
    const art = animated.getContext('2d');
    art.drawImage(texture, 0, 0);
    const phase = frame / BANK_WIND_FRAMES * Math.PI * 2;
    for (let row = 0; row < grassDepth; row++) {
      const bend = Math.round(Math.sin(phase + row * 0.075) * 5 * (1 - row / grassDepth));
      if (!bend) continue;
      const cut = Math.abs(bend);
      art.clearRect(0, row, width, 1);
      if (bend > 0) {
        art.drawImage(texture, width - cut, row, cut, 1, 0, row, cut, 1);
        art.drawImage(texture, 0, row, width - cut, 1, cut, row, width - cut, 1);
      } else {
        art.drawImage(texture, cut, row, width - cut, 1, 0, row, width - cut, 1);
        art.drawImage(texture, 0, row, cut, 1, width - cut, row, cut, 1);
      }
    }
    return animated;
  });
  return bankFrames[Math.floor(tick * 12) % BANK_WIND_FRAMES];
}

function drawGrassTuft(ctx, x, ground, height, bend, night) {
  ctx.fillStyle = night ? '#31432d' : '#45522c';
  ctx.fillRect(x - 2, ground - 1, 5, 2);
  for (let blade = -1; blade <= 1; blade++) {
    const tipY = ground - height + Math.abs(blade) * 2;
    const rootX = x + blade;
    const tipX = rootX + blade + bend;
    ctx.fillStyle = night ? '#546746' : '#697d43';
    const middleY = Math.floor((ground + tipY) / 2);
    ctx.fillRect(rootX, middleY, 1, ground - middleY);
    ctx.fillRect(Math.min(rootX, tipX), middleY - 1, Math.abs(tipX - rootX) + 1, 1);
    ctx.fillRect(tipX, tipY, 1, middleY - tipY);
    ctx.fillStyle = night ? '#71825a' : '#9aab61';
    ctx.fillRect(tipX, tipY, 1, 1);
  }
}

function getOpenTrailTexture() {
  if (openTrailTexture) return openTrailTexture;
  const texture = document.createElement('canvas');
  texture.width = trailArt.naturalWidth;
  texture.height = trailArt.naturalHeight;
  const ctx = texture.getContext('2d');
  ctx.drawImage(trailArt, 0, 0);
  // Usa um trecho vizinho de terra para cobrir os tufos que vieram na arte.
  for (const [start, clean] of [[99, 307], [898, 843], [1797, 1738]]) {
    const width = 58;
    const height = 57;
    ctx.save();
    for (let x = 0; x < width; x++) {
      ctx.globalAlpha = Math.min(1, x / 6, (width - 1 - x) / 6);
      ctx.drawImage(trailArt, clean + x, 0, 1, height, start + x, 0, 1, height);
    }
    ctx.restore();
  }
  openTrailTexture = texture;
  return texture;
}

function forestCoverAt(trees, x, buildingSites = [], townBounds = null) {
  let clearing = 1;
  for (const [center, halfWidth, tower] of buildingSites) {
    if (tower?.siteTree?.alive) continue;
    const edge = Math.abs(center - x) - halfWidth - 8;
    if (edge <= 0) return 0;
    clearing = Math.min(clearing, edge / 14);
  }
  let cover = 0;
  for (const tree of trees) {
    if (tree.alive && !tree.falling) cover += Math.max(0, 1 - Math.abs(tree.x - x) / FOREST_REACH);
  }
  if (townBounds) {
    const outsideTown = Math.max(0, townBounds[0] - x, x - townBounds[1]);
    cover = Math.max(cover, Math.min(1, outsideTown / 66) * 1.55);
  }
  return cover * clearing;
}

function drawForestGround(ctx, world, scroll, ground) {
  if (!grassArt.naturalWidth && !mossArt.naturalWidth) return;
  const width = K8.CONFIG.WIDTH;
  const scale = K8.CONFIG.UI_SCALE;
  const layer = world.forestGroundLayer;
  const surface = layer.getContext('2d');
  const trees = world.trees.filter(({ x }) => x >= scroll - FOREST_REACH && x <= scroll + width + FOREST_REACH);
  const samples = [];
  for (let x = 0; x <= width; x += 8) {
    samples.push(forestCoverAt(trees, scroll + x, world.buildingSites, world.townBounds));
  }
  surface.save();
  surface.setTransform(scale, 0, 0, scale, 0, 0);
  surface.imageSmoothingEnabled = false;
  const layers = [
    [grassArt, (cover) => Math.max(0, Math.min(1, (cover - 0.18) / 0.55))],
    [mossArt, (cover) => Math.max(0, Math.min(1, (cover - 1.02) / 0.48))],
  ];
  for (const [art, opacity] of layers) {
    if (!art.naturalWidth) continue;
    const coverage = samples.map(opacity);
    if (!coverage.some(Boolean)) continue;
    surface.clearRect(0, 0, width, BANK_DEPTH);
    surface.globalCompositeOperation = 'source-over';
    drawRepeatingLayer(surface, (x, y, w, h) => surface.drawImage(art, x, y, w, h),
      scroll, 224, 0, BANK_DEPTH);
    const blend = surface.createLinearGradient(0, 0, width, 0);
    coverage.forEach((alpha, index) => blend.addColorStop(index / (coverage.length - 1), `rgba(0,0,0,${alpha})`));
    surface.globalCompositeOperation = 'destination-in';
    surface.fillStyle = blend;
    surface.fillRect(0, 0, width, BANK_DEPTH);
    ctx.drawImage(layer, 0, ground, width, BANK_DEPTH);
  }
  surface.restore();
}

function shadePortalForest(ctx, world, top, height) {
  const { WIDTH, GROUND_Y } = K8.CONFIG;
  const radius = 150;
  for (const portal of world.portals) {
    const x = Math.round(portal.x - world.cameraX);
    if (portal.destroyed || x < -radius || x > WIDTH + radius) continue;
    const y = GROUND_Y - 24;
    const shade = ctx.createRadialGradient(x, y, 12, x, y, radius);
    shade.addColorStop(0, 'rgba(24, 12, 34, 0.53)');
    shade.addColorStop(0.55, 'rgba(24, 12, 34, 0.29)');
    shade.addColorStop(1, 'rgba(24, 12, 34, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(x - radius, top, radius * 2, height);
  }
}

function drawArenaBackdrop(ctx, world, tick, ground) {
  const arena = world.bossArena;
  const commander = arena.id === 'commander';
  const x = Math.round((commander ? arena.minX + 25 : arena.maxX - 25) - world.cameraX);
  if (commander) {
    drawConstruction(ctx, 3, x, ground);
    for (const side of [-1, 1]) {
      const pole = x + side * 28;
      const bannerY = ground - 41 + Math.floor(Math.sin(tick * 3 + side) * 2);
      ctx.fillStyle = '#4c3928';
      ctx.fillRect(pole, ground - 49, 2, 42);
      ctx.fillStyle = '#63663a';
      ctx.fillRect(pole - 6, bannerY, 14, 15);
      ctx.fillStyle = '#c9ad64';
      ctx.fillRect(pole - 3, bannerY + 5, 8, 2);
      ctx.fillRect(pole, bannerY + 3, 2, 7);
    }
    return;
  }
  if (arena.id === 'isaac') {
    drawConstruction(ctx, 3, x, ground);
    const gateX = Math.round(arena.gateX - world.cameraX);
    const gateTop = ground - 52;
    const openness = world.boss?.gateOpen ?? 1;
    const rattle = world.boss?.gateRattle ?? 0;
    ctx.fillStyle = '#29232a';
    ctx.fillRect(gateX - 27, gateTop, 54, 52);
    ctx.fillStyle = '#131117';
    ctx.fillRect(gateX - 21, gateTop + 5, 42, 47);
    ctx.save();
    ctx.beginPath();
    ctx.rect(gateX - 21, gateTop + 5, 42, 47);
    ctx.clip();
    for (const side of [-1, 1]) {
      const slide = Math.round(openness * 23);
      const left = gateX + (side < 0 ? -21 : 0) + side * slide + rattle;
      ctx.fillStyle = '#484044';
      ctx.fillRect(left, gateTop + 6, 21, 46);
      ctx.fillStyle = '#312d33';
      for (let bar = 0; bar < 21; bar += 4) ctx.fillRect(left + bar, gateTop + 8, 1, 43);
      ctx.fillStyle = '#7c4e3a';
      ctx.fillRect(left, gateTop + 12, 21, 3);
      ctx.fillRect(left, gateTop + 37, 21, 4);
      for (let i = 0; i < 11; i++) {
        ctx.fillStyle = i % 2 ? '#885041' : '#a06343';
        ctx.fillRect(left + (i * 13 + 4) % 19, gateTop + 10 + (i * 17) % 39, 2 + i % 2, 1);
      }
      ctx.fillStyle = '#a38a73';
      ctx.fillRect(left + 9, gateTop + 30, 3, 4);
    }
    ctx.restore();
    for (const side of [-1, 1]) {
      const pillar = gateX + side * 23;
      ctx.fillStyle = '#514348';
      ctx.fillRect(pillar - 2, gateTop + 1, 5, 51);
      ctx.fillStyle = '#8a6955';
      ctx.fillRect(pillar - 2, gateTop + 2, 2, 48);
    }
    for (const side of [-1, 1]) {
      const pole = x + side * 29;
      ctx.fillStyle = '#51362b';
      ctx.fillRect(pole, ground - 39, 2, 34);
      ctx.fillStyle = '#742f37';
      ctx.fillRect(pole - 5, ground - 37, 11, 12);
      ctx.fillStyle = '#d68b67';
      ctx.fillRect(pole - 2, ground - 33, 5, 1);
    }
    return;
  }

  const fog = ctx.createRadialGradient(x, ground - 8, 4, x, ground - 8, 108);
  fog.addColorStop(0, 'rgba(99, 78, 110, 0.30)');
  fog.addColorStop(1, 'rgba(99, 78, 110, 0)');
  ctx.fillStyle = fog;
  ctx.fillRect(x - 108, ground - 62, 216, 62);
  for (let i = 0; i < 3; i++) {
    const balloonX = x - 15 + i * 14;
    const balloonY = ground - 38 - (i % 2) * 11 + Math.round(Math.sin(tick * 2.4 + i) * 2);
    ctx.fillStyle = '#4a3948';
    ctx.fillRect(balloonX, balloonY + 10, 1, ground - balloonY - 10);
    ctx.fillStyle = '#481e34';
    ctx.fillRect(balloonX - 4, balloonY + 2, 9, 9);
    ctx.fillStyle = '#b74255';
    ctx.fillRect(balloonX - 3, balloonY, 7, 9);
    ctx.fillStyle = '#e77c83';
    ctx.fillRect(balloonX - 2, balloonY + 2, 2, 3);
  }
}

function drawWoodlandBackdrop(ctx, camera, width, ground) {
  const panoramaWidth = Math.round(width * 1.2);
  const range = K8.CONFIG.WORLD_WIDTH - width;
  const scroll = Math.round(Math.max(0, Math.min(1, camera / range)) * (panoramaWidth - width));
  const sourceHeight = Math.min(backdropArt.naturalHeight, Math.round(backdropArt.naturalWidth * ground / panoramaWidth));
  const sourceY = Math.round((backdropArt.naturalHeight - sourceHeight) * 0.55);
  ctx.drawImage(backdropArt, 0, sourceY, backdropArt.naturalWidth, sourceHeight, -scroll, 0, panoramaWidth, ground);
}

const REFINED_FLORA_FRAMES = [
  [24, 75, 329, 277], [406, 63, 346, 289], [791, 119, 354, 234], [1180, 62, 348, 292], [1564, 129, 362, 225],
  [27, 468, 337, 283], [405, 502, 347, 256], [789, 491, 346, 264], [1184, 486, 342, 269], [1563, 486, 358, 266],
];

function drawRefinedPlant(ctx, frame, x, ground, height, sway = 0, night = false) {
  if (!refinedFloraArt.naturalWidth || !frame) return false;
  const width = Math.round(height * frame[2] / frame[3]);
  ctx.save();
  ctx.translate(x, ground);
  ctx.globalAlpha *= night ? 0.79 : 1;
  ctx.transform(1, 0, sway, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(refinedFloraArt, ...frame, -Math.floor(width / 2), 1 - height, width, height);
  ctx.restore();
  return true;
}

function drawWoodlandPlant(ctx, plant, x, ground, tick, night) {
  const index = Math.floor(plant.x / 13) % 4;
  const height = (plant.isShroom ? 11 : 12) + (index === 2 ? 2 : 0);
  const sway = plant.isShroom ? 0 : Math.round(Math.sin(tick * 2.4 + plant.x) * 2) * 0.075;
  const frame = REFINED_FLORA_FRAMES[index + (plant.isShroom ? 5 : 0)];
  if (drawRefinedPlant(ctx, frame, x, ground, height, sway, night)) return true;
  if (!floraArt.naturalWidth) return false;

  const width = (plant.isShroom ? 14 : 16) + index % 2 * 3;
  ctx.save();
  ctx.translate(x, ground);
  if (night) ctx.globalAlpha *= 0.79;
  ctx.transform(1, 0, sway, 1, 0, 0);
  ctx.drawImage(floraArt, index * 96, plant.isShroom ? 80 : 0, 96, 80,
    -Math.floor(width / 2), -height, width, height);
  ctx.restore();
  return true;
}

function drawWindmillSails(ctx, x, ground, tick) {
  const hubY = ground - 34;
  ctx.fillStyle = '#654834';
  ctx.fillRect(x - 6, hubY - 5, 12, 15);
  ctx.fillStyle = '#936448';
  ctx.fillRect(x - 4, hubY - 7, 8, 3);
  ctx.fillStyle = '#a47452';
  ctx.fillRect(x - 4, hubY + 1, 2, 9);
  ctx.save();
  ctx.translate(x, hubY);
  ctx.rotate(Math.floor(tick * 12) * Math.PI / 48);
  for (let blade = 0; blade < 4; blade++) {
    ctx.fillStyle = '#3d2d2b';
    ctx.fillRect(0, -1, 15, 2);
    ctx.fillRect(5, -4, 10, 6);
    ctx.fillStyle = '#d9b68b';
    ctx.fillRect(6, -3, 8, 4);
    ctx.fillStyle = '#f1cca1';
    ctx.fillRect(6, -3, 1, 4);
    ctx.rotate(Math.PI / 2);
  }
  ctx.fillStyle = '#735139';
  ctx.fillRect(-2, -2, 4, 4);
  ctx.fillStyle = '#cca477';
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function drawPineCanopy(ctx, height, variant, night) {
  const top = -height - 5;
  const depth = height - 5;
  const canopy = night ? ['#1c2524', '#2a352d', '#384534'] : ['#303b2e', '#465038', '#5e6542'];

  for (let row = 0; row < depth; row++) {
    const t = row / depth;
    let radius = 0;
    for (let tier = 0; tier < 4; tier++) {
      const growth = (t - tier * 0.19) / 0.40;
      if (growth < 0 || growth > 1) continue;
      const taper = growth < 0.79 ? growth / 0.79 : 1 - (growth - 0.79) * 3;
      radius = Math.max(radius, (5 + tier * 3) * taper);
    }
    if (radius < 0.5 && row !== 0) continue;

    const lean = Math.round((1 - t) * (variant ? 2 : -1));
    const left = Math.round(radius + (row * 11 + variant) % 4 / 3);
    const right = Math.round(radius + (row * 7 + variant) % 5 / 4);
    ctx.fillStyle = canopy[0];
    ctx.fillRect(lean - left, top + row, left + right + 1, 1);
    if (left + right > 3) {
      ctx.fillStyle = canopy[1];
      ctx.fillRect(lean - left + 1, top + row, left + Math.floor(right * 0.32), 1);
      if ((row + variant) % 4 !== 3) {
        ctx.fillStyle = canopy[2];
        ctx.fillRect(lean - Math.max(1, Math.floor(left * 0.68)), top + row, Math.max(1, Math.ceil(left / 3)), 1);
      }
    }
  }
}

K8.World = function (themeId) {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const GY = K8.CONFIG.GROUND_Y;
  const CX = K8.CONFIG.CENTER_X;

  this.themeId = themeId === 'assassino' ? 'arqueiro' : themeId || 'arqueiro';
  this.theme = (K8.KingdomThemes && K8.KingdomThemes[this.themeId]) || {
    grassTop: '#408f52',
    grassBody: '#2f7041',
    treeDensityStep: 36,
    leafColors: ['#14532d', '#166534', '#22c55e', '#4ade80'],
    trunkColor: '#4a2e1b',
    baseWall: '#78350f',
    baseWallDark: '#5c280b',
    roofColor: '#b91c1c',
    bannerColor: '#eab308',
    bannerTrim: '#ef4444',
    ambientColor: 'rgba(254, 240, 138, 0.45)',
    glowColor: 'rgba(251, 146, 60, 0.14)',
  };

  this.timeOfDay = 0.08; // 0..1 (0..0.58 dia, 0.58..1 noite)
  this.day = 1;
  this.isNight = false;
  this.isBloodMoon = false;
  this.cameraX = CX - W / 2;
  this.shake = 0;

  // Estrelas fixas
  this.stars = [];
  for (let i = 0; i < 65; i++) {
    this.stars.push({
      x: Math.floor(Math.random() * W),
      y: Math.floor(Math.random() * (GY - 65)),
      phase: Math.random() * 6.28,
    });
  }

  // Base Central
  this.base = {
    x: CX,
    level: 0,
    hp: 0,
    maxHp: 0,
  };

  // Montaria desbloqueada
  this.mountUnlocked = false;
  this.shrineBuffTimer = 0;

  // Fazenda
  this.farm = { x: CX - 234, level: 0 };

  // Muralhas (Esquerda e Direita - Interna e Externa)
  this.walls = [
    { id: 'w_l1', side: -1, x: CX - 418, level: 0, hp: 0, maxHp: 0 },
    { id: 'w_r1', side: 1, x: CX + 447, level: 0, hp: 0, maxHp: 0 },
    { id: 'w_l2', side: -1, x: CX - 849, level: 0, hp: 0, maxHp: 0 },
    { id: 'w_r2', side: 1, x: CX + 876, level: 0, hp: 0, maxHp: 0 },
  ];

  // Torres de Arqueiro
  this.towers = [
    { id: 't_l1', x: CX - 331, level: 0, archers: [] },
    { id: 't_r1', x: CX + 345, level: 0, archers: [] },
    { id: 't_l2', x: CX - 747, level: 0, archers: [] },
    { id: 't_r2', x: CX + 776, level: 0, archers: [] },
  ];

  // Oficinas de Ferramentas
  this.stands = [
    { type: 'builder', x: CX - 139, cost: 3, stock: 2, label: 'Martelo (Construtor)' },
    { type: 'archer',  x: CX + 139, cost: 2, stock: 3, label: 'Arco (Arqueiro)' },
    { type: 'knight',  x: CX + 239, cost: 4, stock: 2, reqBase: 2, label: 'Espada (Cavaleiro)' },
  ];

  // Acampamentos de Errantes (recrutam aldeoes)
  this.camps = [
    { x: CX - 635, timer: 4, available: 2 },
    { x: CX - 951, timer: 6, available: 2 },
    { x: CX + 658, timer: 4, available: 2 },
    { x: CX + 978, timer: 6, available: 2 },
  ];

  // Estabulo & Santuario
  this.stable = { x: CX - 522, unlocked: false, cost: 4 };
  this.shrine = { x: CX + 545, cost: 5, cooldown: 0 };

  // Portais da Ganancia (bem resistentes e defendidos por guardioes!)
  this.portals = [
    { id: 'p_west', side: -1, x: 260, hp: 950, maxHp: 950, destroyed: false, hitFlash: 0, spawnTimer: 0, defendCd: 0, defenseStage: 0 },
    { id: 'p_east', side: 1,  x: 3140, hp: 950, maxHp: 950, destroyed: false, hitFlash: 0, spawnTimer: 0, defendCd: 0, defenseStage: 0 },
  ];
  this.buildingSites = [
    [this.base.x, 57], [this.farm.x, 38], [this.stable.x, 33], [this.shrine.x, 20],
    ...this.stands.map(({x}) => [x, 23]),
    ...this.towers.map((tower) => [tower.x, 24, tower]),
    ...this.walls.map(({x}) => [x, 22]),
    ...this.camps.map(({x}) => [x, 29]),
  ];
  this.townBounds = [this.stable.x - 42, this.shrine.x + 32];
  const nearBuilding = (x, margin) => this.buildingSites.some(([center, halfWidth]) => Math.abs(x - center) < halfWidth + margin);
  this.forestGroundLayer = document.createElement('canvas');
  this.forestGroundLayer.width = W * K8.CONFIG.UI_SCALE;
  this.forestGroundLayer.height = BANK_DEPTH * K8.CONFIG.UI_SCALE;

  // Arvores da floresta
  this.trees = [];
  const createTree = (x, h, kind) => ({
    x, h, kind, marked: false, chopProgress: 0, falling: false,
    fallAngle: 0, fallDir: 1, fallVel: 0, stump: false, alive: true,
  });
  const treeZones = [
    [350, 1080],
    [1160, 1410],
    [1990, 2240],
    [2320, 3050],
  ];
  const treeStep = this.theme.treeDensityStep || 36;
  treeZones.forEach(([minX, maxX]) => {
    for (let tx = minX; tx <= maxX; tx += treeStep + Math.floor(Math.random() * 20)) {
      if (nearBuilding(tx, 24)) continue;
      const heightVariation = Math.floor(Math.random() * 18);
      const kind = TREE_KINDS[Math.floor(Math.random() * TREE_KINDS.length)];
      const height = (kind === 'ancientOak' || kind === 'pine' ? 88 : 76) + heightVariation;
      this.trees.push(createTree(tx, height, kind));
    }
  });
  for (const tower of this.towers) {
    tower.siteTree = createTree(tower.x, 78, 'pine');
    tower.siteTree.towerSite = true;
    this.trees.push(tower.siteTree);
  }

  // Arbustos decorativos (spawners de coelhos)
  this.bushes = [];
  for (let bx = 420; bx <= 2980; bx += 145) {
    if (Math.abs(bx - CX) < 190 || nearBuilding(bx, 12)) continue;
    this.bushes.push({ x: bx, timer: 3 + Math.random() * 6 });
  }
  this.decorativeRocks = [];
  for (let x = 320, i = 0; x < 3100; x += 57 + i % 4 * 11, i++) {
    if (nearBuilding(x, 10)) continue;
    this.decorativeRocks.push({ x, large: i % 4 === 1, mirror: i % 2 === 0 });
  }

  // Flores e cogumelos decorativos no chao
  this.flowers = [];
  const flColors = ['#f43f5e', '#facc15', '#38bdf8', '#c084fc', '#fb923c'];
  for (let fx = 280; fx <= 3120; fx += 26 + Math.floor(Math.random() * 24)) {
    if (nearBuilding(fx, 6)) continue;
    this.flowers.push({
      x: fx,
      color: flColors[Math.floor(Math.random() * flColors.length)],
      isShroom: Math.random() < 0.25,
    });
  }

  // Passaros no ceu
  this.birds = [];
  for (let i = 0; i < 6; i++) {
    this.birds.push({
      x: Math.random() * W,
      y: 35 + Math.random() * 85,
      vx: 14 + Math.random() * 18,
      phase: Math.random() * 6,
    });
  }

  // Objetos dinamicos
  this.boss = null;
  this.coins = [];
  this.coinPickups = [];
  this.particles = [];
  this.projectiles = [];
  this.floatingTexts = [];
  this.enemies = [];
  this.soldiers = [];
  this.villagers = [];
  this.animals = [];

  // Canvas auxiliar para o reflexo da agua
  this.waterBuf = document.createElement('canvas');
  this.waterBuf.width = W * K8.CONFIG.UI_SCALE;
  this.waterBuf.height = (H - GY - BANK_DEPTH) * K8.CONFIG.UI_SCALE;
  this.waterCtx = this.waterBuf.getContext('2d');
};

K8.World.prototype.addText = function (x, y, text, color) {
  this.floatingTexts.push({
    x, y, text, color: color || '#fde047', life: 1.3, maxLife: 1.3,
  });
};

K8.World.prototype.spawnParticles = function (x, y, color, count, speed) {
  const sp = speed || 60;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * sp;
    this.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 25,
      size: Math.random() < 0.5 ? 2 : 1,
      color,
      life: 0.35 + Math.random() * 0.4,
      maxLife: 0.75,
    });
  }
};

K8.World.prototype.spawnCoin = function (x, y, vx, vy) {
  this.coins.push({
    x,
    y: y || K8.CONFIG.GROUND_Y - 12,
    vx: vx !== undefined ? vx : (Math.random() - 0.5) * 70,
    vy: vy !== undefined ? vy : -120 - Math.random() * 60,
    age: 0,
    pickupDelay: 0.35,
  });
};

K8.World.prototype.getSkyPalette = function () {
  const t = this.timeOfDay;
  // 0.00 Amanhecer -> 0.25 Meio-dia -> 0.52 Entardecer -> 0.65 Noite -> 0.95 Madrugada
  const lerp = (a, b, f) => Math.round(a + (b - a) * f);
  const mix = (c1, c2, f) =>
    `rgb(${lerp(c1[0], c2[0], f)},${lerp(c1[1], c2[1], f)},${lerp(c1[2], c2[2], f)})`;

  const DAWN_TOP = [55, 65, 118], DAWN_BOT = [245, 158, 110];
  const DAY_TOP = [56, 132, 204], DAY_BOT = [152, 214, 240];
  const DUSK_TOP = [72, 42, 98], DUSK_BOT = [235, 108, 92];
  const NIGHT_TOP = this.isBloodMoon ? [48, 12, 24] : [12, 16, 38];
  const NIGHT_BOT = this.isBloodMoon ? [108, 26, 38] : [28, 38, 76];

  let top, bot, darkness;
  if (t < 0.14) {
    const f = t / 0.14;
    top = mix(DAWN_TOP, DAY_TOP, f);
    bot = mix(DAWN_BOT, DAY_BOT, f);
    darkness = 0.22 * (1 - f);
  } else if (t < 0.45) {
    top = mix(DAY_TOP, DAY_TOP, 0);
    bot = mix(DAY_BOT, DAY_BOT, 0);
    darkness = 0;
  } else if (t < 0.58) {
    const f = (t - 0.45) / 0.13;
    top = mix(DAY_TOP, DUSK_TOP, f);
    bot = mix(DAY_BOT, DUSK_BOT, f);
    darkness = f * 0.35;
  } else if (t < 0.68) {
    const f = (t - 0.58) / 0.10;
    top = mix(DUSK_TOP, NIGHT_TOP, f);
    bot = mix(DUSK_BOT, NIGHT_BOT, f);
    darkness = 0.35 + f * 0.30;
  } else if (t < 0.92) {
    top = mix(NIGHT_TOP, NIGHT_TOP, 0);
    bot = mix(NIGHT_BOT, NIGHT_BOT, 0);
    darkness = 0.65;
  } else {
    const f = (t - 0.92) / 0.08;
    top = mix(NIGHT_TOP, DAWN_TOP, f);
    bot = mix(NIGHT_BOT, DAWN_BOT, f);
    darkness = 0.65 - f * 0.43;
  }
  return { top, bot, darkness };
};

K8.World.prototype.getActiveDefenseLine = function (side) {
  // Retorna a muralha construida mais externa do lado dado (-1 ou +1)
  const candidates = this.walls
    .filter((w) => w.side === side && w.level > 0 && w.hp > 0)
    .sort((a, b) => Math.abs(b.x - K8.CONFIG.CENTER_X) - Math.abs(a.x - K8.CONFIG.CENTER_X));
  if (candidates.length > 0) return candidates[0].x;
  return K8.CONFIG.CENTER_X + side * 85;
};

K8.World.prototype.damagePortal = function (pt, dmg) {
  if (!pt || pt.destroyed) return;
  const GY = K8.CONFIG.GROUND_Y;
  pt.hp -= dmg;
  pt.hitFlash = 0.12;
  K8.Audio.play('portalHit');
  this.spawnParticles(pt.x, GY - 20, '#e879f9', 6, 80);
  this.addText(pt.x, GY - 48, '-' + Math.round(dmg), '#f0abfc');
  if (K8.Events) {
    K8.Events.emit('portal:damaged', { portalId: pt.id, hp: pt.hp, maxHp: pt.maxHp });
  }

  if (pt.hp <= 0 || (this.boss && this.boss.hp > 0)) return;

  // Contra-ataque regular: invoca um guardiao do portal se cooldown pronto
  if (pt.defendCd <= 0 && this.enemies.length < 36) {
    pt.defendCd = 4.2;
    const gKind = this.day >= 2 || Math.random() < 0.35 ? 'masked' : 'greedling';
    this.enemies.push(new K8.Enemy(gKind, pt.x + (Math.random() - 0.5) * 14, pt.side, this.day, true));
    this.spawnParticles(pt.x, GY - 24, '#c084fc', 10, 90);
  }

  // Ondas defensivas por marcos de vida do Portal (75%, 50%, 25%)
  const pct = pt.hp / pt.maxHp;
  if (pct < 0.75 && pt.defenseStage < 1) {
    pt.defenseStage = 1;
    this.enemies.push(new K8.Enemy('greedling', pt.x - 10, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('greedling', pt.x + 10, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('masked', pt.x, pt.side, this.day, true));
    this.addText(pt.x, GY - 60, 'GUARDIÕES DO PORTAL!', '#f43f5e');
    this.shake = Math.max(this.shake, 0.22);
  } else if (pct < 0.5 && pt.defenseStage < 2) {
    pt.defenseStage = 2;
    this.enemies.push(new K8.Enemy('masked', pt.x - 12, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('masked', pt.x + 12, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('breeder', pt.x, pt.side, this.day, true));
    this.addText(pt.x, GY - 60, 'HORDA DEFENSORA!', '#f43f5e');
    this.shake = Math.max(this.shake, 0.28);
  } else if (pct < 0.25 && pt.defenseStage < 3) {
    pt.defenseStage = 3;
    this.enemies.push(new K8.Enemy('greedling', pt.x - 16, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('greedling', pt.x + 16, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('masked', pt.x - 6, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('masked', pt.x + 6, pt.side, this.day, true));
    this.enemies.push(new K8.Enemy('breeder', pt.x, pt.side, this.day, true));
    this.addText(pt.x, GY - 60, 'FÚRIA FINAL DO PORTAL!', '#ef4444');
    this.shake = Math.max(this.shake, 0.35);
  }
};

K8.World.prototype.renderBackground = function (ctx, tick) {
  const W = K8.CONFIG.WIDTH;
  const GY = K8.CONFIG.GROUND_Y;
  const pal = this.getSkyPalette();

  if (backdropArt.naturalWidth || kingdomArt.naturalWidth) {
    const tileWidth = 420;
    const scroll = Math.floor(this.cameraX * 0.2);
    if (backdropArt.naturalWidth) {
      drawWoodlandBackdrop(ctx, this.cameraX, W, GY);
    } else {
      drawRepeatingLayer(ctx, (...rect) => drawKingdomTile(ctx, 'woods', ...rect), scroll, tileWidth, 0, GY);
    }
    const dim = pal.darkness / 0.65;
    ctx.fillStyle = 'rgba(173, 146, 129, 0.09)';
    ctx.fillRect(0, 0, W, GY);
    ctx.fillStyle = `rgba(8, 13, 43, ${dim * 0.55})`;
    ctx.fillRect(0, 0, W, GY);
    if (this.isBloodMoon && pal.darkness > 0.35) {
      ctx.fillStyle = `rgba(116, 15, 52, ${(pal.darkness - 0.35) * 1.25})`;
      ctx.fillRect(0, 0, W, GY);
    }
    shadePortalForest(ctx, this, 0, GY);
    this.birds.forEach((bird) => {
      const x = Math.round(((bird.x + tick * bird.vx - scroll) % W + W) % W);
      const y = bird.y + Math.round(Math.sin(tick * 2 + bird.phase) * 3);
      const frame = Math.floor(tick * 6 + bird.phase) % 2 ? 'bird1' : 'bird2';
      K8.Sprites.draw(ctx, frame, x, y, Math.sign(bird.vx), 1, 0);
    });
    return;
  }

  // Ceu 8-bit em faixas escalonadas + estrela cadente noturna
  const bandH = Math.ceil(GY / 7);
  const grad = ctx.createLinearGradient(0, 0, 0, GY);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(1, pal.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, GY);

  // Dithering 8-bit suave no horizonte
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let dx = 0; dx < W; dx += 4) {
    ctx.fillRect(dx, GY - bandH, 2, 1);
    ctx.fillRect(dx + 2, GY - bandH + 2, 2, 1);
  }

  // Estrelas cintilantes (1x1 e cruzes 3x3) a noite
  if (pal.darkness > 0.18) {
    const alpha = Math.min(1, (pal.darkness - 0.18) * 1.9);
    this.stars.forEach((s, idx) => {
      const tw = 0.45 + 0.55 * Math.sin(tick * 3 + s.phase);
      ctx.fillStyle = `rgba(255,255,230,${(alpha * tw).toFixed(2)})`;
      ctx.fillRect(s.x, s.y, 1, 1);
      if (idx % 9 === 0 && tw > 0.8) {
        ctx.fillRect(s.x - 1, s.y, 3, 1);
        ctx.fillRect(s.x, s.y - 1, 1, 3);
      }
    });
    // Estrela cadente periodica
    const shootT = tick % 9;
    if (shootT < 0.7) {
      const sx = Math.round(520 - shootT * 260);
      const sy = Math.round(24 + shootT * 95);
      ctx.fillStyle = 'rgba(254,240,138,0.85)';
      ctx.fillRect(sx, sy, 4, 2);
      ctx.fillStyle = 'rgba(254,240,138,0.35)';
      ctx.fillRect(sx + 4, sy - 2, 8, 1);
    }
  }

  // Nuvens em pixel art sombreadas em 2 tons
  const cloudTop = this.isNight ? 'rgba(148,163,184,0.16)' : (pal.darkness > 0.15 ? 'rgba(254,215,170,0.48)' : 'rgba(255,255,255,0.62)');
  const cloudBot = this.isNight ? 'rgba(71,85,105,0.14)' : (pal.darkness > 0.15 ? 'rgba(251,146,60,0.28)' : 'rgba(186,230,253,0.45)');
  for (let i = 0; i < 7; i++) {
    const cx = Math.round(((i * 118 + tick * (3 + (i % 2)) - this.cameraX * 0.08) % (W + 90) + (W + 90)) % (W + 90) - 45);
    const cy = 22 + (i * 19) % 62;
    ctx.fillStyle = cloudBot;
    ctx.fillRect(cx + 2, cy + 4, 32, 4);
    ctx.fillStyle = cloudTop;
    ctx.fillRect(cx, cy, 30, 5);
    ctx.fillRect(cx + 5, cy - 4, 20, 4);
    ctx.fillRect(cx + 11, cy - 7, 9, 3);
  }

  // Sol e Lua com halo atmosferico em camadas
  const t = this.timeOfDay;
  if (t < K8.CONFIG.DAY_RATIO) {
    const p = t / K8.CONFIG.DAY_RATIO;
    const sx = Math.round(40 + p * (W - 80));
    const sy = Math.round(120 - Math.sin(p * Math.PI) * 90);
    ctx.fillStyle = 'rgba(254,240,138,0.12)';
    ctx.fillRect(sx - 16, sy - 16, 32, 32);
    ctx.fillStyle = 'rgba(254,240,138,0.22)';
    ctx.fillRect(sx - 11, sy - 11, 22, 22);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx - 7, sy - 7, 14, 14);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(sx - 5, sy - 5, 10, 10);
  } else {
    const p = (t - K8.CONFIG.DAY_RATIO) / (1 - K8.CONFIG.DAY_RATIO);
    const mx = Math.round(40 + p * (W - 80));
    const my = Math.round(120 - Math.sin(p * Math.PI) * 88);
    ctx.fillStyle = this.isBloodMoon ? 'rgba(244,63,94,0.16)' : 'rgba(226,232,240,0.12)';
    ctx.fillRect(mx - 15, my - 15, 30, 30);
    ctx.fillStyle = this.isBloodMoon ? '#f43f5e' : '#f1f5f9';
    ctx.fillRect(mx - 7, my - 7, 14, 14);
    ctx.fillStyle = this.isBloodMoon ? '#be123c' : '#cbd5e1';
    ctx.fillRect(mx - 4, my - 4, 8, 8);
    ctx.fillStyle = this.isBloodMoon ? '#881337' : '#94a3b8';
    ctx.fillRect(mx + 1, my - 3, 2, 2);
    ctx.fillRect(mx - 3, my + 1, 2, 2);
  }

  // Montanhas Parallax (Camada distante com sombra e cumes nevados)
  const cam = this.cameraX;
  const p1 = -(cam * 0.14) % 160;
  for (let i = -1; i < 6; i++) {
    const bx = Math.round(p1 + i * 160);
    ctx.fillStyle = this.isNight ? '#171f3b' : '#4a6b8a';
    ctx.beginPath();
    ctx.moveTo(bx, GY);
    ctx.lineTo(bx + 50, GY - 86);
    ctx.lineTo(bx + 100, GY - 46);
    ctx.lineTo(bx + 135, GY - 96);
    ctx.lineTo(bx + 165, GY);
    ctx.closePath();
    ctx.fill();

    // Face sombreada da montanha
    ctx.fillStyle = this.isNight ? '#10162c' : '#385470';
    ctx.beginPath();
    ctx.moveTo(bx + 50, GY - 86);
    ctx.lineTo(bx + 76, GY - 46);
    ctx.lineTo(bx + 54, GY);
    ctx.closePath();
    ctx.fill();

    // Picos nevados / iluminados
    ctx.fillStyle = this.isNight ? '#475569' : '#f1f5f9';
    ctx.beginPath();
    ctx.moveTo(bx + 50, GY - 86);
    ctx.lineTo(bx + 36, GY - 65);
    ctx.lineTo(bx + 64, GY - 65);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx + 135, GY - 96);
    ctx.lineTo(bx + 120, GY - 73);
    ctx.lineTo(bx + 149, GY - 73);
    ctx.closePath();
    ctx.fill();
  }

  // Passaros voando no ceu
  this.birds.forEach((b) => {
    const bx = Math.round(((b.x + tick * b.vx - cam * 0.25) % (W + 40) + (W + 40)) % (W + 40) - 20);
    const by = Math.round(b.y + Math.sin(tick * 2 + b.phase) * 4);
    const frame = Math.floor(tick * 6 + b.phase) % 2 === 0 ? 'bird1' : 'bird2';
    K8.Sprites.draw(ctx, frame, bx, by, 1, 1, 0);
  });

  // Colinas médias com ruinas e silhueta da floresta
  const p2 = -(cam * 0.34) % 120;
  for (let i = -1; i < 8; i++) {
    const bx = Math.round(p2 + i * 120);
    ctx.fillStyle = this.isNight ? '#0e1e24' : '#1d3f39';
    ctx.fillRect(bx, GY - 30, 122, 30);
    ctx.fillRect(bx + 8, GY - 46, 20, 16);
    ctx.fillRect(bx + 13, GY - 53, 10, 7);
    ctx.fillRect(bx + 48, GY - 52, 24, 22);
    ctx.fillRect(bx + 54, GY - 60, 12, 8);
    ctx.fillRect(bx + 88, GY - 40, 22, 10);
    // Silhueta distante mais clara na borda
    ctx.fillStyle = this.isNight ? '#142c33' : '#26534b';
    ctx.fillRect(bx + 26, GY - 36, 16, 12);
    ctx.fillRect(bx + 76, GY - 34, 12, 10);
  }

  // Terceira camada de parallax: silhueta de pinheiros profundos da floresta
  const p3 = -(cam * 0.52) % 64;
  for (let i = -1; i < 12; i++) {
    const tx = Math.round(p3 + i * 64);
    ctx.fillStyle = this.isNight ? '#091519' : '#142e27';
    ctx.fillRect(tx + 8, GY - 22, 16, 22);
    ctx.fillRect(tx + 12, GY - 31, 8, 9);
    ctx.fillRect(tx + 15, GY - 36, 2, 5);
    ctx.fillRect(tx + 36, GY - 18, 20, 18);
    ctx.fillRect(tx + 41, GY - 26, 10, 8);
    ctx.fillRect(tx + 45, GY - 30, 2, 4);
  }

  // Bruma suave na linha das arvores (dia e noite)
  ctx.fillStyle = this.isNight
    ? 'rgba(30,58,138,0.22)'
    : pal.darkness > 0.12
      ? 'rgba(255,237,213,0.18)'
      : 'rgba(224,242,254,0.12)';
  ctx.fillRect(0, GY - 20, W, 20);
};

K8.World.prototype.renderStructures = function (ctx, tick) {
  const cam = this.cameraX;
  const GY = K8.CONFIG.GROUND_Y;
  const W = K8.CONFIG.WIDTH;

  // A superfície do gramado usa a mesma linha em que os pés dos personagens pousam.
  const turfDepth = 13;
  ctx.fillStyle = this.isNight ? '#30251f' : '#52392c';
  ctx.fillRect(0, GY, W, BANK_DEPTH);
  const trailReady = Boolean(trailArt.naturalWidth);
  if (!trailReady && !landscapeArt.naturalWidth) {
    ctx.fillStyle = this.isNight ? '#35433a' : this.theme.grassBody;
    ctx.fillRect(0, GY, W, 3);
  }
  if (trailReady || landscapeArt.naturalWidth) {
    const bank = trailReady ? getOpenTrailTexture() : getBankTexture(tick);
    const scroll = Math.round(cam);
    drawRepeatingLayer(ctx, (x, y, w, h) => ctx.drawImage(bank, x, y, w, h),
      scroll, trailReady ? 224 : 64, GY, BANK_DEPTH);
    if (trailReady) drawForestGround(ctx, this, scroll, GY);
    ctx.fillStyle = `rgba(14,18,43,${this.getSkyPalette().darkness * 0.57})`;
    ctx.fillRect(0, GY, W, BANK_DEPTH);
    shadePortalForest(ctx, this, GY, BANK_DEPTH);
  } else if (kingdomArt.naturalWidth) {
    const tileWidth = 106;
    for (let pos = Math.floor(cam / tileWidth) * tileWidth; pos < cam + W; pos += tileWidth) {
      drawKingdomTile(ctx, 'turf', Math.round(pos - cam), GY, tileWidth, turfDepth);
    }
    ctx.fillStyle = this.isNight ? 'rgba(10, 15, 40, 0.34)' : 'rgba(55, 30, 20, 0.10)';
    ctx.fillRect(0, GY, W, turfDepth);
  }
  if (!trailReady && !landscapeArt.naturalWidth) {
    ctx.fillStyle = this.isNight ? '#58644a' : '#8a8a52';
    ctx.fillRect(0, GY, W, 1);
  }

  // A água começa abaixo da faixa de terra, sem cobrir o caminho.
  if (!trailReady && !landscapeArt.naturalWidth) {
    ctx.fillStyle = this.isNight ? '#423326' : '#6b4d36';
    ctx.fillRect(0, GY + turfDepth, W, 1);
    for (let x = Math.floor(cam / 12) * 12; x < cam + W + 12; x += 12) {
      const repeat = ((Math.floor(x / 12) % 5) + 5) % 5;
      const sx = Math.round(x - cam);
      ctx.fillStyle = this.isNight ? '#4b3e32' : '#80604a';
      ctx.fillRect(sx + 1, GY + turfDepth + 1 + repeat % 3, 3 + repeat % 2, 1);
      ctx.fillStyle = this.isNight ? '#211d23' : '#3d302a';
      ctx.fillRect(sx + 8, GY + turfDepth + 2 + repeat % 3, 3, 1);
    }
  }
  // Tufos de grama, seixos e pedras detalhadas
  const startTile = Math.floor(cam / 14);
  for (let tile = startTile; !trailReady && tile * 14 < cam + W + 14; tile++) {
    const sx = Math.round(tile * 14 - cam);
    if (tile % 3 !== 1) {
      const height = 4 + Math.abs(tile * 13 % 4);
      const bend = Math.round(Math.sin(tick * 2.8 + tile * 0.71) * 2);
      drawGrassTuft(ctx, sx + Math.abs(tile * 5 % 8), GY, height, bend, this.isNight);
    } else if (tile % 3 === 1) {
      ctx.fillStyle = this.isNight ? '#3f3f46' : '#78716c';
      ctx.fillRect(sx + 4, GY - 1, 4, 2);
      ctx.fillStyle = this.isNight ? '#52525b' : '#a8a29e';
      ctx.fillRect(sx + 5, GY - 1, 2, 1);
    }
  }

  this.decorativeRocks.forEach(({x, large, mirror}) => {
    const sx = Math.round(x - cam);
    if (sx < -36 || sx > W + 36) return;
    if (drawStoneProp(ctx, large ? 'boulder' : 'pebbles', sx, GY, large ? 14 : 6, mirror)) return;
    drawLandscapeProp(ctx, large ? 6 : 7, sx, GY, large ? 14 : 5, mirror);
  });

  // Flores (balancando) e cogumelos (brilham a noite)
  this.flowers.forEach((fl) => {
    const sx = Math.round(fl.x - cam);
    if (sx < -16 || sx > W + 16) return;
    if (trailReady && forestCoverAt(this.trees, fl.x, this.buildingSites, this.townBounds) <= 0.2) return;
    if (drawWoodlandPlant(ctx, fl, sx, GY, tick, this.isNight)) return;
    if (fl.isShroom) {
      ctx.fillStyle = '#e7e5e4';
      ctx.fillRect(sx, GY - 2, 2, 2);
      ctx.fillStyle = this.isNight ? '#38bdf8' : '#ef4444';
      ctx.fillRect(sx - 1, GY - 4, 4, 2);
      if (this.isNight) {
        ctx.fillStyle = 'rgba(56,189,248,0.22)';
        ctx.fillRect(sx - 3, GY - 6, 8, 6);
      }
    } else {
      const sway = Math.round(Math.sin(tick * 2.5 + fl.x * 0.1) * 0.6);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(sx, GY - 3, 1, 3);
      ctx.fillStyle = fl.color;
      ctx.fillRect(sx - 1 + sway, GY - 5, 3, 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx + sway, GY - 11, 1, 1);
    }
  });

  // Arvores detalhadas + animacao de queda + toco cortado
  this.trees.forEach((tr) => {
    const sx = Math.round(tr.x - cam);
    const reach = tr.falling ? tr.h * 1.35 : tr.h * 0.94;
    if (sx < -reach || sx > W + reach) return;

    if (!tr.alive) {
      if (tr.stump && !tr.towerSite) {
        // Toco cortado na grama
        ctx.fillStyle = '#4a2e1b';
        ctx.fillRect(sx - 4, GY - 5, 8, 5);
        ctx.fillStyle = '#d6a46d';
        ctx.fillRect(sx - 3, GY - 6, 6, 2);
      }
      return;
    }

    ctx.save();
    ctx.translate(sx, GY);
    if (tr.falling) {
      ctx.rotate(tr.fallAngle);
    }

    const crownWidth = Math.round(tr.h * 0.82);
    const tile = TREE_ART[tr.kind] ?? 0;
    const mirror = Math.floor(tr.x / 12) % 2 === 0;
    const paintedTree = drawTexturedTree(ctx, tile, tr.h, mirror, !tr.falling) ||
      drawLandscapeProp(ctx, tile, 0, 0, tr.h, mirror) ||
      (tr.kind !== 'pine' && drawKingdomTile(ctx, 'tree', -Math.round(crownWidth * 0.55), -tr.h, crownWidth, tr.h));
    if (!paintedTree) {
      ctx.fillStyle = this.isNight ? '#392c31' : '#584133';
      ctx.fillRect(-2, -tr.h + 12, 5, tr.h - 12);
      ctx.fillRect(-5, -2, 11, 2);
      ctx.fillStyle = '#81624a';
      ctx.fillRect(-2, -tr.h + 13, 1, tr.h - 15);
      if (tr.kind === 'pine') {
        drawPineCanopy(ctx, tr.h, Math.floor(tr.x / 10) % 2, this.isNight);
      } else {
        const lc = this.theme.leafColors;
        ctx.fillStyle = this.isNight ? '#133121' : lc[0];
        ctx.fillRect(-15, -tr.h + 3, 30, 18);
        ctx.fillStyle = this.isNight ? '#1b452f' : lc[1];
        ctx.fillRect(-13, -tr.h - 2, 24, 15);
        ctx.fillStyle = this.isNight ? '#24593d' : lc[2];
        ctx.fillRect(-9, -tr.h - 6, 16, 9);
      }
    }
    if (this.themeId === 'mago' && !tr.falling) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-8, -tr.h + 4, 2, 2);
      ctx.fillRect(6, -tr.h + 8, 2, 2);
    }

    if (tr.marked && !tr.falling) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-4, -8, 8, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-3, -7, 6, 1);
    }
    ctx.restore();
  });

  // Arbustos detalhados com frutinhas
  if (this.bossArena) drawArenaBackdrop(ctx, this, tick, GY);
  this.bushes.forEach((b) => {
    if (trailReady && forestCoverAt(this.trees, b.x, this.buildingSites, this.townBounds) <= 0.2) return;
    const sx = Math.round(b.x - cam);
    if (sx < -20 || sx > W + 20) return;
    const berryBush = Math.floor(b.x / 145) % 2 === 0;
    const sway = Math.sin(tick * 1.8 + b.x) * 0.035;
    if (drawRefinedPlant(ctx, REFINED_FLORA_FRAMES[berryBush ? 9 : 4], sx, GY, berryBush ? 18 : 10, sway, this.isNight)) return;
    if (drawLandscapeProp(ctx, berryBush ? 4 : 5, sx, GY, berryBush ? 18 : 10, berryBush)) return;
    ctx.fillStyle = this.isNight ? '#133122' : '#14532d';
    ctx.fillRect(sx - 10, GY - 8, 20, 8);
    ctx.fillStyle = this.isNight ? '#1c4731' : '#16a34a';
    ctx.fillRect(sx - 7, GY - 11, 14, 5);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(sx - 4, GY - 12, 7, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(sx - 3, GY - 7, 1, 1);
    ctx.fillRect(sx + 3, GY - 9, 1, 1);
  });

  // Acampamentos de Errantes com tendas listradas, barris e fogueira
  this.camps.forEach((c) => {
    const sx = Math.round(c.x - cam);
    if (sx < -40 || sx > W + 40) return;
    if (!drawConstruction(ctx, 19, sx, GY)) {
      ctx.fillStyle = 'rgba(251,146,60,0.14)';
      ctx.fillRect(sx - 6, GY - 22, 36, 22);
      // Barril lateral
      ctx.fillStyle = '#5c280b';
      ctx.fillRect(sx - 21, GY - 8, 6, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx - 21, GY - 6, 6, 1);
      // Tenda listrada
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(sx - 15, GY - 19, 22, 19);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(sx - 12, GY - 19, 4, 19);
      ctx.fillRect(sx - 2, GY - 19, 4, 19);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(sx - 14, GY - 24, 20, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx - 11, GY - 25, 14, 2);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(sx - 7, GY - 12, 6, 12);
      // Fogueira
      const f = Math.floor(tick * 10) % 2;
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(sx + 10, GY - 7 - f, 5, 7 + f);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx + 11, GY - 5, 3, 5);
    }
    if (c.available > 0) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx - 2, GY - 30, 3, 3);
    }
  });

  // Estabulo (Montaria) com cerca e feno dourado
  {
    const sx = Math.round(this.stable.x - cam);
    if (sx > -55 && sx < W + 55) {
      if (!drawConstruction(ctx, this.stable.unlocked ? 17 : 16, sx, GY)) {
        // Cerca lateral
        ctx.fillStyle = '#78350f';
        ctx.fillRect(sx - 28, GY - 8, 56, 2);
        ctx.fillRect(sx - 26, GY - 11, 3, 11);
        ctx.fillRect(sx + 23, GY - 11, 3, 11);
        // Celeiro
        ctx.fillStyle = '#5c3310';
        ctx.fillRect(sx - 19, GY - 25, 38, 25);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(sx - 17, GY - 23, 34, 23);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(sx - 22, GY - 30, 44, 6);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(sx - 16, GY - 33, 32, 3);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(sx - 5, GY - 31, 10, 2);
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(sx - 9, GY - 15, 18, 15);
        // Feno no canto
        ctx.fillStyle = '#eab308';
        ctx.fillRect(sx + 11, GY - 6, 7, 6);
      }
      if (!this.stable.unlocked) {
        K8.Sprites.draw(ctx, 'horse_idle', sx, GY, 1, 1, 0);
      }
    }
  }

  // Santuario com pilares runicos e cristal brilhante
  {
    const sx = Math.round(this.shrine.x - cam);
    if (sx > -45 && sx < W + 45) {
      if (!drawConstruction(ctx, this.shrine.cooldown > 0 ? 23 : 18, sx, GY)) {
        if (this.shrine.cooldown <= 0) {
          ctx.fillStyle = 'rgba(56,189,248,0.18)';
          ctx.fillRect(sx - 16, GY - 38, 32, 34);
      }
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - 16, GY - 4, 32, 4);
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx - 13, GY - 8, 26, 4);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(sx - 10, GY - 27, 6, 19);
      ctx.fillRect(sx + 4, GY - 27, 6, 19);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx - 12, GY - 31, 24, 5);
      // Musgo nos pilares
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(sx - 10, GY - 14, 3, 4);
      ctx.fillRect(sx + 6, GY - 22, 4, 3);
      const bobC = Math.round(Math.sin(tick * 4) * 1);
      ctx.fillStyle = this.shrine.cooldown <= 0 ? '#38bdf8' : '#334155';
      ctx.fillRect(sx - 3, GY - 22 + bobC, 6, 9);
      if (this.shrine.cooldown <= 0) {
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(sx - 1, GY - 20 + bobC, 2, 5);
      }
      }
    }
  }

  // Fazenda com moinho giratorio detalhado e trigais
  {
    const sx = Math.round(this.farm.x - cam);
    if (sx > -55 && sx < W + 55) {
      const paintedFarm = drawConstruction(ctx, this.farm.level === 2 ? 24 : 5 + this.farm.level, sx, GY);
      if (paintedFarm && this.farm.level === 2) {
        const [widthScale, heightScale] = CONSTRUCTION_SIZES[24];
        ctx.save();
        ctx.translate(sx, GY);
        ctx.scale(widthScale, heightScale);
        drawWindmillSails(ctx, 2, 0, tick);
        ctx.restore();
      }
      if (!paintedFarm) {
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(sx - 22, GY - 2, 44, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sx - 16, GY - 2, 12, 1);
        if (this.farm.level >= 1) {
          ctx.fillStyle = '#ca8a04';
          for (let i = -18; i <= 18; i += 6) {
            const sway = Math.round(Math.sin(tick * 3 + i) * 1);
            ctx.fillRect(sx + i, GY - 9, 3, 7);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(sx + i + sway, GY - 12, 2, 3);
            ctx.fillStyle = '#ca8a04';
          }
          ctx.fillStyle = '#78350f';
          ctx.fillRect(sx - 8, GY - 26, 16, 26);
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(sx - 6, GY - 24, 12, 10);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(sx - 10, GY - 31, 20, 6);
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(sx - 6, GY - 34, 12, 3);
          const rot = Math.floor(tick * 4) % 2;
          ctx.fillStyle = '#fef3c7';
          if (rot === 0) {
            ctx.fillRect(sx - 12, GY - 22, 24, 2);
            ctx.fillRect(sx - 1, GY - 33, 2, 24);
          } else {
            ctx.fillRect(sx - 9, GY - 30, 3, 3);
            ctx.fillRect(sx + 6, GY - 30, 3, 3);
            ctx.fillRect(sx - 9, GY - 15, 3, 3);
            ctx.fillRect(sx + 6, GY - 15, 3, 3);
          }
      }
      }
    }
  }

  // Base Central (Fogueira -> Tendas -> Vila -> Forte -> Cidadela Real)
  if (!this.bossArena) {
    const sx = Math.round(this.base.x - cam);
    const lv = this.base.level;
    const paintedBase = drawConstruction(ctx, lv, sx, GY);

    if (!paintedBase) {
      const glowR = 28 + lv * 11 + (Math.floor(tick * 8) % 3);
      ctx.fillStyle = 'rgba(251, 146, 60, 0.14)';
      ctx.fillRect(sx - glowR, GY - glowR, glowR * 2, glowR);

      if (lv === 1) {
        // Acampamento com duas tendas medievais coloridas
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(sx - 26, GY - 18, 18, 18);
        ctx.fillRect(sx + 8, GY - 18, 18, 18);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(sx - 21, GY - 18, 5, 18);
        ctx.fillRect(sx + 13, GY - 18, 5, 18);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(sx - 24, GY - 21, 14, 3);
        ctx.fillRect(sx + 10, GY - 21, 14, 3);
    } else if (lv >= 2) {
      const bw = 34 + lv * 10 + (this.themeId === 'tank' ? 8 : 0);
      const bh = 22 + lv * 10 + (this.themeId === 'tank' ? 4 : 0);
      ctx.fillStyle = lv >= 3 ? '#475569' : this.theme.baseWall;
      ctx.fillRect(sx - bw / 2, GY - bh, bw, bh);

      // Sombra lateral 3D
      ctx.fillStyle = lv >= 3 ? '#334155' : this.theme.baseWallDark;
      ctx.fillRect(sx + bw / 2 - 8, GY - bh, 8, bh);

      // Textura de alvenaria / madeira
      for (let by = GY - bh + 5; by < GY - 4; by += 6) {
        ctx.fillStyle = lv >= 3 ? '#334155' : this.theme.baseWallDark;
        ctx.fillRect(sx - bw / 2 + 2, by, bw - 4, 1);
      }

      // Escudos heráldicos na parede
      ctx.fillStyle = this.theme.bannerTrim;
      ctx.fillRect(sx - bw / 3 - 1, GY - 22, 6, 7);
      ctx.fillRect(sx + bw / 3 - 5, GY - 22, 6, 7);
      ctx.fillStyle = this.theme.bannerColor;
      ctx.fillRect(sx - bw / 3, GY - 21, 4, 5);
      ctx.fillRect(sx + bw / 3 - 4, GY - 21, 4, 5);

      // Janelas iluminadas a noite
      ctx.fillStyle = this.isNight ? '#fde047' : (this.themeId === 'mago' ? '#38bdf8' : '#1e293b');
      ctx.fillRect(sx - bw / 3, GY - bh + 8, 5, 6);
      ctx.fillRect(sx + bw / 3 - 5, GY - bh + 8, 5, 6);

      // Telhado / Ameias tematicos
      ctx.fillStyle = this.theme.roofColor;
      ctx.fillRect(sx - bw / 2 - 2, GY - bh - 5, bw + 4, 6);
      if (lv >= 3) {
        for (let bx = -bw / 2; bx < bw / 2; bx += 8) {
          ctx.fillRect(sx + bx, GY - bh - 10, 4, 5);
        }
      }
      if (lv >= 4) {
        // Torreao central da Cidadela Real
        ctx.fillStyle = this.theme.baseWallDark;
        ctx.fillRect(sx - 13, GY - bh - 28, 26, 24);
        ctx.fillStyle = this.theme.roofColor;
        ctx.fillRect(sx - 15, GY - bh - 34, 30, 7);
        ctx.fillRect(sx - 10, GY - bh - 40, 20, 6);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(sx - 4, GY - bh - 43, 8, 3);
        ctx.fillStyle = this.isNight ? '#fef08a' : '#38bdf8';
        ctx.fillRect(sx - 2, GY - bh - 22, 4, 8);
        const wave = Math.floor(tick * 6) % 2;
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sx - 1, GY - bh - 54, 2, 11);
        ctx.fillStyle = this.theme.bannerColor;
        ctx.fillRect(sx + 1, GY - bh - 53 + wave, 11, 6);
        ctx.fillStyle = this.theme.bannerTrim;
        ctx.fillRect(sx + 3, GY - bh - 51 + wave, 5, 2);
      }

      // Detalhe arquitetonico exclusivo por tema de classe
      if (this.themeId === 'mago') {
        const orbY = GY - bh - 16 + Math.round(Math.sin(tick * 4) * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sx - 3, orbY, 6, 6);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(sx - 1, orbY + 2, 2, 2);
      } else if (this.themeId === 'guerreiro') {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx + bw / 2 + 4, GY - 6, 8, 6);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sx + bw / 2 + 3, GY - 8, 10, 2);
      } else if (this.themeId === 'tank') {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(sx - bw / 2 - 6, GY - 20, 5, 20);
        ctx.fillRect(sx + bw / 2 + 1, GY - 20, 5, 20);
      } else if (this.themeId === 'arqueiro') {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(sx - bw / 2 - 2, GY - bh - 7, 10, 3);
        ctx.fillRect(sx + bw / 2 - 8, GY - bh - 7, 10, 3);
      }
      // Portao arqueado com grade de ferro
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(sx - 8, GY - 16, 16, 16);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(sx - 6, GY - 14, 12, 14);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(sx - 4, GY - 14, 1, 14);
      ctx.fillRect(sx, GY - 14, 1, 14);
      ctx.fillRect(sx + 4, GY - 14, 1, 14);
    }

    // Pedras e fogueira central animada
    ctx.fillStyle = '#57534e';
    ctx.fillRect(sx - 8, GY - 2, 16, 2);
    const f = Math.floor(tick * 12) % 3;
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(sx - 5, GY - 10 - f, 10, 8 + f);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(sx - 3, GY - 8 - (f % 2), 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 1, GY - 5, 2, 3);
    } else if (lv > 0) {
      const sway = Math.floor(tick * 6) % 2;
      const bannerY = K8.constructionTop(lv) + 7;
      ctx.fillStyle = this.theme.bannerTrim;
      ctx.fillRect(sx - 12, bannerY, 1, 9);
      ctx.fillStyle = this.theme.bannerColor;
      ctx.fillRect(sx - 11, bannerY + sway, 7, 4);
    }
  }

  // Oficinas (Bancadas de ferramentas com toldo listrado e icones)
  this.stands.forEach((st) => {
    if (st.reqBase && this.base.level < st.reqBase) return;
    const sx = Math.round(st.x - cam);
    if (sx < -30 || sx > W + 30) return;
    if (drawConstruction(ctx, WORKSHOP_ART[st.type], sx, GY)) return;
    ctx.fillStyle = '#5c280b';
    ctx.fillRect(sx - 13, GY - 14, 26, 14);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(sx - 15, GY - 17, 30, 4);
    // Toldo colorido
    const awning = st.type === 'archer' ? '#16a34a' : st.type === 'builder' ? '#ca8a04' : '#0284c7';
    ctx.fillStyle = awning;
    ctx.fillRect(sx - 15, GY - 25, 30, 5);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(sx - 10, GY - 25, 4, 5);
    ctx.fillRect(sx, GY - 25, 4, 5);
    ctx.fillRect(sx + 10, GY - 25, 4, 5);
    // Icone da ferramenta na bancada
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(sx - 4, GY - 20, 8, 3);
  });

  // Torres de Arqueiro detalhadas com escada, vigia e bandeira
  this.towers.forEach((tw) => {
    const sx = Math.round(tw.x - cam);
    if (sx < -30 || sx > W + 30) return;
    if (tw.level === 0) {
      if (tw.siteTree?.alive) return;
      if (drawConstruction(ctx, 12, sx, GY)) return;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(sx - 9, GY - 7, 18, 7);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx - 7, GY - 10, 11, 3);
    } else {
      const h = tw.level === 1 ? 40 : 54;
      const newTower = drawConstruction(ctx, 12 + tw.level, sx, GY);
      const paintedTower = newTower || drawKingdomTile(ctx, 'tower', sx - 17, GY - h - 12, 34, h + 12);
      if (!paintedTower) {
        ctx.fillStyle = tw.level === 1 ? '#78350f' : '#475569';
        ctx.fillRect(sx - 10, GY - h, 20, h);
        ctx.fillStyle = tw.level === 1 ? '#5c280b' : '#334155';
        ctx.fillRect(sx + 2, GY - h, 8, h);
        // Escada de madeira
        ctx.fillStyle = '#b45309';
        ctx.fillRect(sx - 6, GY - h + 6, 1, h - 6);
        ctx.fillRect(sx - 2, GY - h + 6, 1, h - 6);
        for (let ly = GY - h + 9; ly < GY - 2; ly += 5) {
          ctx.fillRect(sx - 6, ly, 5, 1);
        }
        // Plataforma
        ctx.fillStyle = tw.level === 1 ? '#a16207' : '#64748b';
        ctx.fillRect(sx - 13, GY - h - 5, 26, 5);
      }
      // Vigia no topo (com visual do tema!)
      const archerSpr = 'villager_' + this.themeId + '_archer_idle';
      const perch = newTower ? Math.round((tw.level === 1 ? 35 : 34) * CONSTRUCTION_SIZES[12 + tw.level][1])
        : paintedTower ? Math.round((h + 12) * 0.61) : h + 5;
      const facing = tw.x < K8.CONFIG.CENTER_X ? -1 : 1;
      K8.Sprites.draw(ctx, archerSpr, sx + (newTower && tw.level === 2 ? facing * 5 : 0), GY - perch, facing, 1, 0);
      // Bandeirinha da torre
      const wave = Math.floor(tick * 6) % 2;
      const flagY = newTower ? K8.constructionTop(12 + tw.level) - 9 : GY - h - 18;
      const flagX = newTower && tw.level === 2 ? sx : sx + 9;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(flagX, flagY, 1, 13);
      ctx.fillStyle = this.theme.bannerColor;
      ctx.fillRect(flagX + 1, flagY + 1 + wave, 6, 4);
    }
  });

  // Muralhas detalhadas com estacas, ameias, brasoes e tochas
  this.walls.forEach((wl) => {
    const sx = Math.round(wl.x - cam);
    if (sx < -30 || sx > W + 30) return;
    if (wl.level === 0) {
      if (drawStoneProp(ctx, 'foundation', sx, GY, 11) || drawConstruction(ctx, 8, sx, GY)) return;
      ctx.fillStyle = '#57534e';
      ctx.fillRect(sx - 7, GY - 4, 14, 4);
    } else if (wl.hp > 0) {
      const h = 20 + wl.level * 8;
      const paintedWall = drawConstruction(ctx, 8 + wl.level, sx, GY);
      if (!paintedWall) {
        ctx.fillStyle = wl.level === 1 ? '#78350f' : wl.level === 2 ? '#64748b' : '#334155';
        ctx.fillRect(sx - 8, GY - h, 16, h);
        ctx.fillStyle = wl.level === 1 ? '#5c280b' : '#1e293b';
        ctx.fillRect(sx + 1, GY - h, 7, h);
        drawKingdomTile(ctx, wl.level === 1 ? 'timber' : 'stone', sx - 8, GY - h, 16, h);

        if (wl.level === 1) {
          // Pontas de madeira da palicada
          ctx.fillStyle = '#b45309';
          ctx.fillRect(sx - 7, GY - h - 4, 3, 4);
          ctx.fillRect(sx - 1, GY - h - 5, 3, 5);
          ctx.fillRect(sx + 5, GY - h - 4, 3, 4);
      } else {
        // Ameias de pedra
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx - 9, GY - h - 3, 18, 3);
        ctx.fillRect(sx - 8, GY - h - 6, 4, 3);
        ctx.fillRect(sx + 4, GY - h - 6, 4, 3);
        if (wl.level >= 3) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(sx - 3, GY - h + 8, 6, 7);
          ctx.fillStyle = '#1d4ed8';
          ctx.fillRect(sx - 2, GY - h + 9, 4, 5);
        }
      }
      }

      // Tocha na muralha
      const f = Math.floor(tick * 10) % 2;
      const wallTop = paintedWall ? K8.constructionTop(8 + wl.level) : GY - h;
      const torchY = paintedWall ? wallTop + 8 : wallTop - 8;
      ctx.fillStyle = 'rgba(251,146,60,0.18)';
      ctx.fillRect(sx - 9, torchY - 4, 18, 14);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(sx - 1, torchY - 1 - f, 3, 4 + f);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx, torchY, 1, 2);

      if (wl.hp < wl.maxHp) {
        ctx.fillStyle = '#18181b';
        ctx.fillRect(sx - 9, wallTop - 14, 18, 3);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(sx - 9, wallTop - 14, Math.round(18 * (wl.hp / wl.maxHp)), 3);
      }
    } else {
      if (drawStoneProp(ctx, 'rubble', sx, GY, 11) || drawConstruction(ctx, 15, sx, GY)) return;
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(sx - 9, GY - 5, 18, 5);
    }
  });

  // Portais da Ganancia imponentes com arco de pedra, garras e vortice
  this.portals.forEach((pt) => {
    const screenX = Math.round(pt.x - cam);
    if (screenX < -60 || screenX > W + 60) return;
    if (pt.destroyed) {
      const sx = screenX;
      if (!drawKingdomTile(ctx, 'ruins', sx - 41, GY - 24, 82, 24)) {
        ctx.fillStyle = '#3b0764';
        ctx.fillRect(sx - 20, GY - 6, 41, 6);
        ctx.fillRect(sx - 20, GY - 15, 7, 9);
        ctx.fillRect(sx + 13, GY - 10, 8, 4);
        ctx.fillStyle = '#581c87';
        ctx.fillRect(sx - 10, GY - 9, 8, 3);
      }
      const age = tick - pt.destroyedAt;
      if (age >= 0 && age < 2.1) {
        const rise = Math.floor(age * 12);
        ctx.save();
        ctx.globalAlpha *= Math.min(1, (2.1 - age) * 2);
        ctx.fillStyle = '#d946ef';
        for (const side of [-1, 1]) {
          ctx.fillRect(sx + side * 7 - 1, GY - 23 - rise, 3, 1);
          ctx.fillRect(sx + side * 5 - 1, GY - 22 - rise, 2, 1);
          ctx.fillRect(sx + side * 6 - 1, GY - 18 - rise, 2, 2);
          ctx.fillRect(sx + side * 4 - 1, GY - 16 - rise, 3, 1);
          ctx.fillRect(sx + side * (12 + rise), GY - 10 - rise, 1, 1);
        }
        ctx.fillRect(sx - 3, GY - 15 - rise, 6, 1);
        ctx.restore();
      }
      return;
    }
    // A abertura do sprite original aponta para a esquerda.
    const facing = Math.sign(this.base.x - pt.x) || -pt.side;
    ctx.save();
    ctx.translate(screenX, GY);
    ctx.transform(-facing * 0.88, 0, 0, 1, 0, 0);
    ctx.translate(0, -GY);
    const sx = 0;

    // Arco de pedras corrompidas
    if (!drawKingdomTile(ctx, 'portal', sx - 34, GY - 58, 68, 58)) {
      const pulse = Math.round(Math.sin(tick * 6) * 2);
      ctx.fillStyle = pt.hitFlash > 0 ? '#ffffff' : '#1e1b4b';
      ctx.fillRect(sx - 22, GY - 54, 44, 54);
      ctx.fillStyle = pt.hitFlash > 0 ? '#ffffff' : '#4c1d95';
      ctx.fillRect(sx - 19, GY - 50, 38, 50);
      // Runas nos pilares
      ctx.fillStyle = '#f0abfc';
      ctx.fillRect(sx - 18, GY - 40, 2, 4);
      ctx.fillRect(sx + 16, GY - 40, 2, 4);
      ctx.fillRect(sx - 18, GY - 22, 2, 4);
      ctx.fillRect(sx + 16, GY - 22, 2, 4);
      // Vortice interior
      ctx.fillStyle = '#7e22ce';
      ctx.fillRect(sx - 13, GY - 44, 26, 44);
      ctx.fillStyle = '#d946ef';
      ctx.fillRect(sx - 8 - pulse / 2, GY - 36, 16 + pulse, 30);
      ctx.fillStyle = '#fae8ff';
      ctx.fillRect(sx - 3, GY - 28, 6, 16);
    }

    ctx.restore();
  });
};

K8.World.prototype.getAnimalSprite = function (animal) {
  return 'animal_' + this.themeId + '_' + (animal.kind === 'deer' ? 'large' : 'small');
};

K8.World.prototype.renderGrassStep = function (ctx, x, facing, distance) {
  const ground = K8.CONFIG.GROUND_Y;
  const stride = 10;
  const phase = ((distance % stride) + stride) % stride / stride;
  const footX = x - facing * Math.round(phase * stride);
  if (trailArt.naturalWidth && forestCoverAt(this.trees, footX + this.cameraX, this.buildingSites, this.townBounds) <= 0.2) {
    if (phase < 0.6) {
      ctx.fillStyle = this.isNight ? '#665344' : '#aa8660';
      ctx.fillRect(footX - facing * Math.round(phase * 5), ground - Math.round(phase * 4) - 1, 2, 1);
    }
    return;
  }
  drawGrassTuft(ctx, footX, ground, 3, -facing, this.isNight);
  if (phase < 0.72) {
    ctx.fillStyle = this.isNight ? '#768259' : '#a3ab58';
    ctx.fillRect(footX - facing * Math.round(2 + phase * 5), ground - Math.round(2 + phase * 5), 2, 1);
    ctx.fillStyle = this.isNight ? '#52603c' : '#71844a';
    ctx.fillRect(footX + facing * 3, ground - Math.round(1 + phase * 3), 1, 1);
  }
};

K8.World.prototype.renderEntitiesAndEffects = function (ctx, tick) {
  const cam = this.cameraX;
  const W = K8.CONFIG.WIDTH;

  // Vagalumes na floresta a noite ou particulas douradas de polen de dia
  if (this.isNight) {
    for (let i = 0; i < 18; i++) {
      const fx = Math.round(((i * 97 + Math.sin(tick * 2 + i) * 18) % W + W) % W);
      const fy = K8.CONFIG.GROUND_Y - 14 - (i * 13) % 44;
      if (Math.floor(tick * 4 + i) % 2 === 0) {
        ctx.fillStyle = 'rgba(190, 242, 100, 0.28)';
        ctx.fillRect(fx - 1, fy - 1, 3, 3);
        ctx.fillStyle = '#bef264';
        ctx.fillRect(fx, fy, 1, 1);
      }
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const fx = Math.round(((i * 113 + tick * 7 + Math.sin(tick * 1.5 + i) * 10) % W + W) % W);
      const fy = K8.CONFIG.GROUND_Y - 16 - (i * 17) % 52;
      ctx.fillStyle = this.theme.ambientColor;
      ctx.fillRect(fx, fy, 1, 1);
    }
  }

  // Moedas no chao
  this.coins.forEach((c) => {
    const sx = Math.round(c.x - cam);
    const sy = Math.round(c.y);
    if (sx < -10 || sx > W + 10) return;
    const spin = tick * 5.2 + c.x * 0.13;
    const lift = (Math.sin(tick * 5 + c.x * 0.13) + 1) * 0.75;
    K8.Sprites.drawCoin(ctx, sx, sy - 4 - lift, 9, spin);
  });

  // Animais tematicos do reino com sombra
  this.animals.forEach((a) => {
    const sx = Math.round(a.x - cam);
    if (sx < -25 || sx > W + 25) return;
    const sprKey = this.getAnimalSprite(a);
    const shadowHalfWidth = K8.Sprites.getWildlifeBody(sprKey).halfWidth;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(sx - shadowHalfWidth, a.y - 1, shadowHalfWidth * 2, 2);
    const flying = this.themeId === 'mago';
    const step = flying || a.vx ? K8.Sprites.walkFrame(tick, flying ? 18 : 13, Math.floor(a.x / 32)) : 'idle';
    const hop = flying ? (step === 'idle' ? -3 : -5) : step === 'idle' ? 0 : -1;
    if (!flying && a.vx) this.renderGrassStep(ctx, sx, a.dir, a.x * a.dir);
    K8.Sprites.draw(ctx, sprKey + (step === 'idle' ? '' : '_' + step), sx, a.y, a.dir, 1, hop);
  });

  // Aldeoes / Soldados tematicos com sombra e animacao de passo
  this.villagers.forEach((v) => {
    const sx = Math.round(v.x - cam);
    if (sx < -25 || sx > W + 25) return;
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(sx - 7, v.y - 1, 14, 2);
    const moving = Math.abs(v.vx) > 2;
    const frame = moving ? K8.Sprites.walkFrame(tick, 10, v.id) : 'idle';
    if (moving) this.renderGrassStep(ctx, sx, v.dir, v.x * v.dir);
    K8.Sprites.draw(ctx, 'villager_' + this.themeId + '_' + v.role + '_' + frame, sx, v.y, v.dir, 1, 0);
  });

  // Inimigos Ganancia com sombra
  this.enemies.forEach((e) => {
    const sx = Math.round(e.x - cam);
    if (sx < -30 || sx > W + 30) return;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(sx - 6, e.y - 1, 12, 2);
    const cadence = e.frozenTimer > 0 ? 4 : e.kind === 'breeder' ? 8 : 12;
    const frame = e.walking ? K8.Sprites.walkFrame(tick, cadence, e.id) : 'idle';
    const key = 'greed_' + e.kind + (frame === 'idle' ? '' : '_' + frame);
    K8.Sprites.draw(ctx, key, sx, e.y, e.dir, 1, 0);
    if (e.frozenTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.5)';
      ctx.fillRect(sx - 6, e.y - 14, 12, 14);
    }
  });

  // Exercito do Comandante Careca
  if (this.soldiers) {
    this.soldiers.forEach((s) => {
      if (s.hp <= 0) return;
      s.render(ctx, this, tick);
    });
  }

  // Boss Teste (Comandante Careca de Farda Verde)
  if (this.boss && this.boss.hp > 0) {
    this.boss.render(ctx, this, tick);
  }

  // Projeteis com rastro brilhante (inclui a boneca giratoria do Boss!)
  this.projectiles.forEach((p) => {
    const sx = Math.round(p.x - cam);
    const sy = Math.round(p.y);
    if (sx < -25 || sx > W + 25) return;
    if (p.kind === 'doll') {
      for (let trail = 3; trail > 0; trail--) {
        const delay = trail * 0.022;
        const tx = Math.round(sx - p.vx * delay);
        const ty = Math.round(sy - p.vy * delay);
        ctx.fillStyle = ['#e78ded', '#9b40bc', 'rgba(92,38,142,0.63)'][trail - 1];
        ctx.fillRect(tx - trail, ty - 1, 2 + trail, 3);
      }
      ctx.save();
      ctx.translate(sx, sy);
      const angle = (Math.floor(tick * 16) % 8) * Math.PI / 4;
      ctx.rotate(angle * (p.vx < 0 ? -1 : 1));
      K8.Sprites.draw(ctx, 'doll', 0, 6, 1, 1, 0);
      ctx.restore();
    } else if (p.kind === 'tankShell') {
      const d = Math.sign(p.vx) || 1;
      ctx.fillStyle = '#f59345';
      ctx.fillRect(sx - d * 10 - 2, sy, 5, 2);
      ctx.fillStyle = '#36313b';
      ctx.fillRect(sx - 4, sy - 2, 8, 5);
      ctx.fillStyle = '#d1bb87';
      ctx.fillRect(sx - 3, sy - 1, 6, 2);
    } else if (p.kind === 'balloon') {
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(sx, sy + 4, 1, 7);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(sx - 4, sy - 5, 8, 9);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx - 3, sy - 4, 6, 7);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(sx - 2, sy - 3, 2, 2);
    } else if (p.kind === 'bullet') {
      const d = Math.sign(p.vx) || 1;
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sx - d * 3, sy - 1, 5, 2);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(sx - d * 6, sy, 3, 1);
    } else if (p.kind === 'arrow' || p.kind === 'bolt') {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.atan2(p.vy || 0, p.vx));
      if (p.ultimate) {
        ctx.scale(2, 2);
        ctx.fillStyle = 'rgba(98, 216, 125, 0.48)';
        ctx.fillRect(-16, -1, 18, 3);
      }
      ctx.fillStyle = p.kind === 'bolt' ? '#f688a8' : '#c89a66';
      ctx.fillRect(-8, 0, 11, 1);
      ctx.fillStyle = p.kind === 'bolt' ? '#fb7185' : '#99ba59';
      ctx.fillRect(-8, -1, 3, 3);
      ctx.fillStyle = '#fef5d7';
      ctx.fillRect(2, -1, 2, 3);
      ctx.fillRect(4, 0, 1, 1);
      ctx.restore();
    } else if (p.kind === 'fireball' || p.kind === 'meteor') {
      ctx.fillStyle = 'rgba(251,146,60,0.35)';
      ctx.fillRect(sx - 6, sy - 6, 12, 12);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(sx - 3, sy - 3, 6, 6);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
    } else if (p.kind === 'arcane') {
      ctx.fillStyle = 'rgba(56,189,248,0.35)';
      ctx.fillRect(sx - 6, sy - 5, 12, 10);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx - 3, sy - 2, 6, 4);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    }
  });

  // Particulas
  this.particles.forEach((pt) => {
    const sx = Math.round(pt.x - cam);
    const sy = Math.round(pt.y);
    ctx.fillStyle = pt.color;
    const size = pt.life < 0.16 ? 1 : pt.size;
    ctx.fillRect(sx, sy, size, size);
  });

  // Iluminacao noturna sutil com halos quentes nas fogueiras
  if (this.isNight) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fireSpots = [this.base.x];
    this.camps.forEach((c) => fireSpots.push(c.x + 12));
    this.walls.forEach((w) => { if (w.level > 0 && w.hp > 0) fireSpots.push(w.x); });
    fireSpots.forEach((fx) => {
      const lx = Math.round(fx - cam);
      if (lx < -80 || lx > W + 80) return;
      const g = ctx.createRadialGradient(lx, K8.CONFIG.GROUND_Y - 12, 2, lx, K8.CONFIG.GROUND_Y - 12, 58);
      g.addColorStop(0, 'rgba(251, 146, 60, 0.22)');
      g.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(lx - 58, K8.CONFIG.GROUND_Y - 70, 116, 70);
    });
    ctx.restore();
  }
};

// Reflexo na agua (efeito assinatura de Kingdom: New Lands!)
K8.World.prototype.renderWaterReflection = function (ctx, mainCanvas, tick, foreground) {
  const W = K8.CONFIG.WIDTH;
  const H = K8.CONFIG.HEIGHT;
  const GY = K8.CONFIG.GROUND_Y;
  const waterTop = GY + BANK_DEPTH;
  const waterH = H - waterTop;
  const sourceScale = mainCanvas.width / W;
  const bufferScale = this.waterBuf.width / W;

  const wc = this.waterCtx;
  wc.clearRect(0, 0, this.waterBuf.width, this.waterBuf.height);
  wc.save();
  wc.translate(0, this.waterBuf.height);
  wc.scale(1, -1);
  wc.imageSmoothingEnabled = false;
  wc.drawImage(mainCanvas, 0, (GY - waterH) * sourceScale, mainCanvas.width, waterH * sourceScale,
    0, 0, this.waterBuf.width, this.waterBuf.height);
  if (foreground) {
    const { canvas, x, y, density } = foreground;
    wc.drawImage(canvas, 0, 0, canvas.width, canvas.height,
      x * bufferScale, (y - GY + waterH) * bufferScale,
      canvas.width * bufferScale / density, canvas.height * bufferScale / density);
  }
  wc.restore();

  // A borda fixa cobre a junção com o cenário quando a câmera treme.
  ctx.fillStyle = this.isNight ? '#1d1d23' : '#372a26';
  ctx.fillRect(0, waterTop - 2, W, 2);
  ctx.fillStyle = this.isNight ? '#081221' : '#123654';
  ctx.fillRect(0, waterTop, W, waterH);

  ctx.save();
  ctx.globalAlpha = 0.58;
  for (let y = 0; y < waterH; y += 2) {
    const wave = Math.round(Math.sin(tick * 3.5 + y * 0.35) * (1 + y * 0.04));
    const strip = Math.min(2, waterH - y);
    ctx.drawImage(this.waterBuf, 0, y * bufferScale, this.waterBuf.width, strip * bufferScale, wave, waterTop + y, W, strip);
  }
  ctx.restore();

  // Linha de margem iluminada e brilhos na agua
  ctx.fillStyle = this.isNight ? 'rgba(148,163,184,0.2)' : 'rgba(255,255,255,0.28)';
  ctx.fillRect(0, waterTop, W, 1);
  for (let i = 0; i < 16; i++) {
    const rx = Math.round(((i * 73 + tick * 12) % W));
    const ry = waterTop + 4 + (i * 11) % (waterH - 8);
    ctx.fillRect(rx, ry, 8 + (i % 3) * 4, 1);
  }
};
