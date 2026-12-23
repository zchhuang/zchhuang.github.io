// Yuumi lives on this page. She steals the pointer, naps on things, pushes letters off and grows when she is fed.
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
  const busy = el => !!(el && el.closest && el.closest('a, button, input, textarea, select, label'));

  const { POSES, draw, dotOf, picture, arrow: drawArrow } = Yuumi;
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };

  // ---- How big she is. Every treat makes her rounder, and every third one bigger.
  const SMALL = root.clientWidth < 768, BASE = SMALL ? .8 : .95, FULL = 18;
  const sizeAt = treats => BASE * (1 + Math.floor(Math.min(treats, FULL) / 3) * (SMALL ? .22 : .25));

  class Cat {
    constructor() {
      Object.assign(this, { x: 0, y: 0, z: 0, vx: 0, vy: 0, dir: -1, face: -1, step: 0, pose: 'stand', now: { ...POSES.stand }, blink: rand(-3, 0), paw: null, wiggle: 0, look: [0, 0], loot: null, air: false, mood: '', mind: null, order: null, purring: 0, treats: 0, fat: 0, size: BASE });
      this.canvas = document.createElement('canvas'); this.words = document.createElement('span');
      this.words.className = 'says';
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
    act(what) { this.mind = what; this.mood = ''; this.paw = null; this.wiggle = 0; this.air = false; this.vx = this.vy = 0; }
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
  const under = at => !out && !still && yuumi.under(at) ? yuumi : null;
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
    { steal: [mouse ? 'steal a cursor' : 'catch a finger'], knock: ['knock something over'], nap: ['nap on something important'], pet: ['get petted'], treat: ['eat a treat'] },
    { steal: [mouse ? 'steal three cursors' : 'catch three fingers', 3], knock: ['knock over three things', 3], treat: ['eat ten treats', 10], big: ['get enormous', FULL] },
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
  const guarded = () => held || !ptr.seen || ptr.down || busy(ptr.on); // never while something is being pressed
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

  // Push the last letter of a heading off its line, checking that you are watching.
  const split = el => {
    const done = el.querySelector('.letter');
    if (done) return done;
    const text = el.textContent.replace(/\s+/g, ' ').trim(), whole = document.createElement('span'), shown = document.createElement('span'), last = document.createElement('span');
    whole.className = 'sr-only'; whole.textContent = text;
    last.className = 'letter'; last.textContent = text.slice(-1);
    shown.setAttribute('aria-hidden', 'true'); shown.append(text.slice(0, -1), last);
    el.replaceChildren(whole, shown);
    return last;
  };
  function* knock(cat) {
    const spots = [...document.querySelectorAll('.section-title h2, .timeline h4, .education h4, .service-thumb h4')].filter(el => {
      const b = boxOf(el), v = view();
      return b.t > v.t + 60 && b.b < v.b - 20 && getComputedStyle(el).visibility !== 'hidden' && el.textContent.trim() && (!el.childElementCount || el.querySelector('.letter:not(.loose)'));
    });
    if (!spots.length) return false;
    cat.mood = 'knock';
    const letter = split(pick(spots)), b = boxOf(letter);
    yield* go(cat, [Math.min(b.r + 46 * cat.size, view().r - 40), b.b - 2], 200);
    cat.dir = -1; cat.pose = 'stand'; yield* wait(350);
    letter.classList.add('loose');
    let gone = false;
    try {
      let at = 0;
      for (const push of [2, 5, 0]) {
        for (const start = clock, ms = 240; clock < start + ms;) {
          const k = clamp((clock - start) / ms, 0, 1), hit = Math.sin(k * Math.PI), d = mix(at, push || at, k);
          cat.paw = [mix(30, 47, hit), mix(-6, -15, hit)];
          letter.style.transform = `translateX(${-d}px) rotate(${-d * 3}deg)`;
          yield;
        }
        at = push; cat.paw = null;
        if (push) yield* wait(push > 3 ? 1000 : 550); // look at the audience
      }
      gone = true;
    } finally { letter.style.transform = ''; if (!gone) letter.classList.remove('loose'); }
    const fall = view().b - b.t + 60, sway = rand(-60, -15);
    letter.animate([
      { transform: 'translateX(-5px) rotate(-15deg)', easing: 'cubic-bezier(.3,0,.8,.5)' },
      { transform: `translate(${sway * .4}px,${fall * .3}px) rotate(-80deg)`, offset: .45, easing: 'cubic-bezier(.4,.3,.9,.8)' },
      { transform: `translate(${sway}px,${fall}px) rotate(-260deg)` }], { duration: 850, fill: 'forwards' }).finished.then(async fell => {
      tick('knock');
      await new Promise(done => setTimeout(done, 5000));
      fell.cancel();
      await letter.animate([{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'ease-out' }).finished;
      letter.classList.remove('loose');
    });
    yield* wait(1000); cat.pose = 'sit'; yield* wait(1100);
    return true;
  }
  function* nap(cat, long) {
    const spots = [...document.querySelectorAll('.education, .timeline .timeline-content, .service-thumb, .btn-custom')].map(boxOf).filter(visible);
    if (!spots.length) return false;
    const b = pick(spots), x = Math.min(rand(mix(b.l, b.r, .5), b.r - 55), view().r - 70);
    cat.mood = 'nap';
    yield* go(cat, [x + (cat.x < x ? -46 : 46), b.t + 36], 190);
    cat.pose = 'crouch'; cat.turn(x); yield* wait(350);
    yield* leap(cat, () => [x, b.t + 1], 380, 52);
    cat.pose = 'loaf'; yield* wait(1500);
    cat.pose = 'sleep'; tick('nap');
    let z = clock + 700;
    for (const end = clock + long; clock < end;) { if (clock > z) { cat.say('z'.repeat(1 + Math.floor(rand(0, 3))), 900); z = clock + 2300; } yield; }
    cat.pose = 'loaf'; yield* wait(700);
    return true;
  }
  // Somewhere to sit that doesn't cover what people are reading, if there is one.
  const clearSpot = () => {
    const v = view(), text = [...document.querySelectorAll('p, li, h1, h2, h3, h4, a')].map(boxOf).filter(b => b.b > v.t && b.t < v.b && b.r > b.l);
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
    if (order === 'knock') { if (!(yield* knock(cat))) cat.say('nothing to push.'); return; }
    if (order === 'nap') { if (!(yield* nap(cat, 5000))) cat.say('no good spots.'); return; }
    if (mouse && clock > nextHeist && clock - ptr.typed > 4000 && clock - ptr.moved < 20000 && !guarded()) { yield* heist(cat); nextHeist = clock + rand(20000, 34000); return; }
    const dice = Math.random();
    if (dice < .22 && (yield* nap(cat, rand(5000, 9000)))) return;
    if (dice < .42 && (yield* knock(cat))) return;
    if (dice < .72) yield* stroll(cat); else if (dice < .86) yield* wash(cat); else yield* stare(cat);
  }
  function* arrive(cat, x) { yield* go(cat, () => inside([x, cat.y]), 105); cat.pose = 'sit'; yield* wait(1200); }
  function* leave(cat) { yield* go(cat, [cat.x < view().r / 2 ? -110 * cat.size : view().r + 110 * cat.size, cat.y], 330); for (;;) yield; }

  const yuumi = new Cat();

  const frame = now => {
    dt = clamp((now - clock) / 1000, 0, .05); clock = now;
    pull = pull.map(v => v * Math.exp(-dt * 6));
    moveTreats(); yuumi.frame(now, dt);
    if (out && (yuumi.x < -90 * yuumi.size || yuumi.x > view().r + 90 * yuumi.size)) { land.style.display = 'none'; running = false; return; }
    requestAnimationFrame(frame);
  };
  const start = () => { land.style.display = ''; if (!running) { running = true; clock = performance.now(); requestAnimationFrame(frame); } };
  const enter = () => {
    const v = view();
    Object.assign(yuumi, { x: v.r + 60, y: v.t + Math.min(innerHeight * .62, 480), dir: -1, face: -1, order: null });
    yuumi.act(arrive(yuumi, v.r * (v.r < 768 ? .8 : .62)));
    nextHeist = performance.now() + 7500; start();
  };

  // ---- The note by the resume button
  const add = (parent, tag, text) => { const el = document.createElement(tag); el.textContent = text; parent.append(el); return el; };
  if (still) { // no running about: she sleeps below the note
    add(list, 'h3', 'Yuumi is asleep');
    const place = () => { const b = boxOf(list); Object.assign(yuumi, { x: b.r - 60, y: b.b + 62, pose: 'sleep', now: { ...POSES.sleep } }); yuumi.fat = Math.min(1, yuumi.treats / 10); yuumi.paint(0); };
    new ResizeObserver(place).observe(document.body);
  } else {
    const title = add(list, 'h3', ''), ul = add(list, 'ul', '');
    writeList = () => {
      title.textContent = page ? 'Yuumi’s longer to-do list' : 'Yuumi’s to-do list'; ul.replaceChildren(); jobs = {};
      for (const [name, [text, goal = 1]] of Object.entries(PAGES[page])) {
        const li = add(ul, 'li', ''), b = add(li, 'button', text), job = jobs[name] = { li, goal, n: name === 'big' ? yuumi.treats : 0, done: false, count: add(b, 'span', '') };
        job.count.className = 'count'; showCount(job); b.type = 'button';
        if (name === 'big') tick('big', yuumi.treats);
        b.addEventListener('click', () => {
          if (name === 'treat' || name === 'big') { tossOne(); return; }
          if (out) return;
          yuumi.order = name; yuumi.say('mrrp!'); yuumi.z = 0; yuumi.act(life(yuumi));
        });
      }
    };
    writeList();

    // The bag. Click it and a treat flies out; or pull one out, hold it over her, and throw it.
    const bag = add(list, 'button', ''), BAG = ['KKKKKKKKKKKK', 'KWBWBWBWBWBK', 'KKKKKKKKKKKK', 'KBBBBBBBBBBK', 'KBWWWWWWWWBK', 'KBWWOOWWOWBK', 'KBWOOOOOOWBK', 'KBWWOOWWOWBK', 'KBWWWWWWWWBK', 'KBBBBBBBBBBK', 'KBBBBBBBBBBK', 'KKKKKKKKKKKK'];
    bag.type = 'button'; bag.className = 'bag';
    bag.append(picture(document.createElement('canvas'), BAG, { K: '#6b4238', W: '#fffcf8', B: '#378ab0', O: '#ea9247' }, 4)); add(bag, 'span', mouse ? 'Throw her a treat' : 'Toss her a treat');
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
    if (out) land.style.display = 'none'; else enter();
  }
}
