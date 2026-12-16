(function () {
  const locomotion = new Image();
  const actions = new Image();
  const dagger = new Image();
  const daggerCombo = new Image();
  const daggerTuck = new Image();
  locomotion.src = 'src/visuals/art/pedro-locomotion.png';
  actions.src = 'src/visuals/art/pedro-actions.png';
  dagger.src = 'src/visuals/art/pedro-dagger.png';
  daggerCombo.src = 'src/visuals/art/pedro-dagger-combo.png';
  daggerTuck.src = 'src/visuals/art/pedro-dagger-tuck.png';

  // Source rectangle, sole height and horizontal anchor, all in atlas pixels.
  const walking = [
    [50, 16, 246, 283, 281, 121], [378, 23, 203, 273, 271, 102],
    [695, 15, 165, 281, 279, 85], [996, 15, 186, 280, 278, 92],
    [45, 325, 250, 276, 274, 123], [365, 328, 203, 272, 270, 106],
    [685, 327, 184, 274, 272, 95], [988, 324, 220, 283, 281, 106],
  ];
  const running = [
    [40, 647, 261, 263, 261, 122], [352, 647, 221, 262, 260, 117],
    [658, 640, 239, 263, 261, 124], [974, 635, 233, 228, 226, 119],
    [44, 945, 240, 272, 270, 113], [359, 946, 203, 267, 265, 102],
    [673, 943, 216, 272, 270, 100], [984, 941, 219, 259, 257, 103],
  ];
  const jumping = [
    [41, 525, 147, 165, 164, 74], [267, 479, 146, 200, 198, 73],
    [489, 463, 157, 196, 194, 79], [712, 460, 162, 157, 155, 81],
    [943, 474, 160, 212, 210, 80], [1170, 512, 159, 178, 177, 80],
  ];
  const punching = [
    [38, 708, 149, 203, 201, 75], [265, 709, 136, 202, 200, 68],
    [480, 708, 176, 201, 199, 74], [708, 710, 194, 201, 199, 81],
    [943, 711, 167, 200, 198, 84], [1180, 712, 146, 199, 197, 73],
  ];
  const recovery = [
    [21, 941, 199, 194, 192, 100], [258, 950, 171, 185, 183, 86],
    [480, 937, 159, 198, 196, 80], [690, 996, 194, 139, 137, 109],
    [943, 982, 159, 152, 150, 80], [1180, 936, 148, 198, 196, 74],
  ];
  const daggerCuts = [
    [62, 21, 228, 322, 320, 116], [416, 26, 256, 317, 315, 131],
    [777, 26, 253, 317, 315, 109], [1127, 37, 317, 306, 304, 136],
    [1498, 45, 258, 298, 296, 111], [1868, 36, 242, 307, 305, 123],
  ];
  const daggerWalk = [
    [63, 384, 236, 322, 320, 120], [423, 387, 221, 319, 317, 113],
    [783, 382, 222, 323, 321, 113], [1150, 388, 228, 321, 319, 116],
    [1511, 389, 194, 317, 315, 99], [1874, 386, 217, 321, 319, 111],
  ];
  const daggerReturn = [
    [54, 41, 314, 304, 302, 160], [510, 41, 276, 305, 303, 141],
    [941, 36, 266, 310, 308, 114], [1365, 24, 262, 322, 320, 113],
    [1792, 24, 243, 323, 321, 104],
  ];
  const daggerThrust = [
    [74, 417, 263, 303, 301, 134], [496, 407, 288, 313, 311, 121],
    [891, 413, 406, 307, 305, 171], [1362, 408, 266, 312, 310, 112],
    [1802, 399, 250, 321, 319, 128],
  ];
  const daggerSequences = ['daggerCut', 'daggerReturn', 'daggerThrust'];
  const daggerTuckRun = [
    [36, 13, 418, 403, 401, 203], [499, 13, 350, 407, 405, 188],
    [948, 13, 372, 406, 404, 174], [1396, 13, 322, 407, 405, 174],
  ];
  const daggerTuckJump = [
    [53, 459, 362, 394, 392, 187], [501, 459, 333, 363, 361, 181],
  ];
  const sequences = {
    walk: { image: locomotion, frames: walking, referenceHeight: 276 },
    run: { image: locomotion, frames: running, referenceHeight: 276 },
    jump: { image: actions, frames: jumping, referenceHeight: 212 },
    punch: { image: actions, frames: punching, referenceHeight: 212 },
    recover: { image: actions, frames: recovery, referenceHeight: 212 },
    daggerWalk: { image: dagger, frames: daggerWalk, referenceHeight: 319, holdsDagger: true },
    daggerCut: { image: dagger, frames: daggerCuts, referenceHeight: 319, holdsDagger: true },
    daggerReturn: { image: daggerCombo, frames: daggerReturn, referenceHeight: 309, holdsDagger: true },
    daggerThrust: { image: daggerCombo, frames: daggerThrust, referenceHeight: 309, holdsDagger: true },
    daggerTuckRun: { image: daggerTuck, frames: daggerTuckRun, referenceHeight: 410, holdsDagger: true },
    daggerTuckJump: { image: daggerTuck, frames: daggerTuckJump, referenceHeight: 410, holdsDagger: true },
  };
  const punchBeats = [0.12, 0.31, 0.47, 0.64, 0.82];
  const previous = new WeakMap();

  function updateTrack(player, tick, sprinting) {
    let track = previous.get(player);
    if (!track || tick < track.tick || tick - track.tick > 0.20) {
      track = { tick, x: player.x, dir: player.dir, hp: player.hp, airborne: player.jumping,
        moving: false, sprinting: false, attacking: false, gait: 2, landed: -Infinity, braked: -Infinity,
        sprintBraked: false, daggerDrawn: false, tuckingSince: -Infinity, tuckDistance: 0,
        hurt: -Infinity, retracted: -Infinity };
      previous.set(player, track);
    }
    if (track.tick === tick) return track;

    const delta = Math.abs(player.x - track.x);
    const moving = delta > 0.035 && delta < 32 && Math.abs(player.vx) > 5;
    if (moving && Number.isFinite(track.tuckingSince)) track.tuckDistance += delta;
    const attacking = player.swingTimer > 0;
    if (track.airborne && !player.jumping) track.landed = tick;
    if (!player.jumping && track.moving &&
        (!moving || track.dir !== player.dir || (track.sprinting && !sprinting))) {
      track.braked = tick;
      track.sprintBraked = track.sprinting;
    }
    if (player.hp < track.hp) track.hurt = tick;
    if (track.attacking && !attacking) track.retracted = tick;
    if (moving && !player.jumping) {
      if (!track.moving) track.gait = 2;
      track.gait = (track.gait + delta / (sprinting ? 9.3 : 7.35)) % 8;
    }
    Object.assign(track, { tick, x: player.x, dir: player.dir, hp: player.hp,
      airborne: player.jumping, moving, sprinting, attacking });
    return track;
  }

  function choosePose(player, track, tick, sprinting, stunned) {
    const unarmed = player.char.weaponType === 'unarmed';
    const hasCombo = player.usesPedroDaggerCombo?.();
    if (hasCombo && stunned) return ['recover', player.vy < -5 ? 2 : 4];
    if (hasCombo && player.swingTimer > 0) {
      const pose = player.getDaggerComboPose();
      if (pose) return [daggerSequences[pose.step], pose.frame, pose];
    }
    if (!unarmed && !hasCombo && (player.swingTimer > 0 || player.specialPoseTimer > 0)) return null;
    const hurt = tick - track.hurt;
    if (hurt < 0.16 && !player.jumping) return ['recover', hurt < 0.075 ? 2 : 5];
    if (unarmed && player.swingTimer > 0) {
      const progress = 1 - player.swingTimer / (player.swingDuration || 0.22);
      return ['punch', punchBeats.reduce((frame, beat) => frame + Number(progress >= beat), 0)];
    }
    if (player.jumping) {
      const speed = player.vy;
      const frame = speed < -147 ? 0 : speed < -90 ? 1 : speed < -26 ? 2 : speed < 57 ? 3 : 4;
      return ['jump', frame];
    }
    if (tick - track.landed < (track.moving ? 0.07 : 0.11)) return ['jump', 5];
    const braking = tick - track.braked;
    if ((!hasCombo || track.sprintBraked) && braking < (track.moving ? 0.055 : 0.12)) {
      return ['recover', braking < 0.055 ? 0 : 1];
    }
    if (track.moving) {
      if (!sprinting && hasCombo && dagger.naturalWidth) return ['daggerWalk', Math.floor(track.gait * 0.75)];
      return [sprinting ? 'run' : 'walk', Math.floor(track.gait)];
    }
    if (unarmed && tick - track.retracted < 0.08) return ['punch', 5];
    if (hasCombo && dagger.naturalWidth) return ['daggerCut', 0];
    return null;
  }

  function drawCutTrail(ctx, step, elapsed, scale) {
    const duration = step === 2 ? 0.047 : 0.062;
    if (elapsed < -0.012 || elapsed >= duration) return;
    const progress = (elapsed + 0.012) / (duration + 0.012);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.globalAlpha *= Math.sin(progress * Math.PI) * 0.37;
    ctx.strokeStyle = '#b5b7a9';
    ctx.lineWidth = 0.74;
    ctx.beginPath();
    if (step === 2) {
      ctx.moveTo(16 + progress * 5, -14.6);
      ctx.lineTo(25 + progress * 2, -13.9);
    } else {
      const reverse = step === 1;
      ctx.moveTo(reverse ? 15 : 13, reverse ? -11 : -20);
      ctx.quadraticCurveTo(21 + progress * 2, reverse ? -16 : -22, 22, reverse ? -22 : -14);
    }
    ctx.stroke();
    ctx.restore();
  }

  function draw(ctx, player, { x, y, facing, scale, tick, sprinting, stunned = false }) {
    if (player.char.id !== 'kael') return false;
    if (!locomotion.naturalWidth || !actions.naturalWidth) return false;
    const track = updateTrack(player, tick, sprinting);
    const pose = choosePose(player, track, tick, sprinting, stunned);
    if (!pose) return false;
    let [motion, index, strike] = pose;
    const equipped = player.usesPedroDaggerCombo?.();
    const tuckMotion = equipped && !stunned && (motion === 'run' || (motion === 'jump' && player.jumping));
    if (tuckMotion && track.daggerDrawn) {
      track.tuckingSince = tick;
      track.tuckDistance = 0;
    }
    if (!tuckMotion) track.tuckingSince = -Infinity;
    track.daggerDrawn = equipped && Boolean(sequences[motion].holdsDagger);
    const tuckTime = tick - track.tuckingSince;
    if (daggerTuck.naturalWidth && tuckTime < 0.25) {
      const tuckPhase = player.jumping ? tuckTime / 0.19 : track.tuckDistance / 29;
      // Continue with the regular airborne pose as soon as the blade enters the bag.
      if (tuckPhase < (player.jumping ? 0.5 : 1)) {
        motion = player.jumping ? 'daggerTuckJump' : 'daggerTuckRun';
        index = Math.floor(tuckPhase * 4);
        if (!player.jumping) track.gait = 3 + index;
      }
    }
    const { image, frames, referenceHeight, holdsDagger } = sequences[motion];
    if (!image.naturalWidth) return false;
    const [left, top, width, height, sole, anchor] = frames[index];
    const ratio = 28 * scale / referenceHeight;
    const stowed = equipped && (motion === 'run' || motion === 'jump' || motion === 'recover');
    const live = strike ? Math.max(0, 1 - Math.abs(strike.elapsed) / (strike.step === 2 ? 0.13 : 0.10)) : 0;
    const lean = Math.round(live * (strike?.step === 2 ? 3 : 1.4) * scale);
    const offsetX = -Math.round(anchor * ratio) + lean;
    const offsetY = -Math.round(sole * ratio);
    const flight = (motion === 'run' && (index === 3 || index === 7)) ||
      (motion === 'daggerTuckRun' && index % 2 === 0) ? 1 : 0;

    ctx.save();
    ctx.translate(x, y - flight);
    ctx.scale(facing < 0 ? -1 : 1, 1);
    if (strike) drawCutTrail(ctx, strike.step, strike.elapsed, scale);
    K8.Sprites.drawReadableFrame(ctx, 'pedro:' + motion + ':' + index, image,
      [left, top, width, height], offsetX, offsetY,
      Math.round(width * ratio), Math.round(height * ratio), true);
    ctx.restore();
    return holdsDagger || stowed ? 'dagger' : true;
  }

  K8.PedroMotion = { draw };
})();
