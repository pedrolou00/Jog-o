// Carregador clássico para abrir index.html diretamente por file:// sem Node.
(function () {
  const scripts = [
    'src/core/config.js',
    'src/core/events.js',
    'src/visuals/character_visuals.js',
    'src/narrative/character_lore.js',
    'src/core/character_registry.js',
    'src/engine/audio.js',
    'src/visuals/nomad_animation_asset.js',
    'src/visuals/sprites.js',
    'src/visuals/pedro_motion.js',
    'src/visuals/player_renderer.js',
    'src/game/world/model.js',
    'src/game/world/render.js',
    'src/game/entities/entity_id.js',
    'src/game/entities/player.js',
    'src/game/entities/villagers.js',
    'src/game/entities/enemies.js',
    'src/game/entities/animals.js',
    'src/game/entities/commander.js',
    'src/game/entities/isaac.js',
    'src/game/entities/pennywise.js',
    'src/narrative/dialogues.js',
    'src/narrative/quests.js',
    'src/narrative/story.js',
    'src/ui/theme.js',
    'src/ui/settings.js',
    'src/ui/screens/mode_select.js',
    'src/ui/screens/online_menu.js',
    'src/ui/screens/online_room.js',
    'src/ui/screens/online_join.js',
    'src/ui/screens/campaign_menu.js',
    'src/ui/screens/title_menu.js',
    'src/ui/world_map.js',
    'src/ui/hud.js',
    'src/scenarios/registry.js',
    'src/scenarios/shared/rules.js',
    'src/scenarios/forgotten_castle/render.js',
    'src/scenarios/forgotten_castle/index.js',
    'src/scenarios/balloon_forest/render.js',
    'src/scenarios/balloon_forest/index.js',
    'src/game/saves/runtime.js',
    'src/scenarios/stage1/hideouts.js',
    'src/scenarios/stage1/final_encounter.js',
    'src/scenarios/stage1/systems.js',
    'src/scenarios/stage1/render.js',
    'src/scenarios/stage1/index.js',
    'src/scenarios/camp/index.js',
    'src/scenarios/shared/expedition.js',
    'src/scenarios/stage2/marsh_art.js',
    'src/scenarios/stage2/patriota.js',
    'src/scenarios/stage2/encounters.js',
    'src/scenarios/stage2/index.js',
    'src/scenarios/stage3/index.js',
    'src/scenarios/stage4/index.js',
    'src/scenarios/stage5/index.js',
    'src/scenarios/commander/index.js',
    'src/scenarios/isaac/index.js',
    'src/scenarios/pennywise/index.js',
    'src/app/game_controller.js',
  ];

  function showLoadError(path) {
    const notice = document.createElement('div');
    notice.textContent = `Não foi possível carregar ${path}. Extraia o ZIP completo do GitHub antes de abrir o index.html.`;
    notice.style.cssText = 'position:fixed;z-index:10;left:50%;top:50%;transform:translate(-50%,-50%);width:min(680px,90vw);padding:24px;border:2px solid #facc15;border-radius:10px;background:#111827;color:#f8fafc;text-align:center;font:600 18px/1.6 Segoe UI,sans-serif;box-shadow:0 12px 48px #000c';
    document.body.append(notice);
  }

  function connectToolbar() {
    document.getElementById('btnFullscreen').addEventListener('click', () => K8.UI.Settings.toggleFullscreen());
    document.getElementById('btnMute').addEventListener('click', () => {
      K8.Audio.toggleMute();
      K8.UI.Settings.syncButtons();
    });
    document.getElementById('btnCrt').addEventListener('click', () => K8.UI.Settings.toggleCrt());
    document.getElementById('btnSettings').addEventListener('click', () => K8.UI.Settings.toggleOpen());

    window.addEventListener('keydown', (event) => {
      if (event.code === 'KeyM') setTimeout(() => K8.UI.Settings.syncButtons(), 10);
      if (event.code === 'KeyC' && !event.ctrlKey && !event.metaKey && !event.altKey) K8.UI.Settings.toggleCrt();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    });
  }

  function loadAt(index) {
    if (index === scripts.length) {
      connectToolbar();
      return;
    }
    const path = scripts[index];
    const script = document.createElement('script');
    script.src = path;
    script.onload = () => loadAt(index + 1);
    script.onerror = () => showLoadError(path);
    document.body.append(script);
  }

  loadAt(0);
})();
