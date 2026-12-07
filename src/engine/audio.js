// ============================================================
// KINGDOM 8-BIT - Sintetizador Chiptune 8-bit (Web Audio API)
// ============================================================
window.K8 = window.K8 || {};

K8.Audio = (function () {
  let ctx = null;
  let muted = false;
  let musicEnabled = true;
  let musicTimer = null;
  let stepIndex = 0;
  let currentMood = 'day'; // 'day' | 'night' | 'title'
  const wildlifeFiles = {
    animal_arqueiro_small: 'coelho', animal_arqueiro_large: 'veado',
    animal_mago_small: 'fenix', animal_mago_large: 'dragao',
    animal_guerreiro_small: 'lobo', animal_guerreiro_large: 'javali',
    animal_tank_small: 'carneiro', animal_tank_large: 'urso',
  };
  const wildlifeClips = new Map();
  const wildlifeRadius = 195;
  let wildlifeCooldown = 0;
  let activeWildlife = null;
  let bossMusic = null;
  let bossMusicActive = false;

  function syncBossMusic() {
    if (!bossMusic) return;
    if (!bossMusicActive || muted || !musicEnabled) {
      bossMusic.pause();
    } else {
      bossMusic.play().catch(() => {});
    }
  }

  function playBossMusic() {
    bossMusicActive = true;
    if (!window.Audio) return;
    if (!bossMusic) {
      bossMusic = new window.Audio('src/engine/audio/boss-careca.mp3');
      bossMusic.loop = true;
      bossMusic.volume = 0.18;
    }
    bossMusic.currentTime = 0;
    syncBossMusic();
  }

  function stopBossMusic() {
    bossMusicActive = false;
    if (!bossMusic) return;
    bossMusic.pause();
    bossMusic.currentTime = 0;
  }

  function stopWildlife() {
    if (!activeWildlife) return;
    activeWildlife.clip.pause();
    activeWildlife = null;
  }

  function updateWildlife(dt, world, listenerX) {
    if (muted || !window.Audio) return;
    wildlifeCooldown = Math.max(0, wildlifeCooldown - dt);
    if (activeWildlife) {
      const { clip, animal, sourceWorld } = activeWildlife;
      const distance = Math.abs(animal.x - listenerX);
      if (clip.ended || sourceWorld !== world || animal.hp <= 0 || distance >= wildlifeRadius) stopWildlife();
      else {
        clip.volume = 0.16 * (1 - distance / wildlifeRadius);
        return;
      }
    }
    if (wildlifeCooldown > 0) return;

    let closest = null;
    let file = null;
    let distance = wildlifeRadius;
    for (const animal of world.animals) {
      const dx = Math.abs(animal.x - listenerX);
      if (animal.hp <= 0 || dx >= distance) continue;
      const sound = wildlifeFiles[world.getAnimalSprite(animal)];
      if (!sound) continue;
      closest = animal;
      file = sound;
      distance = dx;
    }
    if (!closest) return;
    if (!wildlifeClips.has(file)) {
      wildlifeClips.set(file, new window.Audio('src/engine/audio/animals/' + file + '.ogg'));
    }
    const clip = wildlifeClips.get(file);
    clip.currentTime = 0;
    clip.volume = 0.16 * (1 - distance / wildlifeRadius);
    wildlifeCooldown = 5 + Math.random() * 3;
    const playback = { clip, animal: closest, sourceWorld: world };
    activeWildlife = playback;
    clip.play().catch(() => {
      if (activeWildlife === playback) stopWildlife();
    });
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(Math.max(30, freq), now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(vol || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, delay) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + (delay || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq || 1200, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
  }

  const sfx = {
    select: () => {
      tone(523.25, 0.06, 'square', 0.06);
      tone(783.99, 0.08, 'square', 0.06, null, 0.05);
    },
    coin: () => {
      tone(987.77, 0.06, 'square', 0.07);
      tone(1318.51, 0.16, 'square', 0.07, null, 0.05);
    },
    coinDrop: () => {
      tone(660, 0.05, 'triangle', 0.08, 440);
    },
    build: () => {
      tone(196, 0.07, 'square', 0.08, 120);
      noise(0.06, 0.07, 900);
      tone(392, 0.09, 'square', 0.07, 523, 0.08);
      tone(523, 0.14, 'square', 0.07, null, 0.16);
    },
    recruit: () => {
      tone(440, 0.07, 'triangle', 0.08);
      tone(554, 0.07, 'triangle', 0.08, null, 0.06);
      tone(659, 0.12, 'triangle', 0.08, null, 0.12);
    },
    bow: () => {
      tone(420, 0.08, 'triangle', 0.07, 170);
      noise(0.05, 0.04, 2400);
    },
    fireball: () => {
      tone(280, 0.16, 'sawtooth', 0.07, 95);
      noise(0.14, 0.06, 900);
    },
    arcane: () => {
      tone(740, 0.10, 'square', 0.05, 1180);
      tone(520, 0.12, 'triangle', 0.05, 880, 0.04);
    },
    slash: () => {
      noise(0.09, 0.08, 2200);
      tone(320, 0.08, 'sawtooth', 0.06, 130);
    },
    hammer: () => {
      tone(140, 0.14, 'square', 0.10, 55);
      noise(0.12, 0.09, 700);
    },
    hit: () => {
      tone(190, 0.07, 'square', 0.07, 80);
      noise(0.05, 0.05, 1100);
    },
    playerHit: () => {
      tone(160, 0.16, 'sawtooth', 0.10, 65);
      noise(0.12, 0.08, 800);
    },
    special: () => {
      tone(330, 0.08, 'square', 0.08, 660);
      tone(494, 0.10, 'square', 0.08, 988, 0.07);
      tone(659, 0.18, 'square', 0.08, 1318, 0.14);
    },
    portalHit: () => {
      tone(110, 0.16, 'sawtooth', 0.09, 55);
      noise(0.12, 0.07, 600);
    },
    dawn: () => {
      const notes = [261.63, 329.63, 392.0, 523.25];
      notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.07, null, i * 0.14));
    },
    night: () => {
      tone(146.83, 0.28, 'sawtooth', 0.06, 110);
      tone(110.0, 0.40, 'triangle', 0.07, 82.4, 0.24);
    },
    victory: () => {
      const notes = [392, 493.88, 587.33, 783.99, 987.77];
      notes.forEach((n, i) => tone(n, 0.22, 'square', 0.08, null, i * 0.13));
    },
    gameover: () => {
      const notes = [329.63, 293.66, 261.63, 196.0];
      notes.forEach((n, i) => tone(n, 0.28, 'triangle', 0.08, null, i * 0.2));
    },
    bossSpawn: () => {
      tone(130.81, 0.22, 'sawtooth', 0.09, 98);
      tone(98.0, 0.35, 'square', 0.09, 73.4, 0.18);
      noise(0.25, 0.08, 600, 0.1);
    },
    dollThrow: () => {
      tone(620, 0.09, 'triangle', 0.07, 940);
      tone(880, 0.11, 'square', 0.05, 520, 0.08);
    },
    tankShell: () => {
      tone(85, 0.26, 'triangle', 0.13, 36);
      noise(0.20, 0.10, 480);
    },
    bossDefeat: () => {
      const notes = [261.63, 329.63, 392, 523.25, 659.25, 783.99];
      notes.forEach((n, i) => tone(n, 0.18, 'square', 0.08, null, i * 0.09));
    },
    gunshot: () => {
      noise(0.08, 0.10, 2600);
      tone(220, 0.06, 'square', 0.08, 70);
    },
    sniperShot: () => {
      noise(0.14, 0.13, 3200);
      tone(340, 0.09, 'sawtooth', 0.10, 60);
    },
  };

  // Sequenciador chiptune sutil (dia tranquilo / noite tensa)
  const DAY_MELODY = [261.63, 0, 329.63, 392.0, 0, 440.0, 392.0, 0, 329.63, 293.66, 0, 261.63, 220.0, 0, 246.94, 0];
  const NIGHT_MELODY = [146.83, 0, 0, 174.61, 164.81, 0, 130.81, 0, 146.83, 0, 110.0, 0, 138.59, 0, 110.0, 0];

  function startMusic() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (muted || !musicEnabled || bossMusicActive || !ctx || ctx.state !== 'running') return;
      const arr = currentMood === 'night' ? NIGHT_MELODY : DAY_MELODY;
      const freq = arr[stepIndex % arr.length];
      stepIndex++;
      if (freq > 0) {
        tone(freq, currentMood === 'night' ? 0.24 : 0.18, currentMood === 'night' ? 'triangle' : 'triangle', 0.025);
      }
    }, 340);
  }

  return {
    unlock: ensureCtx,
    play(name) {
      if (sfx[name]) sfx[name]();
    },
    setMood(mood) {
      currentMood = mood;
    },
    startMusic,
    playBossMusic,
    stopBossMusic,
    updateWildlife,
    stopWildlife,
    toggleMute() {
      muted = !muted;
      if (muted) stopWildlife();
      syncBossMusic();
      return muted;
    },
    isMuted() {
      return muted;
    },
    toggleMusic() {
      musicEnabled = !musicEnabled;
      syncBossMusic();
      return musicEnabled;
    },
    isMusicEnabled() {
      return musicEnabled;
    },
  };
})();
