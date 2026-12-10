(function () {
// Panoramas distintos: exterior do bosque e interior do circo.
window.K8 = window.K8 || {};
K8.Scenarios = K8.Scenarios || {};

K8.Scenarios.BalloonForestRender = (function () {
  const SCENE_WIDTH = 900;
  const EXTERIOR_WIDTH = 3500;
  const INTERIOR_WIDTH = 1550;
  const TREE_SOURCE_Y = 205;
  const TREE_SOURCE_HEIGHT = 1120;
  const TREE_WALK_SOURCE_Y = 320;
  // Inclui as raízes e os pés do último quadro para a caminhada assentar no chão.
  const TREE_WALK_SOURCE_HEIGHT = 860;
  const exteriorScenes = [
    { src: 'src/scenarios/balloon_forest/assets/village.jpg', walkLine: 0.76 },
    { src: 'src/scenarios/balloon_forest/assets/forest.jpg', walkLine: 0.78 },
    { src: 'src/scenarios/balloon_forest/assets/lakeside-carnival.jpg', walkLine: 0.68 },
    { src: 'src/scenarios/balloon_forest/assets/fairground.jpg', walkLine: 0.79 },
    { src: 'src/scenarios/balloon_forest/assets/circus-stage.jpg', walkLine: 0.82 },
  ];
  const interiorScenes = [
    { src: 'src/scenarios/balloon_forest/assets/circus-interior.jpg', walkLine: 0.84 },
    { src: 'src/scenarios/balloon_forest/assets/pennywise-arena.jpg', walkLine: 0.86 },
  ];
  let exteriorPanorama = null;
  let interiorPanorama = null;
  const treeSheet = new Image();
  const treeFrames = [];
  treeSheet.onload = prepareTreeFrames;
  treeSheet.src = 'src/scenarios/balloon_forest/assets/living-tree-sheet.png';
  const treeWalkSheet = new Image();
  const treeWalkFrames = [];
  treeWalkSheet.onload = prepareTreeWalkFrames;
  treeWalkSheet.src = 'src/scenarios/balloon_forest/assets/living-tree-walk.png';

  const images = [...exteriorScenes, ...interiorScenes].map(({ src }) => {
    const image = new Image();
    image.onload = buildPanoramas;
    image.src = src;
    return image;
  });

  function getExteriorSceneStart(index) {
    return index * (EXTERIOR_WIDTH - SCENE_WIDTH) / (exteriorScenes.length - 1);
  }

  function getInteriorSceneStart(index) {
    return index * (INTERIOR_WIDTH - SCENE_WIDTH) / (interiorScenes.length - 1);
  }

  function buildPanorama(scenes, sceneImages, worldWidth) {
    const height = K8.CONFIG.HEIGHT;
    const resolution = K8.CONFIG.UI_SCALE || 1;
    const sceneStep = (worldWidth - SCENE_WIDTH) / (scenes.length - 1);
    const overlap = SCENE_WIDTH - sceneStep;
    const strip = document.createElement('canvas');
    strip.width = worldWidth * resolution;
    strip.height = height * resolution;
    const stripCtx = strip.getContext('2d');
    stripCtx.imageSmoothingEnabled = true;
    stripCtx.imageSmoothingQuality = 'high';

    scenes.forEach((scene, index) => {
      const image = sceneImages[index];
      const layer = document.createElement('canvas');
      layer.width = SCENE_WIDTH * resolution;
      layer.height = height * resolution;
      const layerCtx = layer.getContext('2d');
      layerCtx.imageSmoothingEnabled = true;
      layerCtx.imageSmoothingQuality = 'high';

      // Mantém proporção e qualidade das fontes e alinha o chão pintado ao jogador.
      const sceneHeight = SCENE_WIDTH * image.naturalHeight / image.naturalWidth * resolution;
      const sceneY = K8.CONFIG.GROUND_Y * resolution - sceneHeight * scene.walkLine;
      layerCtx.drawImage(image, 0, sceneY, SCENE_WIDTH * resolution, sceneHeight);

      const fade = layerCtx.createLinearGradient(0, 0, SCENE_WIDTH * resolution, 0);
      if (index === 0) fade.addColorStop(0, 'rgba(255,255,255,1)');
      else {
        fade.addColorStop(0, 'rgba(255,255,255,0)');
        fade.addColorStop(overlap / SCENE_WIDTH, 'rgba(255,255,255,1)');
      }
      if (index < scenes.length - 1) {
        fade.addColorStop((SCENE_WIDTH - overlap) / SCENE_WIDTH, 'rgba(255,255,255,1)');
        fade.addColorStop(1, 'rgba(255,255,255,0)');
      } else fade.addColorStop(1, 'rgba(255,255,255,1)');
      layerCtx.globalCompositeOperation = 'destination-in';
      layerCtx.fillStyle = fade;
      layerCtx.fillRect(0, 0, SCENE_WIDTH * resolution, height * resolution);
      stripCtx.drawImage(layer, Math.round(index * sceneStep * resolution), 0);
    });
    return strip;
  }

  function buildPanoramas() {
    if (exteriorPanorama || !images.every((image) => image.complete && image.naturalWidth > 0)) return;
    exteriorPanorama = buildPanorama(exteriorScenes, images.slice(0, exteriorScenes.length), EXTERIOR_WIDTH);
    interiorPanorama = buildPanorama(interiorScenes, images.slice(exteriorScenes.length), INTERIOR_WIDTH);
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
    if (walking ? !treeWalkFrames.length : !treeFrames.length) return;
    const frame = tree.phase === 'awakening'
      ? Math.min(4, Math.floor(tree.timer / 0.2))
      : tree.phase === 'attack'
        ? Math.min(4, 1 + Math.floor(tree.timer / 0.12))
        : tree.phase === 'grab' || tree.phase === 'swallow'
          ? 4
          : tree.phase === 'recover'
            ? Math.max(0, 4 - Math.floor(tree.timer / 0.16))
            : 0;
    const image = walking ? treeWalkFrames[Math.floor(tree.timer * 6) % treeWalkFrames.length] : treeFrames[frame];
    let width;
    let height;
    let y;
    if (walking) {
      height = 335;
      width = image.width * height / image.height;
      y = K8.CONFIG.GROUND_Y - height;
    } else {
      const scale = SCENE_WIDTH / treeSheet.naturalWidth;
      width = image.width * scale;
      height = image.height * scale;
      const sceneHeight = SCENE_WIDTH * treeSheet.naturalHeight / treeSheet.naturalWidth;
      y = K8.CONFIG.GROUND_Y - sceneHeight * exteriorScenes[1].walkLine + TREE_SOURCE_Y * scale;
    }
    const screenX = Math.round(tree.x - world.cameraX + Math.sin(tick * 24) * (tree.phase === 'awakening' || tree.phase === 'attack' ? 2 : 0));

    ctx.save();
    if (tree.phase === 'awakening' || tree.phase === 'attack' || tree.phase === 'grab') {
      const pulse = 0.12 + (Math.sin(tick * 10) + 1) * 0.07;
      const glow = ctx.createRadialGradient(screenX, K8.CONFIG.GROUND_Y - 14, 4, screenX, K8.CONFIG.GROUND_Y - 14, 125);
      glow.addColorStop(0, `rgba(163, 230, 53, ${pulse})`);
      glow.addColorStop(1, 'rgba(163, 230, 53, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(screenX - 130, K8.CONFIG.GROUND_Y - 115, 260, 130);
    }
    if (walking && tree.facing < 0) {
      ctx.translate(screenX, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(image, -width / 2, y, width, height);
    } else {
      ctx.drawImage(image, screenX - width / 2, y, width, height);
    }
    ctx.restore();
  }

  function render({ ctx, world, tick, inside = false, livingTree = null }) {
    const panorama = inside ? interiorPanorama : exteriorPanorama;
    if (panorama) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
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
      if (!inside) drawLivingTree(ctx, world, tick, livingTree);
      world.renderEntitiesAndEffects(ctx, tick);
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
    getExteriorSceneStart,
    getInteriorSceneStart,
    worldWidth: EXTERIOR_WIDTH,
    interiorWorldWidth: INTERIOR_WIDTH,
  };
})();
})();
