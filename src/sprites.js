// ============================================================
// REINO 8-BIT - Motor de Sprites Pixel Art Refinado (Multi-Quadros)
// ============================================================
window.K8 = window.K8 || {};

K8.Sprites = (function () {
  const cache = {};

  function shadeColor(hex, amt) {
    let c = hex.replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    const num = parseInt(c, 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + amt));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amt));
    const b = Math.min(255, Math.max(0, (num & 0xff) + amt));
    return `rgb(${r},${g},${b})`;
  }

  // Adiciona contorno escuro automatico e gera variações de quadro
  function buildCanvas(rows, pal, flipX, addOutline) {
    const h = rows.length;
    const w = rows[0].length;
    const pad = addOutline ? 1 : 0;
    const cw = w + pad * 2;
    const ch = h + pad * 2;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');

    const grid = [];
    for (let y = 0; y < h; y++) {
      grid[y] = [];
      for (let x = 0; x < w; x++) {
        const chCode = rows[y][x];
        grid[y][x] = (chCode !== '.' && pal[chCode]) ? pal[chCode] : null;
      }
    }

    if (addOutline) {
      g.fillStyle = '#09090f';
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!grid[y][x]) continue;
          const dx = (flipX ? w - 1 - x : x) + pad;
          const dy = y + pad;
          const nbs = [
            [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1],
          ];
          nbs.forEach(([nx, ny]) => {
            if (nx < 0 || nx >= w || ny < 0 || ny >= h || !grid[ny][nx]) {
              const ox = (flipX ? w - 1 - nx : nx) + pad;
              const oy = ny + pad;
              g.fillRect(ox, oy, 1, 1);
            }
          });
          // Evitar lint unused
          void dx; void dy;
        }
      }
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const col = grid[y][x];
        if (!col) continue;
        g.fillStyle = col;
        const drawX = (flipX ? w - 1 - x : x) + pad;
        g.fillRect(drawX, y + pad, 1, 1);
      }
    }
    return c;
  }

  function registerSprite(key, rows, pal, outline) {
    const useOutline = outline !== false;
    const cR = buildCanvas(rows, pal, false, useOutline);
    const cL = buildCanvas(rows, pal, true, useOutline);
    cache[key] = {
      right: cR,
      left: cL,
      w: cR.width,
      h: cR.height,
    };
  }

  // Gera variantes de caminhada (deslocando pernas e capa) para sprites 18x22
  function makeWalkFrames(baseRows) {
    const f1 = baseRows.slice();
    const f2 = baseRows.slice();
    const h = baseRows.length;
    // Alterna as 3 ultimas linhas (pernas e botas) para animar passo
    if (h >= 20) {
      f1[h - 3] = f1[h - 3].replace(/^(\.+)(.{2,4})\.\.(.{2,4})/, '$1.$2...$3');
      f1[h - 2] = baseRows[h - 2].slice(1) + '.';
      f1[h - 1] = baseRows[h - 1].slice(1) + '.';

      f2[h - 2] = '.' + baseRows[h - 2].slice(0, -1);
      f2[h - 1] = '.' + baseRows[h - 1].slice(0, -1);
    }
    return { idle: baseRows, walk1: f1, walk2: f2 };
  }

  // Sprites detalhados 18x22 dos 8 personagens
  // Legenda:
  // S = pele, s = sombra pele
  // H = chapeu/elmo, h = sombra chapeu
  // R = manto/armadura, r = sombra armadura
  // T = detalhe/ouro, t = capa secundaria
  // W = arma/cajado, w = cabo/madeira
  // G = gema/brilho, E = olho, B = bota, C = cabelo/barba
  const HERO_GRIDS = {
    // 1. Ignis, o Piromante (chapeu pontudo flamejante, barba, cajado com chama)
    ignis: [
      '.......GG.........',
      '......HHHH........',
      '.....HHHHHh.......',
      '....HHHHHHh.......',
      '...TTTTTTTT.......',
      '..HHHHHHHHHh......',
      '.....SSSSs........',
      '....SSESSES.......',
      '.....CCCCs........',
      '....CCCCCC........',
      '...RRRRRRRR...GG..',
      '..tRRRRTRRRR.GGGG.',
      '..tRRRRTRRRRw.GG..',
      '..tRRRRRRRRRw.....',
      '...RRRRRRRrrw.....',
      '...RRRRRRRrrw.....',
      '...RRRRRRR..w.....',
      '....RR..RR..w.....',
      '....rr..rr..w.....',
      '...BBB..BBB.w.....',
      '..BBBB..BBBB......',
      '..................',
    ],
    // 2. Lyra, a Arcana (diadema estelar, cabelo longo prateado, cristal flutuante)
    lyra: [
      '.......GG.........',
      '.....TTTTTT.......',
      '....HHHHHHHH......',
      '...CCSSSSSSCC.....',
      '...CCSESSESCC.....',
      '...CCSSSSSSCC.....',
      '....CCCCCCCC......',
      '...tRRRRRRRR..GG..',
      '..ttRRRRTRRR.GGGG.',
      '..tRRRRRTRRRw.GG..',
      '..tRRRRRRRRRw.....',
      '...RRRRRRRrrw.....',
      '...RRRRRRRrrw.....',
      '...RRRRRRR..w.....',
      '....RR..RR..w.....',
      '....rr..rr..w.....',
      '...BBB..BBB.w.....',
      '..BBBB..BBBB......',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
    // 3. Kael, o Cacador (capuz florestal, capa, aljava, arco longo)
    kael: [
      '.......GG.........',
      '.....HHHHHH.......',
      '....HHHHHHHH......',
      '...HHSSSSSSh......',
      '...HHSESSESh......',
      '....hSSSSSS.......',
      '..ttRRRRRRRR.ww...',
      '.ttRRRRRTRRRw..w..',
      '.tRRRRRRTRRRw...w.',
      '.tRRRRRRRRRRw...G.',
      '..tRRRRRRRRrw...w.',
      '...RRRRRRRRrw..w..',
      '...RRRRRRRR.www...',
      '....RR..RR........',
      '....rr..rr........',
      '...BBB..BBB.......',
      '..BBBB..BBBB......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
    // 4. Vesper, a Atiradora (chapeu com pluma, capa carmesim, besta)
    vesper: [
      '....GG............',
      '.....HHHHHHH......',
      '...HHHHHHHHHHh....',
      '....HSSSSSSh......',
      '....HSESSESh......',
      '.....SSSSSS.......',
      '..ttRRRRRRRR......',
      '.ttRRRRRTRRR......',
      '.tRRRRRRTRRRwwWG..',
      '.tRRRRRRRRRRwww...',
      '..tRRRRRRRrr.w....',
      '...RRRRRRRrr......',
      '...RRRRRRR........',
      '....RR..RR........',
      '....rr..rr........',
      '...BBB..BBB.......',
      '..BBBB..BBBB......',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
    // 5. Theron, Lamina Solar (elmo emplumado, ombreiras, espada grande)
    theron: [
      '.....GGGGGG.......',
      '....HHHHHHHH......',
      '...HHHHGGHHHH...W.',
      '...HHSSSSSShH...W.',
      '...HHSESSEShH..WW.',
      '....hSSSSSSh...WW.',
      '..TTRRRRRRRRTT.WW.',
      '.tRRRRRTRRRRRR.WW.',
      '.tRRRRRTRRRRRRwGW.',
      '.tRRRRRRRRRRRRwGG.',
      '..tRRRRRRRRRrr.w..',
      '...RRRRRRRRRrr....',
      '...RRRRRRRR.......',
      '....RR...RR.......',
      '....rr...rr.......',
      '...BBB...BBB......',
      '..BBBB...BBBB.....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
    // 6. Kira, a Valquiria (elmo alado, tranca escarlate, lanca longa)
    kira: [
      '..GG........GG....',
      '..TTHHHHHHHHTT....',
      '...HHHHHHHHHH...G.',
      '...CCSSSSSSCC..WW.',
      '...CCSESSESCC..WW.',
      '...CCSSSSSSCC...w.',
      '..tTRRRRRRRRTt..w.',
      '..tRRRRTRRRRRt..w.',
      '..tRRRRTRRRRRw..w.',
      '...RRRRRRRRRRw..w.',
      '...RRRRRRRRrrw..w.',
      '...RRRRRRRRrr...w.',
      '....RR...RR.....w.',
      '....rr...rr.....w.',
      '...BBB...BBB......',
      '..BBBB...BBBB.....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
    // 7. Bram, o Bastiao (elmo pesado, martelo + escudo torre)
    bram: [
      '....GGGGGGGG......',
      '...HHHHHHHHHH.....',
      '..HHHHHTTHHHHH....',
      '..HHHSSSSSSHHH....',
      '..HHHSESSESHHH....',
      '..HHHHHHHHHHHH....',
      '.TTRRRRRRRRRRTT...',
      '.RRRRRTTTTRRRWWT..',
      '.RRRRRTTTTRRRWWTT.',
      '.RRRRRRRRRRRRWWGT.',
      '.RRRRRRRRRRRRWWTT.',
      '..RRRRRRRRRRRWWTT.',
      '..RRRRRRRRRRRWWTT.',
      '...RRR...RRR.TTT..',
      '...rrr...rrr......',
      '..BBBB...BBBB.....',
      '.BBBBB...BBBBB....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
    // 8. Torin, o Colosso (elmo com chifres, barba, escudo runico gigante)
    torin: [
      '.GG..........GG...',
      '.TTHHHHHHHHHHTT...',
      '..HHHHHTTHHHHH....',
      '..HHHSSSSSSHHH....',
      '..HHHSESSESHHH....',
      '..HHHCCCCCCCHH....',
      '.TTRRRCCCCCRRTT...',
      '.RRRRRTTTTRRRTTT..',
      '.RRRRRTTTTRRRTGGT.',
      '.RRRRRRRRRRRRTGGT.',
      '.RRRRRRRRRRRRTGGT.',
      '..RRRRRRRRRRRTTGT.',
      '..RRRRRRRRRRRTTT..',
      '...RRR...RRR......',
      '...rrr...rrr......',
      '..BBBB...BBBB.....',
      '.BBBBB...BBBBB....',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
    ],
  };

  // Padroniza altura para 22 linhas
  Object.keys(HERO_GRIDS).forEach((id) => {
    const g = HERO_GRIDS[id];
    // Alinha para que os pes toquem a penultima linha
    const nonEmpty = g.filter((r) => r.replace(/\./g, '').length > 0);
    while (nonEmpty.length < 20) nonEmpty.unshift('..................');
    HERO_GRIDS[id] = nonEmpty;
  });

  const VILLAGER_GRIDS = {
    idle: [
      '.....HHHHH.....',
      '....HHHHHHH....',
      '..HHHHHHHHHHH..',
      '....SSSSSSs....',
      '....SSESSES....',
      '.....SSSSs.....',
      '....TTTTTTT....',
      '...TTTTTTTTT...',
      '...TTtCCCtTT...',
      '...TTTTTTTTT...',
      '....TTTtTTT....',
      '....TT...TT....',
      '....tt...tt....',
      '....BB...BB....',
      '...BBB...BBB...',
    ],
    archer: [
      '.....GGGGG.....',
      '....GGGGGGG....',
      '...GGGGGGGGG...',
      '...GGSSSSSSg...',
      '...GGSESSESg...',
      '....gSSSSSs....',
      '..CCGGGGGGG.ww.',
      '..CCGGGtGGGw..w',
      '...GGGGtGGGw..w',
      '...GGGGGGGGw..w',
      '....GGGgGGG.ww.',
      '....GG...GG....',
      '....gg...gg....',
      '....BB...BB....',
      '...BBB...BBB...',
    ],
    builder: [
      '.....YYYYY.....',
      '....YYYYYYY....',
      '...YYYYYYYYY...',
      '....SSSSSSs....',
      '....SSESSES....',
      '.....SSSSs.....',
      '...TTTTTTTT.GG.',
      '...TTCCCCCT.GG.',
      '...TTCCCCCTw...',
      '...TTTTTTTTw...',
      '....TTTtTTT....',
      '....TT...TT....',
      '....tt...tt....',
      '....BB...BB....',
      '...BBB...BBB...',
    ],
    knight: [
      '.....RRRRR.....',
      '....MMMMMMM....',
      '...MMMMMMMMM...',
      '...MMSSSSSMm...',
      '...MMSESSESm...',
      '....MMMMMMm....',
      '..TTRRRRRRRT.W.',
      '..RRRRtRRRMM.W.',
      '..RRRRtRRRMGMW.',
      '...RRRRRRRMMMw.',
      '....RRRrrRMM...',
      '....RR...RR....',
      '....rr...rr....',
      '....BB...BB....',
      '...BBB...BBB...',
    ],
  };

  const GREED_GRIDS = {
    greedling: [
      '.....PP.....',
      '...PPPPPP...',
      '..PPPPPPPP..',
      '..PPWPPWPP..',
      '..PPPPPPPP..',
      '...PPWWPP...',
      '..PPPPPPPP..',
      '.PPpPPPPpPP.',
      '.PP.PPPP.PP.',
      '....PPPP....',
      '...PP..PP...',
      '..PP....PP..',
    ],
    masked: [
      '....WWWW....',
      '..WWWWWWWW..',
      '..WWRPPRWW..',
      '..WWWWWWWW..',
      '...PPPPPP...',
      '..PPPPPPPP..',
      '.PPpPPPPpPP.',
      '.PPP.PP.PPP.',
      '...PP..PP...',
      '..PP....PP..',
      '.PP......PP.',
    ],
    breeder: [
      '.....PPPPPP.....',
      '...PPPPPPPPPP...',
      '..PPWWPPPPWWPP..',
      '..PPPPPPPPPPPP..',
      '.PPPPWWWWWWPPPP.',
      '.PPpPPPPPPPPpPP.',
      'PPPPPPPPPPPPPPPP',
      'PPPP.PPPPPP.PPPP',
      'PPP..PPPPPP..PPP',
      '....PPP..PPP....',
      '...PPP....PPP...',
      '..PPP......PPP..',
      '.PPP........PPP.',
    ],
  };

  const HORSE_IDLE = [
    '..............CC......',
    '.............HHHH.....',
    '............HHHHHHH...',
    '............HHWHHHH...',
    '...........HHHHHH.....',
    '....CCHHHHHHHHHHH.....',
    '..CCHHHHHHTTHHHHH.....',
    '.CC.HHHHHHTTTHHHH.....',
    '.C..HHHHHHHHHHHH......',
    '....HH..HH....HH..HH..',
    '....HH..HH....HH..HH..',
    '....BB..BB....BB..BB..',
  ];

  const HORSE_GALLOP = [
    '..............CC......',
    '.............HHHH.....',
    '............HHHHHHH...',
    '............HHWHHHH...',
    '...........HHHHHH.....',
    '....CCHHHHHHHHHHH.....',
    '..CCHHHHHHTTHHHHH.....',
    '.CC.HHHHHHTTTHHHH.....',
    '.C..HHHHHHHHHHHH......',
    '...HH....HH..HH....HH.',
    '..HH......HHHH......HH',
    '..BB.......BB.......BB',
  ];

  const RABBIT_ROWS = [
    '..W..W.',
    '..W..W.',
    '.WWWWW.',
    '.WWEWW.',
    'WWWWWW.',
    '.WWwW..',
    '.W..W..',
  ];

  const DEER_ROWS = [
    '........T.T.T.',
    '.........H.H..',
    '........HHHH..',
    '.......HHHHHH.',
    '.......HHWHH..',
    '..HHHHHHHHH...',
    '.HHHwHHHHHH...',
    'HHHHHHHHHH....',
    '.HH....HH.....',
    '.HH....HH.....',
    '.BB....BB.....',
  ];

  function init() {
    if (Object.keys(cache).length > 0) return;

    K8.CLASSES.forEach((cls) => {
      cls.characters.forEach((ch) => {
        const base = HERO_GRIDS[ch.id];
        const pal = {
          S: ch.palette.skin,
          s: shadeColor(ch.palette.skin, -28),
          E: '#0f172a',
          H: ch.palette.hat,
          h: shadeColor(ch.palette.hat, -28),
          R: ch.palette.robe,
          r: shadeColor(ch.palette.robe, -32),
          T: ch.palette.trim,
          t: shadeColor(ch.palette.robe, -42),
          W: ch.palette.staff,
          w: '#78350f',
          G: ch.palette.gem,
          C: ch.palette.hair,
          B: '#1e293b',
        };
        const frames = makeWalkFrames(base);
        registerSprite('hero_' + ch.id + '_idle', frames.idle, pal, true);
        registerSprite('hero_' + ch.id + '_walk1', frames.walk1, pal, true);
        registerSprite('hero_' + ch.id + '_walk2', frames.walk2, pal, true);
      });
    });

    // Aldeoes detalhados com contorno e animacao de caminhada
    const registerNpc = (role, grid, pal) => {
      const f1 = grid.slice();
      const h = f1.length;
      f1[h - 2] = grid[h - 2].slice(1) + '.';
      f1[h - 1] = grid[h - 1].slice(1) + '.';
      registerSprite('villager_' + role + '_idle', grid, pal, true);
      registerSprite('villager_' + role + '_walk1', f1, pal, true);
    };

    registerNpc('idle', VILLAGER_GRIDS.idle, {
      H: '#ca8a04', S: '#f3c6a5', s: '#d6a482', E: '#1e1b4b', T: '#a8a29e', t: '#78716c', C: '#78350f', B: '#44403c',
    });
    registerNpc('archer', VILLAGER_GRIDS.archer, {
      G: '#16a34a', g: '#14532d', S: '#f3c6a5', s: '#d6a482', E: '#1e1b4b', T: '#166534', t: '#14532d', C: '#92400e', w: '#d97706', B: '#44403c',
    });
    registerNpc('builder', VILLAGER_GRIDS.builder, {
      Y: '#eab308', S: '#f3c6a5', s: '#d6a482', E: '#1e1b4b', T: '#b45309', t: '#78350f', C: '#713f12', G: '#cbd5e1', w: '#92400e', B: '#44403c',
    });
    registerNpc('knight', VILLAGER_GRIDS.knight, {
      R: '#dc2626', r: '#7f1d1d', M: '#cbd5e1', m: '#64748b', S: '#f3c6a5', E: '#1e1b4b', T: '#facc15', t: '#991b1b', G: '#facc15', W: '#f1f5f9', w: '#78350f', B: '#334155',
    });

    // Ganancia detalhada com contorno
    registerSprite('greed_greedling', GREED_GRIDS.greedling, {
      P: '#9333ea', p: '#581c87', W: '#f0abfc',
    }, true);
    registerSprite('greed_masked', GREED_GRIDS.masked, {
      P: '#6b21a8', p: '#3b0764', W: '#f8fafc', R: '#ef4444',
    }, true);
    registerSprite('greed_breeder', GREED_GRIDS.breeder, {
      P: '#581c87', p: '#2e1065', W: '#fb7185',
    }, true);

    // Cavalo (idle + galope) e animais
    const horsePal = { H: '#92400e', C: '#451a03', T: '#facc15', W: '#fef08a', B: '#1c1917' };
    registerSprite('horse_idle', HORSE_IDLE, horsePal, true);
    registerSprite('horse_gallop', HORSE_GALLOP, horsePal, true);

    registerSprite('rabbit', RABBIT_ROWS, {
      W: '#f5f5f4', w: '#d6d3d1', E: '#ef4444',
    }, true);
    registerSprite('deer', DEER_ROWS, {
      H: '#b45309', h: '#78350f', w: '#fde68a', T: '#d6d3d1', W: '#1c1917', B: '#451a03',
    }, true);

    // BOSS TESTE: Personagem careca com farda verde militar
    const BOSS_IDLE = [
      '.......WWWWSS.........',
      '......WWSSSSSSs.......',
      '.....WSSSSSSSSss......',
      '.....SSSSSSSsSss......',
      '.....SSBBSSBBSSs......',
      '.....SSESSESSSss......',
      '......SSSSSSSSs.......',
      '.......sBBBBss........',
      '....TTGGGGGGGGTT......',
      '...TLLGGGGGGGGLLT.....',
      '...GGGGTTGGTTGGGG.....',
      '..GGGGGGGGGGGGGGGG....',
      '..GGgGGGGGGGGGGgGG.RR.',
      '..GGgGGBBTTBBGGgGG.FF.',
      '..SS.GGGGGGGGGG.SS.PP.',
      '.....GGGGGGGGGG....PP.',
      '.....GGGGggGGGG.......',
      '.....GGGGggGGGG.......',
      '.....GGGg..gGGG.......',
      '.....GGGg..gGGG.......',
      '.....GGG....GGG.......',
      '.....BBB....BBB.......',
      '....BBBB....BBBB......',
      '....BBBB....BBBB......',
    ];
    const BOSS_WALK = BOSS_IDLE.slice();
    BOSS_WALK[21] = '....BBB......BBB......';
    BOSS_WALK[22] = '...BBBB.......BBBB....';
    BOSS_WALK[23] = '...BBBB.......BBBB....';

    const BOSS_THROW = [
      '.......WWWWSS.........',
      '......WWSSSSSSs.......',
      '.....WSSSSSSSSss......',
      '.....SSSSSSSsSss......',
      '.....SSBBSSBBSSs......',
      '.....SSESSESSSss......',
      '......SSSSSSSSs.......',
      '.......sBBBBss........',
      '....TTGGGGGGGGTT......',
      '...TLLGGGGGGGGLLT.....',
      '...GGGGTTGGTTGGGG.....',
      '..GGGGGGGGGGGGGGGGGGG.',
      '..GGgGGGGGGGGGGgGGGGSS',
      '..GGgGGBBTTBBGGgGG....',
      '..SS.GGGGGGGGGG.......',
      '.....GGGGGGGGGG.......',
      '.....GGGGggGGGG.......',
      '.....GGGGggGGGG.......',
      '.....GGGg..gGGG.......',
      '.....GGGg..gGGG.......',
      '.....GGG....GGG.......',
      '.....BBB....BBB.......',
      '....BBBB....BBBB......',
      '....BBBB....BBBB......',
    ];
    const bossPal = {
      W: '#fff4e6', S: '#eab693', s: '#c48964', E: '#09090b',
      B: '#18181b', G: '#2f6b36', g: '#1c4521', L: '#4d9654',
      T: '#facc15', R: '#ef4444', F: '#fde2e4', P: '#ec4899',
    };
    registerSprite('boss_careca_idle', BOSS_IDLE, bossPal, true);
    registerSprite('boss_careca_walk', BOSS_WALK, bossPal, true);
    registerSprite('boss_careca_throw', BOSS_THROW, bossPal, true);

    // Boneca arremessada pelo Boss Teste
    const DOLL_ROWS = [
      '...RRRR...',
      '..YYYYYY..',
      '.YYFFFFYY.',
      '.YFEEFFEE.',
      '.YFCFFCFY.',
      '..FFFFFF..',
      '.WWPPPPWW.',
      'SSPPPPPPSS',
      '..PPPPPP..',
      '..WWWWWW..',
      '..FF..FF..',
      '..BB..BB..',
    ];
    registerSprite('doll', DOLL_ROWS, {
      R: '#ef4444', Y: '#fde047', F: '#fce7f3', E: '#18181b',
      C: '#fb7185', P: '#ec4899', W: '#ffffff', S: '#fbcfe8', B: '#831843',
    }, true);

    // Passaros do ceu
    registerSprite('bird1', [
      'W.....W',
      '.WW.WW.',
      '...W...',
    ], { W: '#1e293b' }, false);
    registerSprite('bird2', [
      '...W...',
      '.WW.WW.',
      'W.....W',
    ], { W: '#1e293b' }, false);
  }

  function draw(ctx, key, x, y, facing, scale, bobY) {
    init();
    // Fallback para hero_* se chamado sem sufixo
    const spr = cache[key] || cache[key + '_idle'];
    if (!spr) return;
    const s = scale || 1;
    const img = facing < 0 ? spr.left : spr.right;
    const dx = Math.round(x - (spr.w * s) / 2);
    const dy = Math.round(y - spr.h * s + (bobY || 0));
    ctx.drawImage(img, dx, dy, spr.w * s, spr.h * s);
  }

  function getSize(key) {
    init();
    return cache[key] || cache[key + '_idle'] || { w: 20, h: 22 };
  }

  return { init, draw, getSize };
})();
