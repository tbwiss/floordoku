# Floordoku: room for murder

### Experiment with a Floordoku game (formerly Burnt Floorplan)

A murder-mystery logic puzzle for the phone, inspired by Murdoku.

A house has burned down overnight. The fire took every wall, but a photo shows where everyone was standing. Use the suspects' statements to draw the walls back in. Once the plan is complete, the killer is the only other person in the victim's room.

**Play:** https://tbwiss.github.io/floordoku/ (needs GitHub Pages turned on for this repo), or open `index.html` in any browser.

## Languages

English by default, with a German version (Deutsch). Switch with **EN / DE** in the header; the choice is remembered. Link straight to German with `#de` at the end of the address, e.g. `https://tbwiss.github.io/floordoku/#de`.

## Link previews

`index.html` has Open Graph and Twitter tags, so a shared link shows a title, a short description and the preview image `og-image.png` (1200×630, under 300 KB for WhatsApp). The tags point to `https://tbwiss.github.io/floordoku/`; if the address changes, update `og:url`, `og:image` and `twitter:image` in the `<head>`.

## Rules

1. Every room is a rectangle, and together the rooms cover the whole house.
2. Every room holds exactly one piece of furniture.
3. Every statement is true. The victim counts as a person in a room.
4. When the plan is complete, the killer is the only other person in the victim's room.

## Controls

- The bar at the bottom switches between **Play** (the current case), **Cases** (all six, with your progress) and **Guide** (the illustrated intro and the rules). A first visit opens the Guide.
- Swipe along the dotted lines to draw walls, or tap a line to add or remove a single wall.
- **Mark open** tags lines you know have no wall.
- **Undo**, **Redo**, **Check** (flashes wrong marks), **Hint** (draws one room for you) and **Clear**.
- Statements tick themselves off once a finished room makes them true. You can also tap one to tick it off yourself. Tap furniture or a person on the plan to see what or who it is.
- Rooms that fit the rules turn grey. A room with no furniture turns red.

## About the cases

There are six cases, from Easy (5×5) to Hard (7×7). Each one was made by a generator and checked by a solver: every case has exactly one correct floor plan and can be solved by reasoning alone, without guessing.

## Tech

- One self-contained `index.html` (HTML, CSS and JavaScript, no build step).
- Fonts come from Google Fonts: Source Serif 4 and Inter.
- Progress is saved in the browser's `localStorage`.
- On a phone, use "Add to Home Screen" for an app-like icon.
