// The slow things: Qi seeping back, wounds closing, deviation settling, a stronger body holding more life. Also what happens when someone arrives.
import { world, system } from "@minecraft/server";
import { data, touch, save } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit, on } from "../core/bus.js";
import { loop, players, now, ok, alive, hpOf, effect, guard, later, V, isPlayer } from "../core/util.js";
import { particle, soundTo, actionTitle } from "../core/fx.js";
import { give, count, bag, bare } from "../core/inv.js";
import { SITES } from "../data/sites.js";
import { REALMS } from "../data/realms.js";
import { heal } from "./combat.js";
import { say, tip, gainQi, nameplate, losePart, addInjury } from "./progress.js";
import { locate, place, arrival, isBuilt } from "../world/sites.js";

function beat(p, n) {
  if (!alive(p)) return; const d = data(p), c = d.core, st = stats(p), rt = d.rt, fight = now() - rt.combatAt < 100; if (!rt.trib) gainQi(p, st.qiMax * (fight ? 0.016 : 0.028) * Math.max(0.2, 1 + st.qiRegen)); const rest = !fight && c.r && c.inj < 60 ? hpOf(p).max * 0.005 : 0; if (st.regen > 0 || rest) heal(p, (st.regen + rest) * 0.5);
  if (n % 10 === 0) { if (c.inj > 0) { c.inj = Math.max(0, c.inj - 0.5 * (1 + st.injuryHeal)); d.dirty.add("core"); rt.statDirty = true; } if (c.dev > 0 && !rt.med && !fight) { c.dev = Math.max(0, c.dev - 0.35); d.dirty.add("core"); } }
  // Vitality is a vanilla effect, renewed quietly; it is lifted and laid down again only when its strength changes.
  const want = st.hpBonus / 4 - 1, e = p.getEffect("health_boost"), amp = e?.amplifier ?? -1, left = e?.duration ?? 0; if (amp >= 0 && amp !== want && (want >= 0 || left > 1200)) p.removeEffect("health_boost"); if (want >= 0 && (amp !== want || left < 1200)) p.addEffect("health_boost", 24000, { amplifier: want, showParticles: false });
  if (st.speed >= 1) effect(p, "speed", 50, Math.min(2, st.speed) - 1); if (st.sense && n % 12 === 0) shimmer(p);
}
/** The Wandering Star Compass: hidden places shimmer from afar. */
function shimmer(p) { if (p.dimension.id !== "minecraft:overworld") return; let best, bd = 420; for (const s of SITES) { if (s.kind !== "hidden" || data(p).log.sites[s.id] || s.dim !== p.dimension.id) continue; const g = locate(s.id); if (!g) continue; const x = V.flat(g.loc, p.location); if (x < bd) { bd = x; best = g.loc; } } if (!best || bd < 20) return; const dir = V.norm(V.flat ? { x: best.x - p.location.x, y: 0, z: best.z - p.location.z } : best); const l = V.add(p.location, V.mul(dir, Math.min(18, bd))); particle("treasure", p.dimension, V.up(l, 1.5), { color: "light", radius: 1, only: p }); tip(p, `§b§oSomething unvisited shimmers, some ${Math.round(bd / 10) * 10} paces that way.`, 3); }

const FIRST = `§7You wake on a riverbank with mud in your ears and a letter in your fist.\n\n§fUse the §eCodex§f to open every menu.\n§fFollow the §egolden star§f on the bar at the top of the screen to Clearwater Village.`;
async function arrive(p) {
  if (!ok(p)) return; const d = data(p); if (!d.set.kit) { d.set.kit = true; touch(p, "set"); if (!count(p, "codex")) give(p, "codex", 1); give(p, "minecraft:bread", 5); actionTitle(p, "§fPath of the Immortal", "§7every river starts as rain", 14, 80, 26); soundTo(p, "temple_bell", 0.8); say(p, FIRST); } nameplate(p); d.rt.statDirty = true; emit("join", p); save(p); welcome(p);
}
/** A one-line reminder of where the last session ended. */
function welcome(p) { const c = data(p).core; if (c.examined) say(p, `§7Welcome back, ${REALMS[c.r].color}${c.title ?? REALMS[c.r].name}§7. ${c.dev >= 50 ? "§dYour Qi is unsettled; meditate calmly for a while." : c.inj >= 30 ? "§cYou are still injured. Rest, or see Ning Xiaocao." : ""}`); }
/** Death asks for a little of the present stage, never more; allies' rings and trials do not count as death at all. */
function fallen(p) { const d = data(p); d.log.deaths++; touch(p, "log"); const lost = losePart(p, 0.12); d.core.qi = 0; if (d.core.r > 0) addInjury(p, 6); later(40, () => { if (ok(p) && lost >= 1) say(p, `§7You fall. §c-${Math.round(lost)} cultivation§7 from your present stage. Your realm is untouched.`); }); }
export function startVitals() {
  on("playerDied", (p) => fallen(p));
  let n = 0; loop("vitals", 20, () => { n++; for (const p of players()) guard("vitals", beat)(p, n); });
  world.afterEvents.playerSpawn.subscribe(guard("spawn", (ev) => { const p = ev.player; data(p).rt.statDirty = true; if (ev.initialSpawn) later(20, () => { arrive(p).catch((e) => console.warn("[PotI] arrival: " + e)); }); else later(10, () => { if (ok(p)) { nameplate(p); data(p).core.qi = Math.max(data(p).core.qi, stats(p).qiMax * 0.4); } }); }));
  // The first village is where the story starts, so a new world starts there too.
  on("villageReady", () => { const o = place("clearwater"); if (!o) return; const a = arrival("clearwater"); if (a) try { world.setDefaultSpawnLocation({ x: Math.floor(a.x), y: Math.floor(a.y), z: Math.floor(a.z) }); } catch { /* the world keeps its own spawn */ } for (const p of players()) if (!data(p).core.examined) say(p, "§6Smoke rises nearby. §7Clearwater Village is awake; follow the golden star."); });
}
void system; void bag; void bare; void isBuilt; void isPlayer;
