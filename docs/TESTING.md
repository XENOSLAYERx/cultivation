# Testing report

Version 1.0.0. Everything below was run on Linux without the Minecraft app. What that leaves open is listed at the end.

## Summary

| Check | Result |
|---|---|
| In-engine tests, server 1.26.71 | 46 parts, 647 checks, 0 failed |
| Selected in-engine tests, server 1.26.51 | 6 parts, 0 failed |
| Real network client, server 1.26.51 | joins, plays, restarts, rejoins: 0 failed |
| Packed `.mcaddon` in clean servers, 1.26.51 and 1.26.71 | loads without content errors, no experiments, cheats off |
| Cross-reference validator (`tools/validate.mjs`) | 10,818 checks, 0 problems |
| Type check of all scripts against `@minecraft/server` 2.10.0 and `server-ui` 2.0.0 | clean |
| Mojang's Creator Tools validator (`mct validate main`) | 0 errors |

## 1. Inside the game engine

`tests/run.sh` starts a real Bedrock Dedicated Server with a fresh world for each part, and simulated players play it. Only the tests need the Beta APIs experiment. The shipped packs do not.

```bash
BDS=/path/to/bedrock-server tests/run.sh all
```

| Test | Parts | Checks | Covers |
|---|---|---|---|
| world | 6 | 142 | Biomes, dimensions, all places built and intact, people at their posts, hazards, ores and herbs, home hall |
| story | 7 | 123 | All quests from start to finish, honours, hunting, endings, discovery, quest pointers |
| trials | 6 | 61 | Sect examinations, inheritance trials, tournament, sparring |
| bosses | 2 | 64 | Every boss: summoning, phases, every attack, reward, retreat |
| techniques | 4 | 61 | Every technique is cast and must do what its text says |
| craftbeast | 4 | 58 | Alchemy, forging, contracts, companions, riding, formations |
| ritual | 5 | 34 | Breakthroughs, all tribulations, failure and recovery |
| life | 3 | 30 | Several players at once: parties, duels, trading, own sects, separate saves |
| enemies | 1 | 20 | Every ability of every creature, spawning |
| threat | 1 | 40 | Every ordinary creature reaches and hurts a player who only stands there, and never kills within four seconds |
| balance | 6 | 11 | Length of every boss fight. Two parts only measure ordinary fights |
| perf | 1 | 3 | Script load with four players |

On 1.26.51, one part each of world, story, life and bosses and two of trials were run.

## 2. With a real client

`tests/client/e2e.js` speaks the real network protocol. It joins, opens the Codex, is examined, meditates through a pulse, changes settings, buys herbs, tries the slash commands, leaves and comes back after a server restart. It also travels through the four custom worlds. Everything was there again on return, including a change made just before the server stopped, both after a polite goodbye and after a cut connection.

This client works with 1.26.51 only. From 1.26.70 on, servers accept NetherNet connections only, which the protocol library does not support.

## 3. The files a server never reads

A server ignores models, textures, sounds and particles. They were checked in other ways:

- Every reference between files is followed by `tools/validate.mjs`, also bone names, texture sizes, sounds and translations.
- Resource and behaviour files were compared with the JSON schemas in Mojang's Creator Tools 0.23.1.
- Sixteen models were drawn with the renderer in the same tools. Shapes, textures and angles match the pictures in `docs/images`. That renderer does not show glow, animation or inherited bone angles, so those three rest on the format documentation.

About remarks these tools still make:

| Remark | Why it stays |
|---|---|
| `item_texture.json`: a list is expected | One path as text is the normal form |
| `may_attach_to` and `places_block` in features | The server loads and places all of them. The ores and herbs are found in the test world |
| Newer entity parts and lists of collision boxes unknown to the schema | Accepted by both server versions without a warning |
| Files should sit in a folder named after the maker and the game | Rule for the Marketplace, not for the game |
| Format version of client entities and fogs is not the newest | Older versions stay valid |

## 4. Performance

Four simulated players, server 1.26.71:

| Situation | Script time per tick | Longest single loop | Tick rate |
|---|---|---|---|
| Village | 0.22 ms | 2 ms | 20.0 |
| Travelling | 0.27 ms | 1 ms | 20.0 |
| Boss fight | 0.24 ms | 2 ms | 20.0 |

A tick has 50 ms. A phone is slower than the test machine, but there is a wide margin.

## 5. Balance

A scripted fighter of the right realm with typical gear, who attacks steadily and never dodges:

| Boss | Fight lasts | Would fall without healing after | Hardest blow |
|---|---|---|---|
| Iron Sabre King | 59 s | 15 s | 17 % |
| Azure Roc | 69 s | 16 s | 16 % |
| Tomb Guardian | 46 s | 12 s | 9 % |
| Ironback Sovereign | 67 s | 15 s | 14 % |
| Scorpion Empress | 74 s | 13 s | 15 % |
| Frost Matriarch | 62 s | 18 s | 26 % |
| Oathbreaker General | 89 s | 13 s | 22 % |
| Heart Demon | 61 s | 14 s | 8 % |
| Abyssal Maw | 111 s | 8 s | 20 % |
| Heavenly Magistrate | 106 s | 13 s | 26 % |
| Hollow Emperor | 111 s | 14 s | 20 % |

No boss can kill a healthy player in one blow, and nobody wins by standing still. Ordinary creatures of the same realm fall in 1 to 12 seconds to a well-equipped fighter.

## 6. Faults that testing found, now fixed

| Fault | Fix |
|---|---|
| Sound definitions gave pitch as a range, which the format does not allow | One number in the file. The scripts add the natural variation |
| A blow already in flight could kill the loser of a friendly duel | Short protection after duels, trials and tribulations |
| Progress from the last seconds could be lost when a server stopped | Saving every half second, and once more at shutdown |
| Regions crossed in under five seconds were never credited | Crediting no longer depends on the title |
| The arrow to a marked place was hidden by the tracked quest | Marked places go first |
| Brushing against any creature spoiled a pill | Only being hurt does |
| *Rising Mountain Wall* did no harm | It strikes and throws back foes as it rises |
| Lightning trial had too few safe spots for a party | One for every member |
| Some unlock texts named the wrong realm | Corrected, and the validator now checks promised bonuses |

## 7. Not tested

- **On a real screen.** Nobody has seen the add-on in the Minecraft app yet. Lighting, animation, particles, sound balance, menu layout and touch comfort need a look on a phone.
- **Frame rate** on phones, and heat or battery use.
- **Realms, consoles** and the newest client together with a server.
- **One complete playthrough** from first step to last ending in a single save.
- **More than four players.**

A first evening on a phone should check: the status line is readable, the Codex buttons are easy to hit, Clearwater Village appears within a few seconds, music is not too loud, and a boss fight stays smooth. **Codex → Settings → Effects** lowers the load if it does not.
