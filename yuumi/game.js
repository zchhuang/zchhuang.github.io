// You are Yuumi. Walk, jump on things, and knock them down. The words live in index.html, and Read it all shows them as an ordinary page.
{
  const T = 16, $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)], key = (x, y) => `${x},${y}`;
  const screen = $('#screen'), ctx = screen.getContext('2d', { alpha: false }), small = document.createElement('canvas'), g = small.getContext('2d', { alpha: false }), dialog = $('#panel'), body = $('#panel-body'), tip = $('#tip'), bar = $('#bar');
  const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
  const NAMES = { treat: 'Eat a treat', about: 'About Zach', resume: 'Resume', contact: 'Contact', thoughts: 'Thoughts', books: 'Top of mind books', movies: 'Top of mind movies', eats: 'Top of mind restaurants', games: 'Top of mind games', school: 'Berkeley', harvey: 'Harvey AI', article: 'My Harvey article', merge: 'Merge', airtable: 'Airtable', interns: 'Internships', pandemic: 'Pandemic Web', money: 'Big Budget', website: 'Websites', game: 'Game (WIP)' };
  const ICONS = { books: 'random' }, iconOf = id => { if (!Art.logos[id]) return Art.icons[ICONS[id] || id].canvas(); const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 192; c.className = 'logo'; g.scale(1.92, 1.92); Art.logos[id](g); return c; };
  const PLAY = { nap: 'Bed', box: 'Cardboard box', dig: 'Palm', tower: 'Cat tree', eat: 'Food bowl', wand: 'Feather wand', ball: 'Volleyball', wheel: 'Exercise wheel', laptop: 'Laptop', spin: 'Office chair', topple: 'Pile of games' }; // things that are only for fun, but still count as found
  const TODO = { zach: 'Sit on Zach', paper: 'Knock something off the desk', dig: 'Dig up the palm', box: 'Fit in the box', wand: 'Catch the feather', nap: 'Take a nap', games: 'Knock over all four games', pile: 'Lean on the pile', spin: 'Spin in the office chair', huge: 'Become enormous' };

  let room, me, Z = 3, dpr = 1, VW = 0, VH = 0, time = 0, last = 0, cam = { x: 0, y: 0 }, target = null, bits = [], speech = null, hush = 0, running = 0, wand = null, bug = null, crumbs = [], treats = 0, shake = 0, dt = 0, crown = null, laser = null;
  let seen = store.get('yuumi-seen') || {}, done = store.get('yuumi-did') || {}, crowned = !!store.get('yuumi-crown'); const made = {}, sprite = (k, draw) => made[k] ||= draw();
  const cat = (dir, pose, f, fat) => sprite(`y${dir}${pose}${f}${fat}${crowned}`, () => Art.yuumi(dir, pose, f, fat, crowned));
  const zoneAt = x => room.zones.find(z => x < z.to) || room.zones.at(-1), zoneOf = name => room.zones.find(z => z.name === name) || room.zones.find(z => z.name === 'home');

  // ---- Finding a way there
  const cell = p => [Math.floor(p.x / T), Math.floor((p.y - 3) / T)];
  const nearest = ([x, y]) => { if (room.free(x, y)) return [x, y]; for (let r = 1; r < 9; r++) { let best = null; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (room.free(x + i, y + j)) { const d = Math.hypot(i, j - .4); if (!best || d < best[2]) best = [x + i, y + j, d]; } if (best) return best; } return null; };
  const route = (from, to) => {
    const a = nearest(cell(from)), b = nearest(cell(to)); if (!a || !b) return null;
    const open = [[a[0], a[1], 0, 0]], cost = { [key(a[0], a[1])]: 0 }, came = {}, goal = key(b[0], b[1]);
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i][3] < open[m][3]) m = i;
      const [x, y, g] = open.splice(m, 1)[0], k = key(x, y);
      if (k === goal) { const out = []; let c = k; while (came[c]) { const [cx, cy] = c.split(',').map(Number); out.unshift({ x: cx * T + 8, y: cy * T + 12 }); c = came[c]; } return out; }
      if (g > cost[k]) continue;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + i, ny = y + j; if (!room.free(nx, ny) || (i && j && (!room.free(x, ny) || !room.free(nx, y)))) continue; const n = g + (i && j ? 1.42 : 1), q = key(nx, ny); if (n < (cost[q] ?? Infinity)) { cost[q] = n; came[q] = k; open.push([nx, ny, n, n + Math.hypot(nx - b[0], ny - b[1])]); } }
    }
    return null;
  };

  // ---- The lists in now.js become pages like any other
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  for (const id of ['eats', 'movies', 'books', 'games', 'thoughts']) {
    const a = make('article'), picks = NOW[id]; a.id = id; a.dataset.title = id === 'thoughts' ? 'Thoughts' : NAMES[id]; a.append(make('h3', a.dataset.title, 'page'));
    if (id === 'thoughts') for (const t of picks.length ? picks : [{ text: 'Nothing written down yet.' }]) { if (t.title) a.append(make('h4', t.title)); if (t.date) a.append(make('p', t.date, 'when')); for (const p of t.text.split(/\n\s*\n/)) a.append(make('p', p.trim())); }
    else { const ul = make('ul', '', 'top'); for (const p of picks.length ? picks : [null]) { const li = make('li', '', p ? '' : 'soon'), name = make(p && p.link ? 'a' : 'b', p ? p.name : 'Still deciding'); if (p && p.link) name.href = p.link; li.append(name); if (p && p.note) li.append(make('span', p.note)); ul.append(li); } a.append(ul); if (NOW.updated && picks.length) a.append(make('p', `Updated ${NOW.updated}`, 'when')); }
    if (!picks.length) a.className = 'empty'; $('#lately h2').after(a);
  }

  $('#lately').hidden = $('#to-lately').hidden = !document.querySelector('#lately article:not(.empty)');

  // ---- Panels
  const show = (title, icon, nodes, id) => { $('#panel-title').textContent = title; $('#panel-icon').replaceChildren(...(icon ? [icon] : [])); body.replaceChildren(...nodes); dialog.dataset.id = id; keys.clear(); if (!dialog.open) dialog.showModal(); body.scrollTop = 0; };
  const FINDS = [...Object.keys(NAMES).filter(id => id !== 'treat'), ...Object.keys(PLAY)], found = () => FINDS.filter(k => seen[k]).length, find = k => { if (seen[k]) return; seen[k] = true; store.set('yuumi-seen', seen); fillBar(); count(); ding(); };
  const open = id => { const a = document.getElementById(id); if (!a) return; find(id); show(a.dataset.title, iconOf(id), [...a.cloneNode(true).childNodes].filter(n => !n.matches?.('.page')), id); };
  // Read it all: the same words as an ordinary page. #read opens it, and so does a link to any of its sections.
  const playing = () => document.body.classList.contains('playing'), busy = () => dialog.open || !playing();
  const sync = () => {
    const id = location.hash.slice(1), at = id && id !== 'read' && document.querySelector(`#words #${CSS.escape(id)}`), read = id === 'read' || !!at; if (read !== playing()) return;
    if (dialog.open) dialog.close(); document.body.classList.toggle('playing', !read); keys.clear(); scrollTo(0, 0);
    if (read) { if (at) at.scrollIntoView(); else $('#words').focus({ preventScroll: true }); } else screen.focus({ preventScroll: true });
  };
  const readAll = () => { location.hash = 'read'; sync(); };
  addEventListener('hashchange', sync);
  const portrait = () => { const c = document.createElement('canvas'); c.width = 22; c.height = 22; c.getContext('2d').drawImage(cat('down', 'sit', 0, 0), -18, -25); return c; };
  const list = () => {
    const nodes = [make('p', crowned ? 'Everything found. The crown is Yuumi’s to keep.' : `${found()} of ${FINDS.length} found. There’s a reward for finding them all.`)], keyOf = t => t.id || t.act;
    for (const z of room.zones) { const ul = make('ul', '', 'finds'); for (const k of [...room.things.filter(t => keyOf(t) && t.x >= z.from && t.x < z.to).map(keyOf), ...(z.name === 'home' ? ['wand'] : [])]) ul.append(make('li', seen[k] ? NAMES[k] || PLAY[k] : '???', seen[k] ? 'done' : '')); nodes.push(make('h3', document.querySelector(`#worlds [data-room=${z.name}]`).textContent), ul); }
    const ul = make('ul', '', 'todo'); for (const k in TODO) ul.append(make('li', TODO[k], done[k] ? 'done' : '')); nodes.push(make('h3', 'Extra trouble, if you like'), ul);
    const links = make('ul', '', 'links'), li = make('li'), again = make('button', 'Start over'), see = make('button', 'See the reward'); see.type = 'button'; see.onclick = prize; if (crowned) { const top = make('ul', '', 'links'), li = make('li'); li.append(see); top.append(li); nodes.splice(1, 0, top); } again.type = 'button'; again.onclick = () => { seen = {}; done = {}; crowned = false; treats = me.fat = 0; for (const k of ['yuumi-seen', 'yuumi-did', 'yuumi-crown']) store.set(k, null); fillBar(); count(); dialog.close(); }; li.append(again); links.append(li); nodes.push(links);
    show('What Yuumi has found', portrait(), nodes, 'todo');
  };
  dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); });
  dialog.addEventListener('close', () => screen.focus({ preventScroll: true }));
  const count = () => { $('#list span').textContent = `${found()}/${FINDS.length}`; }, ding = () => { const b = $('#list'); b.classList.remove('ding'); void b.offsetWidth; b.classList.add('ding'); };
  const tick = k => { if (done[k]) return; done[k] = true; store.set('yuumi-did', done); };
  const say = (words, ms = 1500, who = me) => { speech = who; hush = ms / 1000; $('#say').textContent = words; };

  const fillBar = () => {
    if (!bar.childElementCount) { const ids = Object.keys(NAMES); bar.style.setProperty('--n', ids.length); bar.replaceChildren(...ids.map(id => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.title = NAMES[id]; b.setAttribute('aria-label', NAMES[id]); b.append(iconOf(id)); b.onclick = () => { screen.focus({ preventScroll: true }); id === 'treat' ? start(eat()) : seen[id] ? open(id) : goTo(id); }; return b; })); }
    for (const b of bar.children) b.classList.toggle('new', b.dataset.id !== 'treat' && !seen[b.dataset.id]);
  };

  // ---- Mischief. Each trick is a little script, played a moment at a time.
  const face = (dx, dy) => { if (Math.abs(dx) >= Math.abs(dy)) { me.dir = 'side'; me.flip = dx < 0; } else me.dir = dy < 0 ? 'up' : 'down'; };
  const pose = (p, dir) => { me.pose = p; if (dir) me.dir = dir; };
  const weigh = change => { const was = me.fat; treats = clamp(treats + change, 0, 11); me.fat = Math.min(5, Math.floor(treats / 2)); return me.fat - was; }; // two treats make a size, and running takes them off again
  const start = act => { if (me.act) return; me.path = null; me.goal = null; if (me.hop) me.then = act; else me.act = act; }; // in the air, it waits for the landing
  function* rest(s) { for (let t = 0; t < s; t += dt) yield; }
  function* until(s) { me.nudge = false; for (let t = 0; t < s && !me.nudge; t += dt) yield; } // stay a while, or until the visitor wants to move
  function* leap(x, y, lift, z, high = 14, time = .34) { // jump to a spot at some height; z decides what she is in front of
    const a = { x: me.x, y: me.y, lift: me.lift }; me.on = null; if (Math.abs(x - me.x) > 3) { me.dir = 'side'; me.flip = x < me.x; } else me.dir = lift > me.lift ? 'up' : 'down'; me.pose = 'crouch'; yield* rest(.12); me.pose = 'run'; if (lift > a.lift) me.z = z; me.air = true;
    for (let t = 0; t < time; t += dt) { const k = t / time; me.x = a.x + (x - a.x) * k; me.y = a.y + (y - a.y) * k; me.lift = a.lift + (lift - a.lift) * k + Math.sin(k * Math.PI) * high; me.step = 1; yield; }
    Object.assign(me, { x, y, lift, z, air: false });
  }
  const spotOf = t => { const [x, y] = nearest(t.spot || cell(t)); return { x: x * T + 8, y: y * T + 12 }; };
  function* down(t) { const s = spotOf(t); yield* leap(s.x, s.y, 0, 0, 8, .28); me.z = 0; pose('walk', 'down'); }
  const drop = t => { const o = t.top; t.fell = { x: t.x + o.x, y: t.y + 2, h: o.h + 0, vx: rand(22, 34), vy: rand(72, 88), vh: 40, turn: 0, spin: 7, art: o.art }; };
  function* visitThing(t) { face(0, -1); me.pose = 'walk'; me.step = 0; yield* rest(.12); open(t.id); yield; pose('sit', 'down'); } // walk up and read it
  function* trouble(t) { // only if asked
    const [px, lift] = t.perch; if (lift || px) yield* leap(t.x + px, t.y + 1, lift, t.z + 1); else face(t.x - me.x, t.y - me.y);
    if (t.top) { me.dir = 'side'; me.flip = t.top.x < px; pose('crouch'); yield* rest(.45); pose('dig'); me.step = 1; yield* rest(.14); me.step = 0; yield* rest(.14); me.step = 1; drop(t); yield* rest(.75); pose('sit', 'down'); say(pick(['oops.', 'it was like that.', 'gravity.', 'much better.']), 1500); if (t.id === 'resume') tick('paper'); if (room.things.filter(o => o.project).every(o => o.fell)) tick('games'); yield* rest(.7); }
    else if (t.grumble) { pose('sit', 'down'); tick('zach'); yield* rest(.4); say(t.grumble, 1900, { x: t.x - 28, y: t.y - 18 }); yield* until(6); }
    else if (t.cuddle) { me.dir = 'side'; for (let i = 0; i < .8; i += dt) { me.pose = 'dig'; me.step += dt * 9; t.wobble = Math.sin(time * 40); yield; } t.wobble = 0; heart(); say('mine.'); yield* rest(.6); }
    if (lift || px) yield* down(t);
  }
  const heart = () => bits.push({ x: me.x + rand(-6, 6), y: me.y - me.lift - 20, heart: true, life: 1 });
  function* eat() {
    pose('sit', 'down'); crumbs.push({ x: me.x + 14, y: me.y + 1, h: 26 + me.lift, rest: me.lift }); yield* rest(.35); me.dir = 'side'; me.flip = false; for (let t = 0; t < .6; t += dt) { me.pose = 'dig'; me.step += dt * 9; yield; } crumbs.pop();
    const bigger = weigh(1) > 0; say(me.fat === 5 ? 'ENORMOUS.' : bigger ? pick(['bigger.', 'more.', 'burp.']) : pick(['nom.', 'crunch.', 'nom nom.']), 1000); if (me.fat === 5) tick('huge'); pose('sit', 'down'); yield* rest(.3);
  }
  // A jump of her own, any time. Next to furniture she lands on top of it; anywhere else it is a hop, and she keeps walking while she is up there.
  const heading = () => [keys.has('r') - keys.has('l'), keys.has('d') - keys.has('u')], baseline = () => me.on ? me.on.h : 0;
  const reach = () => { // the top she would jump to from here, if there is one
    const [dx, dy] = heading(); if (dy > 0 || me.path || (Math.abs(wand.fx - me.x) < 13 && Math.abs(wand.y - me.y) < 12)) return null; let best = null;
    room.tops ||= room.things.flatMap(t => (t.tops || []).map(([from, to, h, dy = 0]) => ({ t, h, from: t.x + from, to: t.x + to, y: t.y + 1 + dy })));
    for (const s of room.tops) {
      const gap = s.from > me.x ? s.from - me.x : Math.min(0, s.to - me.x), rise = me.y - s.y; if (s === me.on || (dx && !dy && gap * dx <= 0) || (dy < 0 && rise < 0)) continue;
      if (me.on ? Math.abs(gap) > 48 || Math.abs(rise) > 20 || (!dx && (s.t !== me.on.t || s.h < me.on.h)) : Math.abs(gap) > 22 || rise > 36 || rise < -30) continue;
      const d = Math.hypot(gap, rise) + s.h / 10; if (!best || d < best.d) best = { s, d };
    }
    return best && best.s;
  };
  function* mount(s) { const [dx] = heading(); yield* leap(clamp(me.x + dx * 8, s.from, s.to), s.y, s.h, s.t.z + 1); me.on = s; pose('walk'); if (s.t.grumble) { tick('zach'); say(s.t.grumble, 1900, { x: s.t.x - 28, y: s.t.y - 18 }); } }
  function* off(dir = 0) { const s = me.on, [x, y] = nearest(dir ? [Math.floor((dir < 0 ? s.from - 14 : s.to + 14) / T), Math.floor(s.y / T)] : [Math.floor(me.x / T), Math.floor(s.y / T) + 1]); yield* leap(x * T + 8, y * T + 12, 0, 0, 8, .28); pose('walk'); }
  const jump = () => {
    if (me.act) { me.nudge = true; return; } if (me.hop) return; const s = reach(), [dx] = heading(); if (s) { start(mount(s)); return; }
    if (me.on && dx && (dx < 0 ? me.x - me.on.from : me.on.to - me.x) < 14) start(off(dx)); else { me.hop = { v: 128 }; me.idle = me.calm = 0; }
  };
  const busyWith = next => { if (!me.act && !me.on) return false; me.later = next; if (me.act) me.nudge = true; else start(off()); return true; }; // finish up, or get down, and then go
  const fly = () => {
    me.lift += me.hop.v * dt; me.hop.v -= 360 * dt; me.pose = 'run'; me.step = 1; me.idle = 0;
    if (me.lift > 5 && !me.on && wand.held <= 0 && Math.abs(wand.fx - me.x) < 13 && Math.abs(wand.y - me.y) < 12) { wand.held = 1.4; find('wand'); tick('wand'); say(pick(['got it.', 'mine.', 'mrrp!'])); }
    if (me.lift > baseline()) return; const next = me.then; me.lift = baseline(); me.hop = me.then = null; if (!still) for (const x of [-7, -4, 4, 7]) bits.push({ x: me.x + x, y: me.y - me.lift - 1, vx: x * 3, vy: -18, life: .22, c: '#e6d6ae' }); if (next) start(next);
  };
  // The volleyball rolls until it runs out of push, and bounces off anything solid. Walking into it counts too.
  const bat = (t, dx, dy, push) => { t.roll.vx = dx * push; t.roll.vy = dy * push; find('ball'); };
  const roll = t => { const r = t.roll, fast = Math.hypot(r.vx, r.vy); if (me.moving && me.lift < 8 && Math.hypot(t.x - me.x, t.y - me.y) < 11 && fast < 90) { const d = Math.hypot(t.x - me.x, t.y - me.y) || 1; bat(t, (t.x - me.x) / d, (t.y - me.y) / d, 150); } if (fast < 4) { r.vx = r.vy = 0; return; }
    const ok = (x, y) => [[-5, -2], [5, -2], [-5, 1], [5, 1]].every(([i, j]) => room.free(Math.floor((x + i) / T), Math.floor((y + j) / T))); if (ok(t.x + r.vx * dt, t.y)) t.x += r.vx * dt; else r.vx *= -.75; if (ok(t.x, t.y + r.vy * dt)) t.y += r.vy * dt; else r.vy *= -.75;
    r.turn += r.vx * dt / 6; const drag = Math.exp(-dt * 1.3); r.vx *= drag; r.vy *= drag; t.z = t.y; t.at = null; t.spot = [Math.floor(t.x / T) - 1, Math.floor((t.y - 3) / T)]; };
  const TRICKS = {
    *nap(t) { yield* leap(t.x, t.y - 14, 12, t.z + 1); pose('sleep', 'side'); tick('nap'); for (let i = 0; i < 6 && !me.nudge; i++) { say('z z z', 1500); yield* until(2.2); } pose('sit', 'down'); yield* rest(.2); yield* down(t); },
    *box(t) { yield* leap(t.x, t.y + 1, 4, t.z - 1); me.boxed = t; pose('sit', 'down'); tick('box'); say(me.fat > 2 ? 'it shrank.' : 'mine.'); yield* until(9); me.boxed = null; yield* down(t); },
    *dig(t) { face(t.x - me.x, 0); for (let i = 0; i < 1.8; i += dt) { me.pose = 'dig'; me.step += dt * 11; if (Math.random() < .4) bits.push({ x: t.x + rand(-4, 8), y: t.y - 12, vx: rand(-34, 34), vy: rand(-70, -30), life: .6, c: pick(['#694033', '#7d4f3b', '#4a2d26']) }); yield; } t.art = t.dug; tick('dig'); pose('sit', 'down'); say(pick(['gardening.', 'wasn’t me.'])); yield* rest(1); },
    *tower(t) { yield* leap(t.x + 8, t.y + 1, 37, t.z + 1, 12); yield* leap(t.x - 8, t.y + 1, 56, t.z + 1, 10); pose('sit', 'down'); say('i can see everything.'); yield* until(9); yield* down(t); },
    *laptop(t) { yield* leap(t.x + t.perch[0], t.y + 1, t.perch[1], t.z + 1); pose('sit', 'down'); say(pick(['asdfghjkl', 'i’m in a meeting.', 'ship it.', 'jjjjjjjjjj']), 1900); yield* until(8); yield* down(t); },
    *spin(t) { yield* leap(t.x, t.y, t.perch[1], t.z + 1); pose('sit', 'down'); yield* rest(.3); say('wheeeee', 1900); for (let i = 0, n = 0; i < 2.6; i += dt) { n += dt * (14 - i * 4.4); const k = Math.floor(n) % 4, dir = ['down', 'side', 'up', 'side'][k]; t.art = t.views[dir]; t.mirror = k === 3; me.pose = 'walk'; me.step = 0; me.dir = dir; me.flip = k === 3; me.z = t.z + (dir === 'up' ? -1 : 1); yield; } t.art = t.views.down; t.mirror = false; me.z = t.z + 1; pose('sit', 'down'); tick('spin'); say(pick(['again.', 'dizzy.'])); yield* until(5); yield* down(t); },
    *ball(t) { face(t.x - me.x, 0); pose('crouch'); yield* rest(.3); pose('dig'); me.step = 1; bat(t, t.x < me.x ? -1 : 1, rand(-.5, .5), 190); yield* rest(.35); say(pick(['spike!', 'mine.', 'boop.']), 1000); },
    *eat() { yield* eat(); },
    *wheel(t) {
      yield* leap(t.x, t.y + 1, 9, t.z + 1); pose('run', 'side'); me.flip = false; me.nudge = false; let turn = 0, pace = 0; const plump = me.fat > 0;
      for (let i = 0, slim = 0; !me.nudge && slim < (plump ? 2 : 7) && i < 40; i += dt) { pace = Math.min(1, pace + dt); turn += dt * pace * 34; me.step += dt * (6 + pace * 16); t.art = t.turns[Math.floor(turn) % 6]; const lost = weigh(-dt * pace * 1.3); if (lost < 0) say(me.fat ? pick(['lighter.', 'huff.', 'puff.']) : 'svelte.', 1100); if (!me.fat) slim += dt; yield; }
      if (!plump) say(pick(['zoom.', 'going nowhere.', 'again later.'])); pose('walk', 'side'); yield* rest(.15); yield* down(t);
    },
    *swat() { if (laser) face(laser.x - me.x, laser.y - me.y); pose('dig', 'side'); for (let i = 0; i < .5; i += dt) { me.step += dt * 9; yield; } if (laser && !laser.held) { laser = null; if (Math.random() < .4) say(pick(['got it?', 'where’d it go.', 'hm.', 'again.'])); } },
    *topple(t) { if (room.toppled) { say('art.'); yield* rest(.6); return; } face(1, 0); pose('crouch'); yield* rest(.5); pose('dig'); me.step = 1; for (const b of room.pile) { b.vx = rand(-20, 46) - b.h * .9; b.vy = rand(-14, 26); b.vh = rand(20, 70); b.spin = rand(-9, 9); b.loose = true; } room.toppled = true; shake = .3; yield* rest(.8); tick('pile'); pose('sit', 'down'); say('it was like that.', 1800); yield* rest(.9); },
    *pounce() { face(wand.fx - me.x, 0); pose('crouch'); yield* rest(.45); yield* leap(wand.fx - (me.flip ? -9 : 9), wand.y + 2, 0, 0, 20, .3); wand.held = 1.4; pose('dig', 'side'); me.step = 0; tick('wand'); say(pick(['got it.', 'mine.', 'mrrp!'])); for (let t = 0; t < 1.3; t += dt) { me.step += dt * 5; yield; } pose('sit', 'down'); yield* rest(.2); },
  };
  // The reward for finding everything: a photo of the real Yuumi, a crown, confetti, and gold dust when she sprints.
  const photo = () => { const i = new Image(960, 1071); i.src = 'images/yuumi-reward.webp'; i.alt = 'The real Yuumi, a white cat with pale orange ears, wearing a red Santa hat'; i.className = 'photo'; return i; };
  const prize = () => show('You found everything', portrait(), [make('p', `All ${FINDS.length} things, in all three rooms. Here’s the real Yuumi.`), photo(), make('p', 'She keeps the crown, and leaves gold dust when she sprints now.')], 'reward');
  function* coronation() {
    photo(); pose('sit', 'down'); say('…?', 900); crown = { h: 90 }; for (let t = 0; t < 1.2; t += dt) { crown.h = Math.max(0, 90 - t * 76); yield; }
    crown = null; crowned = true; store.set('yuumi-crown', true); say('QUEEN.', 2600); shake = .2;
    for (let t = 0, n = 0; t < 3; t += dt) { for (n += dt * (still ? 0 : 70); n > 1; n--) bits.push({ x: cam.x + rand(0, VW), y: cam.y + rand(-10, 40), vx: rand(-20, 20), vy: rand(-10, 40), life: rand(1, 1.8), c: pick(['#f6cf5a', '#fff0a6', '#d2574f', '#62815a', '#7ab8d0', '#f3bfcb']) }); yield; }
    prize(); yield;
  }
  const use = t => { if (!t || me.act) return; laser = null; if (t !== wand && !t.id) find(t.act); if (t === wand) { find('wand'); start(TRICKS.pounce()); } else if (t.id) start(visitThing(t)); else start(TRICKS[t.act](t)); };
  const naughty = t => t && t.trick && !t.fell, misbehave = () => { if (naughty(target) && !me.act) start(trouble(target)); };
  const go = t => { if (me.on && !me.act && t === me.on.t) { use(t); return; } if (busyWith(t)) return; me.goal = t; me.path = route(me, t === wand ? { x: wand.fx - 30, y: wand.y + 4 } : spotOf(t)); if (!me.path) { me.goal = null; use(t); } };
  const goTo = id => { laser = null; go(room.things.find(t => t.id === id)); };
  const visit = name => { laser = null; const [x, y] = zoneOf(name).start, to = { floor: true, x: x * T, y: y * T }; if (!busyWith(to)) { me.goal = null; me.path = route(me, to); } };

  // ---- Input
  const keys = new Set(), WAYS = { arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r' };
  addEventListener('keydown', e => {
    if (busy() || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
    if (WAYS[k]) { laser = null; keys.add(WAYS[k]); me.path = me.goal = me.later = null; me.nudge = true; e.preventDefault(); }
    else if ((k === 'e' || k === 'enter') && !e.target.closest('button, a')) { e.preventDefault(); if (!e.repeat) { if (me.act) me.nudge = true; else if (target) use(target); else say(pick(['meow.', 'mrrp?', 'mew.', 'what.'])); } }
    else if (k === ' ' && !e.target.closest('button, a')) { e.preventDefault(); if (!e.repeat) jump(); }
    else if (k === 'q') misbehave(); else if (k === 'm') say(pick(['meow.', 'MEOW.', 'mrrp?', 'mew.'])); else if (k === 't') start(eat()); else if (k === 'b') readAll();
  });
  let sprint = false, tapped = { at: 0, x: 0, y: 0 }; // hold Shift, or tap twice
  addEventListener('keydown', e => { if (e.key === 'Shift' && !busy()) sprint = true; });
  addEventListener('keyup', e => { if (e.key === 'Shift') sprint = false; keys.delete(WAYS[e.key.toLowerCase()]); }); addEventListener('blur', () => { keys.clear(); sprint = false; }); dialog.addEventListener('close', () => { sprint = false; });
  const spotAt = e => { const r = screen.getBoundingClientRect(), s = r.width / VW; return { x: (e.clientX - r.left) / s + cam.x, y: (e.clientY - r.top) / s + cam.y }; };
  const thingAt = p => { if (wand && Math.hypot(p.x - wand.fx, p.y - wand.y + 8) < 14) return wand; return room.things.filter(t => (t.id || t.act) && p.x > t.x - Math.max(12, t.art.width / 2) && p.x < t.x + Math.max(12, t.art.width / 2) && p.y > t.y - Math.max(t.tall || 0, t.art.height, t.top ? t.top.h + 34 : 0) && p.y < t.y + (t.id ? 24 : 4)).sort((a, b) => Math.abs(p.x - a.x) - Math.abs(p.x - b.x))[0]; };
  // Clicking points a laser. She goes to look at the thing it is on, or chases the dot across the floor, for as long as it is held and moved.
  const chase = p => { const to = { floor: true, x: p.x, y: p.y + 3 }; if (!busyWith(to)) { me.goal = null; me.path = route(me, to); } };
  const point = e => { if (!laser || !laser.held) return; const p = spotAt(e); if (!laser.moved && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 10) return; laser.moved = true; laser.x = p.x; laser.y = p.y; if (time - laser.at > .15) { laser.at = time; me.dash = true; chase(p); } };
  const letGo = () => { if (!laser || !laser.held) return; laser.held = false; if (laser.moved) chase(laser); }; for (const n of ['pointerup', 'pointercancel']) screen.addEventListener(n, letGo); addEventListener('blur', letGo);
  screen.addEventListener('pointerdown', e => { const p = spotAt(e), t = thingAt(p), twice = e.timeStamp - tapped.at < 380 && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 34; tapped = { at: e.timeStamp, x: e.clientX, y: e.clientY }; me.dash = twice; if (Math.hypot(p.x - me.x, p.y - me.y + me.lift + 8) < 13 && !me.act) { heart(); pose('pet', 'down'); me.calm = .8; say('prrrr'); return; } laser = { x: p.x, y: p.y, held: true, moved: false, at: time, spent: 0 }; try { screen.setPointerCapture(e.pointerId); } catch { /* already lifted */ } if (t) go(t); else chase(p); });
  screen.addEventListener('pointermove', e => { point(e); screen.style.cursor = thingAt(spotAt(e)) ? 'pointer' : 'default'; });

  // ---- One moment
  const walk = () => {
    if (me.act) { if (me.act.next().done) { me.act = null; if (!me.on) me.z = me.lift = 0; const l = me.later; me.later = null; if (l) { if (l.floor) me.path = route(me, l); else go(l); } } me.moving = false; me.pace = 0; target = null; return; }
    const fast = sprint || (me.path && (me.dash || me.path.length > 16)); if (!me.path) me.dash = false; let dx = keys.has('r') - keys.has('l'), dy = keys.has('d') - keys.has('u'); me.pace = me.moving ? Math.min(1, me.pace + dt * 1.6) : 0; const speed = 74 + me.pace * 48 - me.fat * 5 + (fast ? 90 : 0); let moved = false;
    if (me.on) { if (dy > 0 && !me.hop) { start(off()); return; } const x = clamp(me.x + dx * speed * dt, me.on.from, me.on.to); moved = x !== me.x; me.x = x; if (dx) { me.dir = 'side'; me.flip = dx < 0; me.idle = 0; } }
    else if (!dx && !dy && me.path) {
      const n = me.path[0];
      if (!n && me.hop) { /* lands first */ } else if (!n) { me.path = null; if (me.goal) { const g = me.goal; me.goal = null; use(g); return; } if (laser) { start(TRICKS.swat()); return; } }
      else { dx = n.x - me.x; dy = n.y - me.y; const d = Math.hypot(dx, dy); if (d < speed * dt + .5) { me.x = n.x; me.y = n.y; me.path.shift(); } else { me.x += dx / d * speed * dt; me.y += dy / d * speed * dt; } if (d > 1) face(dx, dy * 1.01); moved = true; }
    } else if (dx || dy) {
      const d = Math.hypot(dx, dy), ok = (x, y) => [[-6, -5], [6, -5], [-6, 0], [6, 0]].every(([i, j]) => room.free(Math.floor((x + i) / T), Math.floor((y + j) / T))), nx = me.x + dx / d * speed * dt, ny = me.y + dy / d * speed * dt;
      if (ok(nx, me.y)) me.x = nx; if (ok(me.x, ny)) me.y = ny; if (dx) { me.dir = 'side'; me.flip = dx < 0; } else me.dir = dy < 0 ? 'up' : 'down'; moved = true;
    }
    me.moving = moved; me.calm -= dt; if (moved) { if (fast && weigh(-dt * .4) < 0) say(me.fat ? 'lighter.' : 'svelte.', 1100); if (fast && !still && Math.random() < dt * 16) bits.push({ x: me.x - (me.dir === 'side' ? (me.flip ? -9 : 9) : rand(-4, 4)), y: me.y - 1, vx: rand(-10, 10), vy: rand(-34, -16), life: .28, c: pick(crowned ? ['#f6cf5a', '#fff0a6', '#e0a636'] : ['#e6d6ae', '#cbb68c']) }); me.step += speed * dt / 7; me.pose = fast || me.pace > .8 ? 'run' : 'walk'; me.idle = 0; } else { me.idle += dt; if (me.calm < 0) { me.pose = me.idle > 14 ? 'sleep' : me.idle > .5 ? 'sit' : 'walk'; if (me.idle > .5) me.dir = me.pose === 'sleep' ? 'side' : 'down'; } me.step = 0; }
    if (me.hop) fly();
    let best = null; for (const t of me.on ? [me.on.t] : room.things) if (me.on) best = [t, 0]; else if (t.id || t.act) { const s = t.at ||= spotOf(t), d = Math.hypot(s.x - me.x, s.y - me.y); if (d < 26 && (!best || d < best[1])) best = [t, d]; }
    if (wand && !me.on && Math.hypot(wand.fx - me.x, wand.y - me.y) < 38 && (!best || best[1] > 14)) best = [wand, 0]; target = best && best[0];
  };
  const tumble = o => { if (o.h > 0 || o.vh > 0) { o.vh -= 330 * dt; o.h += o.vh * dt; o.x += o.vx * dt; o.y = Math.min(room.h * T - 18, o.y + o.vy * dt); o.turn += o.spin * dt; if (o.h <= 0) { o.h = 0; if (o.vh < -70) { o.vh *= -.32; o.vx *= .5; o.vy *= .4; o.spin *= .4; shake = Math.max(shake, .12); } else { o.vh = 0; o.vx = o.vy = 0; o.turn = Math.round(o.turn / (Math.PI / 2)) * Math.PI / 2; } } } };
  const step = d => {
    dt = d; time += dt; if (!crowned && !me.act && !me.hop && found() === FINDS.length) start(coronation()); walk(); for (const t of room.things) { if (t.fell) tumble(t.fell); if (t.roll) roll(t); } if (room.pile) for (const b of room.pile) if (b.loose) tumble(b); for (const c of crumbs) c.h = Math.max(c.rest, c.h - 90 * dt);
    if (wand) { wand.held -= dt; const sway = wand.held > 0 ? Math.sin(time * 20) * 2 : Math.sin(time * 1.7) * 20 + Math.sin(time * 4.1) * 5; wand.fx += (wand.x + sway - wand.fx) * Math.min(1, dt * 7); }
    if (laser && !laser.held && !me.path && !me.act && !me.later && (laser.spent += dt) > .5) laser = null;
    for (const b of bits) { b.life -= dt; if (b.vy !== undefined) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 190 * dt; } if (b.heart) b.y -= 16 * dt; } bits = bits.filter(b => b.life > 0); hush -= dt; shake = Math.max(0, shake - dt); look(dt); here();
  };
  const look = (dt, snap) => {
    const W = room.w * T, H = room.h * T, top = Math.round((innerWidth > 640 ? 84 : 92) * dpr / Z), low = Math.round((innerWidth > 640 ? 84 : 142) * dpr / Z), aim = (p, size, view, a, b) => size + a + b <= view ? (size + b - a - view) / 2 : clamp(p - view / 2, -a, size - view + b);
    const x = aim(me.x, W, VW, 0, 0), y = aim(me.y - 14, H, VH, top, low), k = snap ? 1 : 1 - Math.exp(-dt * 6); cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k;
  };

  // ---- Drawing. The scene is painted small, one dot to a pixel, and enlarged in a single step. Only the logos are drawn at full size.
  const oval = (x, y, r) => { g.fillStyle = 'rgba(40,24,50,.22)'; g.fillRect(Math.round(x - r + 2), Math.round(y - 2), r * 2 - 4, 5); g.fillRect(Math.round(x - r), Math.round(y - 1), r * 2, 3); };
  let signs = [], layer = 0; // the logos met on the way, to add once the scene is enlarged
  const paint = (a, x, y) => { g.drawImage(a, x, y); for (const [id, i, j, n] of a.logos || []) signs.push({ id, n, at: g.getTransform().translate(x + i, y + j), z: layer }); };
  const logo = (id, n) => sprite(`logo${id}${n}x${Z / soft}`, () => { const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = c.height = Math.round(n * Z / soft); k.scale(c.width / 100, c.width / 100); Art.logos[id](k); return c; });
  const loose = o => { oval(o.x, o.y, Math.min(11, o.art.width / 2.4)); g.save(); g.translate(Math.round(o.x), Math.round(o.y - o.h - 5)); g.rotate(Math.round(o.turn / (Math.PI / 8)) * Math.PI / 8); paint(o.art, -Math.round(o.art.width / 2), -Math.round(o.art.height / 2)); g.restore(); };
  const bake = () => { // everything that never changes: the floor with its rugs and pictures, and the light
    const canvas = () => { const c = document.createElement('canvas'); c.width = room.w * T; c.height = room.h * T; return [c, c.getContext('2d')]; }, [base, b] = canvas(), [light, l] = canvas();
    b.drawImage(room.canvas, 0, 0); for (const o of room.things) if (o.flat) b.drawImage(o.art, Math.round(o.x - o.art.width / 2), Math.round(o.y - o.art.height));
    if (room.beam) { b.fillStyle = 'rgba(255,240,190,.14)'; for (const s of [0, 43]) for (let y = 0; y < 92; y++) b.fillRect(room.beam + s - Math.floor(y * .32), 100 + y, 38, 1); }
    l.fillStyle = `rgb(${room.light})`; l.fillRect(0, 0, light.width, light.height); l.globalCompositeOperation = 'lighter';
    for (const { x, y, r, c } of room.lights) { const f = l.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${c},.4)`); f.addColorStop(1, `rgba(${c},0)`); l.fillStyle = f; l.fillRect(x - r, y - r, r * 2, r * 2); }
    room.base = base; room.shade = light;
  };
  const mask = document.createElement('canvas'), cut = mask.getContext('2d'); mask.width = 56; mask.height = 50;
  const catAt = () => { const still = ['sit', 'sleep', 'pet'].includes(me.pose); return { art: cat(me.dir, me.pose, still ? 0 : (Math.floor(me.step) % 4 + 4) % 4, me.fat), x: Math.round(me.x), y: Math.round(me.y - me.lift), flip: me.dir === 'side' && me.flip }; };
  const stamp = (to, c, x, y) => { to.save(); to.translate(x, y); if (c.flip) to.scale(-1, 1); to.drawImage(c.art, -28, -44); to.restore(); };
  const draw = t => {
    if (!room.base) bake(); signs = [];
    const X = Math.round(cam.x), Y = Math.round(cam.y + (shake > 0 && !still ? Math.sin(t * 70) * 1.5 : 0)); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2a1c26'; g.fillRect(0, 0, VW, VH); g.translate(-X, -Y); g.drawImage(room.base, 0, 0);
    const seen = (x, w) => x + w > X && x - w < X + VW, all = room.things.filter(o => !o.flat && seen(o.x, o.art.width / 2 + 2)), meZ = me.boxed ? me.boxed.z - .5 : me.z || me.y, c = catAt();
    if (room.fog) { const [x, y, w, h] = room.fog; g.save(); g.beginPath(); g.rect(x, y, w, h + 10); g.clip(); g.fillStyle = 'rgba(255,253,246,.72)'; for (let i = 0; i < 5; i++) { const fx = x + ((t * (2 + i * .6) + i * 31) % (w + 60)) - 50; g.fillRect(Math.round(fx), y + 13 + i * 3, 34 + i * 5, 3); g.fillRect(Math.round(fx + 6), y + 11 + i * 3, 18 + i * 3, 2); } g.restore(); }
    all.push({ z: meZ, me: true }); for (const o of room.things) if (o.fell && seen(o.fell.x, 40)) all.push({ z: o.fell.h > 4 ? o.z + 3 : o.fell.y, loose: o.fell }); for (const b of room.pile || []) if (seen(b.x, 40)) all.push({ z: b.y + (b.loose ? 0 : b.h * .001), loose: b }); if (wand && seen(wand.x, 40)) all.push({ z: wand.y, wand: true });
    all.sort((a, b) => a.z - b.z);
    for (const o of all) {
      layer = o.z;
      if (o.me) {
        if (!me.boxed && (!me.lift || me.hop)) oval(c.x, Math.round(me.y - baseline()), 8 + me.fat - Math.round((me.lift - baseline()) / 8));
        stamp(g, c, c.x, c.y);
        if (me.boxed) { const b = me.boxed, a = b.art; g.drawImage(a, 0, 11, a.width, a.height - 11, Math.round(b.x - a.width / 2), Math.round(b.y - a.height) + 11, a.width, a.height - 11); }
      } else if (o.roll) loose({ x: o.x, y: o.y + 1, h: 1, turn: o.roll.turn, art: o.art });
      else if (o.loose) loose(o.loose);
      else if (o.wand) { const x = Math.round(wand.x), y = Math.round(wand.y); oval(x, y, 7); g.fillStyle = Art.LINE; g.fillRect(x - 6, y - 3, 13, 4); g.fillStyle = '#bd8449'; g.fillRect(x - 5, y - 2, 11, 2); for (let i = 0; i < 34; i++) { g.fillStyle = i % 9 < 5 ? '#d8a660' : '#378ab0'; g.fillRect(x + Math.round(Math.sin(i / 34 * 1.5) * 3), y - 3 - i, 2, 1); } const tx = x + 3, ty = y - 37, fx = Math.round(wand.fx), fy = Math.round(wand.held > 0 ? y - 6 : y - 14 - Math.abs(wand.fx - wand.x) * .1); g.fillStyle = '#6b4238'; for (let i = 0; i <= 14; i++) { const k = i / 14; g.fillRect(Math.round(tx + (fx - tx) * k), Math.round(ty + (fy - ty) * k - Math.sin(k * Math.PI) * 3), 1, 1); } g.drawImage(sprite('feather', Rooms.feather), fx - 6, fy - 3); }
      else { const a = o.frames && !still ? o.frames[Math.floor(t * o.fps) % o.frames.length] : o.art, x = Math.round(o.x - a.width / 2 + (o.wobble || 0)), y = Math.round(o.y - a.height); g.fillStyle = 'rgba(40,24,50,.18)'; if (!o.tall) g.fillRect(x + 1, Math.round(o.y) - 1, a.width, 3); if (o.mirror) { g.save(); g.translate(x * 2 + a.width, 0); g.scale(-1, 1); } paint(a, x, y); if (o.mirror) g.restore(); if (o.top && !o.fell) paint(o.top.art, Math.round(o.x + o.top.x - o.top.art.width / 2), Math.round(o.y - o.top.h - o.top.art.height + 2)); }
    }
    g.globalCompositeOperation = 'multiply'; g.drawImage(room.shade, 0, 0); g.globalCompositeOperation = 'source-over';

    // Enlarge it, add the logos, and put Yuumi back in front of the ones she is in front of
    const k = Z / soft, put = s => { const m = s.at; ctx.setTransform(k * m.a, k * m.b, k * m.c, k * m.d, k * m.e, k * m.f); ctx.imageSmoothingEnabled = m.b !== 0; ctx.drawImage(logo(s.id, s.n), 0, 0, s.n, s.n); };
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(small, 0, 0); for (const s of signs) if (s.z <= meZ) put(s);
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = false;
    if (signs.length) { cut.globalCompositeOperation = 'source-over'; cut.clearRect(0, 0, 56, 50); stamp(cut, c, 28, 44); cut.globalCompositeOperation = 'source-in'; cut.drawImage(small, X - c.x + 28, Y - c.y + 44); ctx.drawImage(mask, c.x - 28 - X, c.y - 44 - Y); for (const s of signs) if (s.z > meZ) put(s); }
    ctx.setTransform(k, 0, 0, k, -X * k, -Y * k); ctx.imageSmoothingEnabled = false;
    if (crown) ctx.drawImage(sprite('crown', () => Art.crownArt().canvas()), Math.round(me.x - 5), Math.round(me.y - me.lift - 26 - me.fat * 3 - crown.h));
    for (const c of crumbs) ctx.drawImage(sprite('treat', () => Art.icons.treat.canvas()), Math.round(c.x - 8), Math.round(c.y - 12 - c.h));
    for (const b of bits) if (b.heart) ctx.drawImage(sprite('heart', Art.heart), Math.round(b.x - 4), Math.round(b.y)); else { ctx.fillStyle = b.c; ctx.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); }
    if (laser) { const x = Math.round(laser.x), y = Math.round(laser.y), r = !still && Math.sin(t * 22) > 0 ? 4 : 3; ctx.fillStyle = 'rgba(255,40,40,.28)'; ctx.fillRect(x - r, y - r + 1, r * 2 + 1, r * 2 - 1); ctx.fillRect(x - r + 1, y - r, r * 2 - 1, r * 2 + 1); ctx.fillStyle = '#ff2d2d'; ctx.fillRect(x - 1, y - 2, 3, 5); ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillStyle = '#ffd9d2'; ctx.fillRect(x, y, 1, 1); }
  };

  // The page is only touched when something on it changes, since every change makes the phone lay it out again.
  const was = new Map(), change = (el, key, v, set) => { const o = was.get(el) || {}; if (o[key] === v) return false; o[key] = v; was.set(el, o); set(v); return true; };
  document.fonts?.ready.then(() => was.clear()); // sizes were measured in another font
  const hide = (el, v) => change(el, 'hidden', v, v => { el.hidden = v; }), write = (el, v) => change(el, 'text', v, v => { el.textContent = v; });
  const words = (el, x, y, text) => {
    if (change(el, 'measured', text + innerWidth, () => {})) { el.wide = el.offsetWidth / 2; el.high = el.offsetHeight; } const s = Z / dpr;
    change(el, 'at', `translate(${Math.round(clamp((x - cam.x) * s - el.wide, 6, innerWidth - el.wide * 2 - 6))}px,${Math.round(Math.max(70, (y - cam.y) * s - el.high))}px)`, v => { el.style.transform = v; });
  };
  const labels = () => {
    const h = Math.round((136 - cam.y) * Z / dpr); change(east, 'top', h, v => { east.style.top = `${v}px`; }); change(west, 'top', shown() && card.offsetTop > 150 ? Math.min(h, card.offsetTop - 34) : h, v => { west.style.top = `${v}px`; }); // clear of the controls card
    const on = !!target && !dialog.open && !me.act && hush <= 0; hide(tip, !on); if (on) { const n = naughty(target), a = target === wand ? 'Pounce' : target.label, b = n ? target.trick : ''; write($('#look b'), a); hide($('#trick'), !n); if (n) write($('#trick b'), b); words(tip, me.x, me.y - me.lift - 28 - me.fat * 3, a + b); }
    const s = $('#say'), quiet = hush <= 0 || !speech; hide(s, quiet); if (!quiet) words(s, speech.x, speech === me ? me.y - me.lift - 25 - me.fat * 3 : speech.y, s.textContent);
  };
  // Full speed while something is happening, a gentle twenty a second while she sits, and nothing at all behind an open panel.
  let shownAt = 0, slow = 0, soft = 1;
  const lively = () => me.moving || me.act || me.hop || me.path || laser || crown || bits.length || crumbs.length || shake > 0 || keys.size || room.things.some(o => (o.fell && (o.fell.h > 0 || o.fell.vh > 0)) || (o.roll && (o.roll.vx || o.roll.vy))) || (room.pile || []).some(b => b.loose && b.h > 0) || Math.abs(cam.x - lively.x) > .2 || Math.abs(cam.y - lively.y) > .2;
  const frame = now => {
    running = requestAnimationFrame(frame); if (!playing() || dialog.open) { last = now; if (playing()) labels(); return; }
    const busy = lively(); if (!busy && now - shownAt < 45) return;
    const gap = now - last; if (busy && soft === 1 && gap < 250) { slow = gap > 26 ? slow + 1 : Math.max(0, slow - 2); if (slow > 45) { soft = 2; size(); } } // still behind: draw half as fine
    last = shownAt = now; lively.x = cam.x; lively.y = cam.y; step(Math.min(.07, gap / 1000 || 0)); draw(time); labels();
  };
  const size = () => { dpr = devicePixelRatio || 1; Z = soft * Math.max(1, Math.round(clamp(Math.min(innerWidth / 430, innerHeight / 262), 2, 9) * dpr / soft)); VW = Math.ceil(innerWidth * dpr / Z); VH = Math.ceil(innerHeight * dpr / Z); small.width = VW; small.height = VH; screen.width = VW * Z / soft; screen.height = VH * Z / soft; screen.style.width = VW * Z / dpr + 'px'; screen.style.height = VH * Z / dpr + 'px'; look(0, true); };

  const here = () => { const n = zoneAt(me.x).name; if (n === here.now) return; here.now = n; for (const a of document.querySelectorAll('#worlds a')) a.toggleAttribute('aria-current', a.dataset.room === n); const i = room.zones.findIndex(z => z.name === n); sign(west, room.zones[i - 1]); sign(east, room.zones[i + 1]); };
  // Signs floating at the edges of the screen, level with the doorways, that say what is through there.
  const west = $('#west'), east = $('#east'), sign = (b, zone) => { b.hidden = !zone; if (!zone) return; const name = document.querySelector(`#worlds [data-room=${zone.name}]`).textContent; b.querySelector('span').textContent = name; b.setAttribute('aria-label', `Go to ${name}`); b.dataset.room = zone.name; };
  for (const [b, flip] of [[west, false], [east, true]]) { const p = Art.pix(8, 11); for (let i = 0; i < 6; i++) p.box(1 + i, 5 - i, 1, i * 2 + 1, '#4d6b4b'); b[flip ? 'append' : 'prepend'](Art.pix(8, 11).put(p, 0, 0, flip).canvas()); b.onclick = () => { visit(b.dataset.room); screen.focus({ preventScroll: true }); }; b.addEventListener('pointerdown', () => moved()); }
  const enter = name => {
    room ||= Rooms.flat(); const at = zoneOf(name).start, fat = me ? me.fat : 0; bits = []; crumbs = []; laser = null; hush = 0; target = null;
    me = { x: at[0] * T, y: at[1] * T, z: 0, lift: 0, hop: null, then: null, on: null, dir: 'down', flip: false, pose: 'sit', step: 0, fat, idle: 1, calm: 0, pace: 0, act: null, path: null, goal: null }; wand ||= { x: room.wand[0] * T, y: room.wand[1] * T, fx: room.wand[0] * T, held: 0 };
    here(); fillBar(); size(); draw(time);
  };
  count(); $('#all').prepend(Art.icons.random.canvas()); { const c = document.createElement('canvas'); c.width = 12; c.height = 10; c.getContext('2d').drawImage(cat('down', 'sit', 0, 0), -23, -25); $('#list').prepend(c); }
  $('#look').onclick = () => { use(target); screen.focus({ preventScroll: true }); }; $('#trick').onclick = () => { misbehave(); screen.focus({ preventScroll: true }); };
  $('#all').onclick = readAll; $('#list').onclick = list; for (const a of document.querySelectorAll('#worlds a')) a.onclick = e => { e.preventDefault(); visit(a.dataset.room); screen.focus({ preventScroll: true }); }; addEventListener('resize', size);
  // The controls show on arrival, then shrink into the button once you are moving. Opened by hand, they stay until closed.
  const card = $('#controls'), help = $('#help'); let tuck = 0;
  const controls = on => { clearTimeout(tuck); tuck = 0; if (!on && card.contains(document.activeElement)) help.focus({ preventScroll: true }); card.classList.toggle('away', !on); card.inert = !on; help.setAttribute('aria-expanded', on); };
  const shown = () => !card.classList.contains('away'), tuckIn = ms => { clearTimeout(tuck); tuck = setTimeout(() => card.matches(':hover') && !matchMedia('(pointer: coarse)').matches ? tuckIn(1500) : controls(false), ms); };
  const moved = () => { if (tuck && !card.dataset.moved) { card.dataset.moved = true; tuckIn(3500); } };
  help.onclick = () => { controls(!shown()); screen.focus({ preventScroll: true }); }; card.querySelector('button').onclick = () => { controls(false); screen.focus({ preventScroll: true }); };
  addEventListener('keydown', e => { if (busy() || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(); if ((k === 'h' || k === '?') && !e.repeat) controls(!shown()); else if (k === 'escape' && shown()) controls(false); else if (WAYS[k] || k === ' ') moved(); });
  for (const el of [screen, bar, $('#worlds')]) el.addEventListener('pointerdown', moved); if (matchMedia('(pointer: coarse)').matches) { card.classList.add('touch'); $('#jump').hidden = false; }
  { const p = Art.pix(11, 8); for (let i = 0; i < 6; i++) p.box(5 - i, 1 + i, i * 2 + 1, 1, '#4d6b4b'); $('#jump').prepend(p.canvas()); $('#jump').addEventListener('pointerdown', e => { e.preventDefault(); jump(); moved(); }); $('#jump').onclick = e => { if (!e.detail) jump(); }; } tuckIn(12000);
  document.body.classList.add('playing'); enter(location.hash.slice(1) || 'home'); sync(); requestAnimationFrame(frame);
  // For testing: move time by hand.
  window.catland = { get me() { return me; }, get room() { return room; }, get done() { return done; }, get wand() { return wand; }, get laser() { return laser; }, weigh, use: a => go(a === 'wand' ? wand : room.things.find(t => t.act === a || t.id === a)), trick: id => { target = room.things.find(t => t.id === id); misbehave(); }, goTo, travel: n => enter(n), visit, pause: () => cancelAnimationFrame(running), run: s => { for (let i = 0; i < s * 60 && !dialog.open; i++) step(1 / 60); draw(time); labels(); } };
}
