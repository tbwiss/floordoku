// Floordoku puzzle generator: random rectangular floor plan, one piece of furniture
// per room, suspects with one true statement each, plus walls/fire reports only
// where needed to make the solution unique.
const E = require('./engine.js');

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pickOne = (R, a) => a[Math.floor(R() * a.length)];
const shuffle = (R, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function partition(R, N, K, maxA) {
  for (let tries = 0; tries < 5000; tries++) {
    const room = new Int16Array(N * N).fill(-1), rects = [];
    let ok = true;
    for (let i = 0; i < N * N && ok; i++) {
      if (room[i] >= 0) continue;
      const r = Math.floor(i / N), c = i % N, opts = [];
      for (let h = 1; r + h <= N; h++) for (let w = 1; c + w <= N; w++) {
        const a = h * w; if (a < 2 || a > maxA) continue;
        let free = true;
        for (let y = r; y < r + h && free; y++) for (let x = c; x < c + w; x++) if (room[y * N + x] >= 0) { free = false; break; }
        if (free) opts.push([h, w]);
      }
      if (!opts.length) { ok = false; break; }
      const [h, w] = pickOne(R, opts);
      const id = rects.length; rects.push({ r0: r, c0: c, r1: r + h - 1, c1: c + w - 1, h, w });
      for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) room[y * N + x] = id;
    }
    if (ok && rects.length === K) return { room, rects };
  }
  return null;
}

// Furniture types the game can draw (see SYM in index.html). Add a symbol there before adding a type here.
const FURN = ['piano', 'bed', 'bath', 'books', 'plant', 'stove', 'sofa', 'table', 'desk', 'chair'];

