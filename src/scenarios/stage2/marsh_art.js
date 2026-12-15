(function () {
  K8.Scenarios.createSwampArt = function (config, { marshTrail, marshShore, riverProps, drawShoreRipples }) {
    function ditchFloorY(ground) {
      return ground + 32;
    }

    const integratedDitch = new Image();
    integratedDitch.src = 'src/scenarios/stage2/assets/integrated-ditch.png';
    const ditchShoulder = 39;
    const islandArt = new Image();
    islandArt.src = 'src/scenarios/stage2/assets/root-island-formations.png';
    const hasRockIslandArt = () => islandArt.naturalWidth > 0;
    let texturedIslandArt;
    let trailJoinArt;
    const collapseArt = new Image();
    collapseArt.src = 'src/scenarios/stage2/assets/hidden-pit-animation.png';
    let collapseFrames;

    function drawHiddenPits(ctx, pits, camera, ground) {
      if (!collapseArt.naturalWidth) return;
      const frameWidth = 248;
      const frameHeight = 110;
      for (const pit of pits) {
        const left = Math.round(pit.left - camera);
        const width = pit.right - pit.left;
        if (pit.elapsed === null || left > K8.CONFIG.WIDTH || left + width < 0) continue;
        if (!collapseFrames) {
          collapseFrames = Array.from({ length: 9 }, (_, index) => {
            const frame = document.createElement('canvas');
            frame.width = frameWidth;
            frame.height = frameHeight;
            const paint = frame.getContext('2d');
            paint.drawImage(collapseArt, (index % 3) * frameWidth, Math.floor(index / 3) * frameHeight,
              frameWidth, frameHeight, 0, 0, frameWidth, frameHeight);
            const edge = paint.createLinearGradient(0, 0, frameWidth, 0);
            edge.addColorStop(0, 'transparent');
            edge.addColorStop(0.085, '#000');
            edge.addColorStop(0.915, '#000');
            edge.addColorStop(1, 'transparent');
            paint.globalCompositeOperation = 'destination-in';
            paint.fillStyle = edge;
            paint.fillRect(0, 0, frameWidth, frameHeight);
            return frame;
          });
        }
        const progress = Math.min(1, pit.elapsed / pit.openingTime);
        const index = Math.min(8, Math.floor(progress * 9));
        const open = progress === 1;
        const y = ground - (open ? 2 : 0);
        const cropTop = open ? 12 : 0;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(collapseFrames[index], 0, cropTop, frameWidth, frameHeight - cropTop,
          left - 12, y, width + 24, Math.min(65, (width + 24) * 0.5));
        ctx.restore();
      }
    }

    function getTexturedIslandArt() {
      if (texturedIslandArt) return texturedIslandArt;

      const art = document.createElement('canvas');
      art.width = islandArt.naturalWidth;
      art.height = islandArt.naturalHeight;
      const paint = art.getContext('2d');
      paint.filter = 'saturate(0.73) brightness(0.90) sepia(0.07)';
      paint.drawImage(islandArt, 0, 0);
      paint.filter = 'none';

      const terrain = document.createElement('canvas');
      terrain.width = art.width;
      terrain.height = art.height;
      const detail = terrain.getContext('2d');
      detail.imageSmoothingEnabled = false;
      const [trailX, trailY, trailWidth] = config.shoreline.trailRect;
      const trailTop = 519;
      const textureWidth = 1410;
      const textureDepth = 210;
      for (let x = 0; x < terrain.width; x += textureWidth) {
        detail.drawImage(marshTrail, trailX, trailY, trailWidth, 265,
          x, trailTop, textureWidth, textureDepth);
      }
      const blend = detail.createLinearGradient(0, trailTop, 0, trailTop + textureDepth);
      blend.addColorStop(0, 'transparent');
      blend.addColorStop(0.045, 'rgba(0,0,0,0.91)');
      blend.addColorStop(0.18, 'rgba(0,0,0,0.80)');
      blend.addColorStop(0.37, 'rgba(0,0,0,0.35)');
      blend.addColorStop(0.62, 'rgba(0,0,0,0.14)');
      blend.addColorStop(1, 'transparent');
      detail.globalCompositeOperation = 'destination-in';
      detail.fillStyle = blend;
      detail.fillRect(0, trailTop, terrain.width, textureDepth);
      paint.globalCompositeOperation = 'source-atop';
      paint.drawImage(terrain, 0, 0);

      texturedIslandArt = art;
      return art;
    }

    function drawRockIslands(ctx, camera, ground, tick) {
      const art = getTexturedIslandArt();
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (const [index, island] of config.rockIslands.entries()) {
        const [sx, sy, sw, sh] = island.rect;
        const { scale } = island;
        const x = Math.round(island.artX - camera);
        const y = Math.round(ground - 520 * scale);
        const width = Math.round(sw * scale);
        const height = Math.round(sh * scale);
        if (x + width < 0 || x > K8.CONFIG.WIDTH) continue;
        drawShoreRipples(ctx, x + width * 0.5, y + height - 2, width * 0.82, tick, index);
        if (!island.joinsTrail) {
          ctx.drawImage(art, sx, sy, sw, sh, x, y, width, height);
          continue;
        }
        if (!trailJoinArt) {
          trailJoinArt = document.createElement('canvas');
          trailJoinArt.width = sw;
          trailJoinArt.height = sh;
          const join = trailJoinArt.getContext('2d');
          join.drawImage(art, sx, sy, sw, sh, 0, 0, sw, sh);
          const fade = join.createLinearGradient(sw - 50, 0, sw, 0);
          fade.addColorStop(0, '#000');
          fade.addColorStop(1, 'transparent');
          join.globalCompositeOperation = 'destination-in';
          join.fillStyle = fade;
          join.fillRect(0, 0, sw, sh);
        }
        ctx.drawImage(trailJoinArt, x, y, width, height);
      }
      ctx.restore();
    }

    function drawIntegratedDitch(ctx, left, right, top, bottom) {
      const width = right - left + ditchShoulder * 2;
      const cropTop = 226;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(integratedDitch, 0, cropTop, integratedDitch.naturalWidth,
        integratedDitch.naturalHeight - cropTop,
        left - ditchShoulder, top, width, bottom - top + 1);
      ctx.restore();
    }

    function openIntegratedDitch(ctx, left, right, height) {
      const outerLeft = left - ditchShoulder;
      const outerRight = right + ditchShoulder;
      const width = outerRight - outerLeft;
      const ramp = ctx.createLinearGradient(outerLeft, 0, outerRight, 0);
      const shoulder = (ditchShoulder - 4) / width;
      ramp.addColorStop(0, 'transparent');
      ramp.addColorStop(shoulder, '#000');
      ramp.addColorStop(1 - shoulder, '#000');
      ramp.addColorStop(1, 'transparent');
      ctx.fillStyle = ramp;
      ctx.fillRect(outerLeft, 0, width, height);
    }

    const ditchBedSprites = new Map();

    function drawDitchBed(ctx, left, right, ground, bottom) {
      const skirt = 42;
      const top = ditchFloorY(ground) - 12;
      const width = right - left + skirt * 2;
      const height = bottom - top;
      const key = [width, height].join(':');
      let bed = ditchBedSprites.get(key);
      if (!bed) {
        const scale = 3;
        bed = document.createElement('canvas');
        bed.width = width * scale;
        bed.height = height * scale;
        const brush = bed.getContext('2d');
        brush.scale(scale, scale);
        brush.imageSmoothingQuality = 'medium';

        // Match the scale of the roots on the banks and carry the soil beneath them.
        const [sx, sy, sw, sh] = config.shoreline.trailRect;
        const bankHeight = bottom - ground + 2;
        const tileHeight = bankHeight * 0.88;
        const tileWidth = Math.round(tileHeight * sw / sh);
        for (let x = -27; x < width; x += tileWidth) {
          brush.drawImage(marshTrail, sx, sy, sw, sh, x, 0, tileWidth, tileHeight);
        }
        brush.globalCompositeOperation = 'source-atop';
        const shade = brush.createLinearGradient(0, 0, 0, height);
        shade.addColorStop(0, 'rgba(30,25,24,0.50)');
        shade.addColorStop(0.36, 'rgba(34,27,24,0.24)');
        shade.addColorStop(1, 'rgba(29,22,22,0.25)');
        brush.fillStyle = shade;
        brush.fillRect(0, 0, width, height);

        // Hide the join behind an irregular earth lip with feathered ends.
        const alpha = document.createElement('canvas');
        alpha.width = width;
        alpha.height = height;
        const mask = alpha.getContext('2d');
        const pixels = mask.createImageData(width, height);
        for (let x = 0; x < width; x++) {
          const lip = 5 + Math.sin(x * 0.085) * 2.6 + Math.sin(x * 0.38) * 1.4;
          const side = Math.min(1, x / skirt, (width - 1 - x) / skirt);
          for (let y = 0; y < height; y++) {
            const grain = Math.sin(x * 0.57 + y * 1.2) * Math.cos(x * 0.24 - y * 0.81);
            const t = Math.min(1, Math.max(0, (y - lip + grain * 2) / 12));
            pixels.data[(y * width + x) * 4 + 3] = Math.round(255 * side * t * t * (3 - 2 * t));
          }
        }
        mask.putImageData(pixels, 0, 0);
        brush.globalCompositeOperation = 'destination-in';
        brush.drawImage(alpha, 0, 0);
        ditchBedSprites.set(key, bed);
      }
      ctx.drawImage(bed, left - skirt, top, width, height);
    }

    const bankTransitionArt = new Image();
    bankTransitionArt.src = 'src/scenarios/stage2/assets/bank-transitions.png';
    const transitionRects = {
      river: [44,315,667,113],
      ditch: [758,315,663,118],
      rock: [1476,315,671,118],
    };
    const transitionCaps = new Map();

    function transitionCap(type) {
      if (transitionCaps.has(type)) return transitionCaps.get(type);
      const [sx,sy,width,height] = transitionRects[type];
      const canvas=document.createElement('canvas');
      canvas.width=width;
      canvas.height=height;
      const brush=canvas.getContext('2d');
      brush.drawImage(bankTransitionArt,sx,sy,width,height,0,0,width,height);
      brush.globalCompositeOperation='destination-in';
      const overlap=brush.createLinearGradient(0,0,width*0.59,0);
      overlap.addColorStop(0,'transparent');
      overlap.addColorStop(1,'white');
      brush.fillStyle=overlap;
      brush.fillRect(0,0,width,height);
      const base=brush.createLinearGradient(0,height*0.58,0,height);
      base.addColorStop(0,'white');
      base.addColorStop(1,'transparent');
      brush.fillStyle=base;
      brush.fillRect(0,0,width,height);
      transitionCaps.set(type,canvas);
      return canvas;
    }

    const transitionPalettes = {
      river: ['rgba(45,46,37,0.38)', '#67584a', '#a39170'],
      ditch: ['rgba(47,28,24,0.38)', '#67402e', '#ab7652'],
      rock: ['rgba(47,44,39,0.38)', '#61584b', '#9a8a71'],
    };

    function drawBankApproach(ctx, lip, direction, width, ground, type, seed) {
      const [shade, stone, fleck] = transitionPalettes[type];
      const depth = type === 'river' ? 32 : 40;
      ctx.save();
      ctx.translate(lip, ground - 2);
      ctx.scale(direction, 1);

      // Fade the exposed slope into the regular soil in both directions.
      ctx.save();
      ctx.scale(width, depth);
      const ramp = ctx.createRadialGradient(0.035, 0.06, 0, 0.035, 0.06, 1);
      ramp.addColorStop(0, shade);
      ramp.addColorStop(0.32, shade);
      ramp.addColorStop(1, 'transparent');
      ctx.fillStyle = ramp;
      ctx.fillRect(-1, 0, 1.36, 1.06);
      ctx.restore();

      // Keep the sprite at its natural proportions and spread smaller details inland.
      if (bankTransitionArt.naturalWidth) {
        const cap = transitionCap(type);
        const capWidth = Math.min(width, type === 'rock' ? 58 : 67);
        const capHeight = Math.round(capWidth * cap.height / cap.width);
        ctx.drawImage(cap, 4 - capWidth, 0, capWidth, capHeight);
      }
      const opacity = ctx.globalAlpha;
      for (let distance = 5; distance < width; distance += 4) {
        const noise = Math.sin(seed + distance * 42.79) * 43758.5453;
        const random = noise - Math.floor(noise);
        const near = 1 - distance / width;
        if (random > near * 0.66) continue;
        const x = -distance;
        const y = 1 + Math.floor((random * 113 % 1) * (3 + near * 8));
        const size = 1 + Math.floor(near * 3);
        ctx.globalAlpha = opacity * (0.35 + near * 0.37);
        ctx.fillStyle = stone;
        ctx.fillRect(x, y, size + 1, 2);
        ctx.fillStyle = fleck;
        ctx.fillRect(x, y, size, 1);
      }
      ctx.restore();
    }

    const shoreMaskCache = new Map();
    const marshSoilLayer = document.createElement('canvas');

    function bankBlendMask(height, side, profile) {
      const key = [height, side, profile].join(":");
      if (shoreMaskCache.has(key)) return shoreMaskCache.get(key);
      const mask = document.createElement('canvas');
      mask.width = 90;
      mask.height = height;
      const brush = mask.getContext('2d');
      const pixels = brush.createImageData(mask.width, height);
      for (let y = 0; y < height; y++) {
        const depth = y / Math.max(1, height - 1);
        const underwater = Math.min(1, Math.max(0, (y - 3) / 18));
        let bankSlope = Math.min(13, y * 0.58) + depth * (side === 1 ? 19 : 22);
        if (profile) {
          const stops = [0, 8, 17, 30, 50, height - 1];
          const segment = stops.findIndex((stop, index) => index > 0 && y <= stop);
          const t = (y - stops[segment - 1]) / (stops[segment] - stops[segment - 1]);
          bankSlope = profile[segment - 1] * (1 - t) + profile[segment] * t;
        }
        const irregularity = Math.sin(y * 0.33 + side) * 2.4 + Math.sin(y * 0.13) * 3.1;
        const radius = 0.5 + underwater * (8 + 14 * depth);
        const center = Math.min(86 - radius, 62 - bankSlope + irregularity * underwater);
        for (let x = 0; x < mask.width; x++) {
          const mottling = Math.sin(x * 0.79 + y * 0.34) * Math.cos(y * 0.77 - x * 0.31);
          const blend = (x - center + radius + mottling * 4 * underwater) / (radius * 2);
          const t = Math.min(1, Math.max(0, blend));
          pixels.data[(y * mask.width + x) * 4 + 3] = Math.round(255 * t * t * (3 - 2 * t));
        }
      }
      brush.putImageData(pixels, 0, 0);
      shoreMaskCache.set(key, mask);
      return mask;
    }

    function eraseMarshGap(ctx, left, right, height, gap) {
      const ditch = [0, 3, 9, 16, 21, 25];
      const leftSlope = gap.rockPit ? [0, ...gap.rockPit.left.slope.map(value => -value)] : gap.ditch ? ditch : null;
      const rightSlope = gap.rockPit ? [0, ...gap.rockPit.right.slope.map(value => -value)] : gap.ditch ? ditch : null;
      const leftMask = bankBlendMask(height, 1, leftSlope);
      const rightMask = bankBlendMask(height, -1, rightSlope);
      const maskOrigin = 62;
      const overlap = leftMask.width - maskOrigin;
      ctx.drawImage(leftMask, left - maskOrigin, 0);
      ctx.save();
      ctx.translate(right + maskOrigin, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(rightMask, 0, 0);
      ctx.restore();
      if (right - left > overlap * 2) {
        ctx.fillRect(left + overlap, 0, right - left - overlap * 2, height);
      }
    }

    const marshPlants = new Image();
    marshPlants.src = 'src/scenarios/stage2/assets/marsh-plants.png';
    const plantSprites = {
      grass: [139, 263, 287, 154],
      fern: [611, 205, 305, 215],
      reeds: [1127, 131, 259, 288],
      moss: [87, 771, 355, 111],
      flowers: [604, 707, 304, 173],
      thicket: [1041, 609, 423, 271],
    };

    function placeMarshPlant(ctx, key, x, foot, size, direction) {
      const [sx, sy, sw, sh] = plantSprites[key];
      const height = Math.max(3, Math.round(size * sh / sw));
      ctx.save();
      ctx.translate(Math.round(x), Math.round(foot));
      ctx.scale(direction, 1);
      ctx.drawImage(marshPlants, sx, sy, sw, sh, -Math.round(size / 2), -height, size, height);
      ctx.restore();
    }

    function drawMarshPlantsAtBase(ctx, x, ground, halfWidth, size) {
      if (!marshPlants.naturalWidth || x < -80 || x > K8.CONFIG.WIDTH + 80) return;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      placeMarshPlant(ctx, 'fern', x - halfWidth - 6, ground + 2, size + 3, -1);
      placeMarshPlant(ctx, 'grass', x - halfWidth, ground + 1, size, -1);
      placeMarshPlant(ctx, 'moss', x - Math.round(halfWidth * 0.6), ground + 4, size + 3, 1);
      placeMarshPlant(ctx, 'moss', x + Math.round(halfWidth * 0.74), ground + 3, size, -1);
      placeMarshPlant(ctx, 'grass', x + halfWidth + 6, ground + 2, size, 1);
      ctx.restore();
    }

    const swampTrees = new Image();
    swampTrees.src = 'src/scenarios/stage2/assets/swamp-trees.png';
    const swampTreeVariants = [
      {rect: [27, 104, 736, 578], anchor: 0.30},
      {rect: [808, 8, 549, 673], anchor: 0.44},
      {rect: [1416, 99, 729, 582], anchor: 0.43},
    ];
    function drawSwampGroves(ctx, camera, ground) {
      if (!swampTrees.naturalWidth || !config.groves) return;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      for (const {x, variant, height, flip} of config.groves) {
        const screenX = x - camera;
        const {rect, anchor} = swampTreeVariants[variant];
        const width = Math.round(height * rect[2] / rect[3]);
        if (screenX < -width || screenX > K8.CONFIG.WIDTH + width) continue;
        ctx.save();
        ctx.translate(Math.round(screenX), ground + 4);
        ctx.scale(flip ? -1 : 1, 1);
        ctx.drawImage(swampTrees, ...rect, -Math.round(width * anchor), -height, width, height);
        ctx.restore();
        drawMarshPlantsAtBase(ctx, screenX, ground, Math.round(width * 0.11), 21);
      }
      ctx.restore();
    }

    function drawMarshPlants(ctx, camera, ground, openPits) {
      const viewWidth = K8.CONFIG.WIDTH;
      const spacing = 13;
      const foliage = ['grass', 'fern', 'grass', 'thicket', 'fern', 'flowers', 'thicket'];
      const props = [
        ...config.checkpoints.map(item => ({ x: item.x, clear: 13 })),
        ...config.gates.flatMap(item => [{ x: item.x, clear: item.width / 2 + 5 },
          ...item.levers.map(lever => ({ x: lever.x, clear: 12 }))]),
      ];
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      for (let index = Math.max(0, Math.floor((camera - 40) / spacing));
        index * spacing < Math.min(config.worldWidth, camera + viewWidth + 40); index++) {
        const noise = (Math.imul(index ^ 0x63, 2654435761) >>> 0);
        const x = index * spacing + 2 + (noise >>> 7) % 9;
        if (x >= config.worldWidth) continue;
        if (config.gaps.some(gap => x > gap.left - 35 && x < gap.right + 35)) continue;
        if (hasRockIslandArt() && config.rockIslands.some(island => x >= island.left && x < island.right)) continue;
        if (openPits.some(pit => x > pit.left - 12 && x < pit.right + 12)) continue;

        let room = 1;
        for (const { x: prop, clear } of props) {
          room = Math.min(room, (Math.abs(prop - x) - clear) / 58);
        }
        for (const hazard of config.hazards) {
          const distance = Math.max(hazard.left - x, x - hazard.right);
          room = Math.min(room, (distance - 6) / 44);
        }
        if (room < 0) continue;

        const growth = room * room * (3 - 2 * room);
        const key = room < 0.31 ? 'grass' : foliage[(noise >>> 11) % foliage.length];
        const size = Math.round(13 + growth * (26 + (noise >>> 18) % 17));
        const foot = ground + 2 + noise % 2;
        const direction = noise & 8 ? 1 : -1;
        if (room > 0.17 && (index + (noise & 3)) % 4 !== 0) {
          placeMarshPlant(ctx, key, x - camera, foot, size, direction);
        }
        const mossSize = Math.round(13 + growth * (11 + noise % 14));
        placeMarshPlant(ctx, 'moss', x - camera + direction * 3, foot, mossSize, -direction);
        if (room > 0.5 && noise % 9 < 3) {
          placeMarshPlant(ctx, 'grass', x - camera - direction * 8, foot + 1, 21 + noise % 8, direction);
        }
      }
      for (const [index, gap] of config.gaps.entries()) {
        if (gap.right < camera - 58 || gap.left > camera + viewWidth + 58) continue;
        if (gap.rockPit && hasRockIslandArt()) continue;
        for (const [lip, direction] of [[gap.left, 1], [gap.right, -1]]) {
          const x = lip - camera;
          const variant = gap.ditch || gap.rockPit ? 'fern' : index % 2 ? 'reeds' : 'thicket';
          placeMarshPlant(ctx, variant, x - direction * 40, ground + 3, variant === 'reeds' ? 33 : 49, direction);
          placeMarshPlant(ctx, 'grass', x - direction * 25, ground + 3, 25, -direction);
          placeMarshPlant(ctx, 'moss', x - direction * 13, ground + 4, 22, -direction);
          if (gap.integratedDitch) {
            placeMarshPlant(ctx, 'moss', x + direction * 20, ground + 20, 21, direction);
          }
        }
      }
      ctx.restore();
    }

    function drawMarshGround(ctx, camera, ground, tick, route) {
      const viewWidth = K8.CONFIG.WIDTH;
      const top = ground - 2;
      const bottom = K8.CONFIG.HEIGHT + 2;
      const tileHeight = bottom - top;
      const bankWidth = 48;
      const rockIslands = hasRockIslandArt() ? config.rockIslands : [];
      const screen = x => Math.round(x - camera);
      const [trailX, trailY, trailWidth, trailHeight] = config.shoreline.trailRect;
      const tileWidth = Math.round(tileHeight * trailWidth / trailHeight);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';

      for (const gap of config.gaps) {
        if (!gap.rockPit && !gap.ditch) continue;
        if (gap.rockPit && rockIslands.length) continue;
        const left = screen(gap.left);
        const right = screen(gap.right);
        if (right < -62 || left > viewWidth + 62) continue;
        const shade = ctx.createLinearGradient(0, ground, 0, bottom);
        shade.addColorStop(0, 'transparent');
        shade.addColorStop(0.53, gap.ditch ? 'rgba(36,28,26,0.9)' : 'rgba(13,26,40,0.78)');
        shade.addColorStop(1, gap.ditch ? '#281e1a' : '#121a28');
        ctx.fillStyle = shade;
        ctx.fillRect(left - 62, ground, right - left + 124, bottom - ground);
        if (gap.integratedDitch && integratedDitch.naturalWidth) {
          drawIntegratedDitch(ctx, left, right, top, bottom);
        } else if (gap.ditch) {
          drawDitchBed(ctx, left, right, ground, bottom);
        }
      }

      const transform = ctx.getTransform();
      const rasterWidth = Math.ceil(viewWidth * Math.max(1, Math.abs(transform.a)));
      const rasterHeight = Math.ceil(tileHeight * Math.max(1, Math.abs(transform.d)));
      if (marshSoilLayer.width !== rasterWidth || marshSoilLayer.height !== rasterHeight) {
        marshSoilLayer.width = rasterWidth;
        marshSoilLayer.height = rasterHeight;
      }
      const soil = marshSoilLayer.getContext('2d');
      soil.resetTransform();
      soil.clearRect(0, 0, rasterWidth, rasterHeight);
      soil.scale(rasterWidth / viewWidth, rasterHeight / tileHeight);
      soil.imageSmoothingEnabled = true;
      soil.imageSmoothingQuality = 'medium';
      soil.save();
      soil.translate(0, -top);
      for (let tile = Math.floor(camera / tileWidth); screen(tile * tileWidth) < viewWidth; tile++) {
        const x = screen(tile * tileWidth);
        const direction = tile % 2 === 0 ? 1 : -1;
        soil.save();
        soil.translate(x + (direction < 0 ? tileWidth : 0), top);
        soil.scale(direction, 1);
        soil.drawImage(marshTrail, trailX, trailY, trailWidth, trailHeight, 0, 0, tileWidth, tileHeight);
        soil.restore();
      }
      for (const [index, gap] of config.gaps.entries()) {
        if (gap.rockPit && rockIslands.length) continue;
        const left = screen(gap.left);
        const right = screen(gap.right);
        const reach = gap.rockPit ? 144 : 168;
        if (right < -reach || left > viewWidth + reach) continue;
        const type = gap.rockPit ? 'rock' : gap.ditch ? 'ditch' : 'river';
        const previous = config.gaps[index - 1];
        const next = config.gaps[index + 1];
        const leftReach = previous ? Math.min(reach, Math.floor((gap.left - previous.right) / 2)) : reach;
        const rightReach = next ? Math.min(reach, Math.floor((next.left - gap.right) / 2)) : reach;
        if (leftReach > 0) drawBankApproach(soil, left, 1, leftReach, ground, type, gap.left);
        if (rightReach > 0) drawBankApproach(soil, right, -1, rightReach, ground, type, gap.right);
      }
      soil.restore();
      soil.save();
      soil.globalCompositeOperation = 'destination-out';
      soil.fillStyle = '#000';
      for (const gap of config.gaps) {
        const left = screen(gap.left);
        const right = screen(gap.right);
        if (right < -62 || left > viewWidth + 62) continue;
        if (gap.integratedDitch && integratedDitch.naturalWidth) {
          openIntegratedDitch(soil, left, right, tileHeight);
        } else {
          soil.fillStyle = '#000';
          eraseMarshGap(soil, left, right, tileHeight, gap);
        }
      }
      if (rockIslands.length) {
        const [first, , last] = rockIslands;
        const entryGap = config.gaps.find(gap => gap.rockPit && gap.right === first.left);
        // Erase the old soil from inside the approach gap, beneath the island's overhang.
        const left = screen(entryGap ? (entryGap.left + entryGap.right) / 2 : first.left);
        const right = screen(last.left);
        soil.fillRect(left, 0, right - left, tileHeight);
        const seamEnd = screen(last.right) - 8;
        const join = soil.createLinearGradient(right, 0, seamEnd, 0);
        join.addColorStop(0, '#000');
        join.addColorStop(0.65, '#000');
        join.addColorStop(1, 'transparent');
        soil.fillStyle = join;
        soil.fillRect(right, 0, seamEnd - right, tileHeight);
      }
      soil.restore();
      ctx.drawImage(marshSoilLayer, 0, top, viewWidth, tileHeight);
      if (rockIslands.length) drawRockIslands(ctx, camera, ground, tick);
      const hiddenPits = route?.hiddenPits ?? [];
      drawHiddenPits(ctx, hiddenPits, camera, ground);
      drawSwampGroves(ctx, camera, ground);
      const drawReeds = (x, y, width, direction) => {
        const height = Math.round(width * 0.68);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(direction, 1);
        ctx.drawImage(marshShore, ...config.shoreline.reeds,
          -Math.floor(width / 2), -height, width, height);
        ctx.restore();
      };

      for (const gap of config.gaps) {
        const left = screen(gap.left);
        const right = screen(gap.right);
        if (right < -bankWidth || left > viewWidth + bankWidth) continue;
        if (gap.rockPit) continue;
        for (const [lip, direction] of [[gap.left, 1], [gap.right, -1]]) {
          const edge = screen(lip);
          if (edge < -bankWidth || edge > viewWidth + bankWidth) continue;
          if (!gap.ditch && riverProps.stone?.image.naturalWidth) {
            ctx.save();
            ctx.translate(edge - direction * 7, ground + 6);
            ctx.scale(direction, 1);
            ctx.filter='brightness(0.78) saturate(0.83)';
            const {image,rect}=riverProps.stone;
            ctx.drawImage(image, ...rect, -9, 0, 13, 4);
            ctx.drawImage(image, ...rect, -4, 3, 10, 3);
            ctx.restore();
          }
          if (!marshPlants.naturalWidth) drawReeds(edge - direction * 15, ground + 2, 21, direction);
        }
      }
      if (marshPlants.naturalWidth) {
        drawMarshPlants(ctx, camera, ground, hiddenPits.filter(pit => pit.elapsed >= pit.openingTime));
      } else {
        const decorSpacing = 107;
        for (let index = Math.floor((camera - 40) / decorSpacing);
          index * decorSpacing < camera + viewWidth + 20; index++) {
          const x = index * decorSpacing + (index * 19) % 35;
          if (config.gaps.some(gap => x > gap.left - 30 && x < gap.right + 30)) continue;
          drawReeds(screen(x), ground + 2, index % 4 === 1 ? 25 : 15, index % 2 === 0 ? -1 : 1);
        }
      }
      for (const { x } of config.checkpoints) {
        if (screen(x) < -50 || screen(x) > viewWidth + 50) continue;
        drawReeds(screen(x - 24), ground + 3, 21, -1);
        drawReeds(screen(x + 23), ground + 3, 15, 1);
      }
      for (const { x } of config.gates) {
        if (screen(x) < -82 || screen(x) > viewWidth + 82) continue;
        drawReeds(screen(x - 47), ground + 4, 23, 1);
        drawReeds(screen(x + 49), ground + 4, 27, -1);
      }
      ctx.restore();
    }

    const ditchRocks = new Image();
    ditchRocks.src = 'src/scenarios/stage2/assets/ditch-rocks.png';
    const ditchFormations = [
      {rect: [25, 295, 657, 309], ledgeX: 0.37, ledgeY: 0.14, width: 78},
      {rect: [740, 108, 686, 492], ledgeX: 0.62, ledgeY: 0.085, width: 74},
      {rect: [1481, 254, 663, 351], ledgeX: 0.71, ledgeY: 0.14, width: 74},
    ];
    const ditchFormationSprites = new Map();

    function ditchFormationSprite(variant) {
      if (ditchFormationSprites.has(variant)) return ditchFormationSprites.get(variant);
      const [sx, sy, width, height] = ditchFormations[variant].rect;
      const sprite = document.createElement('canvas');
      sprite.width = width;
      sprite.height = height;
      const brush = sprite.getContext('2d');
      brush.drawImage(ditchRocks, sx, sy, width, height, 0, 0, width, height);
      brush.globalCompositeOperation = 'source-atop';
      const shade = brush.createLinearGradient(0, height * 0.30, 0, height);
      shade.addColorStop(0, 'transparent');
      shade.addColorStop(0.74, 'rgba(33,28,24,0.34)');
      shade.addColorStop(1, 'rgba(36,26,21,0.64)');
      brush.fillStyle = shade;
      brush.fillRect(0, 0, width, height);
      brush.globalCompositeOperation = 'destination-in';
      const burial = brush.createLinearGradient(0, height * 0.87, 0, height);
      burial.addColorStop(0, '#fff');
      burial.addColorStop(1, 'transparent');
      brush.fillStyle = burial;
      brush.fillRect(0, 0, width, height);
      ditchFormationSprites.set(variant, sprite);
      return sprite;
    }

    function drawMarshDitchStep(ctx, x, y, width, ground, variant) {
      if (!ditchRocks.naturalWidth) return false;
      const formation = ditchFormations[variant];
      const center = x + width / 2;
      const floor = ditchFloorY(ground);
      const height = Math.round((floor + 4 - y) / (1 - formation.ledgeY));
      const top = y - Math.round(height * formation.ledgeY);
      const left = Math.round(center - formation.width * formation.ledgeX);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';
      // A narrow contact shadow sits on the gravel directly under the buried base.
      const foot = left + formation.width * 0.49;
      const spread = formation.width * 0.46;
      ctx.save();
      ctx.translate(foot, floor + 1);
      ctx.scale(1, 0.17);
      const contact = ctx.createRadialGradient(0, 0, 0, 0, 0, spread);
      contact.addColorStop(0, 'rgba(23,20,17,0.48)');
      contact.addColorStop(0.57, 'rgba(23,20,17,0.28)');
      contact.addColorStop(1, 'transparent');
      ctx.fillStyle = contact;
      ctx.fillRect(-spread, -spread, spread * 2, spread * 2);
      ctx.restore();
      ctx.drawImage(ditchFormationSprite(variant), left, top, formation.width, height);
      ctx.restore();
      return true;
    }

    function drawRollingLog(ctx, left, top, width, roll, tick) {
      const image = riverProps.floating?.image;
      if (!image?.naturalWidth) return false;
      const height = 17;
      const end = width - 7;
      const angle = roll * 2.4;
      drawShoreRipples(ctx, left + width / 2, top + 15, width * 0.55, tick, 2);
      ctx.save();
      ctx.translate(Math.round(left), Math.round(top));
      ctx.imageSmoothingEnabled = false;
      ctx.beginPath();
      ctx.moveTo(2, 3);
      ctx.lineTo(7, 1);
      ctx.lineTo(18, 1);
      ctx.lineTo(21, 0);
      ctx.lineTo(37, 0);
      ctx.lineTo(40, 1);
      ctx.lineTo(end - 10, 1);
      ctx.lineTo(end, 0);
      ctx.lineTo(end + 4, 3);
      ctx.lineTo(width, 8);
      ctx.lineTo(end + 4, 14);
      ctx.lineTo(end, height);
      ctx.lineTo(end - 13, height - 1);
      ctx.lineTo(32, height);
      ctx.lineTo(24, height - 1);
      ctx.lineTo(9, height - 1);
      ctx.lineTo(4, height - 2);
      ctx.lineTo(1, 13);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#543722';
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.translate(0, height);
      ctx.rotate(-Math.PI / 2);
      const bark = 354 + Math.round((1 - Math.cos(angle)) * 91);
      ctx.drawImage(image, bark, 505, 238, 449, 0, 0, height, width);
      ctx.restore();
      const shade = ctx.createLinearGradient(0, 0, 0, height);
      shade.addColorStop(0, 'rgba(233,182,124,0.19)');
      shade.addColorStop(0.28, 'transparent');
      shade.addColorStop(0.64, 'rgba(27,29,25,0.12)');
      shade.addColorStop(1, 'rgba(16,31,35,0.62)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, width, height);
      const litBark = [
        [5, 4, 9], [14, 3, 5], [20, 5, 12], [34, 4, 7], [42, 7, 10],
        [52, 6, 6], [58, 9, 9], [9, 9, 8], [25, 12, 9], [47, 13, 7],
      ];
      const barkMotion = Math.cos(angle + 0.8) - Math.cos(0.8);
      for (const [x, baseY, length] of litBark) {
        const y = Math.round(baseY + barkMotion * (1 + x % 3));
        ctx.fillStyle = 'rgba(27,22,19,0.56)';
        ctx.fillRect(x + 1, y + 1, length, 1);
        ctx.fillStyle = 'rgba(174,127,77,0.42)';
        ctx.fillRect(x, y, length, 0.65);
        ctx.fillRect(x + length - 1, y + 0.6, 3, 0.65);
      }
      const mossY = 6 + Math.round(barkMotion * 2);
      for (const [x, y, length] of [[10, 0, 4], [12, -1, 7], [15, -2, 3], [18, 0, 6],
                                    [50, 4, 4], [54, 3, 6], [58, 2, 5], [61, 3, 4]]) {
        ctx.fillStyle = 'rgba(45,47,28,0.65)';
        ctx.fillRect(x, mossY + y + 1, length, 1);
        ctx.fillStyle = 'rgba(98,105,52,0.62)';
        ctx.fillRect(x + 1, mossY + y, length - 1, 1);
      }
      ctx.restore();
      ctx.strokeStyle = '#30241c';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(end, height / 2, 6.5, 8, 0, 0, 2 * Math.PI);
      ctx.fillStyle = '#543823';
      ctx.fill();
      ctx.clip();
      ctx.save();
      ctx.translate(end, height / 2);
      ctx.scale(0.75, 1);
      ctx.rotate(angle);
      ctx.drawImage(image, 377, 398, 398, 91, -9, -9, 18, 18);
      ctx.restore();
      const endShade = ctx.createLinearGradient(0, 0, 0, height);
      endShade.addColorStop(0, 'rgba(78,54,38,0.2)');
      endShade.addColorStop(0.6, 'rgba(64,40,25,0.32)');
      endShade.addColorStop(1, 'rgba(29,27,24,0.68)');
      ctx.fillStyle = endShade;
      ctx.fillRect(end - 7, 0, 14, height);
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = '#4b3423';
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      return true;
    }

    return { drawGround: drawMarshGround, drawPlantsAtBase: drawMarshPlantsAtBase, drawDitchStep: drawMarshDitchStep, drawRollingLog, hasRockIslandArt };
  };
})();
