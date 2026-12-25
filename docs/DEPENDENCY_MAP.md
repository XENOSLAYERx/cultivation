# Feature dependency map

Read an arrow as "needs". A feature is only reachable once everything it needs works, so this was also the build order.

```mermaid
flowchart LR
  subgraph Foundations
    Store[Saves] --> Util[Utilities]
    Stats --> Store
    Fx[Effects and sound] --> Store
    Progress[Growth rules] --> Stats
  end
  Destiny[Root examination] --> Progress
  Meditation --> Destiny
  Meditation --> Density[Spiritual density]
  Density --> Regions
  Breakthrough --> Meditation
  Breakthrough --> Pills[Alchemy]
  Breakthrough --> Tribulation
  Tribulation --> Combat
  Combat --> Stats
  Techniques --> Combat
  Sword[Sword intent and paths] --> Combat
  Flight --> Breakthrough
  Enemies --> Combat
  Enemies --> Regions
  Bosses --> Enemies
  Loot --> Enemies
  Beasts[Spirit beasts] --> Combat
  Pills --> Loot
  Forge[Forging] --> Loot
  Formations --> Density
  Sites[Places] --> Regions
  People[NPCs] --> Sites
  Quests --> People
  Sects --> People
  Duels --> Combat
  Tournament --> Duels
  Tournament --> Sects
  Ranks[Sect ranks] --> Duels
  Trials[Inheritances] --> Sites
  Trials --> Combat
  Gates[Upper worlds] --> Bosses
  Gates --> Sites
  Parties --> Store
  Trade --> Parties
  Codex --> Store
```

## Gates a player passes

| To reach | You need |
|---|---|
| Sects, beast contracts, formations, tournament | Qi Gathering |
| Sword flight | Foundation Establishment |
| Sword path | Sword intent 3 |
| Your own sect | Nascent Soul and a Sect Founding Token |
| Sword domain | Soul Transformation and sword intent 7 |
| The Forbidden Abyss, second artifact slot | Void Refinement and the Oathbreaker General defeated |
| The Heavenly Continent | Mahayana and the Abyssal Maw defeated |
| The Immortal Territories | Immortal and the Heavenly Magistrate defeated |

## If you change one of these, test these

| Changed | Run |
|---|---|
| `core/store.js` | `life:0`, and the real-client test (it covers leaving and restarting) |
| `core/stats.js`, `systems/combat.js` | `techniques:0-3`, `bosses:0-1`, `balance:0-5` |
| `systems/progress.js`, `data/realms.js` | `ritual:0-4`, `story:1` |
| `world/sites.js`, structures | `world:0-5`, `story:6` |
| `data/quests.js`, `data/npcs.js` | `story:0-1`, `npm run validate` |
| Any item, block, creature or art | `npm run build`, `npm run validate` |
