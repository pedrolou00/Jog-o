// ============================================================
// NARRATIVA [PEDRO]: SISTEMA E FILA DE DIÁLOGOS
// ============================================================
window.K8 = window.K8 || {};

K8.Dialogues = (function () {
  const queue = [];
  let current = null;
  const synth = window.speechSynthesis;
  const voices = {
    ignis: [0.83, 0.94],
    kael: [1.06, 1.04],
    theron: [0.95, 1.03],
    bram: [0.69, 0.89],
    assassino: [0.86, 1.02],
    npc: [1.14, 1],
    villain: [0.58, 0.86],
  };
  let utterance = null;
  let recording = null;
  const clips = new Map();
  let deferredLine = null;
  let muteCheck = null;
  let bossFocus = false;

  function isBossClip(key) {
    return key.startsWith('commander/') || key.startsWith('pennywise/') || key.startsWith('isaac/') || key.startsWith('patriota/');
  }

  function isCommanderSpeaking() {
    for (const [key, clip] of clips.entries()) {
      if (isBossClip(key) && !clip.paused && !clip.ended) return true;
    }
    return false;
  }

  function setBossFocus(active) {
    bossFocus = !!active;
    if (bossFocus) {
      queue.length = 0;
      current = null;
      deferredLine = null;
      stopSpeech();
      clips.forEach((clip, key) => {
        if (!isBossClip(key)) clip.pause();
      });
    }
  }

  function stopSpeech() {
    if (recording) {
      const audio = recording;
      recording = null;
      audio.pause();
    }
    if (utterance) {
      utterance = null;
      synth.cancel();
    }
  }

  function clipIsPlaying() {
    return Array.from(clips.values()).some((clip) => !clip.paused && !clip.ended);
  }

  function watchMute() {
    if (muteCheck !== null) return;
    muteCheck = window.setInterval(() => {
      if (K8.Audio?.isMuted()) {
        stopSpeech();
        clips.forEach((clip) => clip.pause());
      }
      if (!utterance && !recording && !clipIsPlaying()) {
        window.clearInterval(muteCheck);
        muteCheck = null;
      }
    }, 80);
  }

  function speakCurrent() {
    stopSpeech();
    deferredLine = null;
    if (bossFocus || current?.muteVoice || isCommanderSpeaking()) return;
    const profile = voices[current?.voiceId];
    if (!profile || K8.Audio?.isMuted()) return;
    if (clipIsPlaying()) {
      deferredLine = current;
      return;
    }

    const cue = current;
    if (window.Audio) {
      let hash = 2166136261;
      for (let i = 0; i < cue.text.length; i++) hash = Math.imul(hash ^ cue.text.charCodeAt(i), 16777619);
      const file = cue.voiceId + '-' + (hash >>> 0).toString(16).padStart(8, '0') + '.wav';
      const audio = new window.Audio('src/narrative/audio/voices/' + file);
      audio.volume = 0.90 * (K8.Audio?.getVolume?.('master') ?? 1) * (K8.Audio?.getVolume?.('sfx') ?? 1);
      recording = audio;
      const fallback = () => {
        if (recording !== audio) return;
        recording = null;
        speakWithBrowser(cue, profile);
      };
      audio.onloadedmetadata = () => {
        if (recording === audio && Number.isFinite(audio.duration)) {
          cue.remaining = Math.max(cue.remaining, audio.duration + 0.1);
        }
      };
      audio.onended = () => {
        if (recording === audio) recording = null;
      };
      audio.onerror = fallback;
      audio.play().catch(fallback);
      watchMute();
      return;
    }
    speakWithBrowser(cue, profile);
  }

  function speakWithBrowser(cue, profile) {
    if (bossFocus || isCommanderSpeaking() || current !== cue || K8.Audio?.isMuted() || !synth || !window.SpeechSynthesisUtterance) return;
    const line = new window.SpeechSynthesisUtterance(cue.text);
    line.lang = 'pt-BR';
    const portuguese = synth.getVoices().filter((voice) => /^pt[-_]/i.test(voice.lang));
    line.voice = portuguese.find((voice) => /^pt[-_]br$/i.test(voice.lang)) || portuguese[0] || null;
    [line.pitch, line.rate] = profile;
    line.volume = 0.85 * (K8.Audio?.getVolume?.('master') ?? 1) * (K8.Audio?.getVolume?.('sfx') ?? 1);
    line.onend = line.onerror = () => {
      if (utterance === line) utterance = null;
    };
    utterance = line;
    synth.speak(line);
    watchMute();
  }

  function playClip(file, volume, onEnd) {
    if (!window.Audio || K8.Audio?.isMuted()) {
      if (onEnd) onEnd();
      return;
    }
    const isCmd = isBossClip(file);
    if (!isCmd && (bossFocus || isCommanderSpeaking())) {
      if (onEnd) onEnd();
      return;
    }
    if (current && (utterance || recording)) deferredLine = isCmd ? null : current;
    stopSpeech();
    if (isCmd) {
      deferredLine = null;
      clips.forEach((c, key) => {
        if (key !== file) {
          c.pause();
          c.currentTime = 0;
        }
      });
    }
    if (!clips.has(file)) {
      const clip = new window.Audio('src/narrative/audio/' + file);
      clip.volume = volume * (K8.Audio?.getVolume?.('master') ?? 1) * (K8.Audio?.getVolume?.('sfx') ?? 1);
      clips.set(file, clip);
    }
    const clip = clips.get(file);
    clip.volume = volume * (K8.Audio?.getVolume?.('master') ?? 1) * (K8.Audio?.getVolume?.('sfx') ?? 1);
    clip.onended = () => {
      if (!clipIsPlaying() && deferredLine && current === deferredLine) speakCurrent();
      if (onEnd) onEnd();
    };
    clip.currentTime = 0;
    clip.play().catch(() => {
      if (!clipIsPlaying() && deferredLine && current === deferredLine) speakCurrent();
      if (onEnd) onEnd();
    });
    watchMute();
  }

  function enqueue(entry) {
    if (!entry || !entry.text) return;
    queue.push({
      speaker: entry.speaker || 'Narrador',
      speakerTitle: entry.speakerTitle || '',
      speakerPortraitId: entry.speakerPortraitId || null,
      voiceId: entry.voiceId || entry.speakerPortraitId,
      text: entry.text,
      muteVoice: entry.muteVoice === true,
      locked: entry.locked === true,
      accentColor: entry.accentColor || '#facc15',
      duration: entry.duration || 5.0,
      remaining: entry.duration || 5.0,
    });
    if (!current) advance();
  }

  function advance() {
    current = queue.length > 0 ? queue.shift() : null;
    speakCurrent();
  }

  function clear() {
    queue.length = 0;
    current = null;
    deferredLine = null;
    stopSpeech();
    clips.forEach((clip) => clip.pause());
  }

  function update(dt) {
    if (!current) return;
    if (deferredLine === current && clipIsPlaying()) return;
    current.remaining -= dt;
    if (current.remaining <= 0) {
      advance();
    }
  }

  function getCurrent() {
    return current;
  }

  return {
    enqueue,
    advance,
    clear,
    update,
    getCurrent,
    setBossFocus,
    isCommanderSpeaking,
    playPortalLaugh: () => playClip('portal-laugh.wav', 0.85),
    playBossSpawn: () => playClip('bolo.ogg', 0.9),
    playTankIntro: () => playClip('commander/tank_intro.mp3', 0.92),
    playCommanderVoice: (name) => playClip('commander/' + name + '.mp3', 0.92),
    playPennywiseVoice: (name, onEnd) => playClip('pennywise/' + name + '.mp3', 0.95, onEnd),
    playIsaacIntro: (onEnd) => playClip('isaac/intro.m4a', 0.95, onEnd),
    playIsaacWhistle: (onEnd) => playClip('isaac/whistle.mp3', 0.9, onEnd),
    playPatriotaVoice: (name) => playClip('patriota/' + name + '.mp3', 0.90),
    stopPatriotaVoice() {
      for (const [key, clip] of clips) {
        if (!key.startsWith('patriota/')) continue;
        clip.pause();
        clip.currentTime = 0;
      }
    },
    getIsaacIntroTime: () => clips.get('isaac/intro.m4a')?.currentTime || 0,
    stopIsaacIntro() {
      const clip = clips.get('isaac/intro.m4a');
      if (clip) {
        clip.pause();
        clip.currentTime = 0;
      }
    },
  };
})();
