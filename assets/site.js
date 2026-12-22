const still = matchMedia('(prefers-reduced-motion: reduce)');

// Draws the climber on the hero wall. Hovering or focusing a hold sends the climber to it.
{
  const LEFT = 215, RIGHT = 385, TOP_STAGE = 5;
  const ARM = 64, LEG = 80;
  const SKIN = '#e3a983', INK = '#1d1a2b', SHIRT = '#ffffff', SHOE = '#ff6a4d', SHADOW = '#c98700';
  const holdY = stage => 560 - stage * 95;

  // Each pose lists shoulder, hip, left hand, right hand, left foot, right foot.
  const poses = [
    [[305, 480], [305, 578], [LEFT + 14, 552], [352, 588], [284, 708], [330, 708]],
    [[300, 536], [296, 628], [LEFT + 8, 552], [RIGHT - 8, 460], [246, 708], [352, 708]],
  ];
  const chips = [];
  for (let stage = 2; stage <= TOP_STAGE; stage++) {
    const y = holdY(stage), onRight = stage % 2 === 1;
    const high = [onRight ? RIGHT - 8 : LEFT + 8, y - 5];
    const low = [onRight ? LEFT + 8 : RIGHT - 8, y + 90];
    const lean = onRight ? 8 : -8;
    const feet = [[238, y + (onRight ? 278 : 306)], [362, y + (onRight ? 306 : 278)]];
    chips.push(...feet);
    poses.push([[300 + lean, y + 76], [300 - lean, y + 168], onRight ? low : high, onRight ? high : low, ...feet]);
  }

  document.getElementById('chips').innerHTML = chips
    .map(([x, y]) => `<ellipse cx="${x}" cy="${y + 11}" rx="17" ry="9"/>`).join('');

  // Where an elbow or knee sits, given both ends of a limb made of two equal parts.
  const joint = ([ax, ay], [bx, by], length, side) => {
    const dx = bx - ax, dy = by - ay, dist = Math.hypot(dx, dy) || 1;
    const out = Math.sqrt(Math.max(0, length * length - dist * dist / 4));
    return [(ax + bx) / 2 - dy / dist * out * side, (ay + by) / 2 + dx / dist * out * side];
  };
  // Elbows point down and away from the body.
  const elbowFor = (from, hand, side) => {
    const [a, b] = [joint(from, hand, ARM, 1), joint(from, hand, ARM, -1)];
    const score = ([x, y]) => y + side * x * .6;
    return score(a) > score(b) ? a : b;
  };
  const line = (points, colour, width) =>
    `<path d="M${points.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')}" stroke="${colour}" stroke-width="${width}"/>`;

  const figure = ([shoulder, hip, handL, handR, footL, footR], flat) => {
    const c = colour => flat || colour;
    const [sx, sy] = shoulder, [hx, hy] = hip;
    const arm = (hand, side) => {
      const from = [sx + side * 25, sy + 4], elbow = elbowFor(from, hand, side);
      const sleeve = [from[0] + (elbow[0] - from[0]) * .55, from[1] + (elbow[1] - from[1]) * .55];
      return line([from, elbow, hand], c(SKIN), 17) + line([from, sleeve], c(SHIRT), 25);
    };
    const leg = (foot, side) => {
      const from = [hx + side * 13, hy], knee = joint(from, foot, LEG, -side);
      return line([from, knee, foot], c(INK), 25) + line([[foot[0] - side * 3, foot[1]], [foot[0] + side * 11, foot[1] + 2]], c(SHOE), 18);
    };
    return leg(footL, -1) + leg(footR, 1) + arm(handL, -1) + arm(handR, 1)
      + line([[sx, sy], [sx, sy - 22]], c(SKIN), 18)
      + `<path d="M${sx - 34} ${sy}Q${sx} ${sy - 18} ${sx + 34} ${sy}L${hx + 25} ${hy + 4}H${hx - 25}z" fill="${c(SHIRT)}" stroke="${c(SHIRT)}" stroke-width="6"/>`
      + line([[hx - 16, hy + 5], [hx + 16, hy + 5]], c(INK), 24)
      + `<rect x="${hx - 11}" y="${hy - 12}" width="22" height="27" rx="6" fill="${c(SHOE)}"/>`
      + `<circle cx="${sx - 23}" cy="${sy - 40}" r="6" fill="${c(SKIN)}"/><circle cx="${sx + 23}" cy="${sy - 40}" r="6" fill="${c(SKIN)}"/>`
      + `<path d="M${sx - 24} ${sy - 44}a24 25 0 0 1 48 0q0 22-14 27h-20q-14-5-14-27z" fill="${c(INK)}"/>`;
  };

  const climber = document.getElementById('climber');
  const draw = pose => {
    climber.innerHTML = `<g transform="translate(12 14)" opacity=".55">${figure(pose, SHADOW)}</g>${figure(pose)}`;
  };

  let stage = still.matches ? TOP_STAGE : 0, target = stage, moving = false;
  const step = () => {
    if (stage === target) { moving = false; return; }
    moving = true;
    const next = stage + Math.sign(target - stage), from = poses[stage], to = poses[next], start = performance.now();
    const frame = now => {
      const t = Math.min(1, Math.max(0, (now - start) / 300)), ease = t * t * (3 - 2 * t);
      draw(from.map((point, i) => point.map((n, axis) => n + (to[i][axis] - n) * ease)));
      if (t < 1) requestAnimationFrame(frame);
      else { stage = next; step(); }
    };
    requestAnimationFrame(frame);
  };
  const climbTo = next => {
    target = next;
    if (still.matches) { stage = next; draw(poses[next]); } else if (!moving) step();
  };

  draw(poses[stage]);
  climbTo(TOP_STAGE);
  const wall = document.querySelector('.wall');
  for (const hold of wall.querySelectorAll('[data-stage]')) {
    for (const event of ['pointerenter', 'focus']) hold.addEventListener(event, () => climbTo(Number(hold.dataset.stage)));
  }
  wall.addEventListener('pointerleave', () => climbTo(TOP_STAGE));
}

