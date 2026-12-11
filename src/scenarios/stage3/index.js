(function () {
  window.K8 = window.K8 || {};
  K8.Scenarios.register('stage3', K8.Scenarios.makeExpedition({
    worldWidth: 7900,
    backdrop: 'src/scenarios/stage3/assets/backdrop.png',
    backdropY: 0.23,
    mapDetail: 'Vila Sitiada · ruínas, fogo e desvio por telhados',
    nextRegion: 'stage4',
    intro: 'FASE 3 · ATRAVESSE A VILA SOB ATAQUE',
    completeBanner: 'VILA LIBERADA · A MATA DOS ECOS É O PRÓXIMO DESTINO',
    sky: '#39495c', atmosphere: 'rgba(58, 41, 39, 0.13)', fog: 'rgba(106, 87, 75, 0.25)',
    accent: '#ef9d54', hazard: '#ef6c43', hazardMuted: '#583d38', gateColor: '#493832', debris: '#9b6443', gapStyle: 'ruins', night: false,
    materials: {
      default: { shadow: '#302725', top: '#d0a167', body: '#795137', detail: '#f0cb8a' },
      roof: { shadow: '#38272a', top: '#ae6c4a', body: '#623c36', detail: '#d39465' },
      rubble: { shadow: '#29272b', top: '#aaa18e', body: '#665f5d', detail: '#d1c3a3' },
      plank: { shadow: '#352922', top: '#bd8b55', body: '#68452f', detail: '#e1bb7c' },
    },
    checkpoints: [
      { x: 560, banner: 'FOGUEIRA DA ESTRADA · PROGRESSO SALVO' },
      { x: 1580, banner: 'PÁTIO DA FONTE · PONTO DE CONTROLE ATIVADO' },
      { x: 3540, banner: 'TORRE DA VILA · PROGRESSO SALVO' },
      { x: 5680, banner: 'PORTÃO INTERNO · ÚLTIMO PONTO DE CONTROLE' },
    ],
    gaps: [
      { left: 1060, right: 1185, fallText: 'A RUA DESABOU · USE OS TELHADOS BAIXOS' },
      { left: 2470, right: 2635 },
      { left: 3980, right: 4150 },
      { left: 5360, right: 5560 },
      { left: 6740, right: 6955 },
    ],
    platforms: [
      { left: 1080, right: 1105, height: 13, type: 'rubble' }, { left: 1120, right: 1146, height: 25, type: 'roof' }, { left: 1160, right: 1178, height: 12, type: 'roof' },
      { left: 2490, right: 2515, height: 14, type: 'rubble' }, { left: 2530, right: 2557, height: 26, type: 'roof', collapse: 0.65 }, { left: 2580, right: 2617, height: 13, type: 'plank' },
      { left: 4002, right: 4027, height: 14, type: 'rubble' }, { left: 4045, right: 4071, height: 27, type: 'roof', collapse: 0.62 }, { left: 4090, right: 4120, height: 14, type: 'roof', collapse: 0.55 }, { left: 4132, right: 4144, height: 24, type: 'plank' },
      { left: 5382, right: 5410, height: 15, type: 'rubble' }, { left: 5430, right: 5454, height: 26, type: 'roof', collapse: 0.58 }, { left: 5478, right: 5502, height: 15, type: 'plank' }, { left: 5520, right: 5545, height: 26, type: 'rubble' },
      { left: 6763, right: 6790, height: 14, type: 'rubble' }, { left: 6810, right: 6838, height: 26, type: 'roof', collapse: 0.54 }, { left: 6860, right: 6887, height: 14, type: 'roof', collapse: 0.5 }, { left: 6905, right: 6934, height: 26, type: 'plank' },
      { left: 3000, right: 3040, height: 14, type: 'rubble', collapse: 0.72 }, { left: 3070, right: 3105, height: 27, type: 'roof', collapse: 0.62 },
      { left: 4720, right: 4760, height: 14, type: 'rubble', collapse: 0.62 }, { left: 4790, right: 4825, height: 27, type: 'roof', collapse: 0.56 },
    ],
    hazards: [
      { left: 1370, right: 1480, period: 4.2, activeFor: 1.25, phase: 1.4, reach: 52, damage: 20, hitText: 'FLECHAS DA TORRE · AVANCE NO INTERVALO', particle: '#d5ab73' },
      { left: 1980, right: 2070, period: 3.6, activeFor: 1.1, phase: 0.6, reach: 40, damage: 19, hitText: 'BRASAS NA ESTRADA · SALTE A LINHA DE FOGO', particle: '#ff9b4a' },
      { left: 3270, right: 3400, period: 4.6, activeFor: 1.3, phase: 2.2, reach: 55, damage: 22, hitText: 'NOVA CHUVA DE FLECHAS!', particle: '#d8bd8a' },
      { left: 4430, right: 4540, period: 3.8, activeFor: 1.15, phase: 0.4, reach: 43, damage: 21, hitText: 'TELHADO EM CHAMAS · NÃO PARE', particle: '#ff8849' },
      { left: 6110, right: 6240, period: 3.4, activeFor: 1.25, phase: 1.8, reach: 57, damage: 24, hitText: 'BALISTAS DA MURALHA · CORRA ENTRE OS DISPAROS', particle: '#f6bb74' },
    ],
    gates: [
      { x: 2850, width: 42, height: 67, levers: [{ x: 2220, height: 13 }, { x: 2710, height: 15 }], hint: 'A PONTE LEVADIÇA ESTÁ PRESA · SUBA E SOLTE OS DOIS CONTRAPESOS', openBanner: 'PONTE LEVADIÇA BAIXADA · ATRAVESSE RÁPIDO' },
      { x: 6250, width: 42, height: 72, levers: [{ x: 5790, height: 13 }, { x: 6010, height: 28 }, { x: 6165, height: 13 }], hint: 'PORTÃO DA VILA · ACIONE OS TRÊS CONTRAPESOS EM ORDEM', openBanner: 'PORTÃO INTERNO ABERTO · SEGURE A RUA' },
    ],
    waves: [
      { x: 690, kind: 'greedling', count: 2, banner: 'INVASORES NA RUA · PROTEJA A PASSAGEM' },
      { x: 1740, kind: 'masked', count: 2, scale: 1.3, banner: 'A PATRULHA TOMOU A PRAÇA!' },
      { x: 3450, kind: 'masked', count: 3, scale: 1.45, banner: 'SOLDADOS SAEM DA TORRE · USE OS TELHADOS' },
      { x: 5000, kind: 'breeder', count: 1, scale: 1.18, banner: 'UMA CRIATURA BLOQUEIA A RUA ESTREITA!' },
      { x: 6500, kind: 'masked', count: 4, scale: 1.5, banner: 'A ÚLTIMA PATRULHA DEFENDE O PORTÃO!' },
    ],
    final: { trigger: 7260, x: 7460, kind: 'breeder', hp: 220, damage: 26, speed: 48, banner: 'CAPITÃO DO CERCO · VENCE A LUTA PARA LIBERAR A ESTRADA', rewardBanner: 'CAPITÃO DERROTADO · PEGUE O ESTANDARTE', exitBanner: 'ESTANDARTE RECUPERADO · A MATA DOS ECOS ESTÁ LIVRE' },
  }));
})();