function build(seed, cfg) {
  const R = rng(seed), N = cfg.n;
  const part = partition(R, N, cfg.k, cfg.maxA);
  if (!part) return null;
  const { room, rects } = part;
  const types = shuffle(R, FURN).slice(0, cfg.k);
  const cellsOf = id => [...room.keys()].filter(i => room[i] === id);
  const furn = rects.map((_, id) => ({ type: types[id], cell: pickOne(R, cellsOf(id)) }));
  const taken = new Set(furn.map(f => f.cell));
  const free = id => cellsOf(id).filter(c => !taken.has(c));
  // victim room needs 2 free cells
  const vRooms = rects.map((_, id) => id).filter(id => free(id).length >= 2);
  if (!vRooms.length) return null;
  const vr = pickOne(R, vRooms);
  const people = [];
  const [vc, kc] = shuffle(R, free(vr));
  people.push({ cell: vc, victim: true }); taken.add(vc);
  people.push({ cell: kc, killer: true }); taken.add(kc);
  const others = shuffle(R, [...room.keys()].filter(c => room[c] !== vr && !taken.has(c)));
  for (let s = 1; s < cfg.s; s++) { if (!others.length) return null; const c = others.pop(); people.push({ cell: c }); taken.add(c); }
  const P = { n: N, furn, people, walls: [], notes: [] };
  const truthRoom = room;
  const roomPeople = id => people.map((p, i) => truthRoom[p.cell] === id ? i : -1).filter(i => i >= 0);
  // clue options
  people.forEach((p, i) => {
    if (p.victim) return;
    const id = truthRoom[p.cell], rc = rects[id], mates = roomPeople(id);
    const opts = [];
    const w = cfg.w;
    opts.push([w.inF, { k: 'inF', f: id }]);
    const near = furn.map((f, j) => j).filter(j => j !== id).sort((a, b) => dist(furn[a].cell, p.cell, N) - dist(furn[b].cell, p.cell, N)).slice(0, 3);
    opts.push([w.notF, { k: 'notF', f: pickOne(R, near) }]);
    if (mates.length === 1) opts.push([w.alone, { k: 'alone' }]);
    const liv = mates.filter(q => q !== i && !people[q].victim);
    if (liv.length) opts.push([w.with, { k: 'with', q: pickOne(R, liv) }]);
    const nearP = people.map((q, j) => j).filter(j => j !== i && !people[j].victim && truthRoom[people[j].cell] !== id)
      .sort((a, b) => dist(people[a].cell, p.cell, N) - dist(people[b].cell, p.cell, N)).slice(0, 2);
    if (nearP.length) opts.push([w.notWith, { k: 'notWith', q: pickOne(R, nearP) }]);
    if (mates.length >= 2) opts.push([w.count, { k: 'count', n: mates.length }]);
    opts.push([w.area, { k: 'area', n: rc.h * rc.w }]);
    if (rc.h === rc.w) opts.push([w.shape, { k: 'square' }]);
    if (rc.h === 1 || rc.w === 1) opts.push([w.shape, { k: 'narrow' }]);
    p.opts = opts;
  });
  const choose = () => people.forEach(p => { if (p.opts) p.clue = weighted(R, p.opts); });
  choose();
  // facts to add
  const edges = [];
  for (let c = 0; c < N * N; c++) {
    const r = Math.floor(c / N), x = c % N;
    if (x < N - 1) edges.push([c, c + 1]);
    if (r < N - 1) edges.push([c, c + N]);
  }
  let guard = 0;
  while (true) {
    const sols = E.countSolutions(P, 2);
    if (sols.length === 0) return null;
    if (sols.length === 1) break;
    if (++guard > 40) return null;
    const other = sols.find(s => !isTruth(s, truthRoom, N)) || sols[1];
    const oRoom = roomMap(other, N);
    if (R() < cfg.noteP) {
      const fs = shuffle(R, furn.map((_, j) => j)).filter(j => {
        const o = other.find(x => x.f === j); return o.h * o.w !== rects[j].h * rects[j].w;
      });
      if (fs.length) { const j = fs[0]; P.notes.push({ k: 'area', f: j, n: rects[j].h * rects[j].w }); continue; }
    }
    const cand = shuffle(R, edges.filter(([a, b]) => truthRoom[a] !== truthRoom[b] && oRoom[a] === oRoom[b]));
    if (!cand.length) return null;
    P.walls.push(cand[0]);
  }
  // minimise extras
  for (const kind of ['walls', 'notes']) {
    for (const item of shuffle(R, P[kind])) {
      const keep = P[kind];
      P[kind] = keep.filter(x => x !== item);
      if (E.countSolutions(P, 2).length !== 1) P[kind] = keep;
    }
  }
  // trade extras for better-chosen suspect clues
  const unique = () => E.countSolutions(P, 2).length === 1;
  for (const kind of ['walls', 'notes']) {
    for (const item of shuffle(R, P[kind])) {
      const keep = P[kind];
      const red = people.filter(p => p.opts).filter(p => { const o = p.clue; delete p.clue; const r = unique(); p.clue = o; return r; });
      P[kind] = keep.filter(x => x !== item);
      if (unique()) continue;
      let fixed = false;
      for (const p of shuffle(R, red)) {
        const old = p.clue;
        for (const [, alt] of shuffle(R, p.opts)) { p.clue = alt; if (unique()) { fixed = true; break; } }
        if (fixed) break;
        p.clue = old;
      }
      if (!fixed) P[kind] = keep;
    }
  }
  const g = E.grade(P);
  if (!g.ok) return null;
  P.solution = [...truthRoom];
  P.grade = g;
  P.extras = P.walls.length + P.notes.length;
  P.seed = seed;
  people.forEach(p => delete p.opts);
  return P;
}
function dist(a, b, N) { return Math.abs(Math.floor(a / N) - Math.floor(b / N)) + Math.abs(a % N - b % N); }
function weighted(R, opts) { const t = opts.reduce((s, o) => s + o[0], 0); let x = R() * t; for (const [w, v] of opts) { if ((x -= w) < 0) return v; } return opts[0][1]; }
function roomMap(sol, N) { const m = new Int16Array(N * N); sol.forEach(Rr => Rr.cells.forEach(c => m[c] = Rr.f)); return m; }
function isTruth(sol, truth, N) { const m = roomMap(sol, N); for (let i = 0; i < N * N; i++) for (let j = i + 1; j < N * N; j++) if ((m[i] === m[j]) !== (truth[i] === truth[j])) return false; return true; }

module.exports = { build, FURN };

