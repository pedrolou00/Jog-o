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

  // Sprites ultra-detalhados 18x22 dos 4 herois unicos por categoria
  // Legenda:
  // S = pele, s = sombra pele
  // H = chapeu/elmo, h = sombra chapeu, L = brilho claro/ouro/aco
  // R = manto/armadura, r = sombra armadura
  // T = detalhe/ouro, t = capa secundaria
  // W = arma/cajado, w = cabo/madeira
  // G = gema/brilho, E = olho, B = bota, C = cabelo/barba
  const HERO_GRIDS = {
    // 1. Ignis, o Piromante (chapeu pontudo flamejante com fivela, barba longa, cajado solar com orbe em chamas)
    ignis: [
      '.......GL.........',
      '......HHHH........',
      '.....HHLHHh.......',
      '....HHHLHHHh......',
      '...TTTTTTTTT..GG..',
      '..HHHHHLHHHHhGGGG.',
      '.....SSSSs...GGGG.',
      '....SSESSES...GG..',
      '.....CCCCs....W...',
      '....CCCCCCs...w...',
      '...tRRRRRRRR.Tw...',
      '..ttRRRLTRRR..w...',
      '..ttRRRRTRRRwwW...',
      '..tRRRRRRRRR..w...',
      '...RRRRRRRrr..w...',
      '...RRRRRRRrr..w...',
      '...RRRTRRR....w...',
      '....RR..RR....w...',
      '....rr..rr....w...',
      '...BBB..BBB.......',
      '..BBBB..BBBB......',
      '..................',
    ],
    // 2. Kael, o Cacador (capuz florestal sombreado, pena dourada, aljava com flechas, arco recurvo)
    kael: [
      '......GG..........',
      '.....HHHHHH.......',
      '....HHLHHHHh..ww..',
      '...HHSSSSSSh.w..w.',
      '...HHSESSESh.w...w',
      '....hSSSSSS..w...G',
      '..CCtRRRRRRRww...w',
      '.CCttRRLTRRRw...w.',
      '.tRRRRRRTRRRw..w..',
      '.tRRRRRRRRRRwww...',
      '..tRRRTRRRrw......',
      '...RRRRRRRrw......',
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
    // 3. Theron, Lamina Solar (elmo real com penacho dourado, ombreiras polidas, espada solar reluzente)
    theron: [
      '.....GGGGGG....L..',
      '....HHLHHHHH..WW..',
      '...HHHGGGGHHH.WW..',
      '...HHSSSSSShH.WW..',
      '...HHSESSEShH.WW..',
      '....hSSSSSSh..WL..',
      '..TTRRRLRRRRTTGG..',
      '.tRRRRRLTRRRRRw...',
      '.tRRRRRRTRRRRRw...',
      '.tRRRRRRRRRRRR....',
      '..tRRRTTTTRRrr....',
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
    // 4. Bram, o Bastiao (elmo de aco pesado, ombreiras largas, martelo rúnico e escudo torre cintilante)
    bram: [
      '....GGGGGGGG......',
      '...HHHLHHHHHH.....',
      '..HHHHHTTHHHHH....',
      '..HHHSSSSSSHHH....',
      '..HHHSESSESHHH....',
      '..HHHHHHHHHHHH....',
      '.TTRRRLRRRRRRTT...',
      '.RRRRRTTTTRRRLLT..',
      '.RRRRRTTTTRRRWWTt.',
      '.RRRRRRRRRRRRWGGT.',
      '.RRRRRRRRRRRRWWTT.',
      '..RRRRRRRRRRRWWTT.',
      '..RRRRRTRRRRRTTTT.',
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

    // Herois: le diretamente das definicoes visuais do Nicolas (K8.CharacterVisuals)
    const visList = K8.CharacterVisuals
      ? Object.values(K8.CharacterVisuals)
      : (K8.CLASSES || []).reduce((acc, c) => acc.concat(c.characters), []);

    visList.forEach((ch) => {
      const base = HERO_GRIDS[ch.id];
      if (!base) return;
      const pal = {
        S: ch.palette.skin,
        s: shadeColor(ch.palette.skin, -28),
        E: '#0f172a',
        H: ch.palette.hat,
        h: shadeColor(ch.palette.hat, -28),
        L: shadeColor(ch.palette.hat, 54),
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

    // Aldeoes detalhados com contorno, animacao de caminhada e variantes por tema de reino
    const registerNpc = (prefix, role, grid, pal) => {
      const f1 = grid.slice();
      const h = f1.length;
      f1[h - 2] = grid[h - 2].slice(1) + '.';
      f1[h - 1] = grid[h - 1].slice(1) + '.';
      registerSprite(prefix + role + '_idle', grid, pal, true);
      registerSprite(prefix + role + '_walk1', f1, pal, true);
    };

    const baseNpcPals = {
      idle: { H: '#ca8a04', S: '#f3c6a5', s: '#d6a482', E: '#1e1b4b', T: '#a8a29e', t: '#78716c', C: '#78350f', B: '#44403c' },
      archer: { G: '#16a34a', g: '#14532d', S: '#f3c6a5', s: '#d6a482', E: '#1e1b4b', T: '#166534', t: '#14532d', C: '#92400e', w: '#d97706', B: '#44403c' },
      builder: { Y: '#eab308', S: '#f3c6a5', s: '#d6a482', E: '#1e1b4b', T: '#b45309', t: '#78350f', C: '#713f12', G: '#cbd5e1', w: '#92400e', B: '#44403c' },
      knight: { R: '#dc2626', r: '#7f1d1d', M: '#cbd5e1', m: '#64748b', S: '#f3c6a5', E: '#1e1b4b', T: '#facc15', t: '#991b1b', G: '#facc15', W: '#f1f5f9', w: '#78350f', B: '#334155' },
    };

    Object.keys(baseNpcPals).forEach((role) => {
      registerNpc('villager_', role, VILLAGER_GRIDS[role], baseNpcPals[role]);
    });

    const THEME_NPC_OVERRIDES = {
      arqueiro: {
        idle: { H: '#15803d', T: '#65a30d', t: '#3f6212' },
        archer: { G: '#22c55e', g: '#14532d' },
        builder: { Y: '#65a30d', T: '#78350f' },
        knight: { R: '#16a34a', r: '#14532d', T: '#fde047' },
      },
      guerreiro: {
        idle: { H: '#64748b', T: '#94a3b8', t: '#475569' },
        archer: { G: '#991b1b', g: '#7f1d1d', w: '#cbd5e1' },
        builder: { Y: '#dc2626', T: '#475569', C: '#94a3b8' },
        knight: { R: '#b91c1c', r: '#7f1d1d', M: '#e2e8f0', T: '#f97316' },
      },
      tank: {
        idle: { H: '#475569', T: '#64748b', t: '#334155' },
        archer: { G: '#0284c7', g: '#075985' },
        builder: { Y: '#38bdf8', T: '#334155' },
        knight: { R: '#0369a1', r: '#0c4a6e', M: '#94a3b8', T: '#bae6fd' },
      },
      mago: {
        idle: { H: '#7e22ce', T: '#a855f7', t: '#581c87' },
        archer: { G: '#9333ea', g: '#4c1d95', w: '#fde047' },
        builder: { Y: '#c084fc', T: '#4c1d95' },
        knight: { R: '#7e22ce', r: '#3b0764', M: '#fde047', T: '#38bdf8' },
      },
    };

    Object.keys(THEME_NPC_OVERRIDES).forEach((themeId) => {
      Object.keys(baseNpcPals).forEach((role) => {
        const pal = Object.assign({}, baseNpcPals[role], THEME_NPC_OVERRIDES[themeId][role]);
        registerNpc('villager_' + themeId + '_', role, VILLAGER_GRIDS[role], pal);
      });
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

    const rabbitPal = { W: '#f5f5f4', w: '#d6d3d1', E: '#ef4444' };
    const deerPal = { H: '#b45309', h: '#78350f', w: '#fde68a', T: '#d6d3d1', W: '#1c1917', B: '#451a03' };
    registerSprite('rabbit', RABBIT_ROWS, rabbitPal, true);
    registerSprite('deer', DEER_ROWS, deerPal, true);

    // Animais tematicos por reino
    const WOLF_ROWS = [
      '......W.W..',
      '.....WWWWW.',
      '....WWWEWWW',
      '.WWWWWWWWw.',
      'WWWWWWWW...',
      '.WW...WW...',
      '.BB...BB...',
    ];
    const BOAR_ROWS = [
      '....HHHHH....',
      '..HHHHHHHH...',
      '.HHHHHHHHHT..',
      'HHHHHHHHWWWT.',
      '.HHHHHHHHHH..',
      '..HH....HH...',
      '..BB....BB...',
    ];
    const RAM_ROWS = [
      '.....TT.TT.',
      '....TWWWWWT',
      '...WWWEWWWW',
      '.WWWWWWWWW.',
      '.WWWWWWWW..',
      '..WW...WW..',
      '..BB...BB..',
    ];
    const BEAR_ROWS = [
      '..HH...HH....',
      '.HHHHHHHHH...',
      'HHHHHHHHHHH..',
      'HHHEHHHHHHH..',
      '.HHHHHHHHHH..',
      '.HHH...HHH...',
      '.BBB...BBB...',
    ];
    const PHOENIX_ROWS = [
      '..TT...TT.',
      '.TTRR.RRTT',
      '..RRRRRRR.',
      '..RRERYRR.',
      '...RRRRR..',
      '..TT.R.TT.',
    ];
    const DRAGON_ROWS = [
      '..WW......WW..',
      '.WWWW....WWWW.',
      '..WWGGGGGGWW..',
      '...GGGGGGGGGG.',
      '..GGGGGEGGGGT.',
      '..GGGGGGGGGG..',
      '...GG....GG...',
      '..BB......BB..',
    ];

    registerSprite('animal_arqueiro_small', RABBIT_ROWS, rabbitPal, true);
    registerSprite('animal_arqueiro_large', DEER_ROWS, deerPal, true);
    registerSprite('animal_guerreiro_small', WOLF_ROWS, { W: '#94a3b8', w: '#64748b', E: '#facc15', B: '#334155' }, true);
    registerSprite('animal_guerreiro_large', BOAR_ROWS, { H: '#57534e', W: '#fef3c7', T: '#ef4444', B: '#1c1917' }, true);
    registerSprite('animal_tank_small', RAM_ROWS, { W: '#e2e8f0', T: '#facc15', E: '#1e293b', B: '#475569' }, true);
    registerSprite('animal_tank_large', BEAR_ROWS, { H: '#475569', E: '#38bdf8', B: '#1e293b' }, true);
    registerSprite('animal_mago_small', PHOENIX_ROWS, { R: '#ef4444', T: '#fde047', E: '#ffffff', Y: '#fb923c' }, true);
    registerSprite('animal_mago_large', DRAGON_ROWS, { G: '#9333ea', W: '#c084fc', E: '#fde047', T: '#fb923c', B: '#4c1d95' }, true);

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
