// Shared helpers for in-engine tests. They run on a Bedrock Dedicated Server with the Beta APIs experiment, never in the shipped pack.
import { world, system, GameMode } from "@minecraft/server";
import { spawnSimulatedPlayer } from "@minecraft/server-gametest";
import { CONFIG } from "../core/config.js";
import { data } from "../core/store.js";
import { on } from "../core/bus.js";
CONFIG.debug = true;
export const log = (...a) => console.warn("[TEST] " + a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));
export const results = { pass: 0, fail: 0 };
export function check(name, cond, extra = "") { if (cond) { results.pass++; log("PASS", name, String(extra)); } else { results.fail++; log("FAIL", name, String(extra)); } return !!cond; }
export const sleep = (t) => system.waitTicks(t);
/** Flat obsidian arena high in the air so terrain never changes a result. */
export async function arena(x = 200, z = 200, r = 22, y = 200) {
  const dim = world.getDimension("overworld"); const tid = "t" + x + "_" + z; if (!world.tickingAreaManager.hasTickingArea(tid)) await world.tickingAreaManager.createTickingArea(tid, { dimension: dim, from: { x: x - r - 16, y: 0, z: z - r - 16 }, to: { x: x + r + 16, y: 0, z: z + r + 16 } });
  dim.runCommand(`fill ${x - r} ${y - 1} ${z - r} ${x + r} ${y - 1} ${z + r} minecraft:polished_andesite`); dim.runCommand(`fill ${x - r} ${y} ${z - r} ${x + r} ${y + 5} ${z + r} air`); return { dim, c: { x: x + 0.5, y, z: z + 0.5 } };
}
export async function bot(name, a, off = { x: 0, z: 0 }) { const p = spawnSimulatedPlayer({ dimension: a.dim, x: a.c.x + off.x, y: a.c.y, z: a.c.z + off.z }, name, GameMode.Survival); await sleep(10); p.teleport({ x: a.c.x + off.x, y: a.c.y, z: a.c.z + off.z }, { rotation: { x: 0, y: 0 } }); await sleep(5); return p; }
export function finish(name) { log(`DONE ${name}: ${results.pass} passed, ${results.fail} failed`); }
export const run = (name, fn) => world.afterEvents.worldLoad.subscribe(() => system.runTimeout(async () => { try { await fn(); } catch (e) { results.fail++; log("CRASH", String(e), e?.stack ?? ""); } finish(name); }, 40));
export { data, on, world, system };
