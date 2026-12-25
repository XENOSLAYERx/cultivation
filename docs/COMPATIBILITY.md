# Compatibility

| | |
|---|---|
| Minimum game version | 1.26.50 |
| Tested on | Bedrock Dedicated Server 1.26.51 and 1.26.71 |
| Script modules | `@minecraft/server` 2.10.0, `@minecraft/server-ui` 2.0.0 (both stable) |
| Experiments | None. Biomes, custom worlds, blocks and items all load in a world with every experiment off |
| Required add-ons | None |
| Download size | About 6 MB |

## Checklist

- [x] Both packs load without errors on 1.26.51 and 1.26.71
- [x] Type-checked against the official definitions of the exact API versions used
- [x] No beta modules, no experiments, no Java Edition formats
- [x] The four custom worlds open for a real client in a world with experiments off
- [x] No vanilla file is replaced: no vanilla texture, block, mob or JSON UI screen is overridden
- [x] All identifiers use the `poti:` namespace, all paths are shorter than 80 characters
- [x] Works without cheats
- [ ] Seen on a real phone, tablet, PC or console screen (see [LIMITATIONS](LIMITATIONS.md))
- [ ] Tried on a Realm

## Platforms

| Platform | Expectation |
|---|---|
| Android, iOS | The main target. Every action is a tap, forms use large buttons, effects can be turned down |
| Windows | Same pack, mouse or controller |
| Consoles | Through a Realm or server only |
| Dedicated server | Tested. Linux builds were used |
| Minecraft Education, Preview | Not targeted |
| Java Edition | Not possible; this is a Bedrock add-on |

## Together with other add-ons

It should coexist with most. Watch out for add-ons that:

- replace the same biomes (mountains, forests, deserts, frozen plains, swamps). The first pack in the list usually wins;
- change the player's health or damage through scripts, because this add-on recalculates both;
- write constantly to the action bar, where the status line lives. You can hide ours in Settings;
- use the glyph page `E5` in a custom font.

## When Minecraft updates

Stable script versions keep working in later releases, so an update should not break the add-on. If one does: raise the versions in `tools/build.py` and `package.json`, then run `npm install`, `npm run check` and the tests.
