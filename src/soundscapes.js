// Ambient Nature Soundscapes Controller
// - Android: delegates to AmbientSoundService (mediaPlayback Foreground Service + AudioTrack)
//   so audio keeps playing smoothly when the app is minimized or screen-locked.
// - Web/Desktop preview: uses procedural Web Audio API (continuous across background tabs).

export const PLAYABLE_SOUNDSCAPES = [
  { id: 'rain', label: 'Soft Rain', shortLabel: 'Rain', emoji: '🌧️' },
  { id: 'breeze', label: 'Forest Breeze', shortLabel: 'Breeze', emoji: '🍃' },
  { id: 'bowl', label: 'Singing Bowl', shortLabel: 'Bowl', emoji: '🔔' }
];

export function getSoundscapeMeta(modeId) {
  return (
    PLAYABLE_SOUNDSCAPES.find((item) => item.id === modeId) || {
      id: 'off',
      label: 'Sound Off',
      shortLabel: 'Sound',
      emoji: '🎧'
    }
  );
}

export class AmbientSoundEngine {
  constructor({ getNativeBridge, onChange } = {}) {
    this.getNativeBridge = getNativeBridge;
    this.onChange = onChange;

    this.ctx = null;
    this.masterGain = null;
    this.currentMode = 'off'; // 'off' | 'rain' | 'breeze' | 'bowl'
    this.paused = false;
    this.lastActiveMode = 'rain';
    this.activeNodes = [];
    this.bowlInterval = null;
  }

  native() {
    const b = this.getNativeBridge ? this.getNativeBridge() : null;
    if (b && typeof b.setSoundscape === 'function') {
      return b;
    }
    return null;
  }

  emitChange() {
    if (typeof this.onChange === 'function') {
      this.onChange(this.getState());
    }
  }

  getState() {
    return {
      mode: this.currentMode,
      paused: this.paused,
      meta: getSoundscapeMeta(this.currentMode)
    };
  }

  syncFromPlatform() {
    const bridge = this.native();
    if (!bridge || typeof bridge.getSoundStateJson !== 'function') return;
    try {
      const parsed = JSON.parse(bridge.getSoundStateJson());
      const mode = parsed.mode || 'off';
      const paused = Boolean(parsed.paused);
      if (mode !== 'off') {
        this.lastActiveMode = mode;
      }
      if (mode !== this.currentMode || paused !== this.paused) {
        this.currentMode = mode;
        this.paused = paused;
        this.emitChange();
      }
    } catch (_) {}
  }

  startOrCycleFromChip() {
    if (this.currentMode === 'off') {
      return this.playMode(this.lastActiveMode || 'rain');
    }
    return this.cycleNextTrack();
  }

  cycleNextTrack() {
    const idx = PLAYABLE_SOUNDSCAPES.findIndex((s) => s.id === this.currentMode);
    const next = PLAYABLE_SOUNDSCAPES[(idx + 1) % PLAYABLE_SOUNDSCAPES.length];
    return this.playMode(next.id);
  }

  playMode(modeId) {
    if (!PLAYABLE_SOUNDSCAPES.some((s) => s.id === modeId)) {
      return this.stop();
    }

    this.lastActiveMode = modeId;
    const bridge = this.native();
    if (bridge) {
      try {
        const res = JSON.parse(bridge.setSoundscape(modeId));
        this.currentMode = res.mode || modeId;
        this.paused = Boolean(res.paused);
      } catch (_) {
        this.currentMode = modeId;
        this.paused = false;
      }
      this.emitChange();
      return this.getState();
    }

    // Web Audio API playback (continues in background browser tabs)
    this.stopWebNodes();
    this.currentMode = modeId;
    this.paused = false;

    const ctx = this.ensureWebContext();
    if (!ctx) {
      this.currentMode = 'off';
      this.emitChange();
      return this.getState();
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(0.24, now + 0.6);

    if (modeId === 'rain') {
      this.startSoftRain(ctx);
    } else if (modeId === 'breeze') {
      this.startForestBreeze(ctx);
    } else if (modeId === 'bowl') {
      this.startSingingBowl(ctx);
    }

    this.emitChange();
    return this.getState();
  }

  togglePauseResume() {
    if (this.currentMode === 'off') {
      return this.playMode(this.lastActiveMode || 'rain');
    }
    if (this.paused) {
      return this.resume();
    }
    return this.pause();
  }

  pause() {
    if (this.currentMode === 'off' || this.paused) return this.getState();

    const bridge = this.native();
    if (bridge && typeof bridge.pauseSoundscape === 'function') {
      try {
        const res = JSON.parse(bridge.pauseSoundscape());
        this.currentMode = res.mode || this.currentMode;
        this.paused = Boolean(res.paused);
      } catch (_) {
        this.paused = true;
      }
      this.emitChange();
      return this.getState();
    }

    this.paused = true;
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
    this.emitChange();
    return this.getState();
  }

  resume() {
    if (this.currentMode === 'off') {
      return this.playMode(this.lastActiveMode || 'rain');
    }
    if (!this.paused) return this.getState();

    const bridge = this.native();
    if (bridge && typeof bridge.resumeSoundscape === 'function') {
      try {
        const res = JSON.parse(bridge.resumeSoundscape());
        this.currentMode = res.mode || this.currentMode;
        this.paused = Boolean(res.paused);
      } catch (_) {
        this.paused = false;
      }
      this.emitChange();
      return this.getState();
    }

    this.paused = false;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.emitChange();
    return this.getState();
  }

  stop() {
    const bridge = this.native();
    if (bridge && typeof bridge.stopSoundscape === 'function') {
      try {
        bridge.stopSoundscape();
      } catch (_) {}
    }
    this.stopWebNodes();
    this.currentMode = 'off';
    this.paused = false;
    this.emitChange();
    return this.getState();
  }

  ensureWebContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  stopWebNodes() {
    if (this.bowlInterval) {
      clearInterval(this.bowlInterval);
      this.bowlInterval = null;
    }
    this.activeNodes.forEach((node) => {
      try {
        if (typeof node.stop === 'function') node.stop();
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch (_) {}
    });
    this.activeNodes = [];
  }

  createNoiseBuffer(ctx, type = 'pink') {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  startSoftRain(ctx) {
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 'pink');
    src.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1150;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 180;

    src.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(this.masterGain);
    src.start();

    this.activeNodes.push(src, highpass, lowpass);
  }

  startForestBreeze(ctx) {
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 'brown');
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 1.4;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.11;

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    src.connect(filter);
    filter.connect(this.masterGain);

    src.start();
    lfo.start();

    this.activeNodes.push(src, filter, lfo, lfoGain);
  }

  strikeBowlOnce(ctx) {
    if (this.currentMode !== 'bowl' || this.paused) return;
    const now = ctx.currentTime;
    const partials = [
      { freq: 216, amp: 0.36, dur: 6.2 },
      { freq: 432, amp: 0.24, dur: 5.4 },
      { freq: 433.1, amp: 0.14, dur: 5.2 },
      { freq: 648, amp: 0.08, dur: 4.0 }
    ];

    partials.forEach(({ freq, amp, dur }) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amp, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.0005, now + dur);

      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  startSingingBowl(ctx) {
    this.strikeBowlOnce(ctx);
    this.bowlInterval = setInterval(() => {
      if (this.ctx && this.ctx.state === 'running' && !this.paused) {
        this.strikeBowlOnce(this.ctx);
      }
    }, 6800);
  }
}
