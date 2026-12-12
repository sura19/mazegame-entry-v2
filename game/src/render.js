// render.js — draws the reef in bright daylight: dark teal coral-rock walls,
// cream sand corridors, a pale always-dry ridge, and vivid blue water that
// visibly swallows the low paths as the tide rises. The red-and-white
// lighthouse exit is the loudest thing on the board at every tide phase.

import { WALL } from './maze-gen.js';
import { hashCell } from './rng.js';

export function boardGeometry(cols, rows, width, height) {
  const cell = Math.floor(Math.min(width / cols, height / rows));
  return {
    cell,
    ox: Math.round((width - cell * cols) / 2),
    oy: Math.round((height - cell * rows) / 2),
  };
}

export function drawBoard(ctx, state, width, height, now) {
  const { maze, tide, player, explored } = state;
  const { cell, ox, oy } = boardGeometry(maze.cols, maze.rows, width, height);

  // Sea backdrop around the reef.
  const sea = ctx.createLinearGradient(0, 0, 0, height);
  sea.addColorStop(0, '#7fd8e8');
  sea.addColorStop(1, '#2fa8c8');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wx = hashCell(i, 7, 3) * width;
    const wy = (hashCell(i, 11, 5) * height + now * 9) % height;
    ctx.beginPath();
    ctx.arc(wx, wy, 9, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }

  // Reef slab shadow.
  ctx.fillStyle = 'rgba(8,80,100,0.35)';
  roundRect(ctx, ox - 8, oy - 2, cell * maze.cols + 16, cell * maze.rows + 16, 18);
  ctx.fill();

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const px = ox + x * cell, py = oy + y * cell;
      if (maze.grid[y][x] === WALL) drawRock(ctx, px, py, cell, x, y);
      else drawSand(ctx, px, py, cell, x, y, maze.height[y][x], tide, now, explored.has(y * maze.cols + x));
    }
  }

  for (const shell of maze.shells) {
    if (!shell.taken) drawShell(ctx, ox + (shell.x + 0.5) * cell, oy + (shell.y + 0.5) * cell, cell * 0.3);
  }

  drawStartFlag(ctx, ox + (maze.start.x + 0.5) * cell, oy + (maze.start.y + 0.5) * cell, cell);
  drawLighthouse(ctx, ox + (maze.exit.x + 0.5) * cell, oy + (maze.exit.y + 0.5) * cell, cell, now);
  drawCrab(ctx, ox + (player.pos.x + 0.5) * cell, oy + (player.pos.y + 0.5) * cell, cell * 0.42, player.facing, now, player.moving);

  if (state.flashText && now < state.flashUntil) {
    ctx.font = `800 ${Math.max(20, cell * 0.62)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(state.flashText).width;
    ctx.fillStyle = 'rgba(6,60,80,0.82)';
    roundRect(ctx, width / 2 - tw / 2 - 18, 16, tw + 36, cell * 0.95, 14);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.flashText, width / 2, 16 + cell * 0.68);
  }
}

function drawRock(ctx, px, py, cell, x, y) {
  const shade = 0.9 + hashCell(x, y, 1) * 0.2;
  ctx.fillStyle = `rgb(${Math.round(18 * shade)},${Math.round(96 * shade)},${Math.round(104 * shade)})`;
  roundRect(ctx, px + 1, py + 1, cell - 2, cell - 2, cell * 0.22);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, px + 3, py + 3, cell - 6, cell * 0.34, cell * 0.16);
  ctx.fill();
  // Coral speckles.
  for (let i = 0; i < 3; i++) {
    const cx = px + cell * (0.22 + hashCell(x, y, 10 + i) * 0.56);
    const cy = py + cell * (0.3 + hashCell(x, y, 20 + i) * 0.5);
    ctx.fillStyle = i === 0 ? '#ff8f6b' : i === 1 ? '#ffb3c8' : '#ffd166';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1.6, cell * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSand(ctx, px, py, cell, x, y, height, tide, now, seen) {
  const flooded = tide.isFlooded(height);
  const shallow = tide.isShallow(height);
  const ridge = height > 0.9;
  ctx.fillStyle = ridge ? '#fff3cf' : height > 0.7 ? '#f7e3ac' : height > 0.4 ? '#f2d492' : '#ecca7e';
  ctx.fillRect(px, py, cell, cell);
  // Sand grain.
  ctx.fillStyle = 'rgba(160,110,40,0.25)';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(px + hashCell(x, y, 30 + i) * (cell - 3), py + hashCell(x, y, 40 + i) * (cell - 3), 2.4, 2.4);
  }
  if (ridge) {
    ctx.fillStyle = 'rgba(190,140,60,0.5)';
    ctx.beginPath();
    ctx.arc(px + cell / 2, py + cell / 2, Math.max(1.8, cell * 0.06), 0, Math.PI * 2);
    ctx.fill();
  }
  if (flooded || shallow) {
    ctx.fillStyle = flooded ? 'rgba(16,116,214,0.88)' : 'rgba(64,176,232,0.45)';
    ctx.fillRect(px, py, cell, cell);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1.6, cell * 0.05);
    const wob = Math.sin(now * 2.4 + (x + y) * 0.9) * cell * 0.05;
    ctx.beginPath();
    ctx.arc(px + cell * 0.32, py + cell * 0.42 + wob, cell * 0.17, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px + cell * 0.7, py + cell * 0.68 - wob, cell * 0.15, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
    if (flooded) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(px + cell * 0.5, py + cell * 0.22, Math.max(1.5, cell * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (!seen) {
    ctx.fillStyle = 'rgba(240,248,250,0.18)';
    ctx.fillRect(px, py, cell, cell);
  }
}

function drawShell(ctx, cx, cy, r) {
  ctx.fillStyle = '#ff7fa5';
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d14d7c';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(i * 0.45) * r, cy - Math.cos(i * 0.45) * r);
    ctx.stroke();
  }
}

function drawStartFlag(ctx, cx, cy, cell) {
  ctx.strokeStyle = '#5b4636';
  ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.beginPath();
  ctx.moveTo(cx, cy + cell * 0.34);
  ctx.lineTo(cx, cy - cell * 0.36);
  ctx.stroke();
  ctx.fillStyle = '#2fbf71';
  ctx.beginPath();
  ctx.moveTo(cx, cy - cell * 0.36);
  ctx.lineTo(cx + cell * 0.42, cy - cell * 0.22);
  ctx.lineTo(cx, cy - cell * 0.08);
  ctx.closePath();
  ctx.fill();
}

function drawLighthouse(ctx, cx, cy, cell, now) {
  const pulse = 0.5 + 0.5 * Math.sin(now * 3.2);
  ctx.strokeStyle = `rgba(255,64,64,${0.45 + pulse * 0.4})`;
  ctx.lineWidth = Math.max(2.5, cell * 0.09);
  ctx.beginPath();
  ctx.arc(cx, cy, cell * (0.46 + pulse * 0.08), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,220,90,0.35)';
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.44, 0, Math.PI * 2);
  ctx.fill();
  // Tower.
  const w = cell * 0.34, h = cell * 0.78;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  ctx.fillStyle = '#e63b3b';
  ctx.fillRect(cx - w / 2, cy - h / 2 + h * 0.28, w, h * 0.2);
  ctx.fillRect(cx - w / 2, cy - h / 2 + h * 0.68, w, h * 0.2);
  ctx.fillStyle = '#233240';
  ctx.fillRect(cx - w * 0.62, cy - h / 2 - cell * 0.14, w * 1.24, cell * 0.14);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(cx, cy - h / 2 - cell * 0.2, cell * 0.11, 0, Math.PI * 2);
  ctx.fill();
  // EXIT label.
  ctx.font = `900 ${Math.max(11, cell * 0.34)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(120,10,10,0.9)';
  ctx.strokeText('EXIT', cx, cy + cell * 0.72);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('EXIT', cx, cy + cell * 0.72);
}

function drawCrab(ctx, cx, cy, r, facing, now, moving) {
  const bob = moving ? Math.sin(now * 16) * r * 0.07 : Math.sin(now * 2.4) * r * 0.03;
  cy += bob;
  // Legs.
  ctx.strokeStyle = '#c93a22';
  ctx.lineWidth = Math.max(2, r * 0.16);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const wig = moving ? Math.sin(now * 18 + i * 2 + side) * r * 0.12 : 0;
      ctx.beginPath();
      ctx.moveTo(cx + side * r * 0.7, cy + r * 0.25);
      ctx.lineTo(cx + side * r * 1.25, cy + r * (0.55 + i * 0.22) + wig);
      ctx.stroke();
    }
  }
  // Claws.
  ctx.fillStyle = '#f0562f';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + side * r * 1.05, cy - r * 0.55, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(cx + side * r * 1.18, cy - r * 0.72, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0562f';
  }
  // Body.
  ctx.fillStyle = '#f0562f';
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.95, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8a5c';
  ctx.beginPath();
  ctx.ellipse(cx, cy - r * 0.18, r * 0.62, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye stalks.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#c93a22';
    ctx.lineWidth = Math.max(1.8, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(cx + side * r * 0.3, cy - r * 0.55);
    ctx.lineTo(cx + side * r * 0.38 + facing * r * 0.08, cy - r * 1.0);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + side * r * 0.38 + facing * r * 0.08, cy - r * 1.05, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18242e';
    ctx.beginPath();
    ctx.arc(cx + side * r * 0.38 + facing * r * 0.16, cy - r * 1.05, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
