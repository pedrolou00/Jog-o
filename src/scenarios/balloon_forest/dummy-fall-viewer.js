const $ = (selector) => document.querySelector(selector);
const image = new Image();
image.src = './assets/falling-dummies-sheet.jpeg';

const ids = ['columns', 'rows', 'marginX', 'marginY', 'gapX', 'gapY', 'fps', 'scale', 'gravity', 'spawnDelay', 'showGrid', 'chroma'];
const controls = Object.fromEntries(ids.map((id) => [id, $(`#${id}`)]));
const sheetCanvas = $('#sheetCanvas');
const sheetCtx = sheetCanvas.getContext('2d');
const fallCanvas = $('#fallCanvas');
const ctx = fallCanvas.getContext('2d');
const sourceCanvas = document.createElement('canvas');
const sourceCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
let keyedCanvas = null;
let frames = [];
let actors = [];
let paused = false;
let launched = false;
let lastTime = 0;
let elapsed = 0;
let animationFrame = 0;

function value(id, fallback = 0) {
  const number = Number(controls[id].value);
  return Number.isFinite(number) ? number : fallback;
}

function buildKeyedImage() {
  sourceCanvas.width = image.naturalWidth;
  sourceCanvas.height = image.naturalHeight;
  sourceCtx.clearRect(0, 0, sourceCanvas.width, sourceCanvas.height);
  sourceCtx.drawImage(image, 0, 0);
  if (!controls.chroma.checked) {
    keyedCanvas = image;
    return;
  }

  const pixels = sourceCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const greenExcess = g - Math.max(r, b);
    if (g > 90 && greenExcess > 24 && g > r * 1.25 && g > b * 1.2) {
      data[i + 3] = greenExcess > 78 ? 0 : Math.round(data[i + 3] * (1 - (greenExcess - 24) / 54));
    }
  }
  sourceCtx.putImageData(pixels, 0, 0);
  keyedCanvas = sourceCanvas;
}

function frameRects() {
  if (!image.complete || !image.naturalWidth) return [];
  const columns = Math.max(1, value('columns', 6));
  const rows = Math.max(1, value('rows', 1));
  const marginX = Math.max(0, value('marginX'));
  const marginY = Math.max(0, value('marginY'));
  const gapX = Math.max(0, value('gapX'));
  const gapY = Math.max(0, value('gapY'));
  const cellW = (image.naturalWidth - 2 * marginX - gapX * (columns - 1)) / columns;
  const cellH = (image.naturalHeight - 2 * marginY - gapY * (rows - 1)) / rows;
  const source = controls.chroma.checked ? sourceCanvas : image;
  const result = [];

  for (let index = 0; index < columns * rows; index++) {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const cell = { x: marginX + col * (cellW + gapX), y: marginY + row * (cellH + gapY), w: cellW, h: cellH };
    const x = Math.max(0, Math.floor(cell.x));
    const y = Math.max(0, Math.floor(cell.y));
    const w = Math.max(1, Math.min(image.naturalWidth - x, Math.ceil(cell.w)));
    const h = Math.max(1, Math.min(image.naturalHeight - y, Math.ceil(cell.h)));
    let bounds = { left: 0, top: 0, right: w, bottom: h };

    if (controls.chroma.checked) {
      const data = sourceCtx.getImageData(x, y, w, h).data;
      let left = w;
      let top = h;
      let right = -1;
      let bottom = -1;
      for (let py = 0; py < h; py++) {
        for (let px = 0; px < w; px++) {
          if (data[(py * w + px) * 4 + 3] <= 20) continue;
          left = Math.min(left, px);
          top = Math.min(top, py);
          right = Math.max(right, px);
          bottom = Math.max(bottom, py);
        }
      }
      if (right >= left && bottom >= top) {
        const pad = 3;
        bounds = {
          left: Math.max(0, left - pad),
          top: Math.max(0, top - pad),
          right: Math.min(w, right + pad + 1),
          bottom: Math.min(h, bottom + pad + 1),
        };
      }
    }
    result.push({ ...cell, sourceX: x + bounds.left, sourceY: y + bounds.top, sourceW: bounds.right - bounds.left, sourceH: bounds.bottom - bounds.top });
  }
  return result;
}