// The volleyball: each click or key press bumps it up, and the rally ends when it lands.
{
  const court = document.querySelector('.court'), ball = court.querySelector('.ball'), score = court.querySelector('.score');
  const SIZE = 132, FLOOR = 28, GRAVITY = 1500, BUMP = 820;
  let x, y, vx = 0, vy = 0, spin = -12, rally = 0, best = 0, last = 0, flying = false;

  const floor = () => court.clientHeight - FLOOR - SIZE;
  const place = () => { ball.style.transform = `translate(${x}px,${y}px) rotate(${spin}deg)`; };
  const rest = () => { x = (court.clientWidth - SIZE) / 2; y = floor(); place(); };

  const frame = now => {
    const dt = Math.min(.032, (now - last) / 1000);
    last = now;
    vy += GRAVITY * dt; x += vx * dt; y += vy * dt; spin += vx * dt * .8;
    const right = court.clientWidth - SIZE;
    if (x < 0 || x > right) { x = Math.max(0, Math.min(right, x)); vx *= -.8; }
    if (y < 0) { y = 0; vy = Math.abs(vy) * .4; }
    if (y >= floor()) {
      y = floor();
      if (rally) {
        best = Math.max(best, rally);
        score.textContent = `Rally of ${rally}. Your best is ${best}.`;
        rally = 0;
      }
      vy *= -.45; vx *= .7;
      if (Math.abs(vy) < 60) { flying = false; place(); return; }
    }
    place();
    requestAnimationFrame(frame);
  };

  const bump = offset => {
    rally++;
    score.textContent = `Rally: ${rally}`;
    if (still.matches) return;
    vy = -BUMP; vx = offset * -420 + (Math.random() - .5) * 160;
    if (!flying) { flying = true; last = performance.now(); requestAnimationFrame(frame); }
  };
  // Pointer presses count at once, because a moving ball can slip away before a click completes.
  ball.addEventListener('pointerdown', event => {
    const box = ball.getBoundingClientRect();
    bump((event.clientX - box.left) / box.width - .5);
  });
  ball.addEventListener('click', event => { if (event.detail === 0) bump(0); });
  new ResizeObserver(() => { if (!flying) rest(); }).observe(court);
}
