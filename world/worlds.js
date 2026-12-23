// The three places. Each lists its ground, its things, and which part of the site each thing opens.
// Positions are in tiles of 16 dots. A thing stands with the middle of its base at (x, y).
const Worlds = (() => {
  const A = Art, T = 16;

  class World {
    constructor(o) { Object.assign(this, { things: [], lights: [], windows: [], naps: [], digs: [], birds: 0, bugs: 3 }, o); this.solid = new Uint8Array(this.w * this.h); }
    block(x, y, w = 1, h = 1) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.solid[j * this.w + i] = 1; }
    free(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && !this.solid[y * this.w + x]; }
    // `solid` is [x, y, w, h] in tiles. Things with an `id` can be investigated.
    add(art, x, y, o = {}) { const t = { art, x: x * T, y: y * T, z: y * T, ...o }; if (o.solid) this.block(...o.solid); this.things.push(t); return t; }
    glow(x, y, r, c = [255, 190, 110], flicker = 0) { this.lights.push({ x: x * T, y: y * T, r, c, flicker }); }
  }

  // ---- Ground, painted once
  const paintOutside = (world, season) => {
    const { grass, flowers, leaf } = A.SEASONS[season], W = world.w * T, H = world.h * T, r = A.seeded(5), kind = new Array(W * H), c = document.createElement('canvas');
    c.width = W; c.height = H;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // soft, uneven edges between one kind of ground and the next
      const wob = k => (A.noise(x / 7 + k, y / 7 + k) - .5) * 9 + (A.noise(x / 2.5, y / 2.5 + k) - .5) * 3;
      kind[y * W + x] = world.ground((x + wob(0)) / T, (y + wob(40)) / T, x / T, y / T);
    }
    const at = (x, y) => kind[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
    const g = c.getContext('2d'), d = g.createImageData(W, H), pick = (ramp, v) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(v)))];
    const DIRT = season === 'fall' ? ['#8d5d3c', '#a87349', '#c08c5a', '#d3a470', '#e2bb88'] : ['#99683f', '#b47f4d', '#cb9a62', '#dcb27a', '#ebca97'], SAND = ['#cfa468', '#dfba7e', '#ecce97', '#f5deb0'], SOIL = ['#54332a', '#694033', '#7d4f3b', '#906049'];
    const cells = (x, y, w, h, seed) => { // rounded stones: how close this dot is to a seam, and which stone it is on
      const cx = Math.floor(x / w), cy = Math.floor(y / h); let a = 9, b = 9, id = 0, up = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const px = (cx + i + .15 + A.hash(cx + i, cy + j + seed) * .7) * w, py = (cy + j + .15 + A.hash(cx + i + seed, cy + j) * .7) * h, q = Math.hypot((x - px) / w, (y - py) / h); if (q < a) { b = a; a = q; id = A.hash(cx + i + 7, cy + j + seed); up = (y - py) / h + (x - px) / w * .4; } else if (q < b) b = q; }
      return [b - a, id, up];
    };
    const ROCK = ['#4a3a45', '#66505a', '#85696a', '#a38679', '#c0a48c', '#d9c3a4'], COBBLE = season === 'fall' ? ['#6d5a5c', '#8c7570', '#a48b80', '#b9a18f', '#cdb8a2'] : ['#777083', '#938d99', '#aba6ab', '#c1bdbc', '#d6d2cb'];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = at(x, y), big = A.noise(x / 26, y / 26), fine = A.hash(x, y); let v;
      if (k === 'grass' || k === 'top') { v = pick(grass, 1.75 + (big - .5) * 2.2 + (A.noise(x / 5, y / 3) - .5) * .8); if (k === 'grass') { const edge = ['path', 'sand', 'cobble'].includes(at(x, y + 2)); if (edge) v = grass[0]; else if (['path', 'sand', 'cobble'].includes(at(x, y - 2))) v = grass[3]; } }
      else if (k === 'path') { v = pick(DIRT, 2.1 + (big - .5) * 1.2 + (A.noise(x / 6, y / 3) - .5) * 1.1); if (at(x, y - 2) === 'grass') v = DIRT[0]; else if (at(x - 1, y) === 'grass' || at(x + 1, y) === 'grass') v = DIRT[1]; else if (fine > .992) v = DIRT[4]; else if (fine < .008) v = DIRT[0]; }
      else if (k === 'sand') { v = pick(SAND, 1.8 + (A.noise(x / 9, y / 4) - .5) * 1.6); if (at(x, y - 2) === 'grass') v = SAND[0]; else if (fine > .985) v = SAND[3]; }
      else if (k === 'soil') { const f = y % 8; v = f < 2 ? SOIL[3] : f < 5 ? SOIL[2] : f < 7 ? SOIL[1] : SOIL[0]; if (fine > .95) v = SOIL[1]; if (at(x, y - 2) !== 'soil') v = SOIL[0]; }
      else if (k === 'cobble') { const [s, id, up] = cells(x, y, 11, 8, 3); v = s < .13 ? COBBLE[0] : up < -.22 ? COBBLE[4] : up > .28 ? COBBLE[1] : COBBLE[2 + Math.floor(id * 2)]; if (at(x, y - 2) === 'grass') v = COBBLE[0]; }
      else if (k === 'water') { let bank = 0; while (bank < 9 && at(x, y - bank) === 'water') bank++; v = bank < 5 ? pick(DIRT, 2 - bank * .4) : bank < 7 ? '#a9d8dc' : pick(['#3a6f96', '#4583a8', '#5597b7'], 1.4 + (A.noise(x / 22, y / 9) - .5) * 2.4); if (at(x, y + 1) !== 'water' || at(x - 1, y) !== 'water' || at(x + 1, y) !== 'water') v = '#a9d8dc'; }
      else { // the cliff
        const [s, id, up] = cells(x, y, 19, 15, 11); const high = y - world.cliff[0] * T, low = world.cliff[1] * T - y;
        v = s < .08 ? ROCK[0] : up < -.3 ? ROCK[4 + (id > .6 ? 1 : 0)] : up > .3 ? ROCK[1] : ROCK[2 + Math.floor(id * 2)];
        if (low < 3) v = ROCK[0]; const drape = 4 + A.noise(x / 4, 9) * 9; if (high < drape) v = high > drape - 2 ? grass[0] : grass[2 + (fine > .7 ? 1 : 0)]; else if (high < drape + 3) v = ROCK[0];
      }
      const q = A.rgb(v), i = (y * W + x) * 4; d.data[i] = q[0]; d.data[i + 1] = q[1]; d.data[i + 2] = q[2]; d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    // Tufts, flowers and fallen leaves
    for (let i = 0; i < world.w * world.h * 1.7; i++) {
      const x = Math.floor(r() * (W - 8)) + 4, y = Math.floor(r() * (H - 8)) + 4; if (at(x, y) !== 'grass' || at(x - 4, y) !== 'grass' || at(x + 4, y) !== 'grass' || at(x, y + 4) !== 'grass') continue;
      const kindOf = r(), dot = (a, b, w, h, col) => { g.fillStyle = col; g.fillRect(x + a, y + b, w, h); };
      if (kindOf < .72) { dot(-2, -2, 1, 3, grass[0]); dot(0, -4, 1, 5, grass[0]); dot(2, -3, 1, 4, grass[0]); dot(-1, -2, 1, 3, grass[4]); dot(1, -3, 1, 4, grass[3]); }
      else if (kindOf < .84) { const f = flowers[Math.floor(r() * 4)]; dot(0, 1, 1, 3, grass[0]); dot(-1, -1, 3, 1, f); dot(0, -2, 1, 3, f); dot(0, -1, 1, 1, '#f7cf5f'); }
      else if (season === 'fall') { dot(0, 0, 3, 2, leaf[2 + Math.floor(r() * 2)]); dot(1, -1, 1, 1, leaf[4]); }
    }
    world.water = []; for (let i = 0; i < 4000 && world.water.length < 46; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * H); if (at(x - 4, y) === 'water' && at(x + 8, y) === 'water' && at(x, y - 9) === 'water' && at(x, y + 3) === 'water') world.water.push([x, y, r() * 7]); }
    world.canvas = c;
  };

  const woods = (world, season, spots, seed) => {
    const { leaf, other } = A.SEASONS[season], r = A.seeded(seed), oaks = [1, 2, 3].map(n => A.tree(leaf, n)), pink = [A.tree(other, 8), A.tree(other, 9)], pines = [4, 5].map(n => A.pine(season === 'fall' ? A.SEASONS.spring.leaf : leaf, n));
    for (const [x, y, kind] of spots) { const from = kind === 'pine' ? pines : kind === 'other' ? pink : oaks; world.add(from[Math.floor(r() * from.length)], x + .5, y + .95, { solid: [Math.floor(x), Math.floor(y), 1, 1], shade: 20, sway: true, fade: true }); }
  };
  const edge = (w, h, top, r) => { // a ring of trees around the map
    const out = [], kinds = ['oak', 'oak', 'pine', 'oak', 'other'];
    for (let x = 0; x < w; x += 2) { out.push([x + (r() > .5 ? 1 : 0), h - 1, kinds[Math.floor(r() * 5)]], [x, h - 2.4 - r() * .5, kinds[Math.floor(r() * 5)]]); }
    for (let y = top; y < h - 3; y += 2) out.push([0, y, kinds[Math.floor(r() * 5)]], [w - 1, y + 1, kinds[Math.floor(r() * 5)]]);
    return out;
  };

  // ---- 1. The farm: two roads. Work stands along the top one, newest first, and projects along the bottom one.
  const farm = () => {
    const pond = (x, y) => ((x - 33.5) / 6.4) ** 2 + ((y - 25.8) / 2.9) ** 2 < 1, PROJECTS = [15.5, 21.4, 27, 32.8, 38.6];
    const w = new World({ name: 'farm', w: 48, h: 35, cliff: [.7, 4], start: [10.6, 12.9], clock: 9, season: 'Spring', birds: 3, outside: true, bugs: 5, quiet: true, icons: { harvey: 'contract', merge: 'silo', airtable: 'mill' },
      ground: (x, y, X, Y) => Y < 4 ? (Y < .7 ? 'top' : 'cliff') : pond(x, y) ? 'water' : Y >= 23.4 && Y < 26.4 && X >= 3 && X < 8 ? 'soil'
        : PROJECTS.some(c => ((x - c) / 2.3) ** 4 + ((y - 16.4) / 1) ** 4 < 1) || ((x - 5) / 1.9) ** 4 + ((y - 16.4) / 1) ** 4 < 1 ? 'cobble'
          : (y >= 11.3 && y < 13.2 && x > 2 && x < 45.6) || (y >= 18.4 && y < 20.1 && x > 2 && x < 45.6) || (x >= 7.7 && x < 9.3 && y > 9 && y < 19.4) || (x >= 44 && x < 45.6 && y > 11.6 && y < 20) ? 'path' : ((x - 17) / 5.4) ** 4 + ((y - 25) / 2.4) ** 4 < 1 ? 'sand' : 'grass' });
    w.block(0, 0, 48, 4); w.block(0, 31, 48, 4); for (let y = 0; y < 35; y++) for (let x = 0; x < 48; x++) if (((x + .5 - 33.5) / 6.7) ** 2 + ((y + .5 - 25.8) / 3.2) ** 2 < 1) w.block(x, y);
    // Every stop is one thing, with its name on a board in front of it.
    const stop = (art, x, y, id, label, [name, small, wide], o = {}) => {
      const sign = A.board(name, small, wide), half = Math.ceil(Math.max(o.half || 0, sign.width / 32)), front = Math.floor(y + 1.3);
      w.block(Math.floor(x - half + .5), Math.floor(y - 1.2), half * 2 - (o.trim || 0), front - Math.floor(y - 1.2) + 1);
      const t = w.add(art, x, y, { id, label, spot: [Math.floor(x), front + 1], area: [x - half, y - .4, half * 2, 2.1], ...o }); w.add(sign, x, y + 1.65); return t;
    };
    // Home: who, resume and contact
    w.add(A.house({ porch: true, note: true, w: 128 }), 8.5, 9.6, { id: 'resume', label: 'Pinned to the door: Resume', solid: [4, 6, 9, 3], spot: [8, 9], tip: 38, smoke: [38, -108], area: [10, 9.7, 3, 1.6] });
    w.add(A.board('RESUME'), 10.95, 11.05, { solid: [10, 10, 3, 1] }); w.add(A.board('ABOUT ZACH'), 5.3, 11.05, { id: 'about', label: 'About Zach', solid: [3, 10, 4, 1], spot: [5, 11] });
    stop(A.things.mailbox(), 14.9, 9.45, 'contact', 'Mailbox: Contact', ['CONTACT']);
    // Work
    stop(A.barn(), 19.8, 9.45, 'harvey', 'Contract barn: Harvey AI', ['HARVEY AI', '2025-NOW'], { half: 3 });
    stop(A.silos(), 26.8, 9.45, 'merge', 'Three silos, one bin: Merge', ['MERGE', '2024-2025', 40], { half: 3 });
    stop(A.house({ w: 62, wall: 'wood', roof: 'moss', door: '#4c6a7c', chimney: false, high: 46, seed: 6, doorAt: .42 }), 33, 9.45, 'airtable', 'Water mill: Airtable', ['AIRTABLE', '2022-2024'], { half: 2 });
    const spin = [0, 1, 2, 3].map(A.wheel); w.add(spin[0], 36, 9.75, { frames: spin, fps: 5, solid: [34, 7, 3, 3], z: 9.8 * T });
    const flume = A.pix(16, 62); A.plank(flume, 2, 1, 12, 50, A.WOOD, true, 12); flume.box(5, 1, 6, 52, '#5f9fc0').box(3, 50, 2, 11, A.WOOD[1]).box(11, 50, 2, 11, A.WOOD[1]).outline(); w.add(flume.canvas(), 36, 7.3, { z: 7 * T, stream: true });
    stop(A.greenhouse(), 41, 9.45, 'interns', 'Greenhouse: Internships', ['INTERNSHIPS', '2020-2022'], { half: 2.4 });
    // School and projects
    stop(A.things.bear(), 5, 16.6, 'school', 'Golden bear: Berkeley', ['BERKELEY', '2018-2021'], { shade: 16 });
    const [a, b, c, d, e] = PROJECTS;
    stop(A.things.boardgame(), a, 16.6, 'pandemic', 'Board game: Pandemic Web', ['PANDEMIC WEB'], { shade: 26 });
    stop(A.things.moneytree(), b, 16.6, 'money', 'Money tree: Big Money', ['BIG MONEY'], { shade: 18, sway: true, fade: true });
    stop(A.things.workbench(), c, 16.6, 'website', 'Workbench: Personal Website', ['THIS WEBSITE'], { shade: 22 });
    stop(A.things.easel(), d, 16.6, 'art', 'Easel: Art Portfolio', ['ART PORTFOLIO'], { shade: 12 });
    stop(A.things.mine(), e, 16.6, 'game', 'Boarded-up mine: Game (WIP)', ['GAME (WIP)'], { shade: 23 });
    w.add(A.signpost(['WORK >', 'PROJECTS v']), 11.4, 15.9, { solid: [11, 15, 1, 1] });
    // After work: volleyball, climbing and the pond
    w.add(A.things.holds(), 14.6, 3.9, { flat: true, act: 'climb', label: 'Climb', spot: [14, 4] });
    w.add(A.things.net(), 17, 25.8, { solid: [13, 25, 1, 1] }); w.block(19, 25); w.ball = [15.4, 24]; w.net = [13.9, 20.1, 25.5]; w.court = [12, 22.9, 22, 27.1];
    w.add(A.things.dock(), 27.6, 26.4, { flat: true }); for (let x = 26; x < 30; x++) w.solid[25 * w.w + x] = 0;
    for (const [x, y] of [[32, 24.6], [36.6, 27], [35.4, 24.4]]) w.add(A.things.lily(), x, y, { flat: true });
    // A small vegetable patch, just for growing vegetables
    w.block(3, 23, 5, 3); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) w.add([A.crops.pumpkin, A.crops.berry, A.crops.sprout][j], 3.5 + i, 24.3 + j, { sway: true });
    w.add(A.indoors.crate(), 18.6, 17.4, { box: true, solid: [18, 16, 1, 1] }); w.box = [18.6, 17.4];
    for (const x of [18.5, 24.4, 30, 35.8]) { w.add(A.things.lamp(), x, 14.6, { solid: [Math.floor(x), 14, 1, 1] }); w.glow(x, 12.6, 62); }
    for (const [x, y, k] of [[2.6, 22.6], [10.4, 23, '#d2574f'], [23.6, 23.2], [42.4, 23.4, '#f3bfcb'], [42.4, 15.6]]) w.add(A.bush(A.SEASONS.spring.leaf, Math.round(x), k), x, y, { solid: [Math.floor(x - .3), Math.floor(y - .2), 2, 1], sway: true });
    woods(w, 'spring', [...edge(48, 35, 5, A.seeded(3)), [24, 27.4, 'other'], [10, 27.6]], 2);
    w.glow(6, 8, 30); w.glow(11, 8, 30); w.glow(19.8, 7.8, 50); w.glow(41, 7.6, 46, [210, 255, 190]);
    w.digs = [[8, 24, 'pumpkin'], [8, 25], [11, 17], [23, 17]]; w.naps = [[8, 13], [22, 13], [28, 25], [10, 17]];
    paintOutside(w, 'spring'); return w;
  };

  // ---- 2. The house: one rainy evening, and every job is something Zach keeps around
  const home = () => {
    const w = new World({ name: 'house', w: 32, h: 17, start: [17, 7.9], clock: 20, season: 'Rainy', indoor: true, bugs: 1 });
    w.block(0, 0, 32, 4); w.block(0, 16, 32, 1); w.block(0, 0, 1, 17); w.block(31, 0, 1, 17);
    const c = document.createElement('canvas'), p = A.pix(32 * T, 17 * T), r = A.seeded(4); c.width = p.w; c.height = p.h;
    const PAPER = ['#5f7f78', '#6d8f85', '#7c9f92'], FLOOR = ['#6b4030', '#8a5639', '#a16a45', '#b47c52', '#c69163'];
    p.box(0, 0, p.w, 62, PAPER[1]); for (let x = 0; x < p.w; x += 16) { p.box(x, 0, 6, 62, PAPER[0]); for (let y = 6; y < 44; y += 14) p.box(x + 10, y, 1, 3, PAPER[2]).box(x + 9, y + 1, 3, 1, PAPER[2]); }
    p.box(0, 0, p.w, 4, A.WOOD[1]).box(0, 4, p.w, 1, A.WOOD[0]); A.plank(p, 0, 44, p.w, 16, A.WOOD, true, 8); p.box(0, 42, p.w, 3, A.WOOD[4]).box(0, 45, p.w, 1, A.WOOD[0]).box(0, 59, p.w, 3, A.WOOD[3]).box(0, 62, p.w, 2, A.LINE);
    for (let y = 64; y < p.h; y += 8) { let x = -Math.floor(r() * 40); while (x < p.w) { const l = 34 + Math.floor(r() * 30), k = 2 + Math.floor(r() * 2); for (let j = 0; j < 8 && y + j < p.h; j++) for (let i = 0; i < l; i++) if (x + i >= 0 && x + i < p.w) p.dot(x + i, y + j, j === 7 || i === l - 1 ? FLOOR[0] : j === 0 ? FLOOR[k + 1] : FLOOR[k]); for (let n = 0; n < 3; n++) p.box(Math.max(0, x + 3 + r() * (l - 14)), y + 2 + Math.floor(r() * 4), 7, 1, FLOOR[1]); x += l; } }
    p.box(0, 0, 7, p.h, A.WOOD[1]).box(6, 0, 2, p.h, A.LINE).box(p.w - 7, 0, 7, p.h, A.WOOD[1]).box(p.w - 8, 0, 2, p.h, A.LINE).box(0, p.h - 12, p.w, 12, A.WOOD[1]).box(0, p.h - 13, p.w, 2, A.LINE).box(0, p.h - 11, p.w, 1, A.WOOD[3]);
    p.box(238, p.h - 13, 36, 13, '#8a5a3a').box(238, p.h - 24, 36, 10, '#b08d55').box(240, p.h - 22, 32, 6, '#c9a76b');
    for (const x of [9.1, 19.6]) { A.windowed(p, x * T, 8, 26, 26, ['#2b3f5f', '#38527a', '#6c8bb0']); w.windows.push([x * T + 2, 10, 22, 22]); }
    c.getContext('2d').drawImage(p.canvas(), 0, 0); w.canvas = c; w.water = [];
    w.add(A.indoors.rug(), 16, 12.6, { flat: true });
    w.add(A.indoors.bed(), 2.3, 7.4, { solid: [1, 4, 3, 3], shade: 0 });
    w.add(A.indoors.mirror(), 5.1, 2.9, { id: 'about', label: 'Mirror: About Zach', spot: [5, 4], flat: true });
    w.add(A.indoors.shelf(), 7.6, 4.3, { id: 'random', label: 'Bookshelf: Random Stuff', spot: [7, 4] });
    w.add(A.indoors.typewriter(), 11.9, 4.6, { id: 'harvey', label: 'Typewriter and contracts: Harvey AI', solid: [10, 4, 4, 1], spot: [11, 5] });
    w.add(A.indoors.switchboard(), 15.6, 4.4, { id: 'merge', label: 'Switchboard: Merge', solid: [14, 4, 3, 1], spot: [15, 5] });
    w.add(A.indoors.sink(), 19.4, 4.6, { id: 'airtable', label: 'Running taps: Airtable', solid: [18, 4, 4, 1], spot: [19, 5] });
    w.add(A.indoors.trunk(), 22.9, 4.8, { id: 'interns', label: 'Old trunk: Internships', solid: [22, 4, 2, 1], spot: [22, 5] });
    w.add(A.indoors.diploma(), 24.9, 2.5, { id: 'school', label: 'Diploma: Berkeley', spot: [24, 4], flat: true });
    w.add(A.indoors.fire(), 27.8, 4.4, { solid: [26, 4, 4, 1], fire: true });
    w.add(A.indoors.phone(), 30.2, 6.2, { id: 'contact', label: 'Telephone and letters: Contact', solid: [29, 5, 2, 1], spot: [29, 6] });
    w.add(A.indoors.table(), 16, 11.4, { id: 'pandemic', label: 'Board game: Pandemic Web', solid: [14, 9, 4, 2], spot: [15, 11], shade: 26 });
    w.add(A.indoors.chair(), 20.6, 11.6, { solid: [20, 10, 2, 1] });
    w.add(A.indoors.tv(), 3, 11.6, { id: 'game', label: 'TV and game pile: Game (WIP)', solid: [1, 10, 4, 1], spot: [3, 11] });
    w.add(A.things.workbench(), 9.5, 11, { id: 'website', label: 'Workbench: Personal Website', solid: [8, 10, 3, 1], spot: [9, 11], shade: 22 });
    w.add(A.indoors.papers(), 4.3, 15.6, { id: 'resume', label: 'Desk: Resume', solid: [3, 14, 3, 1], spot: [6, 14] });
    w.add(A.things.easel(), 24, 9.8, { id: 'art', label: 'Easel: Art Portfolio', solid: [23, 9, 2, 1], spot: [23, 10] });
    w.add(A.indoors.safe(), 29.4, 10.4, { id: 'money', label: 'Safe: Big Money', solid: [28, 9, 3, 1], spot: [28, 10] });
    w.add(A.indoors.crate(), 25.5, 14.4, { box: true, solid: [25, 13, 1, 1] }); w.box = [25.5, 14.4];
    const plant = w.add(A.indoors.plant(), 11.3, 15.3, { solid: [10, 14, 2, 1] }); plant.dug = A.indoors.plant(true); w.plant = plant;
    w.add(A.indoors.plant(), 29.9, 15.3, { solid: [29, 14, 2, 1] });
    w.glow(27.8, 4, 120, [255, 150, 80], .12); w.glow(13.2, 3, 60, [255, 214, 140]); w.glow(3, 9.6, 52, [130, 180, 255], .06); w.glow(5.4, 14, 62, [255, 220, 150]); w.glow(16, 9, 70, [255, 200, 130]);
    w.digs = [[12, 14, 'plant']]; w.naps = [[27, 6], [16, 12], [3, 8], [20, 12]];
    return w;
  };

  // ---- 3. The village: an autumn evening, every job is a shop and the projects are market stalls
  const village = () => {
    const w = new World({ name: 'village', w: 46, h: 32, cliff: [0, 0], start: [19.8, 13.4], clock: 17.9, season: 'Fall', birds: 0, outside: true, bugs: 3, leaves: true,
      ground: (x, y) => (y >= 11.4 && y < 14.4 && x > 1.6 && x < 44.4) || ((x - 22.5) / 5.6) ** 2 + ((y - 14.4) / 4.6) ** 2 < 1 ? 'cobble' : (y >= 21.6 && y < 23.2 && x > 4 && x < 41) || (x >= 21.6 && x < 23.4 && y > 17 && y < 26.6) || (x > 4 && x < 5.8 && y > 13 && y < 23) || (x > 39.2 && x < 41 && y > 13 && y < 23) ? 'path' : 'grass' });
    w.block(0, 0, 46, 8); w.block(0, 29, 46, 3);
    const I = A.icons, shop = (o, x, id, label, tiles) => { w.add(A.house({ lit: true, ...o }), x, 11.4, { id, label, solid: [Math.floor(x - tiles / 2 + .3), 8, tiles, 3], spot: [Math.floor(x), 11], tip: 34, smoke: o.chimney === false ? null : [o.w * .27, -106 - (o.high || 50) + 50] }); w.glow(x - o.w / 16 * .3, 9.6, 34, [255, 200, 110]); w.glow(x + o.w / 16 * .3, 9.6, 34, [255, 200, 110]); };
    shop({ w: 104, wall: 'cream', roof: 'plum', icon: I.harvey, door: '#4b7a72', seed: 2, high: 56 }, 6.5, 'harvey', 'The pumpkin house: Harvey AI', 6);
    shop({ w: 80, wall: 'stone', roof: 'slate', icon: I.merge, door: '#8c4038', seed: 3 }, 14, 'merge', 'The berry shop: Merge', 5);
    shop({ w: 92, wall: 'blue', roof: 'clay', icon: I.airtable, door: '#a36b40', seed: 4, high: 54 }, 31.5, 'airtable', 'The corn exchange: Airtable', 6);
    shop({ w: 64, wall: 'wood', roof: 'straw', icon: I.interns, door: '#4c6a7c', seed: 5, high: 40, tall: 40, chimney: false }, 39, 'interns', 'The apprentices: Internships', 4);
    w.add(A.things.board(), 20, 11.5, { id: 'resume', label: 'Notice board: Resume', solid: [19, 10, 3, 1], spot: [19, 11] });
    w.add(A.post(I.about), 25, 11.3, { id: 'about', label: 'Welcome sign: About Zach', solid: [24, 10, 1, 1], spot: [24, 11] });
    w.add(A.things.postbox(), 17.6, 12, { id: 'contact', label: 'Post box: Contact', solid: [17, 11, 1, 1], spot: [17, 12] });
    w.add(A.things.bear(), 22.5, 15.4, { id: 'school', label: 'Golden bear: Berkeley', solid: [21, 14, 3, 1], spot: [22, 15], shade: 16 });
    const stall = (x, id, label, cloth, icon) => { w.add(A.things.stall(cloth, icon), x, 21.3, { id, label, solid: [Math.floor(x - 1.7), 19, 4, 2], spot: [Math.floor(x), 21], tip: 4 }); w.glow(x, 19.6, 44, [255, 196, 120]); };
    stall(9.5, 'pandemic', 'Game stall: Pandemic Web', ['#9c3d3e', '#c8564a'], I.pandemic); stall(14.5, 'money', 'Coin stall: Big Money', ['#a3762c', '#d9a63e'], I.money);
    stall(28, 'website', 'Blueprint stall: Personal Website', ['#33596e', '#5490a4'], I.website); stall(33, 'art', 'Paint stall: Art Portfolio', ['#48694a', '#719a63'], I.art);
    w.add(A.things.stall(['#4d3155', '#7a567f'], I.game), 38, 21.3, { id: 'game', label: 'Not open yet: Game (WIP)', solid: [36, 19, 4, 2], spot: [38, 21], tip: 4 }); w.glow(38, 19.6, 44, [255, 196, 120]);
    for (const [x, y] of [[10.6, 12], [27.4, 11.4], [35.8, 12], [17.4, 17.2], [27.6, 17.2], [3.5, 12.2]]) { w.add(A.things.lamp(), x, y, { solid: [Math.floor(x), Math.floor(y - .1), 1, 1] }); w.glow(x, y - 2, 70); }
    const lantern = A.things.lantern(); w.strings = []; // paper lanterns over the square
    for (const [x0, y0, x1, y1] of [[17.4, 14.8, 27.6, 14.8], [10.6, 9.6, 17.6, 9.2], [27.6, 14.8, 35.8, 9.7]]) { const dots = []; for (let i = 0; i <= 40; i++) { const k = i / 40; dots.push([(x0 + (x1 - x0) * k) * T, (y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 1.1) * T]); } w.strings.push({ dots, art: lantern }); for (const i of [7, 14, 20, 26, 33]) w.lights.push({ x: dots[i][0], y: dots[i][1] + 7, r: 40, c: [255, 160, 80], flicker: .05 }); }
    w.add(A.things.well(), 25.4, 25.4, { solid: [24, 24, 3, 1], shade: 20 });
    w.add(A.indoors.crate(), 12.2, 24.6, { box: true, solid: [12, 24, 1, 1] }); w.box = [12.2, 24.6];
    for (const [x, y, n] of [[5.2, 12.3, 9], [8.2, 12.2, 7], [22, 10.6, 8], [18.4, 21.2, 10], [30, 12, 7], [35, 24.7, 9]]) w.add(A.pumpkin(n), x, y, { solid: [Math.floor(x), Math.floor(y - .2), 1, 1] });
    w.add(A.things.barrel(), 11.5, 21.2, { solid: [11, 20, 1, 1] }); w.add(A.things.hay(), 19.9, 24.6, { solid: [19, 24, 2, 1] }); w.add(A.things.hay(), 42.6, 14.9, { solid: [42, 14, 2, 1] }); w.add(A.things.barrel(), 28.4, 11.6, { solid: [28, 11, 1, 1] });
    [[2.6, 18], [18, 25.4], [30, 25.2], [42.6, 19], [16.4, 17.6], [30.4, 17.4]].forEach(([x, y], i) => w.add(A.bush(A.SEASONS.fall.leaf, i + 3), x, y, { solid: [Math.floor(x - .3), Math.floor(y - .2), 2, 1], sway: true }));
    const back = []; for (let x = 0; x < 46; x += 2.2) back.push([x, 6.4 + (x % 3) * .3, ['oak', 'other', 'pine', 'oak'][Math.floor(x * 1.7) % 4]]);
    woods(w, 'fall', [...back, ...edge(46, 32, 9, A.seeded(9)), [10.4, 16.4, 'other'], [35, 16.4], [7.4, 25], [38, 25.2, 'other']], 5);
    w.digs = [[8, 12, 'pumpkin'], [18, 21], [30, 14]]; w.naps = [[22, 16], [19, 15], [14, 22], [26, 14]];
    paintOutside(w, 'fall'); return w;
  };

  return { T, farm, house: home, village };
})();
