// Sword flight. A real, rideable blade: the stick steers, jump climbs, sneak steps off.
import { world, system } from "@minecraft/server";
import { data } from "../core/store.js";
import { stats } from "../core/stats.js";
import { on } from "../core/bus.js";
import { loop, players, V, ok, now, effect, alive } from "../core/util.js";
import { particle, sound, animate, stopAnim, soundTo } from "../core/fx.js";
import { WEAPON } from "../data/items.js";
import { bag, bare } from "../core/inv.js";
import { gainQi, tip } from "./progress.js";

export const flying = (p) => ok(data(p).rt.ride);
export function canFly(p) { const d = data(p); if (d.core.r < 2) return "The sword will not carry you before Foundation Establishment."; if (d.rt.trib || d.rt.duel || d.rt.session || d.rt.med || d.rt.busy) return "Not now."; const c = bag(p); let sword = false; for (let i = 0; i < c.size; i++) { const s = c.getItem(i); if (s && (WEAPON[bare(s.typeId)]?.type === "sword" || s.typeId.endsWith("_sword"))) { sword = true; break; } } if (!sword) return "You need a sword to stand on."; if (d.core.qi < stats(p).qiMax * 0.1) return "Not enough Qi to lift a sword."; if (p.isInWater) return "Not from the water."; return ""; }
export function takeOff(p) {
  const why = canFly(p); if (why) return why; if (flying(p)) { land(p); return ""; } const d = data(p); let e; const l = V.up(p.location, 0.25); try { e = p.dimension.spawnEntity("poti:flying_sword", l); } catch { return "There is no room."; } if (d.core.r >= 8) e.triggerEvent("poti:divine"); else if (d.core.r >= 5) e.triggerEvent("poti:swift"); e.setRotation({ x: 0, y: p.getRotation().y }); if (!e.getComponent("minecraft:rideable").addRider(p)) { e.remove(); return "Your footing slips."; } d.rt.ride = e; d.rt.rideAt = now(); animate(p, "swordride", { blendOutTime: 0.3 }); sound("sword_draw", p.dimension, l, 0.8, 1.2); particle("ring_wave", p.dimension, l, { radius: 2, time: 0.4, color: "sword" }); tip(p, "§fJump §7to rise, look where you wish to go, §fsneak §7to step off.", 5); return "";
}
export function land(p, quiet = false) { const rt = data(p).rt, e = rt.ride; rt.ride = null; if (ok(e)) e.remove(); if (!ok(p)) return; stopAnim(p); effect(p, "slow_falling", 120); if (!quiet) soundTo(p, "wind_gust", 0.5, 1.3); }
export function startFlight() {
  let k = 0; loop("flight", 4, () => { k++; for (const p of players()) { const rt = data(p).rt, e = rt.ride; if (!e) continue; if (!ok(e) || !alive(p)) { land(p, true); continue; } if (now() - rt.rideAt > 8 && !e.getComponent("minecraft:rideable").getRiders().some((r) => r.id === p.id)) { land(p); continue; } const v = e.getVelocity(), sp = Math.hypot(v.x, v.z); if (sp > 0.12 && k % 2) particle("line", p.dimension, V.up(e.location, 0.2), { color: "sword", dir: V.norm({ x: -v.x, y: 0, z: -v.z }), len: Math.min(3, sp * 4) }); if (k % 5 === 0) { const d = data(p), st = stats(p); const cost = st.qiMax * (d.core.r >= 8 ? 0.004 : d.core.r >= 5 ? 0.008 : 0.014); gainQi(p, -cost); if (d.core.qi <= 1) { tip(p, "§7Your Qi runs dry; the sword sinks."); land(p); continue; } if (p.location.y > p.dimension.heightRange.max + 30) e.applyImpulse?.({ x: 0, y: -0.3, z: 0 }); } if (k % 15 === 0) animate(p, "swordride", { blendOutTime: 0.3 }); } });
  on("leave", (p) => { const e = data(p).rt.ride; if (ok(e)) { const id = e.id; system.run(() => world.getEntity(id)?.remove()); } }); on("hurt", (p, dmg) => { if (data(p).rt.ride && dmg >= 4) { tip(p, "§cThe blow knocks you from your sword!"); land(p); } });
}
