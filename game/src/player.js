// player.js — the little red crab. Movement is smooth between cells and
// answers instantly; deep water blocks a step, shallow water slows it, and
// lingering on a cell as it floods washes the crab back to the last dry
// cell with a time penalty — the cost of a greedy wrong turn.

export class Player {
  constructor(start) {
    this.cell = { ...start };
    this.pos = { x: start.x, y: start.y }; // fractional, for rendering
    this.from = { ...start };
    this.to = { ...start };
    this.moveT = 1;
    this.speed = 5.2; // cells per second on dry sand
    this.facing = 1;
    this.lastDry = { ...start };
    this.floodGrace = 0;
    this.queue = []; // click-to-walk path
  }

  get moving() { return this.moveT < 1; }

  tryStep(dx, dy, world) {
    if (this.moving) return false;
    const nx = this.cell.x + dx, ny = this.cell.y + dy;
    if (!world.isFloor(nx, ny)) return false;
    if (world.isFlooded(nx, ny)) { world.onBlockedByWater(nx, ny); return false; }
    this.from = { ...this.cell };
    this.to = { x: nx, y: ny };
    this.cell = { x: nx, y: ny };
    this.moveT = 0;
    if (dx !== 0) this.facing = dx;
    world.onEnterCell(nx, ny);
    return true;
  }

  update(dt, world) {
    if (this.moving) {
      const shallow = world.isShallow(this.cell.x, this.cell.y);
      this.moveT = Math.min(1, this.moveT + dt * this.speed * (shallow ? 0.55 : 1));
      const t = this.moveT;
      const ease = t * t * (3 - 2 * t);
      this.pos.x = this.from.x + (this.to.x - this.from.x) * ease;
      this.pos.y = this.from.y + (this.to.y - this.from.y) * ease;
    } else if (this.queue.length) {
      const next = this.queue[0];
      const dx = Math.sign(next.x - this.cell.x);
      const dy = Math.sign(next.y - this.cell.y);
      if (dx === 0 && dy === 0) this.queue.shift();
      else if (this.tryStep(dx, dy, world)) this.queue.shift();
      else this.queue = []; // tide closed the route; stop instead of fighting it
    }

    // Flood check: standing still (or wading) as your cell drowns.
    if (!this.moving && world.isFlooded(this.cell.x, this.cell.y)) {
      this.floodGrace += dt;
      if (this.floodGrace > 1.6) {
        this.cell = { ...this.lastDry };
        this.pos = { ...this.lastDry };
        this.from = { ...this.lastDry };
        this.to = { ...this.lastDry };
        this.queue = [];
        this.floodGrace = 0;
        world.onWashedBack();
      }
    } else {
      this.floodGrace = 0;
      if (!this.moving && !world.isShallow(this.cell.x, this.cell.y)) {
        this.lastDry = { ...this.cell };
      }
    }
  }
}
