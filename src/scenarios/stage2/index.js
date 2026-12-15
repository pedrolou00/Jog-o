(function () {
  window.K8 = window.K8 || {};
  function layoutMarsh(config) {
    const extraGapWidths={835:74,1810:46,2910:40,3530:15,3672:17,3866:16,5320:46};
    const project=x=>{
      let extra=0;
      for(const gap of config.gaps){
        if(x<=gap.left)break;
        extra+=Math.min(1,(x-gap.left)/(gap.right-gap.left))*(extraGapWidths[gap.left]??0);
      }
      return x+Math.round(extra);
    };
    const at=item=>({...item,x:project(item.x)});
    const span=item=>({...item,left:project(item.left),right:project(item.right)});
    const pad=platform=>{
      const center=(platform.left+platform.right)/2;
      const delta=project(center)-center;
      const result={...platform,left:platform.left+delta,right:platform.right+delta};
      if(platform.rootX!==undefined)result.rootX=project(platform.rootX);
      return result;
    };
    const {tree,ridge}=config.climbScenery;
    const groves=[
      [132,0,141], [362,1,122], [682,2,130],
      [1054,1,124], [1523,0,146], [1717,2,107],
      [2401,1,137], [2490,2,102], [3266,0,140],
      [3990,1,106], [4248,2,114], [4383,1,140],
      [4845,2,124], [5092,0,144], [5533,1,115],
      [5967,0,153], [6170,1,131], [6460,2,137],
    ].map(([x,variant,height], index)=>({x:project(x),variant,height,flip:index%3===2}));
    const crossing=config.gaps[6];
    const gaps=config.gaps.map(span);
    gaps[2]={...gaps[2],integratedDitch:true};
    gaps[6]={...gaps[6],ditch:false};
    const middle=Math.round((gaps[6].left+gaps[6].right)/2);
    const log={type:'rollingLog',left:middle-39,right:middle+39,height:13,balanceSeconds:1.65};
    const firstDitch=config.gaps[2];
    const platforms=config.platforms
      .filter(platform=>platform.left<crossing.left||platform.right>crossing.right)
      .map(platform=>{
        const placed=pad(platform);
        if(platform.left>=firstDitch.left&&platform.right<=firstDitch.right) delete placed.motion;
        return placed;
      });
    platforms.push(log);
    return {...config,
      worldWidth:project(config.worldWidth),gaps,platforms,groves,
      hazards:config.hazards.map(span),checkpoints:config.checkpoints.map(at),
      gates:config.gates.map(gate=>({...at(gate),levers:gate.levers.map(at)})),
      waves:config.waves.map(at),final:{...at(config.final),trigger:project(config.final.trigger)},
      climbScenery:{...config.climbScenery,tree:at(tree),ridge:{...at(ridge),placements:ridge.placements.map(piece=>(
        {...piece,offset:project(ridge.x+piece.offset)-project(ridge.x)}
      ))}},
    };
  }

  const stage = K8.Scenarios.makeExpedition(layoutMarsh({
    createShorelineArt: K8.Scenarios.createSwampArt,
    worldWidth: 6600,
    backdrop: 'src/scenarios/stage2/assets/backdrop.png',
    obstacles: 'src/scenarios/stage2/assets/obstacles.png',
    shoreline: {
      trail: 'src/scenarios/stage2/assets/marsh-trail.png',
      atlas: 'src/scenarios/stage2/assets/marsh-shoreline.png',
      trailRect: [0, 385, 1678, 550],
      reeds: [1677, 292, 432, 293],
      riverProps: {
        stone: { source: 'src/scenarios/stage2/assets/river-stone.png', rect: [354, 282, 1065, 349] },
        floating: { source: 'src/scenarios/stage2/assets/river-stump.png', rect: [257, 369, 647, 615] },
      },
      ditch: {
        source: 'src/scenarios/stage2/assets/marsh-ditch.png',
        bank: [50, 177, 908, 399],
        step: [1009, 204, 410, 372],
        floor: [1460, 446, 651, 132],
      },
    },
    structures: {
      source: 'src/scenarios/stage2/assets/structures.png',
      bridge: [0, 0, 418, 198],
      gate: [420, 0, 369, 241],
      gateDoor: [130, 105, 107, 134],
      stone: [854, 8, 195, 70],
      cracked: [33, 278, 216, 77],
      floating: [424, 285, 230, 138],
      reed: [849, 286, 230, 150],
      wheel: [0, 557, 228, 220],
      warning: [420, 556, 168, 223],
      checkpoint: [840, 544, 189, 262],
      seal: [4, 826, 252, 199],
      exit: [420, 820, 207, 263],
      thornsIdle: [0, 1088, 400, 59],
      thornsActive: [420, 1088, 400, 128],
    },
    swampSprites: true,
    walkThroughGates: true,
    swampStructureTexture: true,
    waterReflection: true,
    backdropY: 0.23,
    backdropVines: [
      [184, 300, 110, 159],
      [350, 329, 277, 187],
      [930, 392, 108, 124],
      [1084, 404, 123, 121],
      [1517, 350, 204, 171],
      [1728, 321, 110, 165],
    ],
    riverCrossings: true,
    climbScenery: {
      source: 'src/scenarios/stage2/assets/climb-scenery.png',
      branch: 'src/scenarios/stage2/assets/willow-branch.png',
      ledges: 'src/scenarios/stage2/assets/rock-ledges.png',
      tree: { rect: [0, 59, 340, 245], x: 2088, width: 228, height: 164, anchor: 0.3 },
      ridge: {
        rect: [340, 0, 300, 279], x: 3574,
        placements: [{ offset: 0, width: 98, height: 64 }, { offset: 148, width: 144, height: 102 }],
      },
    },
    mapDetail: 'Pântano das Correntes · saltos, comportas e marés',
    nextRegion: 'stage3',
    intro: 'FASE 2 · CRUZE O PÂNTANO E ABRA AS COMPORTAS',
    completeBanner: 'PÂNTANO ATRAVESSADO · A VILA SITIADA ESTÁ ADIANTE',
    sky: '#27394a', atmosphere: 'rgba(9, 38, 52, 0.14)', fog: 'rgba(75, 118, 123, 0.42)',
    accent: '#77c5bb', hazard: '#5fc8c1', hazardMuted: '#315864', gateColor: '#554c39', debris: '#73918a', gapStyle: 'water', night: false,
    materials: {
      default: { shadow: '#302c2c', top: '#b89762', body: '#765337', detail: '#d8bd82' },
      stone: { shadow: '#302e34', top: '#b1a88f', body: '#68636a', detail: '#d7ceb6' },
      reed: { shadow: '#27382f', top: '#8d9a5c', body: '#4d6742', detail: '#c0bd75' },
      floating: { shadow: '#292829', top: '#b89461', body: '#634638', detail: '#d5bb7b' },
    },
    checkpoints: [
      { x: 500, banner: 'FOGUEIRA DA MARGEM · PROGRESSO SALVO' },
      { x: 1390, banner: 'FOGUEIRA DO BREJO · PONTO DE CONTROLE ATIVADO' },
      { x: 3150, banner: 'POSTO DA COMPORTA · PROGRESSO SALVO' },
      { x: 4940, banner: 'MARGEM SECA · ÚLTIMO PONTO DE CONTROLE' },
    ],
    gaps: [
      { left: 835, right: 930, fallText: 'A CORRENTE TE LEVOU · USE A PEDRA E O TRONCO' },
      { left: 1810, right: 1945 },
      { left: 2910, right: 3060, ditch: true },
      { left: 3530, right: 3574, rockPit: {
        left: { slope: [2, 9, 14, 16, 21], face: 1, width: 27, depth: 36 },
        right: { slope: [4, 6, 11, 17, 18], face: 2, width: 25, depth: 34 },
      } },
      { left: 3672, right: 3722, rockPit: {
        left: { slope: [3, 10, 13, 20, 23], face: 2, width: 33, depth: 44 },
        right: { slope: [5, 7, 16, 21, 25], face: 0, width: 35, depth: 46 },
      } },
      { left: 3866, right: 3912, rockPit: {
        left: { slope: [5, 8, 17, 21, 26], face: 0, width: 37, depth: 47 },
        right: { slope: [2, 8, 10, 14, 19], face: 1, width: 29, depth: 38 },
      } },
      { left: 4030, right: 4185, ditch: true },
      { left: 5320, right: 5470 },
    ],
    platforms: [
      { left: 855, right: 877, height: 12, type: 'stone' }, { left: 891, right: 915, height: 22, type: 'floating', motion: { amplitude: 2, speed: 1.8, phase: 0 } },
      { left: 1827, right: 1850, height: 12, type: 'floating', motion: { amplitude: 3, speed: 1.5, phase: 1 } }, { left: 1868, right: 1892, height: 23, type: 'floating', motion: { amplitude: 3, speed: 1.8, phase: 2 } }, { left: 1908, right: 1930, height: 11, type: 'stone' },
      { left: 2930, right: 2952, height: 14, type: 'stone' }, { left: 2972, right: 2994, height: 25, type: 'floating', motion: { amplitude: 2, speed: 1.4, phase: 1 } }, { left: 3015, right: 3040, height: 13, type: 'stone' },
      { left: 4050, right: 4072, height: 13, type: 'floating', motion: { amplitude: 3, speed: 2, phase: 2 } }, { left: 4094, right: 4118, height: 24, type: 'stone', collapse: 0.95 }, { left: 4140, right: 4165, height: 12, type: 'floating', motion: { amplitude: 2, speed: 1.7, phase: 0 } },
      { left: 5340, right: 5364, height: 13, type: 'stone' }, { left: 5382, right: 5404, height: 24, type: 'floating', motion: { amplitude: 3, speed: 1.9, phase: 2 } }, { left: 5420, right: 5446, height: 12, type: 'stone', collapse: 0.85 },
      { left: 2255, right: 2300, height: 14, type: 'reed' }, { left: 2320, right: 2356, height: 28, type: 'stone' }, { left: 2550, right: 2582, height: 16, type: 'stone' },
      { left: 3482, right: 3526, height: 16, type: 'ridge' },
      { left: 1992, right: 2042, height: 19, type: 'branch', rootX: 2088 },
      { left: 2050, right: 2106, height: 34, type: 'branch', rootX: 2088 },
      { left: 2114, right: 2170, height: 51, type: 'branch', rootX: 2088 },
      { left: 2180, right: 2226, height: 32, type: 'branch', rootX: 2088 },
      { left: 3578, right: 3615, height: 17, type: 'ridge' },
      { left: 3618, right: 3652, height: 29, type: 'ridge' },
      { left: 3638, right: 3668, height: 21, type: 'ridge' },
      { left: 3726, right: 3762, height: 16, type: 'ridge' },
      { left: 3762, right: 3801, height: 30, type: 'ridge' },
      { left: 3805, right: 3843, height: 43, type: 'ridge' },
      { left: 3832, right: 3862, height: 24, type: 'ridge' },
      { left: 3916, right: 3960, height: 18, type: 'ridge' },
    ],
    hazards: [
      { left: 1190, right: 1278, art: 'thorns', period: 4.2, activeFor: 1.25, phase: 0.8, reach: 34, damage: 16, hitText: 'ESPINHOS DO BREJO · PASSE QUANDO AS PONTAS BAIXAREM', particle: '#91a65a' },
      { left: 2110, right: 2205, art: 'thorns', period: 3.7, activeFor: 1.1, phase: 1.6, reach: 45, damage: 18, hitText: 'ESPINHOS ALTOS · USE OS GALHOS OU ESPERE BAIXAREM', particle: '#91a65a' },
      { left: 2810, right: 2850, art: 'thorns', period: 3.4, activeFor: 0.95, phase: 0.6, reach: 15, damage: 17, hitText: 'RAÍZES BAIXAS · SALTE SOBRE AS PONTAS', particle: '#91a65a' },
      { left: 3350, right: 3440, art: 'thorns', period: 4.5, activeFor: 1.35, phase: 0.2, reach: 37, damage: 18, hitText: 'RAÍZES DO BREJO SE FECHARAM!', particle: '#91a65a' },
      { left: 4530, right: 4640, art: 'thorns', period: 3.4, activeFor: 1.2, phase: 2, reach: 46, damage: 19, hitText: 'ESPINHOS DA MARGEM · ESPERE AS PONTAS BAIXAREM', particle: '#91a65a' },
      { left: 5610, right: 5652, art: 'thorns', period: 3.2, activeFor: 0.95, phase: 1.9, reach: 16, damage: 19, hitText: 'ESPINHOS DA PATRULHA · OBSERVE OS DOIS CICLOS', particle: '#91a65a' },
      { left: 5720, right: 5830, art: 'thorns', period: 3.2, activeFor: 1.25, phase: 0.3, reach: 42, damage: 21, hitText: 'ESPINHOS DO GUARDIÃO · ATRAVESSE ENTRE OS DISPAROS', particle: '#91a65a' },
    ],
    gates: [
      { x: 2700, width: 34, height: 58, levers: [{ x: 2280, height: 14 }, { x: 2580, height: 16 }], hint: 'A COMPORTA ESTÁ TRAVADA · ACIONE OS DOIS VOLANTES NA ORDEM', openBanner: 'COMPORTA ABERTA · A CORRENTE BAIXOU' },
      { x: 4700, width: 38, height: 62, levers: [{ x: 4310, height: 12 }, { x: 4480, height: 25 }, { x: 4630, height: 12 }], hint: 'TRÊS TRAVAS DE RAIZ · SIGA AS MARCAS DA MARGEM', openBanner: 'TRAVAS LIBERADAS · SIGA PELOS TRONCOS' },
    ],
    waves: [
      { x: 650, kind: 'greedling', count: 1, banner: 'SAQUEADORES NO PÂNTANO · PRIMEIRO COMBATE' },
      { x: 968, kind: 'greedling', count: 2, scale: 1.05, banner: 'SAQUEADORES TOMARAM A OUTRA MARGEM!' },
      { x: 1530, kind: 'greedling', count: 2, scale: 1.15, banner: 'EMBOSCADA ENTRE OS JUNCOS!' },
      { x: 2350, kind: 'masked', count: 2, scale: 1.1, banner: 'EMBOSCADA DEPOIS DO SALGUEIRO!' },
      { x: 3220, kind: 'masked', count: 2, scale: 1.2, banner: 'GUARDAS DA COMPORTA · NÃO FIQUE CERCADO' },
      { x: 4735, kind: 'masked', count: 2, scale: 1.2, banner: 'REFORÇOS NA SAÍDA DA COMPORTA!' },
      { x: 5050, kind: 'masked', count: 3, scale: 1.3, banner: 'A PATRULHA DO PÂNTANO AVANÇA!' },
    ],
    final: { trigger: 6080, x: 6280, kind: 'masked', hp: 140, damage: 20, speed: 55, banner: 'GUARDIÃO DO PÂNTANO · DERROTE-O PARA ABRIR A PASSAGEM', rewardBanner: 'O GUARDIÃO CAIU · PEGUE O SELO DA COMPORTA', exitBanner: 'SELO RECOLHIDO · A SAÍDA ESTÁ LIVRE' },
  }));

  K8.Scenarios.register('stage2', {
    ...stage,
    keepMusicOnRetry: true,
    enter(context) {
      stage.enter(context);
      context.audio?.playScenarioMusic?.(
        'stage2', 'src/scenarios/stage2/assets/Beneath_the_Toxic_Mire.mp3', { loop: true, volume: 0.26 },
      );
    },
  });
})();
