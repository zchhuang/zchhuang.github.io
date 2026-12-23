// The game itself: walking, investigating, light and weather. The words live in index.html, so they can also be read without playing.
{
  const T = 16, $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), key = (x, y) => `${x},${y}`;
  const screen = $('#screen'), ctx = screen.getContext('2d'), shade = document.createElement('canvas'), dark = shade.getContext('2d');
  const dialog = $('#panel'), body = $('#panel-body'), tip = $('#tip'), bar = $('#bar'), store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
  const NAMES = { treat: 'Give Yuumi a treat', about: 'About Zach', harvey: 'Harvey AI', merge: 'Merge', airtable: 'Airtable', interns: 'Internships', school: 'Berkeley', pandemic: 'Pandemic Web', money: 'Big Money', website: 'Personal Website', art: 'Art Portfolio', game: 'Game (WIP)', random: 'Random Stuff', resume: 'Resume', contact: 'Contact' };
  const TODO = { hat: 'Steal the farmer’s hat', dig: 'Dig up something nice', box: 'Sit in the box', bug: 'Catch the fluttery thing', pet: 'Accept some pats', treat: 'Get a treat', huge: 'Become enormous' };

  let world, me, yuumi, game, Z = 3, dpr = 1, VW = 0, VH = 0, cam = { x: 0, y: 0 }, clock = 9, time = 0, last = 0, target = null, seen = {}, done = {}, bits = [], speech = null, hush = 0, running = 0;
  const made = {}, sprite = (k, draw) => made[k] ||= draw();
  const farmer = (dir, f, hat) => sprite(`f${dir}${f}${hat}`, () => Art.farmer(dir, f, hat)), cat = (dir, pose, f, fat) => sprite(`y${dir}${pose}${f}${fat}`, () => Art.yuumi(dir, pose, f, fat));

  // ---- Finding a way there
  const cell = p => [Math.floor(p.x / T), Math.floor((p.y - 3) / T)];
  const nearest = ([x, y]) => { // the closest open tile
    if (world.free(x, y)) return [x, y];
    for (let r = 1; r < 9; r++) { let best = null; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (world.free(x + i, y + j)) { const d = Math.hypot(i, j - .4); if (!best || d < best[2]) best = [x + i, y + j, d]; } if (best) return best; }
    return null;
  };
  const route = (from, to) => {
    const a = nearest(cell(from)), b = nearest(cell(to)); if (!a || !b) return null;
    const open = [[a[0], a[1], 0, 0]], cost = { [key(a[0], a[1])]: 0 }, came = {}, goal = key(b[0], b[1]);
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i][3] < open[m][3]) m = i;
      const [x, y, g] = open.splice(m, 1)[0], k = key(x, y);
      if (k === goal) { const out = []; let c = k; while (came[c]) { const [cx, cy] = c.split(',').map(Number); out.unshift({ x: cx * T + 8, y: cy * T + 12 }); c = came[c]; } return out; }
      if (g > cost[k]) continue;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = x + i, ny = y + j; if (!world.free(nx, ny) || (i && j && (!world.free(x, ny) || !world.free(nx, y)))) continue;
        const n = g + (i && j ? 1.42 : 1), q = key(nx, ny); if (n < (cost[q] ?? Infinity)) { cost[q] = n; came[q] = k; open.push([nx, ny, n, n + Math.hypot(nx - b[0], ny - b[1])]); }
      }
    }
    return null;
  };

  // ---- Panels
  const iconOf = id => Art.icons[world.icons?.[id] || id].canvas();
  const show = (title, icon, nodes, id) => {
    $('#panel-title').textContent = title; const pic = $('#panel-icon'); pic.replaceChildren(); if (icon) { pic.append(iconOf(icon)); }
    body.replaceChildren(...nodes); dialog.dataset.id = id || ''; me.path = null; keys.clear(); if (!dialog.open) dialog.showModal(); body.scrollTop = 0;
  };
  const open = id => {
    const page = document.getElementById(id); if (!page) return;
    seen[world.name + id] = true; store.set('zach-seen', seen); fillBar();
    show(page.dataset.title, id, [...page.cloneNode(true).childNodes], id);
  };
  const readAll = () => show('Everything, in plain words', 'about', [...document.querySelectorAll('#words article')].map(a => { const s = document.createElement('section'), h = document.createElement('h3'); h.textContent = a.dataset.title; s.append(h, ...a.cloneNode(true).childNodes); return s; }), 'all');
  const list = () => {
    const ul = document.createElement('ul'); ul.className = 'todo';
    for (const k in TODO) { const li = document.createElement('li'); li.textContent = TODO[k]; if (done[k]) li.className = 'done'; ul.append(li); }
    const p = document.createElement('p'); p.textContent = 'Stand still for a moment if you want to see the first one.'; show('Yuumi’s to-do list', null, [ul, p], 'todo');
    const c = cat('down', 'sit', 0, 0), pic = document.createElement('canvas'); pic.width = 22; pic.height = 22; pic.getContext('2d').drawImage(c, -18, -25); $('#panel-icon').append(pic);
  };
  dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); });
  dialog.addEventListener('close', () => { me.still = 0; screen.focus({ preventScroll: true }); });

  // ---- The bar along the bottom: a treat, then everything there is to find
  const fillBar = () => {
    const ids = ['treat', ...ORDER.filter(id => world.things.some(t => t.id === id))];
    if (bar.childElementCount !== ids.length || bar.dataset.world !== world.name) {
      bar.dataset.world = world.name; bar.style.setProperty('--n', ids.length);
      bar.replaceChildren(...ids.map(id => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.title = NAMES[id]; b.setAttribute('aria-label', NAMES[id]); b.append(iconOf(id)); b.onclick = () => { $('#hint').hidden = true; screen.focus({ preventScroll: true }); id === 'treat' ? treat() : seen[world.name + id] ? open(id) : visit(world.things.find(t => t.id === id)); }; return b; }));
    }
    for (const b of bar.children) b.classList.toggle('new', b.dataset.id !== 'treat' && !seen[world.name + b.dataset.id]);
  };
  const ORDER = ['about', 'harvey', 'merge', 'airtable', 'interns', 'school', 'pandemic', 'money', 'website', 'art', 'game', 'random', 'resume', 'contact'];

  // ---- What you can do
  const spotOf = t => { const [x, y] = nearest(t.spot || cell(t)); return { x: x * T + 8, y: y * T + 12 }; };
  const use = t => {
    if (!t) return;
    if (t === yuumi) { if (yuumi.hat) return; yuumi.pet(); face(yuumi.x - me.x, yuumi.y - me.y); return; }
    if (t.act === 'climb') { me.path = null; me.climb = .001; return; }
    face(t.x - me.x, t.y - 8 - me.y); open(t.id);
  };
  const visit = t => { me.goal = t; me.path = t === yuumi ? null : route(me, spotOf(t)); if (t !== yuumi && !me.path) { me.goal = null; use(t); } };
  const treat = () => {
    if (game.treats.length > 5) return; const d = { up: [0, -1], down: [0, 1], side: [me.flip ? -1 : 1, 0] }[me.dir];
    let x = me.x + d[0] * 26 + rand(-6, 6), y = me.y + d[1] * 24 + rand(-3, 3); if (!world.free(...cell({ x, y }))) { const [a, b] = nearest(cell({ x, y })); x = a * T + 8; y = b * T + 10; }
    game.treats.push({ x, y, fall: 1 }); yuumi.feed();
  };
  const face = (dx, dy) => { if (Math.abs(dx) > Math.abs(dy)) { me.dir = 'side'; me.flip = dx < 0; } else me.dir = dy < 0 ? 'up' : 'down'; };

  const keys = new Set(), WAYS = { arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r' };
  addEventListener('keydown', e => {
    if (dialog.open || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
    if (WAYS[k]) { keys.add(WAYS[k]); me.path = me.goal = null; e.preventDefault(); $('#hint').hidden = true; }
    else if ((k === 'e' || k === ' ' || k === 'enter') && !e.target.closest('button, a')) { e.preventDefault(); if (!e.repeat) use(target); }
    else if (k === 't') treat(); else if (k === 'b') readAll();
  });
  addEventListener('keyup', e => keys.delete(WAYS[e.key.toLowerCase()])); addEventListener('blur', () => keys.clear());
  const spotAt = e => { const r = screen.getBoundingClientRect(), s = r.width / VW; return { x: (e.clientX - r.left) / s + cam.x, y: (e.clientY - r.top) / s + cam.y }; };
  const thingAt = p => {
    if (Math.abs(p.x - yuumi.x) < 14 && p.y > yuumi.y - 24 && p.y < yuumi.y + 4) return yuumi;
    const hits = world.things.filter(t => (t.id || t.act) && ((p.x > t.x - t.art.width / 2 && p.x < t.x + t.art.width / 2 && p.y > t.y - t.art.height && p.y < t.y + 2) || (t.area && p.x > t.area[0] * T && p.x < (t.area[0] + t.area[2]) * T && p.y > t.area[1] * T && p.y < (t.area[1] + t.area[3]) * T)));
    return hits.sort((a, b) => b.y - a.y)[0];
  };
  screen.addEventListener('pointerdown', e => { const p = spotAt(e), t = thingAt(p); $('#hint').hidden = true; me.still = 0; if (t) visit(t); else { me.goal = null; me.path = route(me, { x: p.x, y: p.y + 3 }); bits.push({ ring: true, x: p.x, y: p.y, life: .35 }); } });
  screen.addEventListener('pointermove', e => { screen.style.cursor = thingAt(spotAt(e)) ? 'pointer' : 'default'; });

  // ---- Moving
  const walk = dt => {
    if (me.climb) { // up the wall, ring the top, and back down
      me.climb += dt; const k = me.climb / 4.4; me.dir = 'up'; me.lift = Math.sin(Math.min(1, k) * Math.PI) ** .7 * 28; me.step += dt * 5; me.still = 0;
      if (k > .48 && !me.top) { me.top = true; game.say(me, 'that’s a V1. probably.', 1700); } if (k >= 1) { me.climb = 0; me.lift = 0; me.top = false; } return;
    }
    let dx = keys.has('r') - keys.has('l'), dy = keys.has('d') - keys.has('u'); const speed = 92;
    if (me.goal === yuumi) { const d = Math.hypot(yuumi.x - me.x, yuumi.y - me.y); if (d < 22) { const g = me.goal; me.goal = null; me.path = null; use(g); } else if (!me.path || (me.look -= dt) < 0) { me.path = route(me, yuumi); me.look = .3; } }
    if (!dx && !dy && me.path) {
      const n = me.path[0];
      if (!n) { me.path = null; if (me.goal && me.goal !== yuumi) { const g = me.goal; me.goal = null; use(g); } }
      else { dx = n.x - me.x; dy = n.y - me.y; const d = Math.hypot(dx, dy); if (d < speed * dt + .5) { me.x = n.x; me.y = n.y; me.path.shift(); } else { me.x += dx / d * speed * dt; me.y += dy / d * speed * dt; } if (d > 1) face(dx, dy * 1.01); }
    } else if (dx || dy) {
      const d = Math.hypot(dx, dy), ok = (x, y) => [[-5, -5], [5, -5], [-5, 0], [5, 0]].every(([i, j]) => world.free(Math.floor((x + i) / T), Math.floor((y + j) / T)));
      const nx = me.x + dx / d * speed * dt, ny = me.y + dy / d * speed * dt; if (ok(nx, me.y)) me.x = nx; if (ok(me.x, ny)) me.y = ny; if (dx) { me.dir = 'side'; me.flip = dx < 0; } else me.dir = dy < 0 ? 'up' : 'down';
    }
    me.moving = !!(dx || dy); if (me.moving) { me.step += dt * 8; me.still = 0; } else { me.step = 0; me.still += dt; }
    if (game.hat && Math.hypot(game.hat.x - me.x, game.hat.y - me.y) < 14) { game.hat = null; me.hat = true; }
    // What is close enough to look at?
    let best = null; for (const t of world.things) if (t.id || t.act) { const s = t.at ||= spotOf(t), d = Math.hypot(s.x - me.x, s.y - me.y); if (d < 24 && (!best || d < best[1])) best = [t, d]; }
    if (!best && !yuumi.hat && Math.hypot(yuumi.x - me.x, yuumi.y - me.y) < 24) best = [yuumi, 0]; target = best && best[0];
  };
  const kick = dt => { // the volleyball
    const b = game.ball; if (!b) return; const d = Math.hypot(b.x - me.x, b.y - me.y);
    if (d < 13 && b.z < 14 && me.moving) { const a = Math.atan2(b.y - me.y, b.x - me.x); b.vx = Math.cos(a) * 95; b.vy = Math.sin(a) * 70; b.vz = 125; }
    b.vz -= 260 * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) > 30 ? -b.vz * .62 : 0; b.vx *= .72; b.vy *= .72; }
    const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, [l, r, line] = world.net;
    if (nx < world.court[0] * T || nx > world.court[2] * T) b.vx *= -1; else b.x = nx; if (ny < world.court[1] * T || ny > world.court[3] * T || (nx > l * T && nx < r * T && (b.y - line * T) * (ny - line * T) < 0 && b.z < 34)) b.vy *= -.7; else b.y = ny; b.spin += (b.vx + b.vy) * dt;
  };

  // ---- Drawing
  const daylight = h => { // the colour of the light at this hour
    if (world.indoor) return [196, 178, 184]; const stops = [[0, 74, 84, 150], [5, 84, 92, 156], [7, 255, 224, 196], [9, 255, 255, 255], [16, 255, 253, 246], [17, 255, 238, 214], [18, 238, 206, 190], [19.5, 168, 146, 190], [21, 92, 96, 164], [24, 74, 84, 150]];
    for (let i = 1; i < stops.length; i++) if (h <= stops[i][0]) { const [a, b] = [stops[i - 1], stops[i]], k = (h - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(n => Math.round(a[n] + (b[n] - a[n]) * k)); }
  };
  const oval = (x, y, r) => { ctx.fillStyle = 'rgba(30,24,60,.24)'; ctx.fillRect(x - r + 2, y - 2, r * 2 - 4, 5); ctx.fillRect(x - r, y - 1, r * 2, 3); };
  const draw = t => {
    const X = Math.round(cam.x), Y = Math.round(cam.y); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1f1622'; ctx.fillRect(0, 0, VW, VH); ctx.translate(-X, -Y); ctx.drawImage(world.canvas, 0, 0);
    for (const [x, y, k] of world.water) { const f = Math.sin(t * 1.2 + k); if (f > .1) { ctx.fillStyle = f > .7 ? '#cfeaec' : '#7fb6cb'; const w = Math.round(f * 7); ctx.fillRect(x - (w >> 1) + 3, y, w, 1); } }
    for (const [x, y, w, h] of world.windows) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = '#9db9d6'; for (let i = 0; i < 9; i++) ctx.fillRect(Math.round(x + (i * 7 + Math.floor(t * 3 + i * .37) * 5) % w), Math.round(y + ((t * 60 + i * 23) % (h + 8)) - 6), 1, 5); ctx.restore(); }
    const sees = o => o.x + 80 > X && o.x - 80 < X + VW && o.y + 40 > Y && o.y - 150 < Y + VH, all = [];
    for (const o of world.things) if (sees(o)) { if (o.flat) ctx.drawImage(o.art, Math.round(o.x - o.art.width / 2), Math.round(o.y - o.art.height)); else all.push(o); }
    for (const m of game.mounds) ctx.drawImage(sprite('mound', Art.mound), m.x - 9, m.y - 6);
    for (const b of game.treats) { b.fall = Math.max(0, b.fall - .06); ctx.drawImage(sprite('treat', () => Art.icons.treat.canvas()), Math.round(b.x - 8), Math.round(b.y - 12 - b.fall * 16)); }
    if (game.hat) ctx.drawImage(sprite('hat', Art.hat), Math.round(game.hat.x - 8), Math.round(game.hat.y - 6));
    all.push({ z: me.y, me: true }, { z: yuumi.boxed ? yuumi.y + 3 : yuumi.y, yuumi: true }); for (const b of game.birds) all.push({ z: b.y, bird: b }); if (game.ball) all.push({ z: game.ball.y, ball: game.ball });
    all.sort((a, b) => a.z - b.z);
    for (const o of all) {
      if (o.me) {
        const f = me.moving || me.climb ? [0, 1, 0, 3][Math.floor(me.step) % 4] : 0, x = Math.round(me.x), y = Math.round(me.y); oval(x, y, 7); const a = farmer(me.dir, f, me.hat), lift = Math.round(me.lift || 0);
        ctx.save(); ctx.translate(x, y - lift); if (me.dir === 'side' && me.flip) ctx.scale(-1, 1); ctx.drawImage(a, -9, -27); ctx.restore();
      } else if (o.yuumi) {
        const c = yuumi, f = Math.floor(c.step) % 4, a = cat(c.dir, c.pose, c.pose === 'sit' || c.pose === 'sleep' || c.pose === 'pet' ? 0 : f, c.fat), x = Math.round(c.x), y = Math.round(c.y); if (!c.boxed) oval(x, y, 8 + c.fat);
        ctx.save(); if (c.boxed) { ctx.beginPath(); ctx.rect(x - 30, y - 60, 60, 48); ctx.clip(); } ctx.translate(x, y - Math.round(c.hop) - (c.boxed ? 5 : 0)); if (c.dir === 'side' && c.flip) ctx.scale(-1, 1); ctx.drawImage(a, -28, -44);
        if (c.hat) ctx.drawImage(sprite('hat', Art.hat), c.dir === 'side' ? -1 + c.fat * 1.5 : -8, -24 - c.fat * 2); ctx.restore();
      } else if (o.bird) { const b = o.bird, a = sprite('bird' + (b.go ? Math.floor(t * 8) % 2 : 0), () => Art.things.chicken(b.go ? Math.floor(t * 8) % 2 : 0)); oval(Math.round(b.x), Math.round(b.y), 5); ctx.save(); ctx.translate(Math.round(b.x), Math.round(b.y)); if (b.flip) ctx.scale(-1, 1); ctx.drawImage(a, -8, -15 + (b.peck ? 1 : 0)); ctx.restore(); }
      else if (o.ball) { const b = o.ball; oval(Math.round(b.x), Math.round(b.y), 5); ctx.drawImage(sprite('ball', Art.things.ball), Math.round(b.x - 6), Math.round(b.y - 11 - b.z)); }
      else {
        const a = o.frames && !still ? o.frames[Math.floor(t * o.fps) % o.frames.length] : o.art, x = Math.round(o.x - a.width / 2), y = Math.round(o.y - a.height); if (o.shade) oval(Math.round(o.x), Math.round(o.y - 2), o.shade);
        // Trees go see-through when you stand behind them.
        const hides = o.fade && me.y < o.y && me.y > o.y - 66 && Math.abs(me.x - o.x) < 24; if (hides) ctx.globalAlpha = .45;
        if (o.sway && !still) { const s = Math.round(Math.sin(t * 1.4 + o.x * .03 + o.y * .02) * 1.1), cut = Math.floor(a.height * .5); ctx.drawImage(a, 0, cut, a.width, a.height - cut, x, y + cut, a.width, a.height - cut); ctx.drawImage(a, 0, 0, a.width, cut, x + s, y, a.width, cut); } else ctx.drawImage(a, x, y);
        ctx.globalAlpha = 1;
        if (o.stream) for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#cfeaf2' : '#8cc8dc'; ctx.fillRect(x + 6 + (i * 5) % 4, y + 2 + Math.floor((t * 34 + i * 8) % 48), 1, 4); }
        if (o.fire) for (let i = 0; i < 16; i++) { const k = (t * 1.3 + i * .61) % 1, h = Math.sin(i * 5.1) * 9 * (1 - k * .8); ctx.fillStyle = k < .3 ? '#fff0a6' : k < .6 ? '#f8b043' : '#dc5f2c'; const s = Math.round(5 * (1 - k)) + 1; ctx.fillRect(Math.round(o.x + h - s / 2), Math.round(o.y - 9 - k * 19), s, s); }
        if (o.box && yuumi.boxed) { ctx.drawImage(a, 0, 12, a.width, a.height - 12, x, y + 12, a.width, a.height - 12); }
      }
    }
    if (yuumi.boxed) { const o = world.things.find(o => o.box), a = o.art; ctx.drawImage(a, 0, 10, a.width, a.height - 10, Math.round(o.x - a.width / 2), Math.round(o.y - a.height) + 10, a.width, a.height - 10); }
    for (const s of world.strings || []) { ctx.fillStyle = '#4a2f38'; for (const [x, y] of s.dots) ctx.fillRect(Math.round(x), Math.round(y), 2, 1); for (const i of [7, 14, 20, 26, 33]) ctx.drawImage(s.art, Math.round(s.dots[i][0] - 4), Math.round(s.dots[i][1])); }
    for (const b of game.bugs) { const open = Math.sin(t * 16 + b.k) > 0; ctx.fillStyle = b.c; const x = Math.round(b.x), y = Math.round(b.y - 14 + Math.sin(t * 3 + b.k) * 4); if (open) { ctx.fillRect(x - 3, y - 2, 2, 3); ctx.fillRect(x + 2, y - 2, 2, 3); } else ctx.fillRect(x - 1, y - 3, 3, 3); ctx.fillStyle = Art.LINE; ctx.fillRect(x, y - 1, 1, 3); }
    for (const b of bits) { if (b.ring) { const r = Math.round((.35 - b.life) * 20) + 2; ctx.fillStyle = '#fff6dd'; ctx.fillRect(b.x - r, b.y, 2, 1); ctx.fillRect(b.x + r, b.y, 2, 1); ctx.fillRect(b.x, b.y - r * .6, 2, 1); ctx.fillRect(b.x, b.y + r * .6, 2, 1); } else if (b.heart) ctx.drawImage(sprite('heart', Art.heart), Math.round(b.x - 4), Math.round(b.y)); else { ctx.globalAlpha = b.a ?? 1; ctx.fillStyle = b.c; ctx.fillRect(Math.round(b.x), Math.round(b.y), b.s || 2, b.s || 2); ctx.globalAlpha = 1; } }

    const sky = daylight(clock); if (sky[0] < 252 || sky[2] < 240) { // light, laid over everything at once
      dark.setTransform(1, 0, 0, 1, 0, 0); dark.globalCompositeOperation = 'source-over'; dark.fillStyle = `rgb(${sky})`; dark.fillRect(0, 0, VW, VH); dark.globalCompositeOperation = 'lighter'; dark.translate(-X, -Y); const lamp = clamp(world.indoor ? .75 : (245 - sky[0]) / 90, 0, 1);
      for (const l of world.lights) if (l.x + l.r > X && l.x - l.r < X + VW && l.y + l.r > Y && l.y - l.r < Y + VH) { const r = l.r * (1 + (still ? 0 : l.flicker * Math.sin(t * 9 + l.x) * .6 + l.flicker * Math.sin(t * 23) * .4)), g = dark.createRadialGradient(l.x, l.y, 0, l.x, l.y, r); g.addColorStop(0, `rgba(${l.c},${.95 * lamp})`); g.addColorStop(.45, `rgba(${l.c},${.42 * lamp})`); g.addColorStop(1, `rgba(${l.c},0)`); dark.fillStyle = g; dark.fillRect(l.x - r, l.y - r, r * 2, r * 2); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(shade, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.translate(-X, -Y);
    }
    // A small mark over anything nobody has looked at yet
    if (!world.quiet) for (const o of world.things) if (o.id && !seen[world.name + o.id] && sees(o)) { const y = o.y - o.art.height + (o.tip || 0) - 15 + Math.round(Math.sin(t * 3 + o.x) * 1.5); ctx.drawImage(sprite('mark', Art.mark), Math.round(o.x - 6), Math.round(y)); }
  };
  const words = (el, x, y) => { const s = screen.getBoundingClientRect().width / VW, w = el.offsetWidth / 2; el.style.transform = `translate(${Math.round(clamp((x - cam.x) * s - w, 6, innerWidth - w * 2 - 6))}px,${Math.round(Math.max(64, (y - cam.y) * s - el.offsetHeight))}px)`; };

  // ---- One moment
  const tidy = dt => {
    for (const b of bits) { b.life -= dt; if (b.vy !== undefined) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.g ?? 190) * dt; } if (b.heart) b.y -= 16 * dt; } bits = bits.filter(b => b.life > 0);
    if (!still) { if (Math.random() < dt * 1.6) for (const o of world.things) if (o.smoke) bits.push({ x: o.x + o.smoke[0] + rand(-2, 3), y: o.y + o.smoke[1], vx: rand(3, 9), vy: -14, g: 0, life: 2.6, c: '#f3ece6', s: Math.random() < .5 ? 4 : 3, a: .5 }); if (world.leaves && Math.random() < dt * 5) bits.push({ x: cam.x + rand(0, VW * 1.2), y: cam.y - 6, vx: rand(-26, -8), vy: rand(16, 30), g: 0, life: 12, c: ['#dd8838', '#bf602c', '#f3b757'][Math.floor(rand(0, 3))], s: 2 }); }
    for (const b of game.birds) { b.wait -= dt; const scare = Math.hypot(b.x - me.x, b.y - me.y) < 18 || Math.hypot(b.x - yuumi.x, b.y - yuumi.y) < 22; if (scare && !b.go) b.wait = 0; if (b.wait < 0) { b.go = !b.go; b.wait = b.go ? rand(.5, 1.4) : rand(1, 4); const a = scare ? Math.atan2(b.y - me.y, b.x - me.x) : rand(0, 7); b.dx = Math.cos(a); b.dy = Math.sin(a) * .7; b.fast = scare ? 62 : 20; b.flip = b.dx < 0; } b.peck = !b.go && Math.floor(time * 3 + b.k) % 5 === 0; if (b.go) { const x = b.x + b.dx * b.fast * dt, y = b.y + b.dy * b.fast * dt; if (world.free(...cell({ x, y }))) { b.x = x; b.y = y; } else b.wait = -1; } }
    for (const b of game.bugs) { b.turn -= dt; if (b.turn < 0) { b.turn = rand(.6, 2); const a = Math.atan2(b.home.y - b.y, b.home.x - b.x) + rand(-1.6, 1.6); b.vx = Math.cos(a) * 18; b.vy = Math.sin(a) * 13; } b.x += b.vx * dt; b.y += b.vy * dt; }
  };
  const look = (dt, snap) => {
    const wide = world.w * T, high = world.h * T, over = Math.round(76 * dpr / Z), top = Math.round(56 * dpr / Z); // room to scroll out from under the bars
    const aim = (p, size, view, a, b) => size + a + b <= view ? (size - view) / 2 : clamp(p - view / 2, -a, size - view + b);
    const x = aim(me.x, wide, VW, 0, 0), y = aim(me.y - (world.quiet ? 2 : 12), high, VH, world.indoor ? top : 0, world.indoor ? over : 0), k = snap ? 1 : 1 - Math.exp(-dt * 7); cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k;
  };
  const step = dt => { time += dt; clock = (clock + dt / 42) % 24; walk(dt); kick(dt); yuumi.update(dt); tidy(dt); look(dt); hush -= dt; };
  const labels = () => {
    const show = target && !dialog.open && !me.climb && !(target === yuumi && hush > 0); tip.hidden = !show; if (show) { $('#tip b').textContent = target === yuumi ? 'Pet Yuumi' : target.label; words(tip, target.x, target === yuumi ? yuumi.y - 28 - yuumi.fat * 3 : Math.max(target.y - target.art.height + (target.tip || 0) - 2, me.y - 74)); }
    const s = $('#say'); s.hidden = hush <= 0 || !speech; if (!s.hidden) words(s, speech.x, speech.y - (speech.lift || 0) - (speech === yuumi ? 24 + yuumi.fat * 3 : 32));
    const h = Math.floor(clock), m = Math.floor((clock % 1) * 6) * 10, words12 = `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; if ($('#clock b').textContent !== words12) $('#clock b').textContent = words12;
  };
  const frame = now => { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!dialog.open) step(dt); draw(time); labels(); running = requestAnimationFrame(frame); };

  const size = () => {
    dpr = devicePixelRatio || 1; const w = innerWidth, h = innerHeight, mw = world.w * T, mh = world.h * T;
    let z = Math.max(2, Math.min(w / 430, h / (world.quiet ? 268 : 236))); if (!world.indoor) z = Math.max(z, w / mw, h / mh); Z = Math.max(1, Math.round(z * dpr)); if (!world.indoor) while (w * dpr / Z > mw || h * dpr / Z > mh) Z++;
    VW = Math.ceil(w * dpr / Z); VH = Math.ceil(h * dpr / Z); screen.width = shade.width = VW; screen.height = shade.height = VH; screen.style.width = VW * Z / dpr + 'px'; screen.style.height = VH * Z / dpr + 'px'; look(0, true);
  };

  // ---- Arriving somewhere
  const worlds = {};
  const enter = name => {
    if (!Worlds[name]) name = 'farm'; world = worlds[name] ||= Worlds[name](); clock = world.clock; time = 0; bits = []; speech = null; target = null;
    me = { x: world.start[0] * T, y: world.start[1] * T, dir: 'down', flip: false, step: 0, hat: true, still: 0, moving: false, path: null, goal: null, look: 0, climb: 0, lift: 0 };
    const [hx, hy] = [me.x, me.y];
    game = { world, me, route, treats: [], mounds: [], hat: null, bugs: [], birds: [], now: () => time, busy: () => dialog.open,
      ball: world.ball && { x: world.ball[0] * T, y: world.ball[1] * T, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 },
      say(who, text, ms) { speech = who; hush = ms / 1000; $('#say').textContent = text; }, tick(k) { if (!done[k]) { done[k] = true; store.set('yuumi-list', done); const b = $('#list'); b.classList.remove('ding'); void b.offsetWidth; b.classList.add('ding'); count(); } },
      puff(x, y, c, vx, vy) { if (bits.length < 120) bits.push({ x, y, c, vx, vy, life: .6 }); }, heart(x, y) { bits.push({ x, y, heart: true, life: 1 }); }, mound(x, y) { game.mounds.push({ x: Math.round(x), y: Math.round(y) }); if (game.mounds.length > 8) game.mounds.shift(); }, drop(x, y) { game.hat = { x, y }; },
      near(p) { const [x, y] = nearest(cell(p)); return { x: x * T + 8, y: y * T + 12 }; }, scatter(b) { b.vy = -40; b.vx = rand(-30, 30); b.turn = 1.2; } };
    for (let i = 0; i < world.bugs; i++) { const home = world.indoor ? { x: 27 * T, y: 7 * T } : { x: hx + rand(-150, 220), y: hy + rand(10, 90) }; game.bugs.push({ x: home.x, y: home.y, home, vx: 0, vy: 0, turn: 0, k: i * 2, c: world.leaves || world.indoor ? '#ffe9a8' : ['#fff6dd', '#f7cf5f', '#a9b8f0', '#f3a6b4', '#fff6dd'][i % 5] }); }
    for (let i = 0; i < world.birds; i++) game.birds.push({ x: hx - 40 - i * 26, y: hy + 20 + i * 14, wait: rand(0, 3), k: i * 3 });
    yuumi = makeYuumi(game); yuumi.place(hx + 34, hy + 8); yuumi.dir = 'down';
    $('#clock i').textContent = world.season; document.body.dataset.world = name; for (const a of document.querySelectorAll('#worlds a')) a.toggleAttribute('aria-current', a.hash === '#' + name);
    fillBar(); size(); draw(0);
  };
  const count = () => { $('#list span').textContent = `${Object.keys(TODO).filter(k => done[k]).length}/${Object.keys(TODO).length}`; };
  seen = store.get('zach-seen') || {}; done = store.get('yuumi-list') || {}; count();
  for (const b of document.querySelectorAll('[data-icon]')) b.prepend(Art.icons[b.dataset.icon].canvas());
  { const c = document.createElement('canvas'); c.width = 12; c.height = 10; c.getContext('2d').drawImage(cat('down', 'sit', 0, 0), -23, -25); $('#list').prepend(c); }
  $('#all').onclick = readAll; $('#list').onclick = list; $('#clock').onclick = () => { clock = (clock + 3) % 24; screen.focus({ preventScroll: true }); };
  addEventListener('hashchange', () => { if (dialog.open) dialog.close(); enter(location.hash.slice(1)); }); addEventListener('resize', size);
  if (matchMedia('(pointer: coarse)').matches) $('#hint').textContent = 'Tap anything to walk over and take a look.';
  setTimeout(() => { $('#hint').hidden = true; }, 8000);
  document.body.classList.add('playing'); enter(location.hash.slice(1) || 'farm'); requestAnimationFrame(frame);
  // For testing: move time by hand.
  window.farmland = { get me() { return me; }, get yuumi() { return yuumi; }, get game() { return game; }, get world() { return world; }, visit: id => visit(world.things.find(t => t.id === id || t.act === id)), pause: () => cancelAnimationFrame(running), run: s => { for (let i = 0; i < s * 60 && !dialog.open; i++) step(1 / 60); draw(time); labels(); }, seek: (x, y) => { me.x = x * T; me.y = y * T; look(0, true); draw(time); }, set clock(h) { clock = h; }, route };
}
