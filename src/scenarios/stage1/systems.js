(function () {
  const checkpoints = [
    { x: 1000, lesson: 'village', hint: 'SIGA ATÉ O POSTO MAIS ADIANTE' },
    { x: 1670, lesson: 'exit', hint: '[SHIFT] + [D] E [W] PARA SALTAR O RIO' },
    { x: 2390, lesson: 'exit', hint: 'SIGA ATÉ O PORTÃO DAS DUAS ALAVANCAS' },
    { x: 3270, lesson: 'exit', hint: 'USE OS PILARES DO DESFILADEIRO COMO APOIO' },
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

  function enterRoad({ world, player, showBanner, viewWidth, entry, audio }) {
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
      exitX: 4120,
      carts: [435, 1150, 2550, 2860],
      rivers: [
        { left: 1817, right: 1877, planks: 0 },
        { left: 2129, right: 2225, planks: 19 },
        { left: 2960, right: 3070, planks: 22 },
        { left: 3370, right: 3538, planks: 0 },
      ],
      puzzles: [
        { x: 1118, progress: checkpoint >= 1 ? 1 : 0, levers: [{ x: 1005, height: 48 }],
          hint: 'PORTÃO TRANCADO · SUBA PELA DIREITA E VOLTE PELO ALTO' },
        { x: 2818, progress: checkpoint >= 3 ? 2 : 0, levers: [{ x: 2750, height: 53 }, { x: 2607, height: 25 }],
          hint: 'DUAS ALAVANCAS · ACIONE I NO ALTO, DEPOIS VOLTE PARA II' },
        { x: 3980, height: 96, progress: 0,
          levers: [{ x: 3876, height: 43 }, { x: 3758, height: 27 }, { x: 3924, height: 64 }],
          hint: 'PORTÃO TRIPLO · ENCONTRE I, DEPOIS II E III' },
      ],
      platforms: [
        { left: 1064, right: 1109, height: 16 }, { left: 1021, right: 1062, height: 32 },
        { left: 978, right: 1024, height: 48 },
        { left: 2588, right: 2630, height: 25 }, { left: 2621, right: 2670, height: 13 },
        { left: 2681, right: 2710, height: 31 }, { left: 2727, right: 2772, height: 53 },
        { left: 3404, right: 3421, height: 10, stone: true },
        { left: 3450, right: 3470, height: 19, stone: true },
        { left: 3497, right: 3514, height: 12, stone: true },
        { left: 3738, right: 3778, height: 27 }, { left: 3779, right: 3813, height: 13 },
        { left: 3821, right: 3852, height: 29 }, { left: 3860, right: 3894, height: 43 },
        { left: 3908, right: 3941, height: 64 },
      ],
      jumpCoins: [443, 1149, 1838, 1858, 2168, 2190, 2550, 2860, 3004, 3024, 3412, 3458, 3505, 4050]
        .filter(x => !saved || x >= saved.x)
        .map(x => ({ x, collected: false })),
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
    audio.playScenarioMusic?.('stage1', 'src/scenarios/stage1/assets/Bramble_and_Bone.mp3', { loop: true, volume: 0.26 });
    showBanner(saved ? 'FOGUEIRA SALVA · ' + saved.hint : 'ESTRADA DO ACAMPAMENTO · [D] OU [→] PARA ANDAR', 60);
  }

  function getPlatformFloor({ world, x, previousY }) {
    const ground = K8.CONFIG.GROUND_Y;
    let floor = ground;
    for (const { left, right, height } of world.road.platforms) {
      const top = ground - height;
      if (x >= left && x <= right && previousY <= top + 0.5) floor = Math.min(floor, top);
    }
    return floor;
  }

  function getPuzzlePrompt({ world, player, audio, showBanner }) {
    if (player.jumping) return null;
    const ground = K8.CONFIG.GROUND_Y;
    for (const puzzle of world.road.puzzles) {
      if (puzzle.progress >= puzzle.levers.length) continue;
      const index = puzzle.levers.findIndex(({ x, height }) => Math.abs(player.x - x) < 14 &&
        Math.abs(player.y - (ground - height)) < 2);
      if (index < 0 || index < puzzle.progress) continue;
      const lever = puzzle.levers[index];
      return {
        x: lever.x, y: ground - lever.height - 13, cost: 0,
        label: puzzle.levers.length === 1 ? 'Acionar alavanca' : 'Acionar alavanca ' + ['I', 'II', 'III'][index],
        action() {
          if (index !== puzzle.progress) {
            showBanner('ACIONE PRIMEIRO A ALAVANCA ' + ['I', 'II', 'III'][puzzle.progress], 4);
            return;
          }
          puzzle.progress++;
          audio?.play('build');
          showBanner(puzzle.progress === puzzle.levers.length ? 'PORTÃO ABERTO · SIGA ADIANTE' : 'ALAVANCA ATIVADA · PROCURE A MARCA ' + ['I', 'II', 'III'][puzzle.progress], 4);
        },
      };
    }
    return null;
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
    if (!player.jumping && player.y >= ground && road.rivers.some(({ left, right, planks }) =>
      player.x > left + planks && player.x < right - planks)) {
      restart(road.checkpoint);
      return true;
    }

    for (const puzzle of road.puzzles) {
      if (puzzle.progress >= puzzle.levers.length || Math.abs(player.x - puzzle.x) >= 10) continue;
      player.x = puzzle.x + (previousX <= puzzle.x ? -10 : 10);
      player.vx = 0;
      if (!puzzle.hinted) {
        puzzle.hinted = true;
        showBanner(puzzle.hint, 6);
      }
    }
    for (const coin of road.jumpCoins) {
      if (coin.collected || !player.jumping || player.y > ground - 14 || Math.abs(coin.x - player.x) >= 10) continue;
      coin.collected = true;
      player.coins++;
      world.spawnParticles(coin.x, ground - 29, '#fbd36e', 5, 36);
      audio.play('coin');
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

    if (!road.complete && road.lesson === 'exit' && player.x >= road.exitX) {
      road.complete = true;
      saveRoad(player.char.id, -1);
    }
  }

  K8.Scenarios.Stage1Systems = { enterRoad, updateRoad, resumeRoad, getPlatformFloor, getPuzzlePrompt };
})();
