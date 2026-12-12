const ASSETS = {
  bite: { label: 'Mordida', src: './assets/priest-spider-bite.png', columns: 4, rows: 2 },
  web: { label: 'Teia', src: './assets/priest-spider-web.png', columns: 4, rows: 2 },
  death: { label: 'Morte', src: './assets/priest-spider-death.png', columns: 4, rows: 2 }
};

const $ = (selector) => document.querySelector(selector);
const controls = Object.fromEntries(['columns','rows','offsetX','offsetY','gapX','gapY','frameStart','frameEnd','fps','scale','reverseOrder','flipX','showGrid'].map(id => [id, $(`#${id}`)]));
const sheetCanvas = $('#sheetCanvas');
const sheetContext = sheetCanvas.getContext('2d');
const animationCanvas = $('#animationCanvas');
const animationContext = animationCanvas.getContext('2d');
let activeSheet = 'bite';
let image = new Image();
let frame = 0;
let playing = false;
let lastFrameAt = 0;
let raf = 0;

function stateKey(){ return `balloonForestSpriteViewer:${activeSheet}`; }
function frameCount(){ return Math.max(1, Number(controls.columns.value) * Number(controls.rows.value)); }
function range(){
  const count = frameCount();
  const start = Math.max(0, Math.min(count - 1, Number(controls.frameStart.value) - 1));
  const end = Math.max(start, Math.min(count - 1, Number(controls.frameEnd.value) - 1));
  return {start, end};
}
function frameRect(index){
  const cols = Math.max(1, Number(controls.columns.value) || 1);
  const rows = Math.max(1, Number(controls.rows.value) || 1);
  const gapsX = Math.max(0, Number(controls.gapX.value) || 0);
  const gapsY = Math.max(0, Number(controls.gapY.value) || 0);
  const x0 = Math.max(0, Number(controls.offsetX.value) || 0);
  const y0 = Math.max(0, Number(controls.offsetY.value) || 0);
  const cellW = (image.naturalWidth - x0 * 2 - gapsX * (cols - 1)) / cols;
  const cellH = (image.naturalHeight - y0 * 2 - gapsY * (rows - 1)) / rows;
  const col = controls.reverseOrder.checked ? Math.floor(index / rows) : index % cols;
  const row = controls.reverseOrder.checked ? index % rows : Math.floor(index / cols);
  return {x:x0 + col * (cellW + gapsX), y:y0 + row * (cellH + gapsY), w:cellW, h:cellH};
}
function save(){
  const data = {};
  for (const [id, input] of Object.entries(controls)) data[id] = input.type === 'checkbox' ? input.checked : input.value;
  localStorage.setItem(stateKey(), JSON.stringify(data));
}
function load(){
  const data = JSON.parse(localStorage.getItem(stateKey()) || '{}');
  for (const [id, value] of Object.entries(data)) if (controls[id]) controls[id][controls[id].type === 'checkbox' ? 'checked' : 'value'] = value;
  const asset = ASSETS[activeSheet];
  if (!data.columns) controls.columns.value = asset.columns;
  if (!data.rows) controls.rows.value = asset.rows;
  controls.frameStart.value = Math.min(Number(controls.frameStart.value) || 1, frameCount());
  controls.frameEnd.value = frameCount();
  frame = Math.max(0, Number(controls.frameStart.value) - 1);
}
function paintSheet(){
  if (!image.complete || !image.naturalWidth) return;
  const viewport = $('#sheetViewport');
  const maxW = Math.max(320, viewport.clientWidth - 24);
  const displayScale = Math.min(1, maxW / image.naturalWidth);
  sheetCanvas.width = Math.round(image.naturalWidth * displayScale);
  sheetCanvas.height = Math.round(image.naturalHeight * displayScale);
  sheetCanvas.style.width = `${sheetCanvas.width}px`;
  sheetCanvas.style.height = `${sheetCanvas.height}px`;
  sheetContext.imageSmoothingEnabled = false;
  sheetContext.drawImage(image, 0, 0, sheetCanvas.width, sheetCanvas.height);
  if (controls.showGrid.checked){
    const {start,end} = range();
    for (let i=0;i<frameCount();i++){
      const r=frameRect(i), scale=displayScale;
      const selected=i===frame;
      sheetContext.lineWidth=selected?3:1;
      sheetContext.strokeStyle=selected?'#ffe078':'rgba(80,220,210,.85)';
      sheetContext.fillStyle=selected?'rgba(255,208,90,.10)':'rgba(28,230,210,.025)';
      sheetContext.fillRect(r.x*scale,r.y*scale,r.w*scale,r.h*scale);
      sheetContext.strokeRect(r.x*scale,r.y*scale,r.w*scale,r.h*scale);
      sheetContext.fillStyle=i>=start&&i<=end?'#fff0bd':'#c3c7cc';
      sheetContext.font=`bold ${Math.max(12,14*scale)}px system-ui`;
      sheetContext.fillText(String(i+1),r.x*scale+6,r.y*scale+Math.max(16,19*scale));
    }
  }
}
function paintFrame(){
  if (!image.complete || !image.naturalWidth) return;
  const r=frameRect(frame);
  const scale=Math.max(.1,Number(controls.scale.value)||1);
  const width=Math.max(1,Math.round(r.w*scale)), height=Math.max(1,Math.round(r.h*scale));
  animationCanvas.width=width; animationCanvas.height=height;
  animationCanvas.style.width=`${Math.min(width,900)}px`;
  animationCanvas.style.height=`${Math.min(height,700)}px`;
  animationContext.clearRect(0,0,width,height);
  animationContext.imageSmoothingEnabled=false;
  if(controls.flipX.checked){animationContext.translate(width,0);animationContext.scale(-1,1);}
  animationContext.drawImage(image,r.x,r.y,r.w,r.h,0,0,width,height);
  animationContext.setTransform(1,0,0,1,0,0);
  $('#frameLabel').textContent=`Quadro ${frame+1} / ${frameCount()}`;
  $('#scrubber').max=String(frameCount());
  $('#scrubber').value=String(frame+1);
  paintSheet();
}
function chooseSheet(name){
  activeSheet=name;
  document.querySelectorAll('.sheet-tab').forEach(button=>button.classList.toggle('active',button.dataset.sheet===name));
  if(playing) pause();
  load();
  image=new Image();
  image.onload=()=>{
    $('#image-meta').textContent=`${image.naturalWidth} × ${image.naturalHeight} px`;
    animationCanvas.width=672; animationCanvas.height=756;
    paintFrame();
  };
  image.onerror=()=>{$('#image-meta').textContent='Não foi possível carregar a imagem';};
  image.src=ASSETS[name].src;
}
function moveFrame(delta){
  const {start,end}=range();
  frame=frame+delta>end?start:frame+delta<start?end:frame+delta;
  paintFrame();
}
function animate(now){
  if(!playing)return;
  const delay=1000/Math.max(1,Number(controls.fps.value)||8);
  if(now-lastFrameAt>=delay){moveFrame(1);lastFrameAt=now;}
  raf=requestAnimationFrame(animate);
}
function play(){playing=true;$('#playPause').textContent='❚❚ Pausar';$('#play-status').textContent='Reproduzindo';lastFrameAt=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(animate);}
function pause(){playing=false;$('#playPause').textContent='▶ Reproduzir';$('#play-status').textContent='Pausada';cancelAnimationFrame(raf);}

