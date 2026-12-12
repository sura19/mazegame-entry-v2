// maze-gen.js — builds a reef maze and gives every corridor cell a height.
// A recursive-backtracker maze is carved, a few extra loops are knocked
// through so alternate routes exist, then heights are assigned: one winding
// "ridge" path from start to exit is raised high (always dry), while the
// remaining corridors sit low, mid or high — those are the shortcuts the
// tide periodically drowns. The maze is therefore solvable at every tide
// phase, but the best route keeps changing.

import { makeRng } from './rng.js';

export const WALL = 1;
export const FLOOR = 0;

export function generateMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const grid = Array.from({ length: rows }, () => Array(cols).fill(WALL));
  const stack = [[1, 1]];
  grid[1][1] = FLOOR;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const options = dirs.filter(([dx, dy]) => {
      const nx = cx + dx, ny = cy + dy;
      return nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[ny][nx] === WALL;
    });
    if (!options.length) { stack.pop(); continue; }
    const [dx, dy] = options[Math.floor(rng() * options.length)];
    grid[cy + dy / 2][cx + dx / 2] = FLOOR;
    grid[cy + dy][cx + dx] = FLOOR;
    stack.push([cx + dx, cy + dy]);
  }
  // Knock through extra walls to create loops (alternate dry/wet routes).
  let loops = Math.floor(cols * rows / 28);
  while (loops > 0) {
    const x = 1 + Math.floor(rng() * (cols - 2));
    const y = 1 + Math.floor(rng() * (rows - 2));
    if (grid[y][x] !== WALL) continue;
    const horiz = grid[y][x - 1] === FLOOR && grid[y][x + 1] === FLOOR;
    const vert = grid[y - 1][x] === FLOOR && grid[y + 1][x] === FLOOR;
    if (horiz !== vert) { grid[y][x] = FLOOR; loops--; }
  }

  const start = { x: 1, y: 1 };
  const exit = { x: cols - 2, y: rows - 2 };
  grid[exit.y][exit.x] = FLOOR;

  // Heights: default bands, then raise one full start->exit path to ridge.
  const height = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (grid[y][x] !== FLOOR) continue;
      const r = rng();
      height[y][x] = r < 0.42 ? 0.28 : r < 0.78 ? 0.58 : 0.82;
    }
  }
  const ridge = findPath(grid, cols, rows, start, exit, () => true);
  for (const cell of ridge) height[cell.y][cell.x] = 0.97;
  height[start.y][start.x] = 0.97;
  height[exit.y][exit.x] = 0.97;

  // Shells hide in dead ends: a reason to risk a wrong turn. Always three:
  // collect every dead end, shuffle, take the first three (falling back to
  // any far corridor cell if a tiny maze has fewer dead ends).
  const deadEnds = [];
  const farCells = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (grid[y][x] !== FLOOR) continue;
      if ((x === start.x && y === start.y) || (x === exit.x && y === exit.y)) continue;
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .filter(([dx, dy]) => grid[y + dy][x + dx] === FLOOR).length;
      if (open === 1) deadEnds.push({ x, y });
      else if (Math.abs(x - start.x) + Math.abs(y - start.y) > cols / 2) farCells.push({ x, y });
    }
  }
  const shuffled = (arr) => arr.sort(() => rng() - 0.5);
  const shells = [...shuffled(deadEnds), ...shuffled(farCells)]
    .slice(0, 3)
    .map(({ x, y }) => ({ x, y, taken: false }));
  return { grid, height, start, exit, shells, cols, rows };
}

// Breadth-first path over floor cells accepted by `passable(x, y)`.
export function findPath(grid, cols, rows, from, to, passable) {
  const key = (x, y) => y * cols + x;
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (grid[ny][nx] !== FLOOR || prev.has(key(nx, ny))) continue;
      if (!passable(nx, ny)) continue;
      prev.set(key(nx, ny), cur);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(key(to.x, to.y))) return [];
  const path = [];
  let cur = to;
  while (cur) { path.push(cur); cur = prev.get(key(cur.x, cur.y)); }
  return path.reverse();
}
