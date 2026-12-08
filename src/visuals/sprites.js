// ============================================================
// REINO 8-BIT - Motor de Sprites Pixel Art Refinado (Multi-Quadros)
// ============================================================
window.K8 = window.K8 || {};

K8.Sprites = (function () {
  const cache = {};
  const wildlifeArt = new Image();
  wildlifeArt.src = 'src/visuals/art/villagers-and-wildlife.png';
  const coinArt = new Image();
  coinArt.src = 'src/visuals/art/coin-golden-tower.png';
  const isaacArt = new Image();
  isaacArt.src = 'src/visuals/art/isaac-nigan.png';
  const villageKnightArt = new Image();
  villageKnightArt.src = 'src/visuals/art/village-knight.png';
  const commanderArt = new Image();
  commanderArt.src = 'src/visuals/art/commander-and-greed.png';
  const commanderCombatArt = new Image();
  commanderCombatArt.src = 'src/visuals/art/commander-combat.png';
  const commanderArmyArt = new Image();
  commanderArmyArt.src = 'src/visuals/art/commander-army.png';
  const pennywiseBaseArt = new Image();
  pennywiseBaseArt.src = 'src/visuals/art/pennywise-base.png';
  const pennywiseBiteArt = new Image();
  pennywiseBiteArt.src = 'src/visuals/art/pennywise-bite.png';
  const beastArt = new Image();
  beastArt.src = 'src/visuals/art/knight-and-beasts.png';
  const approvedArt = new Image();
  approvedArt.src = 'src/visuals/art/theron-and-wildlife.png';
  const tankArt = new Image();
  tankArt.src = 'src/visuals/art/commander-tank.png';
  const heroArt = new Image();
  heroArt.src = 'src/visuals/art/hero-poses.png';
  const nomadArt = new Image();
  nomadArt.src = 'src/visuals/art/nomad-clothes.png';

  const nomadActions = new Image();
  nomadActions.src = 'src/visuals/art/nomad-movements.png';
  const nomadColumns = [0, 341, 683, 1024];
  const actionColumns = [0, 280, 560, 840, 1122];
  const actionPoses = { run1: 0, run2: 1, sprint: 0, jump: 2, attack: 3 };

  // Cada entrada contém o eixo horizontal do corpo, o topo e a linha de apoio da pose inteira.
  const nomadFrames = {
    ignis: [[176, 17, 296], [511, 19, 294], [846, 19, 296]],
    kael: [[179, 313, 603], [512, 318, 602], [850, 316, 601]],
    theron: [[177, 618, 926], [512, 622, 924], [852, 622, 926]],
    bram: [[179, 943, 1237], [517, 950, 1235], [853, 951, 1234]],
    assassino: [[181, 1253, 1529], [515, 1256, 1529], [850, 1256, 1529]],
  };
  const actionFrames = {
    ignis: [[151, 33, 268], [427, 32, 270], [702, 24, 227], [958, 37, 266]],
    kael: [[149, 304, 553], [426, 303, 554], [695, 298, 502], [960, 314, 553]],
    theron: [[150, 582, 829], [430, 583, 837], [697, 577, 762], [956, 590, 834]],
    bram: [[149, 866, 1106], [425, 866, 1113], [697, 856, 1039], [954, 876, 1111]],
    assassino: [[150, 1149, 1386], [426, 1147, 1383], [695, 1129, 1314], [956, 1153, 1385]],
  };

  const kaelArt = new Image();
  kaelArt.src = 'src/visuals/art/kael-animation.png';
  const heroRows = { ignis: 0, kael: 2, bram: 4, theron: 6, assassino: 8 };
  const heroPoses = { idle: 0, ready: 1, walk1: 2, walk2: 3, attack: 4, special: 5, sprint: 6, mounted: 7 };
  // Escala única por herói, calibrada pela silhueta em pé no quadro ready.
  // Os pivôs verticais são coordenadas do atlas, após o último pixel das botas.
  const heroProportions = {
    ignis: { standing: 103, height: 27, feet: [191, 191, 191, 191, 190, 191, 192, 192] },
    kael: { standing: 110, height: 28, feet: [191, 191, 191, 188, 191, 191, 191, 192] },
    bram: { standing: 110, height: 29, feet: [191, 190, 191, 190, 190, 191, 190, 192] },
    theron: { standing: 110, height: 28, feet: [191, 191, 191, 191, 191, 191, 191, 192] },
    assassino: { standing: 110, height: 27, feet: [191, 192, 191, 191, 182, 191, 191, 192] },
  };
  const tankFrames = { idle: 0, fire: 1, intro: 2, charge: 3, hit: 4, burning: 5 };
  // Source rectangle and standing height in world pixels.
  const illustratedSprites = {
    idle: [0, 0, 112, 130, 21],
    builder: [113, 0, 126, 141, 22],
    archer: [240, 0, 127, 143, 22],
    rabbit: [0, 151, 103, 94, 14],
    deer: [105, 151, 155, 186, 27],
    horse: [261, 151, 194, 169, 22],
  };
  const archerWildlife = {
    animal_arqueiro_small: illustratedSprites.rabbit,
    animal_arqueiro_large: illustratedSprites.deer,
    rabbit: illustratedSprites.rabbit,
    deer: illustratedSprites.deer,
    horse_idle: illustratedSprites.horse,
    horse_gallop: illustratedSprites.horse,
  };
  const npcPortraits = {
    idle: [wildlifeArt, 22, 0, 42, 47],
    archer: [wildlifeArt, 272, 0, 54, 54],
    knight: [villageKnightArt, 147, 0, 190, 183],
  };
  const commanderFrames = {
    idle: [77,75,207,366,36,.50],
    windup: [355,14,345,429,42,.43],
    throw: [683,98,345,343,34,.38],
    hold: [63,499,280,357,35,.43],
    summon: [363,454,462,404,40,.54],
    taunt: [864,479,324,376,37,.42],
  };
  const commanderCombatFrames = {
    combat_idle: [83, 72, 144, 298, 36, .50],
    combat_dash: [314, 120, 236, 250, 30, .48],
    combat_slam: [617, 130, 304, 274, 33, .50],
    combat_punch: [65, 433, 233, 289, 35, .36],
    combat_kick: [304, 434, 222, 288, 35, .35],
    combat_guard: [527, 434, 177, 288, 35, .50],
    combat_laugh: [752, 434, 173, 288, 35, .50],
  };
  const armyFrames = {
    rifle_1: [87, 75, 201, 295, 27, .45],
    rifle_2: [314, 82, 230, 284, 26, .45],
    sniper: [557, 136, 236, 234, 21, .45],
    rifle_3: [807, 90, 191, 280, 26, .45],
    shield_pistol: [55, 430, 220, 292, 27, .48],
    shield_baton: [295, 427, 207, 295, 27, .48],
    shield_advance: [531, 434, 208, 288, 26, .48],
    shield_brace: [761, 466, 236, 260, 24, .48],
  };
  const pennywiseBaseFrames = {
    idle: [67, 34, 234, 342, 40, .42],
    stalk: [349, 80, 285, 290, 35, .44],
    dash: [687, 98, 270, 272, 33, .45],
    cast: [51, 420, 243, 305, 36, .48],
    deadlights: [347, 393, 320, 332, 39, .50],
    laugh: [771, 427, 176, 298, 36, .48],
  };
  const pennywiseBiteFrames = {
    bite_open: [68, 47, 214, 329, 38, .44],
    bite_wide: [381, 40, 224, 336, 39, .44],
    bite_lunge: [687, 52, 282, 317, 37, .42],
    bite_roar: [87, 396, 249, 328, 38, .44],
    bite_chomp: [400, 399, 282, 325, 38, .48],
    bite_grin: [759, 396, 207, 328, 38, .48],
  };
  const greedArt = {
    greed_greedling: [0,893,132,142,17],
    greed_masked: [135,893,150,167,21],
    greed_breeder: [288,893,253,177,25],
    doll: [544,893,74,98,12],
  };
  const beastFrames = {
    knight: [26,68,361,351,24],
    animal_mago_small: [459,25,384,383,15],
    animal_mago_large: [908,70,414,321,22],
    bird: [1418,89,285,272,7],
    animal_guerreiro_small: [20,592,403,220,13],
    animal_guerreiro_large: [457,549,414,264,15],
    animal_tank_small: [918,538,372,278,15],
    animal_tank_large: [1334,538,432,278,19],
  };
  // The two rows within each group are separate drawn poses, aligned at the feet.
  const approvedFrames = {
    hero_theron: [0, 0],
    animal_mago_large: [1, 0],
    animal_mago_small: [2, 0],
    bird: [3, 0],
    animal_guerreiro_small: [0, 2],
    animal_guerreiro_large: [1, 2],
    animal_tank_small: [2, 2],
    animal_tank_large: [3, 2],
  };

  function drawArt(ctx, image, art, x, y, facing, scale, bob, stride, flap = 0) {
    if (!image.naturalWidth) return false;
    const [sx, sy, sw, sh, height, anchor = .5] = art;
    const h = Math.round(height * scale);
    const w = Math.round(h * sw / sh);
    const left = -Math.round(w * anchor);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + bob));
    ctx.scale(facing < 0 ? -1 : 1, 1);
    ctx.imageSmoothingEnabled = false;
    if (flap) {
      const wingSource = Math.round(sh * .53);
      const wing = Math.round(h * .53);
      ctx.drawImage(image, sx, sy, sw, wingSource, left, -h + flap, w, wing - flap);
      ctx.drawImage(image, sx, sy + wingSource, sw, sh - wingSource, left, -h + wing, w, h - wing);
    } else if (stride) {
      const step = Math.max(1, Math.round(scale));
      const feet = Math.round(h * .28);
      const footSource = Math.round(sh * .28);
      ctx.drawImage(image, sx, sy, sw, sh - footSource, left, -h, w, h - feet);
      const half = Math.floor(sw / 2);
      const halfWidth = Math.floor(w / 2);
      ctx.drawImage(image, sx, sy + sh - footSource, half, footSource, left - stride * step, -feet, halfWidth, feet);
      ctx.drawImage(image, sx + half, sy + sh - footSource, sw - half, footSource, left + halfWidth + stride * step, -feet, w - halfWidth, feet);
    } else {
      ctx.drawImage(image, sx, sy, sw, sh, left, -h, w, h);
    }
    ctx.restore();
    return true;
  }

  const readableNomadFrames = new Map();

  function getReadableFrame(key, art, source, drawWidth, drawHeight) {
    const existing = readableNomadFrames.get(key);
    if (existing) return existing;

    // Reduz uma vez na resolução da cena, evitando amostragem dura do atlas a cada quadro.
    const density = K8.CONFIG.UI_SCALE;
    const glyph = document.createElement('canvas');
    glyph.width = drawWidth * density;
    glyph.height = drawHeight * density;
    const brush = glyph.getContext('2d');
    brush.imageSmoothingEnabled = true;
    brush.imageSmoothingQuality = 'high';
    brush.filter = 'brightness(1.16) saturate(1.08)';
    brush.drawImage(art, ...source, 0, 0, glyph.width, glyph.height);
    brush.filter = 'none';

    const mask = document.createElement('canvas');
    mask.width = glyph.width;
    mask.height = glyph.height;
    const silhouette = mask.getContext('2d');
    silhouette.drawImage(glyph, 0, 0);
    silhouette.globalCompositeOperation = 'source-in';
    silhouette.fillStyle = '#b5a38a';
    silhouette.fillRect(0, 0, mask.width, mask.height);

    const frame = document.createElement('canvas');
    frame.width = glyph.width + 2 * density;
    frame.height = glyph.height + 2 * density;
    const output = frame.getContext('2d');
    output.globalAlpha = 0.5;
    output.drawImage(mask, density, 0);
    output.drawImage(mask, 0, density);
    output.drawImage(mask, 2 * density, density);
    output.drawImage(mask, density, 2 * density);
    output.globalAlpha = 1;
    output.drawImage(glyph, density, density);
    readableNomadFrames.set(key, frame);
    return frame;
  }

  function drawNomad(ctx, id, pose, x, y, facing, scale, bob, readable) {
    if (!Object.hasOwn(nomadFrames, id)) return;
    const action = Object.hasOwn(actionPoses, pose) ? actionPoses[pose] : undefined;
    const useAction = nomadActions.naturalWidth && (action !== undefined || !nomadArt.naturalWidth);
    const art = useAction ? nomadActions : nomadArt;
    if (!art.naturalWidth) return;

    const frames = (useAction ? actionFrames : nomadFrames)[id];
    const columns = useAction ? actionColumns : nomadColumns;
    const frame = useAction ? action ?? 0 : pose === 'walk1' ? 1 : pose === 'walk2' ? 2 : 0;
    const [center, top, feet] = frames[frame];
    const [, firstTop, firstFeet] = frames[0];
    const left = columns[frame];
    const width = columns[frame + 1] - left;
    const height = feet - top;
    const pixel = heroProportions[id].height * scale / (firstFeet - firstTop);

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + bob));
    ctx.scale(facing < 0 ? -1 : 1, 1);
    ctx.imageSmoothingEnabled = false;
    const drawX = Math.round((left - center) * pixel);
    const drawWidth = Math.round(width * pixel);
    const drawHeight = Math.round(height * pixel);
    if (readable) {
      const key = [id, useAction, frame, drawWidth, drawHeight].join(':');
      const sprite = getReadableFrame(key, art, [left, top, width, height], drawWidth, drawHeight);
      ctx.drawImage(sprite, drawX - 1, -drawHeight - 1, drawWidth + 2, drawHeight + 2);
    } else {
      ctx.drawImage(art, left, top, width, height, drawX, -drawHeight, drawWidth, drawHeight);
    }
    ctx.restore();
  }

  function drawIllustratedSprite(ctx, key, x, y, facing, scale, bob) {
    const isaac = /^boss_isaac_(\d+)$/.exec(key);
    if (isaac && isaacArt.naturalWidth) {
      const frame = Number(isaac[1]);
      return drawArt(ctx, isaacArt, [frame % 4 * 200, Math.floor(frame / 4) * 192, 200, 192, 43, 0.45],
        x, y, facing, scale, bob, 0);
    }
    const hero = /^hero_([^_]+)_(\w+)$/.exec(key);
    if (hero?.[1] === 'kael' && hasKaelArt()) {
      const pose = /^(walk|stride|run|shot|volley)([0-3])$/.exec(hero[2]);
      if (pose) {
        const row = ['walk', 'run', 'shot', 'volley', 'stride'].indexOf(pose[1]);
        const pixelScale = (28 / 334) * scale;
        ctx.save();
        ctx.translate(x, y + bob);
        ctx.scale(facing < 0 ? -1 : 1, 1);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(kaelArt, Number(pose[2]) * 420, row * 410, 420, 410,
          -210 * pixelScale, -400 * pixelScale, 420 * pixelScale, 410 * pixelScale);
        ctx.restore();
        return true;
      }
    }
    if (hero && hasHeroArt(hero[1])) {
      const alternateStep = hero[2] === 'walk2' && (hero[1] === 'kael' || hero[1] === 'theron');
      const pose = alternateStep ? heroPoses.walk1 : heroPoses[hero[2]] ?? heroPoses.idle;
      const row = heroRows[hero[1]] + Math.floor(pose / 4);
      const proportions = heroProportions[hero[1]];
      const feet = proportions.feet[pose];
      const pixelScale = proportions.height / proportions.standing * scale;
      ctx.save();
      ctx.translate(x, y + bob);
      ctx.scale(facing < 0 ? -1 : 1, 1);
      // Inclinação discreta no segundo apoio sem recortar pernas, capa ou arma.
      if (alternateStep) ctx.transform(1, 0, -0.065, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(heroArt, (pose % 4) * 288, row * 192, 288, 192,
        -144 * pixelScale, -feet * pixelScale, 288 * pixelScale, 192 * pixelScale);
      ctx.restore();
      return true;
    }
    if (key.startsWith('boss_tank_')) {
      const frame = tankFrames[key.slice('boss_tank_'.length)] ?? 0;
      return drawArt(ctx, tankArt, [frame % 3 * 144, Math.floor(frame / 3) * 120, 144, 120, 60], x, y, facing, scale, bob, 0);
    }
    const stride = key.endsWith('_walk1') || key.endsWith('_gallop') ? 1 : key.endsWith('_walk2') ? -1 : 0;
    const base = key.replace(/_walk[12]$/, '');
    const approvedKey = key === 'bird1' || key === 'bird2' ? 'bird' : base.replace(/_idle$/, '');
    const approved = approvedFrames[approvedKey];
    if (approved && approvedArt.naturalWidth) {
      const [column, row] = approved;
      const alternate = Boolean(stride) || key === 'bird2';
      const art = [column * 96, (row + Number(alternate)) * 56, 96, 56, 28];
      return drawArt(ctx, approvedArt, art, x, y, facing, scale, bob, 0);
    }
    const villager = /^villager_(?:(?:mago|arqueiro|guerreiro|tank)_)?(idle|builder|archer|knight)_(?:idle|walk[12])$/.exec(key);
    if (villager?.[1] === 'knight') {
      const frame = stride ? 1 : 0;
      return drawArt(ctx, villageKnightArt, [frame * 510, 0, 510, 482, 24, 233 / 510], x, y, facing, scale, bob, 0)
        || drawArt(ctx, approvedArt, [0, frame * 56, 96, 56, 26], x, y, facing, scale, bob, 0);
    }
    if (villager) return drawArt(ctx, wildlifeArt, illustratedSprites[villager[1]], x, y, facing, scale, bob, stride);
    if (archerWildlife[base]) return drawArt(ctx, wildlifeArt, archerWildlife[base], x, y, facing, scale, bob, stride);
    if (key.startsWith('pennywise_')) {
      const sub = key.slice('pennywise_'.length);
      if (pennywiseBiteFrames[sub]) {
        return drawArt(ctx, pennywiseBiteArt, pennywiseBiteFrames[sub], x, y, facing, scale, bob, stride);
      }
      const frame = pennywiseBaseFrames[sub] || pennywiseBaseFrames.idle;
      return drawArt(ctx, pennywiseBaseArt, frame, x, y, facing, scale, bob, stride);
    }
    if (key.startsWith('soldier_')) {
      const sub = key.slice('soldier_'.length);
      const frame = armyFrames[sub] || armyFrames.rifle_1;
      return drawArt(ctx, commanderArmyArt, frame, x, y, facing, scale, bob, stride);
    }
    if (key.startsWith('boss_careca_')) {
      const sub = key.slice('boss_careca_'.length);
      if (commanderCombatFrames[sub]) {
        return drawArt(ctx, commanderCombatArt, commanderCombatFrames[sub], x, y, facing, scale, bob, stride);
      }
      const frame = commanderFrames[sub] || commanderFrames.idle;
      return drawArt(ctx, commanderArt, frame, x, y, facing, scale, bob, stride);
    }
    if (greedArt[base]) return drawArt(ctx, commanderArt, greedArt[base], x, y, facing, scale, bob, stride);
    if (key === 'bird1' || key === 'bird2') {
      return drawArt(ctx, beastArt, beastFrames.bird, x, y, facing, scale, bob, 0, key === 'bird2' ? Math.round(2 * scale) : 0);
    }
    if (beastFrames[base]) {
      const flying = base.startsWith('animal_mago_');
      return drawArt(ctx, beastArt, beastFrames[base], x, y, facing, scale, bob, flying ? 0 : stride,
        flying && stride ? Math.round(3 * scale) : 0);
    }
    return false;
  }

  function hasHeroArt(id) {
    return Object.hasOwn(heroRows, id) && Boolean(heroArt.naturalWidth);
  }

  function hasKaelArt() {
    return kaelArt.naturalWidth === 1680 && kaelArt.naturalHeight === 2050;
  }

  function shadeColor(hex, amt) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    const num = parseInt(c, 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + amt));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amt));
    const b = Math.min(255, Math.max(0, (num & 0xff) + amt));
    return `rgb(${r},${g},${b})`;
  }

  // Adiciona contorno escuro automatico e gera variações de quadro
  function buildCanvas(rows, pal, flipX, addOutline) {
    const h = rows.length;
    const w = rows[0].length;
    const pad = addOutline ? 1 : 0;
    const cw = w + pad * 2;
    const ch = h + pad * 2;
    const c = document.createElement('canvas');
    const detail = 2;
    c.width = cw * detail;
    c.height = ch * detail;
    const g = c.getContext('2d');
    g.scale(detail, detail);

    const grid = [];
    for (let y = 0; y < h; y++) {
      grid[y] = [];
      for (let x = 0; x < w; x++) {
        const chCode = rows[y][x];
        grid[y][x] = (chCode !== '.' && pal[chCode]) ? pal[chCode] : null;
      }
    }

    if (addOutline) {
      g.fillStyle = '#09090f';
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!grid[y][x]) continue;
          const nbs = [
            [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1],
          ];
          nbs.forEach(([nx, ny]) => {
            if (nx < 0 || nx >= w || ny < 0 || ny >= h || !grid[ny][nx]) {
              const ox = (flipX ? w - 1 - nx : nx) + pad;
              const oy = ny + pad;
              g.fillRect(ox, oy, 1, 1);
            }
          });
        }
      }
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const col = grid[y][x];
        if (!col) continue;
        g.fillStyle = col;
        const drawX = (flipX ? w - 1 - x : x) + pad;
        g.fillRect(drawX, y + pad, 1, 1);
        if (grid[y - 1]?.[x] !== col) {
          g.fillStyle = 'rgba(255, 225, 180, 0.16)';
          g.fillRect(drawX, y + pad, 1, 0.5);
        }
        if (grid[y + 1]?.[x] !== col) {
          g.fillStyle = 'rgba(22, 12, 32, 0.20)';
          g.fillRect(drawX + 0.5, y + pad + 0.5, 0.5, 0.5);
        }
      }
    }
    return c;
  }

  function registerSprite(key, rows, pal, outline) {
    const useOutline = outline !== false;
    const cR = buildCanvas(rows, pal, false, useOutline);
    const cL = buildCanvas(rows, pal, true, useOutline);
    cache[key] = {
      right: cR,
      left: cL,
      w: cR.width / 2,
      h: cR.height / 2,
    };
  }

  // Cada passada abre ou fecha os pés na mesma grade do quadro parado.
  function makeWalkFrames(baseRows) {
    const firstFootRow = baseRows.length - 2;
    const stride = (direction) => baseRows.map((row, y) => {
      if (y < firstFootRow) return row;
      const middle = Math.floor(row.length / 2);
      const pixels = Array(row.length).fill('.');
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '.') continue;
        const target = x + (x < middle ? -direction : direction);
        if (target >= 0 && target < row.length) pixels[target] = row[x];
      }
      return pixels.join('');
    });
    return { idle: baseRows, walk1: stride(1), walk2: stride(-1) };
  }

  const walkCycle = ['walk1', 'idle', 'walk2', 'idle'];

  function walkFrame(tick, cadence, offset = 0) {
    return walkCycle[Math.floor(tick * cadence + offset) % walkCycle.length];
  }

  // Sprites ultra-detalhados 18x22 dos 4 herois unicos por categoria
  // Legenda:
  // S = pele, s = sombra pele
  // H = chapeu/elmo, h = sombra chapeu, L = brilho claro/ouro/aco
  // R = manto/armadura, r = sombra armadura
  // T = detalhe/ouro, t = capa secundaria
  // W = arma/cajado, w = cabo/madeira
  // G = gema/brilho, E = olho, B = bota, C = cabelo/barba
  const HERO_GRIDS = {
    // 1. Ignis, o Piromante (chapeu pontudo flamejante com fivela, barba longa, cajado solar com orbe em chamas)
    ignis: [
      '.......GL.........',
      '......HHHH........',
      '.....HHLHHh.......',
      '....HHHLHHHh......',
      '...TTTTTTTTT..GG..',
      '..HHHHHLHHHHhGGGG.',
      '.....SSSSs...GGGG.',
      '....SSESSES...GG..',
      '.....CCCCs....W...',
      '....CCCCCCs...w...',
      '...tRRRRRRRR.Tw...',
      '..ttRRRLTRRR..w...',
      '..ttRRRRTRRRwwW...',
      '..tRRRRRRRRR..w...',
      '...RRRRRRRrr..w...',
      '...RRRRRRRrr..w...',
      '...RRRTRRR....w...',
      '....RR..RR....w...',
      '....rr..rr....w...',
      '...BBB..BBB.......',
      '..BBBB..BBBB......',
      '..................',
    ],
    // 2. Kael, o Cacador (capuz florestal sombreado, pena dourada, aljava com flechas, arco recurvo)
    kael: [
      '......GG..........',
      '.....HHHHHH.......',
      '....HHLHHHHh..ww..',
      '...HHSSSSSSh.w..w.',
      '...HHSESSESh.w...w',
      '....hSSSSSS..w...G',
      '..CCtRRRRRRRww...w',
      '.CCttRRLTRRRw...w.',
      '.tRRRRRRTRRRw..w..',
      '.tRRRRRRRRRRwww...',
      '..tRRRTRRRrw......',
      '...RRRRRRRrw......',
      '...RRRRRRR........',
      '....RR..RR........',
      '....rr..rr........',
      '...BBB..BBB.......',
      '..BBBB..BBBB......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
    // 3. Theron, Lamina Solar (elmo real com penacho dourado, ombreiras polidas, espada solar reluzente)
    theron: [
      '.....GGGGGG....L..',
      '....HHLHHHHH..WW..',
      '...HHHGGGGHHH.WW..',
      '...HHSSSSSShH.WW..',
      '...HHSESSEShH.WW..',
      '....hSSSSSSh..WL..',
      '..TTRRRLRRRRTTGG..',
      '.tRRRRRLTRRRRRw...',
      '.tRRRRRRTRRRRRw...',
      '.tRRRRRRRRRRRR....',
      '..tRRRTTTTRRrr....',
      '...RRRRRRRRRrr....',
      '...RRRRRRRR.......',
      '....RR...RR.......',
      '....rr...rr.......',
      '...BBB...BBB......',
      '..BBBB...BBBB.....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
    // 4. Bram, o Bastiao (elmo de aco pesado, ombreiras largas, martelo rúnico e escudo torre cintilante)
    bram: [
      '....GGGGGGGG......',
      '...HHHLHHHHHH.....',
      '..HHHHHTTHHHHH....',
      '..HHHSSSSSSHHH....',
      '..HHHSESSESHHH....',
      '..HHHHHHHHHHHH....',
      '.TTRRRLRRRRRRTT...',
      '.RRRRRTTTTRRRLLT..',
      '.RRRRRTTTTRRRWWTt.',
      '.RRRRRRRRRRRRWGGT.',
      '.RRRRRRRRRRRRWWTT.',
      '..RRRRRRRRRRRWWTT.',
      '..RRRRRTRRRRRTTTT.',
      '...RRR...RRR......',
      '...rrr...rrr......',
      '..BBBB...BBBB.....',
      '.BBBBB...BBBBB....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
  };

  // Padroniza altura para 22 linhas
  Object.keys(HERO_GRIDS).forEach((id) => {
    const g = HERO_GRIDS[id];
    // Alinha para que os pes toquem a penultima linha
    const nonEmpty = g.filter((r) => r.replace(/\./g, '').length > 0);
    while (nonEmpty.length < 20) nonEmpty.unshift('..................');
    HERO_GRIDS[id] = nonEmpty;
  });

  const VILLAGER_GRIDS = {
    idle: [
      '.....HHHHH.....',
      '....HHHHHHH....',
      '..HHHHHHHHHHH..',
      '....SSSSSSs....',
      '....SSESSES....',
      '.....SSSSs.....',
      '....TTTTTTT....',
      '...TtTTTTTtT...',
      '...TTtCCCtTT...',
      '...tTTTCTTTt...',
      '....TTTtTTT....',
      '....TT...TT....',
      '....tt...tt....',
      '....BB...BB....',
      '...BBB...BBB...',
    ],
    archer: [
      '.....GGGGG.....',
      '....GGGGGGG....',
      '...gGGGGGGGg...',
      '...GGSSSSSSg...',
      '...GGSESSESg...',
      '....gSSSSSs....',
      '..CCGGGGGGG.ww.',
      '..CCGGGtGGGw..w',
      '...GGGGtGGGw..w',
      '...GGGGGGGGw..w',
      '....GGGgGGG.ww.',
      '....GG...GG....',
      '....gg...gg....',
      '....BB...BB....',
      '...BBB...BBB...',
    ],
    builder: [
      '.....YYYYY.....',
      '....YYYYYYY....',
      '...YYYYYYYYY...',
      '....SSSSSSs....',
      '....SSESSES....',
      '.....SSSSs.....',
      '...TTTTTTTT.GG.',
      '...TTCCCCCT.GG.',
      '...TTCCCCCTw...',
      '...TTTTTTTTw...',
      '....TTTtTTT....',
      '....TT...TT....',
      '....tt...tt....',
      '....BB...BB....',
      '...BBB...BBB...',
    ],
    knight: [
      '.....RRRRR.....',
      '....MMMMMMM....',
      '...MMMMMMMMM...',
      '...MMSSSSSMm...',
      '...MMSESSESm...',
      '....MMMMMMm....',
      '..TTRRRRRRRT.W.',
      '..RRRRtRRRMM.W.',
      '..RRRRtRRRMGMW.',
      '...RRRRRRRMMMw.',
      '....RRRrrRMM...',
      '....RR...RR....',
      '....rr...rr....',
      '....BB...BB....',
      '...BBB...BBB...',
    ],
  };

  const GREED_GRIDS = {
    greedling: [
      '.....PP.....',
      '...PPPPPP...',
      '..PPPPPPPP..',
      '..PpWPPWpP..',
      '..PPPPPPPP..',
      '...PPWWPP...',
      '..PPPPPPPP..',
      '.PPpPPPPpPP.',
      '.PP.PPPP.PP.',
      '....PPPP....',
      '...PP..PP...',
      '..PP....PP..',
    ],
    masked: [
      '....WWWW....',
      '..wWWWWWWw..',
      '..WWRPPRWW..',
      '..wWWwwWWw..',
      '...PPPPPP...',
      '..PPPPPPPP..',
      '.PPpPPPPpPP.',
      '.PPP.PP.PPP.',
      '...PP..PP...',
      '..PP....PP..',
      '.PP......PP.',
    ],
    breeder: [
      '.....PPPPPP.....',
      '...PPPPPPPPPP...',
      '..PPWWPPPPWWPP..',
      '..PPPPPPPPPPPP..',
      '.PPPPWWWWWWPPPP.',
      '.PPpPPPPPPPPpPP.',
      'PPPPPPPPPPPPPPPP',
      'PPPP.PPPPPP.PPPP',
      'PPP..PPPPPP..PPP',
      '....PPP..PPP....',
      '...PPP....PPP...',
      '..PPP......PPP..',
      '.PPP........PPP.',
    ],
  };

  const HORSE_IDLE = [
    '..............CC......',
    '.............HHHH.....',
    '............HHHHHHH...',
    '............HHWHHHH...',
    '...........HHHHHH.....',
    '....CCHHHHHHHHHHH.....',
    '..CCHHHHHHTTHHHHH.....',
    '.CC.HHHHHHTTTHHHH.....',
    '.C..HHHHHHHHHHHH......',
    '....HH..HH....HH..HH..',
    '....HH..HH....HH..HH..',
    '....BB..BB....BB..BB..',
  ];

  const HORSE_GALLOP = [
    '..............CC......',
    '.............HHHH.....',
    '............HHHHHHH...',
    '............HHWHHHH...',
    '...........HHHHHH.....',
    '....CCHHHHHHHHHHH.....',
    '..CCHHHHHHTTHHHHH.....',
    '.CC.HHHHHHTTTHHHH.....',
    '.C..HHHHHHHHHHHH......',
    '...HH....HH..HH....HH.',
    '..HH......HHHH......HH',
    '..BB.......BB.......BB',
  ];

  const RABBIT_ROWS = [
    '..W..W.',
    '..W..W.',
    '.WWWWW.',
    '.WWEWW.',
    'WWWWWW.',
    '.WWwW..',
    '.W..W..',
  ];

  const DEER_ROWS = [
    '........T.T.T.',
    '.........H.H..',
    '........HHHH..',
    '.......HHHHHH.',
    '.......HHWHH..',
    '..HHHHHHHHH...',
    '.HHHwHHHHHH...',
    'HHHHHHHHHH....',
    '.HH....HH.....',
    '.HH....HH.....',
    '.BB....BB.....',
  ];

  function init() {
    if (Object.keys(cache).length > 0) return;

    // Herois: le diretamente das definicoes visuais do Nicolas (K8.CharacterVisuals)
    const visList = K8.CharacterVisuals
      ? Object.values(K8.CharacterVisuals)
      : (K8.CLASSES || []).reduce((acc, c) => acc.concat(c.characters), []);

    visList.forEach((ch) => {
      const base = HERO_GRIDS[ch.id] || (ch.id === 'assassino' ? HERO_GRIDS.kael : null);
      if (!base) return;
      const pal = {
        S: ch.palette.skin,
        s: shadeColor(ch.palette.skin, -28),
        E: '#0f172a',
        H: ch.palette.hat,
        h: shadeColor(ch.palette.hat, -28),
        L: shadeColor(ch.palette.hat, 54),
        R: ch.palette.robe,
        r: shadeColor(ch.palette.robe, -32),
        T: ch.palette.trim,
        t: shadeColor(ch.palette.robe, -42),
        W: ch.palette.staff,
        w: '#78350f',
        G: ch.palette.gem,
        C: ch.palette.hair,
        B: '#1e293b',
      };
      const frames = makeWalkFrames(base);
      registerSprite('hero_' + ch.id + '_idle', frames.idle, pal, true);
      registerSprite('hero_' + ch.id + '_walk1', frames.walk1, pal, true);
      registerSprite('hero_' + ch.id + '_walk2', frames.walk2, pal, true);
    });

    // Aldeoes detalhados com contorno, animacao de caminhada e variantes por tema de reino
    const registerNpc = (prefix, role, grid, pal) => {
      const frames = makeWalkFrames(grid);
      const softPalette = Object.fromEntries(Object.entries(pal).map(([key, color]) => {
        const rgb = color.slice(1).match(/../g).map((channel) => parseInt(channel, 16));
        const tone = Math.round(rgb[0] * 0.32 + rgb[1] * 0.54 + rgb[2] * 0.14);
        const grade = rgb.map((channel, index) => Math.round((channel * 0.68 + tone * 0.32) * 0.90 + [12, 7, 6][index]));
        return [key, 'rgb(' + grade.join(',') + ')'];
      }));
      Object.keys(frames).forEach((frame) => registerSprite(prefix + role + '_' + frame, frames[frame], softPalette, true));
    };

    const baseNpcPals = {
      idle: { H: '#ca8a04', S: '#f3c6a5', s: '#d6a482', E: '#1e1b4b', T: '#a8a29e', t: '#78716c', C: '#78350f', B: '#44403c' },
      archer: { G: '#16a34a', g: '#14532d', S: '#f3c6a5', s: '#d6a482', E: '#1e1b4b', T: '#166534', t: '#14532d', C: '#92400e', w: '#d97706', B: '#44403c' },
      builder: { Y: '#eab308', S: '#f3c6a5', s: '#d6a482', E: '#1e1b4b', T: '#b45309', t: '#78350f', C: '#713f12', G: '#cbd5e1', w: '#92400e', B: '#44403c' },
      knight: { R: '#dc2626', r: '#7f1d1d', M: '#cbd5e1', m: '#64748b', S: '#f3c6a5', E: '#1e1b4b', T: '#facc15', t: '#991b1b', G: '#facc15', W: '#f1f5f9', w: '#78350f', B: '#334155' },
    };

    Object.keys(baseNpcPals).forEach((role) => {
      registerNpc('villager_', role, VILLAGER_GRIDS[role], baseNpcPals[role]);
    });

    const THEME_NPC_OVERRIDES = {
      arqueiro: {
        idle: { H: '#15803d', T: '#65a30d', t: '#3f6212' },
        archer: { G: '#22c55e', g: '#14532d' },
        builder: { Y: '#65a30d', T: '#78350f' },
        knight: { R: '#16a34a', r: '#14532d', T: '#fde047' },
      },
      guerreiro: {
        idle: { H: '#64748b', T: '#94a3b8', t: '#475569' },
        archer: { G: '#991b1b', g: '#7f1d1d', w: '#cbd5e1' },
        builder: { Y: '#dc2626', T: '#475569', C: '#94a3b8' },
        knight: { R: '#b91c1c', r: '#7f1d1d', M: '#e2e8f0', T: '#f97316' },
      },
      tank: {
        idle: { H: '#475569', T: '#64748b', t: '#334155' },
        archer: { G: '#0284c7', g: '#075985' },
        builder: { Y: '#38bdf8', T: '#334155' },
        knight: { R: '#0369a1', r: '#0c4a6e', M: '#94a3b8', T: '#bae6fd' },
      },
      mago: {
        idle: { H: '#7e22ce', T: '#a855f7', t: '#581c87' },
        archer: { G: '#9333ea', g: '#4c1d95', w: '#fde047' },
        builder: { Y: '#c084fc', T: '#4c1d95' },
        knight: { R: '#7e22ce', r: '#3b0764', M: '#fde047', T: '#38bdf8' },
      },
    };

    Object.keys(THEME_NPC_OVERRIDES).forEach((themeId) => {
      Object.keys(baseNpcPals).forEach((role) => {
        const pal = Object.assign({}, baseNpcPals[role], THEME_NPC_OVERRIDES[themeId][role]);
        registerNpc('villager_' + themeId + '_', role, VILLAGER_GRIDS[role], pal);
      });
    });

    // Ganancia detalhada com contorno
    const registerGreed = (kind, palette) => {
      const key = 'greed_' + kind;
      const frames = makeWalkFrames(GREED_GRIDS[kind]);
      registerSprite(key, frames.idle, palette, true);
      registerSprite(key + '_walk1', frames.walk1, palette, true);
      registerSprite(key + '_walk2', frames.walk2, palette, true);
    };
    registerGreed('greedling', {
      P: '#9333ea', p: '#581c87', W: '#f0abfc',
    });
    registerGreed('masked', {
      P: '#6b21a8', p: '#3b0764', W: '#f8fafc', w: '#a8a2b7', R: '#ef4444',
    });
    registerGreed('breeder', {
      P: '#581c87', p: '#2e1065', W: '#fb7185',
    });

    // Cavalo (idle + galope) e animais
    const horsePal = { H: '#92400e', C: '#451a03', T: '#facc15', W: '#fef08a', B: '#1c1917' };
    registerSprite('horse_idle', HORSE_IDLE, horsePal, true);
    registerSprite('horse_gallop', HORSE_GALLOP, horsePal, true);

    const rabbitPal = { W: '#f5f5f4', w: '#d6d3d1', E: '#ef4444' };
    const deerPal = { H: '#b45309', h: '#78350f', w: '#fde68a', T: '#d6d3d1', W: '#1c1917', B: '#451a03' };
    registerSprite('rabbit', RABBIT_ROWS, rabbitPal, true);
    registerSprite('deer', DEER_ROWS, deerPal, true);

    // Animais tematicos por reino
    const WOLF_ROWS = [
      '.........W.W....',
      '.........WWwW...',
      '...WWWWWWWWEWW..',
      '..WWWWWWwWWwwwW.',
      'WWwwWWwwwwww....',
      'W..wwwWWwwww....',
      '...ww...Ww......',
      '..BB....BB......',
    ];
    const BOAR_ROWS = [
      '.....HHHHHH......',
      '...HHHHHHHHHH....',
      '.hHHhHHHHHHHhH...',
      'hhHHHHHHHHHhHhHH.',
      '.hHHHHhHHHHWhhHT.',
      '..hhhhhhhhhhhh...',
      '..hhh......hhh...',
      '..BB.......BB....',
    ];
    const RAM_ROWS = [
      '.........TTT...',
      '.......TTHHTT..',
      '...WWWWWHHEHHT.',
      '..WWwWWWwHHHHT.',
      '.WWWWWWwWwHHH..',
      '..wwwwWwww.....',
      '...wB...wB.....',
      '...BB...BB.....',
    ];
    const BEAR_ROWS = [
      '............HH.HH..',
      '....HHHHHHHHHHhHH..',
      '..HHHHHHHHHHHHhHHH.',
      '.hHHHHhHHHHHHHHEHH.',
      '.hHHHHHHHhHHHhHHHh.',
      '..hhhhhhHHhhhhhhHh.',
      '..hHH.....HHh......',
      '..BBB.....BBB......',
    ];
    const PHOENIX_ROWS = [
      '..TTT...TTT..',
      '.TTYR...RYTT.',
      '..TYRRYRRYT..',
      '...RRRYRREY..',
      '....RrRRRY...',
      '...TTrRrR....',
      '..TYT.R.T....',
    ];
    const DRAGON_ROWS = [
      '.....WW..WW.......',
      '....WwWWWWwW......',
      '...WwwWGGWwwW.GG..',
      '..WWwWgGGGwWWGGEG.',
      '.GGGgGGGGGGgGGGGGT',
      'GggggGGGGggGGGGgg.',
      '..Gg.gGGggggGg....',
      '.....gg...gg......',
      '.....BB...BB......',
    ];

    registerSprite('animal_arqueiro_small', RABBIT_ROWS, rabbitPal, true);
    registerSprite('animal_arqueiro_large', DEER_ROWS, deerPal, true);
    registerSprite('animal_guerreiro_small', WOLF_ROWS, { W: '#8c939e', w: '#525a6b', E: '#ddae5c', B: '#34313d' }, true);
    registerSprite('animal_guerreiro_large', BOAR_ROWS, { H: '#796457', h: '#493c36', W: '#e2d2aa', T: '#a37d71', B: '#292027' }, true);
    registerSprite('animal_tank_small', RAM_ROWS, { W: '#d4c9b6', w: '#a49589', H: '#796058', T: '#a88761', E: '#24232e', B: '#494653' }, true);
    registerSprite('animal_tank_large', BEAR_ROWS, { H: '#625d72', h: '#3d384b', E: '#b29368', B: '#262533' }, true);
    registerSprite('animal_mago_small', PHOENIX_ROWS, { R: '#c55e47', r: '#7f3948', T: '#e6bd75', E: '#fff1ce', Y: '#e18c53' }, true);
    registerSprite('animal_mago_large', DRAGON_ROWS, { G: '#81509f', g: '#503462', W: '#af7abd', w: '#744e93', E: '#f3d67c', T: '#d88779', B: '#372642' }, true);

    // BOSS TESTE: Personagem careca com farda verde militar
    const BOSS_IDLE = [
      '.......WWWWSS.........',
      '......WWSSSSSSs.......',
      '.....WSSSSSSSSss......',
      '.....SSSSSSSsSss......',
      '.....SSBBSSBBSSs......',
      '.....SSESSESSSss......',
      '......SSSSSSSSs.......',
      '.......sBBBBss........',
      '....TTGGGGGGGGTT......',
      '...TLLGGGGGGGGLLT.....',
      '...GGGGTTGGTTGGGG.....',
      '..GGGGGGGGGGGGGGGG....',
      '..GGgGGGGGGGGGGgGG.RR.',
      '..GGgGGBBTTBBGGgGG.FF.',
      '..SS.GGGGGGGGGG.SS.PP.',
      '.....GGGGGGGGGG....PP.',
      '.....GGGGggGGGG.......',
      '.....GGGGggGGGG.......',
      '.....GGGg..gGGG.......',
      '.....GGGg..gGGG.......',
      '.....GGG....GGG.......',
      '.....BBB....BBB.......',
      '....BBBB....BBBB......',
      '....BBBB....BBBB......',
    ];
    const BOSS_WALK = BOSS_IDLE.slice();
    BOSS_WALK[21] = '....BBB......BBB......';
    BOSS_WALK[22] = '...BBBB.......BBBB....';
    BOSS_WALK[23] = '...BBBB.......BBBB....';

    const BOSS_THROW = [
      '.......WWWWSS.........',
      '......WWSSSSSSs.......',
      '.....WSSSSSSSSss......',
      '.....SSSSSSSsSss......',
      '.....SSBBSSBBSSs......',
      '.....SSESSESSSss......',
      '......SSSSSSSSs.......',
      '.......sBBBBss........',
      '....TTGGGGGGGGTT......',
      '...TLLGGGGGGGGLLT.....',
      '...GGGGTTGGTTGGGG.....',
      '..GGGGGGGGGGGGGGGGGGG.',
      '..GGgGGGGGGGGGGgGGGGSS',
      '..GGgGGBBTTBBGGgGG....',
      '..SS.GGGGGGGGGG.......',
      '.....GGGGGGGGGG.......',
      '.....GGGGggGGGG.......',
      '.....GGGGggGGGG.......',
      '.....GGGg..gGGG.......',
      '.....GGGg..gGGG.......',
      '.....GGG....GGG.......',
      '.....BBB....BBB.......',
      '....BBBB....BBBB......',
      '....BBBB....BBBB......',
    ];
    const bossPal = {
      W: '#fff4e6', S: '#eab693', s: '#c48964', E: '#09090b',
      B: '#18181b', G: '#2f6b36', g: '#1c4521', L: '#4d9654',
      T: '#facc15', R: '#ef4444', F: '#fde2e4', P: '#ec4899',
    };
    registerSprite('boss_careca_idle', BOSS_IDLE, bossPal, true);
    registerSprite('boss_careca_walk', BOSS_WALK, bossPal, true);
    registerSprite('boss_careca_walk1', BOSS_WALK, bossPal, true);
    registerSprite('boss_careca_walk2', makeWalkFrames(BOSS_IDLE).walk2, bossPal, true);
    registerSprite('boss_careca_throw', BOSS_THROW, bossPal, true);

    // Boneca arremessada pelo Boss Teste
    const DOLL_ROWS = [
      '...RRRR...',
      '..YYYYYY..',
      '.YYFFFFYY.',
      '.YFEEFFEE.',
      '.YFCFFCFY.',
      '..FFFFFF..',
      '.WWPPPPWW.',
      'SSPPPPPPSS',
      '..PPPPPP..',
      '..WWWWWW..',
      '..FF..FF..',
      '..BB..BB..',
    ];
    registerSprite('doll', DOLL_ROWS, {
      R: '#ef4444', Y: '#fde047', F: '#fce7f3', E: '#18181b',
      C: '#fb7185', P: '#ec4899', W: '#ffffff', S: '#fbcfe8', B: '#831843',
    }, true);

    // Passaros do ceu
    registerSprite('bird1', [
      'W.....W',
      '.WW.WW.',
      '...W...',
    ], { W: '#1e293b' }, false);
    registerSprite('bird2', [
      '...W...',
      '.WW.WW.',
      'W.....W',
    ], { W: '#1e293b' }, false);
  }

  function draw(ctx, key, x, y, facing, scale, bobY, readable = false) {
    const nomad = /^nomad_([^_]+)_(\w+)$/.exec(key);
    if (nomad) {
      drawNomad(ctx, nomad[1], nomad[2], x, y, facing, scale || 1, bobY || 0, readable);
      return;
    }
    if (drawIllustratedSprite(ctx, key, x, y, facing, scale || 1, bobY || 0)) return;
    init();
    // Fallback para hero_* se chamado sem sufixo
    const fallbackKey = key.startsWith('boss_careca_') || key.startsWith('boss_tank_') || key.startsWith('boss_isaac_')
      ? 'boss_careca_idle' : key.replace(/_walk[12]$/, '');
    const spr = cache[key] || cache[key + '_idle'] || cache[fallbackKey];
    if (!spr) return;
    const s = scale || 1;
    const img = facing < 0 ? spr.left : spr.right;
    const dx = Math.round(x - (spr.w * s) / 2);
    const dy = Math.round(y - spr.h * s + (bobY || 0));
    ctx.drawImage(img, dx, dy, spr.w * s, spr.h * s);
  }

  function getSize(key) {
    init();
    return cache[key] || cache[key + '_idle'] || { w: 20, h: 22 };
  }

  function drawNpcPortrait(ctx, role, centerX, y, size) {
    const [image, sx, sy, sw, sh] = npcPortraits[role];
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (image.naturalWidth) {
      const width = Math.round(size * sw / sh);
      ctx.drawImage(image, sx, sy, sw, sh, centerX - Math.floor(width / 2), y, width, size);
    } else {
      const sprite = getSize('villager_' + role + '_idle');
      if (sprite.right) {
        const height = Math.ceil(sprite.right.height * 0.42);
        const width = Math.ceil(sprite.right.width * 0.72);
        ctx.drawImage(sprite.right, Math.floor((sprite.right.width - width) / 2), 0, width, height,
          centerX - Math.floor(size / 2), y, size, size);
      }
    }
    ctx.restore();
  }

  function drawCoin(ctx, x, y, size, phase = 0) {
    const spin = Math.cos(phase);
    const width = Math.max(2, Math.round(size * Math.abs(spin)));
    const left = Math.round(x - width / 2);
    const top = Math.round(y - size / 2);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (coinArt.naturalWidth && width > Math.max(2, size * 0.24)) {
      ctx.drawImage(coinArt, left, top, width, size);
      if (phase !== 0 && spin > 0.91) {
        ctx.fillStyle = '#fff1ad';
        ctx.fillRect(left + Math.round(width * 0.26), top + Math.round(size * 0.23), 1, Math.max(1, Math.round(size * 0.14)));
      }
    } else {
      ctx.fillStyle = '#3a2113';
      ctx.fillRect(left, top + 1, width, size - 2);
      ctx.fillStyle = '#e8ab35';
      ctx.fillRect(left + 1, top + 2, Math.max(1, width - 2), size - 4);
      ctx.fillStyle = '#ffe28b';
      ctx.fillRect(left + 1, top + 2, 1, Math.floor(size / 2));
    }
    ctx.restore();
  }

  return { init, draw, getSize, walkFrame, hasHeroArt, hasKaelArt, drawNpcPortrait, drawCoin };
})();
