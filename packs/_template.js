/*
  Template for a new themed case pack (for example "Wild West" or "Victorian London").
  This file is NOT loaded by the game; it's a starting point to copy.

  1. Easiest: describe the cases in a spec file (see tools/example-spec.json) and run
       node tools/make-pack.js my-spec.json packs/<id>.js
     That writes a pack like this one with generated, solver-checked cases.
  2. Add the pack to index.html, after classic.js:
       <script src="packs/<id>.js"></script>
  3. If the theme needs a twist, add `rules` and/or `clues` below by hand.
  4. Check it: node tools/check-pack.js packs/<id>.js

  Texts can be a plain string or {en: '...', de: '...'}.
*/
(window.FLOORDOKU_PACKS = window.FLOORDOKU_PACKS || []).push({
  id: 'victorian',        // never change after publishing: players' progress is saved under it
  order: 3,               // position in the Cases list (classic is 1)
  title: { en: 'Victorian London', de: 'Viktorianisches London' },
  blurb: { en: 'Fog, gaslight and three locked townhouses.', de: 'Nebel, Gaslicht und drei verschlossene Stadthäuser.' },

  // Optional rule twist for every case in this pack. Leave out (or null) for the classic rules.
  rules: {
    // Shown as a small "Rule twist" note above the board in this pack's cases.
    note: { en: 'Grand houses: a room may hold two pieces of furniture.', de: 'Große Häuser: Ein Zimmer darf zwei Möbelstücke enthalten.' },

    // What counts as a finished room. g = {cells, rect, fs (furniture count), r0, r1, c0, c1}.
    // Default (classic): g => g.rect && g.fs === 1
    room: g => g.rect && g.fs >= 1 && g.fs <= 2,
  },

  // Optional new statement types. Use them in a case as  clue: {k: 'corner'}.
  // holds(clue, room, ctx) decides if the statement is true for a finished room;
  // text gets {t (furniture type), q (other person's name), n (number)}.
  clues: {
    corner: {
      holds: (c, g, ctx) => g.cells.some(x => [0, ctx.n - 1, ctx.n * (ctx.n - 1), ctx.n * ctx.n - 1].includes(x)),
      text: { en: () => 'My room touched a corner of the house.', de: () => 'Mein Zimmer berührte eine Ecke des Hauses.' },
    },
  },

  // Note: tools/make-pack.js and tools/check-pack.js only know the classic rules.
  // A pack with its own `room` rule or new statement types needs the same rule added
  // to tools/engine.js (rectOK / rectsFor) before it can generate or check such cases.

  cases: [
    // One case looks like this (make-pack.js writes these for you):
    // {
    //   id: 'fog', diff: 'Easy',                      // id: never change after publishing
    //   title: {en: 'The fog', de: 'Der Nebel'},
    //   blurb: {en: '…', de: '…'},
    //   victim: {en: 'Lord Ash', de: 'Lord Ash', deDat: 'Lord Ash'},  // deDat: German dative ("mit Herrn …")
    //   n: 5,                                          // grid is n×n; cells are numbered row by row from 0
    //   furn: [{t: 'piano', c: 3}, …],                 // furniture type and cell
    //   people: [{name: 'Ada', cell: 7, v: 0, k: 0, clue: {k: 'alone'}}, …],  // v: victim, k: killer
    //   notes: [{k: 'area', f: 0, n: 6}],              // optional fire reports (room of furniture f has n squares)
    //   walls: [[3, 4]],                               // optional surviving walls between two cells
    //   sol: [0, 0, 1, …]                              // furniture index of the room each cell belongs to
    // }
  ],
});
