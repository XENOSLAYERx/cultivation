// Path of the Immortal: entry point. Wires every system together; no game rules live here.
import { world, system } from "@minecraft/server";
import { startStore, data, touch, worldData } from "./core/store.js";
import { emit } from "./core/bus.js";
import { guard, isPlayer, later, report } from "./core/util.js";
import { registerComponents } from "./systems/blocks.js";
import { startCombat } from "./systems/combat.js";
import { startAnswers } from "./systems/answers.js";
import { startCultivation } from "./systems/cultivation.js";
import { startItems } from "./systems/items.js";
import { startLoot } from "./systems/loot.js";
import { startRegions } from "./world/regions.js";
import { startHud } from "./ui/hud.js";

registerComponents();
function start() {
  worldData(); startStore(); startCombat(); startAnswers(); startCultivation(); startItems(); startLoot(); startRegions(); startHud();
  world.afterEvents.entityHurt.subscribe(guard("hurt", (ev) => { const e = ev.hurtEntity; if (isPlayer(e) && ev.damage > 0.01) emit("hurt", e, ev.damage, ev.damageSource.damagingEntity); }));
  world.beforeEvents.playerLeave.subscribe((ev) => { const p = ev.player; try { emit("leave", p); } catch (e) { report("leave", e); } });
}
let started = false; const boot = () => { if (started) return; started = true; guard("start", start)(); };
world.afterEvents.worldLoad.subscribe(boot);
void system; void data; void touch; void later;
