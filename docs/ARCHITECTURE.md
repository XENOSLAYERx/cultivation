# Architecture

## Principles

1. **Data apart from behaviour.** `scripts/data` holds tables: realms, arts, creatures, quests, places. `scripts/systems` holds the rules. The art generators and the packs' JSON are built from the same tables, so a sword's name, icon, damage and Codex page cannot disagree.
2. **Stable APIs only.** `@minecraft/server` 2.10.0 and `@minecraft/server-ui` 2.0.0. No beta module, no experiment.
3. **One gate for each kind of change.** All growth passes through `systems/progress.js`, all damage through `systems/combat.js`, all saving through `core/store.js`, all visuals through `core/fx.js`. A rule written there cannot be bypassed by another system.
4. **Ask rarely.** No permanent loop runs every tick. The busiest ones (status line, meditation) run ten times a second and skip players with nothing to update. Measured cost: about 0.2 ms per tick with four players.
5. **Warn first.** Every harmful area is drawn before it hurts, in the same shape.

## Layers

```
data/      tables, no logic                       (also read by tools/ to generate JSON, art and docs)
core/      util · bus · store · config · stats · inv · fx
systems/   rules: progress, combat, cultivation, breakthrough, techniques, quests, sect …
world/     regions (where am I?) · sites (planning, building and staffing places)
ui/        forms (thin wrapper) · codex · talk · craft · hud
main.js    starts every system, once, in order
```

A layer may import from those above it in this list. `core/bus.js` carries news the other way: systems announce (`emit("realm", player, r)`) and quests, sects and the interface listen.

## A blow, from tap to number

1. `beforeEvents.entityHurt` or a technique's `hit()` enters `combat.js`.
2. Both sides become a **profile**: power (from realm and stage), attack, defence, toughness and element.
3. Damage = base × attacker's bonuses × element × power ratio (clamped) × (1 − defence) ÷ toughness.
4. For players, shields and guards may absorb it. If it would kill, *savers* are asked in order: a duel ends, a trial is failed, a tribulation is lost, a treasure burns. Only then does the player die.

Power grows by 1.55 per realm. That is why someone one realm above you is dangerous and two is a lesson.

## Saves

- Each player has ten sections (`core`, `tech`, `craft`, `gear`, `quest`, `sect`, `beasts`, `log`, `set`, `misc`), each a JSON dynamic property on the **player**. Nobody can overwrite another player's data because nothing is shared.
- `touch(player, "core")` marks a section. Changed sections are written twice a second, on leaving and on shutdown.
- Defaults double as the schema: missing keys are filled in on load, so old saves survive updates.
- Unreadable data is kept aside under `poti:<section>_broken`, not deleted.
- World data (places, own sects, bosses' return times) is one JSON document split into parts of 30,000 characters.
- `rt` is runtime state and is never saved.

## Places

`sites.js` plans every overworld place once per world with `calculateClosestBiomeFromSeed`, without loading land. A place is built when a player comes within 230 blocks: the area is loaded with a ticking area, the ground is measured and shaped, the structure is placed, and its people arrive. The three upper worlds and the trial halls use fixed positions in custom dimensions.

`marks` in `data/structures.js` tie a building to the game: `npc`, `boss`, `altar`, `arrive`, `coffer` and so on. The structure generator writes them.

## Generated files

| Command | Produces |
|---|---|
| `python3 tools/build.py` | Both manifests, items, blocks, entities, loot, recipes, biomes, dimensions, features, all textures, models, animations, particles, sounds and language files. Add `--no-audio` to skip sound |
| `python3 tools/build_structures.py` | The 44 structures and `data/structures.js` |
| `node tools/build_docs.mjs` | `docs/CONTENT.md` and `docs/ASSETS.md` |
| `python3 tools/build_previews.py` | The pictures in `docs/images` |
| `node tools/validate.mjs` | Nothing. It checks every cross-reference in both packs |
| `python3 tools/package.py` | `dist/PathOfTheImmortal.mcaddon` |

## Common changes

**Add a technique.** Add a row to `data/techniques.js` and a handler `H.<id>` in `systems/techniques.js`. `x` gives you the caster, the aim and helpers: `x.M` model, `x.P` particle, `x.S` sound, `x.hit`. Give it a source (a sect library, manual pool, inheritance or quest).

**Add an item.** Add a row to `data/items.js` with an icon shape and palette, then run `tools/build.py`.

**Add a creature.** Add a row to `data/creatures.js`, a model in `tools/build_entities.py`, its attacks in `systems/enemies.js` or `bosses.js`, and a spawn weight in `data/regions.js`.

**Add a quest.** Add a row to `data/quests.js`. Step kinds are already implemented in `systems/quests.js`.

**Add a place.** Draw it in `tools/structures/sites.py`, run `tools/build_structures.py`, and add a row to `data/sites.js`.

After any change: `npm run check && npm run validate`, then the matching test in `tests/engine`.
