// Tiny synthesized sounds: no audio files, everything is WebAudio oscillators.
// A click, a match strike, the fog bell and the ship's horn.
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, seconds, type = 'sine', gain = 0.12, when = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds);
  }

  /** A short UI click. */
  click() {
    this.tone(660, 0.07, 'triangle', 0.08);
  }

  /** A match striking: a bright scrape, then a soft flare. */
  strike() {
    this.tone(1800, 0.05, 'sawtooth', 0.04);
    this.tone(320, 0.4, 'sine', 0.08, 0.05);
  }

  /** The fog bell: a low strike with a long tail. */
  bell() {
    this.tone(392, 1.4, 'sine', 0.16);
    this.tone(587, 0.9, 'sine', 0.07);
    this.tone(784, 0.6, 'sine', 0.04);
  }

  /** The ship answering: a low horn, twice. */
  horn() {
    this.tone(110, 1.2, 'sawtooth', 0.1);
    this.tone(110, 1.2, 'sawtooth', 0.1, 1.4);
  }

  /** The cat's purr: a soft low warble, two breaths long. */
  purr() {
    this.tone(72, 0.5, 'sine', 0.1);
    this.tone(96, 0.4, 'sine', 0.08, 0.45);
    this.tone(72, 0.5, 'sine', 0.09, 0.8);
  }

  /** A journal page turning: a quick papery flick. */
  page() {
    this.tone(1400, 0.06, 'triangle', 0.05);
    this.tone(900, 0.09, 'triangle', 0.04, 0.06);
  }

  /** Distant thunder: a low rumble that arrives late and fades slow. */
  rumble() {
    this.tone(52, 1.8, 'sawtooth', 0.07);
    this.tone(41, 2.2, 'sine', 0.06, 0.3);
  }

  /** A small achievement chime: three rising notes. */
  chime() {
    this.tone(523, 0.12, 'sine', 0.09);
    this.tone(659, 0.12, 'sine', 0.09, 0.11);
    this.tone(880, 0.22, 'sine', 0.09, 0.22);
  }

  /** A far-off seagull: two falling cries, thin and high. */
  gull() {
    this.tone(1180, 0.18, 'sine', 0.045);
    this.tone(920, 0.22, 'sine', 0.04, 0.22);
  }
}
