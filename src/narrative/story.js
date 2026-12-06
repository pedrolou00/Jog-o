// ============================================================
// NARRATIVA [PEDRO]: ENREDO PRINCIPAL E ACONTECIMENTOS DO REINO
// ============================================================
window.K8 = window.K8 || {};

K8.Story = (function () {
  let activeHero = null;
  let initialized = false;

  function speakHero(text, duration) {
    if (!activeHero || !K8.Dialogues) return;
    K8.Dialogues.enqueue({
      speaker: activeHero.name,
      speakerTitle: activeHero.title,
      speakerPortraitId: activeHero.id,
      text,
      accentColor: '#facc15',
      duration: duration || 5.2,
    });
  }

  function speakNarrator(title, text, color, duration) {
    if (!K8.Dialogues) return;
    K8.Dialogues.enqueue({
      speaker: title || 'Crônica do Reino',
      text,
      accentColor: color || '#38bdf8',
      duration: duration || 4.8,
    });
  }

  function init() {
    if (initialized || !K8.Events) return;
    initialized = true;

    K8.Events.on('game:started', (payload) => {
      if (K8.Dialogues) K8.Dialogues.clear();
      activeHero = K8.CharacterRegistry ? K8.CharacterRegistry.getById(payload.heroId) : null;
      if (activeHero && activeHero.quotes && activeHero.quotes.intro) {
        speakHero(activeHero.quotes.intro, 5.5);
      }
    });

    K8.Events.on('base:upgraded', (payload) => {
      if (!payload) return;
      if (payload.level === 1) {
        speakNarrator('Fogueira Acesa', 'As primeiras tendas surgem e viajantes voltam a buscar abrigo.', '#fde047', 4.5);
      } else if (payload.level === 2) {
        speakNarrator('Vila de Madeira', 'Muralhas de pedra e torres de vigia agora defendem nossa fronteira.', '#fde047', 4.5);
      } else if (payload.level === 4) {
        speakNarrator('A Cidadela Real', 'O reino alcançou seu auge! Marche contra os Portais da Ganância!', '#facc15', 5.2);
      }
    });

    K8.Events.on('night:started', (payload) => {
      if (payload && payload.isBloodMoon) {
        speakNarrator('Lua de Sangue', 'Os portais pulsam com fúria redobrada esta noite!', '#f43f5e', 4.6);
      } else if (payload && payload.day === 1 && activeHero && activeHero.quotes && activeHero.quotes.night) {
        speakHero(activeHero.quotes.night, 4.5);
      }
    });

    K8.Events.on('boss:spawned', () => {
      speakNarrator('Comandante Careca', 'Ha! Vamos ver se vocês aguentam a minha coleção de bonecas!', '#4ade80', 4.5);
      if (activeHero && activeHero.quotes && activeHero.quotes.boss) {
        speakHero(activeHero.quotes.boss, 4.5);
      }
    });

    K8.Events.on('boss:defeated', () => {
      speakNarrator('Chefe Derrotado', 'O Comandante Careca bate em retirada deixando um tesouro real!', '#4ade80', 4.5);
    });

    K8.Events.on('portal:destroyed', (payload) => {
      if (payload && payload.remaining > 0) {
        speakNarrator('Um Portal Caiu!', 'Resta apenas 1 Portal da Ganância corrompendo as bordas do reino.', '#e879f9', 5.0);
      }
    });
  }

  return { init };
})();
