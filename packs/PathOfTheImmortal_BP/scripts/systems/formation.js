// Formation arrays: a core, four flags five paces to each quarter, and spirit stones to pay for it.
import { world } from "@minecraft/server";
import { data, worldData, touchWorld } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { loop, players, V, guard, now, alive } from "../core/util.js";
import { particle, sound, model, beam, soundTo } from "../core/fx.js";
import { pay, purse } from "../core/inv.js";
import { onDensity } from "../world/regions.js";
import { guards, hit, foesNear, slow } from "./combat.js";
import { useBlock } from "./blocks.js";
import { friends } from "./techniques.js";
import { say, tip } from "./progress.js";

export const ARRAYS = {
  gather: { name: "Qi Gathering Array", el: "water", cost: 20, text: "Spiritual density +0.9 inside, for everyone.", min: 20 },
  guard: { name: "Black Tortoise Array", el: "yang", cost: 30, text: "You and your allies take 25% less harm inside. Wild creatures cannot appear nearby.", min: 20 },
  slay: { name: "Sword Tomb Array", el: "sword", cost: 45, text: "Every two seconds, blades rise under each foe inside.", min: 12 },
};
export const PACES = 5; const DIRS = [["north", 0, -PACES], ["east", PACES, 0], ["south", 0, PACES], ["west", -PACES, 0]];
const key = (dim, l) => `${dim.id}|${l.x}|${l.y}|${l.z}`; const list = () => worldData().arrays;
/** Which flags stand: a flag may be one block higher or lower than the core. */
export function flagsOf(b) { return DIRS.map(([n, x, z]) => { for (const dy of [0, 1, -1]) { try { if (b.dimension.getBlock({ x: b.location.x + Number(x), y: b.location.y + dy, z: b.location.z + Number(z) })?.typeId === "poti:formation_flag") return { n, ok: true, loc: { x: b.location.x + Number(x), y: b.location.y + dy, z: b.location.z + Number(z) } }; } catch { /* unloaded */ } } return { n, ok: false, loc: { x: b.location.x + Number(x), y: b.location.y, z: b.location.z + Number(z) } }; }); }
export const arrayAt = (dim, loc) => list().find((a) => a.k === key(dim, V.floor(loc)) && a.until > Date.now());
export const radiusOf = (a) => a.r;
/** Lights an array. Returns an explanation when something is missing. */
export function light(p, b, type) {
  const A = ARRAYS[type], st = stats(p); if (data(p).core.r < 1) return "An array needs a cultivator to breathe the first breath into it."; const miss = flagsOf(b).filter((f) => !f.ok); if (miss.length) { for (const m of miss) particle("rune_0", b.dimension, V.add(m.loc, { x: 0.5, y: 0.1, z: 0.5 }), { color: "fire", radius: 0.8 }); return `The array is missing its ${miss.map((m) => m.n).join(" and ")} flag${miss.length > 1 ? "s" : ""}. Each stands five paces from the core. (The places are glowing.)`; }
  if (purse(p) < A.cost) return `It asks for ${A.cost} spirit stones.`; const W = worldData(); if (W.arrays.length > 40) W.arrays = W.arrays.filter((a) => a.until > Date.now()); if (W.arrays.length > 40) return "The land already holds too many arrays."; pay(p, A.cost); const k = key(b.dimension, b.location); W.arrays = W.arrays.filter((a) => a.k !== k); const c = V.add(b.location, { x: 0.5, y: 0, z: 0.5 }); W.arrays.push({ k, d: b.dimension.id, x: c.x, y: c.y, z: c.z, t: type, o: p.id, on: p.name, until: Date.now() + A.min * 60000 * (1 + st.formation), r: 9 * (1 + st.formation * 0.5), pw: st.power }); touchWorld();
  for (const f of flagsOf(b)) { beam(b.dimension, V.add(b.location, { x: 0.5, y: 0.8, z: 0.5 }), V.add(f.loc, { x: 0.5, y: 0.8, z: 0.5 }), A.el); particle("rune_1", b.dimension, V.add(f.loc, { x: 0.5, y: 0.1, z: 0.5 }), { color: A.el, radius: 1 }); } model("ring", b.dimension, V.up(c, 0.1), { size: 4.5, life: 3, motion: "spin", speed: 2, color: A.el, must: true }); sound("temple_bell", b.dimension, c, 1.2, 0.7); sound("shield_on", b.dimension, c, 1); say(p, `§b${A.name}§7 wakes for ${Math.round(A.min * (1 + st.formation))} minutes. ${A.text}`); emit("formation", p, type); return "";
}
export function quench(b) { const W = worldData(), k = key(b.dimension, b.location); W.arrays = W.arrays.filter((a) => a.k !== k); touchWorld(); sound("shield_break", b.dimension, b.location, 0.7, 0.8); }
const near = (dimId, l) => list().filter((a) => a.d === dimId && a.until > Date.now() && V.flat(a, l) <= a.r && Math.abs(a.y - l.y) < 8);
const menuFns = []; /** The UI layer opens the array menu: fn(player, block) */ export const onCore = (fn) => menuFns.push(fn);
export const arraysNear = near;
export function startFormations() {
  useBlock.formation_core = (p, b) => { for (const f of menuFns) f(p, b); }; useBlock.formation_flag = (p) => tip(p, "§7It strains toward its core, five paces away.");
  onDensity((p, l) => (near(p.dimension.id, l).some((a) => a.t === "gather") ? { name: "Gathering array", add: 0.9 } : null)); guards.push((p, dmg) => { const c = data(p).rt.arrayGuard; return c && c > now() ? dmg * 0.75 : undefined; });
  let n = 0; loop("arrays", 20, () => { n++; const arr = list(); if (!arr.length) return; for (const a of arr) { if (a.until < Date.now()) continue; const who = players().filter((p) => p.dimension.id === a.d && V.dist(p.location, a) < 40); if (!who.length) continue; const dim = world.getDimension(a.d); const A = ARRAYS[a.t]; if (n % 3 === 0) { particle("zone_ring", dim, V.up(a, 0.1), { radius: a.r, time: 3, color: A.el }); let b; try { b = dim.getBlock(a); } catch { /* unloaded */ } if (b && b.typeId !== "poti:formation_core") { a.until = 0; touchWorld(); sound("shield_break", dim, a, 1, 0.7); continue; } }
    if (a.t === "guard") for (const p of who) if (V.flat(p.location, a) <= a.r && (p.id === a.o || friends(p, 60).some((q) => q.id === a.o))) data(p).rt.arrayGuard = now() + 30; if (a.t === "slay" && n % 2 === 0) { const o = players().find((p) => p.id === a.o) ?? null; if (!o || o.dimension.id !== a.d) continue; for (const e of foesNear(o, dim, a, a.r, 8)) { if (!alive(e)) continue; model("tombsword", dim, e.location, { size: 1.1, life: 0.7, motion: "rise", height: 1.6, speed: 5, color: "sword", yaw: Math.random() * 360 }); hit(o, e, 5, { el: "sword", dot: true, sure: true }); slow(e, 1, 0); } } } });
  if (list().length) { worldData().arrays = list().filter((a) => a.until > Date.now()); touchWorld(); }
}
void guard; void soundTo;
