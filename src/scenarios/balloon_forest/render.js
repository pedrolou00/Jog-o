(function () {
// Panorama panorâmico com o chão próprio de cada trecho do Bosque dos Balões.
window.K8 = window.K8 || {};
K8.Scenarios = K8.Scenarios || {};

K8.Scenarios.BalloonForestRender = (function () {
  const WORLD_WIDTH = 4800;
  const scenes = [
    { src: 'src/scenarios/balloon_forest/assets/village.jpg', walkLine: 0.76 },
    { src: 'src/scenarios/balloon_forest/assets/forest.jpg', walkLine: 0.78 },
    { src: 'src/scenarios/balloon_forest/assets/lakeside-carnival.jpg', walkLine: 0.68 },
    { src: 'src/scenarios/balloon_forest/assets/fairground.jpg', walkLine: 0.79 },
    { src: 'src/scenarios/balloon_forest/assets/circus-stage.jpg', walkLine: 0.82 },
    { src: 'src/scenarios/balloon_forest/assets/circus-interior.jpg', walkLine: 0.84 },
    { src: 'src/scenarios/balloon_forest/assets/pennywise-arena.jpg', walkLine: 0.86 },
  ];
  let panorama = null;

  function getSceneStart(index, worldWidth) {
    const sceneWidth = 900;
    const sceneStep = (worldWidth - sceneWidth) / (scenes.length - 1);
    return index * sceneStep;
  }

  const images = scenes.map(({ src }) => {
    const image = new Image();
    image.onload = buildPanorama;
    image.src = src;
    return image;
  });

  function buildPanorama() {
    if (panorama || !images.every((image) => image.complete && image.naturalWidth > 0)) return;

    const worldWidth = WORLD_WIDTH;
    const viewHeight = K8.CONFIG.HEIGHT;
    const resolution = K8.CONFIG.UI_SCALE || 1;
    const sceneWidth = 900;
    const sceneStep = (worldWidth - sceneWidth) / (scenes.length - 1);
    const overlap = sceneWidth - sceneStep;
    const strip = document.createElement('canvas');
    strip.width = worldWidth * resolution;
    strip.height = viewHeight * resolution;
    const stripCtx = strip.getContext('2d');
    stripCtx.imageSmoothingEnabled = true;
    stripCtx.imageSmoothingQuality = 'high';

    scenes.forEach((scene, index) => {
      const image = images[index];
      const layer = document.createElement('canvas');
      layer.width = sceneWidth * resolution;
      layer.height = viewHeight * resolution;
      const layerCtx = layer.getContext('2d');
      layerCtx.imageSmoothingEnabled = true;
      layerCtx.imageSmoothingQuality = 'high';

      // Preserva a proporção original e põe o chão pintado na linha de apoio do jogador.
      const sceneHeight = sceneWidth * image.naturalHeight / image.naturalWidth * resolution;
      const sceneY = K8.CONFIG.GROUND_Y * resolution - sceneHeight * scene.walkLine;
      layerCtx.drawImage(image, 0, sceneY, sceneWidth * resolution, sceneHeight);

      const fade = layerCtx.createLinearGradient(0, 0, sceneWidth * resolution, 0);
      if (index === 0 || index === 5) fade.addColorStop(0, 'rgba(255,255,255,1)');
      else {
        fade.addColorStop(0, 'rgba(255,255,255,0)');
        fade.addColorStop(overlap / sceneWidth, 'rgba(255,255,255,1)');
      }
      if (index < scenes.length - 1) {
        fade.addColorStop((sceneWidth - overlap) / sceneWidth, 'rgba(255,255,255,1)');
        fade.addColorStop(1, 'rgba(255,255,255,0)');
      } else fade.addColorStop(1, 'rgba(255,255,255,1)');
      layerCtx.globalCompositeOperation = 'destination-in';
      layerCtx.fillStyle = fade;
      layerCtx.fillRect(0, 0, sceneWidth * resolution, viewHeight * resolution);
      stripCtx.drawImage(layer, Math.round(index * sceneStep * resolution), 0);
    });

    panorama = strip;
  }

  function render({ ctx, world, tick }) {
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

  return { render, getSceneStart, worldWidth: WORLD_WIDTH };
})();
})();
