import { hash, smooth } from '../tools.js'

let grain = [], cols = 0

export default {
  still: 4,
  post(cells, nx, ny, t) {
    if (cols !== nx || grain.length !== cells.length) {
      cols = nx
      grain = Float32Array.from(cells, (_, i) => (hash(i % nx, (i / nx) | 0) - 0.5) * 0.34)
    }
    for (let x = 0; x < nx; x++) {
      const swell = Math.sin(x * 0.045 + t * 0.32) * 0.09 + Math.sin(x * 0.017 - t * 0.21 + 2) * 0.11
      for (let y = 0, i = x; y < ny; y++, i += nx) {
        const p = (y + 0.5) / ny
        cells[i] = smooth(0.12, 1.02, p + swell + grain[i] * (1 - p))
      }
    }
  },
}
