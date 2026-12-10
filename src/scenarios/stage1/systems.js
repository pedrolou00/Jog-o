(function () {
  const checkpoints = [
    { x: 1000, lesson: 'village', hint: 'SIGA ATÉ O POSTO MAIS ADIANTE' },
    { x: 1670, lesson: 'exit', hint: '[SHIFT] + [D] E [W] PARA SALTAR O RIO' },
    { x: 2390, lesson: 'exit', hint: 'SIGA ATÉ A PLACA DA FASE 2' },
  ];
  const repository = new K8.CampaignRepository();
  const latest = new Map();
  let pending = Promise.resolve();

  async function resumeRoad(hero) {
    if (latest.has(hero)) return latest.get(hero);
    try {
      return (await repository.load())?.campaign?.scenarios?.stage1?.checkpoints?.[hero] ?? -1;
    } catch {
      return -1;
    }
  }

  function saveRoad(hero, index) {
    latest.set(hero, index);
    pending = pending.then(async () => {
      const { campaign = {} } = (await repository.load()) ?? {};
      const scenarios = campaign.scenarios ?? {};
      const stage1 = scenarios.stage1 ?? {};
      const saved = { ...stage1.checkpoints };
      if (index < 0) delete saved[hero];
      else saved[hero] = index;
      await repository.save({ ...campaign, scenarios: { ...scenarios, stage1: { ...stage1, checkpoints: saved } } });
    }).catch(error => console.warn('Falha ao salvar a fogueira da Fase 1.', error));
  }

  function enterRoad({ world, player, showBanner, viewWidth, entry }) {
    const checkpoint = Number.isInteger(entry) && checkpoints[entry] ? entry : -1;
    const saved = checkpoints[checkpoint];
    player.x = saved?.x ?? 120;
    player.dir = 1;
    world.cameraX = Math.max(0, player.x - viewWidth / 2);
    world.base.x = 72;
    world.equipmentX = world.farm.x = world.shrine.x = world.stable.x = -1000;
    for (const key of ['walls', 'towers', 'stands', 'camps', 'portals', 'villagers', 'animals']) world[key].length = 0;
    const road = world.road = {
      lesson: saved?.lesson ?? 'walk',
      checkpoint,
      checkpoints,
      complete: false,
      exitX: 3230,
      carts: [435, 1150, 2550, 2860],
      rivers: [
        { left: 1817, right: 1877, planks: 0 },
        { left: 2129, right: 2225, planks: 19 },
        { left: 2960, right: 3064, planks: 22 },
      ],
      buildings: [
        { x: 800, name: 'stall', height: 47 },
        { x: 1260, name: 'tavern', height: 72 },
        { x: 1470, name: 'checkpoint', height: 83 },
      ],
    };
    world.trees = world.trees.filter(tree => !tree.towerSite &&
      !road.rivers.some(({ left, right }) => tree.x >= left - 12 && tree.x <= right + 12));
    world.buildingSites = [
      ...road.buildings.map(({ x }) => [x, 62]),
      ...checkpoints.map(({ x }) => [x, 19]),
      ...road.carts.map(x => [x, 26]),
    ];
    world.townBounds = null;
    showBanner(saved ? 'FOGUEIRA SALVA · ' + saved.hint : 'ESTRADA DO ACAMPAMENTO · [D] OU [→] PARA ANDAR', 60);
  }

  function updateRoad({ world, player, input, previousX, restart, showBanner, audio }) {
    if (player.hp <= 0) return;
    const ground = K8.CONFIG.GROUND_Y;
    const road = world.road;
    player.x = Math.min(player.x, road.exitX);
    const cart = road.carts.find(x => Math.abs(player.x - x) < 20);
    if (cart !== undefined && player.y > ground - 15) {
      player.x = cart + (previousX <= cart ? -20 : 20);
      player.vx = 0;
    }
    if (!player.jumping && road.rivers.some(({ left, right, planks }) =>
      player.x > left + planks && player.x < right - planks)) {
      restart(road.checkpoint);
      return true;
    }

    const advance = (lesson, message) => {
      road.lesson = lesson;
      showBanner(message, 60);
    };
    switch (road.lesson) {
      case 'walk':
        if (player.x >= 230) advance('jump', '[W] OU [↑] PARA PULAR A CARROÇA');
        break;
      case 'jump':
        if (player.jumping) advance('run', '[SHIFT] AO ANDAR PARA CORRER');
        break;
      case 'run':
        if ((input.sprint && player.vx > 5) || player.x >= 555) advance('attack', '[J], [ESPAÇO] OU CLIQUE PARA ATACAR');
        break;
      case 'attack':
        if (player.swingTimer > 0) advance('road', 'SIGA À DIREITA ATÉ AS CASAS DA ESTRADA');
        break;
      case 'road':
        if (player.x >= 660) {
          world.enemies.push(new K8.Enemy('greedling', 805, 1, 1, true));
          advance('firstFight', 'DERROTE A CRIATURA NA ESTRADA');
        }
        break;
      case 'firstFight':
        if (world.enemies.length === 0) advance('village', 'SIGA ATÉ O POSTO MAIS ADIANTE');
        break;
      case 'village':
        if (player.x >= 1370) {
          world.villagers.push(new K8.Villager('idle', 1400));
          for (const x of [1530, 1575]) world.enemies.push(new K8.Enemy('greedling', x, 1, 1, true));
          advance('secondFight', 'DEFENDA O POSTO · DERROTE OS DOIS INVASORES');
        }
        break;
      case 'secondFight':
        if (world.enemies.length === 0) advance('exit', 'CAMINHO LIVRE · SIGA ATÉ A PLACA DA FASE 2');
        break;
    }

    const next = checkpoints.findIndex(({ x, lesson }, i) =>
      i > road.checkpoint && road.lesson === lesson && Math.abs(player.x - x) <= 22);
    if (next >= 0) {
      const { x, hint } = checkpoints[next];
      road.checkpoint = next;
      saveRoad(player.char.id, next);
      audio.play('dawn');
      world.spawnParticles(x, ground - 7, '#fbbf24', 12, 32);
      showBanner('FOGUEIRA ATIVADA · ' + hint, 60);
    }

    if (road.lesson === 'exit' && player.x >= road.exitX) {
      road.complete = true;
      saveRoad(player.char.id, -1);
    }
  }

  K8.Scenarios.Stage1Systems = { enterRoad, updateRoad, resumeRoad };
})();
