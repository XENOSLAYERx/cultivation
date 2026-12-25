// Every creature ability and bounty twist runs once; the spawner is watched in daylight and in a wild region.
import { arena, bot, check, sleep, run, log, data, on } from "./harness.js";
import { ABILITIES, spawnFoe, startEnemies } from "../systems/enemies.js";
import { kit } from "../systems/attacks.js";
import { CREATURE } from "../data/creatures.js";
import { system } from "@minecraft/server"; void startEnemies; void system;
run("enemies", async () => {
  const hurt = {}, seen = {}; on("hurt", (p, v) => { hurt[p.name] = (hurt[p.name] ?? 0) + v; }); const all = Object.entries(CREATURE).filter(([, c]) => c.type !== "boss" && !c.ally);
  for (let g = 0; g < all.length; g += 7) await Promise.all(all.slice(g, g + 7).map(async ([id, c], j) => { const i = g + j;
    const a = await arena(200 + j * 130, 900, 14); if (!i) { a.dim.runCommand("gamerule domobspawning false"); a.dim.runCommand("gamerule keepinventory true"); } const p = await bot("Prey" + i, a, { x: 0, z: 5 }), d = data(p); d.core.examined = true; d.core.root = "metal"; d.core.r = c.realm[0]; d.core.s = 5; d.rt.statDirty = true; const e = spawnFoe(id, a.dim, a.c, c.realm[0], 5, { variant: c.type === "beast" ? 1 : 0 }); await sleep(4); check(id + " spawns", e.isValid, e.nameTag.replace("\n", " | "));
    for (const n of c.abilities) { const h = p.getComponent("minecraft:health"); if (!h || h.currentValue <= 0) { p.respawn(); await sleep(4); } p.getComponent("minecraft:health").resetToMaxValue(); p.teleport({ x: a.c.x, y: a.c.y, z: a.c.z + 5 }); if (!e.isValid) { check(id + " still here for " + n, false); break; } e.tryTeleport(a.c); await sleep(3); hurt[p.name] = 0; try { await ABILITIES[n].run(kit(e), p, c); } catch (err) { check(id + "." + n, false, String(err) + err.stack); continue; } await sleep(48); seen[id + "." + n] = Math.round(hurt[p.name]); } if (e.isValid) e.remove(); p.disconnect();
  }));
  log("ABILITY DAMAGE", JSON.stringify(seen));
});
