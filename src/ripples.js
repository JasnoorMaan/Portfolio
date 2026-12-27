export class Ripples {
  constructor(cols, rows) {
    this.cols = cols
    this.rows = rows
    this.now = new Float32Array(cols * rows)
    this.old = new Float32Array(cols * rows)
    this.debt = 0
  }

  drop(cx, cy, force) {
    const { cols, rows, now } = this
    for (let y = -2; y <= 2; y++) for (let x = -4; x <= 4; x++) {
      const i = cx + x, j = cy + y
      if (i > 0 && i < cols - 1 && j > 0 && j < rows - 1) now[j * cols + i] += force * Math.max(0, 1 - Math.hypot(x / 2, y) / 2.5)
    }
  }

  step(dt) {
    const { cols, rows } = this
    for (this.debt += dt * 60; this.debt >= 1; this.debt--) {
      const { now, old } = this
      for (let y = 1; y < rows - 1; y++) for (let i = y * cols + 1, end = i + cols - 2; i < end; i++) {
        const mid = 2 * now[i]
        old[i] = (mid - old[i] + (now[i - 1] + now[i + 1] - mid) * 0.22 + (now[i - cols] + now[i + cols] - mid) * 0.055) * 0.988
      }
      this.now = old
      this.old = now
    }
  }
}
