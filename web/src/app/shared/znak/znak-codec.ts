const DOTS = 32;
const SYNC = [1, 1, 1, 1, 1, 0];
const RING = 37 / 34;
const SQUARE = 0.93;

export interface ZnakSvgOptions {
  color?: string;
  img?: string;
}

export interface ZnakDetection {
  token: number;
  x: number;
  y: number;
  size: number;
}

interface Component {
  a: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  sx: number;
  sy: number;
  sxx: number;
  syy: number;
  sxy: number;
}

export function crc10(value: number): number {
  let crc = 0;
  for (let i = 15; i >= 0; i--) {
    const bit = ((value >> i) & 1) ^ ((crc >> 9) & 1);
    crc = (crc << 1) & 0x3ff;
    if (bit) {
      crc ^= 0x233;
    }
  }
  return crc;
}

export function tokenBits(token: number): number[] {
  const bits = SYNC.slice();
  for (let i = 15; i >= 0; i--) {
    bits.push((token >> i) & 1);
  }
  const crc = crc10(token);
  for (let i = 9; i >= 0; i--) {
    bits.push((crc >> i) & 1);
  }
  return bits;
}

export function checkBits(bits: readonly number[]): number | null {
  for (let i = 0; i < 6; i++) {
    if (bits[i] !== SYNC[i]) {
      return null;
    }
  }
  let token = 0;
  for (let i = 6; i < 22; i++) {
    token = (token << 1) | bits[i];
  }
  let crc = 0;
  for (let i = 22; i < 32; i++) {
    crc = (crc << 1) | bits[i];
  }
  return crc10(token) === crc ? token : null;
}

export function randomToken(): number {
  return Math.floor(Math.random() * 65536);
}

export function znakSvg(token: number, options: ZnakSvgOptions = {}): string {
  const bits = tokenBits(token);
  const red = options.color ?? '#dc143c';
  const img = options.img ?? 'assets/icon-mobywatel.svg';
  let dots = '';
  for (let i = 0; i < DOTS; i++) {
    if (!bits[i]) {
      continue;
    }
    const angle = -Math.PI / 2 + (i / DOTS) * Math.PI * 2;
    dots += `<circle cx="${(Math.cos(angle) * 37).toFixed(2)}" cy="${(Math.sin(angle) * 37).toFixed(2)}" r="2.9" fill="${red}"/>`;
  }
  return `<svg class="znak" viewBox="-50 -50 100 100" role="img" aria-label="Znak mObywatela"><circle r="49" fill="#fff"/>${dots}<image href="${img}" x="-17" y="-17" width="34" height="34"/></svg>`;
}