function refreshFrames() {
  if (!image.complete || !image.naturalWidth) return;
  buildKeyedImage();
  frames = frameRects();
  $('#frameReadout').textContent = `${frames.length} quadros · grade ${value('columns', 6)} × ${value('rows', 1)}`;
  paintSheet();
  draw();
}

function paintSheet() {
  if (!image.complete || !image.naturalWidth) return;
  const viewportWidth = Math.max(300, $('#sheetViewport').clientWidth - 22);
  const scale = Math.min(1, viewportWidth / image.naturalWidth);
  sheetCanvas.width = Math.round(image.naturalWidth * scale);
  sheetCanvas.height = Math.round(image.naturalHeight * scale);
  sheetCanvas.style.width = `${sheetCanvas.width}px`;
  sheetCanvas.style.height = `${sheetCanvas.height}px`;
  sheetCtx.clearRect(0, 0, sheetCanvas.width, sheetCanvas.height);
  sheetCtx.imageSmoothingEnabled = false;
  sheetCtx.drawImage(controls.chroma.checked ? sourceCanvas : image, 0, 0, sheetCanvas.width, sheetCanvas.height);
  if (!controls.showGrid.checked) return;
  frames.forEach((frame, index) => {
    const x = frame.x * scale;
    const y = frame.y * scale;
    const w = frame.w * scale;
    const h = frame.h * scale;
    sheetCtx.fillStyle = 'rgba(28,230,210,.025)';
    sheetCtx.fillRect(x, y, w, h);
    sheetCtx.lineWidth = 2;
    sheetCtx.strokeStyle = '#f1cc73';
    sheetCtx.strokeRect(x, y, w, h);
    sheetCtx.fillStyle = '#fff0bd';
    sheetCtx.font = 'bold 15px system-ui';
    sheetCtx.fillText(String(index + 1), x + 6, y + 19);
  });
}

