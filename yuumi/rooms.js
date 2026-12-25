// Three rooms in a row, joined by open doorways: past experience, the apartment, and projects.
// Positions are in tiles of 16 dots. A thing stands with the middle of its base at (x, y).
const Rooms = (() => {
  const A = Art, T = 16, { pix, WOOD, GOLD, STONE, LINE, plank } = A, PAPER = '#fff6dd';
  const OAK = ['#4f3022', '#68412c', '#83553a', '#9d6c49', '#bd8c61'], FLOOR = ['#6e4631', '#87593d', '#9d6b49', '#ab7852', '#bf8c62'], GREEN = ['#3f5a41', '#4d6b4b', '#62815a', '#87a378'], INK = '#4a2a2c', CREAM = '#f3e6c6';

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
    const p = pix(108, 58), S = ['#b59f7a', '#d3c09a', '#ebdcba', '#fbf2da'];
    p.box(5, 7, 98, 32, S[2]).box(5, 7, 98, 2, S[3]).box(37, 9, 1, 26, S[1]).box(70, 9, 1, 26, S[1]).box(2, 35, 104, 17, S[1]).box(2, 35, 104, 2, S[3]).box(0, 20, 12, 32, S[2]).box(0, 20, 12, 2, S[3]).box(96, 20, 12, 32, S[1]).box(96, 20, 12, 2, S[3]).box(5, 52, 6, 5, WOOD[1]).box(97, 52, 6, 5, WOOD[1]);
    const b = pix(108, 58), Q = ['#4f3222', '#6b452d', '#87593a', '#c9a67c']; b.blobs([[18, 30, 8, 6.5]], ['#dfcfae', '#efe2c4', PAPER, '#ffffff']);
    b.blobs([[77, 34, 12, 8], [58, 33 - up, 20, 10 + up], [38, 32 - up, 15, 11 + up], [29, 33, 9, 8]], Q).box(21, 36, 67, 11, Q[1]); for (let x = 25; x < 86; x += 11) b.box(x, 28 - (x < 62 ? 2 : 0), 2, 19, Q[3]); for (let x = 22; x < 88; x += 3) b.box(x, 47, 1, 2, Q[3]);
    b.box(88, 34, 7, 4, PAPER).box(88, 39, 7, 4, PAPER).box(93, 33, 3, 5, '#e6955a').box(93, 38, 3, 5, '#e6955a'); return p.outline().put(b.outline(), 0, 0).canvas(); // two socks
  };
  const desk = () => { const p = pix(66, 44); p.box(2, 24, 62, 19, OAK[1]).box(5, 27, 15, 6, OAK[3]).box(5, 35, 15, 6, OAK[3]).box(11, 29, 3, 2, GOLD[2]).box(11, 37, 3, 2, GOLD[2]).box(23, 26, 37, 18, null).box(60, 26, 4, 17, OAK[1]); plank(p, 1, 14, 64, 11, OAK, false, 6); p.box(1, 24, 64, 2, OAK[4]).box(8, 1, 25, 15, '#4a4155').box(10, 3, 21, 11, '#2c3f5e').box(12, 5, 8, 1, '#7ddc9a').box(12, 7, 13, 1, '#8cc8dc').box(14, 9, 9, 1, '#f7cf5f').box(12, 11, 6, 1, '#f3a6b4').box(6, 16, 29, 4, '#8c86a0').box(8, 17, 25, 1, '#5b5668').box(57, 8, 5, 8, '#e07c68').box(62, 10, 2, 4, '#e07c68'); return p.outline().canvas(); };
  const page = () => { const p = pix(15, 19); return p.box(1, 1, 13, 17, PAPER).box(3, 3, 7, 1, '#9a4a17').box(3, 5, 9, 1, '#b59a78').box(3, 7, 9, 1, '#b59a78').box(3, 9, 8, 1, '#b59a78').box(3, 11, 9, 1, '#b59a78').box(3, 14, 6, 1, '#b59a78').outline().canvas(); };
  const stand = () => { const p = pix(30, 28); p.box(4, 9, 3, 18, OAK[1]).box(23, 9, 3, 18, OAK[0]).box(4, 18, 22, 2, OAK[1]); plank(p, 1, 3, 28, 7, OAK, false, 5); return p.outline().canvas(); };
  const phone = () => { const p = pix(24, 17); return p.box(4, 7, 15, 9, '#b8453f').box(4, 7, 15, 1, '#dc7564').oval(11, 11, 3, 3, PAPER).dot(11, 11, LINE).box(2, 2, 19, 3, '#8c3036').box(1, 2, 5, 5, '#8c3036').box(17, 2, 5, 5, '#8c3036').outline().canvas(); };
  const plush = () => { const p = pix(32, 36); return p.blobs([[10, 31, 5, 4], [22, 31, 5, 4], [16, 24, 9, 9], [7, 23, 3.4, 6], [25, 23, 3.4, 6], [9, 5, 3.6, 3.6], [23, 5, 3.6, 3.6], [16, 11, 9.5, 8.5]], GOLD, .1).box(9, 19, 14, 9, '#35557c').box(9, 19, 14, 1, '#4c78a4').rows(13, 21, ['bbb', 'b..', 'b..', 'b..', 'bbb'], { b: '#f7cf5f' }).oval(16, 14, 4, 3, GOLD[4]).box(15, 12, 3, 2, LINE).box(11, 9, 2, 2, LINE).box(20, 9, 2, 2, LINE).outline().canvas(); };
  const book = () => { const p = pix(16, 13); return p.box(1, 1, 14, 11, '#378ab0').box(1, 1, 2, 11, '#27688a').box(5, 3, 8, 3, PAPER).box(3, 10, 12, 1, PAPER).outline().canvas(); };
  const tower = () => { const p = pix(38, 66); const F = ['#c0ab86', '#dccaa4', '#ede0c0', '#fbf2da']; return p.box(8, 14, 5, 46, OAK[3]).box(26, 28, 5, 32, '#c9a06a').box(8, 14, 1, 46, '#e6c48d').box(2, 57, 34, 8, F[1]).box(2, 57, 34, 2, F[3]).box(1, 9, 20, 7, F[2]).box(1, 9, 20, 2, F[3]).box(17, 27, 20, 6, F[2]).box(17, 27, 20, 2, F[3]).box(2, 40, 16, 17, F[1]).oval(10, 49, 5, 6, '#4a3036').box(33, 33, 1, 8, PAPER).oval(33, 43, 2, 2, '#d2574f').outline().canvas(); };
  const wheel = turn => { // an exercise wheel, drawn at one of six steps of its turn
    const p = pix(56, 60), c = 28, m = 27; p.box(10, 54, 36, 5, OAK[1]).box(10, 54, 36, 1, OAK[3]).line(28, 27, 14, 54, OAK[0], 3).line(28, 27, 40, 54, OAK[0], 3);
    for (let y = 1; y < 54; y++) for (let x = 1; x < 55; x++) { const d = Math.hypot(x - c, y - m), a = Math.atan2(y - m, x - c) / (Math.PI * 2) * 20 + 20 + turn / 6; if (d < 26 && d >= 23) p.dot(x, y, d >= 25 ? GREEN[0] : GREEN[2]); else if (d < 23 && d >= 19) p.dot(x, y, a % 1 < .3 ? '#b59a78' : d >= 22 ? '#cbb68c' : '#e6d6ae'); }
    return p.oval(c, m, 2, 2, GOLD[3]).outline().canvas(); };
  const arcade = f => { // a cat chases a dot across the screen
    const p = pix(34, 54); p.box(2, 1, 30, 51, GREEN[1]).box(2, 1, 3, 51, GREEN[2]).box(29, 1, 3, 51, GREEN[0]).box(4, 3, 26, 8, '#f3d77c').box(4, 3, 26, 1, PAPER).box(8, 6, 2, 2, '#b8453f').box(13, 5, 8, 4, '#b8453f').box(15, 6, 1, 1, PAPER).box(18, 6, 1, 1, PAPER).box(24, 6, 2, 2, '#b8453f');
    p.box(5, 13, 24, 18, '#2f2938').box(7, 14, 20, 15, f ? '#1d3a4c' : '#1b3547').rows(9 + f * 3, 20, ['K..K.....', 'CCCC....C', 'CECECCCCC', 'CCCCCCCC.', '..C.C.C.C'], { C: PAPER, K: '#ea9247', E: '#3f2a2c' }).box(22 + f * 2, 23, 2, 2, '#ff5a4a').box(7, 26, 20, 1, '#7da068');
    return p.box(3, 32, 28, 7, OAK[2]).box(3, 32, 28, 1, OAK[4]).box(9, 31, 2, 4, '#2f2938').oval(9.5, 30, 2, 2, '#d2574f').box(18, 34, 3, 2, '#f7cf5f').box(23, 34, 3, 2, '#378ab0').box(12, 43, 10, 6, GREEN[0]).box(14, 45, 2, 2, GOLD[3]).box(18, 45, 2, 2, GOLD[3]).box(3, 52, 28, 1, LINE).outline().canvas(); };
  const bowl = () => { const p = pix(20, 11); return p.box(2, 5, 16, 5, '#378ab0').box(1, 4, 18, 2, '#7ab8d0').oval(10, 4, 7, 2.5, '#a86a3c').box(6, 2, 3, 2, '#c98a4b').box(11, 3, 3, 1, '#e0a05c').rows(8, 7, ['a.aa', 'aaaa', 'a.aa'], { a: PAPER }).outline().canvas(); };

  const expedition = () => { // a numbered monolith over the sea, with somebody small in front of it
    const p = pix(38, 46); p.box(0, 0, 38, 46, LINE).box(1, 1, 36, 44, '#b98f45').box(3, 3, 32, 40, '#1c2031'); ['#232840', '#33304b', '#4f3b56', '#7c4d5c', '#ad6a5e', '#d99a6c'].forEach((c, i) => p.box(3, 6 + i * 5, 32, 5, c)); p.box(3, 34, 32, 9, '#2a3a50'); for (const [x, y, w] of [[5, 36, 6], [26, 37, 7], [8, 40, 9], [22, 41, 8]]) p.box(x, y, w, 1, '#4d6680');
    p.poly([[12, 8], [25, 6], [27, 35], [10, 35]], '#12131d').poly([[12, 8], [14, 8], [12, 35], [10, 35]], '#3a3a52'); for (const x of [13, 20]) p.rows(x, 12, ['aaaaa', '....a', '....a', '.aaaa', '....a', '....a', 'aaaaa'], { a: '#ffd876' });
    p.box(17, 28, 3, 6, '#f1e7dc').box(17, 26, 3, 2, '#d8c3b4').box(16, 32, 5, 2, '#f1e7dc').box(15, 36, 7, 1, '#ffd876').box(17, 38, 3, 1, '#c9a25a'); for (const [x, y] of [[6, 9], [9, 17], [30, 12], [32, 21], [7, 26], [29, 29], [23, 24], [5, 32], [32, 5], [26, 40]]) p.box(x, y, 2, 1, '#d2434a').dot(x, y + 1, '#f0a0a0'); return p.canvas(); };
  const rift = () => { // a magic cat riding a spell book, in blue and gold
    const p = pix(38, 46); p.box(0, 0, 38, 46, LINE).box(1, 1, 36, 44, '#c8a45a').box(2, 2, 34, 42, '#5b4524').box(3, 3, 32, 40, '#0b1a2c'); p.oval(18.5, 21, 14, 14, '#12395a').oval(18.5, 21, 12, 12, '#0f2a45').oval(18.5, 21, 9.5, 9.5, '#1a5a80'); for (const [x, y] of [[18, 5], [4, 21], [33, 21]]) p.poly([[x + .5, y - 3], [x + 3.5, y + .5], [x + .5, y + 4], [x - 2.5, y + .5]], '#e5c879');
    p.rows(12, 11, ['.K..........K.', 'KOK........KOK', 'KOPK......KPOK', 'KOPCKKKKKKCPOK', 'KCCCCOCCOCCCCK', 'KCCCCOCCOCCCCK', 'KCCCCCCCCCCCCK', 'KCCECCOOCCECCK', 'KCCECCOOCCECCK', 'KCPPCCPPCCPPCK', '.KCCCCCCCCCCK.', '..KKKKKKKKKK..'], { K: '#2b2230', C: '#fffcf8', O: '#ea9247', P: '#f7b7a8', E: '#2f7fb0' });
    p.poly([[6, 25], [18, 23], [19, 23], [32, 25], [32, 31], [19, 30], [18, 30], [6, 31]], '#7a4a9c').poly([[7, 24], [18, 22], [18, 28], [7, 29]], '#fdf3d6').poly([[20, 22], [31, 24], [31, 29], [20, 28]], '#efdfb4').box(9, 26, 7, 1, '#6bb6d8').box(22, 26, 7, 1, '#6bb6d8').box(18, 22, 2, 8, '#c8a45a'); for (const [x, y] of [[8, 34], [14, 36], [19, 34], [24, 37], [30, 34], [7, 12], [30, 10], [11, 39], [27, 40]]) p.dot(x, y - 1, '#8fe3ff').box(x - 1, y, 3, 1, '#8fe3ff').dot(x, y + 1, '#8fe3ff'); return p.canvas(); };
  const racquet = () => { const p = pix(22, 46); p.oval(10.5, 13, 9, 12, GREEN[1]).oval(10.5, 13, 7, 10, '#fbf4de'); for (let y = 4; y < 23; y += 3) for (let x = 3; x < 19; x++) if (((x - 10.5) / 7) ** 2 + ((y - 13) / 10) ** 2 <= 1) p.dot(x, y, '#c9bf9c'); for (let x = 5; x < 18; x += 3) for (let y = 3; y < 23; y++) if (((x - 10.5) / 7) ** 2 + ((y - 13) / 10) ** 2 <= 1) p.dot(x, y, '#c9bf9c'); return p.line(6, 23, 9, 29, GREEN[1], 2).line(14, 23, 11, 29, GREEN[1], 2).box(9, 28, 4, 5, GREEN[2]).box(9, 32, 4, 12, OAK[1]).box(9, 34, 4, 1, OAK[3]).box(9, 37, 4, 1, OAK[3]).box(9, 40, 4, 1, OAK[3]).outline().canvas(); };
  const popcorn = () => pix(14, 15).blobs([[4, 4, 3, 3], [9, 3, 3, 3], [7, 5, 3.4, 3]], ['#d9b45c', '#f4dc93', PAPER]).box(2, 6, 10, 8, PAPER).box(2, 6, 2, 8, '#b8453f').box(6, 6, 2, 8, '#b8453f').box(10, 6, 2, 8, '#b8453f').outline().canvas();
  const takeout = () => pix(17, 16).box(5, 1, 7, 1, STONE[1]).box(4, 2, 1, 4, STONE[1]).box(12, 2, 1, 4, STONE[1]).box(1, 5, 15, 3, PAPER).box(2, 8, 13, 7, '#efe2c0').box(2, 5, 13, 1, '#ffffff').oval(8, 10, 2.4, 2.4, '#b8453f').outline().canvas();
  const notebook = () => pix(22, 12).box(1, 3, 20, 8, GREEN[1]).box(2, 2, 9, 8, PAPER).box(11, 2, 9, 8, '#f3e3bd').box(10, 2, 1, 8, '#cbb68c').box(4, 4, 5, 1, '#b59a78').box(4, 6, 5, 1, '#b59a78').box(13, 4, 5, 1, '#b59a78').line(14, 8, 19, 5, GOLD[2]).outline().canvas();
  const coffeeTable = () => { const p = pix(52, 26); p.box(4, 14, 4, 11, OAK[1]).box(44, 14, 4, 11, OAK[1]).box(8, 18, 36, 2, OAK[0]); plank(p, 1, 3, 50, 12, OAK, false, 5); return p.box(1, 14, 50, 3, OAK[1]).outline().canvas(); };
  const fridge = () => { const p = pix(34, 60), C = ['#c4b590', '#ddcfa9', '#efe4c4', '#fbf4de']; p.box(2, 1, 30, 56, C[2]).box(2, 1, 30, 2, C[3]).box(28, 1, 4, 56, C[1]).box(2, 21, 30, 2, C[0]).box(5, 8, 2, 9, OAK[2]).box(5, 27, 2, 13, OAK[2]).box(4, 57, 4, 2, LINE).box(26, 57, 4, 2, LINE); return p.box(11, 5, 8, 11, PAPER).box(12, 7, 5, 1, '#b8453f').box(12, 9, 6, 1, '#b59a78').box(12, 11, 4, 1, '#b59a78').box(14, 4, 2, 2, '#b8453f').box(20, 9, 6, 7, '#a8c29a').box(22, 8, 2, 2, GOLD[3]).box(12, 27, 13, 9, '#f3d77c').box(14, 29, 9, 1, OAK[2]).box(14, 32, 6, 1, OAK[2]).box(17, 26, 2, 2, GREEN[1]).box(11, 40, 7, 8, PAPER).box(12, 42, 5, 1, '#b59a78').box(12, 44, 4, 1, '#b59a78').box(13, 39, 2, 2, '#b8453f').outline().canvas(); };

  const LEAVES = ['#34503a', '#456845', '#5b8354', '#7da068', '#a5c088'];
  const palm = dug => { // arching fronds over a slim trunk, in a cream pot
    const p = pix(64, 78), cx = 32, cy = 26;
    for (let y = cy; y < 62; y++) { const x = cx - 2 + Math.round(Math.sin((y - cy) / 14) * 2); p.box(x, y, 4, 1, y % 4 ? OAK[3] : OAK[1]).box(x, y, 1, 1, OAK[4]); }
    for (const [ex, ey, lift, k] of [[8, 20, 13, 1], [56, 20, 13, 1], [3, 36, 20, 2], [61, 36, 20, 2], [20, 5, 5, 2], [45, 5, 5, 2], [13, 46, 22, 3], [51, 46, 22, 3]]) { // each frond is a curve with leaflets hanging off it
      const mx = (cx + ex) / 2, my = Math.min(cy, ey) - lift / 2;
      for (let i = 0; i <= 40; i++) { const t = i / 40, x = (1 - t) ** 2 * cx + 2 * t * (1 - t) * mx + t * t * ex, y = (1 - t) ** 2 * cy + 2 * t * (1 - t) * my + t * t * ey, l = Math.sin(Math.min(1, t * 1.15 + .1) * Math.PI) * 6 + 1; if (i % 3 !== 2) p.line(x, y, x + Math.sign(ex - cx) * 2, y + l, LEAVES[i % 3 ? k - 1 : k]); p.box(x, y, 1, 1, LEAVES[k + 1]); }
    }
    p.box(20, 60, 24, 4, '#efe2c0').box(20, 60, 24, 1, PAPER).box(22, 64, 20, 12, '#e3d3ab').box(37, 64, 5, 12, '#cbb68c').box(24, 68, 13, 1, '#cbb68c'); if (dug) p.oval(17, 75, 5, 2.5, '#5a392c').oval(46, 75, 4.5, 2, '#5a392c').oval(32, 60, 7, 2, '#5a392c');
    return p.outline().canvas();
  };

  const paint = (w, h, wall, floor) => { const p = pix(w * T, h * T); wall(p); floor(p); const c = p.canvas(); return c; };
  const boards = (p, F, seed) => { const r = A.seeded(seed); for (let y = 64; y < p.h; y += 8) { let x = -Math.floor(r() * 40); while (x < p.w) { const l = 36 + Math.floor(r() * 34), k = 2 + Math.floor(r() * 2); for (let j = 0; j < 8 && y + j < p.h; j++) for (let i = 0; i < l; i++) if (x + i >= 0 && x + i < p.w) p.dot(x + i, y + j, j === 7 || i === l - 1 ? F[0] : j === 0 ? F[Math.min(4, k + 1)] : F[k]); p.box(Math.max(0, x + 4 + r() * (l - 16)), y + 3, 8, 1, F[1]); x += l; } } };
  const edges = (p, c, d) => p.box(0, 0, 6, p.h, c).box(6, 0, 2, p.h, d).box(p.w - 6, 0, 6, p.h, c).box(p.w - 8, 0, 2, p.h, d).box(0, p.h - 12, p.w, 12, c).box(0, p.h - 13, p.w, 2, d);

  const home = () => {
    const w = new Room({ name: 'home', w: 33, h: 16, start: [14.6, 8.4], light: [255, 247, 232] });
    w.canvas = paint(33, 16, p => {
      p.box(0, 0, p.w, 64, '#98a981'); for (let y = 10; y < 50; y += 11) for (let x = (Math.floor(y / 11) % 2) * 10 + 8; x < p.w; x += 20) p.box(x, y, 1, 5, '#8a9c74').box(x - 2, y, 2, 1, '#8a9c74').box(x + 1, y + 2, 2, 1, '#8a9c74');
      p.box(0, 0, p.w, 4, OAK[1]).box(0, 4, p.w, 1, OAK[0]).box(0, 53, p.w, 9, PAPER).box(0, 53, p.w, 1, '#ffffff').box(0, 61, p.w, 1, '#cdb48c').box(0, 62, p.w, 2, OAK[0]);
    }, p => { boards(p, FLOOR, 6); edges(p, OAK[1], OAK[0]); });
    w.fog = [13 * T - 42, 6, 84, 24]; w.beam = 13 * T - 44;
    w.add(view(), 13, 2.9, { flat: true });
    // What Zach likes: climbing, two games, tennis and volleyball
    const f1 = pix(24, 20); f1.box(0, 0, 24, 20, LINE).box(1, 1, 22, 18, OAK[1]).box(3, 3, 18, 14, '#a38679').blobs([[7, 7, 1.6, 1.6], [13, 5, 1.6, 1.6], [16, 10, 1.6, 1.6], [9, 13, 1.6, 1.6]], ['#d2574f', '#f7cf5f']); w.add(f1.canvas(), 23.1, 2.3, { flat: true });
    w.add(expedition(), 18.1, 3.05, { flat: true }); w.add(rift(), 20.7, 3.05, { flat: true }); w.add(racquet(), 25.3, 3.2, { flat: true });
    w.add(A.things.ball(), 23.4, 10.3, { act: 'ball', label: 'Bat the volleyball', roll: { vx: 0, vy: 0, turn: 0 }, spot: [22, 10] });
    w.add(A.indoors.rug(), 13.3, 14.3, { flat: true });
    w.add(A.indoors.bed(), 2.4, 7.4, { solid: [1, 4, 3, 3], act: 'nap', label: 'Nap on the bed', spot: [4, 6], perch: [0, 14], tops: [[-12, 12, 12, -15]] });
    w.add(plush(), 5.8, 5.4, { id: 'school', label: 'Berkeley', trick: 'Bite the bear', solid: [5, 4, 2, 1], spot: [5, 7], perch: [0, 0], cuddle: true }); w.add(mat('BERKELEY'), 5.9, 6.7, { flat: true });
    w.add(A.indoors.shelf(), 8.2, 4.4, { id: 'books', tops: [[-20, 20, 57]], label: 'Top of mind books', trick: 'Pull out a book', solid: [7, 4, 3, 1], spot: [8, 5], top: { art: book(), x: 6, h: 57 }, perch: [-8, 57] }); w.add(mat('BOOKS'), 8.4, 5.6, { flat: true });
    const frames = [sofa(0), sofa(1)]; w.add(frames[0], 13.3, 6.2, { id: 'about', tops: [[-32, 28, 26]], label: 'About Zach', trick: 'Sit on him', frames, fps: .9, solid: [10, 4, 7, 2], spot: [13, 7], perch: [-3, 26], grumble: 'five more minutes.' }); w.add(mat('ABOUT ZACH'), 13.3, 7.4, { flat: true });
    w.add(stand(), 18.6, 5.6, { id: 'contact', tops: [[-11, 11, 23]], label: 'Contact', trick: 'Knock off the phone', solid: [17, 4, 3, 2], spot: [18, 7], top: { art: phone(), x: 0, h: 22 }, perch: [-8, 23] }); w.add(mat('CONTACT'), 18.6, 7.4, { flat: true });
    w.add(desk(), 23.2, 5.8, { id: 'resume', tops: [[-28, 28, 27]], label: 'Resume', trick: 'Knock off the paper', solid: [21, 4, 5, 2], spot: [23, 7], top: { art: page(), x: 11, h: 23 }, perch: [-6, 27] }); w.add(mat('RESUME'), 23.2, 7.4, { flat: true });
    // What Zach is into right now
    w.add(A.indoors.tv(), 27.7, 6, { id: 'movies', tops: [[-22, 22, 42]], label: 'Top of mind movies', trick: 'Knock off the popcorn', solid: [26, 4, 4, 2], spot: [27, 7], top: { art: popcorn(), x: 7, h: 42 }, perch: [-10, 42] }); w.add(mat('MOVIES'), 27.7, 7.4, { flat: true }); w.glow(27.4, 5, 44, [190, 215, 220]);
    w.add(fridge(), 31, 5.8, { id: 'eats', tops: [[-11, 11, 56]], label: 'Top of mind restaurants', trick: 'Knock off the takeout', solid: [30, 4, 2, 2], spot: [30, 7], top: { art: takeout(), x: 7, h: 57 }, perch: [-8, 56] }); w.add(mat('EATS'), 31, 7.4, { flat: true });
    w.add(coffeeTable(), 15.4, 12.4, { id: 'thoughts', tops: [[-20, 20, 20]], label: 'Thoughts', trick: 'Knock off the notebook', solid: [14, 11, 3, 1], spot: [15, 13], top: { art: notebook(), x: 9, h: 20 }, perch: [-12, 20] }); w.add(mat('THOUGHTS'), 15.4, 13.7, { flat: true });
    const plant = w.add(palm(), 2.9, 14.9, { act: 'dig', label: 'Dig in the palm', solid: [2, 14, 2, 1], spot: [4, 14] }); plant.dug = palm(true);
    w.add(A.indoors.crate(), 7.4, 12, { act: 'box', label: 'Get in the box', solid: [6, 11, 2, 1], spot: [7, 12], perch: [0, 1] });
    w.add(tower(), 29.6, 13.2, { act: 'tower', tops: [[2, 14, 37], [-14, -2, 56]], label: 'Climb the cat tree', solid: [28, 12, 3, 1], spot: [29, 13], perch: [-8, 56] });
    const turns = [0, 1, 2, 3, 4, 5].map(wheel), run = w.add(turns[0], 20.5, 13.9, { act: 'wheel', label: 'Run on the wheel', solid: [19, 13, 3, 1], spot: [18, 13] }); run.turns = turns;
    const demo = [arcade(0), arcade(1)]; w.add(demo[0], 26.6, 13, { id: 'games', tops: [[-10, 10, 52]], label: 'Top of mind games', frames: demo, fps: 1.6, solid: [25, 12, 3, 1], spot: [26, 13] }); w.add(mat('GAMES'), 26.6, 14.5, { flat: true }); w.glow(26.6, 11, 40, [190, 215, 220]);
    w.add(bowl(), 23.6, 12.6, { act: 'eat', label: 'Eat', solid: [23, 12, 1, 1], spot: [22, 12] });
    w.glow(21, 3.4, 60, [255, 214, 150]);
    w.wand = [10.6, 11.2]; return w;
  };

  // ---- Past experience: a stand with a logo for each job, newest nearest the apartment
  const block = (n, logo) => { const p = pix(n + 7, n + 3); p.box(n + 1, 3, 4, n - 2, OAK[1]).box(1, 1, n, n, PAPER); const c = p.outline().canvas(); c.logos = [[logo, 1, 1, n]]; return c; };
  const plinth = extra => { const p = pix(72, extra ? 58 : 32), y = extra ? 26 : 0; p.box(4, y + 8, 64, 22, OAK[1]); plank(p, 6, y + 10, 60, 18, OAK, true, 8); p.box(1, y + 2, 70, 7, OAK[3]).box(1, y + 2, 70, 2, OAK[4]).box(1, y + 8, 70, 1, OAK[0]).box(3, y + 28, 66, 3, OAK[0]).outline(); if (extra) p.box(5, 1, 30, 1, LINE).box(4, 2, 1, 26, LINE).box(33, 4, 3, 24, OAK[1]).box(36, 3, 1, 25, LINE).box(33, 3, 3, 1, LINE); const c = p.canvas(); if (extra) c.logos = [[extra, 5, 2, 28]]; return c; };
  const skyline = () => { const p = pix(74, 38); p.box(0, 0, 74, 38, LINE).box(1, 1, 72, 36, PAPER).box(4, 4, 66, 28, '#f0c99a').box(4, 4, 66, 9, '#a9cfcf').box(4, 13, 66, 5, '#d9d6b4'); for (let x = 4, i = 0; x < 70; i++) { const w = 5 + Math.floor(A.hash(i, 4) * 5), h = 8 + Math.floor(A.hash(i, 9) * 12), k = Math.min(w, 70 - x); p.box(x, 32 - h, k, h, ['#5d7566', '#7a8f78', '#8c7560'][i % 3]); for (let y = 34 - h; y < 31; y += 3) for (let c = x + 1; c < x + k - 1; c += 2) if (A.hash(c, y) > .5) p.dot(c, y, '#f8dc8c'); x += w; } for (let y = 0; y < 22; y++) p.box(36 - y / 6, 10 + y, 1 + y / 3, 1, '#ece2c8'); return p.box(24, 4, 2, 28, PAPER).box(48, 4, 2, 28, PAPER).box(1, 33, 72, 4, OAK[3]).box(1, 36, 72, 1, OAK[1]).canvas(); };
  const corkboard = () => pix(44, 28).box(0, 0, 44, 28, LINE).box(1, 1, 42, 26, OAK[1]).box(3, 3, 38, 22, '#c39a68').box(6, 6, 9, 11, PAPER).box(8, 8, 5, 1, '#b59a78').box(8, 10, 5, 1, '#b59a78').box(18, 5, 8, 8, '#f3d77c').box(29, 7, 9, 7, '#a8c29a').box(19, 16, 11, 7, PAPER).box(21, 18, 7, 1, '#b59a78').box(33, 17, 6, 6, '#e3a98c').dot(10, 6, '#b8453f').dot(22, 5, '#b8453f').dot(33, 7, '#b8453f').canvas();
  const rack = () => { const p = pix(40, 40); p.box(5, 20, 4, 19, OAK[1]).box(31, 20, 4, 19, OAK[1]).box(9, 30, 22, 2, OAK[0]); plank(p, 2, 18, 36, 7, OAK, false, 4); return p.box(2, 2, 2, 17, OAK[1]).box(36, 2, 2, 17, OAK[1]).box(2, 2, 36, 2, OAK[2]).outline().canvas(); };
  const paper = () => { const p = pix(30, 36); p.box(1, 1, 28, 34, PAPER).box(27, 1, 2, 34, '#dcc79c').box(4, 4, 7, 7, '#12100d').box(5, 5, 1, 5, PAPER).box(9, 5, 1, 5, PAPER).box(5, 7, 5, 1, PAPER).box(13, 5, 12, 2, '#3d2a24').box(13, 9, 8, 1, '#3d2a24').box(4, 13, 21, 9, GREEN[2]); for (const [x, y] of [[7, 17], [14, 15], [14, 19], [21, 17]]) p.box(x, y, 2, 2, PAPER); p.line(8, 17, 14, 15, GREEN[3]).line(8, 18, 14, 19, GREEN[3]).line(15, 15, 21, 17, GREEN[3]).line(15, 19, 21, 18, GREEN[3]); for (let i = 0; i < 5; i++) p.box(4, 24 + i * 2, i === 4 ? 6 : 10, 1, '#b59a78').box(16, 24 + i * 2, i === 3 ? 7 : 9, 1, '#b59a78'); return p.outline().canvas(); };
  const table2 = () => { const p = pix(92, 42); p.box(5, 22, 5, 19, OAK[1]).box(82, 22, 5, 19, OAK[1]).box(10, 27, 72, 3, OAK[0]); plank(p, 1, 12, 90, 13, OAK, false, 6); p.box(1, 24, 90, 3, OAK[1]).box(14, 1, 25, 14, '#4a4155').box(16, 3, 21, 10, '#2c3f5e').box(18, 5, 9, 1, '#7ddc9a').box(18, 7, 14, 1, '#8cc8dc').box(18, 9, 7, 1, '#f7cf5f').box(12, 15, 29, 5, '#8c86a0').box(14, 16, 25, 1, '#5b5668').box(52, 15, 11, 6, PAPER).box(54, 17, 7, 1, '#b59a78').box(66, 14, 10, 6, PAPER).box(68, 16, 6, 1, '#b59a78'); return p.outline().canvas(); };
  const swivel = side => { const p = pix(30, 38), G = GREEN; p.box(14, 23, 3, 9, '#4a4155').box(5, 32, 21, 2, '#4a4155').box(4, 34, 4, 3, '#2f2938').box(13, 34, 4, 3, '#2f2938').box(23, 34, 4, 3, '#2f2938'); if (side === 'side') p.box(3, 3, 6, 19, G[1]).box(3, 3, 2, 19, G[2]).box(5, 18, 21, 6, G[2]).box(5, 18, 21, 1, G[3]); else if (side === 'up') p.box(4, 18, 22, 6, G[1]).box(4, 3, 22, 18, G[2]).box(4, 3, 22, 2, G[3]).box(8, 8, 14, 1, G[1]).box(8, 13, 14, 1, G[1]); else p.box(5, 3, 20, 17, G[1]).box(5, 3, 20, 2, G[2]).box(3, 17, 24, 7, G[2]).box(3, 17, 24, 1, G[3]); return p.outline().canvas(); };

  const work = () => {
    const w = new Room({ name: 'work', w: 25, h: 16, start: [13, 9.4] });
    w.canvas = paint(25, 16, p => { // cream walls over green panels
      p.box(0, 0, p.w, 64, '#ead9b2'); for (let x = 0; x < p.w; x += 14) p.box(x, 0, 6, 64, '#e2cfa4'); p.box(0, 0, p.w, 4, OAK[1]).box(0, 4, p.w, 1, OAK[0]).box(0, 38, p.w, 24, GREEN[2]).box(0, 37, p.w, 2, OAK[3]).box(0, 39, p.w, 1, GREEN[0]); for (let x = 3; x < p.w; x += 22) p.box(x, 43, 18, 14, GREEN[1]).box(x + 1, 44, 17, 13, '#577551'); p.box(0, 62, p.w, 2, OAK[0]);
    }, p => { // a runner leads back through the years
      boards(p, FLOOR, 21); const x = 22, y = 130, W = p.w - 22, H = 44; for (let j = y + 2; j < y + H; j += 3) p.box(x - 4, j, 4, 1, CREAM); p.box(x, y, W, H, GREEN[0]).box(x + 2, y + 2, W, H - 4, GREEN[2]).box(x + 6, y + 6, W, H - 12, CREAM).box(x + 8, y + 8, W, H - 16, GREEN[2]);
      for (let i = x + 22; i < p.w - 90; i += 26) for (let k = 0; k < 6; k++) p.box(i + k, y + H / 2 - k, 2, k * 2 + 1, CREAM); edges(p, OAK[1], OAK[0]); });
    w.add(skyline(), 12.1, 2.7, { flat: true }); w.add(corkboard(), 17.5, 2.1, { flat: true }); w.add(corkboard(), 6.7, 2.1, { flat: true });
    const job = (x, art, half, top, id, name, dates, label, trick) => { w.add(art, x, 6, { id, label, trick, solid: [Math.floor(x - half), 4, Math.ceil(half * 2), 2], spot: [Math.floor(x), 7], top, tops: [[-31, 31, 27]], perch: [id === 'interns' ? 0 : -28, top.h - 1] }); w.add(mat(name, CREAM, GREEN[1], dates), x, 7.8, { flat: true }); w.glow(x, 5, 54, [255, 214, 150]); };
    job(20.2, plinth(), 2.2, { art: block(40, 'harvey'), x: 0, h: 28 }, 'harvey', 'HARVEY AI', '2025-NOW', 'Harvey AI', 'Knock off the logo');
    job(14.8, plinth(), 2.2, { art: block(40, 'merge'), x: 0, h: 28 }, 'merge', 'MERGE', '2024-2025', 'Merge', 'Knock off the logo');
    job(9.4, plinth(), 2.2, { art: block(40, 'airtable'), x: 0, h: 28 }, 'airtable', 'AIRTABLE', '2022-2024', 'Airtable', 'Knock off the logo');
    job(4, plinth('aws'), 2.2, { art: block(28, 'cambly'), x: 18, h: 28 }, 'interns', 'INTERNSHIPS', '2020-2022', 'Internships', 'Knock off the parrot');
    w.add(rack(), 21, 13.7, { id: 'article', tops: [[-14, 14, 17]], label: 'My Harvey article', trick: 'Knock off the article', solid: [20, 12, 2, 1], spot: [20, 14], top: { art: paper(), x: 0, h: 17 }, perch: [-26, 0] }); w.add(mat('ARTICLE', CREAM, GREEN[1]), 21, 14.8, { flat: true }); w.glow(21, 12, 46, [255, 214, 150]);
    w.add(table2(), 9.4, 14.2, { act: 'laptop', tops: [[-40, 40, 25]], label: 'Sit on the laptop', solid: [7, 12, 5, 2], spot: [8, 14], perch: [-19, 25] });
    const chair = w.add(swivel('down'), 16.4, 13.9, { act: 'spin', tops: [[-5, 5, 15]], label: 'Get in the office chair', solid: [16, 13, 1, 1], spot: [15, 13], perch: [0, 15] }); chair.views = { down: chair.art, side: swivel('side'), up: swivel('up') };
    return w;
  };

  // ---- Projects: a game room, with one boxed game each
  const cover = (back, draw) => { const p = pix(30, 36); p.box(1, 1, 24, 34, back[1]).box(1, 1, 24, 1, back[2]).box(25, 3, 4, 32, back[0]); draw(p); return p.outline().canvas(); };
  const COVERS = {
    pandemic: () => cover(['#27466a', '#35608c', '#6f9cc4'], p => p.blobs([[8, 13, 5, 4], [10, 21, 3, 4], [18, 12, 5, 4], [18, 20, 3.4, 4.4]], ['#5e8a55', '#78a563', '#9cc077']).line(8, 13, 18, 12, '#f7cf5f').line(18, 12, 18, 20, '#f7cf5f').put(A.icons.pandemic, 5, 17).box(3, 3, 20, 5, '#d2574f').box(5, 5, 16, 1, PAPER)),
    money: () => cover(['#3b5f42', '#568456', '#86b27a'], p => p.put(A.icons.money, 5, 11).box(3, 3, 20, 5, '#f7cf5f').box(5, 5, 16, 1, INK).box(5, 30, 4, 2, GOLD[3]).box(11, 28, 4, 4, GOLD[3]).box(17, 25, 4, 7, GOLD[3])),
    website: () => cover(['#a8794f', '#e6c48d', '#fcecc4'], p => p.put(pix(14, 12).rows(0, 0, ['.K..........K.', 'KOK........KOK', 'KOPK......KPOK', 'KOPCKKKKKKCPOK', 'KCCCCOCCOCCCCK', 'KCCCCOCCOCCCCK', 'KCCCCCCCCCCCCK', 'KCCECCOOCCECCK', 'KCCECCOOCCECCK', 'KCPPCCPPCCPPCK', '.KCCCCCCCCCCK.', '..KKKKKKKKKK..'], { K: '#6b4238', C: '#fffcf8', O: '#ea9247', P: '#f7b7a8', E: '#3f2a2c' }), 6, 14).box(3, 3, 20, 5, '#5490a4').box(5, 5, 16, 1, PAPER).box(5, 29, 16, 1, INK).box(5, 31, 11, 1, INK)),
    game: () => cover(['#4b4458', '#8c86a0', '#b9b4c6'], p => p.rows(8, 11, ['.bbbbb..', 'bbbbbbb.', 'bb...bb.', '.....bb.', '...bbb..', '...bb...', '........', '...bb...', '...bb...'], { b: PAPER }).box(1, 25, 24, 5, GOLD[3]).line(3, 29, 6, 25, LINE).line(9, 29, 12, 25, LINE).line(15, 29, 18, 25, LINE).line(21, 29, 24, 25, LINE)),
  };
  const table = () => { const p = pix(54, 30), C = ['#c0ab86', '#dccaa4', '#ede0c0', '#fbf2da']; p.box(2, 6, 50, 23, C[1]); for (let x = 4; x < 52; x += 6) p.box(x, 9, 2, 20, C[0]); p.box(1, 2, 52, 7, C[2]).box(1, 2, 52, 1, C[3]).box(1, 8, 52, 1, C[0]); return p.outline().canvas(); };
  const shelfOfGames = () => { const p = pix(58, 40); p.box(0, 0, 58, 40, LINE); plank(p, 1, 1, 56, 38, WOOD, false, 7); const c = ['#c4524a', '#378ab0', '#66a84c', '#f0b944', '#855c86', '#e6c48d', '#4b7a72']; for (let s = 0; s < 2; s++) { p.box(3, 4 + s * 18, 52, 14, '#432a30'); for (let x = 4, i = 0; x < 52; i++) { const w = 4 + Math.floor(A.hash(i, s + 3) * 6), h = 9 + Math.floor(A.hash(s, i) * 4); p.box(x, 18 + s * 18 - h, Math.min(w, 54 - x), h, c[Math.floor(A.hash(i, s + 11) * 7)]).box(x, 18 + s * 18 - h, 1, h, '#fff0ce'); x += w; } } return p.canvas(); };
  const oneGame = c => { const p = pix(22, 8); return p.box(1, 1, 20, 6, c).box(1, 1, 20, 1, '#fff0ce').box(6, 3, 9, 2, PAPER).outline().canvas(); };

  const projects = () => {
    const w = new Room({ name: 'projects', w: 27, h: 16, start: [13, 9.4] });
    w.canvas = paint(27, 16, p => { // cream walls over dark wood
      p.box(0, 0, p.w, 64, '#e6d8b4'); for (let x = 0; x < p.w; x += 12) p.box(x, 0, 5, 64, '#dccca4'); p.box(0, 0, p.w, 4, OAK[1]).box(0, 4, p.w, 1, OAK[0]); plank(p, 0, 40, p.w, 22, WOOD, true, 8); p.box(0, 39, p.w, 2, WOOD[4]).box(0, 62, p.w, 2, OAK[0]);
    }, p => {
      boards(p, FLOOR, 12); const x = 60, y = 106, W = p.w - 116, H = 112, R = ['#46603f', '#516d49', '#5b7851'];
      for (let i = y + 1; i < y + H; i += 4) p.box(x - 5, i, W + 10, 2, '#efe2c0');
      p.box(x, y, W, H, R[0]).box(x + 2, y + 2, W - 4, H - 4, R[2]).box(x + 7, y + 7, W - 14, H - 14, '#e6d8b4').box(x + 9, y + 9, W - 18, H - 18, R[2]);
      for (let j = y + 24, n = 0; j < y + H - 14; j += 16, n++) for (let i = x + 24 + n % 2 * 16; i < x + W - 16; i += 32) for (let k = -3; k <= 3; k++) p.box(i - 3 + Math.abs(k), j + k, 7 - 2 * Math.abs(k), 1, R[1]);
      edges(p, OAK[1], OAK[0]); });
    for (const x of [3.6, 13.5, 23.4]) w.add(shelfOfGames(), x, 2.9, { flat: true });
    [['pandemic', 'PANDEMIC WEB', 'Pandemic Web', 8.2, 6.2], ['money', 'BIG BUDGET', 'Big Budget', 18.8, 6.2], ['website', 'WEBSITES', 'Websites', 8.2, 12.4], ['game', 'GAME (WIP)', 'Game (WIP)', 18.8, 12.4]].forEach(([id, name, label, x, y]) => {
      const row = Math.floor(y) - 1; w.add(table(), x, y, { id, label, trick: 'Knock it over', project: true, tops: [[-21, 21, 22]], solid: [Math.floor(x - 1.5), row, 4, 1], spot: [Math.floor(x), row + 2], top: { art: COVERS[id](), x: 0, h: 22 }, perch: [-15, 22] }); w.add(mat(name), x, y + 1.25, { flat: true }); w.glow(x, y - 1.4, 56, [255, 214, 160]); });
    // A pile that is asking for it
    const pile = ['#c4524a', '#378ab0', '#66a84c', '#f0b944', '#855c86', '#e07c68', '#4b7a72']; w.pile = pile.map((c, i) => ({ art: oneGame(c), x: 24.2 * T + (i % 2 ? 1 : -1), y: 14 * T, h: i * 6, vx: 0, vy: 0, vh: 0, turn: 0, spin: 0 }));
    w.add(pix(20, 4).canvas(), 24.2, 14, { act: 'topple', label: 'Lean on the pile', solid: [23, 13, 3, 1], spot: [22, 13], tall: 44 });
    return w;
  };

  // ---- One long floor: the rooms side by side, with a doorway through each shared wall
  const DOOR = [7, 3]; // first row, and how many rows
  const flat = () => {
    const parts = [work(), home(), projects()], all = new Room({ name: 'flat', w: parts.reduce((n, p) => n + p.w, 0), h: 16, light: [255, 247, 232], zones: [] });
    all.canvas = pix(1, 1).canvas(); all.canvas.width = all.w * T; all.canvas.height = all.h * T; const g = all.canvas.getContext('2d'); let at = 0;
    for (const p of parts) {
      g.drawImage(p.canvas, at * T, 0); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) all.solid[y * all.w + at + x] = p.solid[y * p.w + x];
      for (const t of p.things) { t.x += at * T; if (t.spot) t.spot = [t.spot[0] + at, t.spot[1]]; all.things.push(t); } for (const l of p.lights) { l.x += at * T; all.lights.push(l); }
      if (p.pile) { for (const b of p.pile) b.x += at * T; all.pile = p.pile; } if (p.wand) all.wand = [p.wand[0] + at, p.wand[1]]; if (p.fog) all.fog = [p.fog[0] + at * T, ...p.fog.slice(1)]; if (p.beam) all.beam = p.beam + at * T;
      all.zones.push({ name: p.name, from: at * T, to: (at + p.w) * T, start: [p.start[0] + at, p.start[1]] }); at += p.w;
    }
    for (const z of all.zones.slice(1)) { // cut the doorways
      const c = z.from / T, y = DOOR[0] * T, h = DOOR[1] * T, d = pix(20, h + 16); for (let j = DOOR[0]; j < DOOR[0] + DOOR[1]; j++) all.solid[j * all.w + c] = all.solid[j * all.w + c - 1] = 0;
      d.box(0, 0, 20, 14, OAK[3]).box(0, 0, 20, 2, OAK[4]).box(0, 13, 20, 1, OAK[0]).box(2, 14, 16, h, FLOOR[1]); for (let j = 14; j < h + 14; j += 8) d.box(2, j, 16, 1, FLOOR[0]); d.box(2, 14, 16, 4, OAK[0]).box(0, h + 13, 20, 3, OAK[4]).box(0, h + 15, 20, 1, OAK[0]); g.drawImage(d.canvas(), z.from - 10, y - 14);
    }
    return all;
  };
  return { T, flat, feather: () => { const p = pix(12, 14); return p.rows(3, 1, ['..N..', '..Y..', '.OOO.', 'OOWOO', 'BOWOB', 'BBWBB', 'BBWBB', '.BWB.', '..B..'], { N: LINE, Y: '#f7cf5f', O: '#ea9247', W: PAPER, B: '#378ab0' }).outline().canvas(); } };
})();
