(function () {
  const $ = id => document.getElementById(id);
  const fileInput = $('sheetFile');
  if (!fileInput) return;

  const sheetCanvas = $('sheetCanvas');
  const sheetCtx = sheetCanvas.getContext('2d');
  const animationCanvas = $('animationCanvas');
  const animationCtx = animationCanvas.getContext('2d');
  const image = new Image();
  let objectUrl = null;
  let sheetFile = null;
  let selectedFrame = 0;
  let sequenceStart = 0;
  let playhead = 0;
  let playing = true;
  let previousFrameAt = 0;
  let renderedPlayhead = -1;
  let loadRequest = 0;
  let grid = { scale: 0, x: 0, y: 0 };

  function positive(id, fallback = 1) {
    return Math.max(1, Math.floor(Number($(id).value) || fallback));
  }
  function frameWidth() { return positive('frameWidth', 64); }
  function frameHeight() { return positive('frameHeight', 64); }
  function columns() { return positive('columns', 1); }
  function rows() { return image.naturalHeight ? Math.max(1, Math.floor(image.naturalHeight / frameHeight())) : 1; }
  function totalFrames() { return columns() * rows(); }
  function sequenceCapacity() {
    const rowRemaining = columns() - (sequenceStart % columns());
    return Math.max(1, Math.min(rowRemaining, totalFrames() - sequenceStart));
  }
  function frameCount() { return Math.max(1, Math.min(positive('frameCount', 1), sequenceCapacity())); }

  function setStatus(message, ready = false) {
    const status = $('statusMessage');
    status.classList.toggle('ready', ready);
    const dot = document.createElement('span');
    dot.className = 'status-dot';
    status.replaceChildren(dot, message);
  }

  function updateGeometry() {
    if (!image.naturalWidth) return;
    sequenceStart = Math.max(0, Math.min(sequenceStart, totalFrames() - 1));
    $('frameCount').value = String(frameCount());
    playhead = Math.min(playhead, frameCount() - 1);
    selectedFrame = sequenceStart + playhead;
    $('timeline').max = String(frameCount() - 1);
    $('timeline').value = String(playhead);
    $('sheetSize').textContent = `${image.naturalWidth} × ${image.naturalHeight}`;
    $('gridReadout').textContent = `${columns()} colunas × ${rows()} linhas · sequência de ${frameCount()} quadro${frameCount() === 1 ? '' : 's'}`;
    $('approveBtn').disabled = false;
    $('exportBtn').disabled = false;
    renderThumbnails();
    drawSheet();
    drawPreviewFrame();
  }

  function drawSheet() {
    sheetCtx.clearRect(0, 0, sheetCanvas.width, sheetCanvas.height);
    if (!image.naturalWidth) return;
    const scale = Math.min((sheetCanvas.width - 36) / image.naturalWidth, (sheetCanvas.height - 36) / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    const x = (sheetCanvas.width - width) / 2;
    const y = (sheetCanvas.height - height) / 2;
    grid = { scale, x, y };
    sheetCtx.imageSmoothingEnabled = false;
    sheetCtx.drawImage(image, x, y, width, height);
    const fw = frameWidth() * scale;
    const fh = frameHeight() * scale;
    for (let row = 0; row < rows(); row++) {
      for (let col = 0; col < columns(); col++) {
        const index = row * columns() + col;
        const gx = x + col * fw;
        const gy = y + row * fh;
        const isSequence = index >= sequenceStart && index < sequenceStart + frameCount();
        sheetCtx.strokeStyle = index === selectedFrame ? '#ffc85e' : isSequence ? 'rgba(85,183,169,.86)' : 'rgba(227,231,235,.28)';
        sheetCtx.lineWidth = index === selectedFrame ? 3 : 1;
        sheetCtx.strokeRect(gx + .5, gy + .5, fw, fh);
      }
    }
  }

  function drawPreviewFrame() {
    animationCtx.clearRect(0, 0, animationCanvas.width, animationCanvas.height);
    if (!image.naturalWidth) return;
    const fw = frameWidth();
    const fh = frameHeight();
    const safePlayhead = Math.max(0, Math.min(playhead, frameCount() - 1));
    const frame = sequenceStart + safePlayhead;
    const sx = (frame % columns()) * fw;
    const sy = Math.floor(frame / columns()) * fh;
    if (sx + fw > image.naturalWidth || sy + fh > image.naturalHeight) return;
    const zoom = Number($('zoom').value) || 3;
    const scale = Math.min(zoom, (animationCanvas.width * .7) / fw, (animationCanvas.height * .73) / fh);
    const drawWidth = fw * scale;
    const drawHeight = fh * scale;
    const x = (animationCanvas.width - drawWidth) / 2;
    const y = Math.max(28, animationCanvas.height * .58 - drawHeight / 2);
    animationCtx.imageSmoothingEnabled = false;
    animationCtx.drawImage(image, sx, sy, fw, fh, x, y, drawWidth, drawHeight);
    playhead = safePlayhead;
    selectedFrame = frame;
    $('timeline').value = String(playhead);
    $('frameReadout').textContent = `${playhead + 1} / ${frameCount()}`;
    document.querySelectorAll('.thumb').forEach((thumb, index) => thumb.classList.toggle('active', index === playhead));
  }

  function renderThumbnails() {
    const holder = $('thumbnails');
    holder.replaceChildren();
    if (!image.naturalWidth) {
      holder.innerHTML = '<span class="thumb-empty">Os quadros da animação aparecerão aqui</span>';
      return;
    }
    for (let index = 0; index < frameCount(); index++) {
      const frame = sequenceStart + index;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `thumb${index === playhead ? ' active' : ''}`;
      button.title = `Quadro ${index + 1} da sequência`;
      const preview = document.createElement('canvas');
      preview.width = frameWidth();
      preview.height = frameHeight();
      const ctx = preview.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, (frame % columns()) * frameWidth(), Math.floor(frame / columns()) * frameHeight(), frameWidth(), frameHeight(), 0, 0, preview.width, preview.height);
      button.append(preview);
      button.addEventListener('click', () => {
        playhead = index;
        playing = false;
        drawPreviewFrame();
      });
      holder.append(button);
    }
  }

  function animationLoop(now) {
    if (image.naturalWidth && playing) {
      const interval = 1000 / positive('fps', 8);
      if (now - previousFrameAt >= interval) {
        const steps = Math.max(1, Math.floor((now - previousFrameAt) / interval));
        previousFrameAt = now;
        const next = playhead + steps;
        if (next >= frameCount()) {
          if ($('loopToggle').checked) playhead = next % frameCount();
          else { playhead = frameCount() - 1; playing = false; }
        } else playhead = next;
        if (renderedPlayhead !== playhead) {
          drawPreviewFrame();
          renderedPlayhead = playhead;
        }
      }
    }
    requestAnimationFrame(animationLoop);
  }

  function loadImage(file, demo = null) {
    if (!file || !file.type.startsWith('image/')) return;
    if (!demo) {
      loadRequest++;
      $('structureDemo').value = '';
    }
    sheetFile = file;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      if (demo) {
        $('frameWidth').value = demo.width;
        $('frameHeight').value = demo.height;
        $('targetObject').value = demo.object;
        $('loopToggle').checked = true;
        $('loopToggle').dispatchEvent(new Event('change'));
      }
      $('fileName').textContent = file.name;
      $('emptyState').hidden = true;
      $('previewEmpty').hidden = true;
      $('previewTitle').textContent = `Prévia · ${$('targetObject').value}`;
      $('columns').value = String(Math.max(1, Math.floor(image.naturalWidth / frameWidth())));
      sequenceStart = 0;
      playhead = 0;
      $('frameCount').value = String(columns());
      selectedFrame = 0;
      playing = true;
      previousFrameAt = performance.now();
      renderedPlayhead = -1;
      updateGeometry();
      setStatus(demo?.description || `Spritesheet carregada: ${file.name}`, true);
    };
    image.onerror = () => setStatus('Não foi possível abrir essa imagem. Tente PNG ou WEBP.');
    image.src = objectUrl;
  }

  const demos = {
    bridge: {
      object: 'Ponte quebrada',
      description: 'Fase 2 · As tábuas e as cordas balançam sobre a correnteza.',
      draw(ctx, atlas, t) {
        ctx.fillStyle = '#153741';
        ctx.fillRect(12, 106, 216, 52);
        for (let i = 0; i < 24; i++) {
          const x = 13 + ((i * 29 + Math.floor(t * 204)) % 204);
          const y = 107 + (i * 13) % 46;
          ctx.fillStyle = ['#25606a', '#347783', '#599795'][i % 3];
          ctx.fillRect(x, y, 6 + i % 6, 1);
        }
        const sourceX = 836, sourceY = 183, sourceWidth = 676, sourceHeight = 265;
        const bridgeX = 9, bridgeY = 47, bridgeWidth = 222, bridgeHeight = 87;
        const angle = t * Math.PI * 2;
        const ropeBottom = 97;
        const deckTop = 121;
        for (let x = 0; x < bridgeWidth; x += 2) {
          const fromPost = Math.max(0, Math.min(x - 33, 183 - x));
          const flex = Math.min(1, fromPost / 76);
          const deckPhase = x < bridgeWidth / 2 ? 0 : Math.PI / 3;
          const deckSway = Math.round(5 * flex * Math.sin(angle + deckPhase));
          // Both ends of the handrail share one curve between the fixed posts.
          const span = Math.max(0, Math.min(1, (x - 33) / 150));
          const ropeSway = Math.round(2 * Math.sin(Math.PI * span) * Math.sin(angle - Math.PI / 5));
          const start = Math.round(x * sourceWidth / bridgeWidth);
          const end = Math.round((x + 2) * sourceWidth / bridgeWidth);
          const ropeEdge = Math.round(ropeBottom * bridgeHeight / sourceHeight) + ropeSway;
          const deckEdge = Math.round(deckTop * bridgeHeight / sourceHeight) + deckSway;
          ctx.drawImage(atlas, sourceX + start, sourceY, end - start, ropeBottom,
            bridgeX + x, bridgeY + ropeSway, 2, ropeEdge - ropeSway);
          ctx.drawImage(atlas, sourceX + start, sourceY + ropeBottom, end - start, deckTop - ropeBottom,
            bridgeX + x, bridgeY + ropeEdge, 2, deckEdge - ropeEdge);
          ctx.drawImage(atlas, sourceX + start, sourceY + deckTop, end - start, sourceHeight - deckTop,
            bridgeX + x, bridgeY + deckEdge, 2, bridgeHeight + deckSway - deckEdge);
        }
      },
    },
    gate: {
      object: 'Comporta do pântano',
      description: 'Fase 2 · A folha de madeira sobe pelo vão, com os pilares fixos.',
      draw(ctx, atlas, t) {
        ctx.save();
        ctx.translate(24, 24);
        ctx.scale(.28, .28);
        ctx.drawImage(atlas, 60, 0, 700, 510, 0, 0, 700, 510);
        const lift = Math.round((1 - Math.cos(t * Math.PI * 2)) * 111);
        const door = { x: 306, y: 226, width: 220, height: 263 };
        ctx.clearRect(door.x - 60, door.y, door.width, door.height);
        ctx.beginPath();
        ctx.rect(door.x - 60, door.y, door.width, door.height);
        ctx.clip();
        ctx.drawImage(atlas, door.x, door.y, door.width, door.height,
          door.x - 60, door.y - lift, door.width, door.height);
        ctx.restore();
      },
    },
    stump: {
      object: 'Plataforma de tronco',
      description: 'Fase 2 · O tronco oscila levemente com a água.',
      draw(ctx, atlas, t) {
        const y = 56 + Math.round(Math.sin(t * Math.PI * 2) * 4);
        ctx.drawImage(atlas, 342, 670, 200, 152, 60, y, 120, 91);
      },
    },
  };

  async function loadStructureDemo(key) {
    const request = ++loadRequest;
    const demo = demos[key];
    if (!demo) return;
    try {
      const atlas = new Image();
      atlas.src = './src/scenarios/stage2/assets/obstacles.png';
      await atlas.decode();
      const width = 240, height = 176, frames = 12;
      const canvas = document.createElement('canvas');
      canvas.width = width * frames;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      for (let frame = 0; frame < frames; frame++) {
        ctx.save();
        ctx.translate(frame * width, 0);
        demo.draw(ctx, atlas, frame / frames);
        ctx.restore();
      }
      const blob = await new Promise(resolve => canvas.toBlob(resolve));
      if (request !== loadRequest) return;
      if (!blob) throw new Error('Falha ao montar a spritesheet.');
      const file = new File([blob], `fase-2-${key}-previa.png`, { type: 'image/png' });
      $('fps').value = 8;
      loadImage(file, { ...demo, width, height });
    } catch {
      if (request === loadRequest) setStatus('Não foi possível abrir a prévia da estrutura.');
    }
  }

  function makeConfig() {
    return {
      arquivo: sheetFile?.name || '',
      objeto: $('targetObject').value,
      larguraQuadro: frameWidth(),
      alturaQuadro: frameHeight(),
      colunas: columns(),
      linhas: rows(),
      quadros: frameCount(),
      quadroInicial: sequenceStart,
      fps: positive('fps', 8),
      loop: $('loopToggle').checked,
    };
  }

  function exportConfig() {
    if (!sheetFile) return;
    const blob = new Blob([JSON.stringify(makeConfig(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sheetFile.name.replace(/\.[^.]+$/, '')}-animacao.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function markReady() {
    if (!sheetFile) return;
    exportConfig();
    setStatus(`Prévia de “${$('targetObject').value}” pronta. A spritesheet continua apenas nesta prévia local até você pedir para aplicar.`, true);
  }

  fileInput.addEventListener('change', event => loadImage(event.target.files?.[0]));
  $('structureDemo').addEventListener('change', event => loadStructureDemo(event.target.value));
  ['frameWidth', 'frameHeight', 'columns', 'frameCount'].forEach(id => $(id).addEventListener('input', () => {
    if (!image.naturalWidth) return;
    if (id === 'frameWidth') $('columns').value = String(Math.max(1, Math.floor(image.naturalWidth / frameWidth())));
    updateGeometry();
  }));
  $('fps').addEventListener('input', () => { previousFrameAt = performance.now(); });
  $('zoom').addEventListener('change', drawPreviewFrame);
  $('loopToggle').addEventListener('change', () => {
    $('loopStatus').innerHTML = $('loopToggle').checked ? '<i></i> LOOP ATIVO' : '<i></i> LOOP DESATIVADO';
    $('loopStatus').style.color = $('loopToggle').checked ? '#87d3ad' : '#a9abb0';
  });
  $('targetObject').addEventListener('change', () => {
    $('previewTitle').textContent = `Prévia · ${$('targetObject').value}`;
  });
  $('timeline').addEventListener('input', event => {
    playhead = Number(event.target.value) || 0;
    playing = false;
    drawPreviewFrame();
  });
  $('playBtn').addEventListener('click', () => { playing = true; previousFrameAt = performance.now(); });
  $('pauseBtn').addEventListener('click', () => { playing = false; });
  $('stopBtn').addEventListener('click', () => { playing = false; playhead = 0; drawPreviewFrame(); });
  $('exportBtn').addEventListener('click', exportConfig);
  $('approveBtn').addEventListener('click', markReady);
  $('sheetStage').addEventListener('click', event => {
    if (!image.naturalWidth || !grid.scale) return;
    const rect = sheetCanvas.getBoundingClientRect();
    const scale = Math.min(rect.width / sheetCanvas.width, rect.height / sheetCanvas.height);
    const x = (event.clientX - rect.left - (rect.width - sheetCanvas.width * scale) / 2) / scale;
    const y = (event.clientY - rect.top - (rect.height - sheetCanvas.height * scale) / 2) / scale;
    const col = Math.floor((x - grid.x) / (frameWidth() * grid.scale));
    const row = Math.floor((y - grid.y) / (frameHeight() * grid.scale));
    const frame = row * columns() + col;
    if (col >= 0 && col < columns() && row >= 0 && frame < totalFrames()) {
      sequenceStart = frame;
      playhead = 0;
      selectedFrame = frame;
      $('frameCount').value = String(Math.min(frameCount(), sequenceCapacity()));
      playing = false;
      updateGeometry();
    }
  });
  $('sheetStage').addEventListener('dragover', event => event.preventDefault());
  $('sheetStage').addEventListener('drop', event => {
    event.preventDefault();
    loadImage(event.dataTransfer.files?.[0]);
  });
  window.addEventListener('resize', drawSheet);
  requestAnimationFrame(animationLoop);
  const demoKey = new URLSearchParams(location.search).get('estrutura') || 'bridge';
  if (Object.hasOwn(demos, demoKey)) {
    $('structureDemo').value = demoKey;
    void loadStructureDemo(demoKey);
  }
})();