function newActors() {
  const laneCount = 8;
  const floor = fallCanvas.height - 42;
  const delay = Math.max(0, value('spawnDelay', 0.35));
  actors = Array.from({ length: laneCount }, (_, index) => ({
    id: index + 1,
    x: 75 + index * ((fallCanvas.width - 150) / (laneCount - 1)),
    y: -130 - index * 2,
    vy: 0,
    delay: index * delay,
    landed: false,
    bounce: 0,
    seed: index * 1.7,
  }));
  launched = true;
  elapsed = 0;
  $('#status').textContent = 'Os oito estão caindo';
  paused = false;
  $('#pause').textContent = 'Ⅱ Pausar';
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, fallCanvas.height);
  sky.addColorStop(0, '#1b2934');
  sky.addColorStop(0.68, '#6b8994');
  sky.addColorStop(1, '#b7c4b1');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, fallCanvas.width, fallCanvas.height);
  ctx.fillStyle = 'rgba(235,244,227,.12)';
  for (let i = 0; i < 6; i++) {
    const x = i * 248 - 42;
    ctx.beginPath();
    ctx.ellipse(x + 86, 88 + (i % 3) * 28, 80, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const floor = fallCanvas.height - 42;
  ctx.fillStyle = '#283526';
  ctx.fillRect(0, floor, fallCanvas.width, 42);
  ctx.fillStyle = '#829257';
  ctx.fillRect(0, floor, fallCanvas.width, 5);
  ctx.fillStyle = '#a18a5c';
  ctx.fillRect(0, floor + 13, fallCanvas.width, 29);
  ctx.fillStyle = 'rgba(20,24,24,.32)';
  for (let x = 12; x < fallCanvas.width; x += 48) ctx.fillRect(x, floor + 18, 18, 2);
}

function drawActor(actor, frameIndex, scale) {
  const frame = frames[frameIndex];
  if (!frame || frame.sourceW <= 0 || frame.sourceH <= 0) return;
  const width = frame.sourceW * scale;
  const height = frame.sourceH * scale;
  const sway = actor.landed ? 0 : Math.sin(elapsed * 7 + actor.seed) * 3;
  const angle = actor.landed ? actor.bounce : Math.sin(elapsed * 5 + actor.seed) * 0.035;
  const drawX = actor.x + sway;
  const drawY = actor.y - height;
  ctx.save();
  ctx.translate(drawX, actor.y);
  ctx.rotate(angle);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(keyedCanvas, frame.sourceX, frame.sourceY, frame.sourceW, frame.sourceH, -width / 2, -height, width, height);
  ctx.restore();
}

function draw() {
  if (!image.complete || !frames.length) return;
  ctx.clearRect(0, 0, fallCanvas.width, fallCanvas.height);
  drawBackground();
  const scale = Math.max(0.1, Math.min(1.5, value('scale', 0.38)));
  const fps = Math.max(1, value('fps', 8));
  actors.forEach((actor) => {
    if (!launched || elapsed < actor.delay) return;
    const localTime = Math.max(0, elapsed - actor.delay);
    const frameIndex = actor.landed ? Math.max(0, frames.length - 1) : Math.floor(localTime * fps) % frames.length;
    drawActor(actor, frameIndex, scale);
    ctx.fillStyle = 'rgba(15,20,18,.72)';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(`Boneco ${actor.id}`, actor.x, Math.min(fallCanvas.height - 52, actor.y + 15));
  });
}

function update(dt) {
  if (!launched) return;
  elapsed += dt;
  const gravity = Math.max(100, value('gravity', 950));
  const floor = fallCanvas.height - 42;
  const scale = Math.max(0.1, Math.min(1.5, value('scale', 0.38)));
  actors.forEach((actor) => {
    if (actor.landed || elapsed < actor.delay) return;
    actor.vy = Math.min(1050, actor.vy + gravity * dt);
    actor.y += actor.vy * dt;
    const frame = frames[Math.floor(Math.max(0, elapsed - actor.delay) * Math.max(1, value('fps', 8))) % frames.length];
    if (actor.y >= floor) {
      actor.y = floor;
      actor.vy *= -0.18;
      actor.bounce = (actor.bounce || 0) + 0.018;
      if (Math.abs(actor.vy) < 48) {
        actor.vy = 0;
        actor.landed = true;
        actor.bounce = 0;
      }
    }
  });
  if (actors.length === 8 && actors.every((actor) => actor.landed)) $('#status').textContent = 'Todos chegaram ao chão';
}

function loop(now) {
  if (!lastTime) lastTime = now;
  const dt = Math.min(0.04, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  if (!paused) update(dt);
  draw();
  animationFrame = requestAnimationFrame(loop);
}

function handleControls() {
  if (!image.complete || !image.naturalWidth) return;
  const previousFrameCount = frames.length;
  refreshFrames();
  if (previousFrameCount !== frames.length && launched) newActors();
}

image.onload = () => {
  $('#imageMeta').textContent = `${image.naturalWidth} × ${image.naturalHeight} px · JPEG original`;
  refreshFrames();
  newActors();
  cancelAnimationFrame(animationFrame);
  animationFrame = requestAnimationFrame(loop);
};
image.onerror = () => { $('#imageMeta').textContent = 'Não foi possível carregar a imagem'; };

Object.values(controls).forEach((control) => control.addEventListener('input', handleControls));
$('#drop').addEventListener('click', newActors);
$('#pause').addEventListener('click', () => {
  paused = !paused;
  $('#pause').textContent = paused ? '▶ Retomar' : 'Ⅱ Pausar';
  if (!launched) $('#status').textContent = 'Prévia pausada';
});
$('#reset').addEventListener('click', () => {
  launched = false;
  actors = [];
  elapsed = 0;
  $('#status').textContent = 'Pronta para soltar';
  draw();
});
window.addEventListener('resize', paintSheet);
