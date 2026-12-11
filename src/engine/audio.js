// ============================================================
// KINGDOM 8-BIT - Sintetizador Chiptune 8-bit (Web Audio API)
// ============================================================
window.K8 = window.K8 || {};

K8.Audio = (function () {
  let ctx = null;
  let masterGainNode = null;
  let sfxGainNode = null;
  let musicGainNode = null;
  let muted = false;
  let musicEnabled = true;
  const volumes = { master: 1, music: 1, sfx: 1 };
  try {
    const saved = JSON.parse(localStorage.getItem('k8.audio.volumes') || '{}');
    for (const channel of Object.keys(volumes)) {
      if (Number.isFinite(saved[channel])) volumes[channel] = Math.max(0, Math.min(1, saved[channel]));
    }
  } catch (_) {}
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
  let menuMusic = null;
  let menuMusicActive = false;
  let bossMusic = null;
  let bossMusicActive = false;
  let pennywiseTheme = null;
  let pennywiseThemeActive = false;
  let scenarioMusic = null;
  let pennywiseChaseClip = null;
  let pennywiseBiteClip = null;

  function applyVolumes() {
    if (masterGainNode) masterGainNode.gain.value = volumes.master;
    if (sfxGainNode) sfxGainNode.gain.value = volumes.sfx;
    if (musicGainNode) musicGainNode.gain.value = volumes.music;
    if (menuMusic) menuMusic.volume = 0.24 * volumes.master * volumes.music;
    if (bossMusic) bossMusic.volume = 0.18 * volumes.master * volumes.music;
    if (pennywiseTheme) pennywiseTheme.volume = 0.24 * volumes.master * volumes.music;
    if (scenarioMusic) scenarioMusic.clip.volume = scenarioMusic.baseVolume * volumes.master * volumes.music;
    if (pennywiseBiteClip) pennywiseBiteClip.volume = 0.85 * volumes.master * volumes.sfx;
    if (pennywiseChaseClip) pennywiseChaseClip.volume = 0.92 * volumes.master * volumes.sfx;
  }

  function setVolume(channel, value) {
    if (!(channel in volumes) || !Number.isFinite(value)) return;
    volumes[channel] = Math.max(0, Math.min(1, value));
    try { localStorage.setItem('k8.audio.volumes', JSON.stringify(volumes)); } catch (_) {}
    applyVolumes();
  }

  function syncMenuMusic() {
    if (!menuMusicActive || muted || !musicEnabled) {
      menuMusic?.pause();
      return;
    }
    if (!window.Audio) return;
    if (!menuMusic) {
      menuMusic = new window.Audio('src/engine/audio/menu-theme.mp3');
      menuMusic.loop = true;
      menuMusic.volume = 0.24 * volumes.master * volumes.music;
    }
    if (menuMusic.paused) menuMusic.play().catch(() => {});
  }

  function setMenuMusicActive(active) {
    if (menuMusicActive === active) return;
    menuMusicActive = active;
    syncMenuMusic();
  }

  function syncPennywiseTheme() {
    if (!pennywiseTheme) return;
    if (!pennywiseThemeActive || muted || !musicEnabled || marioMode) {
      pennywiseTheme.pause();
    } else {
      pennywiseTheme.play().catch(() => {});
    }
  }

  function playPennywiseTheme() {
    stopScenarioMusic();
    menuMusicActive = false;
    menuMusic?.pause();
    pennywiseThemeActive = true;
    bossMusicActive = false;
    if (bossMusic) bossMusic.pause();
    if (!window.Audio) return;
    if (!pennywiseTheme) {
      pennywiseTheme = new window.Audio('src/engine/audio/pennywise-theme.mp3');
      pennywiseTheme.loop = true;
      pennywiseTheme.volume = 0.24 * volumes.master * volumes.music;
    }
    pennywiseTheme.currentTime = 0;
    syncPennywiseTheme();
  }

  function stopPennywiseTheme() {
    pennywiseThemeActive = false;
    if (!pennywiseTheme) return;
    pennywiseTheme.pause();
    pennywiseTheme.currentTime = 0;
  }

  function playPennywiseBite(onDuration, onEnd) {
    if (!window.Audio || muted) return false;
    if (!pennywiseBiteClip) {
      pennywiseBiteClip = new window.Audio('src/engine/audio/pennywise-bite.mp3');
      pennywiseBiteClip.volume = 0.85 * volumes.master * volumes.sfx;
    }
    pennywiseBiteClip.onloadedmetadata = () => {
      if (onDuration && Number.isFinite(pennywiseBiteClip.duration) && pennywiseBiteClip.duration > 0) {
        onDuration(pennywiseBiteClip.duration);
      }
    };
    pennywiseBiteClip.onended = () => {
      if (onEnd) onEnd();
    };
    pennywiseBiteClip.currentTime = 0;
    if (Number.isFinite(pennywiseBiteClip.duration) && pennywiseBiteClip.duration > 0 && onDuration) {
      onDuration(pennywiseBiteClip.duration);
    }
    pennywiseBiteClip.play().catch(() => {});
    return true;
  }

  function playPennywiseChase(onEnd, onDuration) {
    if (!window.Audio || muted) return false;
    if (!pennywiseChaseClip) {
      pennywiseChaseClip = new window.Audio('src/engine/audio/pennywise-chase.mp3');
      pennywiseChaseClip.volume = 0.92 * volumes.master * volumes.sfx;
    }
    pennywiseChaseClip.onloadedmetadata = () => {
      if (onDuration && Number.isFinite(pennywiseChaseClip.duration) && pennywiseChaseClip.duration > 0) {
        onDuration(pennywiseChaseClip.duration);
      }
    };
    pennywiseChaseClip.onended = () => {
      if (onEnd) onEnd();
    };
    pennywiseChaseClip.currentTime = 0;
    if (Number.isFinite(pennywiseChaseClip.duration) && pennywiseChaseClip.duration > 0 && onDuration) {
      onDuration(pennywiseChaseClip.duration);
    }
    pennywiseChaseClip.play().catch(() => {});
    return true;
  }

  function stopPennywiseChase() {
    if (!pennywiseChaseClip) return;
    pennywiseChaseClip.pause();
    pennywiseChaseClip.currentTime = 0;
    pennywiseChaseClip.onended = null;
  }

  function syncBossMusic() {
    if (!bossMusic) return;
    if (!bossMusicActive || muted || !musicEnabled) {
      bossMusic.pause();
    } else {
      bossMusic.play().catch(() => {});
    }
  }

  function playBossMusic() {
    stopScenarioMusic();
    stopPennywiseTheme();
    menuMusicActive = false;
    menuMusic?.pause();
    bossMusicActive = true;
    if (!window.Audio) return;
    if (!bossMusic) {
      bossMusic = new window.Audio('src/engine/audio/boss-careca.mp3');
      bossMusic.loop = true;
      bossMusic.volume = 0.18 * volumes.master * volumes.music;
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

  function syncScenarioMusic() {
    if (!scenarioMusic) return;
    if (muted || !musicEnabled || marioMode) {
      scenarioMusic.clip.pause();
      return;
    }
    scenarioMusic.clip.play().catch(() => {});
  }

  function stopScenarioMusic(scenarioId) {
    if (!scenarioMusic || (scenarioId && scenarioMusic.id !== scenarioId)) return;
    scenarioMusic.clip.pause();
    scenarioMusic.clip.currentTime = 0;
    scenarioMusic = null;
  }

  function playScenarioMusic(scenarioId, source, options = {}) {
    if (!scenarioId || typeof source !== 'string' || !source || !window.Audio) return false;
    if (scenarioMusic?.id === scenarioId && scenarioMusic.source === source) {
      syncScenarioMusic();
      return true;
    }

    stopScenarioMusic();
    stopBossMusic();
    stopPennywiseTheme();
    menuMusicActive = false;
    menuMusic?.pause();
    const clip = new window.Audio(source);
    clip.loop = options.loop !== false;
    const baseVolume = Number.isFinite(options.volume) ? Math.max(0, Math.min(1, options.volume)) : 0.24;
    clip.volume = baseVolume * volumes.master * volumes.music;
    scenarioMusic = { id: scenarioId, source, clip, baseVolume };
    syncScenarioMusic();
    return true;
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
        clip.volume = 0.16 * (1 - distance / wildlifeRadius) * volumes.master * volumes.sfx;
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
    clip.volume = 0.16 * (1 - distance / wildlifeRadius) * volumes.master * volumes.sfx;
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
    if (ctx && !masterGainNode) {
      masterGainNode = ctx.createGain();
      sfxGainNode = ctx.createGain();
      musicGainNode = ctx.createGain();
      sfxGainNode.connect(masterGainNode);
      musicGainNode.connect(masterGainNode);
      masterGainNode.connect(ctx.destination);
      applyVolumes();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay, channel = 'sfx') {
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
    gain.connect((channel === 'music' ? musicGainNode : sfxGainNode) || c.destination);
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
    gain.connect(sfxGainNode || c.destination);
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
    pennywiseLaugh: () => {
      [420, 580, 380, 640, 320, 240].forEach((f, i) => tone(f, 0.14, 'sawtooth', 0.22, f * 0.68, i * 0.08));
      tone(95, 0.55, 'sawtooth', 0.22, 58);
    },
    pennywiseGrab: () => {
      tone(175, 0.32, 'sawtooth', 0.26, 52);
      noise(0.25, 0.22, 1100);
    },
    pennywiseBite: () => {
      if (!playPennywiseBite()) {
        tone(95, 0.36, 'sawtooth', 0.32, 34);
        noise(0.32, 0.30, 580);
      }
    },
    pennywiseRoar: () => {
      tone(130, 0.65, 'sawtooth', 0.30, 48);
      tone(86, 0.68, 'square', 0.24, 36, 0.04);
      noise(0.50, 0.24, 780, 0.04);
    },
    pennywiseScream: () => {
      // Grito absurdo e monstruoso ao abrir a boca
      tone(740, 0.45, 'sawtooth', 0.28, 310);
      tone(785, 0.45, 'square', 0.22, 290, 0.02);
      tone(150, 0.55, 'sawtooth', 0.28, 55);
      noise(0.45, 0.28, 2200);
    },
    pennywiseLeap: () => {
      tone(140, 0.28, 'triangle', 0.24, 420);
      noise(0.22, 0.20, 1400);
    },
    pennywiseStep: () => {
      tone(75, 0.12, 'triangle', 0.24, 38);
      noise(0.08, 0.14, 380);
    },
    marioJump: () => {
      tone(330, 0.09, 'square', 0.07, 660);
    },
    marioWin: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.16, 'square', 0.08, null, i * 0.11));
    },
    balloonPop: () => {
      noise(0.06, 0.11, 2400);
      tone(440, 0.05, 'square', 0.07, 140);
    },
  };

  // Sequenciador chiptune sutil (dia tranquilo / noite tensa / mini-game Mario)
  const DAY_MELODY = [261.63, 0, 329.63, 392.0, 0, 440.0, 392.0, 0, 329.63, 293.66, 0, 261.63, 220.0, 0, 246.94, 0];
  const NIGHT_MELODY = [146.83, 0, 0, 174.61, 164.81, 0, 130.81, 0, 146.83, 0, 110.0, 0, 138.59, 0, 110.0, 0];
  const MARIO_MELODY = [
    659.25, 659.25, 0, 659.25, 0, 523.25, 659.25, 0,
    783.99, 0, 0, 0, 392.0, 0, 0, 0,
    523.25, 0, 0, 392.0, 0, 0, 329.63, 0,
    0, 440.0, 0, 493.88, 0, 466.16, 440.0, 0,
  ];
  let marioMode = false;
  let marioTimer = null;
  let marioStep = 0;

  function startMarioMusic() {
    marioMode = true;
    syncScenarioMusic();
    bossMusicActive = false;
    if (bossMusic) bossMusic.pause();
    if (pennywiseTheme) pennywiseTheme.pause();
    if (marioTimer) return;
    marioStep = 0;
    marioTimer = setInterval(() => {
      if (muted || !musicEnabled || !marioMode || !ctx || ctx.state !== 'running') return;
      const freq = MARIO_MELODY[marioStep % MARIO_MELODY.length];
      marioStep++;
      if (freq > 0) tone(freq, 0.11, 'square', 0.045, null, 0, 'music');
    }, 150);
  }

  function stopMarioMusic() {
    marioMode = false;
    if (marioTimer) {
      clearInterval(marioTimer);
      marioTimer = null;
    }
    syncPennywiseTheme();
    syncScenarioMusic();
  }

  function startMusic() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (muted || !musicEnabled || menuMusicActive || bossMusicActive || pennywiseThemeActive || scenarioMusic || marioMode || !ctx || ctx.state !== 'running') return;
      const arr = currentMood === 'night' ? NIGHT_MELODY : DAY_MELODY;
      const freq = arr[stepIndex % arr.length];
      stepIndex++;
      if (freq > 0) {
        tone(freq, currentMood === 'night' ? 0.24 : 0.18, 'triangle', 0.025, null, 0, 'music');
      }
    }, 340);
  }

  return {
    unlock() {
      const audioContext = ensureCtx();
      syncMenuMusic();
      return audioContext;
    },
    play(name) {
      ensureCtx();
      if (sfx[name]) sfx[name]();
    },
    setMood(mood) {
      currentMood = mood;
    },
    startMusic,
    setMenuMusicActive,
    startMarioMusic,
    stopMarioMusic,
    playBossMusic,
    stopBossMusic,
    playScenarioMusic,
    stopScenarioMusic,
    playPennywiseTheme,
    stopPennywiseTheme,
    playPennywiseChase,
    stopPennywiseChase,
    playPennywiseBite,
    updateWildlife,
    stopWildlife,
    toggleMute() {
      muted = !muted;
      if (muted) {
        stopWildlife();
        stopPennywiseChase();
      }
      syncBossMusic();
      syncPennywiseTheme();
      syncScenarioMusic();
      syncMenuMusic();
      return muted;
    },
    isMuted() {
      return muted;
    },
    toggleMusic() {
      musicEnabled = !musicEnabled;
      syncBossMusic();
      syncPennywiseTheme();
      syncScenarioMusic();
      syncMenuMusic();
      return musicEnabled;
    },
    isMusicEnabled() {
      return musicEnabled;
    },
    getVolume(channel) {
      return volumes[channel] ?? 1;
    },
    setVolume,
  };
})();
