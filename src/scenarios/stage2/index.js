(function () {
  window.K8 = window.K8 || {};
  K8.Scenarios.register('stage2', K8.Scenarios.makeExpedition({
    worldWidth: 6600,
    backdrop: 'src/scenarios/stage2/assets/backdrop.png',
    obstacles: 'src/scenarios/stage2/assets/obstacles.png',
    swampSprites: true,
    waterReflection: true,
    backdropY: 0.23,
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
      { left: 835, right: 930, fallText: 'A CORRENTE TE LEVOU · TENTE OS TRONCOS' },
      { left: 1810, right: 1945 }, { left: 2910, right: 3060 }, { left: 4030, right: 4185 }, { left: 5320, right: 5470 },
    ],
    platforms: [
      { left: 855, right: 877, height: 12, type: 'stone' }, { left: 891, right: 915, height: 22, type: 'floating', motion: { amplitude: 2, speed: 1.8, phase: 0 } },
      { left: 1827, right: 1850, height: 12, type: 'floating', motion: { amplitude: 3, speed: 1.5, phase: 1 } }, { left: 1868, right: 1892, height: 23, type: 'floating', motion: { amplitude: 3, speed: 1.8, phase: 2 } }, { left: 1908, right: 1930, height: 11, type: 'stone' },
      { left: 2930, right: 2952, height: 14, type: 'stone' }, { left: 2972, right: 2994, height: 25, type: 'floating', motion: { amplitude: 2, speed: 1.4, phase: 1 } }, { left: 3015, right: 3040, height: 13, type: 'stone' },
      { left: 4050, right: 4072, height: 13, type: 'floating', motion: { amplitude: 3, speed: 2, phase: 2 } }, { left: 4094, right: 4118, height: 24, type: 'stone' }, { left: 4140, right: 4165, height: 12, type: 'floating', motion: { amplitude: 2, speed: 1.7, phase: 0 } },
      { left: 5340, right: 5364, height: 13, type: 'stone' }, { left: 5382, right: 5404, height: 24, type: 'floating', motion: { amplitude: 3, speed: 1.9, phase: 2 } }, { left: 5420, right: 5446, height: 12, type: 'stone' },
      { left: 2255, right: 2300, height: 14, type: 'reed' }, { left: 2320, right: 2356, height: 28, type: 'stone' }, { left: 2550, right: 2582, height: 16, type: 'stone' },
      { left: 3470, right: 3504, height: 16, type: 'stone', collapse: 0.85 }, { left: 3520, right: 3552, height: 27, type: 'stone', collapse: 0.72 },
    ],
    hazards: [
      { left: 1190, right: 1278, period: 4.2, activeFor: 1.25, phase: 0.8, reach: 34, damage: 16, hitText: 'BOLHAS TÓXICAS! ATRAVESSE QUANDO A ÁGUA ACALMAR', particle: '#78d1ad' },
      { left: 2110, right: 2205, period: 3.7, activeFor: 1.1, phase: 1.6, reach: 45, damage: 18, hitText: 'JATO DA COMPORTA · SALTE DURANTE A DESCARGA', particle: '#78d1d2' },
      { left: 3350, right: 3440, period: 4.5, activeFor: 1.35, phase: 0.2, reach: 37, damage: 18, hitText: 'RAÍZES DO BREJO SE FECHARAM!', particle: '#91a65a' },
      { left: 4530, right: 4640, period: 3.4, activeFor: 1.2, phase: 2, reach: 46, damage: 19, hitText: 'A MARÉ SOBE · ESPERE A CORRENTE PASSAR', particle: '#7bcbd3' },
      { left: 5720, right: 5830, period: 3.2, activeFor: 1.25, phase: 0.3, reach: 42, damage: 21, hitText: 'ESPOROS VENENOSOS · CORRA PELO VÃO', particle: '#b7cf71' },
    ],
    gates: [
      { x: 2700, width: 34, height: 58, levers: [{ x: 2280, height: 14 }, { x: 2580, height: 16 }], hint: 'A COMPORTA ESTÁ TRAVADA · ACIONE OS DOIS VOLANTES NA ORDEM', openBanner: 'COMPORTA ABERTA · A CORRENTE BAIXOU' },
      { x: 4700, width: 38, height: 62, levers: [{ x: 4310, height: 12 }, { x: 4480, height: 25 }, { x: 4630, height: 12 }], hint: 'TRÊS TRAVAS DE RAIZ · SIGA AS MARCAS DA MARGEM', openBanner: 'TRAVAS LIBERADAS · SIGA PELOS TRONCOS' },
    ],
    waves: [
      { x: 650, kind: 'greedling', count: 1, banner: 'SAQUEADORES NO PÂNTANO · PRIMEIRO COMBATE' },
      { x: 1530, kind: 'greedling', count: 2, scale: 1.15, banner: 'EMBOSCADA ENTRE OS JUNCOS!' },
      { x: 3220, kind: 'masked', count: 2, scale: 1.2, banner: 'GUARDAS DA COMPORTA · NÃO FIQUE CERCADO' },
      { x: 5050, kind: 'masked', count: 3, scale: 1.3, banner: 'A PATRULHA DO PÂNTANO AVANÇA!' },
    ],
    final: { trigger: 6080, x: 6280, kind: 'masked', hp: 140, damage: 20, speed: 55, banner: 'GUARDIÃO DO PÂNTANO · DERROTE-O PARA ABRIR A PASSAGEM', rewardBanner: 'O GUARDIÃO CAIU · PEGUE O SELO DA COMPORTA', exitBanner: 'SELO RECOLHIDO · A SAÍDA ESTÁ LIVRE' },
  }));
})();
