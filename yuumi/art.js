// Every picture in the game is drawn here, dot by dot, when the page loads. No image files and no borrowed art.
const Art = (() => {
  // A small repeatable random number maker, so the world looks the same on every visit.
  const seeded = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), f = v => v * v * (3 - 2 * v), u = f(x - xi), v = f(y - yi);
    return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v;
  };
  const cache = {}, rgb = hex => cache[hex] ||= [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const LINE = '#3d2430';

  // A picture made of dots.
  class Pix {
    constructor(w, h) { this.w = w; this.h = h; this.a = Array(w * h).fill(null); }
    dot(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = c; return this; }
    at(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.a[y * this.w + x] : null; }
    box(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c); return this; }
    // A filled shape, from its corners.
    poly(pts, c) { const ys = pts.map(p => p[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = 0; x < this.w; x++) { let hit = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y + .5 !== by > y + .5 && x + .5 < (bx - ax) * (y + .5 - ay) / (by - ay) + ax) hit = !hit; } if (hit) this.dot(x, y, c); } return this; }
    line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.box(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t, c); return this; }
    oval(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.dot(x, y, c); return this; }
    // Rows of letters, each letter a colour.
    rows(x, y, rows, colours) { rows.forEach((row, j) => [...row].forEach((k, i) => { if (k !== '.' && k !== ' ') this.dot(x + i, y + j, colours[k]); })); return this; }
    put(p, x, y, flip) { for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const c = p.a[j * p.w + (flip ? p.w - 1 - i : i)]; if (c) this.dot(x + i, y + j, c); } return this; }
    // Rounded forms, lit from the upper left. `ramp` goes from dark to light.
    blobs(list, ramp, rough = 0) {
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) for (let i = list.length - 1; i >= 0; i--) {
        const [cx, cy, rx, ry] = list[i], u = (x - cx) / rx, v = (y - cy) / ry, d = u * u + v * v;
        if (d > 1) continue;
        const lit = .52 - u * .3 - v * .46 - d * .1 + (hash(x, y * 7) - .5) * rough;
        this.dot(x, y, ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(lit * ramp.length)))]);
        break;
      }
      return this;
    }
    outline(c = LINE) {
      const old = this.a.slice(), full = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && old[y * this.w + x];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!full(x, y) && (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1))) this.a[y * this.w + x] = c;
      return this;
    }
    canvas() {
      const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
      const g = c.getContext('2d'), d = g.createImageData(this.w, this.h);
      this.a.forEach((k, i) => { if (k) { const v = rgb(k); d.data[i * 4] = v[0]; d.data[i * 4 + 1] = v[1]; d.data[i * 4 + 2] = v[2]; d.data[i * 4 + 3] = 255; } });
      g.putImageData(d, 0, 0); return c;
    }
  }
  const pix = (w, h) => new Pix(w, h);

  const WOOD = ['#42291f', '#5c3a28', '#7b4e33', '#996742', '#ba885a'], STONE = ['#55506a', '#716d84', '#918e9f', '#b1afb8', '#d0cfd0'], GOLD = ['#8a4f1f', '#bd7a26', '#e0a636', '#f6cf5a', '#fff0a6'];
  const SEASONS = {
    spring: { grass: ['#4b8a45', '#5fa14b', '#74b552', '#8bc65c', '#a9d871'], leaf: ['#28553c', '#32703f', '#468a45', '#66a84c', '#93c85e'], other: ['#9b4f6d', '#c3708c', '#e39bb0', '#f3bfcb', '#fde2e4'], flowers: ['#ffffff', '#f7cf5f', '#e98aa5', '#a99be0'] },
    fall: { grass: ['#8c7a3e', '#a8934a', '#bda757', '#cfbb68', '#e6d488'], leaf: ['#6d2c26', '#96402a', '#bf602c', '#dd8838', '#f3b757'], other: ['#7d4a22', '#a86a26', '#cf9331', '#e9b843', '#f8da70'], flowers: ['#c25a2c', '#e09a3a', '#8a4a35', '#f1d9a0'] },
  };

  // ---- Growing things
  const tree = (ramp, seed, big = 1) => {
    const r = seeded(seed), p = pix(60, 78), trunk = pix(60, 78);
    trunk.box(26, 50, 9, 24, WOOD[1]).box(27, 50, 3, 24, WOOD[2]).box(33, 50, 2, 24, WOOD[0]).line(22, 75, 27, 70, WOOD[1], 2).line(37, 75, 33, 70, WOOD[0], 2).box(29, 74, 5, 2, WOOD[0]);
    for (let i = 0; i < 9; i++) trunk.dot(27 + r() * 7, 54 + r() * 18, WOOD[0]);
    p.put(trunk.outline(), 0, 0);
    // The crown is many small clumps of leaves, laid from the back to the front.
    const crown = pix(60, 78), clumps = [];
    for (let i = 0; i < 230; i++) { const a = r() * 7, d = Math.sqrt(r()), x = 30 + Math.cos(a) * d * 23 * big, y = 31 + Math.sin(a) * d * 24 * big; clumps.push([x, y, (y - 31) / 24]); }
    clumps.sort((a, b) => b[1] - a[1]);
    for (const [x, y, v] of clumps) {
      const lit = .5 - v * .42 - (x - 30) / 60 * .5 + (r() - .5) * .3, k = Math.max(0, Math.min(3, Math.floor(lit * 4.4)));
      crown.oval(x, y + 1, 4.4, 3.6, ramp[Math.max(0, k - 1)]).oval(x, y, 4, 3, ramp[k]).box(x - 2, y - 2, 3, 1, ramp[k + 1]).dot(x - 3, y - 1, ramp[k + 1]);
    }
    return p.put(crown.outline(LINE), 0, 0).canvas();
  };
  const pine = (ramp, seed) => {
    const r = seeded(seed), p = pix(48, 80), top = pix(48, 80);
    p.box(21, 62, 7, 14, WOOD[1]).box(22, 62, 2, 14, WOOD[2]).outline();
    for (let tier = 0; tier < 5; tier++) {
      const wide = 21 - tier * 3.6, low = 67 - tier * 13;
      for (let y = 0; y < 22; y++) { const w = wide * (1 - y / 24); for (let x = -w; x <= w; x++) { const drip = y < 3 && hash(Math.round(x / 2) + tier * 40, seed) * 4 > y + 1; if (!drip) top.dot(24 + x, low - y, ramp[Math.max(0, Math.min(4, Math.floor(1.2 + y / 9 - x / w * .9 + (r() - .5) * 1.1)))]); } }
      for (let x = -wide + 2; x < wide - 2; x++) if (r() > .35) top.dot(24 + x, low + 1, ramp[0]);
    }
    return p.put(top.outline(), 0, 0).canvas();
  };
  const bush = (ramp, seed, berry) => {
    const r = seeded(seed), p = pix(30, 22);
    p.blobs([[8, 13, 7, 7], [21, 13, 7, 7], [15, 10, 9, 8], [15, 15, 11, 5]], ramp, .35);
    for (let i = 0; i < 12; i++) { const x = 5 + r() * 20, y = 6 + r() * 11; if (p.at(Math.round(x), Math.round(y))) p.box(x, y, 2, 1, ramp[4]).box(x, y + 1, 2, 1, ramp[1]); }
    if (berry) for (let i = 0; i < 9; i++) { const x = 5 + r() * 19, y = 6 + r() * 11; p.box(x, y, 2, 2, berry).dot(x, y, '#ffffff'); }
    return p.outline().canvas();
  };
  const PUMP = ['#8f3b20', '#b9521f', '#df7a28', '#f29d3f', '#ffc56b'];
  const pumpkin = size => {
    const w = size * 2 + 6, p = pix(w, size * 2 + 6), c = w / 2 - .5, y = size * 1.15 + 4;
    p.blobs([[c - size * .62, y, size * .42, size * .78], [c + size * .62, y, size * .42, size * .78], [c - size * .3, y, size * .42, size * .88], [c + size * .3, y, size * .42, size * .88], [c, y, size * .36, size * .92]], PUMP);
    p.box(c - 1, y - size * .92 - 3, 3, 5, '#5f7a35').dot(c + 2, y - size * .92 - 3, '#5f7a35').dot(c - 1, y - size * .92 - 2, '#8fae4d');
    return p.outline().canvas();
  };
  const LEAF = SEASONS.spring.leaf;
  const crops = {
    pumpkin: (() => { const p = pix(18, 20); p.blobs([[4, 13, 4, 4], [14, 12, 4, 4], [9, 9, 4, 4]], LEAF, .3).blobs([[7, 14, 4, 4], [11, 14, 4, 4], [9, 14, 3, 4.5]], PUMP); return p.box(9, 8, 1, 3, '#5f7a35').outline().canvas(); })(),
    corn: (() => { const p = pix(18, 36); p.box(8, 5, 2, 29, LEAF[2]).box(9, 5, 1, 29, LEAF[1]); for (const [y, d] of [[29, 1], [25, -1], [20, 1], [15, -1], [11, 1]]) p.line(9, y, 9 + d * 4, y - 4, LEAF[3], 2).line(9 + d * 4, y - 4, 9 + d * 6, y - 1, LEAF[2], 2); p.oval(12, 17, 2, 4, GOLD[3]).box(11, 15, 1, 4, GOLD[4]).oval(5, 22, 2, 4, GOLD[3]).box(4, 20, 1, 4, GOLD[4]).line(9, 1, 9, 5, GOLD[2]).line(6, 2, 8, 5, GOLD[2]).line(12, 2, 10, 5, GOLD[2]); return p.outline().canvas(); })(),
    berry: (() => { const p = pix(18, 22); p.blobs([[5, 13, 4, 5], [13, 13, 4, 5], [9, 9, 6, 6], [9, 15, 7, 4]], LEAF, .35); for (const [x, y] of [[5, 8], [10, 6], [13, 11], [7, 12], [4, 15], [11, 16]]) p.box(x, y, 2, 2, '#5160b8').dot(x, y, '#a9b8f0'); return p.outline().canvas(); })(),
    sprout: (() => { const p = pix(14, 12); p.box(6, 6, 2, 5, LEAF[2]).oval(4, 4, 3, 2, LEAF[3]).oval(10, 3, 3, 2, LEAF[4]); return p.outline().canvas(); })(),
  };

  // ---- Small shapes used in several places
  const plank = (p, x, y, w, h, ramp = WOOD, up = false, gap = 5) => {
    p.box(x, y, w, h, ramp[2]);
    if (up) for (let i = 0; i < w; i += gap) { p.box(x + i, y, 1, h, ramp[3]).box(x + i + gap - 1, y, 1, h, ramp[1]); for (let k = 0; k < h / 12; k++) p.box(x + i + 2, y + hash(i, k) * h, 1, 3, ramp[1]); }
    else for (let j = 0; j < h; j += gap) { p.box(x, y + j, w, 1, ramp[3]).box(x, y + Math.min(h - 1, j + gap - 1), w, 1, ramp[1]); if (j + 2 < h) for (let k = 0; k < w / 18; k++) p.box(x + hash(j, k + w) * (w - 5), y + j + 2, 4, 1, ramp[1]); }
    return p;
  };
  const windowed = (p, x, y, w = 16, h = 16, pane = ['#5f93ab', '#8cc0cc', '#d6eef0']) => {
    p.box(x - 1, y - 1, w + 2, h + 2, LINE).box(x, y, w, h, '#f2dfba').box(x + 2, y + 2, w - 4, h - 4, pane[0]).box(x + 2, y + 2, w - 4, 4, pane[1]);
    p.line(x + 4, y + h - 5, x + 8, y + 4, pane[2]).line(x + w - 6, y + h - 5, x + w - 4, y + h - 8, pane[2]);
    p.box(x + w / 2 - 1, y + 1, 2, h - 2, '#f2dfba').box(x + 1, y + h / 2 - 1, w - 2, 2, '#e0c696').box(x - 2, y + h, w + 4, 2, '#c9a06a').box(x - 2, y + h + 2, w + 4, 1, LINE);
    return p;
  };

  // ---- Buildings. One builder, given different sizes, colours and roofs.
  const ROOFS = { clay: ['#6b2f33', '#8c4038', '#ad5641', '#c9734f', '#e0956a'], slate: ['#38405e', '#4a5878', '#617593', '#8094ab', '#a4b7c4'], moss: ['#36513f', '#48694a', '#618457', '#80a067', '#a4bd80'], plum: ['#4d3155', '#67446d', '#855c86', '#a47ba0', '#c3a0bb'], straw: ['#80582c', '#a37836', '#c49a48', '#dfba63', '#f2d88c'] };
  const WALLS = { cream: ['#a8794f', '#c99c6a', '#e6c48d', '#f3dba9', '#fcecc4'], wood: ['#6a3e29', '#845233', '#a36b40', '#bd8650', '#d5a467'], stone: ['#77707f', '#928b95', '#b0a9ab', '#c8c1bd', '#dfd9cf'], blue: ['#4c6a7c', '#64879a', '#83a6b4', '#a2c1c8', '#c4dadb'] };
  const house = ({ w = 128, wall = 'cream', roof = 'clay', tall = 44, high = 50, door = '#5d7f8f', icon, porch, chimney = true, lit = false, note = false, doorAt = .5, seed = 1 }) => {
    const over = 6, W = w + over * 2, H = tall + high + 16, p = pix(W, H), R = ROOFS[roof], C = WALLS[wall], base = H - 2, top = base - tall, pane = lit ? ['#e8a03c', '#f8cc62', '#fff3bd'] : undefined;
    // Walls
    if (wall === 'stone') { p.box(over, top, w, tall, C[1]); for (let j = 0; j < tall; j += 7) for (let i = -(j / 7 % 2) * 6; i < w; i += 12) { const a = Math.max(0, i), b = Math.min(w, i + 11), k = 2 + Math.floor(hash(i + seed, j) * 2); if (b > a) p.box(over + a, top + j, b - a, Math.min(6, tall - j), C[k]).box(over + a, top + j, b - a, 1, C[4]); } }
    else plank(p, over, top, w, tall, C, false, 6);
    p.box(over, top, 3, tall, C[1]).box(over + w - 3, top, 3, tall, C[0]).box(over, base - 6, w, 6, STONE[1]);
    for (let i = 0; i < w; i += 9) p.box(over + i, base - 6, Math.min(8, w - i), 4, STONE[2 + Math.floor(hash(i, seed) * 2)]).box(over + i, base - 6, Math.min(7, w - i), 1, STONE[4]);
    // Shade under the eaves
    p.box(over, top, w, 4, C[0]).box(over, top + 4, w, 1, C[1]);
    // Door and windows
    const dx = Math.round(over + w * doorAt - 9), dy = base - 31;
    p.box(dx - 2, dy - 2, 22, 33, LINE).box(dx - 1, dy - 1, 20, 32, '#f2dfba').box(dx + 1, dy + 1, 16, 30, door);
    for (let i = 0; i < 16; i += 4) p.box(dx + 1 + i, dy + 1, 1, 30, LINE);
    p.box(dx + 4, dy + 5, 10, 7, lit ? '#f8cc62' : '#8cc0cc').box(dx + 8, dy + 5, 2, 7, door).box(dx + 14, dy + 17, 2, 2, GOLD[3]);
    const spots = w > 110 ? (porch ? [.15, .85] : [.14, .32, .7, .87]) : w > 70 ? [.2, .8] : [];
    for (const s of spots) { const x = Math.round(over + w * s - 7); if (Math.abs(x + 7 - dx - 9) < 17) continue; windowed(p, x, top + 11, 15, 15, pane); if (!icon) { p.box(x - 1, top + 28, 17, 4, WOOD[1]); for (let i = 0; i < 16; i += 2) p.dot(x + i, top + 27 - (hash(i, seed) * 2 | 0), LEAF[3]).dot(x + i, top + 26 - (hash(i, 3) * 2 | 0), ['#e98aa5', '#fff3bd', '#ffffff'][i % 3]); } }
    if (note) p.box(dx + 4, dy + 13, 10, 11, '#fff6dd').box(dx + 6, dy + 15, 5, 1, '#9a4a17').box(dx + 6, dy + 17, 6, 1, '#b59a78').box(dx + 6, dy + 19, 6, 1, '#b59a78').box(dx + 6, dy + 21, 4, 1, '#b59a78').dot(dx + 9, dy + 13, '#d2574f');
    // Roof, laid in rows of shingles
    const roofTop = top - high + 8, slope = 10;
    for (let j = 0; j < high; j++) {
      const inset = Math.max(0, slope - Math.floor(j * slope / (high * .7))), row = Math.floor(j / 6), k = j % 6;
      for (let i = inset; i < W - inset; i++) {
        const cell = Math.floor((i + (row % 2) * 4) / 8), c = (i + (row % 2) * 4) % 8, shade = 2 + (hash(cell + seed * 9, row) > .72 ? 1 : 0) - (hash(cell, row + seed) > .82 ? 1 : 0);
        p.dot(i, roofTop + j, k === 5 || (c === 0 && k > 0) ? R[0] : k === 0 ? R[Math.min(4, shade + 1)] : k === 4 && (c === 1 || c === 7) ? R[0] : R[shade]);
      }
      p.dot(inset, roofTop + j, R[1]).dot(W - inset - 1, roofTop + j, R[0]);
    }
    p.box(slope, roofTop - 2, W - slope * 2, 3, R[4]).box(slope, roofTop + 1, W - slope * 2, 1, R[1]).box(0, roofTop + high, W, 3, WOOD[3]).box(0, roofTop + high + 2, W, 1, WOOD[0]);
    if (chimney) { const cx = Math.round(W * .74); for (let j = 0; j < 26; j += 5) for (let i = 0; i < 14; i += 7) p.box(cx + i - (j / 5 % 2) * 2, roofTop - 14 + j, 6, 4, STONE[2 + Math.floor(hash(i, j) * 2)]); p.box(cx - 3, roofTop - 16, 18, 4, STONE[3]).box(cx - 3, roofTop - 13, 18, 1, STONE[1]); }
    if (porch) { // a little roof on posts over the door
      p.box(dx - 12, dy + 4, 3, 27, WOOD[3]).box(dx - 10, dy + 4, 1, 27, WOOD[1]).box(dx + 27, dy + 4, 3, 27, WOOD[3]).box(dx + 29, dy + 4, 1, 27, WOOD[1]);
      for (let j = 0; j < 13; j++) for (let i = -17 + Math.floor((12 - j) / 2); i < 35 - Math.floor((12 - j) / 2); i++) p.dot(dx + i, dy - 9 + j, j % 6 === 5 ? R[0] : j % 6 === 0 ? R[4] : (i + (j > 5 ? 3 : 0)) % 8 === 0 ? R[0] : R[3]);
      p.box(dx - 17, dy + 4, 52, 2, WOOD[4]).box(dx - 17, dy + 6, 52, 1, WOOD[0]);
    }
    if (icon) { const sign = pix(30, 24); plank(sign, 1, 1, 28, 22, WOOD, false, 7); sign.outline(); sign.put(icon, 7, 4); p.put(sign, Math.round(W / 2 - 15), top - 15); }
    return p.outline().canvas();
  };

  // ---- Lettering for signs: capitals 5 dots wide and 7 tall, and small digits 3 by 5
  const BIG = { A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01111100001000010000100001000001111', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01111100001000010011100011000101111', H: '10001100011000111111100011000110001', I: '111010010010010010111', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011101110001', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111', '(': '01101010101001', ')': '10010101010110', '>': '00100000100000111111000010001000100', '<': '00100010001000011111100000100000100', 'v': '00100001000010010101011100010000000' };
  const TINY = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', '-': '000000111000000', N: '111101101101101', O: '111101101101111', W: '101101101111111', P: '111101111100100', R: '110101110101101', E: '111100110100111', A: '010101111101101', I: '111010010010111' };
  const letters = (text, set, tall) => { const out = Array.from({ length: tall }, () => ''); for (const k of text) { const g = set[k], w = g ? g.length / tall : tall > 5 ? 3 : 2; for (let y = 0; y < tall; y++) out[y] += (g ? g.slice(y * w, y * w + w) : '0'.repeat(w)) + '0'; } return out.map(r => r.slice(0, -1).replace(/0/g, '.')); };
  // A name board on two short posts, with an optional small second line.
  const board = (name, small, wide = 0) => {
    const a = letters(name, BIG, 7), b = small ? letters(small, TINY, 5) : null, w = Math.max(a[0].length, b ? b[0].length : 0, wide) + 14, h = b ? 23 : 15, p = pix(w + 2, h + 8);
    p.box(6, h - 1, 4, 8, WOOD[1]).box(w - 8, h - 1, 4, 8, WOOD[1]).box(1, 1, w, h, WOOD[1]).box(1, 1, w, 1, WOOD[4]).box(3, 3, w - 4, h - 4, '#fbe7b8').box(3, 3, w - 4, 1, '#fff6dd');
    p.rows(Math.round(1 + (w - a[0].length) / 2), 4 + (b ? 1 : 0), a, { 1: '#4a2a2c' }); if (b) p.rows(Math.round(1 + (w - b[0].length) / 2), 14, b, { 1: '#a5372f' });
    return p.outline().canvas();
  };
  const signpost = list => { // boards pointing the way
    const p = pix(74, 20 + list.length * 16); p.box(35, 3, 4, p.h - 4, WOOD[1]).box(35, 3, 1, p.h - 4, WOOD[3]);
    list.forEach((text, i) => { const a = letters(text, BIG, 7), w = a[0].length + 10, x = 37 - Math.round(w / 2), y = 4 + i * 16; p.box(x, y, w, 13, WOOD[2]).box(x, y, w, 1, WOOD[4]).box(x, y + 12, w, 1, WOOD[0]).box(x + 2, y + 2, w - 4, 9, '#fbe7b8').rows(x + 5, y + 3, a, { 1: '#4a2a2c' }); });
    return p.outline().canvas();
  };

  // ---- Farm buildings, one for each job
  const RED = ['#6b2a2c', '#8c3734', '#ab473d', '#c45d4b', '#da7c62'];
  const barn = () => { // where the paperwork is done
    const p = pix(100, 100), R = ROOFS.slate, half = y => y < 14 ? 14 + y * 1.35 : y < 34 ? 33 + (y - 14) * .62 : 45;
    for (let y = 0; y < 90; y++) { const w = Math.min(44, half(y)); for (let x = -w; x <= w; x++) { const k = ((Math.round(x) + 100) % 6); p.dot(50 + x, 8 + y, k === 0 ? RED[0] : k === 1 ? RED[3] : RED[2]); } }
    for (let y = 0; y < 40; y++) { const w = half(y); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) p.dot(50 + s * (w + 3 - k), 5 + y, k < 4 ? R[y % 5 === 4 ? 1 : s < 0 ? 3 : 2] : '#f6e6c4'); } p.box(36, 3, 28, 4, R[4]).box(36, 6, 28, 1, R[1]);
    p.box(6, 44, 88, 2, '#f6e6c4').box(6, 46, 88, 1, RED[0]).box(6, 46, 3, 52, '#f6e6c4').box(91, 46, 3, 52, '#f6e6c4').box(6, 94, 88, 4, STONE[1]).box(6, 94, 88, 1, STONE[3]);
    p.box(40, 17, 20, 20, LINE).box(41, 18, 18, 18, '#f6e6c4').box(43, 20, 14, 14, '#4a3036').box(45, 21, 10, 12, '#fff6dd').box(46, 23, 6, 1, '#9a4a17').box(46, 25, 8, 1, '#b59a78').box(46, 27, 8, 1, '#b59a78').box(46, 29, 5, 1, '#b59a78').box(52, 29, 3, 3, '#d2574f'); // a contract in the loft window
    p.box(26, 54, 48, 40, LINE).box(27, 55, 46, 39, '#3a2430'); // the doors stand open
    for (const [x, s] of [[13, 1], [74, -1]]) { p.box(x, 54, 13, 41, LINE).box(x + 1, 55, 11, 39, RED[3]).box(x + 1, 55, 11, 2, '#f6e6c4').box(x + 1, 92, 11, 2, '#f6e6c4').line(s > 0 ? x + 1 : x + 10, 57, s > 0 ? x + 10 : x + 1, 91, '#f6e6c4', 2); }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) if ((i + k) % 5) p.box(30 + k * 7, 58 + i * 5, 6, 4, ['#e6c48d', '#fff6dd', '#c9a06a'][(i * 2 + k) % 3]); // pigeonholes
    p.put(typewriterArt(), 37, 66); plank(p, 32, 84, 36, 4, WOOD, false, 4); p.box(34, 88, 4, 6, WOOD[1]).box(62, 88, 4, 6, WOOD[1]).box(34, 78, 5, 6, '#fff6dd').box(62, 76, 5, 8, '#fff6dd').box(63, 78, 3, 1, '#b59a78').box(63, 80, 3, 1, '#b59a78');
    return p.outline().canvas();
  };
  const typewriterArt = () => pix(26, 24).box(8, 1, 11, 9, '#fff6dd').box(10, 3, 6, 1, '#9a4a17').box(10, 5, 7, 1, '#b59a78').box(3, 8, 21, 3, '#3a3f52').box(2, 11, 23, 4, '#4b7a72').box(2, 11, 23, 1, '#77a79a').box(1, 15, 25, 3, '#35594f').box(4, 16, 18, 1, '#fff6dd').outline();
  const silos = () => { // three silos that all pour into one bin
    const p = pix(96, 100), one = (x, top, c) => { const q = pix(96, 100); for (let i = 0; i < 22; i++) { const v = i < 3 ? 2 : i < 8 ? 4 : i < 14 ? 3 : i < 19 ? 2 : 1; q.box(x + i, top + 10, 1, 86 - top, STONE[v]); } for (let y = top + 18; y < 92; y += 11) q.box(x, y, 22, 1, STONE[1]); q.box(x, top + 22, 22, 9, c[1]).box(x, top + 22, 22, 1, c[2]).box(x, top + 30, 22, 1, c[0]).blobs([[x + 10.5, top + 10, 11.5, 9]], [c[0], c[0], c[1], c[2], c[2]]).box(x + 9, top, 4, 3, c[1]); p.put(q.outline(), 0, 0); };
    one(8, 14, ['#8c3036', '#c4524a', '#e07c68']); one(66, 14, ['#a3702a', '#e0a636', '#f8d470']); one(37, 2, ['#2f5f80', '#378ab0', '#7ab8d0']);
    const chute = pix(96, 100); chute.line(20, 52, 38, 66, WOOD[3], 6).line(20, 57, 38, 71, WOOD[1], 1).line(72, 52, 54, 66, WOOD[3], 6).line(72, 57, 54, 71, WOOD[1], 1).box(45, 46, 7, 22, WOOD[3]).box(51, 46, 1, 22, WOOD[1]); p.put(chute.outline(), 0, 0);
    const bin = pix(96, 100); plank(bin, 27, 71, 42, 25, WOOD, false, 6); bin.box(25, 68, 46, 4, WOOD[4]).box(25, 71, 46, 1, WOOD[0]).blobs([[48, 68, 19, 6]], ['#b07c33', '#d9a63e', '#f0c65a', '#fbe08c']).box(29, 64, 7, 3, '#d2574f').box(58, 65, 6, 2, '#e0a636').box(45, 63, 6, 3, '#378ab0').box(27, 71, 3, 25, WOOD[1]).box(66, 71, 3, 25, WOOD[1]);
    return p.put(bin.outline(), 0, 0).canvas();
  };
  const wheel = turn => { const p = pix(46, 46), c = 22.5; for (let y = 0; y < 46; y++) for (let x = 0; x < 46; x++) { const d = Math.hypot(x - c, y - c); if (d < 20 && d > 16.5) p.dot(x, y, y < c ? WOOD[3] : WOOD[1]); else if (d < 4) p.dot(x, y, STONE[1]); } for (let i = 0; i < 8; i++) { const a = (i + turn / 4) * Math.PI / 4; p.line(c, c, c + Math.cos(a) * 17, c + Math.sin(a) * 17, WOOD[2], 2).box(c + Math.cos(a) * 19 - 2, c + Math.sin(a) * 19 - 2, 5, 5, i % 2 ? WOOD[4] : '#8cc8dc'); } return p.oval(c, c, 2.5, 2.5, GOLD[3]).outline().canvas(); };
  const greenhouse = () => { // where the seedlings start
    const p = pix(76, 78), G = ['#5b9a94', '#86bdb2', '#b0d9cb', '#dcf2e6'], F = '#f6e6c4';
    for (let y = 0; y < 30; y++) { const w = 8 + y; for (let x = -w; x <= w; x++) p.dot(38 + x, 5 + y, Math.abs(x) > w - 2 ? F : (x + 60) % 12 === 0 ? F : (x + y) % 23 < 5 ? G[3] : x < 0 ? G[2] : G[1]); }
    p.box(1, 34, 74, 3, F).box(2, 37, 72, 32, G[1]).box(2, 69, 72, 7, WOOD[2]).box(2, 69, 72, 1, WOOD[4]);
    for (let i = 0; i < 9; i++) { if (i > 2 && i < 6) continue; const x = 7 + i * 7.5; p.box(x, 56, 1, 8, LEAF[1]).oval(x - 2, 56, 2, 1.6, LEAF[3]).oval(x + 2, 54, 2, 1.6, LEAF[4]).box(x - 3, 64, 7, 5, '#b65d38').box(x - 3, 64, 7, 1, '#f0a274'); }
    for (const x of [2, 13, 25, 49, 61, 72]) p.box(x, 37, 2, 32, F); p.box(2, 49, 72, 1, F).line(16, 47, 22, 39, G[3]).line(54, 47, 59, 39, G[3]);
    p.box(28, 42, 20, 34, LINE).box(29, 43, 18, 33, F).box(31, 45, 14, 22, G[2]).line(33, 62, 42, 48, G[3]).box(31, 69, 14, 5, WOOD[3]).box(43, 60, 2, 3, GOLD[2]).box(30, 1, 17, 4, F).blobs([[8, 26, 5, 4], [68, 26, 5, 4]].slice(0, 0), LEAF);
    return p.outline().canvas();
  };

  // ---- Hotbar pictures, 16 by 16
  const small = draw => { const p = pix(16, 16); draw(p); return p.outline(); };
  // Company logos are the one thing here not made of dots. Each is drawn as smooth shapes on a tile 100 wide.
  const shape = (g, d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); }, tile = (g, c) => { g.beginPath(); g.rect(0, 0, 100, 100); g.clip(); g.fillStyle = c; g.fill(); };
  const logos = {
    harvey: g => { tile(g, '#0f0d0a'); g.translate(0, -.2); g.scale(100 / 128, 100 / 128); shape(g, 'M25 29H61L50 41V58H78V41L67 29H103L92 41V87L103 99H67L78 87V71H50V87L61 99H25L36 87V41Z', '#fafaf9'); },
    merge: g => { tile(g, '#fbf8f0'); g.strokeStyle = '#1f2226'; g.lineWidth = 13; g.lineJoin = 'round'; g.stroke(new Path2D('M20 25H29C45 25 45 50 61 50H82')); g.stroke(new Path2D('M20 75H29C45 75 45 50 61 50H82')); },
    airtable: g => { tile(g, '#ffffff'); g.translate(14, 20); g.scale(72 / 256, 72 / 256); for (const [d, c] of [['M114.26,2.7 L18.86,42.18 C13.56,44.37 13.61,51.91 18.95,54.02 L114.75,92.01 C123.16,95.35 132.54,95.35 140.95,92.01 L236.75,54.02 C242.09,51.91 242.15,44.37 236.84,42.18 L141.44,2.7 C132.74,-0.9 122.96,-0.9 114.26,2.7', '#FFBF00'], ['M136.35,112.76 L136.35,207.66 C136.35,212.17 140.9,215.26 145.1,213.6 L251.84,172.17 C254.28,171.2 255.88,168.85 255.88,166.22 L255.88,71.32 C255.88,66.81 251.33,63.72 247.13,65.38 L140.38,106.82 C137.95,107.78 136.35,110.14 136.35,112.76', '#26B5F8'], ['M111.42,117.65 L79.74,132.95 L76.53,134.5 L9.65,166.55 C5.41,168.59 0,165.5 0,160.79 L0,71.72 C0,70.02 0.87,68.55 2.05,67.44 C2.53,66.95 3.09,66.54 3.66,66.23 C5.26,65.27 7.54,65.01 9.48,65.78 L110.89,105.96 C116.05,108 116.45,115.23 111.42,117.65', '#ED3049']]) shape(g, d, c); shape(g, 'M111.42 117.65L79.74 132.95 2.05 67.44C2.53 66.95 3.09 66.54 3.66 66.23 5.26 65.27 7.54 65.01 9.48 65.78L110.89 105.96C116.05 108 116.45 115.23 111.42 117.65', 'rgba(0,0,0,.25)'); },
    aws: g => { tile(g, '#ffffff'); g.translate(12, 13); g.scale(76 / 24, 76 / 24); shape(g, 'M6.763 11.212c0 .296.032.535.088.71.064.176.144.368.256.576.04.063.056.127.056.183 0 .08-.048.16-.152.24l-.503.335a.383.383 0 01-.208.072c-.08 0-.16-.04-.239-.112a2.47 2.47 0 01-.287-.375 6.18 6.18 0 01-.248-.471c-.622.734-1.405 1.101-2.347 1.101-.67 0-1.205-.191-1.596-.574-.39-.384-.59-.894-.59-1.533 0-.678.24-1.23.726-1.644.487-.415 1.133-.623 1.955-.623.272 0 .551.024.846.064.296.04.6.104.918.176v-.583c0-.607-.127-1.03-.375-1.277-.255-.248-.686-.367-1.3-.367-.28 0-.568.031-.863.103-.295.072-.583.16-.862.272a2.4 2.4 0 01-.28.104.488.488 0 01-.127.023c-.112 0-.168-.08-.168-.247v-.391c0-.128.016-.224.056-.28a.597.597 0 01.224-.167 4.577 4.577 0 011.005-.36 4.84 4.84 0 011.246-.151c.95 0 1.644.216 2.091.647.44.43.662 1.085.662 1.963v2.586h.016zm-3.24 1.214c.263 0 .534-.048.822-.144a1.78 1.78 0 00.758-.51 1.27 1.27 0 00.272-.512c.047-.191.08-.423.08-.694v-.335a6.66 6.66 0 00-.735-.136 6.02 6.02 0 00-.75-.048c-.535 0-.926.104-1.19.32-.263.215-.39.518-.39.917 0 .375.095.655.295.846.191.2.47.296.838.296zm6.41.862c-.144 0-.24-.024-.304-.08-.064-.048-.12-.16-.168-.311L7.586 6.726a1.398 1.398 0 01-.072-.32c0-.128.064-.2.191-.2h.783c.151 0 .255.025.31.08.065.048.113.16.16.312l1.342 5.284 1.245-5.284c.04-.16.088-.264.151-.312a.549.549 0 01.32-.08h.638c.152 0 .256.025.32.08.063.048.12.16.151.312l1.261 5.348 1.381-5.348c.048-.16.104-.264.16-.312a.52.52 0 01.311-.08h.743c.127 0 .2.065.2.2 0 .04-.009.08-.017.128a1.137 1.137 0 01-.056.2l-1.923 6.17c-.048.16-.104.263-.168.311a.51.51 0 01-.303.08h-.687c-.15 0-.255-.024-.32-.08-.063-.056-.119-.16-.15-.32L12.32 7.747l-1.23 5.14c-.04.16-.087.264-.15.32-.065.056-.177.08-.32.08l-.686.001zm10.256.215c-.415 0-.83-.048-1.229-.143-.399-.096-.71-.2-.918-.32-.128-.071-.215-.151-.247-.223a.563.563 0 01-.048-.224v-.407c0-.167.064-.247.183-.247.048 0 .096.008.144.024.048.016.12.048.2.08.271.12.566.215.878.279.32.064.63.096.95.096.502 0 .894-.088 1.165-.264a.86.86 0 00.415-.758.777.777 0 00-.215-.559c-.144-.151-.416-.287-.807-.415l-1.157-.36c-.583-.183-1.014-.454-1.277-.813a1.902 1.902 0 01-.4-1.158c0-.335.073-.63.216-.886.144-.255.335-.479.575-.654.24-.184.51-.32.83-.415.32-.096.655-.136 1.006-.136.175 0 .36.008.535.032.183.024.35.056.518.088.16.04.312.08.455.127.144.048.256.096.336.144a.69.69 0 01.24.2.43.43 0 01.071.263v.375c0 .168-.064.256-.184.256a.83.83 0 01-.303-.096 3.652 3.652 0 00-1.532-.311c-.455 0-.815.071-1.062.223-.248.152-.375.383-.375.71 0 .224.08.416.24.567.16.152.454.304.877.44l1.134.358c.574.184.99.44 1.237.767.247.327.367.702.367 1.117 0 .343-.072.655-.207.926a2.157 2.157 0 01-.583.703c-.248.2-.543.343-.886.447-.36.111-.734.167-1.142.167z', '#232f3e'); shape(g, 'M.378 15.475c3.384 1.963 7.56 3.153 11.877 3.153 2.914 0 6.114-.607 9.06-1.852.44-.2.814.287.383.607-2.626 1.94-6.442 2.969-9.722 2.969-4.598 0-8.74-1.7-11.87-4.526-.247-.223-.024-.527.272-.351zm23.531-.2c.287.36-.08 2.826-1.485 4.007-.215.184-.423.088-.327-.151l.175-.439c.343-.88.802-2.198.52-2.555-.336-.43-2.22-.207-3.074-.103-.255.032-.295-.192-.063-.36 1.5-1.053 3.967-.75 4.254-.399z', '#ff9900'); },
    cambly: g => { tile(g, '#ffc72c'); shape(g, 'M9 48C9 34 18 26 30 26 46 26 55 38 59 56 62 72 61 88 56 100H8C16 86 13 70 9 48Z', '#ee4d2e'); g.beginPath(); g.arc(28, 88, 23, 0, 7); g.fillStyle = '#c92a22'; g.fill(); shape(g, 'M35 41C36 32 42 28 49 24 57 18 63 12 72 12 80 12 85 18 86 27 86 29 85 30 83 31L58 41C53 43 54 50 47 51 38 52 35 48 35 41Z', '#474747'); g.beginPath(); g.arc(25, 43, 7.5, 0, 7); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#474747'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.arc(25, 45, 3.6, Math.PI, 0); g.stroke(); },
  };
  const icons = {
    article: small(p => p.box(2, 1, 12, 14, '#fff6dd').box(4, 3, 3, 3, '#12100d').box(8, 3, 4, 1, '#3d2a24').box(8, 5, 3, 1, '#3d2a24').box(4, 7, 8, 3, '#62815a').box(4, 11, 8, 1, '#b59a78').box(4, 13, 6, 1, '#b59a78')),
    interns: small(p => p.line(4, 1, 7, 5, '#4d6b4b', 2).line(11, 1, 8, 5, '#4d6b4b', 2).box(3, 5, 10, 10, '#fff6dd').box(3, 5, 10, 2, '#4d6b4b').box(5, 9, 3, 4, '#e0a982').box(9, 9, 3, 1, '#b59a78').box(9, 11, 2, 1, '#b59a78')),
    treat: small(p => p.oval(9, 8, 5, 3, '#e6955a').box(6, 6, 5, 1, '#f8c48c').rows(1, 5, ['a..', 'aa.', 'aaa', 'aaa', 'aa.', 'a..'], { a: '#c96f33' }).dot(11, 7, LINE)),
    about: small(p => p.box(2, 3, 12, 7, WOOD[3]).box(2, 3, 12, 1, WOOD[4]).box(7, 10, 2, 5, WOOD[1]).box(4, 5, 8, 1, WOOD[0]).box(4, 7, 6, 1, WOOD[0])),
    school: small(p => p.rows(1, 3, ['......aa......', '....aabbaa....', '..aabbbbbbaa..', 'aabbbbbbbbbbaa', '..aabbbbbbaa.y', '..caaabbaaac.y', '..cccaaaaccc.y', '...cccccccc..y', '....cccccc...Y'], { a: '#35557c', b: '#4c78a4', c: '#2b4060', y: GOLD[3], Y: GOLD[2] })),
    silo: small(p => p.box(2, 5, 3, 7, '#c4524a').box(7, 3, 3, 8, '#378ab0').box(12, 5, 3, 7, '#e0a636').box(2, 5, 1, 7, '#e07c68').box(7, 3, 1, 8, '#7ab8d0').box(12, 5, 1, 7, '#f8d470').box(4, 11, 9, 4, WOOD[3]).box(4, 11, 9, 1, WOOD[4])),
    mill: small(p => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7); if (d < 6.4 && d > 4.4) p.dot(x, y, WOOD[3]); } p.line(7, 2, 7, 12, WOOD[2], 2).line(2, 6, 12, 6, WOOD[2], 2).box(7, 6, 2, 2, GOLD[3]).box(1, 13, 14, 2, '#5f9fc0').box(3, 13, 4, 1, '#cfeaf2'); }),
    pandemic: small(p => p.oval(8, 4, 2.6, 2.6, '#d2574f').rows(3, 7, ['..aaaaaa..', '.aaaaaaaa.', '...aaaa...', '..aaaaaa..', '.aaaaaaaa.', '.aaaaaaaa.', 'bbbbbbbbbb'], { a: '#d2574f', b: '#a83f3b' }).dot(7, 3, '#f7b7a8')),
    money: small(p => p.oval(8, 8, 6, 6, GOLD[2]).oval(7.5, 7.5, 5, 5, GOLD[3]).rows(5, 4, ['..a..', '.aaaa', 'a.a..', '.aaa.', '..a.a', 'aaaa.', '..a..'], { a: GOLD[0] }).box(4, 4, 2, 1, GOLD[4])),
    website: small(p => p.box(2, 3, 12, 10, '#3f74a8').box(2, 3, 12, 1, '#7aa9d0').rows(4, 5, ['aaaaaaaa', 'a..a...a', 'a..a...a', 'aaaa.aaa', 'a......a', 'aaaaaaaa'], { a: '#cfe6f2' }).box(1, 2, 2, 12, '#6f9cc4')),
    art: small(p => p.oval(8, 8, 6, 5, '#d9ab70').oval(10, 10, 1.6, 1.4, LINE).box(4, 6, 2, 2, '#d2574f').box(7, 4, 2, 2, GOLD[3]).box(11, 5, 2, 2, '#378ab0').box(4, 9, 2, 2, '#66a84c')),
    game: small(p => p.rows(1, 5, ['..aaaa....aaaa..', '.aabaaaaaaaacaa.', 'aabbbaaaaaacacca', 'aaabaaaaaaaacaaa', 'aaaaaaddddaaaaaa', 'aaaa........aaaa', '.aa..........aa.'].map(r => r.slice(0, 14)), { a: '#8c86a0', b: '#3f3a50', c: '#d2574f', d: '#6d6883' })),
    resume: small(p => p.box(3, 2, 10, 12, '#fff6dd').box(3, 13, 10, 1, '#dcc08e').box(5, 4, 5, 1, '#9a4a17').box(5, 6, 6, 1, '#b59a78').box(5, 8, 6, 1, '#b59a78').box(5, 10, 4, 1, '#b59a78').oval(11, 12, 1.8, 1.8, '#d2574f')),
    contact: small(p => p.box(1, 4, 14, 9, '#fff6dd').line(1, 4, 7, 9, '#c9a878').line(14, 4, 8, 9, '#c9a878').box(1, 12, 14, 1, '#dcc08e').box(7, 8, 2, 2, '#d2574f')),
    thoughts: small(p => p.box(2, 2, 10, 12, '#4d6b4b').box(4, 2, 8, 12, '#fff6dd').box(6, 5, 5, 1, '#b59a78').box(6, 7, 4, 1, '#b59a78').box(6, 9, 5, 1, '#b59a78').line(9, 12, 14, 7, GOLD[2], 2).box(8, 13, 1, 1, LINE)),
    movies: small(p => p.box(1, 6, 14, 8, '#4a4155').box(3, 8, 10, 1, '#fff6dd').box(3, 11, 6, 1, '#b1afb8').rows(1, 2, ['aabbaabbaabbaa', 'abbaabbaabbaab', 'bbaabbaabbaabb'], { a: '#fff6dd', b: '#4a4155' })),
    games: small(p => p.box(7, 4, 2, 7, '#8c86a0').oval(8, 3, 2.6, 2.6, '#d2574f').box(7, 1, 1, 1, '#f0a0a0').box(2, 10, 12, 4, '#4a4155').box(2, 10, 12, 1, '#8c86a0').box(11, 9, 2, 1, '#f6cf5a')),
    eats: small(p => p.box(2, 8, 12, 2, '#b8453f').box(3, 10, 10, 3, '#a03a35').box(5, 13, 6, 1, '#7c2c33').box(3, 6, 10, 2, '#f6cf5a').box(4, 5, 2, 1, '#f6cf5a').box(8, 5, 3, 1, '#7da068').line(9, 5, 12, 1, WOOD[3]).line(11, 6, 14, 2, WOOD[3])),
    random: small(p => p.box(2, 4, 4, 10, '#d2574f').box(6, 3, 3, 11, '#378ab0').box(9, 5, 4, 9, '#66a84c').box(3, 6, 2, 1, GOLD[3]).box(7, 5, 1, 2, '#ffffff').box(10, 7, 2, 1, GOLD[4])),
  };

  // ---- Outdoor things
  const post = (icon, flip) => { const p = pix(22, 30); p.box(9, 14, 4, 15, WOOD[1]).box(9, 14, 1, 15, WOOD[3]); const b = pix(22, 20); plank(b, 1, 1, 20, 17, WOOD, false, 6); b.outline(); if (icon) b.put(icon, 3, 1); return p.outline().put(b, 0, 0, flip).canvas(); };
  const things = {
    mailbox: () => { const p = pix(20, 32); p.box(8, 16, 4, 15, WOOD[1]).box(8, 16, 1, 15, WOOD[3]).blobs([[10, 9, 8, 7]], ['#33596e', '#3f7086', '#5490a4', '#7ab2be', '#b4dcdc']).box(3, 10, 15, 7, '#5490a4').box(3, 16, 15, 1, '#33596e').box(6, 9, 8, 4, '#fff6dd').box(6, 12, 8, 1, '#dcc08e').line(6, 9, 9, 11, '#c9a878').line(13, 9, 10, 11, '#c9a878').box(17, 4, 2, 7, '#d2574f').box(15, 4, 3, 3, '#d2574f'); return p.outline().canvas(); },
    bear: () => { const p = pix(40, 58), G = GOLD; // Berkeley's mascot, in gold on a stone block
      p.box(4, 44, 32, 13, STONE[2]).box(4, 44, 32, 2, STONE[4]).box(2, 53, 36, 4, STONE[1]).box(2, 53, 36, 1, STONE[3]).box(12, 48, 16, 4, GOLD[2]).box(12, 48, 16, 1, GOLD[4]);
      p.blobs([[13, 39, 5, 6], [27, 39, 5, 6], [20, 30, 11, 13], [9, 27, 4, 8], [31, 27, 4, 8], [12, 6, 4, 4], [28, 6, 4, 4], [20, 13, 10.5, 9.5], [20, 17, 5, 4]], G, .12);
      p.box(19, 14, 3, 2, G[0]).box(15, 11, 2, 2, G[0]).box(24, 11, 2, 2, G[0]).box(20, 17, 1, 2, G[0]); return p.outline().canvas(); },
    boardgame: () => { const p = pix(56, 42); // a picnic table with a map, cubes and pawns on it
      p.box(3, 32, 5, 9, WOOD[1]).box(48, 32, 5, 9, WOOD[1]).box(0, 27, 0, 0, WOOD[0]); plank(p, 1, 8, 54, 25, WOOD, false, 6); p.box(1, 32, 54, 3, WOOD[1]);
      p.box(9, 10, 38, 20, LINE).box(10, 11, 36, 18, '#3f6f96').blobs([[17, 17, 5, 3.5], [20, 24, 2.5, 3.5], [30, 16, 5, 3], [31, 23, 3.5, 4], [39, 18, 5, 4.5], [41, 26, 2.5, 1.6]], ['#5e8a55', '#78a563', '#9cc077']);
      p.line(17, 17, 30, 16, '#f7cf5f').line(30, 16, 39, 18, '#f7cf5f').line(30, 16, 31, 23, '#f7cf5f').line(17, 17, 20, 24, '#f7cf5f');
      for (const [x, y, c] of [[15, 15, '#378ab0'], [18, 18, '#378ab0'], [29, 14, '#f7cf5f'], [32, 24, '#3f2a2c'], [38, 17, '#d2574f'], [41, 19, '#d2574f'], [40, 15, '#d2574f']]) p.box(x, y, 2, 2, c);
      for (const [x, c] of [[24, '#e88f3c'], [35, '#ffffff']]) p.box(x, 19, 3, 4, c).box(x + 1, 17, 1, 2, c).box(x, 23, 3, 1, LINE);
      p.box(2, 14, 5, 7, '#fff6dd').box(3, 16, 3, 2, '#d2574f').box(49, 18, 5, 7, '#8fae4d').box(50, 20, 3, 2, '#fff6dd'); return p.outline().canvas(); },
    moneytree: () => { const base = tree(SEASONS.spring.leaf, 77, .82), g = base.getContext('2d'), coin = Art.things.coin(); for (const [x, y] of [[10, 24], [19, 14], [31, 10], [40, 19], [34, 29], [18, 33], [26, 21], [40, 33], [28, 40]]) g.drawImage(coin, x, y); return base; },
    coin: () => { const c = pix(12, 12); c.oval(5.5, 5.5, 4.4, 4.4, GOLD[2]).oval(5, 5, 3.6, 3.6, GOLD[3]).box(5, 3, 1, 6, GOLD[1]).box(4, 4, 3, 1, GOLD[1]).box(4, 7, 3, 1, GOLD[1]).box(3, 3, 1, 2, GOLD[4]).dot(4, 2, GOLD[4]); return c.outline().canvas(); },
    workbench: () => { const p = pix(46, 40); // plans for a small website, half built
      p.box(4, 26, 4, 13, WOOD[1]).box(38, 26, 4, 13, WOOD[1]).box(4, 33, 38, 2, WOOD[0]); plank(p, 1, 14, 44, 13, WOOD, false, 5); p.box(1, 26, 44, 3, WOOD[1]);
      p.box(8, 15, 20, 10, '#3f74a8').box(8, 15, 20, 1, '#7aa9d0').rows(10, 17, ['aaaaaaaaaaaaaaaa', 'a....a.........a', 'a....a..aaaaaa.a', 'a....a.........a', 'a....a..aaa....a', 'aaaaaaaaaaaaaaaa'], { a: '#cfe6f2' }).box(6, 14, 3, 12, '#6f9cc4');
      p.line(33, 23, 40, 16, WOOD[4], 2).box(37, 13, 6, 4, STONE[2]).box(37, 13, 6, 1, STONE[4]).box(31, 20, 2, 5, '#d2574f').box(12, 3, 2, 11, WOOD[3]).box(12, 3, 18, 2, WOOD[3]).box(28, 3, 2, 11, WOOD[2]).box(14, 5, 14, 9, '#fff6dd').box(16, 7, 6, 1, '#9a4a17').box(16, 9, 10, 1, '#c9b48c').box(16, 11, 8, 1, '#c9b48c'); return p.outline().canvas(); },
    easel: () => { const p = pix(32, 46); p.line(8, 45, 14, 4, WOOD[2], 2).line(23, 45, 17, 4, WOOD[1], 2).line(15, 40, 15, 4, WOOD[1], 2).box(4, 30, 24, 3, WOOD[3]).box(4, 32, 24, 1, WOOD[1]).box(4, 7, 24, 23, WOOD[4]).box(6, 9, 20, 19, '#f4b183').box(6, 9, 20, 5, '#d98a86').box(6, 14, 20, 3, '#eda28a').oval(18, 17, 3, 3, '#fff0a6').line(8, 23, 13, 18, '#6c7aa0', 2).box(8, 21, 10, 3, '#6c7aa0').box(10, 19, 6, 3, '#7f92b4').box(16, 22, 9, 2, '#5a5a86').box(6, 24, 20, 4, '#5f8f8a').box(9, 25, 6, 1, '#b7d8c4').box(17, 26, 7, 1, '#b7d8c4'); return p.outline().canvas(); },
    mine: () => { const p = pix(48, 46); // boarded up, because the game is not finished
      p.blobs([[24, 24, 23, 23]], ['#4d3a3e', '#6b5252', '#87696a']).box(1, 24, 46, 22, '#6b5252').oval(24, 24, 16, 17, '#1d1420').box(8, 24, 33, 22, '#1d1420').oval(24, 28, 11, 12, '#120b16');
      p.box(6, 12, 5, 34, WOOD[2]).box(6, 12, 1, 34, WOOD[4]).box(10, 12, 1, 34, WOOD[0]).box(38, 12, 5, 34, WOOD[2]).box(38, 12, 1, 34, WOOD[4]).box(42, 12, 1, 34, WOOD[0]).box(3, 8, 43, 6, WOOD[3]).box(3, 8, 43, 1, WOOD[4]).box(3, 13, 43, 1, WOOD[0]);
      const b = pix(48, 46); b.line(8, 22, 38, 34, WOOD[3], 4).line(8, 25, 38, 37, WOOD[1], 1); p.put(b.outline(), 0, 0); const d = pix(48, 46); d.line(8, 36, 38, 23, WOOD[4], 4).line(8, 39, 38, 26, WOOD[1], 1); p.put(d.outline(), 0, 0);
      p.dot(10, 24, STONE[4]).dot(38, 36, STONE[4]).dot(10, 37, STONE[1]).dot(39, 25, STONE[1]); p.box(17, 3, 14, 11, GOLD[3]).box(17, 3, 14, 1, GOLD[4]).box(23, 5, 2, 5, LINE).box(23, 11, 2, 2, LINE); return p.outline().canvas(); },
    lamp: () => { const p = pix(14, 44); p.box(6, 12, 3, 31, '#4b4458').box(6, 12, 1, 31, '#726a80').box(4, 40, 7, 3, '#4b4458').box(3, 3, 8, 9, '#ffe08a').box(5, 4, 3, 6, '#fff8d8').box(2, 1, 10, 2, '#4b4458').box(2, 11, 10, 2, '#4b4458'); return p.outline().canvas(); },
    fence: () => { const p = pix(18, 18); p.box(1, 5, 16, 3, WOOD[3]).box(1, 7, 16, 1, WOOD[1]).box(1, 11, 16, 3, WOOD[3]).box(1, 13, 16, 1, WOOD[1]).box(6, 1, 5, 16, WOOD[3]).box(6, 1, 1, 16, WOOD[4]).box(10, 1, 1, 16, WOOD[1]).box(6, 1, 5, 1, WOOD[4]); return p.outline().canvas(); },
    rock: () => { const p = pix(20, 16); return p.blobs([[7, 9, 6, 5.5], [13, 10, 5.5, 4.5]], STONE, .15).outline().canvas(); },
    stump: () => { const p = pix(22, 18); return p.box(3, 7, 16, 9, WOOD[1]).box(4, 7, 3, 9, WOOD[2]).oval(11, 7, 8, 4.5, WOOD[4]).oval(11, 7, 5, 2.6, WOOD[3]).oval(11, 7, 2.4, 1.2, WOOD[2]).outline().canvas(); },
    barrel: () => { const p = pix(18, 24); plank(p, 2, 4, 14, 19, WOOD, true, 4); return p.box(1, 8, 16, 2, STONE[1]).box(1, 17, 16, 2, STONE[1]).oval(9, 4, 7, 3, WOOD[0]).oval(9, 4, 5, 2, '#5b93ae').outline().canvas(); },
    hay: () => { const p = pix(28, 22); p.box(1, 4, 26, 17, GOLD[2]).box(1, 4, 26, 6, GOLD[3]); for (let i = 0; i < 60; i++) p.box(1 + hash(i, 1) * 23, 4 + hash(i, 2) * 16, 3, 1, hash(i, 3) > .5 ? GOLD[4] : GOLD[1]); return p.box(7, 4, 2, 17, '#a8603a').box(19, 4, 2, 17, '#a8603a').outline().canvas(); },
    frame: () => { const p = pix(56, 34); // a glass box for young plants
      p.box(1, 8, 54, 25, WOOD[1]).box(1, 28, 54, 5, WOOD[2]).box(1, 28, 54, 1, WOOD[4]).box(4, 10, 48, 18, '#5b3a2c'); for (let i = 0; i < 6; i++) { const x = 8 + i * 8; p.box(x, 20, 1, 5, LEAF[2]).box(x - 2, 18, 2, 2, LEAF[3]).box(x + 1, 17, 2, 2, LEAF[4]); if (i % 2) p.box(x, 13, 1, 3, LEAF[2]).box(x - 1, 12, 3, 1, LEAF[4]); }
      p.box(27, 8, 2, 20, WOOD[3]).box(1, 7, 54, 2, WOOD[4]); for (const x of [8, 34]) p.line(x, 26, x + 13, 11, '#cfe6e4').line(x + 4, 26, x + 17, 11, '#cfe6e4'); return p.outline().canvas(); },
    net: () => { const p = pix(100, 46); p.box(1, 2, 3, 43, WOOD[3]).box(3, 2, 1, 43, WOOD[1]).box(96, 2, 3, 43, WOOD[3]).box(98, 2, 1, 43, WOOD[1]).box(4, 5, 92, 3, '#fff6dd').box(4, 24, 92, 2, '#fff6dd'); for (let x = 8; x < 96; x += 5) p.box(x, 8, 1, 16, '#d9c8ab'); for (let y = 12; y < 24; y += 5) p.box(4, y, 92, 1, '#d9c8ab'); return p.canvas(); },
    ball: () => { const p = pix(13, 13); p.oval(6, 6, 5, 5, '#fffaf0'); p.line(2, 4, 9, 2, '#378ab0', 2).line(3, 9, 10, 8, '#f0b944', 2).line(6, 2, 8, 10, '#c9d3d8'); return p.outline().canvas(); },
    dock: () => { const p = pix(66, 24); plank(p, 1, 2, 64, 16, WOOD, true, 7); return p.box(6, 18, 4, 5, WOOD[0]).box(32, 18, 4, 5, WOOD[0]).box(56, 18, 4, 5, WOOD[0]).box(1, 17, 64, 2, WOOD[1]).outline().canvas(); },
    lily: () => { const p = pix(16, 10); return p.oval(7, 5, 6, 3.5, LEAF[3]).oval(7, 4, 4, 2, LEAF[4]).line(7, 5, 12, 2, '#3f7ba0').box(5, 3, 3, 2, '#f3bfcb').canvas(); },
    holds: () => { const p = pix(52, 46); const c = ['#d2574f', '#f7cf5f', '#378ab0', '#66a84c', '#e98aa5']; [[8, 40], [20, 36], [12, 28], [27, 27], [38, 34], [19, 18], [33, 17], [43, 22], [26, 8], [40, 8], [10, 10]].forEach(([x, y], i) => p.oval(x, y, 2.6, 2, c[i % 5]).dot(x - 1, y - 1, '#ffffff')); return p.outline().canvas(); },
    board: () => { const p = pix(44, 40); p.box(4, 8, 4, 31, WOOD[2]).box(36, 8, 4, 31, WOOD[1]); plank(p, 2, 7, 40, 22, WOOD, false, 6); p.box(5, 10, 34, 16, '#c9995c').box(8, 11, 11, 14, '#fff6dd').box(10, 13, 5, 1, '#9a4a17').box(10, 15, 7, 1, '#b59a78').box(10, 17, 7, 1, '#b59a78').box(10, 19, 6, 1, '#b59a78').box(23, 12, 7, 6, '#f7cf5f').box(32, 14, 6, 8, '#b4dcdc').box(24, 20, 6, 5, '#f3bfcb').dot(13, 11, '#d2574f'); for (let j = 0; j < 6; j++) p.box(0 + (5 - j) / 2, 2 + j, 44 - (5 - j), 1, j === 5 ? ROOFS.clay[0] : ROOFS.clay[2 + j % 2]); return p.outline().canvas(); },
    postbox: () => { const p = pix(22, 36), R = ['#7c2c33', '#a33c3b', '#c4524a', '#dc7564']; return p.box(3, 6, 16, 26, R[2]).box(3, 6, 3, 26, R[3]).box(16, 6, 3, 26, R[1]).oval(11, 6, 8.5, 5, R[3]).box(2, 31, 18, 4, R[0]).box(6, 11, 10, 3, LINE).box(6, 17, 10, 8, '#fff6dd').line(6, 17, 10, 21, '#c9a878').line(15, 17, 11, 21, '#c9a878').outline().canvas(); },
    well: () => { const p = pix(44, 50); p.box(6, 6, 4, 32, WOOD[2]).box(34, 6, 4, 32, WOOD[1]).blobs([[22, 38, 19, 11]], STONE, .3).oval(22, 34, 14, 6, '#2c3f5e').oval(22, 36, 11, 3, '#4c78a4'); for (let j = 0; j < 14; j++) p.box(1 + (13 - j) * .7, 1 + j, 42 - (13 - j) * 1.4, 1, j % 5 === 4 ? ROOFS.slate[0] : ROOFS.slate[2 + (j % 5 ? 0 : 1)]); return p.box(21, 15, 1, 14, '#e6c48d').box(18, 27, 7, 6, WOOD[2]).outline().canvas(); },
    stall: (cloth, goods) => { const p = pix(60, 58); p.box(4, 14, 3, 43, WOOD[2]).box(53, 14, 3, 43, WOOD[1]).box(4, 20, 52, 18, '#4a2f30'); plank(p, 2, 38, 56, 17, WOOD, true, 6); p.box(1, 35, 58, 4, WOOD[4]).box(1, 38, 58, 1, WOOD[0]);
      for (let x = 0; x < 58; x++) { const c = Math.floor(x / 7) % 2, drop = 17 + Math.round(Math.sin((x % 7) / 6 * Math.PI) * 3); for (let y = 2; y < drop; y++) p.dot(1 + x + (y < 6 ? 0 : 0), y, c ? (y > 12 ? '#dcc5a0' : '#fff3da') : (y > 12 ? cloth[0] : cloth[1])); }
      p.box(1, 1, 58, 2, WOOD[3]).outline(); return p.put(goods, 22, 21).canvas(); },
    lantern: () => { const p = pix(9, 12); return p.blobs([[4, 6, 3.4, 4]], ['#d9632f', '#f08c3c', '#ffc863', '#fff0ae']).box(3, 1, 3, 1, LINE).box(3, 10, 3, 1, LINE).outline('#6b3a30').canvas(); },
    chicken: step => { const p = pix(16, 16); return p.blobs([[7, 9, 5, 4], [11, 6, 2.6, 3]], ['#d4c3b4', '#efe3d3', '#fffaf0']).line(2, 5, 4, 8, '#fffaf0', 2).dot(12, 5, LINE).box(13, 6, 2, 1, '#f0a53c').box(10, 2, 3, 1, '#d2574f').dot(13, 8, '#d2574f').box(6 - step, 13, 1, 2, '#f0a53c').box(8 + step, 13, 1, 2, '#f0a53c').outline().canvas(); },
  };

  // ---- Indoor things
  const FABRIC = ['#3f5a41', '#4d6b4b', '#62815a', '#87a378'];
  const indoors = {
    bed: () => { const p = pix(44, 58); plank(p, 1, 1, 42, 14, WOOD, true, 6); p.box(3, 10, 38, 44, '#fff6dd').box(6, 13, 14, 9, '#ffffff').box(24, 13, 14, 9, '#ffffff').box(6, 21, 14, 1, '#dcc9a4').box(24, 21, 14, 1, '#dcc9a4').box(3, 26, 38, 28, FABRIC[2]).box(3, 26, 38, 4, '#fff6dd'); for (let y = 32; y < 54; y += 6) for (let x = 3; x < 41; x += 8) p.box(x + (y % 12 ? 4 : 0), y, 3, 3, FABRIC[3]); return p.box(3, 52, 38, 2, FABRIC[1]).box(1, 53, 42, 4, WOOD[2]).box(1, 53, 42, 1, WOOD[4]).outline().canvas(); },
    desk: (top) => { const p = pix(52, 46); p.box(2, 26, 48, 18, WOOD[1]).box(4, 29, 12, 6, WOOD[3]).box(4, 37, 12, 6, WOOD[3]).box(36, 29, 12, 6, WOOD[3]).box(36, 37, 12, 6, WOOD[3]).box(18, 28, 16, 17, '#3d2430').box(9, 31, 2, 2, GOLD[3]).box(9, 39, 2, 2, GOLD[3]).box(41, 31, 2, 2, GOLD[3]).box(41, 39, 2, 2, GOLD[3]); plank(p, 1, 16, 50, 11, WOOD, false, 6); p.box(1, 26, 50, 2, WOOD[4]); top(p); return p.outline().canvas(); },
    typewriter: () => indoors.desk(p => { const t = pix(26, 24); t.box(8, 1, 11, 10, '#fff6dd').box(10, 3, 6, 1, '#9a4a17').box(10, 5, 7, 1, '#b59a78').box(10, 7, 5, 1, '#b59a78').box(3, 9, 21, 3, '#3a3f52').box(2, 12, 23, 6, '#4b7a72').box(2, 12, 23, 1, '#77a79a').box(1, 18, 25, 5, '#35594f'); for (let x = 3; x < 24; x += 3) t.box(x, 19, 2, 1, '#fff6dd').box(x + 1, 21, 2, 1, '#fff6dd'); p.put(t.outline(), 4, 1); p.box(35, 12, 11, 8, '#fff6dd').box(36, 14, 7, 1, '#b59a78').box(36, 16, 8, 1, '#b59a78').box(35, 19, 11, 2, '#dcc08e').oval(43, 18, 2, 2, '#d2574f'); }),
    papers: () => indoors.desk(p => { p.box(13, 8, 13, 15, '#fff6dd').box(15, 10, 7, 1, '#9a4a17').box(15, 12, 9, 1, '#b59a78').box(15, 14, 9, 1, '#b59a78').box(15, 16, 8, 1, '#b59a78').box(15, 18, 9, 1, '#b59a78').oval(23, 20, 2, 2, '#d2574f').box(13, 22, 13, 1, '#dcc08e'); p.box(36, 18, 8, 3, WOOD[0]).line(40, 17, 36, 6, WOOD[2]).box(32, 4, 11, 5, '#5b8a5a').box(32, 4, 11, 1, '#86b27a').box(33, 9, 9, 1, '#fff0a6').line(29, 20, 32, 13, '#378ab0'); }),
    switchboard: () => { const p = pix(46, 56); plank(p, 1, 1, 44, 53, WOOD, true, 8); p.box(5, 5, 36, 24, '#4a3540'); for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) p.box(8 + x * 6, 8 + y * 7, 3, 3, (x + y) % 4 ? GOLD[2] : '#7ddc9a'); p.box(5, 32, 36, 4, WOOD[4]); const wire = (x0, y0, x1, c) => { for (let i = 0; i <= 24; i++) { const k = i / 24; p.box(x0 + (x1 - x0) * k, y0 + (33 - y0) * k + Math.sin(k * Math.PI) * 6, 2, 2, c); } }; wire(9, 9, 22, '#d2574f'); wire(33, 16, 22, '#378ab0'); wire(20, 23, 22, '#f7cf5f'); return p.box(20, 31, 6, 4, '#3a3f52').box(6, 40, 34, 11, WOOD[1]).box(8, 42, 30, 7, WOOD[2]).box(22, 45, 3, 2, GOLD[3]).outline().canvas(); },
    sink: () => { const p = pix(60, 50); p.box(1, 22, 58, 27, '#8aa7a0').box(4, 27, 16, 20, '#a9c3b8').box(23, 27, 15, 20, '#a9c3b8').box(41, 27, 15, 20, '#a9c3b8').box(17, 36, 2, 3, GOLD[3]).box(25, 36, 2, 3, GOLD[3]).box(43, 36, 2, 3, GOLD[3]).box(1, 16, 58, 8, '#ecdcb8').box(1, 23, 58, 1, '#a8794f').box(15, 14, 30, 8, STONE[1]).box(17, 16, 26, 5, '#5f9fc0').box(19, 17, 9, 1, '#cfeaf2').box(33, 19, 7, 1, '#cfeaf2'); for (const [x, c] of [[20, 0], [29, 1], [38, 0]]) p.box(x, 3, 3, 10, STONE[2]).box(x, 3, 1, 10, STONE[4]).box(x, 12, 3, 6, '#a7dcec'); p.box(6, 3, 48, 3, STONE[2]).box(6, 3, 48, 1, STONE[4]).box(6, 3, 3, 13, STONE[2]).box(51, 3, 3, 13, STONE[2]).oval(29, 2, 2, 2, '#d2574f'); return p.outline().canvas(); },
    trunk: () => { const p = pix(38, 32); plank(p, 1, 13, 36, 17, WOOD, false, 6); p.blobs([[19, 12, 18, 9]], WOOD).box(1, 12, 36, 3, WOOD[1]).box(6, 4, 4, 26, STONE[1]).box(28, 4, 4, 26, STONE[1]).box(16, 11, 6, 7, GOLD[2]).box(18, 13, 2, 3, LINE).box(12, 21, 14, 6, '#fff6dd').box(14, 23, 10, 1, '#b59a78'); return p.outline().canvas(); },
    shelf: () => { const p = pix(50, 58); plank(p, 1, 1, 48, 56, WOOD, true, 8); const c = ['#c4524a', '#378ab0', '#66a84c', '#f0b944', '#855c86', '#e6c48d', '#4b7a72']; for (let s = 0; s < 3; s++) { const y = 5 + s * 17; p.box(4, y, 42, 14, '#432a30'); for (let x = 5, i = 0; x < 42; i++) { const w = 3 + Math.floor(hash(i, s) * 3), h = 8 + Math.floor(hash(s, i + 5) * 5); if (hash(i + 3, s + 9) > .14) p.box(x, y + 14 - h, w, h, c[Math.floor(hash(i, s + 20) * 7)]).box(x, y + 14 - h, 1, h, '#fff0ce').box(x + 1, y + 17 - h, w - 1, 1, GOLD[4]); x += w; } p.box(3, y + 14, 44, 2, WOOD[4]); } return p.outline().canvas(); },
    tv: () => { const p = pix(56, 48); plank(p, 1, 31, 54, 15, WOOD, false, 5); p.box(3, 35, 14, 9, '#432a30').box(20, 35, 15, 9, '#432a30').box(22, 38, 11, 4, '#8c86a0').box(23, 39, 3, 1, '#7ddc9a'); for (let i = 0; i < 6; i++) p.box(38 + (i % 2), 43 - i * 2 - 1, 13, 2, ['#c4524a', '#378ab0', '#f0b944', '#66a84c', '#855c86', '#e98aa5'][i]); p.box(8, 5, 34, 26, '#4a4155').box(8, 5, 34, 2, '#756b82').box(11, 9, 25, 18, '#2c3f5e').box(11, 21, 25, 6, '#4f8a4a').box(16, 18, 7, 3, '#c98a4b').box(26, 15, 6, 6, '#c98a4b').box(18, 13, 3, 5, '#f7cf5f').box(12, 11, 5, 2, '#a4c8dc').box(38, 10, 2, 2, '#d2574f').box(38, 14, 2, 2, GOLD[3]).line(20, 4, 15, 0, STONE[1]).line(28, 4, 33, 0, STONE[1]); return p.outline().canvas(); },
    fire: () => { const p = pix(56, 72); for (let y = 0; y < 70; y += 6) for (let x = 0; x < 54; x += 9) p.box(1 + x - (y / 6 % 2) * 3, 1 + y, 8, 5, STONE[1 + Math.floor(hash(x, y) * 3)]); p.box(0, 28, 56, 5, WOOD[3]).box(0, 28, 56, 1, WOOD[4]).box(0, 32, 56, 1, WOOD[0]).box(12, 40, 32, 31, '#241722').oval(28, 41, 16, 6, '#241722').box(15, 65, 26, 4, WOOD[0]).box(18, 62, 20, 4, WOOD[1]).box(8, 20, 5, 8, '#fff0a6').box(9, 18, 2, 2, '#f08c3c').box(42, 16, 7, 12, '#4b7a72').oval(45, 14, 5, 4, LEAF[3]); return p.outline().canvas(); },
    phone: () => { const p = pix(30, 42); p.box(4, 24, 3, 17, WOOD[1]).box(23, 24, 3, 17, WOOD[1]); plank(p, 1, 18, 28, 7, WOOD, false, 5); p.box(6, 9, 13, 9, '#b8453f').box(6, 9, 13, 1, '#dc7564').oval(12, 13, 3, 3, '#fff6dd').dot(12, 13, LINE).box(4, 5, 17, 3, '#8c3036').box(3, 5, 4, 5, '#8c3036').box(18, 5, 4, 5, '#8c3036').box(21, 13, 7, 6, '#fff6dd').line(21, 13, 24, 16, '#c9a878').line(27, 13, 25, 16, '#c9a878'); return p.outline().canvas(); },
    mirror: () => { const p = pix(30, 40); return p.oval(15, 19, 13, 18, GOLD[2]).oval(14, 18, 12, 17, GOLD[3]).oval(15, 19, 10, 15, '#8cc0cc').line(9, 24, 18, 9, '#e4f5f4', 2).line(14, 28, 21, 17, '#b8dde2').outline().canvas(); },
    diploma: () => { const p = pix(40, 34); return p.box(1, 1, 38, 32, GOLD[1]).box(1, 1, 38, 2, GOLD[3]).box(4, 4, 32, 26, '#2f4c74').box(7, 7, 26, 20, '#fff6dd').box(12, 10, 16, 1, '#35557c').box(10, 13, 20, 1, '#b59a78').box(12, 16, 16, 1, '#b59a78').blobs([[17, 20, 1.6, 1.6], [23, 20, 1.6, 1.6], [20, 23, 4, 3.4]], [GOLD[1], GOLD[2], GOLD[3]]).outline().canvas(); },
    safe: () => { const p = pix(36, 38); return p.box(1, 3, 34, 32, STONE[1]).box(1, 3, 34, 2, STONE[3]).box(4, 7, 28, 25, STONE[2]).box(4, 7, 28, 1, STONE[4]).oval(18, 19, 7, 7, STONE[0]).oval(18, 19, 5, 5, GOLD[2]).box(17, 14, 2, 11, GOLD[4]).box(13, 18, 11, 2, GOLD[4]).box(4, 34, 6, 3, STONE[0]).box(26, 34, 6, 3, STONE[0]).box(33, 11, 2, 5, STONE[0]).box(33, 24, 2, 5, STONE[0]).oval(8, 2, 3, 2, GOLD[3]).oval(13, 1, 3, 2, GOLD[2]).outline().canvas(); },
    table: () => things.boardgame(),
    plant: dug => { const p = pix(26, 38), T = ['#8d4530', '#b65d38', '#dc7f50', '#f0a274']; p.blobs([[8, 9, 6, 6], [18, 8, 6, 6], [13, 5, 5, 5], [6, 16, 5, 5], [20, 16, 5, 5], [13, 14, 7, 7]], LEAF, .4).box(5, 23, 17, 4, T[2]).box(5, 23, 17, 1, T[3]).box(7, 27, 13, 9, T[1]).box(8, 27, 3, 9, T[2]); if (dug) p.oval(4, 35, 4, 2.5, '#5a392c').oval(22, 35, 3.5, 2, '#5a392c'); return p.outline().canvas(); },
    crate: () => { const p = pix(30, 24), C = ['#a97238', '#bd8a4e', '#dcae74', '#efcb96']; return p.box(3, 5, 24, 6, '#7d5232').box(2, 11, 26, 12, C[2]).box(2, 11, 26, 1, C[3]).box(23, 11, 5, 12, C[1]).box(11, 11, 6, 4, '#f7cf5f').box(1, 7, 4, 5, C[3]).box(25, 7, 4, 5, C[1]).outline().canvas(); },
    rug: () => { const W = 156, H = 84, p = pix(W, H), R = ['#4a6547', '#5f7d57', '#efe2c0'], m = H / 2; p.box(4, 1, W - 8, H - 2, R[0]).box(6, 3, W - 12, H - 6, R[1]).box(10, 7, W - 20, H - 14, R[2]).box(12, 9, W - 24, H - 18, R[1]); for (let y = 3; y < H - 2; y += 3) p.box(0, y, 4, 1, R[2]).box(W - 4, y, 4, 1, R[2]); for (let i = 0; i < 7; i++) { const x = 27 + i * 17; for (let k = 0; k < 8; k++) p.box(x - k, m - 7 + k, k * 2 + 1, 1, R[2]).box(x - k, m + 7 - k, k * 2 + 1, 1, R[2]); p.oval(x, m, 2, 2, R[0]); } for (const y of [19, H - 20]) for (let x = 22; x < W - 18; x += 4) p.box(x, y, 2, 1, R[2]); return p.canvas(); },
    wallHolds: () => things.holds(),
    chair: () => { const p = pix(38, 40); return p.blobs([[19, 13, 14, 12], [19, 25, 15, 9]], ['#6e3f42', '#8f5550', '#b0705f', '#cb9076'], .1).box(2, 18, 7, 17, '#8f5550').box(29, 18, 7, 17, '#7d484a').oval(5, 18, 4, 4, '#cb9076').oval(32, 18, 4, 4, '#b0705f').box(9, 26, 20, 5, '#cb9076').box(4, 35, 4, 4, WOOD[0]).box(30, 35, 4, 4, WOOD[0]).outline().canvas(); },
  };

  // ---- The farmer, seen from the front, the back and the side
  const DRESS = { n: LINE, H: '#eccb72', h: '#c79a48', L: '#fae7a4', R: '#b5523b', S: '#f3bf93', s: '#d3936a', K: '#4a2f2c', k: '#6b4638', e: '#33202a', T: '#c8564a', t: '#9c3d3e', J: '#4f6f96', j: '#3a5376', Y: '#f7cf5f', B: '#6b4028' };
  const HAT = {
    down: ['....nnnnnnnn....', '...nHHHHHHHHn...', '...nHLLHHHHhn...', '...nRRRRRRRRn...', '.nnHHHHHHHHHHnn.', 'nHLLHHHHHHHHHhhn', '.nnhhhhhhhhhhnn.'],
    side: ['....nnnnnnnn....', '...nHHHHHHHHn...', '...nHLLHHHHhn...', '...nRRRRRRRRn...', '.nnHHHHHHHHHHnn.', 'nHHLLHHHHHHHHHhn', '.nnhhhhhhhhhhnn.'],
  };
  HAT.up = HAT.down;
  const HAIR = {
    down: ['................', '....nnnnnnnn....', '...nKKkkKKKKn...', '..nKKkkKKKKKKn..', '..nKKKKKKKKKKn..', '..nKKKSKKSKKKn..', '..nKKSSSSSSKKn..'],
    side: ['................', '....nnnnnnn.....', '...nKKkkKKKn....', '..nKKkkKKKKKn...', '..nKKKKKKKKKn...', '..nKKKKKKSSSn...', '..nKKKKKSSSSn...'],
    up: ['................', '....nnnnnnnn....', '...nKKkkKKKKn...', '..nKKkkKKKKKKn..', '..nKKKKKKKKKKn..', '..nKKKKKKKKKKn..', '..nKKKKKKKKKKn..'],
  };
  const FACE = {
    down: ['..nKSSSSSSSSKn..', '..nKSeSSSSeSKn..', '..nsSeSSSSeSsn..', '...nSSSssSSSn...', '....nnSSSSnn....'],
    side: ['..nKKKKSSSSSn...', '..nKKsKSSSeSn...', '..nKKSsSSSeSSn..', '...nKSSSSSSSn...', '....nnSSSSnn....'],
    up: ['..nKKKKKKKKKKn..', '..nKKKKKKKKKKn..', '..nsKKKKKKKKsn..', '...nKKKKKKKKn...', '....nnKKKKnn....'],
  };
  const BODY = {
    down: ['...nTTJSSJTTn...', '..nTTTJTTJTTTn..', '..nTnTJJJJTnTn..', '..nTnJJYYJJnTn..', '..nSnJJJJJJnSn..', '...nnJJJJJJnn...'],
    side: ['.....nTTTTn.....', '....nTTTJTTn....', '....nTtTJJTn....', '....nTtTTJJn....', '....nJSSJJJn....', '....nJJJJJJn....'],
    up: ['...nTTTTTTTTn...', '..nTTTJTTJTTTn..', '..nTnTTJJTTnTn..', '..nTnJJJJJJnTn..', '..nSnJJJJJJnSn..', '...nnJJJJJJnn...'],
  };
  const farmer = (dir, frame, hat) => {
    const p = pix(18, 30), lift = [0, 1, 0, 2][frame], bob = frame % 2 ? 1 : 0, y = 2 + bob, leg = (x, up, w = 3) => p.box(x - 1, 20, w + 2, 8 - up, LINE).box(x, 20, w, 5 - up, DRESS.J).box(x + w - 1, 20, 1, 5 - up, DRESS.j).box(x, 25 - up, w, 2, DRESS.B);
    if (dir === 'side') { const a = [0, 3, 0, -3][frame]; leg(7 - a, a ? 1 : 0); leg(7 + a, 0); } else { leg(5, lift === 1 ? 2 : 0); leg(10, lift === 2 ? 2 : 0); }
    p.rows(1, y + 12, BODY[dir], DRESS).rows(1, y + 7, FACE[dir], DRESS).rows(1, y, (hat ? HAT : HAIR)[dir], DRESS);
    if (frame % 2 && dir !== 'side') p.box(frame === 1 ? 4 : 13, y + 17, 1, 1, DRESS.S);
    return p.canvas();
  };
  const hat = () => { const p = pix(16, 7); return p.rows(0, 0, HAT.down, DRESS).canvas(); };

  // ---- Yuumi: mostly white, orange ears, forehead, nose and tail rings, and a blue tag
  const Y = { K: '#6b4238', C: '#fffcf8', D: '#e6d8cd', O: '#ea9247', P: '#f7b7a8', E: '#3f2a2c', B: '#378ab0' };
  const HEAD = ['.K......K.', 'KOK....KOK', 'KOPKKKKPOK', 'KCCOCCOCCK', 'KCCCCCCCCK', 'KCECOOCECK', 'KCPCCCCPCK', '.KKKKKKKK.'];
  const HEAD_BIG = ['.K..........K.', 'KOK........KOK', 'KOPK......KPOK', 'KOPCKKKKKKCPOK', 'KCCCCOCCOCCCCK', 'KCCCCOCCOCCCCK', 'KCCCCCCCCCCCCK', 'KCCECCOOCCECCK', 'KCCECCOOCCECCK', 'KCPPCCPPCCPPCK', '.KCCCCCCCCCCK.', '..KKKKKKKKKK..'];
  const back = rows => rows.map((r, y) => y < 3 ? r.replace(/P/g, 'O') : r.replace(/[EP]/g, 'C').replace(/OO/g, 'CC'));
  const shut = rows => { const last = rows.reduce((n, r, y) => r.includes('E') ? y : n, 0); return rows.map((r, y) => y === last ? r : r.replace(/E/g, 'C')); };
  const crownArt = () => pix(9, 7).rows(1, 1, ['a..b..a', 'aa.b.aa', 'aarbraa', 'cbbbbbc', 'ccccccc'], { a: GOLD[3], b: GOLD[4], c: GOLD[2], r: '#d2574f' }).outline(GOLD[0]);
  const yuumi = (dir, pose, frame, fat, crown) => {
    const p = pix(56, 48), x = 28, g = 44, big = fat >= 3, head = big ? HEAD_BIG : HEAD, hw = head[0].length, hh = head.length, len = 6.5 + fat * 1.5, tall = 3.6 + fat * 1.25;
    const layer = draw => { const q = pix(56, 48); draw(q); p.put(q.outline(Y.K), 0, 0); }, FUR = [Y.D, Y.C, Y.C, Y.C, Y.C];
    const face = (hx, hy, rows) => { p.rows(Math.round(hx), Math.round(hy), rows, Y); if (crown) p.put(crownArt(), Math.round(hx + hw / 2 - 4.5), Math.round(hy) - 4); };
    const tail = points => layer(q => points.forEach(([a, b], i) => q.box(a, b, 2, 2, i % 4 === 2 || i === points.length - 1 ? Y.O : Y.C)));
    const step = [0, 1, 0, -1][frame], run = pose === 'run' ? 2 : 1;
    if (pose === 'sleep') { const cy = g - tall; layer(q => q.blobs([[x, cy, len + 1, tall + .5]], FUR)); face(x + len - hw + 3, g - hh + 1, shut(head)); tail(Array.from({ length: 8 }, (_, i) => [x - len - 1 + i * 1.6, g - 2 + Math.sin(i) * .4])); return p.canvas(); }
    if (dir === 'side') {
      const low = pose === 'crouch' ? 2 : 0, cy = g - 3.6 - tall + low, wag = frame % 2;
      const legs = [[-len + 2, step], [-len + 5, -step], [len - 5, -step], [len - 2, step]];
      tail(Array.from({ length: 8 }, (_, i) => pose === 'run' ? [x - len - 1 - i * 1.3, cy - 1 - Math.sin(i / 3)] : [x - len - Math.sin(i / 2.6) * 3 + (i > 5 ? wag : 0), cy - i * 1.4]));
      layer(q => legs.forEach(([lx, s], i) => q.box(x + lx + s * run - (i % 2 ? 0 : 1), g - 4, 2, 4 - (s && i % 2 ? 1 : 0), i % 2 ? Y.C : Y.D)));
      layer(q => q.blobs([[x, cy, len, tall]], FUR).box(x - 2, cy - tall + 1, 4, 1, fat > 1 ? Y.O : Y.C));
      p.box(x - len + 4, g - 5, 2, 2, Y.C).box(x + len - 5, g - 5, 2, 2, Y.C);
      const dig = pose === 'dig' ? 4 + wag * 2 : 0;
      face(x + len - hw / 2 - 1 + (pose === 'crouch' ? 2 : 0), Math.min(g - hh + 1, cy - tall - hh / 2 + low + dig), head); p.box(x + len - 1, Math.min(g, cy - tall + hh / 2 + low + dig), 2, 1, Y.B);
      return p.canvas();
    }
    const sit = pose === 'sit' || pose === 'pet', wide = 4.4 + fat * 1.4, cy = g - 2.5 - tall - (sit ? 1 : 0), hx = x - hw / 2, hy = cy - tall - hh + 5 + (sit ? -1 : 0);
    const rear = () => tail(Array.from({ length: 7 }, (_, i) => sit ? [x + wide - 1 + Math.sin(i / 2) * 2.5, g - 2 - i * .7] : [x + 1 + Math.sin(i / 2 + step * .4) * 2, cy - i * 1.5]));
    if (dir === 'down') { if (!sit) tail(Array.from({ length: 6 }, (_, i) => [x + wide - 1 + Math.sin(i / 2) * 2, cy - i * 1.4])); }
    layer(q => q.box(x - wide + 1, g - 3 + Math.max(0, step) * -1, 2, 3, Y.C).box(x + wide - 3, g - 3 + Math.max(0, -step) * -1, 2, 3, Y.C));
    layer(q => q.blobs([[x - .5, cy, wide, tall + 1 + (sit ? 1 : 0)]], FUR));
    if (dir === 'up') { p.box(x - 2, cy - 1, 3, 1, Y.O); face(hx, hy - 1, back(head)); rear(); }
    else { p.box(x - 3, g - 4, 2, 4, Y.C).box(x + 1, g - 4, 2, 4, Y.C); face(hx, hy, pose === 'pet' ? shut(head) : head); p.box(x - 1, hy + hh, 2, 2, Y.B); if (sit) rear(); }
    return p.canvas();
  };

  const heart = () => pix(9, 8).rows(1, 1, ['.aa.aa.', 'abaaaaa', 'aaaaaaa', '.aaaaa.', '..aaa..', '...a...'], { a: '#e2566a', b: '#ffc4c4' }).outline('#7c2c44').canvas();
  const mark = () => pix(13, 16).box(1, 1, 11, 10, '#fff6dd').box(4, 11, 4, 1, '#fff6dd').box(5, 12, 2, 1, '#fff6dd').box(5, 3, 3, 4, '#c4524a').box(5, 8, 3, 2, '#c4524a').outline().canvas();
  const mound = () => pix(18, 9).blobs([[9, 6, 7, 4]], ['#4a2d26', '#64402f', '#80563a']).outline('#3b2523').canvas();
  return { letters, BIG, TINY, seeded, hash, noise, rgb, Pix, pix, LINE, WOOD, STONE, GOLD, SEASONS, tree, pine, bush, pumpkin, crops, house, board, signpost, barn, silos, wheel, greenhouse, post, things, indoors, icons, logos, farmer, hat, yuumi, crownArt, heart, mark, mound, plank, windowed };
})();
