(function () {
// Cenários do Bosque dos Balões e interiores da igreja e do circo.
window.K8 = window.K8 || {};
K8.Scenarios = K8.Scenarios || {};

K8.Scenarios.BalloonForestRender = (function () {
  const SCENE_WIDTH = 900;
  const EXTERIOR_SCENE_WIDTH = SCENE_WIDTH;
  const EXTERIOR_WIDTH = 5050;
  const CHURCH_EXTERIOR_X = 4765;
  const CHURCH_ENTRANCE_X = 4760;
  const INTERIOR_WIDTH = 1550;
  const CHURCH_INTERIOR_WIDTH = SCENE_WIDTH;
  const PANORAMA_CROSSFADE = 36;
  const FLOOR_DEPTH = 31;
  // Começa no topo contínuo da terra, sem incluir o fundo preto da arte fonte.
  const FLOOR_SOURCE_Y = 395;
  const PIT_WORLD_X = 100;
  const PIT_SOURCE_TOP = 373;
  const PIT_SOURCE_GAP_LEFT = 475;
  const PIT_SOURCE_GAP_RIGHT = 1200;
  const PIT_SOURCE_EDGE_PAD = 90;
  const PIT_GAP_EXTRA_WIDTH = 350;
  const BALLOON_PLATFORM_COUNT = 5;
  const BALLOON_PLATFORM_HALF_WIDTH = 21;
  const BALLOON_PLATFORM_HEIGHT = 20;
  const DRY_GRASS_SPACING = 20;
  const DRY_GRASS_SPRITES = [
    [110, 110, 420, 320],
    [640, 100, 420, 330],
    [1195, 45, 390, 385],
    [50, 650, 500, 190],
    [635, 525, 400, 330],
    [1100, 520, 520, 330],
  ];
  const CRIMSON_TREE_VARIANTS = [
    { rect: [34, 35, 726, 660], anchor: 0.39 },
    { rect: [760, 23, 671, 677], anchor: 0.49 },
    { rect: [1472, 41, 656, 659], anchor: 0.54 },
  ];
  const CRIMSON_GROVES = [
    { x: 1500, variant: 0, height: 180, flip: false },
    { x: 1720, variant: 2, height: 166, flip: true },
    { x: 1940, variant: 1, height: 194, flip: false },
    { x: 2160, variant: 0, height: 160, flip: true },
    { x: 2380, variant: 2, height: 184, flip: false },
    { x: 2600, variant: 1, height: 172, flip: true },
    { x: 2820, variant: 0, height: 198, flip: false },
    { x: 3040, variant: 2, height: 164, flip: true },
    { x: 3260, variant: 1, height: 178, flip: false },
    { x: 3480, variant: 0, height: 186, flip: true },
    { x: 3700, variant: 2, height: 168, flip: false },
    { x: 3920, variant: 1, height: 192, flip: true },
    { x: 4140, variant: 0, height: 174, flip: false },
    { x: 4360, variant: 2, height: 182, flip: true },
  ];
  const CRYPT_TUNNEL_X = (CRIMSON_GROVES[0].x + CRIMSON_GROVES[1].x) / 2;
  const GRAVESTONE_PLACEMENTS = CRIMSON_GROVES.slice(0, -1).flatMap((tree, index) => {
    if (Math.random() > 0.76) return [];
    const nextTree = CRIMSON_GROVES[index + 1];
    const x = Math.round((tree.x + nextTree.x) / 2 + (Math.random() - 0.5) * 72);
    if (Math.abs(x - CRYPT_TUNNEL_X) < 145) return [];
    const height = 48 + Math.random() * 15;
    return [{ x, height, width: height * 764 / 700 }];
  });
  const CRYPT_STONE_SHIFT = 82;
  const BACKGROUND_SOURCE_WIDTH = 0.6;
  const BACKGROUND_SOURCE_Y = 0.23;
  const TREE_SOURCE_Y = 205;
  const TREE_SOURCE_HEIGHT = 1120;
  const TREE_WALK_SOURCE_Y = 340;
  // Recorte ajustado aos pés da árvore limpa para assentar exatamente no chão.
  const TREE_WALK_SOURCE_HEIGHT = 766;
  const TREE_WALK_HEIGHT = 205;
  const WALK_CYCLE = [0, 1, 2, 3, 4, 3, 2, 1];
  const exteriorScenes = [
    { src: 'src/scenarios/balloon_forest/assets/forest-ruins-night.png', walkLine: 0.78 },
  ];
  const interiorScenes = [
    { src: 'src/scenarios/balloon_forest/assets/circus-interior.jpg', walkLine: 0.84 },
    { src: 'src/scenarios/balloon_forest/assets/pennywise-arena.jpg', walkLine: 0.86 },
  ];
  let exteriorPanorama = null;
  let exteriorFloorTile = null;
  let interiorPanorama = null;
  let churchPanorama = null;
  const dummyFallSheet = new Image();
  const dummyFallFrames = [];
  dummyFallSheet.onload = prepareDummyFallFrames;
  dummyFallSheet.src = 'src/scenarios/balloon_forest/assets/falling-dummies-sheet.png';
  const churchInteriorImage = new Image();
  churchInteriorImage.onload = buildPanoramas;
  churchInteriorImage.src = 'src/scenarios/balloon_forest/assets/church-interior.jpg';
  const churchExteriorImage = new Image();
  churchExteriorImage.onload = buildPanoramas;
  churchExteriorImage.src = 'src/scenarios/balloon_forest/assets/church-exterior.png';
  const exteriorFloorImage = new Image();
  exteriorFloorImage.onload = buildPanoramas;
  exteriorFloorImage.src = 'src/scenarios/balloon_forest/assets/forest-ground.png';
  const pitImage = new Image();
  pitImage.src = 'src/scenarios/balloon_forest/assets/balloon-forest-pit-lake.png';
  const redBalloonImage = new Image();
  redBalloonImage.src = 'src/scenarios/balloon_forest/assets/red-balloon-platform.png';
  const dryGrassImage = new Image();
  dryGrassImage.src = 'src/scenarios/balloon_forest/assets/dry-grass.png';
  const gravestoneImage = new Image();
  gravestoneImage.src = 'src/scenarios/balloon_forest/assets/gothic-gravestone.png';
  const crimsonGrovesImage = new Image();
  crimsonGrovesImage.src = 'src/scenarios/balloon_forest/assets/crimson-groves.png';
  const saveTorchImage = new Image();
  saveTorchImage.src = 'src/scenarios/balloon_forest/assets/haunted-save-torch.png';
  const fearSignImage = new Image();
  fearSignImage.src = 'src/scenarios/balloon_forest/assets/fear-warning-sign.png';
  const cryptTunnelImage = new Image();
  cryptTunnelImage.src = 'src/scenarios/balloon_forest/assets/crypt-tunnel.png';
  const cryptSealStoneImage = new Image();
  cryptSealStoneImage.src = 'src/scenarios/balloon_forest/assets/crypt-seal-stone.png';
  const bloodRainImage = new Image();
  bloodRainImage.src = 'src/scenarios/balloon_forest/assets/blood-rain-sheet.png';
  const skeletonHandImage = new Image();
  skeletonHandImage.src = 'src/scenarios/balloon_forest/assets/skeleton-hand-sheet.png';
  const BLOOD_DROP_SPRITES = [
    [94, 78, 14, 31], [164, 30, 25, 90], [389, 73, 29, 64],
    [496, 29, 47, 248], [691, 30, 24, 120], [835, 43, 37, 140],
    [994, 190, 44, 225], [1157, 260, 56, 92], [1280, 30, 63, 355],
    [1450, 142, 40, 110], [341, 311, 46, 230], [900, 426, 50, 170],
    [1000, 746, 43, 193], [1404, 655, 37, 131], [700, 375, 19, 62],
  ];
  const treeSheet = new Image();
  const treeFrames = [];
  treeSheet.onload = prepareTreeFrames;
  treeSheet.src = 'src/scenarios/balloon_forest/assets/living-tree-sheet.png';
  const treeWalkSheet = new Image();
  const treeWalkFrames = [];
  treeWalkSheet.onload = prepareTreeWalkFrames;
  treeWalkSheet.src = 'src/scenarios/balloon_forest/assets/living-tree-walk.png';
  const priestSheet = new Image();
  const priestFrames = [];
  priestSheet.onload = () => prepareGridFrames(priestSheet, 6, priestFrames);
  priestSheet.src = 'src/scenarios/balloon_forest/assets/church-priest-sheet.png';
  const priestGiantSheet = new Image();
  const priestGiantFrames = [];
  priestGiantSheet.onload = () => prepareGridFrames(priestGiantSheet, 6, priestGiantFrames);
  priestGiantSheet.src = 'src/scenarios/balloon_forest/assets/church-priest-giant-sheet.png';
  const priestWalkSheet = new Image();
  const priestWalkFrames = [];
  priestWalkSheet.onload = () => preparePriestWalkFrames(priestWalkSheet);
  priestWalkSheet.src = 'src/scenarios/balloon_forest/assets/church-priest-walk-source.jpg';
  const priestSpiderDeathSheet = new Image();
  const priestSpiderDeathFrames = [];
  priestSpiderDeathSheet.onload = () => prepareSpiderFrames(priestSpiderDeathSheet, priestSpiderDeathFrames);
  priestSpiderDeathSheet.src = 'src/scenarios/balloon_forest/assets/priest-spider-death.png';
  const priestSpiderBiteSheet = new Image();
  const priestSpiderBiteFrames = [];
  priestSpiderBiteSheet.onload = () => prepareSpiderFrames(priestSpiderBiteSheet, priestSpiderBiteFrames);
  priestSpiderBiteSheet.src = 'src/scenarios/balloon_forest/assets/priest-spider-bite.png';
  const priestSpiderWebSheet = new Image();
  const priestSpiderWebFrames = [];
  priestSpiderWebSheet.onload = () => prepareSpiderFrames(priestSpiderWebSheet, priestSpiderWebFrames);
  priestSpiderWebSheet.src = 'src/scenarios/balloon_forest/assets/priest-spider-web.png';
  const cryptSnakeSheet = new Image();
  const cryptSnakeFrames = [];
  cryptSnakeSheet.onload = () => prepareGridFrames2D(cryptSnakeSheet, 4, 4, cryptSnakeFrames);
  cryptSnakeSheet.src = 'src/scenarios/balloon_forest/assets/crypt-snake-sheet.png';
  const cryptSnakeEmergeSheet = new Image();
  const cryptSnakeEmergeFrames = [];
  cryptSnakeEmergeSheet.onload = () => prepareGridFrames2D(cryptSnakeEmergeSheet, 4, 3, cryptSnakeEmergeFrames);
  cryptSnakeEmergeSheet.src = 'src/scenarios/balloon_forest/assets/crypt-snake-emerge-sheet.png';

  const images = [...exteriorScenes, ...interiorScenes].map(({ src }) => {
    const image = new Image();
    image.onload = buildPanoramas;
    image.src = src;
    return image;
  });

  function getExteriorSceneStart(index) {
    if (exteriorScenes.length < 2) return 0;
    return index * (EXTERIOR_WIDTH - SCENE_WIDTH) / (exteriorScenes.length - 1);
  }

  function getInteriorSceneStart(index) {
    return index * (INTERIOR_WIDTH - SCENE_WIDTH) / (interiorScenes.length - 1);
  }

  function buildPanorama(scenes, sceneImages, worldWidth, frameWidth = SCENE_WIDTH, floorImage = null, floorEndSceneIndex = 0, clipAtGround = false) {
    const height = K8.CONFIG.HEIGHT;
    const resolution = K8.CONFIG.UI_SCALE || 1;
    const sceneStep = scenes.length > 1 ? (worldWidth - frameWidth) / (scenes.length - 1) : 0;
    const overlap = Math.max(0, frameWidth - sceneStep);
    const strip = document.createElement('canvas');
    strip.width = worldWidth * resolution;
    strip.height = height * resolution;
    const stripCtx = strip.getContext('2d');
    stripCtx.imageSmoothingEnabled = true;
    stripCtx.imageSmoothingQuality = 'high';

    scenes.forEach((scene, index) => {
      const image = sceneImages[index];
      const layer = document.createElement('canvas');
      layer.width = frameWidth * resolution;
      layer.height = height * resolution;
      const layerCtx = layer.getContext('2d');
      layerCtx.imageSmoothingEnabled = true;
      layerCtx.imageSmoothingQuality = 'high';

      // Mantém proporção e qualidade das fontes e alinha o chão pintado ao jogador.
      const sceneHeight = frameWidth * image.naturalHeight / image.naturalWidth * resolution;
      const sceneY = K8.CONFIG.GROUND_Y * resolution - sceneHeight * scene.walkLine;
      // Desenha cada panorama inteiro numa única passada, sem deformar suas colunas.
      if (floorImage || clipAtGround) {
        layerCtx.save();
        layerCtx.beginPath();
        layerCtx.rect(0, 0, frameWidth * resolution, K8.CONFIG.GROUND_Y * resolution);
        layerCtx.clip();
        layerCtx.drawImage(image, 0, sceneY, frameWidth * resolution, sceneHeight);
        layerCtx.restore();
      } else {
        layerCtx.drawImage(image, 0, sceneY, frameWidth * resolution, sceneHeight);
      }

      // Cada imagem cobre a sobreposição seguinte por completo: corte opaco,
      // sem gradiente de alpha que deixe uma faixa transparente na emenda.
      stripCtx.globalCompositeOperation = 'source-over';
      stripCtx.drawImage(layer, Math.round(index * sceneStep * resolution), 0);
    });

    if (floorImage && floorImage.complete && floorImage.naturalWidth > 0 && floorEndSceneIndex > 0) {
      const floorEndX = scenes.length === 1
        ? worldWidth
        : Math.min(worldWidth, floorEndSceneIndex * sceneStep);
      const floorWidth = frameWidth * resolution;
      const floorHeight = Math.min(FLOOR_DEPTH * resolution, floorWidth * floorImage.naturalHeight / floorImage.naturalWidth);
      const floorSourceHeight = Math.min(floorImage.naturalHeight, floorHeight / floorWidth * floorImage.naturalWidth);
      const floorY = K8.CONFIG.GROUND_Y * resolution;
      stripCtx.save();
      stripCtx.beginPath();
      stripCtx.rect(0, 0, floorEndX * resolution, height * resolution);
      stripCtx.clip();
      stripCtx.imageSmoothingEnabled = true;
      stripCtx.imageSmoothingQuality = 'high';
      for (let x = 0; x < floorEndX; x += frameWidth) {
        stripCtx.drawImage(
          floorImage,
          0,
          0,
          floorImage.naturalWidth,
          floorSourceHeight,
          x * resolution,
          floorY,
          floorWidth,
          floorHeight,
        );
      }
      stripCtx.restore();
    }
    return strip;
  }

  function buildExteriorFloorTile() {
    const resolution = K8.CONFIG.UI_SCALE || 1;
    const tileHeight = K8.CONFIG.HEIGHT - K8.CONFIG.GROUND_Y + 2;
    const sourceHeight = exteriorFloorImage.naturalHeight - FLOOR_SOURCE_Y;
    const tileWidth = Math.round(tileHeight * exteriorFloorImage.naturalWidth / sourceHeight);
    const tile = document.createElement('canvas');
    tile.width = tileWidth * resolution;
    tile.height = tileHeight * resolution;
    const tileCtx = tile.getContext('2d');
    tileCtx.imageSmoothingEnabled = true;
    tileCtx.imageSmoothingQuality = 'high';
    tileCtx.drawImage(
      exteriorFloorImage,
      0,
      FLOOR_SOURCE_Y,
      exteriorFloorImage.naturalWidth,
      sourceHeight,
      0,
      0,
      tile.width,
      tile.height,
    );
    return tile;
  }

  function buildPanoramas() {
    if (exteriorPanorama || !churchInteriorImage.complete || !churchInteriorImage.naturalWidth || !churchExteriorImage.complete || !churchExteriorImage.naturalWidth || !exteriorFloorImage.complete || !exteriorFloorImage.naturalWidth || !images.every((image) => image.complete && image.naturalWidth > 0)) return;
    exteriorPanorama = buildPanorama(
      exteriorScenes,
      images.slice(0, exteriorScenes.length),
      SCENE_WIDTH,
      EXTERIOR_SCENE_WIDTH,
      null,
      0,
      true,
    );
    exteriorFloorTile = buildExteriorFloorTile();
    interiorPanorama = buildPanorama(interiorScenes, images.slice(exteriorScenes.length), INTERIOR_WIDTH);
    churchPanorama = buildPanorama(
      [{ src: 'church-interior', walkLine: 0.9 }],
      [churchInteriorImage],
      CHURCH_INTERIOR_WIDTH,
    );
  }

  const CHURCH_DRAW_WIDTH = 400;
  const CHURCH_SOURCE_FOOT_Y = 958;

  function drawExteriorBackground(ctx, world) {
    const width = K8.CONFIG.WIDTH;
    const groundY = K8.CONFIG.GROUND_Y;
    const source = images[0];
    const sourceWidth = Math.round(source.naturalWidth * BACKGROUND_SOURCE_WIDTH);
    const sourceHeight = Math.min(source.naturalHeight,
      Math.round(sourceWidth * groundY / width));
    const sourceY = Math.max(0, Math.min(source.naturalHeight - sourceHeight,
      Math.round(source.naturalHeight * BACKGROUND_SOURCE_Y)));
    const maxCamera = Math.max(1, world.width - width);
    const progress = Math.max(0, Math.min(1, world.cameraX / maxCamera));
    const sourceX = Math.round((source.naturalWidth - sourceWidth) * progress);
    ctx.save();
    ctx.fillStyle = '#101a21';
    ctx.fillRect(0, 0, width, K8.CONFIG.HEIGHT);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Estende a mesma faixa do panorama abaixo da linha de caminhada. Assim,
    // o vão revela o fundo contínuo, com o mesmo recorte e movimento lateral.
    const remainingSourceHeight = source.naturalHeight - sourceY;
    const extendedHeight = width * remainingSourceHeight / sourceWidth;
    ctx.drawImage(source,
      sourceX, sourceY, sourceWidth, remainingSourceHeight,
      0, 0, width, extendedHeight);
    if (extendedHeight < K8.CONFIG.HEIGHT) {
      ctx.drawImage(source,
        sourceX, source.naturalHeight - 1, sourceWidth, 1,
        0, extendedHeight, width, K8.CONFIG.HEIGHT - extendedHeight);
    }
    ctx.drawImage(source,
      sourceX, sourceY, sourceWidth, sourceHeight,
      0, 0, width, groundY);

    // Repete a faixa escavada como na Fase 2, da linha de caminhada até a base da tela.
    if (exteriorFloorTile) {
      const tileWidth = exteriorFloorTile.width / (K8.CONFIG.UI_SCALE || 1);
      const tileHeight = exteriorFloorTile.height / (K8.CONFIG.UI_SCALE || 1);
      const floorOffset = -((world.cameraX % tileWidth) + tileWidth) % tileWidth;
      const pitScale = tileHeight / (exteriorFloorImage.naturalHeight - FLOOR_SOURCE_Y);
      const gapLeft = PIT_WORLD_X + PIT_SOURCE_GAP_LEFT * pitScale - world.cameraX;
      const gapRight = gapLeft + (PIT_SOURCE_GAP_RIGHT - PIT_SOURCE_GAP_LEFT) * pitScale + PIT_GAP_EXTRA_WIDTH;
      ctx.save();
      if (pitImage.complete && pitImage.naturalWidth && gapRight > 0 && gapLeft < width) {
        const clip = new Path2D();
        clip.rect(0, groundY - 2, Math.max(0, gapLeft), K8.CONFIG.HEIGHT - groundY + 2);
        clip.rect(Math.min(width, gapRight), groundY - 2,
          Math.max(0, width - Math.min(width, gapRight)), K8.CONFIG.HEIGHT - groundY + 2);
        ctx.clip(clip);
      }
      for (let x = floorOffset, tile = Math.floor(world.cameraX / tileWidth); x < width; x += tileWidth, tile++) {
        const tileX = Math.round(x);
        if (tile % 2 === 0) {
          ctx.drawImage(exteriorFloorTile, tileX, groundY - 2, tileWidth, tileHeight);
        } else {
          ctx.save();
          ctx.translate(tileX + tileWidth, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(exteriorFloorTile, 0, groundY - 2, tileWidth, tileHeight);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    if (pitImage.complete && pitImage.naturalWidth) {
      const tileHeight = K8.CONFIG.HEIGHT - groundY + 2;
      const scale = tileHeight / (exteriorFloorImage.naturalHeight - FLOOR_SOURCE_Y);
      const drawHeight = pitImage.naturalHeight * scale;
      const screenX = PIT_WORLD_X - world.cameraX;
      const screenY = groundY - PIT_SOURCE_TOP * scale;
      const lipLeft = PIT_WORLD_X + (PIT_SOURCE_GAP_LEFT - PIT_SOURCE_EDGE_PAD) * scale - world.cameraX;
      const sourceGapWidth = PIT_SOURCE_GAP_RIGHT - PIT_SOURCE_GAP_LEFT;
      const scaledLeftWidth = PIT_SOURCE_GAP_LEFT * scale;
      const scaledGapWidth = sourceGapWidth * scale + PIT_GAP_EXTRA_WIDTH;
      const scaledRightWidth = (pitImage.naturalWidth - PIT_SOURCE_GAP_RIGHT) * scale;
      const lipRight = screenX + scaledLeftWidth + scaledGapWidth + PIT_SOURCE_EDGE_PAD * scale;
      if (lipRight > 0 && lipLeft < width) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(Math.max(0, lipLeft), groundY - 2,
          Math.max(0, Math.min(width, lipRight) - Math.max(0, lipLeft)), K8.CONFIG.HEIGHT - groundY + 2);
        ctx.clip();
        ctx.drawImage(pitImage, 0, 0, PIT_SOURCE_GAP_LEFT, pitImage.naturalHeight,
          screenX, screenY, scaledLeftWidth, drawHeight);
        ctx.drawImage(pitImage, PIT_SOURCE_GAP_LEFT, 0, sourceGapWidth, pitImage.naturalHeight,
          screenX + scaledLeftWidth, screenY, scaledGapWidth, drawHeight);
        ctx.drawImage(pitImage, PIT_SOURCE_GAP_RIGHT, 0, pitImage.naturalWidth - PIT_SOURCE_GAP_RIGHT, pitImage.naturalHeight,
          screenX + scaledLeftWidth + scaledGapWidth, screenY, scaledRightWidth, drawHeight);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function getPitGapBounds() {
    const ground = K8.CONFIG.GROUND_Y;
    if (!exteriorFloorImage.complete || !exteriorFloorImage.naturalHeight) {
      return { left: PIT_WORLD_X + 165, right: PIT_WORLD_X + 615 };
    }
    const floorTileHeight = K8.CONFIG.HEIGHT - ground + 2;
    const scale = floorTileHeight / (exteriorFloorImage.naturalHeight - FLOOR_SOURCE_Y);
    const left = PIT_WORLD_X + PIT_SOURCE_GAP_LEFT * scale;
    return {
      left,
      right: left + (PIT_SOURCE_GAP_RIGHT - PIT_SOURCE_GAP_LEFT) * scale + PIT_GAP_EXTRA_WIDTH,
    };
  }

  function getSaveTorchX() {
    return getPitGapBounds().right + 630;
  }

  function getFearSignX() {
    return getPitGapBounds().right + 76;
  }

  function drawGroundedDecoration(ctx, world, image, x, width, height, glow = false) {
    if (!image.complete || !image.naturalWidth) return;
    const ground = K8.CONFIG.GROUND_Y;
    const screenX = Math.round(x - world.cameraX);
    if (screenX < -width || screenX > K8.CONFIG.WIDTH + width) return;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (glow) {
      const aura = ctx.createRadialGradient(screenX, ground - height * 0.34, 2,
        screenX, ground - height * 0.34, width * 0.9);
      aura.addColorStop(0, 'rgba(255, 108, 28, 0.25)');
      aura.addColorStop(1, 'rgba(255, 65, 20, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(screenX - width, ground - height, width * 2, height);
    }
    ctx.drawImage(image, screenX - width / 2, ground - height, width, height);
    ctx.restore();
  }

  function drawFearSign(ctx, world) {
    drawGroundedDecoration(ctx, world, fearSignImage, getFearSignX(), 110, 126);
  }

  function drawCryptTunnel(ctx, world) {
    drawGroundedDecoration(ctx, world, cryptTunnelImage, CRYPT_TUNNEL_X, 180, 88);
  }

  function drawCryptSealStone(ctx, world, progress = 0) {
    const shift = Math.max(0, Math.min(1, progress)) * CRYPT_STONE_SHIFT;
    drawGroundedDecoration(ctx, world, cryptSealStoneImage, CRYPT_TUNNEL_X + shift, 76, 56);
  }

  function drawCryptStonePrompt(ctx, world, progress = 0, inReach = false) {
    if (progress >= 1) return;
    const x = Math.round(CRYPT_TUNNEL_X - world.cameraX);
    const y = K8.CONFIG.GROUND_Y - 86;
    if (x < -100 || x > K8.CONFIG.WIDTH + 100) return;
    const pushes = Math.min(20, Math.round(progress * 20));
    const label = inReach ? `E · EMPURRAR ${pushes}/20` : `PASSAGEM SELADA ${pushes}/20`;
    ctx.save();
    ctx.font = 'bold 11px monospace';
    const boxWidth = Math.max(100, ctx.measureText(label).width + 20);
    ctx.fillStyle = 'rgba(8, 8, 12, 0.88)';
    ctx.strokeStyle = inReach ? '#f5c542' : 'rgba(174, 160, 145, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - boxWidth / 2, y - 15, boxWidth, 25, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = inReach ? '#ffe38b' : '#ddd1c2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y - 2);
    const barWidth = 72;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(x - barWidth / 2, y + 14, barWidth, 4);
    ctx.fillStyle = '#d34b3e';
    ctx.fillRect(x - barWidth / 2, y + 14, Math.round(barWidth * Math.max(0, Math.min(1, progress))), 4);
    ctx.restore();
  }

  function drawSaveTorch(ctx, world, active = false) {
    if (!saveTorchImage.complete || !saveTorchImage.naturalWidth) return;
    const width = 48;
    const height = 104;
    const screenX = Math.round(getSaveTorchX() - world.cameraX);
    if (screenX < -width || screenX > K8.CONFIG.WIDTH + width) return;
    ctx.save();
    if (active) {
      const ground = K8.CONFIG.GROUND_Y;
      const aura = ctx.createRadialGradient(screenX, ground - height * 0.72, 2,
        screenX, ground - height * 0.72, 54);
      aura.addColorStop(0, 'rgba(255, 135, 45, 0.42)');
      aura.addColorStop(1, 'rgba(255, 75, 20, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(screenX - 56, ground - height - 56, 112, height + 56);
    }
    drawGroundedDecoration(ctx, world, saveTorchImage, getSaveTorchX(), width, height);
    ctx.restore();
  }

  function drawBloodRain(ctx, world, elapsed = 0) {
    if (!bloodRainImage.complete || !bloodRainImage.naturalWidth) return;
    const width = K8.CONFIG.WIDTH;
    const height = K8.CONFIG.HEIGHT;
    const ground = K8.CONFIG.GROUND_Y;
    const { left: pitLeft, right: pitRight } = getPitGapBounds();
    const balloons = getMovingBalloons(elapsed);
    const dropCount = 76;
    const random = (seed) => (Math.imul(seed ^ 0x5bd1e995, 2654435761) >>> 0) / 4294967296;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.92;
    for (let index = 0; index < dropCount; index++) {
      const screenX = Math.floor(random(index + 11) * width);
      const worldX = world.cameraX + screenX;
      const sprite = BLOOD_DROP_SPRITES[Math.floor(random(index + 97) * BLOOD_DROP_SPRITES.length)];
      const dropHeight = 7 + Math.floor(random(index + 307) * 10);
      const dropWidth = Math.min(5, Math.max(2, Math.round(dropHeight * sprite[2] / sprite[3])));
      let surfaceY = ground;

      if (worldX >= pitLeft && worldX <= pitRight) {
        const balloon = balloons.find((platform) =>
          screenX >= platform.left - world.cameraX && screenX <= platform.right - world.cameraX);
        surfaceY = balloon ? balloon.y - 2 : Math.min(height - 10, ground + 66);
      }

      const speed = 330 + random(index + 521) * 210;
      const resetDistance = surfaceY + dropHeight + 120;
      const cycleDuration = resetDistance / speed;
      const distance = ((elapsed + random(index + 733) * cycleDuration) % cycleDuration) * speed;
      const dropY = -dropHeight + distance;
      if (dropY + dropHeight < surfaceY) {
        ctx.drawImage(bloodRainImage,
          sprite[0], sprite[1], sprite[2], sprite[3],
          screenX, Math.round(dropY), dropWidth, dropHeight);
      } else if (dropY < surfaceY + 24) {
        // Um pequeno respingo marca o contato, depois a gota reaparece no alto.
        const splashSize = 2 + Math.floor(random(index + 941) * 3);
        ctx.fillStyle = 'rgba(156, 27, 35, 0.8)';
        ctx.fillRect(screenX - 1, Math.round(surfaceY), splashSize, 1);
        ctx.fillRect(screenX + 1, Math.round(surfaceY - 1), 1, 1);
      }
    }
    ctx.restore();
  }

  function drawGroundHand(ctx, world, hand, elapsed = 0) {
    if (!hand || !skeletonHandImage.complete || !skeletonHandImage.naturalWidth) return;
    const frameSize = 508;
    const frameCount = Math.floor(skeletonHandImage.naturalWidth / frameSize);
    const progress = hand.phase === 'emerging'
      ? Math.min(1, hand.timer / 0.82)
      : hand.phase === 'retreating'
        ? 1 - Math.min(1, hand.timer / 0.82)
        : 1;
    const frame = Math.min(frameCount - 1, Math.floor(progress * frameCount));
    const drawWidth = 28;
    const drawHeight = 28;
    const x = Math.round(hand.x - world.cameraX);
    const ground = K8.CONFIG.GROUND_Y;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(skeletonHandImage,
      frame * frameSize, 0, frameSize, frameSize,
      x - drawWidth / 2, ground - drawHeight + 1, drawWidth, drawHeight);
    if (hand.phase === 'holding') {
      const pulse = 1 + Math.sin(elapsed * 7) * 0.035;
      const promptY = ground - 66;
      ctx.translate(x, promptY);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(8, 10, 14, 0.92)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-75, -16, 150, 32, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff7d6';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`APERTE E · ${hand.escapePresses}/10`, 0, 1);
    }
    ctx.restore();
  }

  function getMovingBalloons(elapsed = 0) {
    const { left, right } = getPitGapBounds();
    const usableWidth = Math.max(0, right - left - BALLOON_PLATFORM_HALF_WIDTH * 2 - 18);
    return Array.from({ length: BALLOON_PLATFORM_COUNT }, (_, index) => {
      const spacing = BALLOON_PLATFORM_COUNT > 1 ? usableWidth / (BALLOON_PLATFORM_COUNT - 1) : 0;
      const x = left + BALLOON_PLATFORM_HALF_WIDTH + 9 + spacing * index;
      const bob = Math.sin(elapsed * 1.45 + index * 1.35) * 14;
      return {
        x,
        left: x - BALLOON_PLATFORM_HALF_WIDTH,
        right: x + BALLOON_PLATFORM_HALF_WIDTH,
        y: K8.CONFIG.GROUND_Y - BALLOON_PLATFORM_HEIGHT + bob,
        bob,
      };
    });
  }

  function getPlatformFloor({ x, previousY, elapsed = 0 } = {}) {
    const ground = K8.CONFIG.GROUND_Y;
    const { left, right } = getPitGapBounds();
    if (x < left || x > right) return ground;
    for (const balloon of getMovingBalloons(elapsed)) {
      if (x < balloon.left || x > balloon.right || previousY > balloon.y + 20) continue;
      return balloon.y;
    }
    // Sem uma plataforma sob os pés, o jogador continua caindo até o lago.
    return ground + 360;
  }

  function drawMovingBalloons(ctx, world, elapsed = 0) {
    if (!redBalloonImage.complete || !redBalloonImage.naturalWidth) return;
    const { left, right } = getPitGapBounds();
    const ground = K8.CONFIG.GROUND_Y;
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.round(left - world.cameraX), ground - 150,
      Math.max(0, Math.round(right - left)), K8.CONFIG.HEIGHT - ground + 160);
    ctx.clip();
    ctx.imageSmoothingEnabled = false;
    for (const balloon of getMovingBalloons(elapsed)) {
      const width = 40;
      const height = 106;
      const screenX = Math.round(balloon.x - world.cameraX);
      const top = Math.round(balloon.y - 2);
      ctx.drawImage(redBalloonImage, screenX - width / 2, top, width, height);
      // Brilho discreto sob o balão para destacá-lo contra a água escura.
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.beginPath();
      ctx.ellipse(screenX, balloon.y + 3, 12, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDryGrass(ctx, world) {
    if (!dryGrassImage.complete || !dryGrassImage.naturalWidth) return;
    const camera = world.cameraX;
    const viewWidth = K8.CONFIG.WIDTH;
    const ground = K8.CONFIG.GROUND_Y;
    const { left: gapLeft, right: gapRight } = getPitGapBounds();
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    function place(index, x, size, spriteIndex, direction = 1) {
      const [sx, sy, sw, sh] = DRY_GRASS_SPRITES[spriteIndex];
      const height = Math.max(3, Math.round(size * sh / sw));
      const screenX = Math.round(x - camera);
      if (screenX < -size || screenX > viewWidth + size) return;
      ctx.save();
      ctx.translate(screenX, ground + 2);
      ctx.scale(direction, 1);
      ctx.drawImage(dryGrassImage, sx, sy, sw, sh,
        -Math.round(size / 2), -height, size, height);
      ctx.restore();
    }

    const first = Math.max(0, Math.floor((camera - 60) / DRY_GRASS_SPACING));
    const last = Math.ceil((camera + viewWidth + 60) / DRY_GRASS_SPACING);
    for (let index = first; index <= last; index++) {
      const noise = Math.imul(index ^ 0x25a, 2654435761) >>> 0;
      const x = index * DRY_GRASS_SPACING + 7 + (noise >>> 8) % 23;
      if (x > EXTERIOR_WIDTH || (noise % 9) === 0) continue;
      if (x > gapLeft - 34 && x < gapRight + 34) continue;
      if (Math.abs(x - 190) < 58) continue;
      if (Math.abs(x - CHURCH_EXTERIOR_X) < 230) continue;
      const sprite = (noise >>> 13) % DRY_GRASS_SPRITES.length;
      const size = 22 + (noise >>> 18) % 20;
      place(index, x, size, sprite, noise & 2 ? 1 : -1);
      if ((noise >>> 5) % 2 === 0) {
        place(index, x + (noise & 1 ? 12 : -12), 17 + (noise >>> 23) % 11,
          (sprite + 3) % DRY_GRASS_SPRITES.length, noise & 4 ? -1 : 1);
      }
    }

    // Pequenas touceiras marcam as bordas do vão, como na vegetação da Fase 2.
    place(-1, gapLeft - 16, 31, 0, -1);
    place(-2, gapLeft - 34, 25, 3, 1);
    place(-3, gapRight + 16, 31, 0, 1);
    place(-4, gapRight + 34, 25, 3, -1);
    ctx.restore();
  }

  function drawCrimsonGroves(ctx, world) {
    if (!crimsonGrovesImage.complete || !crimsonGrovesImage.naturalWidth) return;
    const camera = world.cameraX;
    const ground = K8.CONFIG.GROUND_Y;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    for (const grove of CRIMSON_GROVES) {
      const screenX = grove.x - camera;
      const { rect, anchor } = CRIMSON_TREE_VARIANTS[grove.variant];
      const width = Math.round(grove.height * rect[2] / rect[3]);
      if (screenX < -width || screenX > K8.CONFIG.WIDTH + width) continue;
      ctx.save();
      ctx.translate(Math.round(screenX), ground + 4);
      ctx.scale(grove.flip ? -1 : 1, 1);
      ctx.drawImage(crimsonGrovesImage, ...rect,
        -Math.round(width * anchor), -grove.height, width, grove.height);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawGravestones(ctx, world) {
    if (!gravestoneImage.complete || !gravestoneImage.naturalWidth) return;
    for (const grave of GRAVESTONE_PLACEMENTS) {
      drawGroundedDecoration(ctx, world, gravestoneImage, grave.x, grave.width, grave.height);
    }
  }

  function drawExteriorProps(ctx, world) {
    if (!churchExteriorImage.complete || !churchExteriorImage.naturalWidth) return;
    const groundY = K8.CONFIG.GROUND_Y;
    const width = CHURCH_DRAW_WIDTH;
    const scale = width / churchExteriorImage.naturalWidth;
    const height = churchExteriorImage.naturalHeight * scale;
    const screenX = Math.round(CHURCH_EXTERIOR_X - world.cameraX - width / 2);
    const topY = Math.round(groundY - CHURCH_SOURCE_FOOT_Y * scale);
    if (screenX > K8.CONFIG.WIDTH || screenX + width < 0) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(churchExteriorImage, screenX, topY, width, height);
  }

  function prepareGridFrames(sheet, count, target) {
    target.length = 0;
    const frameWidth = sheet.naturalWidth / count;
    const frameHeight = sheet.naturalHeight;
    for (let frame = 0; frame < count; frame++) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(frameWidth);
      canvas.height = frameHeight;
      const frameCtx = canvas.getContext('2d');
      frameCtx.imageSmoothingEnabled = true;
      frameCtx.imageSmoothingQuality = 'high';
      frameCtx.drawImage(sheet, frame * frameWidth, 0, frameWidth, frameHeight, 0, 0, canvas.width, canvas.height);
      target.push(canvas);
    }
  }

  function prepareDummyFallFrames() {
    const columns = 6;
    const frameWidth = dummyFallSheet.naturalWidth / columns;
    const sourceY = 480;
    const frameHeight = 680;
    dummyFallFrames.length = 0;
    for (let frame = 0; frame < columns; frame++) {
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = Math.ceil(frameWidth);
      frameCanvas.height = frameHeight;
      const frameCtx = frameCanvas.getContext('2d');
      frameCtx.imageSmoothingEnabled = false;
      frameCtx.drawImage(
        dummyFallSheet,
        frame * frameWidth, sourceY, frameWidth, frameHeight,
        0, 0, frameCanvas.width, frameCanvas.height,
      );
      dummyFallFrames.push(frameCanvas);
    }
  }

  function drawFallingDummies(ctx, world, tick, dummies = []) {
    if (!dummyFallFrames.length || !dummies.length) return;
    const scale = 0.15;
    dummies.forEach((dummy) => {
      if (dummy.hp <= 0) return;
      const frameIndex = !dummy.landed
        ? Math.floor(dummy.animationTime * 10 + dummy.frameOffset) % dummyFallFrames.length
        : dummy.attackTimer > 0
          ? (dummy.attackTimer > 0.16 ? 2 : 3)
          : dummy.walking
            ? Math.floor(dummy.animationTime * 9 + dummy.frameOffset) % 4
            : 4 + (Math.floor(tick * 2 + dummy.frameOffset) % 2);
      const frame = dummyFallFrames[frameIndex];
      if (!frame) return;

      const screenX = Math.round(dummy.x - world.cameraX + (dummy.landed ? 0 : Math.sin(tick * 8 + dummy.frameOffset) * 2));
      const groundY = Math.round(dummy.y);
      const width = frame.width * scale;
      const height = frame.height * scale;
      const fallHeight = Math.max(0, K8.CONFIG.GROUND_Y - dummy.y);
      const shadowAlpha = Math.max(0.08, 0.34 - fallHeight / 1050);

      ctx.save();
      ctx.fillStyle = `rgba(10, 14, 12, ${shadowAlpha})`;
      ctx.beginPath();
      ctx.ellipse(screenX, K8.CONFIG.GROUND_Y + 1, width * (0.14 + Math.max(0, 0.08 - fallHeight / 2500)), 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(screenX, groundY);
      ctx.rotate(dummy.landed ? 0 : Math.sin(tick * 5 + dummy.frameOffset) * 0.035);
      ctx.scale(dummy.dir < 0 ? -1 : 1, 1);
      ctx.globalAlpha = dummy.hitFlash > 0 ? 0.62 : 1;
      ctx.drawImage(frame, -width / 2, -height, width, height);
      ctx.restore();

      if (dummy.landed && dummy.hp < dummy.maxHp) {
        const barY = groundY - height - 8;
        ctx.fillStyle = 'rgba(12,10,10,.82)';
        ctx.fillRect(screenX - 13, barY, 26, 4);
        ctx.fillStyle = dummy.hp > 36 ? '#ef4444' : '#fbbf24';
        ctx.fillRect(screenX - 12, barY + 1, Math.round(24 * dummy.hp / dummy.maxHp), 2);
      }
    });
  }

  function preparePriestWalkFrames(sheet) {
    priestWalkFrames.length = 0;
    const frameWidth = sheet.naturalWidth / 6;
    const frameHeight = sheet.naturalHeight;
    const walkFrames = [0, 1, 2, 3, 5];
    walkFrames.forEach((frame) => {
      const raw = document.createElement('canvas');
      raw.width = Math.ceil(frameWidth);
      raw.height = frameHeight;
      const rawCtx = raw.getContext('2d', { willReadFrequently: true });
      rawCtx.drawImage(sheet, frame * frameWidth, 0, frameWidth, frameHeight, 0, 0, raw.width, raw.height);
      const pixels = rawCtx.getImageData(0, 0, raw.width, raw.height);
      const { data } = pixels;
      let minX = raw.width;
      let minY = raw.height;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < raw.height; y++) {
        for (let x = 0; x < raw.width; x++) {
          const index = (y * raw.width + x) * 4;
          const distance = Math.abs(data[index] - 28) + Math.abs(data[index + 1] - 32) + Math.abs(data[index + 2] - 35);
          if (distance < 34) data[index + 3] = 0;
          if (data[index + 3] > 0) {
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
          }
        }
      }
      rawCtx.putImageData(pixels, 0, 0);
      if (maxX < minX || maxY < minY) return;
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = maxX - minX + 1;
      frameCanvas.height = maxY - minY + 1;
      frameCanvas.getContext('2d').drawImage(raw, minX, minY, frameCanvas.width, frameCanvas.height, 0, 0, frameCanvas.width, frameCanvas.height);
      priestWalkFrames.push(frameCanvas);
    });
  }

  function prepareSpiderFrames(sheet, target) {
    if (!sheet.naturalWidth || !sheet.naturalHeight) return;
    target.length = 0;
    const columns = 4;
    const rows = 2;
    const tileWidth = sheet.naturalWidth / columns;
    const tileHeight = sheet.naturalHeight / rows;
    // Área comum ocupada pelos quadros depois de remover o fundo JPEG.
    // As coordenadas vieram da inspeção dos assets 4×2. Não usa getImageData,
    // que falha quando o jogo é aberto diretamente por file://.
    const crops = {
      'priest-spider-bite.png': { x: 5, y: 109, width: 637, height: 578 },
      'priest-spider-web.png': { x: 0, y: 109, width: 672, height: 578 },
      'priest-spider-death.png': { x: 4, y: 19, width: 639, height: 668 },
    };
    const crop = crops[sheet.src.split('/').pop()] || { x: 0, y: 0, width: tileWidth, height: tileHeight };
    for (let frame = 0; frame < columns * rows; frame++) {
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = crop.width;
      frameCanvas.height = crop.height;
      frameCanvas.getContext('2d').drawImage(
        sheet,
        (frame % columns) * tileWidth + crop.x,
        Math.floor(frame / columns) * tileHeight + crop.y,
        crop.width,
        crop.height,
        0,
        0,
        crop.width,
        crop.height,
      );
      target.push(frameCanvas);
    }
  }

  function prepareTreeFrames() {
    const frameWidth = treeSheet.naturalWidth / 5;
    const sourceY = TREE_SOURCE_Y;
    const sourceHeight = Math.min(TREE_SOURCE_HEIGHT, treeSheet.naturalHeight - sourceY);
    for (let frame = 0; frame < 5; frame++) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(frameWidth);
      canvas.height = sourceHeight;
      const frameCtx = canvas.getContext('2d');
      frameCtx.imageSmoothingEnabled = true;
      frameCtx.drawImage(treeSheet, frame * frameWidth, sourceY, frameWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
      treeFrames.push(canvas);
    }
  }

  function prepareTreeWalkFrames() {
    const frameWidth = treeWalkSheet.naturalWidth / 5;
    for (let frame = 0; frame < 5; frame++) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(frameWidth);
      canvas.height = TREE_WALK_SOURCE_HEIGHT;
      const frameCtx = canvas.getContext('2d');
      frameCtx.imageSmoothingEnabled = true;
      frameCtx.drawImage(
        treeWalkSheet,
        frame * frameWidth,
        TREE_WALK_SOURCE_Y,
        frameWidth,
        TREE_WALK_SOURCE_HEIGHT,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      treeWalkFrames.push(canvas);
    }
  }

  function drawLivingTree(ctx, world, tick, tree) {
    if (!tree || tree.phase === 'dormant') return;
    const walking = tree.phase === 'walk';
    const rooted = tree.phase === 'awakening' || tree.phase === 'waiting';
    if (walking ? !treeWalkFrames.length : !treeFrames.length) return;
    const frame = tree.phase === 'awakening'
      ? Math.min(4, Math.floor(tree.timer / 0.2))
      : tree.phase === 'waiting'
        ? (Math.sin(tree.timer * 3.2) > 0.25 ? 1 : 0)
        : tree.phase === 'attack'
          ? Math.min(4, 1 + Math.floor(tree.timer / 0.12))
          : tree.phase === 'grab' || tree.phase === 'swallow'
            ? 4
            : tree.phase === 'recover'
              ? Math.max(0, 4 - Math.floor(tree.timer / 0.16))
              : 0;
    const walkStep = Math.floor(tree.timer * 9);
    const walkFrameIndex = WALK_CYCLE[walkStep % WALK_CYCLE.length];
    const image = walking ? treeWalkFrames[walkFrameIndex] : treeFrames[frame];

    let width;
    let height;
    let y;
    if (!rooted) {
      height = TREE_WALK_HEIGHT;
      width = image.width * height / image.height;
      y = K8.CONFIG.GROUND_Y - height;
    } else {
      const scale = SCENE_WIDTH / treeSheet.naturalWidth;
      width = image.width * scale;
      height = image.height * scale;
      const sceneHeight = SCENE_WIDTH * treeSheet.naturalHeight / treeSheet.naturalWidth;
      y = K8.CONFIG.GROUND_Y - sceneHeight * exteriorScenes[0].walkLine + TREE_SOURCE_Y * scale;
    }

    const shakeX = Math.sin(tick * 24) * (tree.phase === 'awakening' || tree.phase === 'attack' ? 2 : 0);
    const lungeX = tree.phase === 'attack' ? (tree.facing || 1) * Math.min(14, tree.timer * 32) : 0;
    const screenX = Math.round(tree.x - world.cameraX + shakeX + lungeX);

    ctx.save();
    if (!rooted) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(screenX, K8.CONFIG.GROUND_Y + 2, width * 0.28, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tree.phase === 'awakening' || tree.phase === 'attack' || tree.phase === 'grab') {
      const pulse = 0.12 + (Math.sin(tick * 10) + 1) * 0.07;
      const glow = ctx.createRadialGradient(screenX, K8.CONFIG.GROUND_Y - 14, 4, screenX, K8.CONFIG.GROUND_Y - 14, 125);
      glow.addColorStop(0, `rgba(163, 230, 53, ${pulse})`);
      glow.addColorStop(1, 'rgba(163, 230, 53, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(screenX - 130, K8.CONFIG.GROUND_Y - 115, 260, 130);
    }

    if (walking) {
      const stride = Math.sin(tree.timer * 7.5);
      const bobY = -Math.abs(stride) * 4.5;
      const lean = (tree.facing || 1) * (0.045 + Math.cos(tree.timer * 15) * 0.02);
      const squashY = 1 - Math.max(0, -Math.cos(tree.timer * 15)) * 0.025;
      const squashX = 1 / squashY;
      ctx.translate(screenX, K8.CONFIG.GROUND_Y + bobY);
      ctx.rotate(lean);
      ctx.scale((tree.facing < 0 ? -1 : 1) * squashX, squashY);
      ctx.drawImage(image, -width / 2, -height, width, height);
    } else if (!rooted && tree.facing < 0) {
      ctx.translate(screenX, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(image, -width / 2, y, width, height);
    } else {
      ctx.drawImage(image, screenX - width / 2, y, width, height);
    }
    ctx.restore();
  }

  function drawChurchPriest(ctx, world, tick, priest) {
    if (!priest || priest.phase === 'defeated') return;
    const spiderPhase = ['spider_transform', 'spider', 'spider_death'].includes(priest.phase);
    const transformProgress = priest.phase === 'spider_transform' ? Math.min(1, Math.max(0, priest.timer / 1.2)) : 1;
    const smoothStep = (value) => {
      const t = Math.min(1, Math.max(0, value));
      return t * t * (3 - 2 * t);
    };
    const walking = priest.giant && priest.action === 'chase' && priestWalkFrames.length;
    let frames = walking ? priestWalkFrames : (priest.giant ? priestGiantFrames : priestFrames);
    let frameIndex = walking
      ? Math.floor((priest.actionTimer || 0) * 9) % frames.length
      : Math.max(0, Math.min(frames.length - 1, priest.frame || 0));
    if (spiderPhase && (priestSpiderBiteFrames.length || (priest.phase === 'spider_death' && priestSpiderDeathFrames.length))) {
      // A folha body contém a sequência de morte com a gosma verde. Ela não
      // deve ser usada como caminhada: isso deixava o padre pingando gosma e
      // com a boca aberta durante toda a perseguição.
      // Keep the jaw closed while crawling; frames 1, 2, 4, 5 and 6 are
      // attack poses with the mouth open. Only cycle the closed-jaw poses.
      const walkOrder = [0, 3, 7, 3];
      const deathOrder = [0, 1, 2, 5, 6, 7];
      let sourceFrames = priestSpiderBiteFrames;
      if (priest.phase === 'spider_death') {
        sourceFrames = priestSpiderDeathFrames;
        frameIndex = deathOrder[Math.min(deathOrder.length - 1, Math.floor(priest.timer / 0.22))];
      } else if (priest.phase === 'spider_transform') {
        sourceFrames = priestSpiderBiteFrames;
        frameIndex = 0;
      } else if (priest.spiderAction === 'web' && priestSpiderWebFrames.length) {
        sourceFrames = priestSpiderWebFrames;
        frameIndex = Math.min(sourceFrames.length - 1, Math.floor(priest.spiderActionTimer / 0.06875));
      } else if (['bite_windup', 'leap', 'devour'].includes(priest.spiderAction) && priestSpiderBiteFrames.length) {
        sourceFrames = priestSpiderBiteFrames;
        if (priest.spiderAction === 'bite_windup') {
          // Quadros da folha: boca fechada (0), abrindo (1), escancarada (2).
          // A mordida só começa depois do pouso e da boca abrir por completo.
          const mouthOpenOrder = [0, 0, 1, 2, 2];
          frameIndex = mouthOpenOrder[Math.min(mouthOpenOrder.length - 1, Math.floor(priest.spiderActionTimer / 0.14))];
        } else if (priest.spiderAction === 'leap') {
          frameIndex = walkOrder[Math.floor(priest.spiderActionTimer * 8) % walkOrder.length];
        } else {
          const devourOrder = [2, 5, 6, 5];
          frameIndex = devourOrder[Math.floor(priest.spiderActionTimer / 0.18) % devourOrder.length];
        }
      } else if (priest.spiderAction === 'recover') {
        sourceFrames = priestSpiderBiteFrames;
        frameIndex = [6, 5, 4, 7][Math.min(3, Math.floor(priest.spiderActionTimer / 0.16))];
      } else {
        frameIndex = walkOrder[Math.floor(priest.spiderFrameTimer * 8) % walkOrder.length];
      }
      frames = sourceFrames;
    }
    if (!frames.length) return;
    const image = frames[Math.max(0, Math.min(frames.length - 1, frameIndex))];
    if (!image) return;

    const normalHeight = 58;
    const giantHeight = 215;
    // A forma aranha fica bem menor que a forma gigante do padre. O corpo
    // continua largo por causa das patas, mas os pés assentam no mesmo chão.
    const spiderHeight = 128;
    let height = normalHeight;
    if (spiderPhase) {
      const growth = priest.phase === 'spider_transform' ? smoothStep((transformProgress - 0.05) / 0.95) : 1;
      height = priest.phase === 'spider_transform' ? 34 + (spiderHeight - 34) * growth : spiderHeight;
    } else if (priest.giant) {
      const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, priest.scaleProgress ?? 1)), 3);
      height = normalHeight + (giantHeight - normalHeight) * ease;
    }
    const width = image.width * height / image.height;
    const shakeX = priest.phase === 'transform' || priest.phase === 'spider_transform' ? Math.sin(tick * 36) * 3 : 0;
    const screenX = Math.round(priest.x - world.cameraX + shakeX);
    const floorY = K8.CONFIG.GROUND_Y;
    const bodyY = Math.min(floorY, priest.y ?? floorY);

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(screenX, floorY + 2, Math.max(12, width * 0.24), priest.giant ? 6 : 3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (spiderPhase) {
      const pulse = 0.12 + (Math.sin(tick * 14) + 1) * 0.09;
      const radius = priest.phase === 'spider_death' ? 170 : 112;
      const glowColor = priest.phase === 'spider_death' ? '101, 255, 63' : '124, 58, 237';
      const glow = ctx.createRadialGradient(screenX, bodyY - height * 0.43, 5, screenX, bodyY - height * 0.43, radius);
      glow.addColorStop(0, `rgba(${glowColor}, ${pulse})`);
      glow.addColorStop(1, `rgba(${glowColor}, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(screenX - radius, bodyY - height - 20, radius * 2, height + 35);
    } else if (priest.phase === 'speech2' || priest.phase === 'transform' || (priest.giant && priest.action === 'roar')) {
      const pulse = 0.16 + (Math.sin(tick * 12) + 1) * 0.08;
      const radius = priest.giant ? 135 : 52;
      const glow = ctx.createRadialGradient(screenX, K8.CONFIG.GROUND_Y - height * 0.45, 6, screenX, K8.CONFIG.GROUND_Y - height * 0.45, radius);
      glow.addColorStop(0, `rgba(124, 58, 237, ${pulse})`);
      glow.addColorStop(1, 'rgba(124, 58, 237, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(screenX - radius, K8.CONFIG.GROUND_Y - height - 20, radius * 2, height + 30);
    }

    if (priest.hitFlash > 0) ctx.globalAlpha = 0.65;
    let bobY = 0;
    let lean = 0;
    let scaleX = 1;
    let scaleY = 1;
    if (spiderPhase && priest.phase === 'spider' && priest.spiderAction === 'crawl') {
      const stride = Math.sin(tick * 12);
      bobY = -Math.abs(stride) * 4;
      lean = (priest.dir || 1) * (0.035 + Math.cos(tick * 12) * 0.018);
    } else if (spiderPhase && priest.phase === 'spider' && priest.spiderAction === 'leap') {
      bobY = 0;
      lean = (priest.dir || 1) * 0.06;
    } else if (priest.phase === 'speech2' && !priest.giant) {
      bobY = -4 - Math.sin(tick * 5) * 2.5;
    } else if (priest.giant && priest.action === 'chase') {
      const stride = Math.sin(tick * 11);
      bobY = -Math.abs(stride) * 6;
      lean = (priest.dir || 1) * (0.05 + Math.cos(tick * 11) * 0.025);
      scaleY = 1 - Math.max(0, -Math.cos(tick * 22)) * 0.03;
      scaleX = 1 / scaleY;
    } else if (priest.giant && priest.action === 'windup') {
      lean = -(priest.dir || 1) * 0.05;
      scaleY = 1.03;
      scaleX = 0.97;
    } else if (priest.giant && priest.action === 'slam') {
      lean = (priest.dir || 1) * 0.07;
      scaleY = 0.94;
      scaleX = 1.06;
    } else if (priest.giant && priest.action === 'pounce') {
      bobY = -Math.abs(Math.sin(tick * 16)) * 7;
      lean = (priest.dir || 1) * 0.1;
      scaleX = 1.06;
      scaleY = 0.94;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (priest.phase === 'spider_transform' && priestGiantFrames.length) {
      // Crossfade a forma humana para a silhueta aranha durante a mutação.
      // As folhas enviadas não têm quadros intermediários humano/aranha, então
      // o cruzamento das duas imagens mantém a troca visível e contínua.
      const human = priestGiantFrames[Math.max(0, Math.min(priestGiantFrames.length - 1, priest.spiderHumanFrame ?? 4))];
      const humanFade = 1 - smoothStep(transformProgress / 0.72);
      const humanShrink = smoothStep(transformProgress / 0.9);
      const humanHeight = 215 - (215 - 82) * humanShrink;
      const humanWidth = human.width * humanHeight / human.height;
      ctx.save();
      ctx.globalAlpha *= humanFade;
      ctx.translate(screenX, floorY);
      ctx.rotate(Math.sin(transformProgress * Math.PI * 6) * 0.045);
      ctx.scale(priest.dir < 0 ? -1 : 1, 1);
      ctx.drawImage(human, -humanWidth / 2, -humanHeight, humanWidth, humanHeight);
      ctx.restore();
      ctx.globalAlpha *= smoothStep(transformProgress / 0.32);
    }
    ctx.translate(screenX, bodyY + bobY);
    if (lean) ctx.rotate(lean);
    // Todas as folhas da forma aranha estão desenhadas viradas para a esquerda.
    const facesLeftInSource = spiderPhase;
    const facing = facesLeftInSource ? (priest.dir < 0 ? 1 : -1) : (priest.dir < 0 ? -1 : 1);
    ctx.scale(facing * scaleX, scaleY);
    ctx.drawImage(image, -width / 2, -height, width, height);
    ctx.restore();

    if (priest.bolts && priest.bolts.length) {
      priest.bolts.forEach((bolt) => {
        const bx = Math.round(bolt.x - world.cameraX);
        const by = Math.round(bolt.y);
        ctx.save();
        const aura = ctx.createRadialGradient(bx, by, 2, bx, by, 18);
        aura.addColorStop(0, 'rgba(192, 132, 252, 0.95)');
        aura.addColorStop(0.45, 'rgba(88, 28, 135, 0.7)');
        aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }
  }

  function prepareGridFrames2D(sheet, cols, rows, target) {
    target.length = 0;
    const frameWidth = sheet.naturalWidth / cols;
    const frameHeight = sheet.naturalHeight / rows;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(frameWidth);
        canvas.height = Math.ceil(frameHeight);
        const frameCtx = canvas.getContext('2d');
        frameCtx.imageSmoothingEnabled = true;
        frameCtx.imageSmoothingQuality = 'high';
        frameCtx.drawImage(
          sheet,
          col * frameWidth,
          row * frameHeight,
          frameWidth,
          frameHeight,
          0,
          0,
          canvas.width,
          canvas.height,
        );
        target.push(canvas);
      }
    }
  }

  function drawCryptSnake(ctx, world, tick, snake) {
    if (!snake || snake.phase === 'hidden') return;

    // 1. Poças de veneno no chão
    if (snake.acidPools && snake.acidPools.length) {
      snake.acidPools.forEach((pool) => {
        const px = Math.round(pool.x - world.cameraX);
        const alpha = Math.min(1, pool.life / 0.6) * 0.78;
        ctx.save();
        const grad = ctx.createRadialGradient(px, K8.CONFIG.GROUND_Y + 1, 4, px, K8.CONFIG.GROUND_Y + 1, pool.radius);
        grad.addColorStop(0, `rgba(132, 204, 22, ${alpha})`);
        grad.addColorStop(0.65, `rgba(77, 124, 15, ${alpha * 0.8})`);
        grad.addColorStop(1, 'rgba(20, 83, 45, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(px, K8.CONFIG.GROUND_Y + 2, pool.radius, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // 2. Aviso de tremor subterrâneo antes da emboscada
    if (snake.action === 'burrow_travel') {
      const tx = Math.round(snake.burrowTargetX - world.cameraX);
      const pulse = 0.45 + (Math.sin(tick * 22) + 1) * 0.25;
      ctx.save();
      ctx.strokeStyle = `rgba(163, 230, 53, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(tx, K8.CONFIG.GROUND_Y + 2, 38 + Math.sin(tick * 18) * 6, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(132, 204, 22, ${pulse * 0.35})`;
      ctx.fill();
      ctx.restore();
    }

    // 3. Saída natural de dentro do túnel (12 quadros dedicados)
    if (snake.phase === 'emerge' && cryptSnakeEmergeFrames.length) {
      const idx = Math.max(0, Math.min(cryptSnakeEmergeFrames.length - 1, snake.emergeFrame || 0));
      const image = cryptSnakeEmergeFrames[idx];
      const height = 148;
      const width = image.width * height / image.height;
      const screenX = Math.round(CRYPT_TUNNEL_X - world.cameraX);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(screenX, K8.CONFIG.GROUND_Y + 3);
      if (snake.dir < 0) ctx.scale(-1, 1);
      // Alinha o arco do túnel da folha ao centro do túnel do mapa
      ctx.drawImage(image, -width * 0.34, -height, width, height);
      ctx.restore();
      return;
    }

    // 4. Corpo da serpente gigante posicionado firmemente no chão
    const hiddenUnderground = snake.action === 'burrow_travel';
    if (!hiddenUnderground && cryptSnakeFrames.length) {
      const frameIndex = Math.max(0, Math.min(cryptSnakeFrames.length - 1, snake.frame || 0));
      const image = cryptSnakeFrames[frameIndex];
      const height = 132;
      const width = image.width * height / image.height;
      const screenX = Math.round(snake.x - world.cameraX);

      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.beginPath();
      ctx.ellipse(screenX, K8.CONFIG.GROUND_Y + 2, Math.max(22, width * 0.36), 6, 0, 0, Math.PI * 2);
      ctx.fill();

      if (snake.hitFlash > 0) ctx.globalAlpha = 0.62;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(screenX, K8.CONFIG.GROUND_Y + 8);
      if (snake.dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(image, -width / 2, -height, width, height);
      ctx.restore();
    }

    // 4. Projéteis de veneno ácido
    if (snake.acidOrbs && snake.acidOrbs.length) {
      snake.acidOrbs.forEach((orb) => {
        const ox = Math.round(orb.x - world.cameraX);
        const oy = Math.round(orb.y);
        ctx.save();
        const aura = ctx.createRadialGradient(ox, oy, 2, ox, oy, 14);
        aura.addColorStop(0, 'rgba(217, 249, 157, 0.98)');
        aura.addColorStop(0.5, 'rgba(132, 204, 22, 0.78)');
        aura.addColorStop(1, 'rgba(21, 128, 61, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(ox, oy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }
  }

  function render({ ctx, world, tick, inside = false, churchInside = false, livingTree = null, churchPriest = null, cryptSnake = null, balloonElapsed = 0 }) {
    const panorama = churchInside ? churchPanorama : inside ? interiorPanorama : exteriorPanorama;
    if (panorama) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      if (!inside && !churchInside) {
        drawExteriorBackground(ctx, world);
        drawCrimsonGroves(ctx, world);
        drawGravestones(ctx, world);
        drawDryGrass(ctx, world);
        drawMovingBalloons(ctx, world, balloonElapsed);
        drawExteriorProps(ctx, world);
        drawFearSign(ctx, world);
        drawSaveTorch(ctx, world, world.balloonForestCheckpointActive);
        if (cryptSnake?.phase !== 'emerge') drawCryptTunnel(ctx, world);
        drawCryptSealStone(ctx, world, world.cryptStoneProgress);
        drawCryptSnake(ctx, world, tick, cryptSnake);
        drawLivingTree(ctx, world, tick, livingTree);
      } else {
        ctx.drawImage(
          panorama,
          0,
          0,
          panorama.width,
          panorama.height,
          -Math.round(world.cameraX),
          0,
          world.width,
          K8.CONFIG.HEIGHT,
        );
      }
      if (churchInside) drawChurchPriest(ctx, world, tick, churchPriest);
      world.renderEntitiesAndEffects(ctx, tick);
      if (!inside && !churchInside) drawBloodRain(ctx, world, balloonElapsed);
      ctx.restore();
      return;
    }

    const fallback = ctx.createLinearGradient(0, 0, 0, K8.CONFIG.HEIGHT);
    fallback.addColorStop(0, '#182536');
    fallback.addColorStop(1, '#23362f');
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, K8.CONFIG.WIDTH, K8.CONFIG.HEIGHT);
  }

  return {
    render,
    drawFallingDummies,
    drawGroundHand,
    getExteriorSceneStart,
    getInteriorSceneStart,
    getPitGapBounds,
    getCryptTunnelX: () => CRYPT_TUNNEL_X,
    drawCryptStonePrompt,
    getSaveTorchX,
    getFearSignX,
    getMovingBalloons,
    getPlatformFloor,
    worldWidth: EXTERIOR_WIDTH,
    churchExteriorX: CHURCH_EXTERIOR_X,
    churchEntranceX: CHURCH_ENTRANCE_X,
    interiorWorldWidth: INTERIOR_WIDTH,
    churchInteriorWorldWidth: CHURCH_INTERIOR_WIDTH,
  };
})();
})();
