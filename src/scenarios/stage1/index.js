(function () {
  const { enterRoad, updateRoad, resumeRoad } = K8.Scenarios.Stage1Systems;
  const { renderRoadProps, renderRoadScenery } = K8.Scenarios.Stage1Render;

  K8.Scenarios.register('stage1', {
    standalone: true,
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
    getInteractionPrompt: () => null,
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
