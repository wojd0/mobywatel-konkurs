export function pseudoQrSvg(seed = 7): string {
  let state = seed;
  const random = () => (state = (state * 9301 + 49297) % 233280) / 233280;
  const size = 25;
  let cells = '';
  const finder = (x: number, y: number) =>
    `<rect x="${x}" y="${y}" width="6" height="6" fill="none" stroke="currentColor" stroke-width="1"/><rect x="${x + 1.5}" y="${y + 1.5}" width="3" height="3"/>`;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if ((x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16)) {
        continue;
      }
      if (random() > 0.52) {
        cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
      }
    }
  }
  return `<svg viewBox="-1 -1 27 27" fill="currentColor" shape-rendering="crispEdges">${cells}${finder(0.5, 0.5)}${finder(18.5, 0.5)}${finder(0.5, 18.5)}</svg>`;
}
