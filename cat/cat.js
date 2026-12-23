// Yuumi lives on this page. She steals the pointer, digs up the plant, plays with her toys and grows when she is fed.
// The pointer always comes back: after a few seconds, on a click or key press, or if you tug hard enough.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;
  const SIZE = 300, GROUND = 210, dpr = Math.min(2, devicePixelRatio || 1);

  const land = document.createElement('div');
  land.className = 'catland';
  land.setAttribute('aria-hidden', 'true');
  document.body.append(land);

  // ---- Small helpers
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
  const view = () => ({ l: scrollX, t: scrollY, r: scrollX + root.clientWidth, b: scrollY + innerHeight });
  const boxOf = el => { const b = el.getBoundingClientRect(); return { l: b.left + scrollX, r: b.right + scrollX, t: b.top + scrollY, b: b.bottom + scrollY }; };
  const inside = ([x, y]) => { const v = view(), s = yuumi.size; return [clamp(x, 60 * s, v.r - 60 * s), clamp(y, v.t + Math.min(95 * s, innerHeight * .6), v.b - 14)]; };
  const visible = b => { const v = view(); return b.t > v.t + 95 && b.t < v.b - 20 && b.r - b.l > 60; };
  const busy = el => !!(el && el.closest && el.closest('a, button, input, textarea, select, label, .toy'));

  const { POSES, draw, dotOf, picture, arrow: drawArrow } = Yuumi;
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };

  // ---- How big she is. Every treat makes her rounder, and every third one bigger.
  const SMALL = root.clientWidth < 768, BASE = SMALL ? .6 : .72, FULL = 18;
  const sizeAt = treats => BASE * (1 + Math.floor(Math.min(treats, FULL) / 3) * (SMALL ? .22 : .25));

  class Cat {
    constructor() {
      Object.assign(this, { x: 0, y: 0, z: 0, vx: 0, vy: 0, dir: -1, face: -1, step: 0, pose: 'stand', now: { ...POSES.stand }, blink: rand(-3, 0), paw: null, wiggle: 0, look: [0, 0], loot: null, air: false, mood: '', mind: null, order: null, purring: 0, treats: 0, fat: 0, size: BASE });
      this.canvas = document.createElement('canvas'); this.words = document.createElement('span');
      this.words.className = 'says'; this.canvas.className = 'yuumi';
      this.ctx = this.canvas.getContext('2d');
      land.append(this.canvas, this.words);
      this.weigh(Math.floor(clamp(Number(store.get('yuumi-treats')) || 0, 0, FULL) / 2)); // she slims down between visits
    }
    weigh(treats) {
      this.treats = treats; this.size = sizeAt(treats); store.set('yuumi-treats', treats);
      this.room = SIZE * this.size / BASE;
      this.canvas.width = this.canvas.height = this.room * dpr; this.canvas.style.width = this.canvas.style.height = this.room + 'px';
    }
    say(words, ms = 1100) { this.words.textContent = words; this.words.classList.add('on'); clearTimeout(this.hush); this.hush = setTimeout(() => this.words.classList.remove('on'), ms); }
    act(what) { if (this.inBox) this.inBox(); this.mind = what; this.mood = ''; this.toy = null; this.paw = null; this.wiggle = 0; this.air = false; this.vx = this.vy = 0; }
    turn(x) { if (Math.abs(x - this.x) > 4) this.dir = x > this.x ? 1 : -1; }
    mouth() { return [this.x + (this.now.x + 11) * this.size * this.dir, this.y - this.z + (this.now.y + 9) * this.size]; }
    under([x, y]) { return Math.abs(x - this.x) < 48 * this.size && y > this.y - this.z - 84 * this.size && y < this.y + 6; }

    paint(t) {
      const { ctx, size: s } = this;
      const { room } = this, ground = room * GROUND / SIZE, dot = dotOf(s), snap = v => Math.round(v / dot) * dot;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, room, room);
      ctx.translate(Math.round(room / 2), Math.round(ground));
      draw(ctx, this, t);
      this.canvas.style.transform = `translate(${snap(this.x) - Math.round(room / 2)}px,${snap(this.y) - Math.round(ground)}px)`;
      this.words.style.transform = `translate(${clamp(this.x + 26 * this.dir - this.words.offsetWidth / 2, 6, root.clientWidth - this.words.offsetWidth - 6)}px,${this.y - this.z - 114 * s}px)`;
    }

    frame(now, dt) {
      const t = now / 1000;
      if (this.gone) return;
      if (!this.mind || this.mind.next().done) this.act(life(this));
      this.x += this.vx * dt; this.y += this.vy * dt;
      const pace = Math.hypot(this.vx, this.vy);
      this.step = (this.step + pace * dt / mix(46, 104, clamp((pace - 110) / 170, 0, 1)) / this.size) % 1;
      this.face += clamp(this.dir - this.face, -dt * 14, dt * 14);
      if (Math.abs(this.face) < .15) this.face = .15 * this.dir;
      const goal = POSES[this.pose], ease = 1 - Math.exp(-dt * (this.air ? 26 : 11));
      for (const key in goal) this.now[key] = mix(this.now[key], goal[key], ease);
      this.fat += clamp(Math.min(1, this.treats / 10) - this.fat, -dt * .5, dt * .5);
      this.blink -= dt; if (this.blink < -rand(2.5, 6)) this.blink = .13;
      const eye = this.mouth(), [px, py] = real(), d = Math.hypot(px - eye[0], py - eye[1]) || 1;
      this.look = this.paw ? [1, .5] : ptr.seen ? [(px - eye[0]) / d * this.dir, (py - eye[1]) / d] : [Math.sin(t * .6), 0];
      if (this.loot) { // the pointer trails behind the run, and leans toward your hand
        const l = this.loot, lean = clamp(Math.abs(this.vx) * .0016 + Math.sin(t * 17) * .12 * clamp(pace / 200, 0, 1), -1, 1);
        l.x = mix(l.x, clamp(pull[0] * .22, -16, 16), .3); l.y = mix(l.y, clamp(pull[1] * .22, -14, 14), .3);
        l.turn = mix(l.turn, (this.face < 0 ? -1 : 1) * lean + .1, .25);
      }
      this.paint(t);
    }
  }

  // ---- The visitor's pointer
  const ptr = { cx: 0, cy: 0, seen: false, on: null, moved: 0, down: false, typed: -1e9 };
  const real = () => [ptr.cx + scrollX, ptr.cy + scrollY];
  let stolen = false, pull = [0, 0], effort = 0, clock = performance.now(), dt = 0, out = false, running = false, nextHeist = clock + 7000;

  const giveBack = quick => {
    if (!stolen) return;
    stolen = false; yuumi.loot = null;
    if (quick) { root.classList.remove('stolen'); return; }
    // A drawn pointer slides from the cat to where the real one is, and then the real one shows again.
    const arrow = document.createElement('canvas'), from = yuumi.mouth();
    arrow.width = arrow.height = 64 * dpr; arrow.style.cssText = 'width:64px;height:64px;z-index:9999';
    const c = arrow.getContext('2d'); c.scale(dpr, dpr); c.translate(16, 16); drawArrow(c);
    land.append(arrow);
    const start = performance.now();
    const slide = now => {
      const k = clamp((now - start) / 260, 0, 1), e = 1 - Math.pow(1 - k, 3), [tx, ty] = real();
      arrow.style.transform = `translate(${mix(from[0], tx, e) - 16}px,${mix(from[1], ty, e) - 16}px)`;
      if (k < 1) requestAnimationFrame(slide); else { arrow.remove(); if (!stolen) root.classList.remove('stolen'); }
    };
    requestAnimationFrame(slide);
  };
  const caught = () => { giveBack(); yuumi.act(sulk(yuumi, 'fine.')); };

  let strokes = 0, side = 0, touched = null, swallow = false;
  const under = at => !out && !still && !yuumi.inBox && yuumi.under(at) ? yuumi : null;
  const pet = (cat, ms) => {
    cat.purring = performance.now() + ms;
    if (cat.mood !== 'pet' && !cat.air) cat.act(petted(cat));
  };
  const chatter = cat => { if (cat.mood !== 'pet') cat.say(cat.mood === 'nap' ? 'mrr…' : pick(['meow.', 'mrrp?', 'mew.', 'what.'])); };

  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const dx = e.clientX - ptr.cx, dy = e.clientY - ptr.cy;
    if (ptr.seen && stolen) { pull = [pull[0] + dx * .5, pull[1] + dy * .5]; effort += Math.hypot(dx, dy); }
    ptr.cx = e.clientX; ptr.cy = e.clientY; ptr.seen = true; ptr.on = e.target; ptr.moved = performance.now();
    // Rubbing back and forth over a cat is petting.
    const cat = !stolen && under(real()), way = Math.sign(dx);
    if (!cat) { strokes = 0; return; }
    if (way && way !== side) { side = way; strokes++; }
    if (strokes >= 4) pet(cat, 1100);
  }, { passive: true });
  root.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') { ptr.seen = false; giveBack(true); } });
  addEventListener('blur', () => giveBack(true));
  addEventListener('pointerup', () => { ptr.down = false; });
  addEventListener('pointercancel', () => { ptr.down = false; });
  // The first click while the pointer is stolen only frees it, so nothing is pressed by accident.
  addEventListener('pointerdown', e => {
    ptr.down = true; swallow = stolen; touched = null;
    if (stolen) { e.preventDefault(); e.stopPropagation(); caught(); return; }
    if (busy(e.target)) return;
    const at = [e.clientX + scrollX, e.clientY + scrollY], cat = under(at), touch = e.pointerType === 'touch';
    if (cat) { if (touch) touched = { cat, y: scrollY }; else chatter(cat); } else if (touch) touched = { at, y: scrollY };
  }, true);
  addEventListener('click', e => {
    if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); return; }
    if (touched && Math.abs(scrollY - touched.y) < 4 && !out && !still) { if (touched.cat) pet(touched.cat, 1500); else if (!yuumi.air) yuumi.act(chase(yuumi, touched.at)); }
    touched = null;
  }, true);
  addEventListener('keydown', () => { ptr.typed = performance.now(); if (stolen) caught(); }, true);

  // ---- The to-do list
  // A job is done once it has happened `goal` times. Finishing a page turns to the next.
  const list = document.querySelector('.todo'), PAGES = [
    { steal: [mouse ? 'steal a cursor' : 'catch a finger'], dig: ['dig up the plant'], wand: ['catch the feather'], pad: ['sit on the controller'], pet: ['get petted'], treat: ['eat a treat'] },
    { steal: [mouse ? 'steal three cursors' : 'catch three fingers', 3], wand: ['catch the feather five times', 5], mouse: ['catch the mouse'], bat: ['bat the volleyball five times', 5], box: ['sit in the box'], treat: ['eat ten treats', 10], big: ['get enormous', FULL] },
  ];
  let writeList = () => {}, page = 0, jobs = {};
  const showCount = job => { job.count.textContent = job.goal > 1 && !job.done ? ` ${Math.min(job.n, job.goal)}/${job.goal}` : ''; };
  const tick = (name, to) => {
    const job = jobs[name];
    if (!job || job.done) return;
    job.n = to ?? job.n + 1; job.done = job.n >= job.goal; job.li.classList.toggle('done', job.done); showCount(job);
    if (!Object.values(jobs).every(other => other.done)) return;
    if (page) list.querySelector('h3').textContent = 'Yuumi has nothing left to do';
    else { page = 1; setTimeout(() => { yuumi.say('there’s more.', 1800); writeList(); }, 5000); }
  };

  // ---- Behaviours. Each is a generator that runs one frame at a time, so any of them can be interrupted.
  const pep = cat => 1 - .4 * cat.treats / FULL; // she slows down as she fills up
  function* wait(ms) { const end = clock + ms; while (clock < end) yield; }
  function* go(cat, where, speed, near = 5) {
    cat.pose = speed > 150 ? 'run' : 'stand';
    for (let i = 0; i < 900; i++) {
      const [tx, ty] = typeof where === 'function' ? where() : where, dx = tx - cat.x, dy = ty - cat.y, d = Math.hypot(dx, dy);
      if (d < near) break;
      const v = Math.min(speed * pep(cat), d * 7 + 30), ease = 1 - Math.exp(-dt * 9);
      cat.vx = mix(cat.vx, dx / d * v, ease); cat.vy = mix(cat.vy, dy / d * v, ease);
      if (Math.abs(dx) > 10) cat.dir = dx > 0 ? 1 : -1;
      yield;
    }
    cat.vx = cat.vy = 0;
  }
  function* leap(cat, where, ms, high) {
    const a = [cat.x, cat.y], start = clock;
    cat.air = true; cat.pose = 'leap'; cat.vx = cat.vy = 0;
    for (let k = 0; k < 1;) {
      k = clamp((clock - start) / ms, 0, 1);
      const to = where();
      if (k < .8) cat.turn(to[0]);
      cat.x = mix(a[0], to[0], k); cat.y = mix(a[1], to[1], k); cat.z = Math.sin(k * Math.PI) * high;
      yield;
    }
    cat.z = 0; cat.air = false;
    if (cat.treats >= 12) thud(cat);
  }
  // Once she is big, landing makes the boxes around her hop.
  const thud = cat => {
    for (const el of document.querySelectorAll('.education, .timeline-content, .service-thumb, .btn-custom, .todo')) {
      const b = boxOf(el), far = Math.hypot(clamp(cat.x, b.l, b.r) - cat.x, clamp(cat.y, b.t, b.b) - cat.y);
      if (far < 500) el.animate([{ transform: 'none' }, { transform: `translateY(${-9 * (1 - far / 500)}px)` }, { transform: 'none' }], { duration: 260, delay: far * .3, easing: 'ease-out' });
    }
  };
  function* ready(cat, x, ms) { // the wiggle before a pounce
    cat.pose = 'crouch';
    for (const end = clock + ms; clock < end;) { cat.turn(typeof x === 'function' ? x() : x); cat.wiggle = clock > end - 620 ? Math.sin(clock / 34) * 2.6 : 0; yield; }
    cat.wiggle = 0;
  }
  function* sulk(cat, words) {
    cat.pose = 'sit'; cat.dir = -cat.dir; if (words) cat.say(words);
    yield* wait(1300); cat.pose = 'groom'; yield* wait(1700);
  }
  function* petted(cat) {
    cat.mood = 'pet'; cat.pose = 'pet'; cat.say('prrrrrr', 1500); tick('pet');
    nextHeist = Math.max(nextHeist, clock + 14000); // kindness buys some peace
    while (clock < cat.purring) { cat.wiggle = Math.sin(clock / 22) * .5; yield; }
    cat.wiggle = 0; cat.pose = 'sit'; yield* wait(900);
  }
  // ---- Treats
  const TREAT = ['..KKKK..KK', '.KTTTTKKTK', 'KTETTTTTTK', '.KTTTTKKTK', '..KKKK..KK'], TREAT_COLOURS = { K: '#6b4238', T: '#f0b56a', E: '#6b4238' };
  const treats = [];
  let held = null;
  const newTreat = (x, y) => {
    const el = picture(document.createElement('canvas'), TREAT, TREAT_COLOURS, 3), treat = { el, x, y, z: 0, vx: 0, vy: 0, vz: 0, spin: rand(-1, 1), turn: 0, down: false };
    el.className = 'treat'; land.append(el);
    return treat;
  };
  const toss = (treat, vx, vy) => { Object.assign(treat, { vx, vy, vz: 260, z: 20 }); treats.push(treat); if (treats.length > 15) treats.shift().el.remove(); };
  const placeTreat = treat => { treat.el.style.transform = `translate(${treat.x - 15}px,${treat.y - 12 - treat.z}px) rotate(${treat.turn}rad)`; };
  const moveTreats = () => {
    const v = view();
    for (const treat of treats) {
      if (treat.down) continue;
      const slow = Math.exp(-dt * 2.6);
      treat.vx *= slow; treat.vy *= slow; treat.x += treat.vx * dt; treat.y += treat.vy * dt;
      if (treat.x < 24 || treat.x > v.r - 24) { treat.x = clamp(treat.x, 24, v.r - 24); treat.vx *= -.6; }
      treat.y = clamp(treat.y, v.t + 30, v.b - 16);
      treat.vz -= 900 * dt; treat.z += treat.vz * dt; treat.turn += treat.spin * dt * 9;
      if (treat.z <= 0) {
        treat.z = 0; treat.vz = treat.vz < -90 ? treat.vz * -.42 : 0; treat.spin *= .5;
        if (!treat.vz && Math.hypot(treat.vx, treat.vy) < 30) { treat.down = true; treat.turn = Math.round(treat.turn / Math.PI) * Math.PI; noticed(); }
      }
      placeTreat(treat);
    }
  };
  // She drops anything for a treat, even your pointer.
  const noticed = () => { if (out || yuumi.mood === 'eat' || yuumi.air) return; if (stolen) giveBack(); yuumi.act(eat(yuumi)); };
  const nearest = cat => treats.filter(treat => treat.down).sort((a, b) => Math.hypot(a.x - cat.x, a.y - cat.y) - Math.hypot(b.x - cat.x, b.y - cat.y))[0];
  function* eat(cat) {
    cat.mood = 'eat';
    for (let treat; (treat = nearest(cat));) {
      const v = view(), way = treat.x - 46 * cat.size < 0 ? -1 : treat.x + 46 * cat.size > v.r ? 1 : cat.x < treat.x ? 1 : -1;
      yield* go(cat, () => [treat.x - way * 46 * cat.size, treat.y + 3], 380, 7);
      if (!treats.includes(treat)) continue;
      cat.dir = way; cat.pose = 'crouch'; yield* wait(220);
      cat.say(pick(['nom nom', 'crunch', 'nom.', 'mrrp!']), 900);
      for (const end = clock + 640; clock < end;) { cat.now.y += Math.sin(clock / 38) * 1.6; cat.now.eye = 0; yield; }
      treats.splice(treats.indexOf(treat), 1); treat.el.remove();
      tick('treat');
      const before = cat.size, after = Math.min(FULL, cat.treats + 1);
      if (sizeAt(after) !== before) { // she flickers between the two sizes, then stays the bigger one
        cat.pose = 'sit';
        cat.weigh(after);
        for (let i = 0; i < 6; i++) { cat.size = i % 2 ? sizeAt(after) : before; yield* wait(85); }
        cat.say(after === FULL ? 'ENORMOUS.' : pick(['bigger.', 'more.', 'burp.']), 1300);
      }
      cat.weigh(after); tick('big', after);
    }
    cat.pose = 'sit'; yield* wait(500); cat.pose = 'groom'; yield* wait(1200);
    nextHeist = Math.max(nextHeist, clock + 6000);
  }
  function* beg(cat) { // you are holding a treat
    cat.mood = 'beg';
    while (held) {
      const from = cat.x < held.x ? -1 : 1, spot = inside([held.x + from * 90 * cat.size, held.y + 60 * cat.size]);
      if (Math.hypot(spot[0] - cat.x, spot[1] - cat.y) > 70 * cat.size) yield* go(cat, spot, 330, 20);
      cat.pose = 'sit'; if (held) cat.turn(held.x);
      yield;
    }
    for (const end = clock + 2500; clock < end && treats.some(treat => !treat.down);) { const treat = treats.at(-1); if (treat) cat.turn(treat.x); cat.pose = 'crouch'; yield; }
  }

  function* chase(cat, at) { // a tap on a touch screen
    const from = cat.x < at[0] ? -1 : 1;
    yield* go(cat, inside([at[0] + from * 110, at[1] + 20]), 330, 14);
    yield* ready(cat, at[0], 550);
    yield* leap(cat, () => inside([at[0], at[1] + 12]), 300, 40);
    tick('steal'); cat.pose = 'sit'; cat.say(pick(['got it.', 'mine.'])); yield* wait(1200);
  }

  // Stand so that the mouth, not the middle of the cat, reaches a point.
  const reach = (cat, [x, y], way) => [x - way * (POSES.leap.x + 11) * cat.size, y - (POSES.leap.y + 9) * cat.size];
  const guarded = () => held || wand.on || !ptr.seen || ptr.down || busy(ptr.on); // never while something is being pressed
  function* heist(cat) {
    cat.mood = 'heist';
    for (let attempt = 0; attempt < 3; attempt++) {
      const from = cat.x < real()[0] ? -1 : 1;
      yield* go(cat, () => inside([real()[0] + from * 165 * Math.max(1, cat.size), real()[1] + 46 * cat.size]), attempt ? 290 : 200, 12);
      yield* ready(cat, () => real()[0], 950);
      if (!ptr.seen) return;
      if (guarded() || Math.hypot(real()[0] - cat.x, real()[1] - cat.y) > 330 * Math.max(1, cat.size)) { yield* wait(300); continue; }
      const way = cat.dir, to = reach(cat, real(), way);
      yield* leap(cat, () => { const r = reach(cat, real(), way); return Math.hypot(r[0] - to[0], r[1] - to[1]) < 90 ? r : to; }, 330, 34);
      const m = cat.mouth();
      if (guarded() || Math.hypot(m[0] - real()[0], m[1] - real()[1]) > 75) { // missed: pretend it was on purpose
        cat.pose = 'sit'; yield* wait(450); cat.pose = 'groom'; yield* wait(1500);
        continue;
      }
      return yield* getaway(cat);
    }
  }
  function* getaway(cat) {
    stolen = true; pull = [0, 0]; effort = 0; root.classList.add('stolen');
    cat.loot = { x: 0, y: 0, turn: .5 };
    tick('steal');
    const end = clock + 4800;
    let next = null;
    while (clock < end) {
      if (!next) { // head for the far side, then loop about
        const w = view(), far = cat.x < (w.l + w.r) / 2 ? rand(.72, .92) : rand(.08, .28);
        next = inside([mix(w.l, w.r, far), mix(w.t, w.b, rand(.25, .92))]);
      }
      const drag = Math.hypot(...pull), dx = next[0] - cat.x, dy = next[1] - cat.y, d = Math.hypot(dx, dy) || 1;
      if (d < 24) { next = null; continue; }
      // Tugging slows the cat and drags it your way. Tug enough and it lets go.
      const hold = clamp(drag / 60, 0, 1), speed = mix(400 * pep(cat), 40, hold), ease = 1 - Math.exp(-dt * 7);
      cat.vx = mix(cat.vx, dx / d * speed + pull[0] * 1.6 * hold, ease); cat.vy = mix(cat.vy, dy / d * speed + pull[1] * 1.6 * hold, ease);
      cat.pose = hold > .45 ? 'tug' : 'run';
      if (hold > .45) cat.dir = pull[0] >= 0 ? 1 : -1; else if (Math.abs(dx) > 10) cat.dir = dx > 0 ? 1 : -1;
      if (effort > 2600) { giveBack(); cat.vx = cat.vy = 0; yield* sulk(cat, 'fine.'); return; }
      yield;
    }
    if (cat.treats) cat.weigh(cat.treats - 1); // all that running burns a little off
    cat.vx = cat.vy = 0; cat.pose = 'sit'; yield* wait(650);
    giveBack(); cat.say(pick(['mrrp.', 'boring now.', 'thanks.'])); yield* wait(1300);
  }

  // The letters of the name at the top are her best bed. This finds the top edge of its first word.
  const NAME = document.querySelector('.hello h1'), baseline = document.createElement('i');
  if (NAME) { baseline.style.cssText = 'display:inline-block;width:0;height:0'; NAME.prepend(baseline); }
  const ruler = document.createElement('canvas').getContext('2d');
  const nameSpot = () => {
    const css = getComputedStyle(NAME), b = boxOf(baseline);
    ruler.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    const caps = css.textTransform === 'uppercase', size = ruler.measureText(caps ? 'ZACH' : 'H'); // in small letters she bridges the two tall h's
    return [b.l + (caps ? size.width * .52 : ruler.measureText('Zach ').width + size.width * .1), b.b - size.actualBoundingBoxAscent + (caps ? 1 : -5)];
  };
  function* morning(cat) { // the page opens with her asleep on the name
    cat.mood = 'nap'; cat.pose = 'sleep'; cat.now = { ...POSES.sleep };
    let z = clock + 600;
    for (const end = clock + 7000; clock < end;) {
      [cat.x, cat.y] = nameSpot();
      if (ptr.seen && Math.hypot(real()[0] - cat.x, real()[1] - cat.y) < 130) break;
      if (clock > z) { cat.say('zz', 900); z = clock + 2300; }
      yield;
    }
    cat.pose = 'loaf'; cat.say('mrrp?', 900); yield* wait(900);
    cat.pose = 'stand'; yield* wait(350);
    const [x, y] = nameSpot(), down = inside([x + 150 * cat.size, y + NAME.offsetHeight + 60]);
    yield* leap(cat, () => down, 460, 50); cat.pose = 'sit'; yield* wait(900);
  }
  function* nap(cat, long) {
    const spots = [...document.querySelectorAll('.education, .timeline .timeline-content, .service-thumb, .btn-custom')].map(boxOf).filter(visible);
    if (NAME && inView({ hx: nameSpot()[0], hy: nameSpot()[1], dx: 0, dy: 0 })) { const [x, y] = nameSpot(); spots.push({ l: x - 60, r: x + 100, t: y, b: y + 60 }); }
    if (!spots.length) return false;
    const b = pick(spots), x = Math.min(rand(mix(b.l, b.r, .5), b.r - 55), view().r - 70);
    cat.mood = 'nap';
    yield* go(cat, [x + (cat.x < x ? -46 : 46), b.t + 36], 190);
    cat.pose = 'crouch'; cat.turn(x); yield* wait(350);
    yield* leap(cat, () => [x, b.t + 1], 380, 52);
    cat.pose = 'loaf'; yield* wait(1500);
    cat.pose = 'sleep';
    let z = clock + 700;
    for (const end = clock + long; clock < end;) { if (clock > z) { cat.say('z'.repeat(1 + Math.floor(rand(0, 3))), 900); z = clock + 2300; } yield; }
    cat.pose = 'loaf'; yield* wait(700);
    return true;
  }
  // ---- Her things. Each has a home in the row under the page's introduction, where a button stands for it. The picture floats above the page.
  const DOT = dotOf(BASE), toys = {}, dirt = [];
  const ROW = [['plant', 'Plant'], ['box', 'Cardboard box'], ['yarn', 'Ball of yarn'], ['windUp', 'Wind-up mouse'], ['wand', 'Feather wand'], ['ball', 'Volleyball'], ['pad', 'Game controller']];
  const ROLLS = { ball: { bounce: .72, slow: 1.1 }, yarn: { bounce: .45, slow: 1.7 }, windUp: { bounce: .25, slow: 3 } };
  let lastDig = -1e9;
  const at = toy => [toy.hx + toy.dx, toy.hy + toy.dy];
  const inView = toy => { const [x, y] = at(toy), v = view(); return y > v.t + 110 && y < v.b - 6 && x > 0 && x < v.r; };
  const showToy = (toy, state) => { if (toy.state === state) return; toy.state = state; const art = Things[toy.name][state]; Things.paint(toy.el, art, DOT); toy.w = art[0].length * DOT; toy.h = art.length * DOT; };
  const free = () => !out && !stolen && !held && !yuumi.air && !['eat', 'beg'].includes(yuumi.mood);
  const call = what => { if (free()) { yuumi.z = 0; yuumi.act(what); } };
  const settle = () => { for (const toy of Object.values(toys)) { const b = boxOf(toy.home); toy.hx = (b.l + b.r) / 2; toy.hy = b.b; } };
  const fling = (toy, vx, vy, vz) => Object.assign(toy, { vx, vy, vz, moving: true, z: Math.max(toy.z, 1), idle: clock });

  // A line that keeps to the grid, for the yarn and the wand's string.
  const threads = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  threads.classList.add('threads'); land.append(threads);
  const thread = (colour, width) => { const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('stroke', colour); path.setAttribute('stroke-width', width); threads.append(path); return path; };
  const stepped = points => points.map(([x, y], i) => { const q = v => Math.round(v / DOT) * DOT; return i ? `H${q(x)}V${q(y)}` : `M${q(x)} ${q(y)}`; }).join('');
  const strand = thread('#d2574f', DOT), string = thread('#6b4238', 2);
  let trail = [];

  // ---- The wand. You hold it; the feather swings from its tip.
  const wand = { on: false, x: 0, y: 0, fx: 0, fy: 0, vx: 0, vy: 0, until: 0, auto: false, caught: 0 };
  const pickUp = auto => {
    if (wand.on) return putDown();
    const [x, y] = at(toys.wand);
    Object.assign(wand, { on: true, auto, x, y: y - 40, fx: x + 60, fy: y - 60, vx: 0, vy: 0, until: clock + (auto ? 7000 : 40000), caught: 0 });
    toys.wand.el.style.visibility = 'hidden'; wand.stick.style.display = wand.feather.style.display = '';
    call(chaseFeather(yuumi));
  };
  const putDown = () => { wand.on = false; toys.wand.dx = toys.wand.dy = 0; toys.wand.el.style.visibility = ''; wand.stick.style.display = wand.feather.style.display = 'none'; string.setAttribute('d', ''); };
  const moveWand = () => {
    if (!wand.on) return;
    if (clock > wand.until || out || (!wand.auto && !ptr.seen)) { putDown(); return; }
    if (wand.auto) { const [x, y] = at(toys.wand), t = clock / 1000; wand.x = clamp(x + Math.sin(t * 1.7) * 110, 30, view().r - 130); wand.y = y - 40 + Math.sin(t * 2.9) * 34; } else [wand.x, wand.y] = real();
    const flipped = wand.x > view().r - 150, reach = 17 * DOT, tip = [wand.x + (flipped ? -reach : reach), wand.y - reach];
    if (wand.caught > clock) [wand.fx, wand.fy] = yuumi.mouth(); else { // a weight on a string
      wand.vy += 1500 * dt; wand.vx *= Math.exp(-dt * 1.4); wand.vy *= Math.exp(-dt * 1.4);
      let x = wand.fx + wand.vx * dt, y = wand.fy + wand.vy * dt;
      const dx = x - tip[0], dy = y - tip[1], d = Math.hypot(dx, dy) || 1, long = 24 * DOT;
      if (d > long) { x = tip[0] + dx / d * long; y = tip[1] + dy / d * long; }
      if (dt) { wand.vx = clamp((x - wand.fx) / dt, -1600, 1600); wand.vy = clamp((y - wand.fy) / dt, -1600, 1600); }
      wand.fx = x; wand.fy = y;
    }
    const sway = [(tip[0] + wand.fx) / 2 + clamp(wand.vx * .03, -20, 20), (tip[1] + wand.fy) / 2 + 8];
    string.setAttribute('d', `M${tip}Q${sway} ${wand.fx} ${wand.fy}`);
    if (wand.flipped !== flipped) { wand.flipped = flipped; Things.paint(wand.stick, Things.stick[flipped ? 1 : 0], DOT); }
    wand.stick.style.transform = `translate(${wand.x - (flipped ? 19 * DOT : DOT)}px,${wand.y - 18 * DOT}px)`;
    wand.feather.style.transform = `translate(${wand.fx - 4.5 * DOT}px,${wand.fy}px) rotate(${clamp(-wand.vx / 900, -.9, .9)}rad)`;
  };
  function* chaseFeather(cat) {
    cat.mood = 'wand';
    while (wand.on) {
      const spot = () => inside([wand.fx + (cat.x < wand.fx ? -1 : 1) * 70 * cat.size, wand.fy + 50 * cat.size]);
      yield* go(cat, spot, 440, 40);
      yield* ready(cat, () => wand.fx, 340);
      if (!wand.on) break;
      const way = cat.dir, aim = reach(cat, [wand.fx, wand.fy + 14], way);
      yield* leap(cat, () => aim, 360, rand(40, 95)); // her favourite, so she gives it everything
      const m = cat.mouth();
      if (wand.on && Math.hypot(m[0] - wand.fx, m[1] - wand.fy) < 62 * cat.size) { wand.caught = clock + 900; tick('wand'); cat.pose = 'tug'; cat.say(pick(['got it.', 'mine.', 'mrrp!'])); yield* wait(950); wand.vx = 0; wand.vy = 0; } else { cat.pose = 'sit'; yield* wait(260); }
    }
    cat.pose = 'sit'; yield* wait(700); cat.pose = 'groom'; yield* wait(1300);
  }

  // ---- Rolling and throwing
  let settled = 0;
  const moveToys = () => {
    const v = view();
    if (clock > settled) { settled = clock + 300; settle(); } // the page can shift as it loads or is resized
    for (const toy of Object.values(toys)) {
      const rolls = ROLLS[toy.name];
      if (toy.moving) {
        let [x, y] = at(toy);
        if (toy.running > clock) { // the wind-up mouse steers itself
          if (clock > toy.swerve) { toy.swerve = clock + rand(350, 900); const a = rand(0, 7); toy.tx = Math.cos(a) * 300; toy.ty = Math.sin(a) * 170; }
          toy.vx = mix(toy.vx, toy.tx, dt * 5); toy.vy = mix(toy.vy, toy.ty, dt * 5);
        } else { const slow = Math.exp(-dt * rolls.slow); toy.vx *= slow; toy.vy *= slow; }
        x += toy.vx * dt; y += toy.vy * dt;
        const edge = toy.w / 2 + 4;
        if (x < edge || x > v.r - edge) { x = clamp(x, edge, v.r - edge); toy.vx *= -.8; toy.tx *= -1; }
        if (y < v.t + 70 || y > v.b - 10) { y = clamp(y, v.t + 70, v.b - 10); toy.vy *= -.7; toy.ty *= -1; }
        toy.vz -= 1000 * dt; toy.z += toy.vz * dt;
        if (toy.z <= 0) { toy.z = 0; toy.vz = toy.vz < -110 ? toy.vz * -rolls.bounce : 0; }
        toy.dx = x - toy.hx; toy.dy = y - toy.hy; toy.idle = clock;
        toy.far += Math.hypot(toy.vx, toy.vy) * dt * Math.sign(toy.vx || 1);
        if (toy.name === 'windUp') { if (Math.abs(toy.vx) > 20) showToy(toy, toy.vx < 0 ? 1 : 0); } else showToy(toy, ((Math.floor(toy.far / 24) % 4) + 4) % 4);
        if (!toy.z && !toy.vz && Math.hypot(toy.vx, toy.vy) < 14 && !(toy.running > clock)) { toy.moving = false; toy.vx = toy.vy = 0; }
      }
      // Left lying about for a while, a toy goes back where it lives.
      if (toy.z && !toy.moving && !toy.grip && yuumi.toy !== toy) toy.z = 0; // she was called away while carrying it
      if ((rolls || toy.name === 'wand') && !wand.on && !toy.moving && !toy.grip && (toy.dx || toy.dy) && clock - toy.idle > 25000 && yuumi.toy !== toy) { toy.dx = toy.dy = 0; showToy(toy, 0); toy.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'steps(4)' }); if (toy.name === 'yarn') trail = []; }
      if (toy.name === 'plant' && toy.state && clock - lastDig > 50000) tidy();
      const [x, y] = at(toy), q = n => Math.round(n / DOT) * DOT;
      toy.el.style.transform = `translate(${q(x - toy.w / 2)}px,${q(y - toy.h - toy.z)}px)`;
      toy.el.style.zIndex = y > yuumi.y + 3 && !(toy.name === 'box' && yuumi.z) ? 3 : 1;
    }
    const [x, y] = at(toys.yarn), end = trail.at(-1);
    if ((toys.yarn.dx || toys.yarn.dy) && (!end || Math.hypot(end[0] - x, end[1] - y) > 14)) { if (!trail.length) trail.push([toys.yarn.hx, toys.yarn.hy - DOT]); trail.push([x, y - DOT]); if (trail.length > 160) trail.splice(1, 1); }
    strand.setAttribute('d', trail.length > 1 ? stepped(trail) : '');
    for (const bit of dirt) {
      if (bit.down) continue;
      bit.x += bit.vx * dt; bit.vz -= 900 * dt; bit.z += bit.vz * dt;
      if (bit.z <= 0) { bit.z = 0; bit.down = true; }
      bit.el.style.transform = `translate(${Math.round(bit.x / DOT) * DOT}px,${Math.round((bit.y - bit.z) / DOT) * DOT}px)`;
    }
  };
  const windUp = () => { const toy = toys.windUp; fling(toy, 200, 0, 120); toy.running = clock + 7000; toy.swerve = 0; };

  // ---- What she does with them
  const beside = (cat, toy, gap) => { const [x, y] = at(toy), way = cat.x < x ? -1 : 1; return inside([x + way * gap * cat.size, y + 3]); };
  function* play(cat, toy) {
    cat.mood = 'play'; cat.toy = toy;
    for (let round = 0; round < 4 && inView(toy) && !toy.grip; round++) {
      yield* go(cat, () => beside(cat, toy, 85), 390, 16);
      yield* ready(cat, () => at(toy)[0], round ? 380 : 700);
      if (toy.grip) break;
      const way = cat.dir;
      yield* leap(cat, () => { const [x, y] = at(toy); return inside([x - way * 40 * cat.size, y + 3]); }, 240, 26);
      if (Math.abs(at(toy)[0] - cat.x) > 95 * cat.size) continue; // it rolled away from her
      cat.pose = 'stand'; cat.paw = [48, -14];
      fling(toy, way * rand(330, 680), rand(-190, 150), rand(150, 330)); if (toy.name === 'ball') tick('bat');
      yield* wait(200); cat.paw = null;
      for (const end = clock + 900; clock < end && toy.moving;) { cat.pose = 'crouch'; cat.turn(at(toy)[0]); yield; }
    }
    cat.toy = null; cat.pose = 'sit'; yield* wait(700); cat.pose = 'groom'; yield* wait(1100);
  }
  function* hunt(cat) {
    const toy = toys.windUp;
    cat.mood = 'play'; cat.toy = toy; yield* ready(cat, () => at(toy)[0], 500);
    for (let tries = 0; tries < 12 && inView(toy) && !toy.grip; tries++) {
      yield* go(cat, () => beside(cat, toy, 60), 440, 34);
      const way = cat.x < at(toy)[0] ? 1 : -1;
      yield* leap(cat, () => { const [x, y] = at(toy); return inside([x - way * 36 * cat.size, y + 3]); }, 230, 24);
      if (Math.abs(at(toy)[0] - cat.x) > 80 * cat.size) continue;
      // Caught. She carries it over and leaves it for you.
      toy.running = 0; toy.moving = false; toy.vx = toy.vy = 0; tick('mouse'); cat.say('got it.');
      const carry = () => { const m = cat.mouth(); toy.dx = m[0] + cat.dir * 16 - toy.hx; toy.dy = cat.y + 4 - toy.hy; toy.z = Math.max(0, cat.y - m[1] - 26); toy.idle = clock; showToy(toy, cat.dir < 0 ? 1 : 0); };
      const gift = go(cat, () => ptr.seen && mouse ? inside([real()[0] - 70 * cat.size, real()[1] + 60]) : clearNear, 130, 14), clearNear = clearSpot();
      cat.pose = 'sit'; for (const end = clock + 600; clock < end;) { carry(); yield; }
      for (const end = clock + 4500; clock < end && !gift.next().done;) { carry(); yield; }
      cat.vx = cat.vy = 0; toy.z = 0; cat.pose = 'sit'; cat.say('for you.', 1500); yield* wait(1600);
      break;
    }
    cat.toy = null;
  }
  let lastAsk = -1e9;
  function* fetchWand(cat) { // she brings you the wand and waits
    const toy = toys.wand;
    lastAsk = clock; cat.mood = 'fetch'; yield* go(cat, () => beside(cat, toy, 60), 300);
    cat.turn(at(toy)[0]); cat.pose = 'crouch'; yield* wait(350);
    cat.toy = toy;
    const spot = inside([real()[0] + (cat.x < real()[0] ? -110 : 110) * cat.size, real()[1] + 60]), walk = go(cat, spot, 150, 12);
    for (const end = clock + 7000; clock < end && !wand.on && !walk.next().done;) { const m = cat.mouth(); toy.dx = m[0] + cat.dir * 14 - toy.hx; toy.dy = cat.y + 4 - toy.hy; toy.z = Math.max(0, cat.y - m[1] - 30); toy.idle = clock; yield; }
    cat.vx = cat.vy = 0; cat.toy = null; toy.z = 0; toy.idle = clock;
    cat.pose = 'sit'; cat.say(pick(['play?', 'please?', 'mrrp?']), 2200);
    for (const end = clock + 5000; clock < end;) { cat.turn(real()[0]); yield; }
  }
  function* dig(cat) {
    const toy = toys.plant;
    if (toy.state) tidy();
    lastDig = clock; cat.mood = 'dig'; yield* go(cat, () => beside(cat, toy, 70), 320);
    cat.turn(toy.hx); cat.pose = 'stand'; yield* wait(400);
    const way = cat.dir; let next = 0;
    for (const start = clock; clock < start + 2600;) {
      const t = (clock - start) / 1000;
      cat.paw = [52 + Math.sin(t * 24) * 7, -34 + Math.cos(t * 24) * 7]; cat.wiggle = Math.sin(t * 24) * 1.5;
      if (clock > next) {
        next = clock + 95; const el = document.createElement('i'); el.className = 'dirt'; el.style.width = el.style.height = DOT * pick([1, 1, 2]) + 'px'; land.append(el);
        dirt.push({ el, x: toy.hx - way * 14, y: toy.hy + rand(-8, 8), z: 44, vx: -way * rand(40, 260), vz: rand(120, 330), down: false });
      }
      if (t > 1.1) showToy(toy, 1);
      yield;
    }
    cat.paw = null; cat.wiggle = 0; lastDig = clock; tick('dig');
    cat.pose = 'sit'; cat.turn(ptr.seen ? real()[0] : cat.x - way * 50); yield* wait(500);
    cat.say(pick(['wasn’t me.', '…', 'it was like that.', 'gardening.']), 1700); yield* wait(1900);
  }
  const tidy = () => { showToy(toys.plant, 0); for (const bit of dirt.splice(0)) bit.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'steps(4)' }).finished.then(() => bit.el.remove()); };
  function* sitOnPad(cat) {
    const toy = toys.pad;
    cat.mood = 'pad'; yield* go(cat, () => beside(cat, toy, 80), 320); cat.pose = 'crouch'; cat.turn(toy.hx); yield* wait(300);
    yield* leap(cat, () => [toy.hx, toy.hy + 4], 280, 32);
    cat.pose = 'loaf'; tick('pad');
    const words = ['beep', '↑↑↓↓', '←→←→', 'B A', 'player 2 has joined']; // she knows the code
    for (const word of words) { yield* wait(900); cat.say(word, 800); toy.el.animate([{ translate: '0 0' }, { translate: `0 ${DOT}px` }, { translate: '0 0' }], { duration: 160, easing: 'steps(2)' }); }
    yield* wait(1600);
  }
  function* sitInBox(cat) {
    const toy = toys.box, high = 13 * DOT;
    cat.mood = 'box'; yield* go(cat, () => beside(cat, toy, 105), 320); yield* ready(cat, toy.hx, 700);
    tick('box');
    if (cat.treats >= 9) { // she does not fit any more, which does not stop her
      yield* leap(cat, () => [toy.hx, toy.hy + 4], 340, 70);
      cat.pose = 'loaf'; for (const end = clock + 5200; clock < end;) { cat.z = high; if (end - clock > 4100) cat.say('it shrank.', 1600); yield; }
      cat.z = 0; return;
    }
    yield* leap(cat, () => [toy.hx, toy.hy + 2], 340, 78);
    cat.canvas.style.visibility = 'hidden'; showToy(toy, 1);
    cat.inBox = () => { cat.inBox = null; cat.canvas.style.visibility = ''; showToy(toy, 0); };
    cat.peek = clock + 900;
    for (const end = clock + rand(8000, 12000); clock < end;) {
      showToy(toy, clock < cat.peek ? 1 : end - clock < 4500 ? 3 : clock % 3400 < 140 ? 3 : 2);
      // A pointer resting nearby is too good to pass up.
      if (mouse && clock > nextHeist && !guarded() && clock - ptr.typed > 4000 && Math.hypot(real()[0] - toy.hx, real()[1] - toy.hy) < 230) break;
      yield;
    }
    cat.inBox();
    const side = toy.hx > view().r / 2 ? -1 : 1;
    yield* leap(cat, () => inside([toy.hx + side * 95 * cat.size, toy.hy + 12]), 320, 60);
  }
  const ORDERS = { dig, pad: sitOnPad, box: sitInBox, bat: cat => play(cat, toys.ball), mouse: cat => { windUp(); return hunt(cat); } };

  const setOutToys = row => {
    const USE = {
      plant: () => { if (toys.plant.state) tidy(); else call(dig(yuumi)); },
      box: () => { if (yuumi.inBox) { yuumi.peek = clock + 1100; } else call(sitInBox(yuumi)); },
      pad: () => { if (yuumi.mood !== 'pad') call(sitOnPad(yuumi)); },
      windUp: () => { windUp(); call(hunt(yuumi)); },
      wand: e => pickUp(!(e && e.pointerType === 'mouse')),
    };
    const kick = toy => { const v = view(), way = at(toy)[0] > v.r / 2 ? -1 : 1; fling(toy, way * rand(350, 700), rand(-160, 60), 330); call(play(yuumi, toy)); };
    for (const [name, label] of ROW) {
      const home = document.createElement('button'), el = document.createElement('canvas'), toy = toys[name] = { name, home, el, dx: 0, dy: 0, z: 0, vx: 0, vy: 0, vz: 0, far: 0, tx: 0, ty: 0, moving: false, idle: 0, state: -1 };
      home.type = 'button'; home.setAttribute('aria-label', label); el.className = 'toy'; el.title = label; (document.querySelector(`[data-toy=${name}]`) || row).append(home); land.append(el); showToy(toy, 0);
      home.style.width = toy.w + 'px'; home.style.height = toy.h + 'px';
      const use = e => (USE[name] || (() => kick(toy)))(e);
      home.addEventListener('click', use);
      if (!ROLLS[name]) { el.addEventListener('click', use); continue; }
      el.classList.add('throws');
      el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); toy.grip = { x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, vy: 0, far: 0 }; toy.running = 0; toy.moving = false; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', e => {
        const g = toy.grip; if (!g) return;
        const gap = Math.max(4, e.timeStamp - g.t) / 1000, dx = e.clientX - g.x, dy = e.clientY - g.y;
        Object.assign(g, { vx: mix(g.vx, dx / gap, .5), vy: mix(g.vy, dy / gap, .5), far: g.far + Math.hypot(dx, dy), x: e.clientX, y: e.clientY, t: e.timeStamp });
        toy.dx += dx; toy.dy += dy; toy.idle = clock;
      });
      const drop = e => {
        const g = toy.grip; if (!g) return; toy.grip = null;
        if (g.far < 6) { use(e); return; }
        const rest = e.timeStamp - g.t > 90, most = Math.min(1, 1500 / (Math.hypot(g.vx, g.vy) || 1));
        fling(toy, rest ? 0 : g.vx * most, rest ? 0 : g.vy * most, rest ? 0 : 160);
        call(play(yuumi, toy));
      };
      el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
    }
    for (const part of ['stick', 'feather']) { wand[part] = document.createElement('canvas'); wand[part].className = 'held'; wand[part].style.display = 'none'; land.append(wand[part]); }
    Things.paint(wand.feather, Things.feather, DOT); Things.paint(wand.stick, Things.stick[0], DOT); wand.flipped = false;
    addEventListener('pointerdown', e => { if (wand.on && e.target !== toys.wand.el) putDown(); });
    addEventListener('keydown', e => { if (wand.on && e.key === 'Escape') putDown(); });
    settle();
  };

  // Somewhere to sit that doesn't cover what people are reading, if there is one.
  const clearSpot = () => {
    const v = view(), text = [...document.querySelectorAll('p, li, h1, h2, h3, h4, a, .toys button')].map(boxOf).filter(b => b.b > v.t && b.t < v.b && b.r > b.l);
    let best, least = Infinity;
    for (let i = 0; i < 14 && least; i++) {
      const [x, y] = inside([rand(70, v.r - 70), rand(v.t + 130, v.b - 30)]);
      const covered = text.filter(b => b.l < x + 50 && b.r > x - 50 && b.t < y && b.b > y - 80).length;
      if (covered < least) { least = covered; best = [x, y]; }
    }
    return best;
  };
  function* stroll(cat) {
    yield* go(cat, clearSpot(), pick([80, 80, 100, 330])); cat.pose = 'sit'; yield* wait(rand(600, 1800));
  }
  function* wash(cat) { cat.pose = 'sit'; yield* wait(700); cat.pose = 'groom'; yield* wait(1800); cat.pose = 'sit'; yield* wait(700); }
  function* stare(cat) { cat.pose = 'sit'; for (const end = clock + 2400; clock < end;) { cat.turn(real()[0]); yield; } }
  // The page scrolled away, so catch up from the nearest edge.
  const lost = cat => { const v = view(); return cat.y < v.t + 40 || cat.y > v.b + 10 || cat.x > v.r - 20 || cat.x < 20; };
  function* catchUp(cat) {
    const v = view(), x = clamp(cat.x + (cat.x < v.r / 2 ? 1 : -1) * rand(110, 200), 60, v.r - 60);
    if (cat.y < v.t - 150) cat.y = v.t - 60;
    if (cat.y > v.b + 200) cat.y = v.b + 130;
    yield* go(cat, () => inside([x, view().t + innerHeight * .65]), 400, 20);
    cat.pose = 'sit'; yield* wait(500);
  }

  // What she does next, when nothing else is going on.
  function* life(cat) {
    if (lost(cat)) return yield* catchUp(cat);
    if (nearest(cat)) return yield* eat(cat);
    const order = cat.order; cat.order = null;
    if (order === 'steal' && !mouse) { const v = view(); return yield* chase(cat, [rand(80, v.r - 80), rand(v.t + 200, v.b - 60)]); }
    if (order === 'steal') { // wait until the pointer has left the button
      cat.pose = 'crouch';
      for (const end = clock + 9000; clock < end && guarded();) { cat.turn(real()[0]); yield; }
      yield* heist(cat); nextHeist = clock + 20000; return;
    }
    if (order === 'pet') { cat.turn(real()[0]); cat.pose = 'sit'; cat.say(mouse ? 'well? rub my back.' : 'well? tap me.', 2400); return yield* wait(3200); }
    if (order && ORDERS[order]) return yield* ORDERS[order](cat);
    if (mouse && clock > nextHeist && clock - ptr.typed > 4000 && clock - ptr.moved < 20000 && !guarded()) { yield* heist(cat); nextHeist = clock + rand(20000, 34000); return; }
    const near = name => toys[name] && inView(toys[name]);
    const ideas = [[14, () => nap(cat, rand(5000, 9000))], [18, () => stroll(cat)], [10, () => wash(cat)], [8, () => stare(cat)],
      [near('plant') && !toys.plant.state && clock - lastDig > 45000 ? 12 : 0, () => dig(cat)], [near('box') ? 12 : 0, () => sitInBox(cat)], [near('pad') ? 9 : 0, () => sitOnPad(cat)],
      [near('ball') ? 10 : 0, () => play(cat, toys.ball)], [mouse && toys.wand && Math.abs(at(toys.wand)[1] - (view().t + view().b) / 2) < innerHeight && ptr.seen && !wand.on && clock - ptr.moved < 15000 && clock - lastAsk > 40000 ? 26 : 0, () => fetchWand(cat)], [near('yarn') ? 10 : 0, () => play(cat, toys.yarn)], [near('windUp') ? 6 : 0, () => { windUp(); return hunt(cat); }]];
    let dice = Math.random() * ideas.reduce((sum, [weight]) => sum + weight, 0);
    for (const [weight, idea] of ideas) if ((dice -= weight) < 0) return yield* idea();
  }
  function* arrive(cat, x) { yield* go(cat, () => inside([x, cat.y]), 105); cat.pose = 'sit'; yield* wait(1200); }
  function* leave(cat) { yield* go(cat, [cat.x < view().r / 2 ? -110 * cat.size : view().r + 110 * cat.size, cat.y], 330); for (;;) yield; }

  const yuumi = new Cat();

  const frame = now => {
    dt = clamp((now - clock) / 1000, 0, .05); clock = now;
    pull = pull.map(v => v * Math.exp(-dt * 6));
    moveTreats(); moveToys(); moveWand(); yuumi.frame(now, dt);
    if (ptr.seen && mouse) { const [lx, ly] = stolen ? yuumi.mouth() : real(); root.style.setProperty('--lx', lx - scrollX + 'px'); root.style.setProperty('--ly', ly - scrollY + 'px'); } // the light follows the cursor, even when she has it
    if (out && (yuumi.x < -90 * yuumi.size || yuumi.x > view().r + 90 * yuumi.size)) yuumi.gone = true;
    requestAnimationFrame(frame);
  };
  const start = () => { if (!running) { running = true; clock = performance.now(); requestAnimationFrame(frame); } };
  const enter = () => {
    const v = view();
    Object.assign(yuumi, { gone: false, x: v.r + 60, y: v.t + Math.min(innerHeight * .62, 480), dir: -1, face: -1, order: null });
    yuumi.act(arrive(yuumi, v.r * (v.r < 768 ? .8 : .62)));
    nextHeist = performance.now() + 7500; start();
  };

  // ---- The note by the resume button
  const add = (parent, tag, text) => { const el = document.createElement(tag); el.textContent = text; parent.append(el); return el; };
  if (still) { // no running about: she sleeps on the name
    add(list, 'h3', 'Yuumi is asleep');
    const place = () => { const b = boxOf(list); const [x, y] = NAME ? nameSpot() : [b.r - 60, b.b + 62]; Object.assign(yuumi, { x, y, pose: 'sleep', now: { ...POSES.sleep } }); yuumi.fat = Math.min(1, yuumi.treats / 10); yuumi.paint(0); };
    new ResizeObserver(place).observe(document.body); document.fonts.ready.then(place);
  } else {
    const title = add(list, 'h3', ''), ul = add(list, 'ul', '');
    writeList = () => {
      title.textContent = page ? 'Yuumi’s longer to-do list' : 'Yuumi’s to-do list'; ul.replaceChildren(); jobs = {};
      for (const [name, [text, goal = 1]] of Object.entries(PAGES[page])) {
        const li = add(ul, 'li', ''), b = add(li, 'button', text), job = jobs[name] = { li, goal, n: name === 'big' ? yuumi.treats : 0, done: false, count: add(b, 'span', '') };
        job.count.className = 'count'; showCount(job); b.type = 'button';
        if (name === 'big') tick('big', yuumi.treats);
        b.addEventListener('click', e => {
          if (name === 'treat' || name === 'big') { tossOne(); return; }
          if (out) return;
          if (name === 'wand') { if (!wand.on) pickUp(!mouse || !e.detail); return; }
          const thing = toys[{ dig: 'plant', pad: 'pad', box: 'box', bat: 'ball', mouse: 'windUp' }[name]];
          if (thing && !inView(thing)) thing.home.scrollIntoView({ block: 'center', behavior: 'smooth' }); // show where she is going
          yuumi.order = name; yuumi.say('mrrp!'); yuumi.z = 0; yuumi.act(life(yuumi));
        });
      }
    };
    writeList();

    // The bag. Click it and a treat flies out; or pull one out, hold it over her, and throw it.
    const bag = add(list, 'button', ''), BAG = ['KKKKKKKKKKKK', 'KWBWBWBWBWBK', 'KKKKKKKKKKKK', 'KBBBBBBBBBBK', 'KBWWWWWWWWBK', 'KBWWOOWWOWBK', 'KBWOOOOOOWBK', 'KBWWOOWWOWBK', 'KBWWWWWWWWBK', 'KBBBBBBBBBBK', 'KBBBBBBBBBBK', 'KKKKKKKKKKKK'];
    bag.type = 'button'; bag.className = 'bag';
    bag.append(picture(document.createElement('canvas'), BAG, { K: '#6b4238', W: '#fffcf8', B: '#378ab0', O: '#ea9247' }, 3)); add(bag, 'span', mouse ? 'Throw her a treat' : 'Toss her a treat');
    const mouthOfBag = () => { const b = boxOf(bag.firstChild); return [(b.l + b.r) / 2, b.t + 6]; };
    const tossOne = () => {
      if (out) door.click(); // the sound of the bag brings her in
      const from = mouthOfBag(), to = clearSpot();
      bag.firstChild.animate([{ transform: 'none' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(7deg)' }, { transform: 'none' }], { duration: 260 });
      toss(newTreat(...from), (to[0] - from[0]) * 2.6, (to[1] - from[1]) * 2.6);
    };
    let grip = null;
    bag.addEventListener('pointerdown', e => { if (e.button) return; grip = { x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, vy: 0, far: 0 }; bag.setPointerCapture(e.pointerId); });
    bag.addEventListener('pointermove', e => {
      if (!grip) return;
      const gap = Math.max(4, e.timeStamp - grip.t) / 1000, dx = e.clientX - grip.x, dy = e.clientY - grip.y;
      grip.vx = mix(grip.vx, dx / gap, .5); grip.vy = mix(grip.vy, dy / gap, .5); grip.far += Math.hypot(dx, dy); grip.x = e.clientX; grip.y = e.clientY; grip.t = e.timeStamp;
      if (!held && grip.far > 8) { if (out) door.click(); held = newTreat(e.clientX + scrollX, e.clientY + scrollY); if (stolen) giveBack(); yuumi.z = 0; yuumi.act(beg(yuumi)); }
      if (held) { held.x = e.clientX + scrollX; held.y = e.clientY + scrollY + 12; placeTreat(held); }
    });
    const letGo = e => {
      if (!grip) return;
      const still = e.timeStamp - grip.t > 90, fast = Math.hypot(grip.vx, grip.vy), most = Math.min(1, 1500 / (fast || 1));
      if (held) { toss(held, still ? 0 : grip.vx * most, still ? 0 : grip.vy * most); held = null; bag.dataset.pulled = '1'; setTimeout(() => delete bag.dataset.pulled, 50); }
      grip = null;
    };
    bag.addEventListener('pointerup', letGo); bag.addEventListener('pointercancel', letGo);
    bag.addEventListener('click', () => { if (!bag.dataset.pulled) tossOne(); });

    const door = add(list, 'button', ''), label = () => { door.textContent = out ? 'Let Yuumi back in' : 'Put Yuumi out'; };
    door.type = 'button'; door.className = 'out';
    door.addEventListener('click', () => {
      out = !out; label(); store.set('yuumi', out ? 'out' : 'in');
      if (out) { giveBack(true); for (const treat of treats.splice(0)) treat.el.remove(); yuumi.z = 0; yuumi.act(leave(yuumi)); } else enter();
    });
    out = store.get('yuumi') === 'out'; label();
    setOutToys(document.querySelector('.toys'));
    if (out) { yuumi.gone = true; yuumi.x = -900; start(); } else if (NAME && scrollY < 80) { [yuumi.x, yuumi.y] = nameSpot(); yuumi.act(morning(yuumi)); nextHeist = clock + 14000; start(); } else enter();
  }
}
