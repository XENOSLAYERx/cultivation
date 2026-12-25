// Script time per second of play: four players in the village, then wandering through the wild, then in a fight.
import { world, system, sleep, log, run, bot, data, check } from "./harness.js";
import { CONFIG } from "../core/config.js";
import { COST, hpOf } from "../core/util.js";
import { isBuilt, arrival } from "../world/sites.js";
import { learnMethod } from "../systems/progress.js";
import { touch } from "../core/store.js";
import { summonBoss } from "../systems/bosses.js";
import { cast } from "../systems/techniques.js";
CONFIG.debug = true; const over = () => world.getDimension("overworld");
async function measure(name, ticks) { for (const k in COST) delete COST[k]; const t0 = Date.now(), k0 = system.currentTick; await sleep(ticks); const n = system.currentTick - k0; const rows = Object.entries(COST).sort((a, b) => b[1].ms - a[1].ms); const sum = rows.reduce((s, r) => s + r[1].ms, 0); log("PERF", name, `${(sum / n).toFixed(3)} ms per tick, tick rate ${((n * 1000) / (Date.now() - t0)).toFixed(1)}/s, worst loop ${Math.max(...rows.map((r) => r[1].max))} ms |`, rows.slice(0, 7).map(([k, c]) => `${k} ${(c.ms / n).toFixed(3)} (max ${c.max})`).join(", ")); return sum / n; }
run("perf", async () => {
  let t = 0; while (!isBuilt("clearwater") && t < 900) { await sleep(20); t += 20; } const c = arrival("clearwater"); const ps = []; for (let i = 0; i < 4; i++) { const p = await bot("P" + i, { dim: over(), c: { x: c.x + i * 3, y: c.y, z: c.z } }); const k = data(p).core; k.examined = true; k.root = "fire"; k.r = 6; k.s = 5; learnMethod(p, "breath_of_dawn", true); touch(p, "core"); ps.push(p); } await sleep(100);
  check("village is light", (await measure("village, 4 players", 200)) < 6); const start = ps.map((p) => ({ ...p.location })); let k = 0; const walk = system.runInterval(() => { k++; for (const [i, p] of ps.entries()) try { p.teleport({ x: start[i].x + (i % 2 ? 1 : -1) * k * 0.6, y: 170, z: start[i].z + (i < 2 ? 1 : -1) * k * 0.6 }); } catch { /* unloaded */ } }, 4); check("travel is light", (await measure("travelling, 4 players", 400)) < 8); system.clearRun(walk);
  for (const [i, p] of ps.entries()) p.teleport({ x: c.x + i * 3, y: c.y, z: c.z }); await sleep(40); const F = summonBoss("oathbreaker_general", over(), c, ps[0]); const fight = system.runInterval(() => { for (const p of ps) { hpOf(p).set(hpOf(p).max); data(p).core.qi = 1e5; for (const id of ["flowing_cloud_cuts", "crimson_lotus_flame", "iron_fist_barrage"]) { data(p).tech.known[id] = 1; if (cast(p, id)) break; } } }, 10); check("a boss fight is light", (await measure("boss fight, 4 players", 300)) < 10); system.clearRun(fight); void F;
});
