// Burnt Floorplan engine: candidates, exact-cover solver, propagation grader.
// Shared by generator (Node) and the game page (copied in).

function rectsFor(P, f) {
  // all rectangles containing furniture f's cell and no other furniture
  const N = P.n, fc = P.furn[f].cell, fr = Math.floor(fc / N), fcol = fc % N;
  const furnAt = new Map(P.furn.map((x, i) => [x.cell, i]));
  const out = [];
  for (let r0 = 0; r0 <= fr; r0++) for (let r1 = fr; r1 < N; r1++)
    for (let c0 = 0; c0 <= fcol; c0++) for (let c1 = fcol; c1 < N; c1++) {
      const cells = [];
      let ok = true;
      for (let r = r0; r <= r1 && ok; r++) for (let c = c0; c <= c1; c++) {
        const i = r * N + c;
        if (furnAt.has(i) && furnAt.get(i) !== f) { ok = false; break; }
        cells.push(i);
      }
      if (ok) out.push({ f, r0, r1, c0, c1, cells, h: r1 - r0 + 1, w: c1 - c0 + 1 });
    }
  return out;
}

function inRect(R, cell, N) {
  const r = Math.floor(cell / N), c = cell % N;
  return r >= R.r0 && r <= R.r1 && c >= R.c0 && c <= R.c1;
}

// does rectangle R satisfy every clue local to it?
function rectOK(P, R) {
  const N = P.n;
  const inside = P.people.map((p, i) => inRect(R, p.cell, N) ? i : -1).filter(i => i >= 0);
  const area = R.h * R.w;
  for (const nt of P.notes || []) if (nt.f === R.f && nt.k === 'area' && nt.n !== area) return false;
  for (const nt of P.notes || []) if (nt.f === R.f && nt.k === 'dims' && !((R.h === nt.a && R.w === nt.b) || (R.h === nt.b && R.w === nt.a))) return false;
  for (const [a, b] of P.walls || []) if (inRect(R, a, N) && inRect(R, b, N)) return false;
  for (const pi of inside) {
    const cl = P.people[pi].clue;
    if (!cl) continue;
    switch (cl.k) {
      case 'inF': if (R.f !== cl.f) return false; break;
      case 'notF': if (R.f === cl.f) return false; break;
      case 'alone': if (inside.length !== 1) return false; break;
      case 'with': if (!inside.includes(cl.q)) return false; break;
      case 'notWith': if (inside.includes(cl.q)) return false; break;
      case 'count': if (inside.length !== cl.n) return false; break;
      case 'area': if (area !== cl.n) return false; break;
      case 'square': if (R.h !== R.w) return false; break;
      case 'narrow': if (!(R.h === 1 || R.w === 1)) return false; break;
      case 'wide': if (!(R.h > 1 && R.w > 1)) return false; break;
    }
  }
  return true;
}

function candidates(P) {
  return P.furn.map((_, f) => rectsFor(P, f).filter(R => rectOK(P, R)));
}

// exact cover count (stop at limit)
function countSolutions(P, limit = 2, cands) {
  const N = P.n, NN = N * N, K = P.furn.length;
  cands = cands || candidates(P);
  const covered = new Uint8Array(NN), used = new Uint8Array(K);
  const sols = [];
  const pick = [];
  // cell -> list of candidates
  const byCell = Array.from({ length: NN }, () => []);
  cands.forEach(list => list.forEach(R => R.cells.forEach(c => byCell[c].push(R))));
  function fits(R) { if (used[R.f]) return false; for (const c of R.cells) if (covered[c]) return false; return true; }
  function rec() {
    if (sols.length >= limit) return;
    let best = -1, bestN = 1e9;
    for (let c = 0; c < NN; c++) if (!covered[c]) {
      let k = 0; for (const R of byCell[c]) if (fits(R)) k++;
      if (k < bestN) { bestN = k; best = c; if (k === 0) return; }
    }
    if (best < 0) { sols.push(pick.slice()); return; }
    for (const R of byCell[best]) if (fits(R)) {
      used[R.f] = 1; R.cells.forEach(c => covered[c] = 1); pick.push(R);
      rec();
      pick.pop(); used[R.f] = 0; R.cells.forEach(c => covered[c] = 0);
      if (sols.length >= limit) return;
    }
  }
  rec();
  return sols;
}

// human-style propagation. returns {solved, steps, trial}
function propagate(N, C) {
  // C: array per furniture of candidate rects (mutated copy)
  const NN = N * N;
  let changed = true, steps = 0;
  while (changed) {
    changed = false;
    for (const list of C) if (list.length === 0) return { bad: true, steps };
    // T3: cells common to all candidates of f
    for (let f = 0; f < C.length; f++) {
      const cnt = new Map();
      for (const R of C[f]) for (const c of R.cells) cnt.set(c, (cnt.get(c) || 0) + 1);
      const sure = [...cnt].filter(([c, k]) => k === C[f].length).map(([c]) => c);
      for (let g = 0; g < C.length; g++) if (g !== f) {
        const before = C[g].length;
        C[g] = C[g].filter(R => !sure.some(c => R.cells.includes(c)));
        if (C[g].length !== before) { changed = true; steps++; }
      }
    }
    // T2: a cell reachable by only one furniture
    for (let c = 0; c < NN; c++) {
      const fs = new Set();
      for (let f = 0; f < C.length; f++) if (C[f].some(R => R.cells.includes(c))) fs.add(f);
      if (fs.size === 0) return { bad: true, steps };
      if (fs.size === 1) {
        const f = [...fs][0], before = C[f].length;
        C[f] = C[f].filter(R => R.cells.includes(c));
        if (C[f].length !== before) { changed = true; steps++; }
      }
    }
  }
  return { bad: false, steps, solved: C.every(l => l.length === 1) };
}

function grade(P) {
  let C = candidates(P).map(l => l.slice());
  let r = propagate(P.n, C);
  if (r.bad) return { ok: false };
  if (r.solved) return { ok: true, level: 1, steps: r.steps, trials: 0 };
  // level-2: single-assumption contradiction
  let trials = 0;
  for (let round = 0; round < 30; round++) {
    let progress = false;
    for (let f = 0; f < C.length && !progress; f++) {
      if (C[f].length < 2) continue;
      for (const R of C[f]) {
        const T = C.map(l => l.slice()); T[f] = [R];
        const t = propagate(P.n, T);
        if (t.bad) { C[f] = C[f].filter(x => x !== R); trials++; progress = true; break; }
      }
    }
    if (!progress) return { ok: true, level: 3, trials };
    r = propagate(P.n, C);
    if (r.bad) return { ok: false };
    if (r.solved) return { ok: true, level: 2, trials };
  }
  return { ok: true, level: 3, trials };
}

if (typeof module !== 'undefined') module.exports = { rectsFor, rectOK, candidates, countSolutions, propagate, grade, inRect };
