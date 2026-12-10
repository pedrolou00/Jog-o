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
  const edgeFadeWidth = 28;

  function drawRoom(ctx, image, x) {
    if (!image.complete || image.naturalWidth === 0) return;

    // O quadro inteiro coincide com a área visível quando a câmera centraliza a sala.
    const scale = Math.min(viewWidth / image.naturalWidth, viewHeight / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    const imageX = x + viewLeft + (viewWidth - width) / 2;
    const imageY = viewTop + (viewHeight - height) / 2;
    ctx.drawImage(image, imageX, imageY, width, height);

    // Sangra apenas as bordas laterais para dentro do corredor, sem recortar a arte.
    const edgeSourceWidth = Math.max(1, Math.round(edgeFadeWidth / scale));
    ctx.drawImage(image, 0, 0, edgeSourceWidth, image.naturalHeight,
      x, imageY, viewLeft, height);
    ctx.drawImage(image, image.naturalWidth - edgeSourceWidth, 0, edgeSourceWidth, image.naturalHeight,
      imageX + width, imageY, viewLeft, height);
  }

  function drawPassage(ctx, x, height) {
    const passage = ctx.createLinearGradient(x, 0, x + passageWidth, 0);
    passage.addColorStop(0, '#202731');
    passage.addColorStop(0.5, '#111821');
    passage.addColorStop(1, '#202731');
    ctx.fillStyle = passage;
    ctx.fillRect(x, 0, passageWidth, height);

    const floorY = viewTop + viewHeight * 0.88;
    const floor = ctx.createLinearGradient(0, floorY, 0, height);
    floor.addColorStop(0, '#4a4942');
    floor.addColorStop(0.16, '#393b39');
    floor.addColorStop(1, '#20252a');
    ctx.fillStyle = floor;
    ctx.fillRect(x, floorY, passageWidth, height - floorY);
    ctx.fillStyle = 'rgba(194, 178, 143, 0.38)';
    ctx.fillRect(x, floorY, passageWidth, 1);
  }

  function fadeRoomEdge(ctx, x, width, from, to, height) {
    const shade = ctx.createLinearGradient(x, 0, x + width, 0);
    shade.addColorStop(0, from);
    shade.addColorStop(1, to);
    ctx.fillStyle = shade;
    ctx.fillRect(x, 0, width, height);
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

    for (let index = 0; index < sceneImages.length; index++) {
      const roomX = index * roomStep - cameraX;
      const passageX = roomX + roomWidth;
      drawPassage(ctx, passageX, height);

      if (index > 0) {
        fadeRoomEdge(ctx, roomX, edgeFadeWidth, 'rgba(17, 24, 33, 0.92)', 'rgba(17, 24, 33, 0)', height);
      }
      fadeRoomEdge(
        ctx,
        roomX + roomWidth - edgeFadeWidth,
        edgeFadeWidth,
        'rgba(17, 24, 33, 0)',
        'rgba(17, 24, 33, 0.92)',
        height,
      );
    }

    ctx.restore();
  }

  return { render };
})();

})();
