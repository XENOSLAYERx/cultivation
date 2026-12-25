// Meditation, pulses, examination, breakthroughs and every tribulation, driven by simulated players.
import { CONFIG } from "../core/config.js";
import { PART } from "./part.js";
import { arena, bot, check, sleep, run, log, data, on } from "./harness.js";
import { startMeditation, stopMeditation, answer } from "../systems/cultivation.js";
import { examine } from "../systems/destiny.js";
import { breakthrough, requirements, successChance, canBreak } from "../systems/breakthrough.js";
import { runTribulation } from "../systems/tribulation.js";
import { learnTech, gainCp, breakBottleneck } from "../systems/progress.js";
import { give, count } from "../core/inv.js";
import { stats } from "../core/stats.js";
import { line } from "../ui/hud.js";
import { rootById } from "../data/destiny.js";
import { system } from "@minecraft/server";
const auto = (p, skill = 1) => system.runInterval(() => { try { const m = data(p).rt.med; if (m?.pulse && !m.pulse.done && m.pulse.t >= m.pulse.hit - 1 && Math.random() < skill) answer(p); } catch { /* gone */ } }, 1);
const PARTS = [
  async (a) => {
    const p = await bot("Novice", a), d = data(p); check("fresh save", d.core.r === 0 && !d.core.examined); examine(p, { x: a.c.x, y: a.c.y, z: a.c.z + 2 }); await sleep(240); check("examined", d.core.examined && !!rootById(d.core.root), d.core.root); check("method taught", d.core.method === "breath_of_dawn"); const root0 = d.core.root; examine(p, a.c); await sleep(10); check("examination happens once", d.core.root === root0);
    const why = startMeditation(p, false); check("meditation starts", why === "", why); auto(p); await sleep(10); log("hud", line(p).replace(/[\ue000-\uf8ff]/g, "#")); await sleep(500); check("pulses answered", d.core.pulses >= 2, d.core.pulses); check("cultivation grows", d.core.cp > 0 || d.core.s > 1, `${d.core.cp.toFixed(1)} s${d.core.s}`); const m0 = d.core.pulses; stopMeditation(p); await sleep(5); check("seat removed", a.dim.getEntities({ type: "poti:seat", location: p.location, maxDistance: 8 }).length === 0); void m0;
    gainCp(p, 500); check("cannot pass the realm by overflowing", d.core.r === 0 && d.core.s === 3); d.core.pulses = 6; await sleep(170); check("ready", canBreak(p) === "", canBreak(p)); const r = await breakthrough(p); check("entered Qi Gathering", d.core.r === 1 && r === "", `${r} r=${d.core.r}`); check("qi full", d.core.qi > 90, d.core.qi); log("hud", line(p).replace(/[\ue000-\uf8ff]/g, "#"));
  },
  async (a) => {
    const p = await bot("Founder", a), d = data(p); d.core.examined = true; d.core.root = "metal"; d.core.method = "breath_of_dawn"; d.core.methods = ["breath_of_dawn"]; d.core.r = 1; d.core.s = 1; ["golden_bell", "cloud_step", "iron_skin"].forEach((t) => learnTech(p, t)); check("missing needs reported", canBreak(p).startsWith("Not yet"), canBreak(p)); gainCp(p, 9999); check("bottleneck stops at 3", d.core.s === 3, d.core.s); check("bottleneck needs insight", breakBottleneck(p) !== ""); d.core.insight = 50; check("bottleneck passes", breakBottleneck(p) === "" && d.core.s === 4); gainCp(p, 9999); breakBottleneck(p); gainCp(p, 9999); check("peak", d.core.s === 9); give(p, "foundation_pill_fine", 1); d.rt.density = 2; auto(p); log("chance", successChance(p)); let tries = 0; while (d.core.r === 1 && tries++ < 4) { d.rt.combatAt = -9999; d.rt.density = 2; d.core.cp = 1e6; p.getComponent("minecraft:health").resetToMaxValue(); d.core.inj = 0; const why = await breakthrough(p); log("try", tries, "->", d.core.r, why, d.core.pity); await sleep(4); } check("foundation laid", d.core.r === 2); check("pill consumed once", count(p, "foundation_pill_fine") === 0); check("needs listed", requirements(p).length >= 3);
  },
  async (a) => { await trib(a, ["lightning", "void"]); }, async (a) => { await trib(a, ["soul", "fire"]); }, async (a) => { await trib(a, ["heart_demon"]); },
];
async function trib(a, kinds) {
  for (const k of kinds) {
    const p = await bot("Trib_" + k, a), d = data(p); d.core.examined = true; d.core.root = "metal"; d.core.r = 3; d.core.s = 1; d.rt.statDirty = true; log(k, "hp", p.getComponent("minecraft:health").currentValue, "stats", stats(p).def);
    const lines = new Set(); const watch = system.runInterval(() => { try { const l = line(p).replace(/[\ue000-\uf8ff]/g, "#"); if (lines.size < 4) lines.add(l.slice(0, 60)); } catch { /* gone */ } }, 20); const t0 = system.currentTick; const won = await runTribulation(p, k, 1); system.clearRun(watch); log(k, "idle player:", won ? "endured" : "failed", "ticks", system.currentTick - t0, "hp", p.getComponent("minecraft:health").currentValue, [...lines]); check(k + " leaves an idle player alive", p.isValid && p.getComponent("minecraft:health").currentValue > 0); check(k + " cleans up", !d.rt.trib && a.dim.getEntities({ type: "poti:heart_demon" }).length === 0); if (k !== "heart_demon") check(k + " punishes standing still", !won || p.getComponent("minecraft:health").currentValue < 20); p.disconnect(); await sleep(5);
  }
}
CONFIG.spawnCapWorld = 0;
run("ritual", async () => { const a = await arena(); a.dim.runCommand("gamerule domobspawning false"); a.dim.runCommand("time set day"); on("breakFail", () => log("break failed")); await PARTS[PART](a); });
