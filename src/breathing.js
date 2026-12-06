// 1-Minute Guided Breathing Controller (5 calm 12-second cycles = 60 seconds)
// Phases: 4s Inhale -> 4s Hold -> 4s Exhale

const PHASES = [
  {
    key: 'inhale',
    label: 'Breathe In',
    sublabel: 'Inhale gently through your nose...',
    seconds: 4
  },
  {
    key: 'hold',
    label: 'Hold Softly',
    sublabel: 'Rest in quiet stillness...',
    seconds: 4
  },
  {
    key: 'exhale',
    label: 'Exhale Slowly',
    sublabel: 'Release tension from your shoulders...',
    seconds: 4
  }
];

export class GuidedBreathingSession {
  constructor({ circleEl, phaseLabelEl, subLabelEl, timerEl, toggleBtnEl, getNativeBridge }) {
    this.circleEl = circleEl;
    this.phaseLabelEl = phaseLabelEl;
    this.subLabelEl = subLabelEl;
    this.timerEl = timerEl;
    this.toggleBtnEl = toggleBtnEl;
    this.getNativeBridge = getNativeBridge;

    this.totalSeconds = 60;
    this.remainingSeconds = 60;
    this.elapsedInCycle = 0;
    this.lastPhaseKey = '';
    this.intervalId = null;
    this.running = false;
  }

  triggerSubtleHaptic() {
    const bridge = this.getNativeBridge ? this.getNativeBridge() : null;
    if (bridge && typeof bridge.hapticTick === 'function') {
      bridge.hapticTick();
    } else if (navigator.vibrate) {
      try {
        navigator.vibrate(12);
      } catch (_) {}
    }
  }

  startFresh() {
    this.stop();
    this.remainingSeconds = this.totalSeconds;
    this.elapsedInCycle = 0;
    this.lastPhaseKey = '';
    this.running = true;
    this.updateVisuals();

    this.intervalId = setInterval(() => {
      this.remainingSeconds -= 1;
      this.elapsedInCycle = (this.elapsedInCycle + 1) % 12;

      if (this.remainingSeconds <= 0) {
        this.completeSession();
        return;
      }
      this.updateVisuals();
    }, 1000);
  }

  togglePauseResume() {
    if (this.remainingSeconds <= 0) {
      this.startFresh();
      return;
    }
    if (this.running) {
      this.pause();
    } else {
      this.resume();
    }
  }

  pause() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.running = false;
    if (this.toggleBtnEl) {
      this.toggleBtnEl.textContent = 'Resume';
    }
    if (this.subLabelEl) {
      this.subLabelEl.textContent = 'Paused — tap Resume whenever you are ready.';
    }
  }

  resume() {
    if (this.running) return;
    this.running = true;
    this.updateVisuals();
    this.intervalId = setInterval(() => {
      this.remainingSeconds -= 1;
      this.elapsedInCycle = (this.elapsedInCycle + 1) % 12;
      if (this.remainingSeconds <= 0) {
        this.completeSession();
        return;
      }
      this.updateVisuals();
    }, 1000);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.running = false;
    if (this.circleEl) {
      this.circleEl.classList.remove('phase-inhale', 'phase-hold', 'phase-exhale');
    }
  }

  completeSession() {
    this.stop();
    this.remainingSeconds = 0;
    this.triggerSubtleHaptic();
    if (this.phaseLabelEl) this.phaseLabelEl.textContent = 'Peace Restored 🌿';
    if (this.subLabelEl) {
      this.subLabelEl.textContent = '1 minute complete — carry this calm breath forward.';
    }
    if (this.timerEl) this.timerEl.textContent = 'Done';
    if (this.toggleBtnEl) this.toggleBtnEl.textContent = 'Breathe Again';
  }

  getCurrentPhase() {
    if (this.elapsedInCycle < 4) return PHASES[0];
    if (this.elapsedInCycle < 8) return PHASES[1];
    return PHASES[2];
  }

  updateVisuals() {
    const phase = this.getCurrentPhase();
    if (phase.key !== this.lastPhaseKey) {
      this.lastPhaseKey = phase.key;
      this.triggerSubtleHaptic();
      if (this.circleEl) {
        this.circleEl.classList.remove('phase-inhale', 'phase-hold', 'phase-exhale');
        this.circleEl.classList.add(`phase-${phase.key}`);
      }
    }

    if (this.phaseLabelEl) this.phaseLabelEl.textContent = phase.label;
    if (this.subLabelEl) this.subLabelEl.textContent = phase.sublabel;
    if (this.timerEl) this.timerEl.textContent = `${this.remainingSeconds}s`;
    if (this.toggleBtnEl) this.toggleBtnEl.textContent = 'Pause';
  }
}
