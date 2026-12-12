// hud.js — side-panel readouts: tide phase with countdown, water gauge,
// timer, step counter, explored percentage, shells and par. Everything a
// judge needs to read the run at a glance, updated from game state.

export function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function updateHud(els, state) {
  const label = state.tide.label();
  els.tidePhase.textContent = label.phase;
  els.tideDetail.textContent = label.detail;
  els.tideBox.classList.toggle('warn', label.warn);
  els.tideBox.classList.toggle('rising', state.tide.rising);
  const pct = Math.round((state.tide.level / 1) * 100);
  els.gaugeFill.style.height = `${pct}%`;
  els.gaugeText.textContent = `water ${pct}%`;

  els.levelName.textContent = state.levelDef.name;
  els.levelBlurb.textContent = state.levelDef.blurb;
  els.timer.textContent = formatTime(state.elapsed);
  els.steps.textContent = String(state.steps);
  els.explored.textContent = `${state.exploredPct()}%`;
  els.shells.textContent = `${state.shellsFound}/${state.maze.shells.length}`;
  els.par.textContent = formatTime(state.levelDef.parSec);
  els.message.textContent = state.message;
}

export function starRating(elapsed, parSec, shellsFound, shellsTotal) {
  let stars = 1;
  if (elapsed <= parSec * 1.6) stars++;
  if (elapsed <= parSec && shellsFound >= Math.min(2, shellsTotal)) stars++;
  return stars;
}
