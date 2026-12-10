(function () {
// Cada arte é uma sala completa. Os corredores escuros escondem a troca entre elas.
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
  const sceneImages = sceneFiles.map((src) => {
    const image = new Image();
    image.onload = buildTransitions;
    image.src = src;
    return image;
  });
  // Espelha o enquadramento atual do jogo: zoom 1.25 e janela lógica 640 × 360.
  const gameZoom = 1.25;
  const viewWidth = K8.CONFIG.WIDTH / gameZoom;
  const viewHeight = K8.CONFIG.HEIGHT / gameZoom;
  const viewLeft = (K8.CONFIG.WIDTH - viewWidth) / 2;
  const viewTop = K8.CONFIG.GROUND_Y - K8.CONFIG.HEIGHT * 0.81 / gameZoom;
  const roomWidth = K8.CONFIG.WIDTH;
  const passageWidth = (K8.CONFIG.WORLD_WIDTH - roomWidth * sceneImages.length) / sceneImages.length;
  const roomStep = roomWidth + passageWidth;
  const transitionWidth = passageWidth;
  const edgeFadeWidth = 28;
  let transitions = null;

  function sceneLayout(image) {
    const scale = Math.min(viewWidth / image.naturalWidth, viewHeight / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    return {
      scale,
      width,
      height,
      x: viewLeft + (viewWidth - width) / 2,
      y: viewTop + (viewHeight - height) / 2,
    };
  }

  function createEdgeLayer(image, fromRight, fadeToRight, pixelWidth, pixelHeight, resolution) {
    const canvas = document.createElement('canvas');
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    const edgeCtx = canvas.getContext('2d');
    edgeCtx.imageSmoothingEnabled = true;
    edgeCtx.imageSmoothingQuality = 'high';

    const layout = sceneLayout(image);
    const sourceWidth = Math.min(image.naturalWidth, transitionWidth / layout.scale);
    const sourceX = fromRight ? image.naturalWidth - sourceWidth : 0;
    const destinationY = layout.y * resolution;
    const destinationHeight = layout.height * resolution;
    // Reflete os recortes para a borda externa tocar a imagem principal sem salto.
    edgeCtx.translate(pixelWidth, 0);
    edgeCtx.scale(-1, 1);
    edgeCtx.drawImage(
      image,
      sourceX,
      0,
      sourceWidth,
      image.naturalHeight,
      0,
      destinationY,
      pixelWidth,
      destinationHeight,
    );
    edgeCtx.setTransform(1, 0, 0, 1, 0, 0);

    const mask = edgeCtx.createLinearGradient(0, 0, pixelWidth, 0);
    const transparent = 'rgba(255,255,255,0)';
    const opaque = 'rgba(255,255,255,1)';
    mask.addColorStop(0, fadeToRight ? transparent : opaque);
    mask.addColorStop(1, fadeToRight ? opaque : transparent);
    edgeCtx.globalCompositeOperation = 'destination-in';
    edgeCtx.fillStyle = mask;
    edgeCtx.fillRect(0, 0, pixelWidth, pixelHeight);
    return canvas;
  }

  function buildTransitions() {
    if (transitions || !sceneImages.every((image) => image.complete && image.naturalWidth > 0)) return;

    const resolution = K8.CONFIG.UI_SCALE || 1;
    const pixelWidth = Math.round(transitionWidth * resolution);
    const pixelHeight = K8.CONFIG.HEIGHT * resolution;
    transitions = [];

    for (let index = 0; index < sceneImages.length - 1; index++) {
      const leftEdge = createEdgeLayer(sceneImages[index], true, false, pixelWidth, pixelHeight, resolution);
      const rightEdge = createEdgeLayer(sceneImages[index + 1], false, true, pixelWidth, pixelHeight, resolution);
      const transition = document.createElement('canvas');
      transition.width = pixelWidth;
      transition.height = pixelHeight;
      const transitionCtx = transition.getContext('2d');
      transitionCtx.imageSmoothingEnabled = true;
      transitionCtx.imageSmoothingQuality = 'high';
      transitionCtx.drawImage(leftEdge, 0, 0);
      transitionCtx.drawImage(rightEdge, 0, 0);

      // Uma leve névoa fria unifica as duas arquiteturas no corredor de ligação.
      transitionCtx.globalCompositeOperation = 'source-atop';
      transitionCtx.fillStyle = 'rgba(113, 137, 155, 0.08)';
      transitionCtx.fillRect(0, 0, pixelWidth, pixelHeight);
      transitions.push(transition);
    }
  }

  function drawRoom(ctx, image, x) {
    if (!image.complete || image.naturalWidth === 0) return;

    // O quadro inteiro coincide com a área visível quando a câmera centraliza a sala.
    const layout = sceneLayout(image);
    const imageX = x + layout.x;
    ctx.drawImage(image, imageX, layout.y, layout.width, layout.height);

    const edgeSourceWidth = Math.max(1, Math.round(edgeFadeWidth / layout.scale));
    ctx.drawImage(image, 0, 0, edgeSourceWidth, image.naturalHeight,
      x, layout.y, viewLeft, layout.height);
    ctx.drawImage(image, image.naturalWidth - edgeSourceWidth, 0, edgeSourceWidth, image.naturalHeight,
      imageX + layout.width, layout.y, viewLeft, layout.height);
  }

  function render({ ctx, world }) {
    const width = K8.CONFIG.WIDTH;
    const height = K8.CONFIG.HEIGHT;
    const cameraX = Math.round(world.cameraX);

    ctx.save();
    ctx.fillStyle = '#151c25';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    sceneImages.forEach((image, index) => {
      const roomX = index * roomStep - cameraX;
      drawRoom(ctx, image, roomX);
    });

    if (transitions) {
      transitions.forEach((transition, index) => {
        const transitionX = (index + 1) * roomStep - passageWidth - cameraX;
        ctx.drawImage(transition, transitionX, 0, transitionWidth, height);
      });
    }

    ctx.restore();
  }

  return { render };
})();

})();
