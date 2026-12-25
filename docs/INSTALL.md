# Installing

You need Minecraft Bedrock **1.26.50 or newer**. There is one file, nothing else to download, and no experiment to switch on.

## Phone or tablet

1. Copy `PathOfTheImmortal.mcaddon` to the device (Downloads is fine).
2. Tap the file and open it with **Minecraft**. If the phone does not offer Minecraft, open it from a file manager, or choose *Share > Minecraft*.
3. Wait for the message that both packs were imported.
4. Choose **Create New World**. Under **Behavior Packs**, activate *Path of the Immortal [BP]*. The resource pack joins by itself; check that it is listed under **Resource Packs**.
5. Recommended: Survival, Easy or Normal difficulty, **Show Coordinates** on.
6. Create the world. The village is built near spawn within the first minute.

## Windows

Double-click the file. Then follow steps 3 to 6.

## Consoles

Consoles cannot open files. Upload the world from a phone or PC to a **Realm** and join from the console. This was not tested.

## Dedicated server

1. Rename the file to `.zip`, unpack it, and put `PathOfTheImmortal_BP` into `behavior_packs/` and `PathOfTheImmortal_RP` into `resource_packs/`.
2. In `worlds/<name>/world_behavior_packs.json`:
   ```json
   [{ "pack_id": "effc9004-f664-5ba7-ab95-2e9c9f72b872", "version": [1, 0, 0] }]
   ```
3. In `worlds/<name>/world_resource_packs.json`:
   ```json
   [{ "pack_id": "e2942966-a22a-5c96-b9ac-dc72d5bb0890", "version": [1, 0, 0] }]
   ```
4. Set `texturepack-required=true` in `server.properties`, so everyone gets the models and sounds.

## New world or old world?

**A new world is best.** The five overworld regions are real biomes, and Minecraft only places biomes in land that has never been visited. In an existing world everything still works, but the regions appear only in new chunks, and some places will stand in ordinary landscape. Make a copy of an old world first.

Buildings are placed in the world as you come near them. They pick natural ground away from the village, but in an old world one could land on something you built.

## Updating

Import the newer file; it replaces the old version. Progress is stored in the world, not in the pack, and new fields are filled in automatically.

## Removing

Deactivate both packs in the world settings. The custom blocks, items and creatures disappear; vanilla terrain stays. Cultivation progress stays stored in the world and returns if you activate the packs again.

## If something goes wrong

| Problem | Do this |
|---|---|
| "Missing dependency" or no textures | Activate the **resource** pack as well |
| Import failed or the packs look old | Delete both packs in *Settings > Storage*, restart Minecraft, import again |
| Nothing happens in the world | Check that the game is 1.26.50 or newer |
| Lost the Codex | Crouch and look straight up for three seconds, or type `/poti:codex` |
| Stuck or lost | *Codex > Settings > Return to safety*, or `/poti:home` |
| The phone struggles | *Codex > Settings > Change settings > Effects quality: Low* |

## Commands

| Command | Who | What it does |
|---|---|---|
| `/poti:codex` | everyone | Opens the Codex |
| `/poti:home` | everyone | Brings you to safety, once every five minutes |
| `/poti:realm <player> <0-13> [stage]` | operators, cheats on | Sets realm and stage |
| `/poti:insight <player> <amount>` | operators, cheats on | Gives insight |
| `/poti:reset <player> true` | operators, cheats on | Erases that player's whole path. Cannot be undone |

Server owners can tune cultivation speed, open PvP, creature numbers and more in `scripts/core/config.js`.
