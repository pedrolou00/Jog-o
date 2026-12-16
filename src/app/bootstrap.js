// Compatibilidade temporária: os módulos antigos registram APIs no namespace K8.
import '../core/config.js';
import '../core/events.js';
import '../visuals/character_visuals.js';
import '../narrative/character_lore.js';
import '../core/character_registry.js';
import '../engine/audio.js';
import '../visuals/nomad_animation_asset.js';
import '../visuals/sprites.js';
import '../visuals/pedro_motion.js';
import '../visuals/player_renderer.js';
import '../engine/world.js';
import '../engine/entities.js';
import '../game/saves/repository.js';
import '../game/sessions/host_session.js';
import '../game/sessions/local_transport.js';
import '../narrative/dialogues.js';
import '../narrative/quests.js';
import '../narrative/story.js';
import '../ui/theme.js';
import '../ui/settings.js';
import '../ui/menu.js';
import '../ui/screens/mode_select.js';
import '../ui/screens/online_menu.js';
import '../ui/screens/online_room.js';
import '../ui/screens/online_join.js';
import '../ui/screens/campaign_menu.js';
import '../ui/world_map.js';
import '../ui/hud.js';
import '../scenarios/registry.js';
import '../scenarios/shared/rules.js';
import '../scenarios/forgotten_castle/render.js';
import '../scenarios/forgotten_castle/index.js';
import '../scenarios/balloon_forest/render.js';
import '../scenarios/balloon_forest/index.js';
import '../scenarios/stage1/hideouts.js';
import '../scenarios/stage1/final_encounter.js';
import '../scenarios/stage1/systems.js';
import '../scenarios/stage1/render.js';
import '../scenarios/stage1/index.js';
import '../scenarios/camp/index.js';
import '../scenarios/shared/expedition.js';
import '../scenarios/stage2/marsh_art.js';
import '../scenarios/stage2/patriota.js';
import '../scenarios/stage2/encounters.js';
import '../scenarios/stage2/index.js';
import '../scenarios/stage3/index.js';
import '../scenarios/stage4/index.js';
import '../scenarios/stage5/index.js';
import '../scenarios/commander/index.js';
import '../scenarios/isaac/index.js';
import '../scenarios/pennywise/index.js';
import '../core/main.js';

document.getElementById('btnFullscreen').addEventListener('click', () => {
  K8.UI.Settings.toggleFullscreen();
});
document.getElementById('btnMute').addEventListener('click', () => {
  K8.Audio.toggleMute();
  K8.UI.Settings.syncButtons();
});
document.getElementById('btnCrt').addEventListener('click', () => {
  K8.UI.Settings.toggleCrt();
});
document.getElementById('btnSettings').addEventListener('click', () => {
  K8.UI.Settings.toggleOpen();
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') {
    setTimeout(() => K8.UI.Settings.syncButtons(), 10);
  }
  if (event.code === 'KeyC' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    K8.UI.Settings.toggleCrt();
  }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
    event.preventDefault();
  }
});
