# Wizaree — The Drowned Bell of Hollowmere

A first-person, grid-based, six-character dungeon crawl in the manner of *Wizardry* (1981), rendered with `three.js` and synthesised WebAudio. Zero build step and zero runtime dependencies beyond the vendored `vendor/three.min.js`.

## Playing

Open `index.html` directly via `file://` or serve the folder with any static HTTP server:

```sh
python -m http.server 8200
```

Then visit `http://localhost:8200/`.

### Controls

| Key | Action |
|---|---|
| `W` `S` / `↑` `↓` | Walk forward / back |
| `A` `D` / `←` `→` | Turn left / right |
| `Q` `E` | Sidestep left / right |
| `Space` / `Enter` | Search / interact / confirm |
| `1`–`9`, `0` | Pick a menu item directly |
| `Esc` / `Backspace` | Back / cancel |
| `C` | Camp (inspect, equip, spells, items, order, save) |
| `V` | Cycle view mode (`retro` / `fine` / `vector`) |
| `N` | Toggle sound |

## Structure

- `index.html`, `css/style.css` — layout, typography, retro/vector canvas chrome.
- `js/data.js` — races, classes, spells, items, shop stock, monsters, five 20×20 dungeon maps.
- `js/sprites.js`, `js/world.js`, `js/audio.js` — procedural pixel sprites & textures, three.js dungeon/battle renderer, WebAudio synth.
- `js/rules.js`, `js/combat.js`, `js/game.js`, `js/town.js`, `js/muster.js`, `js/ui.js` — rules, turn-based combat, exploration, town hub, muster, UI.
- `js/story.js`, `js/story2.js`, `js/story3.js`, `js/endings.js` — all five floors of narrative events and endings.
- `tools/` — static map/data validator (`validate.js`), combat balance simulator (`balance.js`), and browser runner (`tools/index.html`).

## Development Tools

Open `tools/index.html` in a browser to run the map/reference validator and combat balance simulation suite.
