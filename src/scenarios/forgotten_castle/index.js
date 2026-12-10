(function () {
// Cenário isolado do Castelo Esquecido.
window.K8 = window.K8 || {};

(function () {
  K8.Scenarios.register('forgotten_castle', {
    standalone: true,
    updateMode: 'exclusive',
    showNarrative: false,

    enter({ world, player, audio, dialogues, showBanner }) {
      // O piso pintado no panorama fica abaixo do chão lógico compartilhado.
      // Ajusta apenas a camada visual do herói; movimento e colisões continuam iguais.
      if (!player._forgottenCastleRender) {
        const renderPlayer = player.render;
        player.render = function (ctx, renderWorld, tick) {
          ctx.save();
          if (renderWorld.regionId === 'forgotten_castle') ctx.translate(0, 22);
          try {
            renderPlayer.call(this, ctx, renderWorld, tick);
          } finally {
            ctx.restore();
          }
        };
        player._forgottenCastleRender = true;
      }
      world.cameraX = 0;
      world.equipmentX = -10000;
      world.portals.length = 0;
      world.timeOfDay = 0.72;
      world.isNight = true;
      player.x = K8.CONFIG.WIDTH / 2;
      player.dir = 1;
      dialogues?.clear?.();
      audio?.setMood?.('night');
      audio?.playScenarioMusic?.(
        'forgotten_castle',
        'src/scenarios/forgotten_castle/assets/where-the-crown-fell.mp3',
        { loop: true, volume: 0.24 },
      );
      showBanner('CASTELO ESQUECIDO · SIGA PARA A DIREITA', 4);
    },

    update({ dt, world, player, input, width }) {
      player.update(dt, input, world);
      const cameraTarget = Math.max(0, Math.min(K8.CONFIG.WORLD_WIDTH - width, player.x - width / 2));
      world.cameraX += (cameraTarget - world.cameraX) * Math.min(1, dt * 8);
      input.interactPressed = false;
      input.ultimatePressed = false;
      input.jumpPressed = false;
    },

    renderWorld(context) {
      K8.Scenarios.ForgottenCastleRender.render(context);
    },

    getInteractionPrompt() {
      return null;
    },

    isComplete() {
      return false;
    },
  });
})();

})();
