// ============================================================
// CORE: INTEGRADOR DE PERSONAGENS (VISUAL [NICOLAS] + LORE [PEDRO])
// ============================================================
window.K8 = window.K8 || {};

K8.CharacterRegistry = (function () {
  const ORDER = ['ignis', 'kael', 'theron', 'bram', 'assassino'];
  const NOMAD = { id: 'nomade', name: 'Nômade', color: '#bfab89' };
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
    getNomadClass() {
      return NOMAD;
    },
    withLoadout(hero, cls) {
      const kit = cls.characters?.[0];
      if (!kit) {
        return { ...hero, hp: 130, speed: 115, damage: 14, attackCooldown: 0.36,
          specialCooldown: 0, range: 26, weaponType: 'unarmed', ultimate: null };
      }
      const { hp, speed, damage, attackCooldown, specialCooldown, range, weaponType,
        specialName, specialDesc, ultimate } = kit;
      return { ...hero, hp, speed, damage, attackCooldown, specialCooldown, range, weaponType,
        specialName, specialDesc, ultimate };
    },
    getById(id) {
      ensureInit();
      return byIdCache[id] || null;
    },
  };
})();
