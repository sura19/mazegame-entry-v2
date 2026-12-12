// tide.js — the heart of Tidebound Reef. The sea rises and falls on a fixed
// cycle; a corridor cell is flooded whenever the water level passes the
// cell's height. Low shortcuts drown first, the ridge never does, so the
// dry route visibly changes twice per cycle. The HUD label always names the
// phase and counts down to the next flood or drain.

export class Tide {
  constructor(periodSec, peak) {
    this.period = periodSec;
    this.peak = peak;
    this.elapsed = periodSec * 0.18; // start part-way up: action is visible at once
  }

  advance(dt) { this.elapsed = (this.elapsed + dt) % this.period; }

  // Water level 0..peak, smooth sine with a brief hold near the extremes.
  get level() {
    const phase = this.elapsed / this.period;
    const wave = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
    return 0.12 + (this.peak - 0.12) * wave;
  }

  get rising() {
    const phase = this.elapsed / this.period;
    return phase < 0.5;
  }

  isFlooded(cellHeight) { return this.level > cellHeight; }
  isShallow(cellHeight) { return !this.isFlooded(cellHeight) && this.level > cellHeight - 0.14; }

  // Seconds until the level next crosses `threshold` in either direction.
  secondsToCross(threshold) {
    const step = 0.1;
    let t = this.elapsed;
    const nowAbove = this.level > threshold;
    for (let i = 0; i < this.period / step; i++) {
      t = (t + step) % this.period;
      const phase = t / this.period;
      const lvl = 0.12 + (this.peak - 0.12) * (0.5 - 0.5 * Math.cos(phase * Math.PI * 2));
      if ((lvl > threshold) !== nowAbove) return Math.round(i * step);
    }
    return null;
  }

  // Judge-readable status line, e.g. "TIDE RISING — low paths flood in 8s".
  label() {
    const lvl = this.level;
    if (this.rising) {
      if (lvl <= 0.28) {
        const s = this.secondsToCross(0.28);
        return { phase: 'TIDE RISING', detail: `low paths flood in ${s}s`, warn: s <= 5 };
      }
      if (lvl <= 0.58 && this.peak > 0.58) {
        const s = this.secondsToCross(0.58);
        return { phase: 'TIDE RISING', detail: `mid paths flood in ${s}s`, warn: s <= 5 };
      }
      return { phase: 'HIGH TIDE', detail: 'only the pale ridge is dry', warn: true };
    }
    if (lvl > 0.58) {
      const s = this.secondsToCross(0.58);
      return { phase: 'TIDE FALLING', detail: `mid paths drain in ${s}s`, warn: false };
    }
    if (lvl > 0.28) {
      const s = this.secondsToCross(0.28);
      return { phase: 'TIDE FALLING', detail: `low paths drain in ${s}s`, warn: false };
    }
    return { phase: 'LOW TIDE', detail: 'every shortcut is open', warn: false };
  }
}
