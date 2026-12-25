# Known limitations

## Not tested

This is the honest list. Development happened on a machine that cannot run the Minecraft app.

- **Nobody has looked at the add-on on a real screen yet.** The rules, the world, the menus' contents and the saves were tested inside real Minecraft servers. Models and textures were checked in an offline previewer and in part with Mojang's model renderer, and every file reference is verified. But how lighting, animation, particles, music volume and button sizes *feel* on a phone can only be judged on a phone.
- **Frame rate on phones was not measured.** The script load is known (about 0.2 ms per tick for four players). The drawing load is kept low by limits and by the Effects setting, not by measurement.
- **Realms and consoles** were not tried.
- **Long games.** Every realm, quest, boss and place was tested on its own. Nobody has played from the river to the last ending in one go.
- **Many players.** Four at once were tested, with simulated players.

## What Bedrock does not offer, and what is used instead

| Wanted | Why not | Instead |
|---|---|---|
| Free-form HUD with bars and icons | Scripts cannot draw on screen, and replacing the game's UI files is unsupported and breaks with updates | A status line above the hotbar, drawn with custom glyphs, plus titles and the locator bar |
| Custom menu windows with tabs and grids | Scripts can only open the game's own forms | Short pages with large icon buttons, and Back everywhere |
| Menus that update while open | Forms are fixed once shown | Pages reopen with new numbers after each action |
| Own keys or touch buttons for arts | Add-ons cannot add input buttons | Technique slips, the Dao Seal, and tap, jump or use as one shared answer |
| Free player flight on a sword | No stable API for controlled survival flight | A real sword entity you ride. The stick steers, jump climbs, sneak steps off. On slow connections it reacts a little late |
| New player animations tied to new bones | The player's skeleton belongs to the game | Animations on the standard bones, plus effect models around the player |
| Damage numbers above enemies | No floating text without an entity for each | Health of the enemy you are fighting in the status line, realm in the names of the strong, boss bars, sounds and flashes |
| True afterimages of your own skin | Scripts cannot read a skin | Silhouettes in the colour of the art |
| Regions in land you already explored | The game only places biomes in new chunks | Buildings appear anyway and count as part of their region. A new world is best |

## Design limits

- Quest markers use the game's locator bar. If yours is hidden, the status line still shows an arrow and the distance.
- At most 36 effect models exist at once. In big fights further decoration is skipped. Ground warnings are always drawn.
- Wild creatures of this add-on: up to 7 around each player and 40 in the world.
- Places are built the first time someone comes near. On a slow phone this can take a few seconds.
- Importing any behaviour pack turns off achievements for that world.
- The text is English only. All of it is in `scripts/data`, `scripts/ui` and `texts/en_US.lang`.
- A player's own sect belongs to the world it was founded in.
