(function () {
// Renderização e montagem do panorama do Castelo Esquecido.
window.K8 = window.K8 || {};

K8.Scenarios = K8.Scenarios || {};
K8.Scenarios.ForgottenCastleRender = (function () {
  const sceneFiles = [
    'src/scenarios/forgotten_castle/assets/gate.jpg',
    'src/scenarios/forgotten_castle/assets/courtyard.jpg',
    'src/scenarios/forgotten_castle/assets/library.jpg',
    'src/scenarios/forgotten_castle/assets/dungeon.jpg',
    'src/scenarios/forgotten_castle/assets/throne-room.jpg',
  ];
  let panorama = null;
  const sceneImages = sceneFiles.map((src) => {
    const image = new Image();
    image.onload = buildPanorama;
    image.src = src;
    return image;
  });

  function buildPanorama() {
    if (panorama || !sceneImages.every((image) => image.complete && image.naturalWidth > 0)) return;
    const worldWidth = K8.CONFIG.WORLD_WIDTH;
    const viewHeight = K8.CONFIG.HEIGHT;
    const sceneWidth = 744;
    const overlap = 80;
    const sceneStep = (worldWidth - sceneWidth) / (sceneImages.length - 1);
    const strip = document.createElement('canvas');
    strip.width = worldWidth;
    strip.height = viewHeight;
    const stripCtx = strip.getContext('2d');
    stripCtx.imageSmoothingEnabled = true;
    stripCtx.imageSmoothingQuality = 'high';

    sceneImages.forEach((image, index) => {
      const layer = document.createElement('canvas');
      layer.width = sceneWidth;
      layer.height = viewHeight;
      const layerCtx = layer.getContext('2d');
      layerCtx.imageSmoothingEnabled = true;
      layerCtx.imageSmoothingQuality = 'high';
      // Usa o chão que já faz parte da imagem fornecida.
      layerCtx.drawImage(image, 0, 0, sceneWidth, viewHeight);

      const fade = layerCtx.createLinearGradient(0, 0, sceneWidth, 0);
      if (index === 0) fade.addColorStop(0, 'rgba(255,255,255,1)');
      else {
        fade.addColorStop(0, 'rgba(255,255,255,0)');
        fade.addColorStop(overlap / sceneWidth, 'rgba(255,255,255,1)');
      }
      if (index < sceneImages.length - 1) {
        fade.addColorStop((sceneWidth - overlap) / sceneWidth, 'rgba(255,255,255,1)');
        fade.addColorStop(1, 'rgba(255,255,255,0)');
      } else fade.addColorStop(1, 'rgba(255,255,255,1)');
      layerCtx.globalCompositeOperation = 'destination-in';
      layerCtx.fillStyle = fade;
      layerCtx.fillRect(0, 0, sceneWidth, viewHeight);
      stripCtx.drawImage(layer, Math.round(index * sceneStep), 0);
    });

    panorama = strip;
  }

  function render({ ctx, world }) {
    if (panorama) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(panorama, -Math.round(world.cameraX), 0);

      // Névoa fria no horizonte e reflexo quente muito leve no piso de pedra.
      const haze = ctx.createLinearGradient(0, K8.CONFIG.HEIGHT * 0.43, 0, K8.CONFIG.HEIGHT * 0.82);
      haze.addColorStop(0, 'rgba(137, 164, 177, 0)');
      haze.addColorStop(0.48, 'rgba(137, 164, 177, 0.10)');
      haze.addColorStop(1, 'rgba(137, 164, 177, 0)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, K8.CONFIG.WIDTH, K8.CONFIG.HEIGHT);

      const stoneLight = ctx.createLinearGradient(0, K8.CONFIG.HEIGHT * 0.76, 0, K8.CONFIG.HEIGHT);
      stoneLight.addColorStop(0, 'rgba(219, 184, 125, 0)');
      stoneLight.addColorStop(1, 'rgba(219, 184, 125, 0.08)');
      ctx.fillStyle = stoneLight;
      ctx.fillRect(0, 0, K8.CONFIG.WIDTH, K8.CONFIG.HEIGHT);
      ctx.restore();
      return;
    }

    const fallback = ctx.createLinearGradient(0, 0, 0, K8.CONFIG.GROUND_Y);
    fallback.addColorStop(0, '#17202d');
    fallback.addColorStop(1, '#303039');
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, K8.CONFIG.WIDTH, K8.CONFIG.HEIGHT);
  }

  return { render };
})();

})();
