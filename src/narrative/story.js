// ============================================================
// NARRATIVA [PEDRO]: ENREDO PRINCIPAL E NOME DO REINO POR HERÓI
// ============================================================
window.K8 = window.K8 || {};

K8.Story = (function () {
  let activeHero = null;
  let heroDialogue = true;
  let initialized = false;

  function speakHero(text, duration) {
    if (!heroDialogue || !text || !activeHero || !K8.Dialogues) return;
    K8.Dialogues.enqueue({
      speaker: activeHero.name,
      speakerTitle: activeHero.kingdomName || activeHero.title,
      speakerPortraitId: activeHero.id,
      text,
      accentColor: '#facc15',
      duration: duration || 5.0,
    });
  }

  function speakKingdom(title, text, color, duration, voiceId) {
    if (!K8.Dialogues) return;
    const realm = (activeHero && activeHero.kingdomName) || 'Reino 8-Bit';
    K8.Dialogues.enqueue({
      speaker: title || realm,
      speakerTitle: realm,
      text,
      voiceId,
      accentColor: color || '#38bdf8',
      duration: duration || 4.5,
    });
  }

  function init() {
    if (initialized || !K8.Events) return;
    initialized = true;

    K8.Events.on('game:started', (payload) => {
      if (K8.Dialogues) {
        K8.Dialogues.setBossFocus(false);
        K8.Dialogues.clear();
      }
      heroDialogue = payload.heroDialogue !== false;
      activeHero = K8.CharacterRegistry ? K8.CharacterRegistry.getById(payload.heroId) : null;
      if (activeHero) {
        const intro = (activeHero.quotes && activeHero.quotes.intro) || 'Vamos reconstruir nosso reino!';
        speakHero(intro, 5.2);
      }
    });

    K8.Events.on('game:gameover', () => K8.Dialogues?.clear());

    K8.Events.on('villager:recruited', () => {
      if (K8.Dialogues?.getCurrent()) return;
      speakKingdom('Aldeão', 'Pode contar comigo. Onde precisam de ajuda?', '#fde047', 3.4, 'npc');
    });

    K8.Events.on('base:upgraded', (payload) => {
      if (!payload) return;
      if (payload.level === 1) {
        speakKingdom('Mestre das Oficinas', 'As oficinas abriram! Contrate aldeões e compre um martelo ou um arco.', '#fde047', 6.2, 'npc');
      } else if (payload.level === 4) {
        speakKingdom(null, 'A Cidadela atingiu seu poder máximo! Hora de destruir os Portais!', '#facc15', 4.8);
      }
    });

    K8.Events.on('night:started', (payload) => {
      if (payload && payload.isBloodMoon) {
        speakKingdom('Lua de Sangue', 'Os portais pulsam com fúria redobrada esta noite!', '#f43f5e', 4.6);
        speakHero(activeHero?.quotes?.bloodMoon, 4.6);
      } else if (payload?.day === 1) speakHero(activeHero?.quotes?.night, 4.6);
    });

    K8.Events.on('boss:spawned', () => {
      K8.Dialogues?.setBossFocus(true);
    });

    K8.Events.on('boss:defeated', ({ arena, boss } = {}) => {
      K8.Dialogues?.setBossFocus(false);
      if (arena) {
        if (arena === 'commander') K8.Dialogues?.playCommanderVoice('defeat');
        speakKingdom('Chefe Derrotado', boss + ' foi derrotado!', '#4ade80', 3.2);
        return;
      }
      K8.Dialogues?.playCommanderVoice('defeat');
      speakKingdom('Chefe Derrotado', 'O Comandante Careca foi derrotado! Pegue suas moedas!', '#4ade80', 4.5);
    });

    K8.Events.on('boss:tank', () => K8.Dialogues?.playTankIntro());

    K8.Events.on('portal:destroyed', (payload) => {
      K8.Dialogues?.playPortalLaugh();
      if (payload && payload.remaining > 0) {
        const remainingText = payload.remaining === 1
          ? 'Falta apenas 1 Portal da Ganância para libertar o reino.'
          : `Faltam ${payload.remaining} Portais da Ganância para libertar o reino.`;
        speakKingdom('Portal Destruído!', remainingText, '#e879f9', 4.8);
        speakHero(activeHero?.quotes?.portalDestroyed, 4.8);
      }
    });
  }

  return { init };
})();
