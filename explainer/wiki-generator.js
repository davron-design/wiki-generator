// Change: a pile you can only dig through becomes something you can ask, because everything in it is joined up.
// Light: the answer, and the way to it through your own files.
// Idea 1: A bookcase that fills with books. Fails the why test: tidy, and nobody sees why it can answer.
// Idea 2: A board of road tiles. Each file is turned over and has a piece of road on its back; laid by topic the pieces join, and a question can roll to its answer.
// Idea 3: A jigsaw that comes together. Fails the swap test: the usual picture for anything that gets solved.
// Taken: 2. One board, and one sees what the links are for: without them the ball goes nowhere.
explainer({
  name: "wiki-generator",
  title: "Turns loose files into a wiki you can ask.",
  glow: "the answer, in your files",
  tint: ["#6e00b3", "#a100ff", "#cf7dff", "#f6e2ff"],
  beats: [
    { say: "Files lie around", more: "Articles, notes, decks, PDFs. The answer is in there somewhere." },
    { say: "It sets up a wiki", more: "One folder for what you drop in, one for what gets written. You do no sorting." },
    { say: "It links them up", more: "Say “compile”, and each source becomes short, linked articles. The original is kept." },
    { say: "Conflicts wait for you", more: "When a new file contradicts the wiki, nothing is overwritten. You settle it in the audit." },
    { say: "Then you just ask", more: "The answer comes from your own files. If they don’t cover it, it says so." },
  ],
  scene(s) {
    // a board of four by four. The row in front is where files are dropped, and its first place is where a question starts
    const RIM = 6, G = 28, T = 27.2, H = 7, FLOOR = 2, TOP = FLOOR + H, K = 4.6, M = T / 2, at = (c, r) => [(c - 1.5) * G, (r - 1.5) * G];
    const board = s.tray({ at: [0, 0, 0], size: [G * 4 + 8, G * 4 + 8, RIM], wall: 3, floor: FLOOR, r: 7, name: "the wiki", still: true });
    const field = s.range(12, (k) => { const [x, y] = at(k % 4, Math.floor(k / 4)), m = M - 1.5; return s.round([[x - m, y - m], [x + m, y - m], [x + m, y + m], [x - m, y + m]], 3); });
    const front = s.round([[-G + 1.5, G + 1.5], [G * 2 - 1.5, G + 1.5], [G * 2 - 1.5, G * 2 - 1.5], [-G + 1.5, G * 2 - 1.5]], 3);
    board.line([...field, front].map((q) => [...q, q[0]]), { dim: 1 });

    /** The two sides of a road that leaves a tile on some of its edges, w e n s, as lines. Bends turn about the tile's corner, so that they meet the next one square. */
    const DIR = { e: 0, s: 90, w: 180, n: 270 }, rad = (d) => (d * Math.PI) / 180;
    const bend = (a, R, m = M) => s.range(10, (k) => { const q = rad(a + 180 + k * 10); return [m * Math.SQRT2 * Math.cos(rad(a + 45)) + R * Math.cos(q), m * Math.SQRT2 * Math.sin(rad(a + 45)) + R * Math.sin(q)]; });
    const road = (ways) => {
      const has = (d) => [...ways].some((w) => DIR[w] === (d + 360) % 360), out = [];
      for (const d of [0, 90, 180, 270]) {
        if (has(d) && has(d + 90)) { out.push(bend(d, M - K)); if (ways.length === 2) out.push(bend(d, M + K)); }
        else if (!has(d) && has(d + 90) && has(d - 90)) { const [c, n] = [Math.cos(rad(d)), Math.sin(rad(d))]; out.push([[c * K - n * M, n * K + c * M], [c * K + n * M, n * K - c * M]]); }
      }
      return out;
    };

    // what the files are, how large, where they lie, and which place on the board each will take
    const KIND = { article: ["a saved article", 32, 42, 1.4], note: ["a note", 21, 21, 1.2], deck: ["a slide deck", 42, 28, 3.6], pdf: ["a PDF", 30, 40, 2.4], clip: ["a transcript", 20, 46, 1.2], image: ["an image", 31, 25, 1.4] };
    const lie = [
      ["pdf", -30, -34, 24, 0, 0, "es"], ["article", 0, -40, -14, 1, 0, "we"], ["clip", 40, -34, 38, 2, 0, "we"], ["image", 52, -6, 16, 3, 0, "ws"],
      ["note", -48, -4, 12, 0, 1, "ne"], ["deck", -16, 2, -20, 1, 1, "ws"], ["pdf", 26, 0, 10, 2, 1, "es"], ["article", 44, 32, -26, 3, 1, "wns"],
      ["clip", 2, 44, 74, 0, 2, "se"], ["image", 30, 30, -12, 1, 2, "wen"], ["article", 8, 18, 34, 2, 2, "wne"], ["note", 34, 54, 28, 3, 2, "wn"],
      ["note", 56, 14, -8, 2, 3, "ns"],
    ];
    const covers = (a, b) => [a.r, a.r + 90, b.r, b.r + 90].every((d) => { const [m, n] = [a, b].map((o) => o.at.map(([x, y]) => x * Math.cos(rad(d)) + y * Math.sin(rad(d)))); return Math.max(...m) > Math.min(...n) && Math.max(...n) > Math.min(...m); });
    const laid = [], HERO = 1, RIVAL = 12, OTHER = 11;
    const roads = [], heap = [];      // each one's road, and how it lies in the heap
    const files = lie.map(([kind, x, y, yaw, c, r, ways], k) => {
      const [name, w, d, t] = KIND[kind], [hx, hy] = at(c, r), q = { r: yaw, at: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (Math.cos(rad(yaw)) * u * w - Math.sin(rad(yaw)) * v * d) / 2, y + (Math.sin(rad(yaw)) * u * w + Math.cos(rad(yaw)) * v * d) / 2]) };
      const z = Math.max(RIM + 0.3, ...laid.filter((o) => covers(q, o)).map((o) => o.top)); laid.push(q); q.top = z + t + 0.3;
      const p = s.box({ at: [hx, hy, FLOOR + H / 2], size: [T, T, H], r: 3, b: 0.8, pivot: [0, 0, 0.5], name: k === HERO ? "the answer" : name, group: "files", field: k === HERO });
      roads.push(p.line(road(ways)));
      // its other side is what it was: writing, a picture, a slide
      const m = M - 4, under = { face: "under", dim: 1 };
      if (kind === "image" || kind === "deck") p.line([[-m, -m], [kind === "deck" ? 0 : m, -m], [kind === "deck" ? 0 : m, m], [-m, m], [-m, -m]], under);
      if (kind === "deck") p.line(s.range(3, (j) => [[3.5, -m + 3 + j * 5], [m - j * 2, -m + 3 + j * 5]]), under);
      if (!["image", "deck"].includes(kind)) p.line(s.range(6, (j) => [[-m, -m + j * 3.9], [m * [1, 0.7, 0.9, 0.2, 1, 0.5][j], -m + j * 3.9]]).filter((_, j) => k !== HERO || j !== 1), under);
      heap.push({ at: [x, y, z + t / 2], size: [w, d, t], yaw, roll: 180, r: 2.2 });
      return p;
    });
    const hero = files[HERO], rival = files[RIVAL], other = files[OTHER];
    const words = hero.rows(4, { pad: 5, show: 0 });      // what is written on top of the answer
    const lost = hero.line([[-M + 4, -M + 7.9], [M - 5, -M + 7.9]], { face: "under", show: 0 });
    const order = files.map((_, k) => k).sort((a, b) => (b === RIVAL) - (a === RIVAL) || heap[b].at[2] - heap[a].at[2]), rank = files.map((_, k) => order.indexOf(k));

    // where one asks, and the ball that waits there
    const [sx, sy] = at(0, 3), start = s.box({ at: [sx, sy, FLOOR], size: [T, T, H], r: 3, b: 0.8, name: "ask here", still: true });
    start.line([[[-K, -M], [-K, 0]], [[K, -M], [K, 0]]]); start.line([s.range(19, (k) => [K * Math.cos(rad(k * 10)), K * Math.sin(rad(k * 10))])]);
    const ball = s.ball({ at: [sx, sy, TOP], R: 5, name: "your question" });

    // the way to the answer, tile by tile: straight, or a bend about one of a tile's corners. Each piece is let into its tile, and comes up out of it when the question gets there
    const route = [[0, 3, "n"], [0, 2, 0], [1, 2, "-"], [2, 2, 180], [2, 1, 0], [3, 1, 180], [3, 0, 90], [2, 0, "-"]], m = G / 2;
    let far = 0;
    const lights = route.map(([c, r, how]) => {
      const [x, y] = at(c, r), flat = { r: 0, h: 0.5, field: true, show: 0, name: "the way to it", group: "way", still: true, into: how === "n" ? start : files.find((_, k) => lie[k][4] === c && lie[k][5] === r) }, from = far, len = how === "n" ? m : how === "-" ? G : (m * Math.PI) / 2; far += len;
      const outline = how === "n" ? [[-K, -m], [K, -m], [K, 0], ...s.range(17, (k) => [K * Math.cos(rad(10 + k * 10)), K * Math.sin(rad(10 + k * 10))]), [-K, 0]] : how === "-" ? [[-m, -K], [m, -K], [m, K], [-m, K]] : [...bend(how, m - K, m), ...bend(how, m + K, m).reverse()];
      const p = s.shape({ at: [x, y, TOP - 0.7], outline, ...flat }), slim = { w: p.home.w * 0.94, d: p.home.d * 0.94 };
      return { p, from, slim, shut: { show: 1, ...slim }, out: { show: 1, z: TOP, w: p.home.w, d: p.home.d, glow: 1 } };
    });
    const way = s.way([at(0, 3), at(0, 2), at(2, 2), at(2, 1), at(3, 1), at(3, 0), [at(2, 0)[0] - 8.6, at(2, 0)[1]]].map(([x, y]) => [x, y, TOP + 0.6]), { r: m });
    const SPEED = 84, WAIT = 0.6, THERE = WAIT + far / SPEED;

    const [px, py] = at(2.2, 3);
    return {
      beat(i) {
        if (i < 2) { ball.to({ at: [sx, sy, TOP], hop: 44 }); lights.forEach(({ p, slim }) => { p.to({ z: p.home.z, ...slim }, { feel: "crisp" }); p.to({ show: 0 }, 0.16); }); }      // the way sinks back into its tiles, before the files get up
        lost.to({ show: i < 2 ? 1 : 0, glow: 1 });
        files.forEach((p, k) => {
          if (i === 0) p.to({ ...heap[k], hop: 26 }, 0.35 + (12 - rank[k]) * 0.04);
          if (i === 1 || (k === RIVAL && i !== 0 && i !== 3)) p.to({ at: [px + ((k * 5) % 9) - 4, py + ((k * 3) % 3) - 1, i === 1 ? FLOOR + 1.2 + rank[k] * 2.3 : FLOOR + 1.2], size: [36, 25, 2], yaw: ((k * 37) % 15) - 7, roll: 180, r: 2.2, hop: 20 }, i === 1 ? 0.2 + rank[k] * 0.06 : 0);
          if (i >= 2 && k !== RIVAL) p.to({ x: p.home.x, y: p.home.y, z: p.home.z, w: T, d: T, h: H, yaw: 0, roll: 0, r: 3, hop: 34 }, i === 2 ? 0.15 + (12 - rank[k]) * 0.09 : (12 - rank[k]) * 0.02);
          if (i === 2 && k !== RIVAL) roads[k].to({ lit: 1 }, 1 + (12 - rank[k]) * 0.09);      // it shows once the piece has come to lie
        });
        if (i === 2 || i === 3) lights.forEach(({ p, shut }) => p.to(shut, i === 2 ? 2.4 : 0));      // there, and not to be seen
        if (i === 3) {
          // it stands on the floor and leans on the edge of the tile behind it; what it contradicts stays as it is
          rival.to({ at: [at(2, 3)[0], 28.2, FLOOR + 13.8], roll: -62, lit: 1, hop: 16 }, 0.1); roads[RIVAL].to({ lit: 1 }, 0.3);
          other.to({ lit: 1 }, 0.6); roads[OTHER].to({ lit: 1 }, 0.6);
        }
        if (i === 4) {
          lights.forEach(({ p, from, out }) => p.to(out, { delay: WAIT + 0.06 + from / SPEED, feel: "crisp" }));
          roads[HERO].to({ show: 0 }, THERE); words.forEach((w, k) => w.to({ show: 1 }, THERE + 0.3 + k * 0.08));
        }
      },
      tick(t, i) {
        if (i !== 4) return;
        ball.to({ at: way((t - WAIT) * SPEED) }, { feel: "crisp" });
        hero.to(t < THERE ? { h: H, z: hero.home.z, glow: 0 } : { h: 36, z: FLOOR + 18, glow: 1 }, { feel: "calm" });      // the answer stands up when the question is there
      },
    };
  },
});
