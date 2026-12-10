(function () {
  const { enterRoad, updateRoad, resumeRoad, getPlatformFloor, getPuzzlePrompt } = K8.Scenarios.Stage1Systems;
  const { renderRoadProps, renderRoadScenery } = K8.Scenarios.Stage1Render;

  K8.Scenarios.register('stage1', {
    standalone: true,
    worldWidth: 4300,
    showNarrative: false,
    showBase: false,
    advanceTime: false,
    enter: enterRoad,
    afterPlayerUpdate: updateRoad,
    renderScenery: renderRoadScenery,
    renderForeground: renderRoadProps,
    loadEntry: resumeRoad,
    continueKey: 'KeyL',
    mapDetail: 'Enter: início  •  L: última fogueira',
    getInteractionPrompt: getPuzzlePrompt,
    getPlatformFloor,
    isComplete: ({ world }) => world.road.complete,
    retryEntry: ({ world }) => world.road.checkpoint,
    nextRegion: 'stage2',
    endText: {
      win: 'FASE 1 CONCLUÍDA!',
      winSummary: 'Estrada liberada. A Fase 2 está adiante.',
      loss: 'O HERÓI CAIU...',
      lossSummary: 'Volte à última fogueira e tente novamente.',
      retry: '[ENTER] Tentar novamente   [R] Voltar ao mapa',
    },
  });
})();
