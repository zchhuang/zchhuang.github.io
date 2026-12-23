// How Yuumi is drawn: one skeleton, turned into pixel sprites.
// Lengths are in pixels, facing right, with the ground at y = 0.
const Yuumi = (() => {
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const POSES = {
    stand: { hx: -25, hy: -36, cx: 22, cy: -37, x: 43, y: -55, tilt: 0, arch: -2, tail: 2.5, curl: -.2, eye: 1 },
    run: { hx: -28, hy: -33, cx: 25, cy: -34, x: 51, y: -45, tilt: .08, arch: -4, tail: 3.0, curl: -.08, eye: 1 },
    sit: { hx: -13, hy: -17, cx: 9, cy: -35, x: 17, y: -61, tilt: 0, arch: -7, tail: 3.25, curl: .13, eye: 1 },
    groom: { hx: -13, hy: -17, cx: 9, cy: -34, x: 22, y: -52, tilt: .4, arch: -8, tail: 3.25, curl: .13, eye: 0 },
    crouch: { hx: -25, hy: -25, cx: 19, cy: -18, x: 42, y: -23, tilt: 0, arch: 2, tail: 3.0, curl: .04, eye: 1.4 },
    leap: { hx: -31, hy: -32, cx: 24, cy: -42, x: 50, y: -54, tilt: -.12, arch: -2, tail: 3.0, curl: -.02, eye: 1.35 },
    tug: { hx: -30, hy: -25, cx: 13, cy: -33, x: 38, y: -42, tilt: -.1, arch: -4, tail: 2.6, curl: -.16, eye: .7 },
    loaf: { hx: -16, hy: -16, cx: 11, cy: -17, x: 25, y: -34, tilt: 0, arch: -4, tail: 3.2, curl: .22, eye: .6 },
    sleep: { hx: -16, hy: -16, cx: 12, cy: -15, x: 30, y: -14, tilt: .16, arch: -7, tail: 3.3, curl: .3, eye: 0 },
    pet: { hx: -22, hy: -38, cx: 19, cy: -34, x: 40, y: -54, tilt: -.22, arch: -7, tail: 1.75, curl: .1, eye: 0 },
  };
  const bone = (a, b, l1, l2, way) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(Math.hypot(dx, dy), .01, l1 + l2 - .01), base = Math.atan2(dy, dx);
    const bend = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * way;
    return [a[0] + Math.cos(base + bend) * l1, a[1] + Math.sin(base + bend) * l1];
  };

  const feet = (cat, p, pace, fast) => {
    const go = clamp(pace / 60, 0, 1), long = mix(11, 25, fast), lift = mix(8, 13, fast);
    // Back far, back near, front far, front near. A walk moves one leg at a time; a run moves them in pairs.
    const walk = [.5, 0, .75, .25], run = [.1, 0, .58, .48];
    const home = cat.pose === 'sit' || cat.pose === 'groom' ? [3, -3, 13, 18] : [p.hx - 4, p.hx + 3, p.cx - 1, p.cx + 5];
    return home.map((x, i) => {
      if (cat.air) return i < 2 ? [p.hx - 24 - i * 4, p.hy + 22] : [p.cx + 27 - (i - 2) * 5, p.cy + 14 + (i - 2) * 5];
      const a = (cat.step + mix(walk[i], run[i], fast)) * Math.PI * 2;
      return [x + Math.cos(a) * long * go, -Math.max(0, -Math.sin(a)) * lift * go];
    });
  };

  // The skeleton for this instant.
  const bones = (cat, t) => {
    const p = cat.now, pace = Math.hypot(cat.vx, cat.vy), fast = clamp((pace - 110) / 170, 0, 1), lying = cat.pose === 'loaf' || cat.pose === 'sleep';
    const bob = clamp(pace / 60, 0, 1) * Math.sin(cat.step * Math.PI * 4) * mix(1, 0, fast), rock = fast * Math.sin(cat.step * Math.PI * 2);
    const hip = [p.hx + cat.wiggle, p.hy + bob - rock * 5], chest = [p.cx, p.cy + bob + rock * 5], breath = lying ? Math.sin(t * 1.9) : 0;
    const f = feet(cat, p, pace, fast), groom = cat.pose === 'groom';
    if (cat.paw) f[3] = cat.paw;
    if (groom) f[3] = [p.x + 6, p.y + 13 + Math.sin(t * 9) * 3];
    const swish = cat.pose === 'crouch' ? Math.sin(t * 11) * .16 : cat.pose === 'sleep' ? Math.sin(t * .8) * .02 : Math.sin(t * 2.6) * .06;
    let a = p.tail, q = [hip[0] - 10, hip[1] - 3];
    const tail = [q];
    for (let i = 0; i < 10; i++) { a += p.curl + swish * (i / 5) + Math.sin(t * 2.6 - i * .5) * .025; q = [q[0] + Math.cos(a) * 5.6, Math.min(-4, q[1] - Math.sin(a) * 5.6)]; tail.push(q); }
    const spine = [(hip[0] + chest[0]) / 2, (hip[1] + chest[1]) / 2 + p.arch * 1.6 - breath];
    const back = (from, to) => { const hock = [to[0] - 7, to[1] - 9]; return [from, bone(from, hock, 14, 15, -1), hock, to]; };
    const front = (from, to) => [from, bone(from, [to[0], to[1] - 4], 16, 17, 1), [to[0] - 1, to[1] - 4], to];
    return {
      pose: cat.pose, lying, breath, hip, chest, spine, tail, blink: cat.blink > 0, eye: p.eye, look: cat.look, fast, groom,
      head: [p.x, p.y + bob * .6 + rock * 2 + (groom ? Math.sin(t * 9) * 2.4 : 0)], tilt: p.tilt, flat: cat.pose === 'crouch' || cat.pose === 'tug',
      legs: { backFar: back([hip[0] + 2, hip[1] + 3], f[0]), backNear: back([hip[0] - 1, hip[1] + 3], f[1]), frontFar: front([chest[0] - 1, chest[1] + 4], f[2]), frontNear: front([chest[0] + 2, chest[1] + 4], f[3]) },
    };
  };

  // ---- Shapes. Limbs are rows of circles, which gives them a taper and one smooth edge.
  const tube = (points, radii, gap = 2.2) => {
    const out = [];
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
      for (let k = i > 1 ? 1 : 0; k <= n; k++) out.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), mix(radii[i - 1], radii[i], k / n)]);
    }
    return out;
  };
  const bend = (a, m, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, u = 1 - k; return [u * u * a[0] + 2 * u * k * m[0] + k * k * b[0], u * u * a[1] + 2 * u * k * m[1] + k * k * b[1]]; });
  const body = (b, hipR, waistR, chestR, neckR) => {
    const line = bend(b.hip, b.spine, b.chest), n = line.length - 1;
    const radii = line.map((_, i) => { const k = i / n; return k < .5 ? mix(hipR, waistR, Math.sin(k * Math.PI)) : mix(chestR, waistR, Math.sin(k * Math.PI)); });
    return [...tube(line, radii), ...tube([[b.chest[0] + 1, b.chest[1] - 3], [b.head[0] - 3, b.head[1] + 4]], [chestR * .85, neckR])];
  };
  const limb = (points, back, w) => tube(points, back ? [8.4 * w, 6 * w, 3.5 * w, 3.7 * w] : [6.6 * w, 4.6 * w, 3.5 * w, 3.7 * w]).concat([[points[3][0] + 3, points[3][1], 3.3 * w]]).map(([x, y, r]) => [x, y - 3.4 * w, r]);
  const fill = (ctx, dots, colour, grow = 0, dx = 0, dy = 0) => { ctx.fillStyle = colour; ctx.beginPath(); for (const [x, y, r] of dots) { ctx.moveTo(x + dx + r + grow, y + dy); ctx.arc(x + dx, y + dy, Math.max(.1, r + grow), 0, 7); } ctx.fill(); };
  const stretch = b => b.lying ? tube([[b.chest[0] + 4, -8], [b.chest[0] + 22, -4.4], [b.chest[0] + 40, -4]], [6, 4.2, 4]) : [];
  const ARROW = new Path2D('M0 0V16.5L3.9 12.9L6.6 19L9.2 17.9L6.6 11.9H11.9Z');
  const arrow = (ctx, edge = '#fff', ink = '#111') => { ctx.lineJoin = 'round'; ctx.strokeStyle = edge; ctx.lineWidth = 2.6; ctx.stroke(ARROW); ctx.fillStyle = ink; ctx.fill(ARROW); };

  // ---- Sprites. Each frame, the skeleton is drawn on a small grid, shaded and outlined dot by dot, and given a hand-placed face.
  // K outline, C fur, D shaded fur, O orange, P pink, E eye, W white, B tag.
  const FACE = [
    '.K..........K.', 'KOK........KOK', 'KOPK......KPOK', 'KOPCKKKKKKCPOK', 'KCCCCOCCOCCCCK', 'KCCCCOCCOCCCCK', 'KCCCCCCCCCCCCK', 'KCCECCOOCCECCK', 'KCCECCOOCCECCK', 'KCPPCCPPCCPPCK', '.KCCCCCCCCCCK.', '..KKKKKKKKKK..'];
  const LOOK = { dot: 4, fps: 8, colours: { K: '#6b4238', C: '#fffcf8', D: '#eaded4', O: '#ea9247', P: '#f7b7a8', E: '#3f2a2c', W: '#ffffff', B: '#378ab0' }, girth: 1.12, legs: 1.25, body: .78, belly: 2 };

  const WIDE = 150, HIGH = 92, FLOOR = 80;
  const small = document.createElement('canvas'); small.width = WIDE; small.height = HIGH;
  const code = c => c.charCodeAt(0), rgb = {};
  const parts = hex => rgb[hex] ||= [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const EDGE = code('K'), CREAM = code('C'), SHADE = code('D'), EYE = code('E');

  const sprite = (ctx, b, cat, unit) => {
    const c = small.getContext('2d', { willReadFrequently: true }), s = cat.size * LOOK.body / unit, { colours } = LOOK, legs = LOOK.legs, fat = cat.fat || 0;
    const layer = draw => {
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, WIDE, HIGH); c.setTransform(s, 0, 0, s, WIDE / 2, FLOOR); draw();
      const from = c.getImageData(0, 0, WIDE, HIGH).data, to = new Uint8Array(WIDE * HIGH), known = ['C', 'D', 'O'].map(k => [code(k), parts(colours[k])]);
      for (let i = 0; i < to.length; i++) if (from[i * 4 + 3] > 125) {
        let best = Infinity;
        for (const [k, p] of known) { const d = Math.abs(p[0] - from[i * 4]) + Math.abs(p[1] - from[i * 4 + 1]) + Math.abs(p[2] - from[i * 4 + 2]); if (d < best) { best = d; to[i] = k; } }
      }
      return to;
    };
    // Shade the underside, column by column.
    const model = (shape, belly) => {
      for (let x = 0; x < WIDE; x++) for (let y = HIGH - 1, run = 0; y >= 0; y--) { const i = y * WIDE + x; run = shape[i] ? run + 1 : 0; if (run && run <= belly && shape[i] === CREAM) shape[i] = SHADE; }
      return shape;
    };
    const page = new Uint8Array(WIDE * HIGH), over = (under, top) => { top.forEach((k, i) => { if (k) under[i] = k; }); return under; };
    const stamp = shape => {
      for (let i = WIDE; i < shape.length - WIDE; i++) if (!shape[i] && (shape[i - 1] || shape[i + 1] || shape[i - WIDE] || shape[i + WIDE])) page[i] = EDGE;
      over(page, shape);
    };
    const tail = () => layer(() => { fill(c, tube(b.tail, b.tail.map(() => 3.9 * legs)), colours.C); for (const i of [2, 5, 8]) fill(c, tube([b.tail[i], b.tail[i + 1]], [4.5 * legs, 4.5 * legs]), colours.O); });
    if (!b.lying) { stamp(tail()); stamp(layer(() => { for (const [points, back] of [[b.legs.backFar, true], [b.legs.frontFar, false]]) fill(c, limb(points, back, .95 * legs), colours.D); })); }
    // Treats go to the belly first. A fuller body rides higher, so it rests on the ground instead of sinking into it.
    const full = LOOK.girth * (1 + fat * .75), rest = (q, r) => [q[0], Math.min(q[1], 1 - r)];
    const plump = { ...b, hip: rest(b.hip, 14.5 * full), chest: rest([b.chest[0] - fat * 3, b.chest[1]], 13.5 * full), spine: rest(b.spine, 14 * full) };
    const trunk = model(layer(() => fill(c, body(plump, 14.5 * full, (13 + fat * 3) * full, 13.5 * full, 8), colours.C)), b.lying ? 2 : LOOK.belly + Math.round(fat * 2));
    const near = layer(() => fill(c, b.lying ? stretch(b) : [...limb(b.legs.backNear, true, 1.05 * legs), ...limb(b.legs.frontNear, false, 1.05 * legs)], colours.C));
    stamp(over(trunk, near));
    if (b.lying) stamp(tail());

    const face = FACE, shut = b.eye < .3 || b.blink, last = face.reduce((n, row, y) => row.includes('E') ? y : n, 0);
    const hx = Math.round(WIDE / 2 + b.head[0] * s - face[0].length / 2 + 2 + fat * 4), hy = Math.min(FLOOR - face.length + 1, Math.round(FLOOR + b.head[1] * s - face.length / 2 - 1 - fat * 2));
    if (b.pose !== 'sleep') page[(hy + 12) * WIDE + hx + 8] = code('B');
    face.forEach((row, y) => [...row].forEach((k, x) => {
      if (k === '.') return;
      const eye = k === 'E';
      page[(hy + y + (b.flat && y < 3 ? 1 : 0)) * WIDE + hx + x] = eye && shut ? (y === last ? EYE : CREAM) : code(k);
    }));

    const way = cat.face < 0 ? -1 : 1, z = Math.round(cat.z / unit), groups = {};
    ctx.save(); ctx.scale(unit, unit);
    const wide = Math.round((34 + fat * 8) * s); ctx.fillStyle = 'rgba(40,46,70,.2)'; ctx.fillRect(-wide, 0, wide * 2, 1); ctx.fillRect(-wide + 3, 1, wide * 2 - 6, 1);
    page.forEach((k, i) => { if (k) (groups[k] ||= []).push(i); });
    for (const k in groups) { // runs of one colour become one rectangle, so no seams show
      ctx.fillStyle = colours[String.fromCharCode(k)]; ctx.beginPath();
      const list = groups[k];
      for (let n = 0; n < list.length;) { let m = n; while (list[m + 1] === list[m] + 1 && list[m + 1] % WIDE) m++; const x = list[n] % WIDE - WIDE / 2, l = m - n + 1; ctx.rect(way > 0 ? x : -x - l, Math.floor(list[n] / WIDE) - FLOOR - z, l, 1); n = m + 1; }
      ctx.fill();
    }
    if (cat.loot) { // the pointer, on the same grid
      const art = ['K', 'KK', 'KKK', 'KKKK', 'KK', '.KK'];
      const mx = hx + Math.round(face[0].length / 2) - WIDE / 2, my = hy + face.length - 2 - FLOOR - z;
      const swing = Math.round(cat.loot.x / unit);
      art.forEach((row, y) => [...row].forEach((k, x) => { if (k !== '.') { ctx.fillStyle = k === 'W' ? '#fff' : '#17161a'; ctx.fillRect((way > 0 ? mx : -mx - 1) + x + swing, my + y, 1, 1); } }));
    }
    ctx.restore();
  };

  const dotOf = size => Math.max(1, Math.round(LOOK.dot * size)); // whole pixels stay sharp
  // A still picture from rows of letters, for the bag and the treats.
  const picture = (canvas, rows, colours, dot) => {
    canvas.width = rows[0].length; canvas.height = rows.length;
    canvas.style.width = canvas.width * dot + 'px'; canvas.style.height = canvas.height * dot + 'px';
    const c = canvas.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((k, x) => { if (k !== '.') { c.fillStyle = colours[k]; c.fillRect(x, y, 1, 1); } }));
    return canvas;
  };

  // Draw her at the origin, standing on y = 0. `cat` holds the pose, motion and what she carries.
  const draw = (ctx, cat, t) => {
    const unit = dotOf(cat.size);
    t = Math.floor(t * LOOK.fps) / LOOK.fps;
    sprite(ctx, bones({ ...cat, wiggle: Math.round(cat.wiggle / unit) * unit, step: Math.floor(cat.step * 8) / 8 }, t), cat, unit);
  };
  return { POSES, FACE, draw, dotOf, picture, arrow, mix, clamp };
})();
