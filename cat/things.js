// Yuumi's things, drawn on her grid. Each is rows of letters; the brown outline is added around them.
const Things = (() => {
  const COLOURS = {
    K: '#6b4238', N: '#3f2a2c', W: '#fffcf8', G: '#eaded4', g: '#a9a0a4', O: '#ea9247', o: '#c96f33', B: '#378ab0', b: '#27688a', l: '#8fc6de', P: '#f7b7a8',
    L: '#7fb069', D: '#4d8048', T: '#dc7f50', t: '#b65d38', C: '#dcae74', c: '#bd8a4e', e: '#7d5232', Y: '#f7cf5f', y: '#fff1b8', S: '#5a392c', R: '#d2574f', r: '#a83f3b', V: '#9384c4', v: '#6f60a3', E: '#3f2a2c',
  };
  // Trim nothing, pad by one dot, and put an outline dot wherever a filled dot meets an empty one.
  const outline = rows => {
    const wide = Math.max(...rows.map(row => row.length)), pad = ['.'.repeat(wide + 2), ...rows.map(row => '.' + row.padEnd(wide, '.') + '.'), '.'.repeat(wide + 2)];
    const full = (x, y) => pad[y] && pad[y][x] && !'.~'.includes(pad[y][x]);
    return pad.map((row, y) => [...row].map((k, x) => k === '.' && (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1)) ? 'K' : k).join(''));
  };
  const turn = rows => [...rows[0]].map((_, x) => rows.map(row => row[x]).reverse().join('')); // a quarter turn to the right
  const flip = rows => rows.map(row => [...row].reverse().join(''));
  // Lay one picture over another, with its top left corner at (x, y). Dots marked ~ stay clear.
  const over = (under, top, x, y) => {
    const wide = Math.max(under[0].length, x + top[0].length), high = Math.max(under.length, y + top.length);
    return Array.from({ length: high }, (_, j) => Array.from({ length: wide }, (_, i) => { const k = top[j - y]?.[i - x]; return k && k !== '.' ? k : under[j]?.[i] ?? '.'; }).join(''));
  };
  const blank = (w, h) => Array(h).fill('.'.repeat(w));

  const plant = outline([
    '......LL......', '.....LLLL..LL.', '.LL..LLDL.LLLL', 'LLLL.LLDL.LLDL', 'LDLLLLDDLLLDL.', '.LDLLLDLLLDL..', '..LDLLDLLDL...', 'LL.LDLDLDL.LLL', 'LLLLLDDDL.LLDL', '.LDDLLDDLLDDL.', '...LDDDDDDL...',
    '..TTTTTTTTtt..', '..TTTTTTTTtt..', '...tttttttt...', '...TTTTTTtt...', '...TTTTTTtt...', '...TTTTTTtt...', '....TTTTtt....', '....TTTTtt....']);
  const mound = outline(['...SSS...', '.SSSSSSS.', 'SSSSSSSSS']);
  const dug = (() => {
    let art = over(blank(30, plant.length), plant, 7, 0);
    art = over(over(art, mound, 0, plant.length - 5), mound, 19, plant.length - 5);
    return over(art, ['..SS..S.SS', '.SSSSSSSS.'], 10, 11);
  })();

  const front = [
    'CCCCCCCCYYYYCCCCCCCccc', 'CCCCCCCCYYYYCCCCCCCccc', 'CCCCCCCCYYYYCCCCCCCccc', 'CCCCCCCCCCCCCCCCCCCccc', 'CCCCCCCCCCCCCCCCCCCccc', 'CCCcCCCcCCCCCCCCCCCccc', 'CCccCCccCCCCCCCCCCCccc', 'CCCcCCCcCCCCCCCCCCCccc', 'CCCcCCCcCCCCCCCCCCCccc', 'CCCCCCCCCCCCCCCCCCcccc', 'CCCCCCCCCCCCCCCCCccccc'];
  const boxBack = outline(['..eeeeeeeeeeeeeeeeeeeeee..', '..eeeeeeeeeeeeeeeeeeeeee..', '..eeeeeeeeeeeeeeeeeeeeee..']);
  const flaps = outline(['CCC......................ccc', 'CCCC....................cccc', '.CCC....................ccc.']);
  const box = (head, up) => { // `up` is how many rows of her show over the edge
    let art = over(blank(30, 26), boxBack, 1, 11);
    if (head) art = over(art, head.slice(0, up), 8, 14 - up);
    return over(over(art, outline(front), 3, 13), flaps, 0, 11);
  };
  const head = Yuumi.FACE.map(row => row.replace(/C/g, 'W')), nap = head.map((row, y) => y === 7 ? row.replace(/E/g, 'W') : row.replace('WEWWO', 'EEWWO').replace('OWWEW', 'OWWEE'));

  const ball = outline(Array.from({ length: 13 }, (_, y) => Array.from({ length: 13 }, (_, x) => {
    const dx = x - 6, dy = y - 6, d = Math.hypot(dx, dy);
    if (d > 6.4) return '.';
    const a = ((Math.atan2(dy, dx) + d * .17 + 7) / (Math.PI * 2 / 6)) % 6, part = Math.floor(a), edge = (a % 1) * d * 1.05;
    return edge < .75 && d > 1 ? 'K' : 'YBWYBW'[part];
  }).join('')));
  const pad = outline(['...gg.......gg...', '..VVVVVVVVVVVVV..', '.VVVVVVVVVVVVVvv.', '.VVNVVVVVVVVYVVv.', 'VVNNNVVNNVVBVRVvv', 'VVVNVVVVVVVVLVVvv', 'VVVVVVVVVVVVVVvvv', 'VVVVV.......vvvvv', 'VVV...........vvv']);
  const yarn = outline(['....RRRRR....', '..RRPRRRRRR..', '.RRPRRrRRRRR.', '.RPRRrRRRrRR.', 'RRRRrRRRrRRrR', 'RRRrRRRrRRrRR', 'RRrRRRrRRrRRR', 'RRRRRrRRrRRrR', 'RRRRrRRrRRrrR', '.RRrRRrRRrrR.', '.RRRRrRRrrRR.', '..rRRRRrrRr..', '....rrrrr....']);
  const windUp = outline(['....Y.Y..........', '....YYY...PP.....', '.....Y...PggP....', 'g...ggggggggggg..', '.g.ggggggggggNgg.', '..ggggggggggggggP', '...gggggggggggg..']);
  const feather = outline(['...N...', '...Y...', '..OOO..', '.OOWOO.', '.OOWOO.', 'BOOWOOB', 'BBOWOBB', 'BBBWBBB', '.BBWBB.', '..BWB..', '...B...']);
  const stick = outline(Array.from({ length: 18 }, (_, y) => '.'.repeat(17 - y) + (y > 12 ? 'BB' : 'Cc') + '.'.repeat(y)));
  const wand = over(over(blank(27, 24), stick, 0, 3), feather, 18, 11);
  for (let y = 5; y < 12; y++) wand[y] = wand[y].slice(0, 22) + 'K' + wand[y].slice(23);

  const paint = (canvas, rows, dot) => Yuumi.picture(canvas, rows, COLOURS, dot);
  const spun = rows => { const all = [rows]; while (all.length < 4) all.push(turn(all.at(-1))); return all; };
  // Every picture of each thing, in the order she meets them.
  return { paint, plant: [plant, dug], box: [box(), box(head, 4), box(head, 11), box(nap, 11)], yarn: spun(yarn), windUp: [windUp, flip(windUp)], wand: [wand], ball: spun(ball), pad: [pad], feather, stick: [stick, flip(stick)] };
})();
