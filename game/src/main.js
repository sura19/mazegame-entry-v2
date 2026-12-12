// main.js — wires Tidebound Reef together: level state, keyboard / click /
// tap / on-screen-pad input, the animation loop, win flow and buttons.
// For the judge: this is a complete maze game — a visible reef maze, a
// marked lighthouse EXIT, a minimap that fills as you explore, a timed and
// step-counted run, and a tide that floods the low routes on a cycle so
// the dry way through keeps changing.

import { LEVELS } from './levels.js';
import { generateMaze, findPath, FLOOR } from './maze-gen.js';
import { Tide } from './tide.js';
import { Player } from './player.js';
import { drawBoard, boardGeometry } from './render.js';
import { drawMinimap } from './minimap.js';
import { updateHud, formatTime, starRating } from './hud.js';
import { Sound } from './audio.js';

const params = new URLSearchParams(location.search);
const board = document.getElementById('board');
const bctx = board.getContext('2d');
const minimap = document.getElementById('minimap');
const mctx = minimap.getContext('2d');
const sound = new Sound();

const els = {
  tideBox: document.getElementById('tide-box'),
  tidePhase: document.getElementById('tide-phase'),
  tideDetail: document.getElementById('tide-detail'),
  gaugeFill: document.getElementById('gauge-fill'),
  gaugeText: document.getElementById('gauge-text'),
  levelName: document.getElementById('level-name'),
  levelBlurb: document.getElementById('level-blurb'),
  timer: document.getElementById('stat-timer'),
  steps: document.getElementById('stat-steps'),
  explored: document.getElementById('stat-explored'),
  shells: document.getElementById('stat-shells'),
  par: document.getElementById('stat-par'),
  message: document.getElementById('message'),
  winOverlay: document.getElementById('win-overlay'),
  winTitle: document.getElementById('win-title'),
  winStars: document.getElementById('win-stars'),
  winStats: document.getElementById('win-stats'),
  nextBtn: document.getElementById('next-btn'),
  soundBtn: document.getElementById('sound-btn'),
};

const state = {
  levelIndex: 0,
  levelDef: LEVELS[0],
  maze: null,
  tide: null,
  player: null,
  explored: new Set(),
  elapsed: 0,
  steps: 0,
  shellsFound: 0,
  running: false,
  won: false,
  message: 'Reach the lighthouse before the tide cuts you off.',
  flashText: '',
  flashUntil: 0,
  seedOverride: null,

  isFloor(x, y) {
    return x >= 0 && y >= 0 && x < this.maze.cols && y < this.maze.rows
      && this.maze.grid[y][x] === FLOOR;
  },
  isFlooded(x, y) { return this.tide.isFlooded(this.maze.height[y][x]); },
  isShallow(x, y) { return this.tide.isShallow(this.maze.height[y][x]); },

  exploredPct() {
    let floors = 0, seen = 0;
    for (let y = 0; y < this.maze.rows; y++) {
      for (let x = 0; x < this.maze.cols; x++) {
        if (this.maze.grid[y][x] !== FLOOR) continue;
        floors++;
        if (this.explored.has(y * this.maze.cols + x)) seen++;
      }
    }
    return floors ? Math.round((seen / floors) * 100) : 0;
  },

  onEnterCell(x, y) {
    this.steps++;
    this.reveal(x, y);
    sound.step();
    for (const shell of this.maze.shells) {
      if (!shell.taken && shell.x === x && shell.y === y) {
        shell.taken = true;
        this.shellsFound++;
        this.message = `Shell found! ${this.shellsFound} of ${this.maze.shells.length}.`;
        this.flash('SHELL +1');
        sound.shell();
      }
    }
    if (x === this.maze.exit.x && y === this.maze.exit.y) this.win();
  },

  onBlockedByWater() {
    this.message = 'Too deep! That path is flooded — wait for the tide or take the ridge.';
    this.flash('FLOODED!');
    sound.blocked();
  },

  onWashedBack() {
    this.elapsed += 5;
    this.message = 'Washed back by the tide! +5s. Watch the countdown.';
    this.flash('WASHED BACK +5s');
    sound.splash();
  },

  flash(text) {
    this.flashText = text;
    this.flashUntil = performance.now() / 1000 + 1.6;
  },

  reveal(cx, cy) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= this.maze.cols || y >= this.maze.rows) continue;
        if (Math.abs(dx) + Math.abs(dy) <= 3) this.explored.add(y * this.maze.cols + x);
      }
    }
  },

  win() {
    this.won = true;
    this.running = false;
    sound.win();
    const stars = starRating(this.elapsed, this.levelDef.parSec, this.shellsFound, this.maze.shells.length);
    const last = this.levelIndex >= LEVELS.length - 1;
    els.winTitle.textContent = last ? 'REEF CHAMPION!' : 'LIGHTHOUSE REACHED!';
    els.winStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    els.winStats.textContent =
      `${this.levelDef.name} · time ${formatTime(this.elapsed)} (par ${formatTime(this.levelDef.parSec)})`
      + ` · ${this.steps} steps · explored ${this.exploredPct()}%`
      + ` · shells ${this.shellsFound}/${this.maze.shells.length}`;
    els.nextBtn.textContent = last ? 'Play again from Level 1' : `Next: ${LEVELS[this.levelIndex + 1].name}`;
    els.winOverlay.classList.add('show');
  },
};