export function decodeZnak(data: Uint8ClampedArray | Uint8Array, width: number, height: number): ZnakDetection | null {
  const n = width * height;
  const score = new Int16Array(n);
  const histogram = new Uint32Array(256);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    let s = r - (g > b ? g : b);
    if (r < 70) {
      s = 0;
    }
    s = s < 0 ? 0 : s;
    score[i] = s;
    histogram[s > 255 ? 255 : s]++;
  }
  let accumulated = 0;
  let percentile = 255;
  for (let v = 255; v >= 0; v--) {
    accumulated += histogram[v];
    if (accumulated > n * 0.006) {
      percentile = v;
      break;
    }
  }
  const threshold = Math.max(30, percentile * 0.45);
  const labels = new Int32Array(n).fill(-1);
  const parents: number[] = [];
  const find = (start: number): number => {
    let x = start;
    while (parents[x] !== x) {
      parents[x] = parents[parents[x]];
      x = parents[x];
    }
    return x;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (score[i] < threshold) {
        continue;
      }
      const left = x > 0 ? labels[i - 1] : -1;
      const up = y > 0 ? labels[i - width] : -1;
      if (left < 0 && up < 0) {
        labels[i] = parents.length;
        parents.push(parents.length);
      } else if (left >= 0 && up >= 0) {
        const a = find(left);
        const c = find(up);
        labels[i] = a;
        if (a !== c) {
          parents[c] = a;
        }
      } else {
        labels[i] = left >= 0 ? left : up;
      }
    }
  }
  const components = new Map<number, Component>();
  for (let i = 0; i < n; i++) {
    if (labels[i] < 0) {
      continue;
    }
    const root = find(labels[i]);
    const x = i % width;
    const y = (i / width) | 0;
    let c = components.get(root);
    if (!c) {
      c = { a: 0, x0: x, x1: x, y0: y, y1: y, sx: 0, sy: 0, sxx: 0, syy: 0, sxy: 0 };
      components.set(root, c);
    }
    c.a++;
    if (x < c.x0) c.x0 = x;
    if (x > c.x1) c.x1 = x;
    if (y < c.y0) c.y0 = y;
    if (y > c.y1) c.y1 = y;
    c.sx += x;
    c.sy += y;
    c.sxx += x * x;
    c.syy += y * y;
    c.sxy += x * y;
  }
  const candidates = [...components.values()]
    .filter((c) => {
      const bw = c.x1 - c.x0 + 1;
      const bh = c.y1 - c.y0 + 1;
      return c.a >= 30 && bw / bh > 0.5 && bw / bh < 2 && c.a / (bw * bh) > 0.35 && bw < width * 0.6;
    })
    .sort((a, b) => b.a - a.a)
    .slice(0, 6);
  const sample = (sx: number, sy: number): number => {
    const x = Math.round(sx);
    const y = Math.round(sy);
    if (x < 1 || y < 1 || x >= width - 1 || y >= height - 1) {
      return 0;
    }
    const i = y * width + x;
    return (score[i] * 2 + score[i - 1] + score[i + 1] + score[i - width] + score[i + width]) / 6;
  };
  for (const c of candidates) {
    const cx = c.sx / c.a;
    const cy = c.sy / c.a;
    const vxx = c.sxx / c.a - cx * cx;
    const vyy = c.syy / c.a - cy * cy;
    const vxy = c.sxy / c.a - cx * cy;
    const trace = vxx + vyy;
    const delta = Math.sqrt(Math.max(0, ((vxx - vyy) * (vxx - vyy)) / 4 + vxy * vxy));
    const l1 = trace / 2 + delta;
    const l2 = Math.max(1e-3, trace / 2 - delta);
    const theta = 0.5 * Math.atan2(2 * vxy, vxx - vyy);
    const s1 = Math.sqrt(12 * l1) * SQUARE;
    const s2 = Math.sqrt(12 * l2) * SQUARE;
    const ux = Math.cos(theta);
    const uy = Math.sin(theta);
    for (const factor of [1, 0.95, 1.05, 0.9, 1.1, 0.85, 1.15]) {
      const r1 = s1 * RING * factor;
      const r2 = s2 * RING * factor;
      const profile = new Float32Array(256);
      const point = (angle: number, m: number): [number, number] => {
        const ca = Math.cos(angle) * m;
        const sa = Math.sin(angle) * m;
        const e1 = ca * ux + sa * uy;
        const e2 = -ca * uy + sa * ux;
        return [cx + e1 * r1 * ux - e2 * r2 * uy, cy + e1 * r1 * uy + e2 * r2 * ux];
      };
      for (let k = 0; k < 256; k++) {
        const angle = -Math.PI / 2 + (k / 256) * Math.PI * 2;
        let max = 0;
        for (const q of [0.96, 1, 1.04]) {
          const [x, y] = point(angle, q);
          const v = sample(x, y);
          if (v > max) {
            max = v;
          }
        }
        profile[k] = max;
      }
      let best: { con: number; values: number[]; threshold: number } | null = null;
      for (let phase = 0; phase < 8; phase++) {
        const values: number[] = [];
        for (let s = 0; s < DOTS; s++) {
          let m = 0;
          for (let j = -1; j <= 1; j++) {
            m += profile[(phase + s * 8 + j + 256) % 256];
          }
          values.push(m / 3);
        }
        const max = Math.max(...values);
        const min = Math.min(...values);
        if (max - min < 15) {
          continue;
        }
        const middle = (max + min) / 2;
        let contrast = 0;
        for (const v of values) {
          contrast += Math.abs(v - middle);
        }
        contrast /= max - min;
        if (!best || contrast > best.con) {
          best = { con: contrast, values, threshold: middle };
        }
      }
      if (!best) {
        continue;
      }
      const found = best;
      const bits = found.values.map((v) => (v > found.threshold ? 1 : 0));
      for (const direction of [1, -1]) {
        for (let s = 0; s < DOTS; s++) {
          const rotated: number[] = [];
          for (let i = 0; i < DOTS; i++) {
            rotated.push(bits[(((s + direction * i) % DOTS) + DOTS) % DOTS]);
          }
          const token = checkBits(rotated);
          if (token !== null) {
            return { token, x: cx / width, y: cy / height, size: s1 / width };
          }
        }
      }
    }
  }
  return null;
}
