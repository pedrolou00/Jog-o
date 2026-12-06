// ============================================================
// UI [NICOLAS]: IDENTIDADE VISUAL E PRIMITIVOS DE INTERFACE HD
// ============================================================
window.K8 = window.K8 || {};
K8.UI = K8.UI || {};

K8.UI.Theme = (function () {
  const FONT_FAMILY = '"Segoe UI", Tahoma, sans-serif';

  const COLORS = {
    bgDark: 'rgba(10, 15, 30, 0.88)',
    panelDark: 'rgba(9, 9, 11, 0.84)',
    gold: '#facc15',
    goldLight: '#fef08a',
    slate: '#475569',
    textMain: '#f8fafc',
    textMuted: '#94a3b8',
    accentGreen: '#22c55e',
    accentRed: '#ef4444',
    accentCyan: '#38bdf8',
  };

  function box(uiCtx, x, y, w, h, bg, border, radius) {
    const r = radius || 6;
    uiCtx.fillStyle = bg || COLORS.bgDark;
    uiCtx.strokeStyle = border || COLORS.gold;
    uiCtx.lineWidth = 2;
    uiCtx.beginPath();
    uiCtx.roundRect(x, y, w, h, r);
    uiCtx.fill();
    uiCtx.stroke();
  }

  function text(uiCtx, txt, x, y, size, color, align, weight) {
    uiCtx.font = `${weight || '700'} ${size}px ${FONT_FAMILY}`;
    uiCtx.textAlign = align || 'center';
    uiCtx.fillStyle = 'rgba(0,0,0,0.85)';
    uiCtx.fillText(txt, x + 2, y + 2);
    uiCtx.fillStyle = color || COLORS.textMain;
    uiCtx.fillText(txt, x, y);
  }

  function wrapText(uiCtx, txt, x, y, maxW, lineH, size, color, align, weight) {
    uiCtx.font = `${weight || '600'} ${size}px ${FONT_FAMILY}`;
    uiCtx.textAlign = align || 'left';
    const words = String(txt || '').split(' ');
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (uiCtx.measureText(test).width > maxW && line) {
        text(uiCtx, line, x, curY, size, color, align, weight);
        line = words[i];
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line) text(uiCtx, line, x, curY, size, color, align, weight);
  }

  return { COLORS, box, text, wrapText };
})();
