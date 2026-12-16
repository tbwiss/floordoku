#!/usr/bin/env node
// Check a Floordoku pack file: every case must have exactly one correct floor
// plan, and it must match the stored solution.
//
//   node tools/check-pack.js packs/classic.js
//
// Cases that use a pack's own statement types or room rules are skipped with a
// note, because the solver here only knows the classic rules.

const E = require('./engine.js');
global.window = {};
const file = process.argv[2];
if (!file) { console.error('Usage: node tools/check-pack.js <packs/name.js>'); process.exit(1); }
require(require('path').resolve(file));
const known = new Set(['inF', 'notF', 'alone', 'with', 'notWith', 'count', 'area', 'square', 'narrow']);
let bad = 0;
for (const pack of window.FLOORDOKU_PACKS) {
  console.log(`Pack "${pack.id}" (${pack.cases.length} cases)`);
  for (const c of pack.cases) {
    const custom = (pack.rules && pack.rules.room) || c.people.some(p => p.clue && !known.has(p.clue.k));
    if (custom) { console.log(`  ${c.id}: skipped (uses this pack's own rules)`); continue; }
    const P = { n: c.n, furn: c.furn.map(f => ({ type: f.t, cell: f.c })), people: c.people.map(p => ({ cell: p.cell, clue: p.clue })), walls: c.walls || [], notes: c.notes || [] };
    const sols = E.countSolutions(P, 2);
    const g = E.grade(P);
    let match = false;
    if (sols.length === 1) { const m = []; sols[0].forEach(R => R.cells.forEach(x => m[x] = R.f)); match = m.every((v, i) => v === c.sol[i]); }
    const v = c.people.filter(p => p.v), k = c.people.filter(p => p.k);
    const killerOk = v.length === 1 && k.length === 1 && c.people.filter(p => c.sol[p.cell] === c.sol[v[0].cell]).length === 2 && c.sol[k[0].cell] === c.sol[v[0].cell];
    const ok = sols.length === 1 && match && killerOk;
    if (!ok) bad++;
    console.log(`  ${ok ? 'ok ' : 'BAD'} ${c.id}: ${c.n}×${c.n}, ${sols.length === 1 ? 'one solution' : sols.length + '+ solutions'}${match ? '' : ', solution mismatch'}${killerOk ? '' : ', killer/victim rule broken'}, ${g.ok ? 'level ' + g.level : 'unsolvable by logic'}`);
  }
}
process.exit(bad ? 1 : 0);