document.querySelectorAll('.sheet-tab').forEach(button=>button.addEventListener('click',()=>chooseSheet(button.dataset.sheet)));
Object.values(controls).forEach(control=>control.addEventListener('input',()=>{save();if(control===controls.columns||control===controls.rows)controls.frameEnd.value=frameCount();frame=Math.min(frame,frameCount()-1);paintFrame();}));
$('#playPause').addEventListener('click',()=>playing?pause():play());
$('#stepBack').addEventListener('click',()=>{pause();moveFrame(-1);});
$('#stepForward').addEventListener('click',()=>{pause();moveFrame(1);});
$('#reset').addEventListener('click',()=>{pause();frame=range().start;paintFrame();});
$('#scrubber').addEventListener('input',event=>{pause();frame=Number(event.target.value)-1;paintFrame();});
sheetCanvas.addEventListener('click',event=>{
  const bounds=sheetCanvas.getBoundingClientRect();
  const x=(event.clientX-bounds.left)*sheetCanvas.width/bounds.width;
  const y=(event.clientY-bounds.top)*sheetCanvas.height/bounds.height;
  for(let i=0;i<frameCount();i++){const r=frameRect(i),s=sheetCanvas.width/image.naturalWidth;if(x>=r.x*s&&x<=(r.x+r.w)*s&&y>=r.y*s&&y<=(r.y+r.h)*s){pause();frame=i;paintFrame();break;}}
});
window.addEventListener('resize',paintSheet);
window.addEventListener('keydown',event=>{
  if(event.target instanceof HTMLInputElement)return;
  if(event.code==='Space'){event.preventDefault();playing?pause():play();}
  if(event.code==='ArrowRight'){pause();moveFrame(1);}
  if(event.code==='ArrowLeft'){pause();moveFrame(-1);}
});
chooseSheet(activeSheet);
