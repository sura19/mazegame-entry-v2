// levels.js — the three reefs. Each level is harder for a stated reason:
// a bigger maze, a faster tide, and a higher flood peak, so more of the
// low shortcuts drown and only the high sand ridge stays dry.

export const LEVELS = [
  {
    name: 'Level 1 · Shallow Flats',
    cols: 15, rows: 11, seed: 1201,
    tidePeriodSec: 26, tidePeak: 0.46, parSec: 30,
    blurb: 'Low channels flood at high tide. The pale ridge never does.',
  },
  {
    name: 'Level 2 · Coral Channels',
    cols: 19, rows: 13, seed: 2407,
    tidePeriodSec: 20, tidePeak: 0.72, parSec: 45,
    blurb: 'Faster tide, higher water — mid-height paths drown too.',
  },
  {
    name: 'Level 3 · The Surge',
    cols: 23, rows: 15, seed: 3911,
    tidePeriodSec: 16, tidePeak: 0.9, parSec: 65,
    blurb: 'Surge tide: at the peak only the ridge route survives.',
  },
];
