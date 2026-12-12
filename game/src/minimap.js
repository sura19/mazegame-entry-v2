// minimap.js — the chart that fills in as you explore. Unexplored reef is
// blank parchment; every cell you see is inked in (sand, rock, or blue if
// it is currently flooded), the crab is an orange dot and the lighthouse a
// red star, so route planning against the tide is always readable.

import { WALL } from './maze-gen.js';

export function drawMinimap(ctx, state, width, height) {
  const { maze, tide, player, explored } = state;
  ctx.fillStyle = '#fdf6df';
  ctx.fillRect(0, 0, width, height);
  const cell = Math.min(width / maze.cols, height / maze.rows);
  const ox = (width - cell * maze.cols) / 2;
  const oy = (height - cell * maze.rows) / 2;

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!explored.has(y * maze.cols + x)) continue;
      const px = ox + x * cell, py = oy + y * cell;
      if (maze.grid[y][x] === WALL) ctx.fillStyle = '#14646c';
      else if (tide.isFlooded(maze.height[y][x])) ctx.fillStyle = '#1074d6';
      else if (tide.isShallow(maze.height[y][x])) ctx.fillStyle = '#7fcbe8';
      else ctx.fillStyle = maze.height[y][x] > 0.9 ? '#fff3cf' : '#eed9a0';
      ctx.fillRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
    }
  }
  // Exit star + player dot stay visible once charted (exit always charted:
  // you can see the lighthouse from anywhere on a flat reef).
  const ex = ox + (maze.exit.x + 0.5) * cell, ey = oy + (maze.exit.y + 0.5) * cell;
  ctx.fillStyle = '#e63b3b';
  star(ctx, ex, ey, cell * 0.62);
  ctx.fillStyle = '#f0562f';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ox + (player.pos.x + 0.5) * cell, oy + (player.pos.y + 0.5) * cell, Math.max(3.5, cell * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function star(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}
