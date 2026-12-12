// audio.js — tiny WebAudio bleeps, no assets. Soft plips for steps, a splash
// for water, a chime for shells and a little fanfare at the lighthouse.

export class Sound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur = 0.09, type = 'sine', gain = 0.05, when = 0) {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  step() { this.tone(340 + Math.random() * 60, 0.05, 'triangle', 0.02); }
  splash() { this.tone(180, 0.16, 'sine', 0.06); this.tone(120, 0.2, 'sine', 0.05, 0.05); }
  blocked() { this.tone(140, 0.12, 'square', 0.025); }
  shell() { this.tone(880, 0.1, 'sine', 0.05); this.tone(1320, 0.14, 'sine', 0.045, 0.07); }
  warn() { this.tone(520, 0.1, 'triangle', 0.04); }
  win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.06, i * 0.11)); }
}
