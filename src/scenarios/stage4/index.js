(function () {
  window.K8 = window.K8 || {};
  K8.Scenarios.register('stage4', K8.Scenarios.makeExpedition({
    worldWidth: 9300,
    backdrop: 'src/scenarios/stage4/assets/backdrop.png',
    backdropY: 0.20,
    mapDetail: 'Mata dos Ecos · raízes vivas e trilhas que desabam',
    nextRegion: 'stage5',
    intro: 'FASE 4 · SIGA AS LUZES SEM ACORDAR A FLORESTA',
    completeBanner: 'MATA DOS ECOS ATRAVESSADA · A FORTALEZA ESTÁ PERTO',
    sky: '#202536', atmosphere: 'rgba(21, 18, 45, 0.22)', fog: 'rgba(88, 78, 128, 0.42)',
    accent: '#82d8d2', hazard: '#a77bea', hazardMuted: '#3c3757', gateColor: '#393148', debris: '#62566a', gapStyle: 'roots', night: true,
    materials: {
      default: { shadow: '#221f2a', top: '#7b756f', body: '#403d49', detail: '#b7a3c7' },
      branch: { shadow: '#211d22', top: '#8d684d', body: '#4c3a34', detail: '#b18e68' },
      rune: { shadow: '#252232', top: '#6e6586', body: '#37344f', detail: '#91d8d2' },
      bone: { shadow: '#2a2632', top: '#b6a98f', body: '#635b60', detail: '#e1d5b5' },
    },
    checkpoints: [
      { x: 550, banner: 'FOGO-FÁTUO DA ENTRADA · PROGRESSO SALVO' },
      { x: 1740, banner: 'CLAREIRA DAS LANTERNAS · PONTO DE CONTROLE ATIVADO' },
      { x: 3850, banner: 'CÍRCULO DE PEDRAS · PROGRESSO SALVO' },
      { x: 6120, banner: 'ÁRVORE ANCESTRAL · ÚLTIMO PONTO DE CONTROLE' },
      { x: 7900, banner: 'SAÍDA DA FLORESTA · PONTO DE CONTROLE ATIVADO' },
    ],
    gaps: [
      { left: 910, right: 1035, fallText: 'AS RAÍZES TE PUXARAM · PULE ENTRE OS TRONCOS' },
      { left: 2230, right: 2385 }, { left: 3560, right: 3750 }, { left: 5000, right: 5220 }, { left: 6600, right: 6830 }, { left: 8150, right: 8390 },
    ],
    platforms: [
      { left: 930, right: 952, height: 13, type: 'branch' }, { left: 972, right: 996, height: 25, type: 'rune' }, { left: 1010, right: 1028, height: 12, type: 'branch' },
      { left: 2250, right: 2274, height: 13, type: 'branch' }, { left: 2294, right: 2318, height: 26, type: 'rune', collapse: 0.72 }, { left: 2340, right: 2365, height: 13, type: 'branch' },
      { left: 3582, right: 3608, height: 14, type: 'branch' }, { left: 3625, right: 3652, height: 27, type: 'rune', collapse: 0.64 }, { left: 3672, right: 3700, height: 14, type: 'branch', collapse: 0.58 }, { left: 3718, right: 3738, height: 26, type: 'rune' },
      { left: 5020, right: 5045, height: 13, type: 'branch' }, { left: 5060, right: 5083, height: 25, type: 'rune', collapse: 0.6 }, { left: 5102, right: 5127, height: 13, type: 'branch', collapse: 0.56 }, { left: 5150, right: 5175, height: 26, type: 'rune' }, { left: 5190, right: 5210, height: 13, type: 'branch' },
      { left: 6620, right: 6648, height: 13, type: 'branch' }, { left: 6668, right: 6692, height: 26, type: 'rune', collapse: 0.58 }, { left: 6710, right: 6734, height: 14, type: 'branch', collapse: 0.52 }, { left: 6750, right: 6780, height: 27, type: 'rune' }, { left: 6800, right: 6820, height: 13, type: 'branch' },
      { left: 8170, right: 8198, height: 14, type: 'branch' }, { left: 8220, right: 8244, height: 26, type: 'rune', collapse: 0.54 }, { left: 8270, right: 8295, height: 13, type: 'branch' }, { left: 8320, right: 8346, height: 26, type: 'rune' }, { left: 8370, right: 8386, height: 13, type: 'branch' },
      { left: 3080, right: 3120, height: 13, type: 'bone', collapse: 0.6 }, { left: 3150, right: 3185, height: 26, type: 'rune', collapse: 0.52 },
      { left: 5440, right: 5482, height: 13, type: 'bone', collapse: 0.56 }, { left: 5510, right: 5545, height: 26, type: 'rune', collapse: 0.5 },
    ],
    hazards: [
      { left: 1290, right: 1400, period: 4.7, activeFor: 1.25, phase: 2, reach: 44, damage: 20, hitText: 'RAÍZES À FLOR DA TERRA · ESPERE O PULSO PASSAR', particle: '#9b85d0' },
      { left: 2600, right: 2725, period: 3.8, activeFor: 1.2, phase: 0.4, reach: 56, damage: 22, hitText: 'GALHO DESPENCA! CORRA QUANDO O AVISO APAGAR', particle: '#bc9a73' },
      { left: 3290, right: 3400, period: 4.4, activeFor: 1.3, phase: 1.8, reach: 42, damage: 21, hitText: 'SOMBRAS SOBEM DO CHÃO · SALTE O RASTRO', particle: '#8d71b9' },
      { left: 4470, right: 4610, period: 3.5, activeFor: 1.1, phase: 0.9, reach: 62, damage: 23, hitText: 'ESPINHOS DO TRONCO · ATRAVESSE NO INTERVALO', particle: '#a77bea' },
      { left: 5820, right: 5950, period: 4.2, activeFor: 1.35, phase: 2.4, reach: 48, damage: 23, hitText: 'FOGO-FÁTUO EXPLODE · NÃO PARE NA CLAREIRA', particle: '#75d6d1' },
      { left: 7350, right: 7490, period: 3.6, activeFor: 1.15, phase: 0.2, reach: 58, damage: 25, hitText: 'A MATA FECHA A PASSAGEM!', particle: '#ad85da' },
    ],
    gates: [
      { x: 2940, width: 38, height: 67, levers: [{ x: 2800, height: 13 }, { x: 2890, height: 26 }], hint: 'PEDRAS ADORMECIDAS · TOQUE AS DUAS RUNAS NA ORDEM', openBanner: 'RUNAS ACESAS · A TRILHA SE ABRIU' },
      { x: 7050, width: 40, height: 74, levers: [{ x: 6460, height: 13 }, { x: 6710, height: 27 }, { x: 6930, height: 13 }], hint: 'O SELO DA ÁRVORE EXIGE TRÊS RUNAS EM SEQUÊNCIA', openBanner: 'SELO ROMPIDO · A FLORESTA SOLTOU VOCÊ' },
    ],
    waves: [
      { x: 760, kind: 'greedling', count: 2, banner: 'VIGIAS DA MATA · A TRILHA NÃO ESTÁ VAZIA' },
      { x: 1900, kind: 'masked', count: 2, scale: 1.35, banner: 'CAÇADORES ENTRE AS RAÍZES!' },
      { x: 4000, kind: 'breeder', count: 1, scale: 1.25, banner: 'A CRIATURA EMPURRA VOCÊ PARA OS ESPINHOS!' },
      { x: 5700, kind: 'masked', count: 3, scale: 1.45, banner: 'SENTINELAS DO CÍRCULO DE PEDRAS!' },
      { x: 7700, kind: 'breeder', count: 2, scale: 1.4, banner: 'OS GUARDIÕES DA SAÍDA DESPERTARAM!' },
    ],
    final: { trigger: 8550, x: 8750, kind: 'breeder', hp: 285, damage: 30, speed: 43, banner: 'GUARDIÃO DA ÁRVORE ANCESTRAL · RESISTA ÀS RAÍZES', rewardBanner: 'GUARDIÃO DERROTADO · PEGUE O FRAGMENTO RÚNICO', exitBanner: 'FRAGMENTO RECOLHIDO · O CAMINHO DA FORTALEZA SE ABRIU' },
  }));
})();
