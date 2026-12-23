// Yuumi's day. She wanders, naps, digs, hunts, steals the farmer's hat, and grows when she is fed.
const makeYuumi = game => {
  const T = 16, rand = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
  const cat = { x: 0, y: 0, z: 0, dir: 'side', flip: false, pose: 'sit', step: 0, fat: 0, treats: 0, hat: false, hop: 0, mood: '', mind: null, still: 0, wait: 14 };
  const { world, me } = game, away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const say = (words, ms = 1300) => game.say(cat, words, ms);
  const face = (dx, dy) => { if (Math.abs(dx) >= Math.abs(dy) * .8) { cat.dir = 'side'; cat.flip = dx < 0; } else cat.dir = dy < 0 ? 'up' : 'down'; };
  const act = what => { cat.mind = what; cat.mood = ''; cat.hop = 0; };
  let dt = 0;

  function* rest(ms) { for (let t = 0; t < ms / 1000; t += dt) yield; }
  // Walk or run to a spot. `aim` can keep moving; she finds a new way when it does.
  function* go(aim, speed, near = 4, limit = 9, pose) {
    let path = null, stale = 0;
    for (let t = 0; t < limit; t += dt) {
      const to = typeof aim === 'function' ? aim() : aim;
      if (away(cat, to) < near) return true;
      stale -= dt; if (!path || stale < 0) { path = game.route(cat, to); stale = .5; if (!path) return false; }
      const next = path[0] || to, d = away(cat, next);
      if (d < 3 && path.length) { path.shift(); yield; continue; }
      const k = Math.min(1, speed * dt / (d || 1)), dx = (next.x - cat.x) * k, dy = (next.y - cat.y) * k;
      cat.x += dx; cat.y += dy; if (d > 1) face(dx, dy); cat.pose = pose || (speed > 70 ? 'run' : 'walk'); cat.step += speed * dt / 7;
      yield;
    }
    return false;
  }
  function* jump(to, high = 12, time = .32) {
    const x = cat.x, y = cat.y; face(to.x - x, to.y - y); cat.pose = 'run';
    for (let t = 0; t < time; t += dt) { const k = t / time; cat.x = x + (to.x - x) * k; cat.y = y + (to.y - y) * k; cat.hop = Math.sin(k * Math.PI) * high; yield; }
    cat.x = to.x; cat.y = to.y; cat.hop = 0;
  }
  const spot = ([x, y]) => ({ x: x * T + 8, y: y * T + 12 });

  function* wander() { for (let i = 0; i < 12; i++) { const to = spot([Math.floor(cat.x / T + rand(-6, 7)), Math.floor(cat.y / T + rand(-4, 5))]); if (game.route(cat, to)) { yield* go(to, 34); break; } } cat.dir = 'down'; cat.pose = 'sit'; yield* rest(rand(1200, 3500)); }
  function* follow() { yield* go(() => me, 62, 26, 7); cat.dir = 'down'; cat.pose = 'sit'; if (Math.random() < .5) say(pick(['mrrp?', 'meow.', 'hello.'])); yield* rest(1800); }
  function* nap() { yield* go(spot(pick(world.naps)), 40); cat.pose = 'sleep'; cat.mood = 'nap'; for (let i = 0; i < 4; i++) { say('z z z', 1500); yield* rest(2400); } }
  function* boxed() {
    const b = { x: world.box[0] * T, y: world.box[1] * T };
    if (!(yield* go({ x: b.x, y: b.y + 8 }, 55, 6))) return;
    yield* jump({ x: b.x, y: b.y - 1 }, 14); cat.dir = 'down'; cat.pose = 'sit'; cat.boxed = true; game.tick('box'); say(cat.fat > 2 ? 'it shrank.' : 'mine.'); yield* rest(6500);
    cat.boxed = false; yield* jump({ x: b.x, y: b.y + 10 });
  }
  function* dig() {
    const [x, y] = pick(world.digs), at = spot([x, y]);
    if (!(yield* go(at, 55, 6))) return;
    cat.dir = 'side';
    for (let t = 0; t < 2.6; t += dt) { cat.pose = 'dig'; cat.step += dt * 11; if (Math.random() < .35) game.puff(cat.x + (cat.flip ? -7 : 7), cat.y - 2, pick(['#694033', '#7d4f3b', '#4a2d26']), rand(-30, 30), rand(-60, -25)); yield; }
    if (world.plant) world.plant.art = world.plant.dug; else game.mound(cat.x + (cat.flip ? -8 : 8), cat.y + 1);
    game.tick('dig'); cat.dir = 'down'; cat.pose = 'sit'; say(pick(['wasn’t me.', 'gardening.', 'it was like that.']), 1900); yield* rest(2000);
  }
  function* hunt() {
    const bug = game.bugs[0]; if (!bug) return;
    yield* go(() => ({ x: bug.x, y: bug.y }), 46, 34, 7, 'crouch'); if (away(cat, bug) > 60) return;
    cat.pose = 'crouch'; face(bug.x - cat.x, 0); yield* rest(700);
    yield* jump(game.near(bug), 18, .36); game.scatter(bug); game.tick('bug'); cat.dir = 'down'; cat.pose = 'sit'; say(pick(['almost.', 'let it go. on purpose.'])); yield* rest(1500);
  }
  // The hat. She only goes for it when you stand still, and you can always catch her.
  function* steal() {
    if (!(yield* go(() => me, 40, 34, 9, 'crouch')) || !me.hat || me.moving) return;
    cat.pose = 'crouch'; face(me.x - cat.x, 0); yield* rest(600); if (me.moving || !me.hat || game.busy()) return;
    yield* jump({ x: me.x + (cat.flip ? 8 : -8), y: me.y + 1 }, 26, .34); me.hat = false; cat.hat = true; cat.mood = 'thief'; cat.since = game.now(); game.tick('hat'); say('mine.');
    yield* rest(250);
    for (let t = game.now(); cat.hat && game.now() - t < 16;) {
      let best = null; for (let i = 0; i < 14; i++) { const to = spot([Math.floor(rand(2, world.w - 2)), Math.floor(rand(4, world.h - 3))]), d = away(to, me); if ((!best || d > away(best, me)) && away(to, cat) < 190 && game.route(cat, to)) best = to; }
      if (best) yield* go(best, 88 - cat.fat * 4, 6, 3.2);
      cat.dir = 'down'; cat.pose = 'sit'; for (let k = 0; k < 1.1 && cat.hat && away(cat, me) > 46; k += dt) yield;
      yield;
    }
    if (cat.hat) { cat.hat = false; game.drop(cat.x, cat.y + 2); say('boring now.'); cat.mood = ''; yield* rest(1200); }
  }
  function* sulk() { cat.dir = 'down'; cat.pose = 'sit'; say('fine.'); yield* rest(1700); }
  function* petted() { cat.mood = 'pet'; cat.dir = 'down'; cat.pose = 'pet'; game.tick('pet'); say('prrrrr', 1800); for (let i = 0; i < 3; i++) { game.heart(cat.x + rand(-6, 6), cat.y - 20 - cat.fat * 2); yield* rest(480); } yield* rest(500); }
  function* eat() {
    while (game.treats.length) {
      const bite = game.treats.reduce((a, b) => away(cat, a) < away(cat, b) ? a : b);
      if (!(yield* go(bite, 96, 7, 8))) { game.treats.splice(game.treats.indexOf(bite), 1); continue; }
      cat.pose = 'dig'; cat.dir = 'side'; for (let t = 0; t < .5; t += dt) { cat.step += dt * 8; yield; }
      const i = game.treats.indexOf(bite); if (i >= 0) game.treats.splice(i, 1);
      cat.treats++; const was = cat.fat; cat.fat = Math.min(5, Math.floor(cat.treats / 2)); game.tick('treat');
      if (cat.fat === 5 && was < 5) { game.tick('huge'); say('ENORMOUS.', 2200); } else say(cat.fat > was ? pick(['bigger.', 'more.', 'burp.']) : pick(['nom nom', 'crunch', 'nom.']), 900);
      cat.dir = 'down'; cat.pose = 'sit'; yield* rest(350);
    }
  }
  function* life() {
    if (game.treats.length) { yield* eat(); return; }
    if (cat.wait < 0 && me.hat && me.still > 5 && !game.busy()) { cat.wait = 50; yield* steal(); return; }
    const list = [wander, wander, follow, follow, nap, boxed, dig, hunt];
    yield* pick(list)();
  }

  Object.assign(cat, {
    say,
    feed() { if (cat.hat) { cat.hat = false; game.drop(cat.x, cat.y + 2); } if (cat.mood !== 'eat') { cat.boxed = false; act(eat()); cat.mood = 'eat'; } },
    pet() { if (cat.hat || cat.boxed || cat.mood === 'eat') { say('mrrp.'); return; } act(petted()); },
    caught() { cat.hat = false; me.hat = true; act(sulk()); },
    act: name => { cat.boxed = false; act({ steal, dig, boxed, hunt, nap, follow }[name]()); },
    place(x, y) { cat.x = x; cat.y = y; },
    update(step) {
      dt = step; cat.wait -= dt; cat.boxed ||= false;
      if (!cat.mind || cat.mind.next().done) { cat.mood = ''; act(life()); }
      if (cat.hat && game.now() - cat.since > 1.2 && away(cat, me) < 15) cat.caught();
    },
  });
  return cat;
};
