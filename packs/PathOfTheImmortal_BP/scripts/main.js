// Path of the Immortal: entry point. Wires every system together; no game rules live here.
import { world, system } from "@minecraft/server";
import { startStore, data, touch, worldData } from "./core/store.js";
import { emit } from "./core/bus.js";
import { guard, isPlayer, later, ok, report } from "./core/util.js";
import { registerComponents } from "./systems/blocks.js";
import { startCombat } from "./systems/combat.js";
import { startAnswers } from "./systems/answers.js";
import { startCultivation } from "./systems/cultivation.js";
import { startItems } from "./systems/items.js";
import { startLoot } from "./systems/loot.js";
import { startEnemies } from "./systems/enemies.js";
import { startBosses } from "./systems/bosses.js";
import { startBeasts } from "./systems/beasts.js";
import { startFormations } from "./systems/formation.js";
import { startFlight } from "./systems/flight.js";
import { startDuels } from "./systems/duel.js";
import { startSocial } from "./systems/social.js";
import { startRegions } from "./world/regions.js";
import { startSites } from "./world/sites.js";
import { startQuests } from "./systems/quests.js";
import { startSects } from "./systems/sect.js";
import { startTrials } from "./systems/trials.js";
import { startVitals } from "./systems/vitals.js";
import { startCraftMenus } from "./ui/craft.js";
import { startTalk } from "./ui/talk.js";
import { startCodex } from "./ui/codex.js";
import { startHud } from "./ui/hud.js";
import "./systems/commands.js";

registerComponents();
function start() {
  worldData(); startStore(); startCombat(); startAnswers(); startCultivation(); startItems(); startLoot(); startEnemies(); startBosses(); startBeasts(); startFormations(); startFlight(); startDuels(); startSocial(); startRegions(); startQuests(); startSects(); startSites(); startTrials(); startVitals(); startCraftMenus(); startTalk(); startCodex(); startHud();
  world.afterEvents.entityHurt.subscribe(guard("hurt", (ev) => { const e = ev.hurtEntity; if (ok(e) && isPlayer(e) && ev.damage > 0.01) emit("hurt", e, ev.damage, ev.damageSource.damagingEntity); }));
  world.beforeEvents.playerLeave.subscribe((ev) => { const p = ev.player; try { emit("leave", p); } catch (e) { report("leave", e); } });
}
let started = false; const boot = () => { if (started) return; started = true; guard("start", start)(); };
world.afterEvents.worldLoad.subscribe(boot);
void system; void data; void touch; void later;
