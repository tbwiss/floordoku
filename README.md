# Floordoku: room for murder

### Experiment with a Floordoku game (formerly Burnt Floorplan)

A murder-mystery logic puzzle for the phone, inspired by Murdoku.

A house has burned down overnight. The fire took every wall, but a photo shows where everyone was standing. Use the suspects' statements to draw the walls back in. Once the plan is complete, the killer is the only other person in the victim's room.

**Play:** https://tbwiss.github.io/floordoku/ (needs GitHub Pages turned on for this repo), or open `index.html` in any browser.

## Languages

English by default, with a German version (Deutsch). Switch with **EN / DE** in the header; the choice is remembered. Link straight to German with `#de` at the end of the address, e.g. `https://tbwiss.github.io/floordoku/#de`.

## Link previews

Shared links show a title, a short description and a picture in WhatsApp, Messages and similar apps.

- `https://tbwiss.github.io/floordoku/` — the game (English preview, `og-image.png`).
- `https://tbwiss.github.io/floordoku/de/` — the game with a German preview.
- `https://tbwiss.github.io/floordoku/c/<case-id>/` and `…/de/c/<case-id>/` — one case, with its own title, story and unsolved floor plan in the picture, in English or German. They open the game straight on that case. Someone who has never played gets a small note pointing to the practice case.

These pages and the pictures in `previews/` are generated. After adding or changing cases, run:

```
npm i -D playwright      # once, downloads a headless browser for the pictures
node tools/make-previews.js
```

All images are 1200×630 and well under WhatsApp's 300 KB limit. If the site moves, run it with `BASE=https://new.address/ node tools/make-previews.js` and update the `og:` tags in `index.html`.

## Rules

1. Every room is a rectangle, and together the rooms cover the whole house.
2. Every room holds exactly one piece of furniture.
3. Every statement is true. The victim counts as a person in a room.
4. When the plan is complete, the killer is the only other person in the victim's room.

## Controls

- The bar at the bottom switches between **Play** (the current case), **Cases** (all seven, with your progress) and **Guide** (the illustrated intro, the rules, and then a practice case to try the controls). A first visit opens the Guide.
- Swipe along the dotted lines to draw walls, or tap a line to add or remove a single wall.
- **Mark open** tags lines you know have no wall.
- **Undo**, **Redo**, **Check** (flashes wrong marks), **Hint** (draws one room for you) and **Clear**.
- Statements tick themselves off once a finished room makes them true. You can also tap one to tick it off yourself. Tap furniture or a person on the plan to see what or who it is.
- Rooms that fit the rules turn grey. A room with no furniture turns red.

## About the cases

There are seven cases, from Easy (4×4) to Hard (7×7), plus a 3×3 practice case at the end of the Guide. Each one was made by a generator and checked by a solver: every case has exactly one correct floor plan and can be solved by reasoning alone, without guessing.

## Adding cases

Cases live in **packs**: themed groups of cases, each in its own file in `packs/`. The game loads every pack listed in `index.html` and shows each one as a group in the Cases tab. The original seven are `packs/classic.js`.

### A new themed pack in four steps

1. Copy `tools/example-spec.json` and describe your cases: pack id, title and blurb (English and German), and for each case an id, difficulty (`Easy`, `Medium`, `Hard`), title, story, victim name and suspect names (each starting with a different letter).
2. Generate the pack (needs Node.js, nothing to install):
   ```
   node tools/make-pack.js my-spec.json packs/western.js
   ```
   Every generated case has exactly one correct floor plan and can be solved without guessing.
3. Add it to `index.html`, after the classic pack:
   ```html
   <script src="packs/classic.js"></script>
   <script src="packs/western.js"></script>
   ```
4. Check it: `node tools/check-pack.js packs/western.js`

### Rule twists

A pack can change the rules for its own cases, like the time-travel volumes of Murdoku. `packs/_template.js` shows all the options with comments:

- `rules.note`: a short "Rule twist" line shown above the board in that pack's cases.
- `rules.room`: what counts as a finished room (classic: a rectangle with exactly one piece of furniture).
- `clues`: new kinds of statements, each with a `holds` check and English and German text.

The generator and checker in `tools/` only know the classic rules. A pack with its own room rule or statement types needs the same logic added to `tools/engine.js` before cases using it can be generated or checked.

### Good to know

- Never change a pack's or a case's `id` after publishing: players' progress is saved under it.
- New furniture types need a drawing in `SYM` in `index.html` first.
- Packs without cases are ignored, so a half-finished pack can't break the game.

## Tech

- `index.html` holds the game (HTML, CSS and JavaScript, no build step); the cases are in `packs/`.
- `tools/` has the puzzle generator and solver used to make and check cases (Node.js).
- Fonts (Source Serif 4 and Inter) are bundled in `fonts/`, so text never jumps while loading and nothing is fetched from Google.
- Progress is saved in the browser's `localStorage`.
- On a phone, use "Add to Home Screen" for an app-like icon.
