(function () {
// Panoramas do bosque, da igreja e do interior do circo.
window.K8 = window.K8 || {};
K8.Scenarios = K8.Scenarios || {};

K8.Scenarios.BalloonForestRender = (function () {
  const SCENE_WIDTH = 900;
  const EXTERIOR_WIDTH = 4800;
  const INTERIOR_WIDTH = 1550;
  const CHURCH_INTERIOR_WIDTH = SCENE_WIDTH;
  const TREE_SOURCE_Y = 205;
  const TREE_SOURCE_HEIGHT = 1120;
  const TREE_WALK_SOURCE_Y = 340;
  // Recorte ajustado aos pés da árvore limpa para assentar exatamente no chão.
  const TREE_WALK_SOURCE_HEIGHT = 766;
  const TREE_WALK_HEIGHT = 205;
  const WALK_CYCLE = [0, 1, 2, 3, 4, 3, 2, 1];
  const exteriorScenes = [
    { src: 'src/scenarios/balloon_forest/assets/village.jpg', walkLine: 0.76 },
    { src: 'src/scenarios/balloon_forest/assets/village-to-forest.jpg', walkLine: 0.77 },
    { src: 'src/scenarios/balloon_forest/assets/forest.jpg', walkLine: 0.78 },
    { src: 'src/scenarios/balloon_forest/assets/forest-to-lakeside.jpg', walkLine: 0.73 },
    { src: 'src/scenarios/balloon_forest/assets/lakeside-carnival.jpg', walkLine: 0.68 },
    { src: 'src/scenarios/balloon_forest/assets/church-exterior.jpg', walkLine: 0.79 },
    { src: 'src/scenarios/balloon_forest/assets/circus-stage.jpg', walkLine: 0.82 },
  ];
  const interiorScenes = [
    { src: 'src/scenarios/balloon_forest/assets/circus-interior.jpg', walkLine: 0.84 },
    { src: 'src/scenarios/balloon_forest/assets/pennywise-arena.jpg', walkLine: 0.86 },
  ];
  let exteriorPanorama = null;
  let interiorPanorama = null;
  let churchPanorama = null;
  const churchInteriorImage = new Image();
  churchInteriorImage.onload = buildPanoramas;
  churchInteriorImage.src = 'src/scenarios/balloon_forest/assets/church-interior.jpg';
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
    const sceneStep = scenes.length > 1 ? (worldWidth - SCENE_WIDTH) / (scenes.length - 1) : 0;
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
    if (exteriorPanorama || !churchInteriorImage.complete || !churchInteriorImage.naturalWidth || !images.every((image) => image.complete && image.naturalWidth > 0)) return;
    exteriorPanorama = buildPanorama(exteriorScenes, images.slice(0, exteriorScenes.length), EXTERIOR_WIDTH);
    interiorPanorama = buildPanorama(interiorScenes, images.slice(exteriorScenes.length), INTERIOR_WIDTH);
    churchPanorama = buildPanorama(
      [{ src: 'church-interior', walkLine: 0.9 }],
      [churchInteriorImage],
      CHURCH_INTERIOR_WIDTH,
    );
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
      y = K8.CONFIG.GROUND_Y - sceneHeight * exteriorScenes[2].walkLine + TREE_SOURCE_Y * scale;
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
    const walking = priest.giant && priest.action === 'chase' && priestWalkFrames.length;
    const frames = walking ? priestWalkFrames : (priest.giant ? priestGiantFrames : priestFrames);
    if (!frames.length) return;
    const frameIndex = walking
      ? Math.floor((priest.actionTimer || 0) * 9) % frames.length
      : Math.max(0, Math.min(frames.length - 1, priest.frame || 0));
    const image = frames[frameIndex];

    const normalHeight = 58;
    const giantHeight = 215;
    let height = normalHeight;
    if (priest.giant) {
      const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, priest.scaleProgress ?? 1)), 3);
      height = normalHeight + (giantHeight - normalHeight) * ease;
    }
    const width = image.width * height / image.height;
    const shakeX = priest.phase === 'transform' ? Math.sin(tick * 36) * 3 : 0;
    const screenX = Math.round(priest.x - world.cameraX + shakeX);

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(screenX, K8.CONFIG.GROUND_Y + 2, Math.max(12, width * 0.24), priest.giant ? 6 : 3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (priest.phase === 'speech2' || priest.phase === 'transform' || (priest.giant && priest.action === 'roar')) {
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
    if (priest.phase === 'speech2' && !priest.giant) {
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
    ctx.translate(screenX, K8.CONFIG.GROUND_Y + bobY);
    if (lean) ctx.rotate(lean);
    ctx.scale((priest.dir < 0 ? -1 : 1) * scaleX, scaleY);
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

  function render({ ctx, world, tick, inside = false, churchInside = false, livingTree = null, churchPriest = null }) {
    const panorama = churchInside ? churchPanorama : inside ? interiorPanorama : exteriorPanorama;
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
      if (!inside && !churchInside) drawLivingTree(ctx, world, tick, livingTree);
      if (churchInside) drawChurchPriest(ctx, world, tick, churchPriest);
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
    churchInteriorWorldWidth: CHURCH_INTERIOR_WIDTH,
  };
})();
})();
