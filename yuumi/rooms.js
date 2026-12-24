// The two rooms. Zach lives in one, and the other is the game shop next door.
// Positions are in tiles of 16 dots. A thing stands with the middle of its base at (x, y).
const Rooms = (() => {
  const A = Art, T = 16, { pix, WOOD, GOLD, STONE, LINE, plank } = A, PAPER = '#fff6dd';
  const OAK = ['#4f3022', '#68412c', '#83553a', '#9d6c49', '#bd8c61'], FLOOR = ['#6e4631', '#87593d', '#9d6b49', '#ab7852', '#bf8c62'], GREEN = ['#3f5a41', '#4d6b4b', '#62815a', '#87a378'], INK = '#4a2a2c';

  class Room {
    constructor(o) { Object.assign(this, { things: [], lights: [] }, o); this.solid = new Uint8Array(this.w * this.h); this.block(0, 0, this.w, 4); this.block(0, this.h - 1, this.w, 1); this.block(0, 0, 1, this.h); this.block(this.w - 1, 0, 1, this.h); }
    block(x, y, w = 1, h = 1) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.solid[j * this.w + i] = 1; }
    free(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && !this.solid[y * this.w + x]; }
    add(art, x, y, o = {}) { const t = { art, x: x * T, y: y * T, z: y * T, ...o }; if (o.solid) this.block(...o.solid); this.things.push(t); return t; }
    glow(x, y, r, c, flicker = 0) { this.lights.push({ x: x * T, y: y * T, r, c, flicker }); }
  }

  // ---- Lettering on mats and signs
  const mat = (name, back = '#f3e6c6', trim = '#4d6b4b', small) => {
    const a = A.letters(name, A.BIG, 7), b = small ? A.letters(small, A.TINY, 5) : null, w = Math.max(a[0].length, b ? b[0].length : 0) + 12, h = b ? 23 : 15, p = pix(w, h);
    p.box(0, 0, w, h, LINE).box(1, 1, w - 2, h - 2, trim).box(3, 3, w - 6, h - 6, back).rows(Math.round((w - a[0].length) / 2), 4, a, { 1: INK }); if (b) p.rows(Math.round((w - b[0].length) / 2), 14, b, { 1: '#a5372f' });
    return p.canvas();
  };

  // ---- The apartment
  const view = () => { // the window over the sofa: a bridge, some hills and the fog
    const p = pix(92, 44); p.box(0, 0, 92, 42, LINE).box(1, 1, 90, 40, PAPER).box(4, 4, 84, 34, '#9fd0dc');
    for (let y = 4; y < 38; y++) if (y > 14) p.box(4, y, 84, 1, y > 27 ? '#5b9cb4' : y > 21 ? '#d7ecea' : '#bfe0e4');
    for (let x = 4; x < 88; x++) { const a = 25 - Math.round(Math.sin((x - 4) / 13) * 4 + 3), b = 29 - Math.round(Math.max(0, Math.sin((x - 40) / 16)) * 11); p.box(x, a, 1, 29 - a, '#9ab8a0'); if (x > 50) p.box(x, b, 1, 31 - b, '#7da07a'); }
    const R = '#c9583c', D = '#a3412f'; for (const x of [24, 54]) p.box(x, 7, 2, 25, R).box(x + 4, 7, 2, 25, D).box(x, 10, 6, 1, R).box(x, 15, 6, 1, R).box(x, 20, 6, 1, R);
    p.box(4, 26, 84, 2, R).box(4, 28, 84, 1, D); for (let x = 4; x < 88; x++) { const c = x < 27 ? 8 + (27 - x) * .75 : x < 57 ? 8 + 16 * (1 - ((x - 42) / 15) ** 2) : 8 + (x - 57) * .7; if (c < 26) { p.dot(x, c, R); if (x % 4 === 0) p.box(x, c, 1, 26 - c, '#d98a72'); } }
    p.box(45, 4, 2, 34, PAPER).box(1, 41, 90, 2, OAK[3]).box(1, 42, 90, 1, OAK[0]); return p.canvas();
  };
  const sofa = up => { // somebody is under the blanket
    const p = pix(88, 50), S = ['#b59f7a', '#d3c09a', '#ebdcba', '#fbf2da'];
    p.box(4, 8, 80, 26, S[2]).box(4, 8, 80, 2, S[3]).box(43, 10, 1, 22, S[1]).box(2, 30, 84, 14, S[1]).box(2, 30, 84, 2, S[3]).box(0, 18, 10, 26, S[2]).box(0, 18, 10, 2, S[3]).box(78, 18, 10, 26, S[1]).box(78, 18, 10, 2, S[3]).box(4, 44, 5, 5, WOOD[1]).box(79, 44, 5, 5, WOOD[1]);
    const b = pix(88, 50), Q = [GREEN[0], GREEN[1], GREEN[2], '#d9d3a8']; b.blobs([[14, 25, 7, 6]], ['#dfcfae', '#efe2c4', PAPER, '#ffffff']);
    b.blobs([[62, 29, 11, 7], [46, 28 - up, 17, 9 + up], [30, 27 - up, 13, 10 + up], [23, 28, 8, 7]], Q).box(16, 31, 56, 9, Q[1]); for (let x = 18; x < 72; x += 9) b.box(x, 24 - (x < 50 ? 2 : 0), 3, 15, Q[3]); for (let x = 17; x < 72; x += 3) b.box(x, 40, 1, 2, Q[2]);
    b.box(72, 29, 7, 4, PAPER).box(72, 34, 7, 4, PAPER).box(77, 28, 3, 5, '#e6955a').box(77, 33, 3, 5, '#e6955a'); return p.outline().put(b.outline(), 0, 0).canvas(); // two socks
  };
  const desk = () => { const p = pix(66, 44); p.box(2, 24, 62, 19, OAK[1]).box(5, 27, 15, 6, OAK[3]).box(5, 35, 15, 6, OAK[3]).box(11, 29, 3, 2, GOLD[2]).box(11, 37, 3, 2, GOLD[2]).box(23, 26, 37, 18, null).box(60, 26, 4, 17, OAK[1]); plank(p, 1, 14, 64, 11, OAK, false, 6); p.box(1, 24, 64, 2, OAK[4]).box(8, 1, 25, 15, '#4a4155').box(10, 3, 21, 11, '#2c3f5e').box(12, 5, 8, 1, '#7ddc9a').box(12, 7, 13, 1, '#8cc8dc').box(14, 9, 9, 1, '#f7cf5f').box(12, 11, 6, 1, '#f3a6b4').box(6, 16, 29, 4, '#8c86a0').box(8, 17, 25, 1, '#5b5668').box(57, 8, 5, 8, '#e07c68').box(62, 10, 2, 4, '#e07c68'); return p.outline().canvas(); };
  const page = () => { const p = pix(15, 19); return p.box(1, 1, 13, 17, PAPER).box(3, 3, 7, 1, '#9a4a17').box(3, 5, 9, 1, '#b59a78').box(3, 7, 9, 1, '#b59a78').box(3, 9, 8, 1, '#b59a78').box(3, 11, 9, 1, '#b59a78').box(3, 14, 6, 1, '#b59a78').outline().canvas(); };
  const stand = () => { const p = pix(30, 28); p.box(4, 9, 3, 18, OAK[1]).box(23, 9, 3, 18, OAK[0]).box(4, 18, 22, 2, OAK[1]); plank(p, 1, 3, 28, 7, OAK, false, 5); return p.outline().canvas(); };
  const phone = () => { const p = pix(24, 17); return p.box(4, 7, 15, 9, '#b8453f').box(4, 7, 15, 1, '#dc7564').oval(11, 11, 3, 3, PAPER).dot(11, 11, LINE).box(2, 2, 19, 3, '#8c3036').box(1, 2, 5, 5, '#8c3036').box(17, 2, 5, 5, '#8c3036').outline().canvas(); };
  const plush = () => { const p = pix(32, 36); return p.blobs([[10, 31, 5, 4], [22, 31, 5, 4], [16, 24, 9, 9], [7, 23, 3.4, 6], [25, 23, 3.4, 6], [9, 5, 3.6, 3.6], [23, 5, 3.6, 3.6], [16, 11, 9.5, 8.5]], GOLD, .1).box(9, 19, 14, 9, '#35557c').box(9, 19, 14, 1, '#4c78a4').rows(13, 21, ['bbb', 'b..', 'b..', 'b..', 'bbb'], { b: '#f7cf5f' }).oval(16, 14, 4, 3, GOLD[4]).box(15, 12, 3, 2, LINE).box(11, 9, 2, 2, LINE).box(20, 9, 2, 2, LINE).outline().canvas(); };
  const book = () => { const p = pix(16, 13); return p.box(1, 1, 14, 11, '#378ab0').box(1, 1, 2, 11, '#27688a').box(5, 3, 8, 3, PAPER).box(3, 10, 12, 1, PAPER).outline().canvas(); };
  const door = (glass) => { const p = pix(40, 58); p.box(0, 0, 40, 58, LINE).box(1, 1, 38, 57, PAPER).box(5, 5, 30, 53, glass ? '#8c4038' : OAK[1]); if (glass) p.box(9, 9, 22, 28, '#f8cc62').box(9, 9, 22, 5, '#fff3bd').box(19, 9, 2, 28, '#8c4038'); else p.box(9, 9, 9, 18, OAK[2]).box(22, 9, 9, 18, OAK[2]).box(9, 31, 9, 22, OAK[2]).box(22, 31, 9, 22, OAK[2]); return p.box(31, 32, 3, 3, GOLD[3]).canvas(); };
  const tower = () => { const p = pix(38, 66); const F = ['#c0ab86', '#dccaa4', '#ede0c0', '#fbf2da']; return p.box(8, 14, 5, 46, OAK[3]).box(26, 28, 5, 32, '#c9a06a').box(8, 14, 1, 46, '#e6c48d').box(2, 57, 34, 8, F[1]).box(2, 57, 34, 2, F[3]).box(1, 9, 20, 7, F[2]).box(1, 9, 20, 2, F[3]).box(17, 27, 20, 6, F[2]).box(17, 27, 20, 2, F[3]).box(2, 40, 16, 17, F[1]).oval(10, 49, 5, 6, '#4a3036').box(33, 33, 1, 8, PAPER).oval(33, 43, 2, 2, '#d2574f').outline().canvas(); };
  const bowl = () => { const p = pix(20, 11); return p.box(2, 5, 16, 5, '#378ab0').box(1, 4, 18, 2, '#7ab8d0').oval(10, 4, 7, 2.5, '#a86a3c').box(6, 2, 3, 2, '#c98a4b').box(11, 3, 3, 1, '#e0a05c').rows(8, 7, ['a.aa', 'aaaa', 'a.aa'], { a: PAPER }).outline().canvas(); };

  const LEAVES = ['#34503a', '#456845', '#5b8354', '#7da068', '#a5c088'];
  const fern = () => { const p = pix(30, 44); p.box(14, 0, 2, 3, OAK[1]).line(14, 3, 8, 22, '#e8d9b4').line(15, 3, 21, 22, '#e8d9b4').box(7, 22, 16, 10, '#efe2c0').box(7, 22, 16, 1, PAPER).box(19, 22, 4, 10, '#cbb68c').box(9, 32, 12, 1, '#cbb68c').blobs([[8, 21, 5, 3.5], [15, 20, 6, 4], [22, 21, 5, 3.5]], LEAVES, .3); for (const [x, n] of [[4, 16], [9, 9], [14, 13], [20, 7], [25, 18]]) for (let i = 0; i < n; i++) { p.box(x, 22 + i, 1, 1, LEAVES[1]); if (i % 3 === 0) p.box(x - 1, 22 + i, 2, 2, LEAVES[2 + i % 2]); if (i % 3 === 1) p.box(x + 1, 22 + i, 2, 2, LEAVES[3]); } return p.outline().canvas(); };
  const vine = () => { const p = pix(44, 26); plank(p, 1, 9, 42, 4, OAK, false, 4); p.box(6, 3, 8, 6, '#b2603c').blobs([[10, 2, 5, 3]], LEAVES, .3).box(28, 4, 9, 5, '#efe2c0').blobs([[32, 3, 6, 3]], LEAVES, .3); for (const [x, n] of [[27, 11], [36, 15], [39, 8]]) for (let i = 0; i < n; i++) p.box(x + Math.round(Math.sin(i / 1.8)), 5 + i, 2, 1, LEAVES[1 + i % 3]); return p.outline().canvas(); };
  const fig = () => { const p = pix(38, 62), r = A.seeded(8); p.box(18, 26, 2, 24, OAK[2]).line(18, 34, 11, 24, OAK[2]).line(19, 30, 27, 20, OAK[2]); for (const [x, y] of [[18, 8], [10, 14], [27, 13], [7, 23], [18, 18], [30, 23], [13, 29], [25, 30], [19, 25]]) p.blobs([[x, y, 6.5, 5]], LEAVES, .12).line(x - 4, y + 1, x + 4, y - 2, LEAVES[3]); return p.box(10, 47, 18, 13, '#efe2c0').box(10, 47, 18, 2, PAPER).box(24, 47, 4, 13, '#cbb68c').box(12, 60, 14, 1, OAK[0]).outline().canvas(); };

  const paint = (w, h, wall, floor) => { const p = pix(w * T, h * T); wall(p); floor(p); const c = p.canvas(); return c; };
  const boards = (p, F, seed) => { const r = A.seeded(seed); for (let y = 64; y < p.h; y += 8) { let x = -Math.floor(r() * 40); while (x < p.w) { const l = 36 + Math.floor(r() * 34), k = 2 + Math.floor(r() * 2); for (let j = 0; j < 8 && y + j < p.h; j++) for (let i = 0; i < l; i++) if (x + i >= 0 && x + i < p.w) p.dot(x + i, y + j, j === 7 || i === l - 1 ? F[0] : j === 0 ? F[Math.min(4, k + 1)] : F[k]); p.box(Math.max(0, x + 4 + r() * (l - 16)), y + 3, 8, 1, F[1]); x += l; } } };
  const edges = (p, c, d) => p.box(0, 0, 6, p.h, c).box(6, 0, 2, p.h, d).box(p.w - 6, 0, 6, p.h, c).box(p.w - 8, 0, 2, p.h, d).box(0, p.h - 12, p.w, 12, c).box(0, p.h - 13, p.w, 2, d);

  const home = () => {
    const w = new Room({ name: 'home', w: 28, h: 16, start: [14.6, 8.4], light: [255, 247, 232], door: { x: 25, y: 4, to: 'shop' }, bugs: 1 });
    w.canvas = paint(28, 16, p => {
      p.box(0, 0, p.w, 64, '#98a981'); for (let y = 10; y < 50; y += 11) for (let x = (Math.floor(y / 11) % 2) * 10 + 8; x < p.w; x += 20) p.box(x, y, 1, 5, '#8a9c74').box(x - 2, y, 2, 1, '#8a9c74').box(x + 1, y + 2, 2, 1, '#8a9c74');
      p.box(0, 0, p.w, 4, OAK[1]).box(0, 4, p.w, 1, OAK[0]).box(0, 53, p.w, 9, PAPER).box(0, 53, p.w, 1, '#ffffff').box(0, 61, p.w, 1, '#cdb48c').box(0, 62, p.w, 2, OAK[0]);
    }, p => { boards(p, FLOOR, 6); edges(p, OAK[1], OAK[0]); });
    w.fog = [13 * T - 42, 6, 84, 24]; w.beam = true;
    w.add(view(), 13, 2.9, { flat: true });
    // Two framed pictures: a climbing wall and a volleyball
    const f1 = pix(24, 20); f1.box(0, 0, 24, 20, LINE).box(1, 1, 22, 18, OAK[1]).box(3, 3, 18, 14, '#a38679').blobs([[7, 7, 1.6, 1.6], [13, 5, 1.6, 1.6], [16, 10, 1.6, 1.6], [9, 13, 1.6, 1.6]], ['#d2574f', '#f7cf5f']); w.add(f1.canvas(), 18.2, 2.1, { flat: true });
    const f2 = pix(20, 20); f2.box(0, 0, 20, 20, LINE).box(1, 1, 18, 18, OAK[1]).box(3, 3, 14, 14, '#8cc0cc').oval(10, 10, 5, 5, PAPER).line(6, 9, 13, 7, '#378ab0').line(7, 13, 14, 12, '#f0b944'); w.add(f2.canvas(), 21, 2.4, { flat: true });
    w.add(A.indoors.rug(), 13, 13, { flat: true });
    w.add(A.indoors.bed(), 2.4, 7.4, { solid: [1, 4, 3, 3], act: 'nap', label: 'Nap on the bed', spot: [4, 6], perch: [0, 14] });
    w.add(plush(), 5.8, 5.4, { id: 'school', label: 'Bite the bear: Berkeley', solid: [5, 4, 2, 1], spot: [5, 7], perch: [0, 0], cuddle: true }); w.add(mat('BERKELEY'), 5.9, 6.7, { flat: true });
    w.add(A.indoors.shelf(), 8.4, 4.4, { id: 'random', label: 'Pull out a book: Random Stuff', solid: [7, 4, 3, 1], spot: [8, 5], top: { art: book(), x: 6, h: 57 }, perch: [-8, 57] });
    const frames = [sofa(0), sofa(1)]; w.add(frames[0], 13.4, 5.9, { id: 'about', label: 'Sit on Zach: About', frames, fps: .9, solid: [11, 4, 5, 2], spot: [13, 7], perch: [-3, 23], grumble: 'five more minutes.' }); w.add(mat('ABOUT ZACH'), 13.4, 7.2, { flat: true });
    w.add(stand(), 17.4, 5.6, { id: 'contact', label: 'Knock off the phone: Contact', solid: [16, 4, 2, 2], spot: [17, 7], top: { art: phone(), x: 0, h: 22 }, perch: [-8, 23] }); w.add(mat('CONTACT'), 17.6, 7.2, { flat: true });
    w.add(desk(), 21.2, 5.8, { id: 'resume', label: 'Knock off the paper: Resume', solid: [19, 4, 4, 2], spot: [21, 7], top: { art: page(), x: 11, h: 23 }, perch: [-6, 27] }); w.add(mat('RESUME'), 21.4, 7.2, { flat: true });
    w.add(door(), 25.5, 3.9, { flat: true, go: 'shop', label: 'Sneak next door: Game shop', spot: [25, 4] }); w.add(mat('GAME SHOP', '#f3e6c6', '#9d6c49'), 25.2, 5.5, { flat: true });
    const plant = w.add(A.indoors.plant(), 3, 14.6, { act: 'dig', label: 'Dig in the plant', solid: [2, 13, 2, 1], spot: [4, 13] }); plant.dug = A.indoors.plant(true);
    w.add(A.indoors.crate(), 7.4, 12, { act: 'box', label: 'Get in the box', solid: [6, 11, 2, 1], spot: [7, 12], perch: [0, 1] });
    w.add(tower(), 24.8, 13.2, { act: 'tower', label: 'Climb the cat tree', solid: [23, 12, 3, 1], spot: [24, 13], perch: [-8, 56] });
    w.add(bowl(), 20.6, 13.6, { act: 'eat', label: 'Eat', solid: [20, 13, 1, 1], spot: [20, 12] });
    // Greenery, and a lamp
    w.add(fern(), 22.9, 3.3, { flat: true }); w.add(fig(), 1.6, 11.6, { solid: [1, 10, 2, 1] }); w.add(vine(), 5.8, 1.9, { flat: true });
    w.glow(21, 3.4, 60, [255, 214, 150]);
    w.wand = [11, 11.2]; return w;
  };

  // ---- The game shop
  const cabinet = (body, screen) => frame => { const [d, m, l] = body, p = pix(46, 70); // an arcade machine; `screen` draws a 28 by 20 picture
    p.box(4, 12, 38, 56, m).box(4, 12, 4, 56, l).box(38, 12, 4, 56, d).box(2, 1, 42, 12, d).box(3, 2, 40, 10, '#fff0b8').box(3, 2, 40, 2, '#fffbe6'); for (let i = 0; i < 6; i++) p.box(7 + i * 6, 6, 3, 3, i % 2 ? m : '#e0a636');
    p.box(7, 14, 32, 24, LINE).box(9, 16, 28, 20, '#1d2438'); const s = pix(28, 20); screen(s, frame); p.put(s, 9, 16);
    p.box(1, 39, 44, 9, l).box(1, 46, 44, 2, d).box(11, 36, 2, 6, STONE[1]).oval(12, 35, 2.4, 2.4, '#d2574f').box(24, 41, 3, 3, '#f7cf5f').box(30, 41, 3, 3, '#7ddc9a').box(36, 41, 3, 3, '#8cc8dc').box(16, 52, 14, 11, d).box(18, 54, 4, 6, LINE).box(24, 54, 4, 6, LINE).box(19, 55, 2, 2, '#f7cf5f').box(25, 55, 2, 2, '#f7cf5f').box(4, 66, 38, 3, LINE);
    return p.outline().canvas(); };
  const SCREENS = {
    harvey: (p, f) => { p.box(5, 1, 18, 19, PAPER); for (let i = 0; i < 6; i++) p.box(7, 3 + i * 3, i % 3 === 2 ? 9 : 14, 1, '#8d8597'); p.box(7, 6, Math.min(14, f * 5), 1, '#d2574f').box(7, 12, Math.max(0, f * 5 - 6), 1, '#66a84c'); if (f > 1) p.box(17, 15, 5, 3, '#66a84c').box(18, 16, 1, 1, PAPER); },
    merge: (p, f) => { const c = ['#e07c68', '#7ab8d0', '#f7cf5f']; [3, 9, 15].forEach((y, i) => { p.line(1, y + 1, 14, 10, '#46506e').box(2 + f * 3, y + (9 - y) * (f * 3 / 13), 3, 3, c[i]); }); p.line(14, 10, 27, 10, '#46506e').box(13, 7, 6, 6, '#7ddc9a').box(20 + f * 2, 8, 2, 4, c[f % 3]); },
    airtable: (p, f) => { for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { const k = (x * 6 + f * 2 + y * 3) % 30 - 2; p.box(k, 2 + y * 4, 4, 2, ['#5f9fc0', '#8cc8dc', '#cfeaf2'][(x + y) % 3]); } },
    interns: (p, f) => { p.box(0, 16, 28, 4, '#7d4f3b').box(13, 15 - f * 3, 2, 2 + f * 3, '#66a84c'); if (f > 0) p.oval(10, 14 - f * 3, 3, 2, '#93c85e').oval(18, 13 - f * 3, 3, 2, '#93c85e'); p.oval(23, 4, 2, 2, '#f7cf5f'); },
  };
  const cover = (back, draw) => { const p = pix(30, 36); p.box(1, 1, 24, 34, back[1]).box(1, 1, 24, 1, back[2]).box(25, 3, 4, 32, back[0]); draw(p); return p.outline().canvas(); };
  const COVERS = {
    pandemic: () => cover(['#27466a', '#35608c', '#6f9cc4'], p => p.blobs([[8, 13, 5, 4], [10, 21, 3, 4], [18, 12, 5, 4], [18, 20, 3.4, 4.4]], ['#5e8a55', '#78a563', '#9cc077']).line(8, 13, 18, 12, '#f7cf5f').line(18, 12, 18, 20, '#f7cf5f').put(A.icons.pandemic, 5, 17).box(3, 3, 20, 5, '#d2574f').box(5, 5, 16, 1, PAPER)),
    money: () => cover(['#3b5f42', '#568456', '#86b27a'], p => p.put(A.icons.money, 5, 11).box(3, 3, 20, 5, '#f7cf5f').box(5, 5, 16, 1, INK).box(5, 30, 4, 2, GOLD[3]).box(11, 28, 4, 4, GOLD[3]).box(17, 25, 4, 7, GOLD[3])),
    website: () => cover(['#a8794f', '#e6c48d', '#fcecc4'], p => p.put(pix(14, 12).rows(0, 0, ['.K..........K.', 'KOK........KOK', 'KOPK......KPOK', 'KOPCKKKKKKCPOK', 'KCCCCOCCOCCCCK', 'KCCCCOCCOCCCCK', 'KCCCCCCCCCCCCK', 'KCCECCOOCCECCK', 'KCCECCOOCCECCK', 'KCPPCCPPCCPPCK', '.KCCCCCCCCCCK.', '..KKKKKKKKKK..'], { K: '#6b4238', C: '#fffcf8', O: '#ea9247', P: '#f7b7a8', E: '#3f2a2c' }), 6, 14).box(3, 3, 20, 5, '#5490a4').box(5, 5, 16, 1, PAPER).box(5, 29, 16, 1, INK).box(5, 31, 11, 1, INK)),
    art: () => cover(['#8e4f5f', '#c98291', '#ecb3b8'], p => p.put(A.icons.art, 5, 12).box(3, 3, 20, 5, PAPER).box(5, 5, 16, 1, INK).box(5, 30, 4, 3, '#d2574f').box(11, 30, 4, 3, '#f7cf5f').box(17, 30, 4, 3, '#378ab0')),
    game: () => cover(['#4b4458', '#8c86a0', '#b9b4c6'], p => p.rows(8, 11, ['.bbbbb..', 'bbbbbbb.', 'bb...bb.', '.....bb.', '...bbb..', '...bb...', '........', '...bb...', '...bb...'], { b: PAPER }).box(1, 25, 24, 5, GOLD[3]).line(3, 29, 6, 25, LINE).line(9, 29, 12, 25, LINE).line(15, 29, 18, 25, LINE).line(21, 29, 24, 25, LINE)),
  };
  const table = () => { const p = pix(54, 30), C = ['#c0ab86', '#dccaa4', '#ede0c0', '#fbf2da']; p.box(2, 6, 50, 23, C[1]); for (let x = 4; x < 52; x += 6) p.box(x, 9, 2, 20, C[0]); p.box(1, 2, 52, 7, C[2]).box(1, 2, 52, 1, C[3]).box(1, 8, 52, 1, C[0]); return p.outline().canvas(); };
  const till = () => { const p = pix(70, 48); p.box(2, 20, 66, 27, WOOD[1]); plank(p, 4, 25, 62, 20, WOOD, true, 8); p.box(1, 16, 68, 6, WOOD[4]).box(1, 21, 68, 1, WOOD[0]).box(42, 4, 19, 13, '#8c4038').box(42, 4, 19, 1, '#c9734f').box(45, 1, 13, 6, '#b4dcdc').box(47, 3, 6, 2, '#33596e').box(44, 10, 3, 2, PAPER).box(48, 10, 3, 2, PAPER).box(52, 10, 3, 2, PAPER).box(8, 9, 11, 8, '#f3bfcb').box(9, 6, 9, 3, '#8cc0cc').box(11, 5, 2, 2, '#d2574f').box(15, 6, 2, 1, '#f7cf5f'); return p.outline().canvas(); };
  const shelfOfGames = () => { const p = pix(58, 40); p.box(0, 0, 58, 40, LINE); plank(p, 1, 1, 56, 38, WOOD, false, 7); const c = ['#c4524a', '#378ab0', '#66a84c', '#f0b944', '#855c86', '#e6c48d', '#4b7a72']; for (let s = 0; s < 2; s++) { p.box(3, 4 + s * 18, 52, 14, '#432a30'); for (let x = 4, i = 0; x < 52; i++) { const w = 4 + Math.floor(A.hash(i, s + 3) * 6), h = 9 + Math.floor(A.hash(s, i) * 4); p.box(x, 18 + s * 18 - h, Math.min(w, 54 - x), h, c[Math.floor(A.hash(i, s + 11) * 7)]).box(x, 18 + s * 18 - h, 1, h, '#fff0ce'); x += w; } } return p.canvas(); };
  const oneGame = c => { const p = pix(22, 8); return p.box(1, 1, 20, 6, c).box(1, 1, 20, 1, '#fff0ce').box(6, 3, 9, 2, PAPER).outline().canvas(); };

  const shop = () => {
    const w = new Room({ name: 'shop', w: 34, h: 17, start: [16.9, 8.9], light: [246, 236, 218], door: { x: 16, y: 14, to: 'home' }, bugs: 0 });
    const RUG = ['#46603f', '#516d49', '#5b7851', '#6c8a5f'];
    w.canvas = paint(34, 17, p => {
      p.box(0, 0, p.w, 64, '#e6d8b4'); for (let x = 0; x < p.w; x += 12) p.box(x, 0, 5, 64, '#dccca4'); p.box(0, 0, p.w, 5, WOOD[1]).box(0, 5, p.w, 1, LINE); plank(p, 0, 40, p.w, 22, WOOD, true, 8); p.box(0, 39, p.w, 2, WOOD[4]).box(0, 62, p.w, 2, LINE);
    }, p => { // dark boards under one long woven rug
      boards(p, FLOOR, 12); const x = 40, y = 84, W = p.w - 80, H = p.h - 118;
      for (let i = y + 1; i < y + H; i += 4) p.box(x - 5, i, W + 10, 2, '#efe2c0');
      p.box(x, y, W, H, RUG[0]).box(x + 2, y + 2, W - 4, H - 4, RUG[2]).box(x + 7, y + 7, W - 14, H - 14, '#e6d8b4').box(x + 9, y + 9, W - 18, H - 18, RUG[2]);
      for (let j = y + 24, n = 0; j < y + H - 14; j += 16, n++) for (let i = x + 24 + n % 2 * 16; i < x + W - 16; i += 32) for (let k = -3; k <= 3; k++) p.box(i - 3 + Math.abs(k), j + k, 7 - 2 * Math.abs(k), 1, RUG[1]);
      edges(p, WOOD[1], LINE); });
    w.add(shelfOfGames(), 4, 2.9, { flat: true });
    w.add(till(), 4, 6, { act: 'till', label: 'Sit on the till', solid: [2, 4, 5, 2], spot: [4, 6], perch: [15, 44] });
    // Work: four arcade machines, newest first
    const machine = (x, id, name, dates, body, label) => { const make = cabinet(body, SCREENS[id]), frames = [0, 1, 2, 3].map(make); w.add(frames[0], x, 6, { id, label, frames, fps: 2, solid: [Math.floor(x - 1.4), 4, 3, 2], spot: [Math.floor(x), 7], perch: [0, 24], back: true, play: true }); w.add(mat(name, '#f1d9a6', body[1], dates), x, 7.75, { flat: true }); w.glow(x, 3.4, 52, [255, 226, 170], .03); w.glow(x, 6.6, 50, [190, 210, 190], .04); };
    machine(10.5, 'harvey', 'HARVEY AI', '2025-NOW', ['#7e4028', '#b2603c', '#d58b5e'], 'Level 4: Harvey AI'); machine(16.5, 'merge', 'MERGE', '2024-2025', ['#2f4f55', '#457076', '#74a09c'], 'Level 3: Merge');
    machine(22.5, 'airtable', 'AIRTABLE', '2022-2024', ['#86682c', '#bd9444', '#e2c077'], 'Level 2: Airtable'); machine(28.8, 'interns', 'INTERNSHIPS', '2020-2022', ['#3b5f42', '#568456', '#86b27a'], 'Level 1: Internships');
    // Projects: five boxed games
    [['pandemic', 'PANDEMIC WEB', 'Pandemic Web'], ['money', 'BIG MONEY', 'Big Money'], ['website', 'THIS WEBSITE', 'Personal Website'], ['art', 'ART PORTFOLIO', 'Art Portfolio'], ['game', 'GAME (WIP)', 'Game (WIP)']].forEach(([id, name, label], i) => { const x = 4.9 + i * 6.05; w.add(table(), x, 11.4, { id, label: `Knock it over: ${label}`, project: true, solid: [Math.floor(x - 1.5), 10, 3, 1], spot: [Math.floor(x), 12], top: { art: COVERS[id](), x: 5, h: 22 }, perch: [-15, 22] }); w.add(mat(name), x, 12.55, { flat: true }); w.glow(x, 10, 56, [255, 214, 160]); });
    // A pile that is asking for it
    const pile = ['#c4524a', '#378ab0', '#66a84c', '#f0b944', '#855c86', '#e07c68', '#4b7a72']; w.pile = pile.map((c, i) => ({ art: oneGame(c), x: 31.6 * T + (i % 2 ? 1 : -1), y: 15 * T, h: i * 6, vx: 0, vy: 0, vh: 0, turn: 0, spin: 0 })); 
    w.add(pix(20, 4).canvas(), 31.6, 15, { act: 'topple', label: 'Lean on the pile', solid: [30, 14, 3, 1], spot: [29, 14], tall: 44 });
    w.add(A.indoors.plant(), 2.4, 15.4, { solid: [1, 14, 2, 1] });
    w.add(mat('HOME', '#f3e6c6', '#9d6c49'), 17, 15.6, { flat: true, go: 'home', label: 'Back home', spot: [16, 14] });
    return w;
  };
  return { T, home, shop, feather: () => { const p = pix(12, 14); return p.rows(3, 1, ['..N..', '..Y..', '.OOO.', 'OOWOO', 'BOWOB', 'BBWBB', 'BBWBB', '.BWB.', '..B..'], { N: LINE, Y: '#f7cf5f', O: '#ea9247', W: PAPER, B: '#378ab0' }).outline().canvas(); } };
})();
