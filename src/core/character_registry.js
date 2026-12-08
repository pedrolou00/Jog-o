// ============================================================
// CORE: INTEGRADOR DE PERSONAGENS (VISUAL [NICOLAS] + LORE [PEDRO])
// ============================================================
window.K8 = window.K8 || {};

K8.CharacterRegistry = (function () {
  const ORDER = ['ignis', 'kael', 'theron', 'bram', 'assassino'];
  let classesCache = null;
  let byIdCache = null;

  function build() {
    const visuals = K8.CharacterVisuals || {};
    const lore = K8.CharacterLore || {};
    const classList = [];
    const byId = {};

    ORDER.forEach((id) => {
      const vis = visuals[id];
      const nar = lore[id];
      if (!vis || !nar) return;

      const unifiedChar = {
        id,
        // Dados narrativos & ficha (Pedro)
        name: nar.name,
        title: nar.title,
        kingdomName: nar.kingdomName || 'Reino 8-Bit',
        personality: nar.personality,
        bio: nar.bio,
        quotes: nar.quotes || {},
        hp: nar.stats.hp,
        speed: nar.stats.speed,
        damage: nar.stats.damage,
        attackCooldown: nar.stats.attackCooldown,
        specialCooldown: nar.stats.specialCooldown,
        range: nar.stats.range,
        weaponType: nar.stats.weaponType,
        specialName: nar.specialName,
        specialDesc: nar.specialDesc,
        ultimate: nar.ultimate,
        // Dados visuais (Nicolas)
        palette: vis.palette,
        visual: vis,
      };

      byId[id] = unifiedChar;

      classList.push({
        id: nar.classId || vis.classId,
        name: nar.className,
        role: nar.classRole,
        desc: nar.classDesc,
        color: vis.classColor,
        characters: [unifiedChar],
      });
    });

    classesCache = classList;
    byIdCache = byId;
    // Mantem K8.CLASSES preenchido para compatibilidade total com modulos existentes
    K8.CLASSES = classList;
  }

  function ensureInit() {
    if (!classesCache) build();
  }

  return {
    init: build,
    getAllClasses() {
      ensureInit();
      return classesCache;
    },
    getById(id) {
      ensureInit();
      return byIdCache[id] || null;
    },
  };
})();
