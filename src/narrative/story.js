// ============================================================
// NARRATIVA [PEDRO]: ENREDO PRINCIPAL E NOME DO REINO POR HERÓI
// ============================================================
window.K8 = window.K8 || {};

K8.Story = (function () {
  let activeHero = null;
  let initialized = false;

  function speakHero(text, duration) {
    if (!activeHero || !K8.Dialogues) return;
    K8.Dialogues.enqueue({
      speaker: activeHero.name,
      speakerTitle: activeHero.kingdomName || activeHero.title,
      speakerPortraitId: activeHero.id,
      text,
      accentColor: '#facc15',
      duration: duration || 5.0,
    });
  }

  function speakKingdom(title, text, color, duration) {
    if (!K8.Dialogues) return;
    const realm = (activeHero && activeHero.kingdomName) || 'Reino 8-Bit';
    K8.Dialogues.enqueue({
      speaker: title || realm,
      speakerTitle: realm,
      text,
      accentColor: color || '#38bdf8',
      duration: duration || 4.5,
    });
  }

  function init() {
    if (initialized || !K8.Events) return;
    initialized = true;

    K8.Events.on('game:started', (payload) => {
      if (K8.Dialogues) K8.Dialogues.clear();
      activeHero = K8.CharacterRegistry ? K8.CharacterRegistry.getById(payload.heroId) : null;
      if (activeHero) {
        const intro = (activeHero.quotes && activeHero.quotes.intro) || 'Vamos reconstruir nosso reino!';
        speakHero(intro, 5.2);
      }
    });

    K8.Events.on('base:upgraded', (payload) => {
      if (!payload) return;
      if (payload.level === 1) {
        speakKingdom('Oficinas Liberadas!', 'Agora contrate aldeões nos acampamentos e compre Martelo ou Arco nas oficinas.', '#fde047', 5.0);
      } else if (payload.level === 4) {
        speakKingdom(null, 'A Cidadela atingiu seu poder máximo! Hora de destruir os Portais!', '#facc15', 4.8);
      }
    });

    K8.Events.on('night:started', (payload) => {
      if (payload && payload.isBloodMoon) {
        speakKingdom('Lua de Sangue', 'Os portais pulsam com fúria redobrada esta noite!', '#f43f5e', 4.6);
      }
    });

    K8.Events.on('boss:spawned', () => {
      speakKingdom('Comandante Careca', 'Ha! Vamos ver se vocês aguentam a minha coleção de bonecas!', '#4ade80', 4.5);
    });

    K8.Events.on('boss:defeated', () => {
      speakKingdom('Chefe Derrotado', 'O Comandante Careca foi derrotado! Pegue suas moedas!', '#4ade80', 4.5);
    });

    K8.Events.on('portal:destroyed', (payload) => {
      if (payload && payload.remaining > 0) {
        speakKingdom('Portal Destruído!', 'Falta apenas 1 Portal da Ganância para libertar o reino.', '#e879f9', 4.8);
      }
    });
  }

  return { init };
})();
