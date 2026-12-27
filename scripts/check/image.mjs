import { inflateSync } from 'node:zlib'

export function decodePng(buf) {
  let p = 8, w = 0, h = 0, bpp = 4
  const parts = []
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len)
    if (type === 'IHDR') {
      w = d.readUInt32BE(0); h = d.readUInt32BE(4)
      if (d[8] !== 8 || (d[9] !== 6 && d[9] !== 2) || d[12]) throw new Error('unsupported PNG')
      bpp = d[9] === 6 ? 4 : 3
    } else if (type === 'IDAT') parts.push(d)
    p += 12 + len
  }
  const raw = inflateSync(Buffer.concat(parts)), stride = w * bpp, px = new Uint8Array(stride * h)
  for (let y = 0, s = 0; y < h; y++) {
    const f = raw[s++], o = y * stride
    for (let x = 0; x < stride; x++, s++) {
      const a = x >= bpp ? px[o + x - bpp] : 0, b = y ? px[o + x - stride] : 0, c = x >= bpp && y ? px[o + x - stride - bpp] : 0
      let v = 0
      if (f === 1) v = a
      else if (f === 2) v = b
      else if (f === 3) v = (a + b) >> 1
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v = pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
      px[o + x] = raw[s] + v
    }
  }
  return { w, h, bpp, px }
}

export const pngSize = (b) => b.length > 24 && b.readUInt32BE(0) === 0x89504e47 ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null

const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
export const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
export const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
