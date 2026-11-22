import { checkBits, crc10, decodeZnak, tokenBits } from './znak-codec';

function setupTest({ token = 0xbeef, size = 240 } = {}) {
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  const scale = size / 100;
  const center = size / 2;
  const paint = (x: number, y: number) => {
    const offset = (y * size + x) * 4;
    data[offset] = 220;
    data[offset + 1] = 20;
    data[offset + 2] = 60;
  };
  const half = 17 * scale;
  for (let y = Math.round(center - half); y < Math.round(center + half); y++) {
    for (let x = Math.round(center - half); x < Math.round(center + half); x++) {
      paint(x, y);
    }
  }
  const bits = tokenBits(token);
  const radius = 2.9 * scale;
  bits.forEach((bit, i) => {
    if (!bit) {
      return;
    }
    const angle = -Math.PI / 2 + (i / 32) * Math.PI * 2;
    const cx = center + Math.cos(angle) * 37 * scale;
    const cy = center + Math.sin(angle) * 37 * scale;
    for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++) {
      for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= radius * radius) {
          paint(x, y);
        }
      }
    }
  });
  return { token, size, data, bits };
}

describe('znak codec', () => {
  it('writes the sync pattern, the token and its checksum into 32 bits', () => {
    const { bits } = setupTest({ token: 1 });

    const sync = bits.slice(0, 6);

    expect(bits.length).toBe(32);
    expect(sync).toEqual([1, 1, 1, 1, 1, 0]);
  });

  it('reads back every token it writes', () => {
    const tokens = [0, 1, 0x1234, 0xbeef, 0xffff];

    const decoded = tokens.map((token) => checkBits(tokenBits(token)));

    expect(decoded).toEqual(tokens);
  });

  it('rejects bits with a damaged checksum', () => {
    const bits = tokenBits(0x4242);
    bits[31] = bits[31] ? 0 : 1;

    const decoded = checkBits(bits);

    expect(decoded).toBeNull();
  });

  it('gives different checksums to neighbouring tokens', () => {
    const tokens = [100, 101];

    const checksums = tokens.map((token) => crc10(token));

    expect(checksums[0]).not.toBe(checksums[1]);
  });

  it('finds the token in a rendered znak image', () => {
    const { token, size, data } = setupTest();

    const detection = decodeZnak(data, size, size);

    expect(detection?.token).toBe(token);
  });

  it('finds nothing in an empty image', () => {
    const { size } = setupTest();
    const blank = new Uint8ClampedArray(size * size * 4).fill(255);

    const detection = decodeZnak(blank, size, size);

    expect(detection).toBeNull();
  });
});