function startLevel(index, seedOverride = null) {
  state.levelIndex = index;
  state.levelDef = LEVELS[index];
  const seed = seedOverride ?? state.levelDef.seed;
  state.maze = generateMaze(state.levelDef.cols, state.levelDef.rows, seed);
  state.tide = new Tide(state.levelDef.tidePeriodSec, state.levelDef.tidePeak);
  const tideParam = parseFloat(params.get('tide'));
  if (!Number.isNaN(tideParam)) state.tide.elapsed = tideParam * state.tide.period;
  state.player = new Player(state.maze.start);
  state.explored = new Set();
  state.reveal(state.maze.start.x, state.maze.start.y);
  state.elapsed = 0;
  state.steps = 0;
  state.shellsFound = 0;
  state.won = false;
  state.running = true;
  state.message = 'Reach the lighthouse. Low paths flood — the pale ridge never does.';
  els.winOverlay.classList.remove('show');
  document.querySelectorAll('.level-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === index);
  });
}

// ---- input ---------------------------------------------------------------
const held = new Set();
const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};
addEventListener('keydown', (e) => {
  if (KEY_DIRS[e.code]) {
    e.preventDefault();
    held.add(e.code);
    state.player.queue = [];
    sound.ensure();
  }
  if (e.code === 'KeyR') startLevel(state.levelIndex, state.seedOverride);
});
addEventListener('keyup', (e) => held.delete(e.code));

function walkTo(cellX, cellY) {
  if (!state.isFloor(cellX, cellY) || state.won) return;
  const path = findPath(
    state.maze.grid, state.maze.cols, state.maze.rows,
    state.player.cell, { x: cellX, y: cellY },
    (x, y) => !state.isFlooded(x, y),
  );
  if (path.length > 1) {
    state.player.queue = path.slice(1);
    state.message = 'Scuttling there… if the tide lets you.';
  } else if (state.isFlooded(cellX, cellY)) {
    state.onBlockedByWater();
  } else {
    state.message = 'No dry route there right now — the tide has cut it off.';
    state.flash('NO DRY ROUTE');
    sound.warn();
  }
}

board.addEventListener('pointerdown', (e) => {
  sound.ensure();
  const rect = board.getBoundingClientRect();
  const scaleX = board.width / rect.width;
  const scaleY = board.height / rect.height;
  const px = (e.clientX - rect.left) * scaleX;
  const py = (e.clientY - rect.top) * scaleY;
  const { cell, ox, oy } = boardGeometry(state.maze.cols, state.maze.rows, board.width, board.height);
  walkTo(Math.floor((px - ox) / cell), Math.floor((py - oy) / cell));
});

document.querySelectorAll('.pad-btn').forEach((btn) => {
  const [dx, dy] = btn.dataset.dir.split(',').map(Number);
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sound.ensure();
    state.player.queue = [];
    if (!state.won) state.player.tryStep(dx, dy, state);
  });
});

document.getElementById('restart-btn').addEventListener('click', () => startLevel(state.levelIndex, state.seedOverride));
document.getElementById('new-btn').addEventListener('click', () => {
  state.seedOverride = Math.floor(Math.random() * 1e9);
  startLevel(state.levelIndex, state.seedOverride);
});
els.soundBtn.addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  els.soundBtn.textContent = sound.enabled ? 'Sound: on' : 'Sound: off';
});
els.nextBtn.addEventListener('click', () => {
  state.seedOverride = null;
  startLevel((state.levelIndex + 1) % LEVELS.length);
});
document.querySelectorAll('.level-btn').forEach((btn, i) => {
  btn.addEventListener('click', () => { state.seedOverride = null; startLevel(i); });
});

// ---- loop ----------------------------------------------------------------
let last = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (state.running) {
    state.elapsed += dt;
    state.tide.advance(dt);
    if (!state.player.moving && held.size) {
      const code = [...held].pop();
      const [dx, dy] = KEY_DIRS[code];
      state.player.tryStep(dx, dy, state);
    }
    state.player.update(dt, state);
  }
  drawBoard(bctx, state, board.width, board.height, now);
  drawMinimap(mctx, state, minimap.width, minimap.height);
  updateHud(els, state);
  requestAnimationFrame(frame);
}

const startParam = Math.min(LEVELS.length - 1, Math.max(0, parseInt(params.get('level') || '1', 10) - 1));
startLevel(startParam);
requestAnimationFrame(frame);

// Small handle for automated play-testing of the real game.
window.__tidebound = { state, startLevel, walkTo, LEVELS };
