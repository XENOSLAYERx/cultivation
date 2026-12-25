// Knows where everyone is: region, spiritual density, ambience, music and the weight of places above one's realm.
import { world } from "@minecraft/server";
import { data, touch } from "../core/store.js";
import { stats, buff, unbuff } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { loop, players, V, now, clamp, chance } from "../core/util.js";
import { particle, actionTitle, soundTo } from "../core/fx.js";
import { REGIONS, REGION, REGION_BY_BIOME, TRIAL_DIM } from "../data/regions.js";
import { REALMS } from "../data/realms.js";
import { say, gainInsight } from "../systems/progress.js";

/** @type {(dim: any, loc: any) => any} */ let override = () => undefined; /** Built sites keep the nature of their region even where an older world has another biome. */ export const setRegionOverride = (fn) => { override = fn; };
export function regionAt(dim, loc) {
  if (dim.id === "minecraft:overworld") { const o = override(dim, loc); if (o) return o; }
  if (dim.id === "minecraft:overworld") { let b; try { b = dim.getBiome(loc)?.id; } catch { return undefined; } return REGION_BY_BIOME[b] ?? REGION.mortal; }
  return REGIONS.find((r) => r.dim === dim.id && r.id !== "mortal");
}
const boosts = []; /** Other systems (formations, sites) add density: fn(player, location) => {add, mul} */ export const onDensity = (fn) => boosts.push(fn);
const NODES = ["poti:spirit_vein", "poti:spirit_crystal_cluster", "poti:immortal_jade_block"];
/** Spiritual density: region, altitude, veins underfoot, incense, formations, the hour of the day. */
export function densityAt(p) {
  const d = data(p), dim = p.dimension, l = p.location, R = d.rt.region; let v = R?.density ?? (dim.id === TRIAL_DIM ? 1.5 : 0.7); const why = [[R?.name ?? "This place", v]];
  if (R?.id === "azure" && l.y > 100) { const k = Math.min(0.5, (l.y - 100) / 120); v += k; why.push(["High peaks", k]); }
  try { const lo = V.floor({ x: l.x - 4, y: Math.max(dim.heightRange.min, l.y - 3), z: l.z - 4 }), hi = V.floor({ x: l.x + 4, y: l.y + 2, z: l.z + 4 }); let n = 0, inc = 0; for (let x = lo.x; x <= hi.x; x += 1) for (let z = lo.z; z <= hi.z; z += 1) for (let y = lo.y; y <= hi.y; y++) { const b = dim.getBlock({ x, y, z }); if (!b || b.isAir) continue; const id = b.typeId; if (id.startsWith("poti:")) { if (NODES.includes(id)) n++; else if (id === "poti:incense_burner") inc++; } } const k = Math.min(0.9, n * 0.12); if (k) { v += k; why.push(["Spirit vein", k]); } if (inc) { v += 0.15; why.push(["Incense", 0.15]); } } catch { /* unloaded */ }
  let mul = 1; for (const fn of boosts) { const r = fn(p, l); if (!r) continue; if (r.add) { v += r.add; why.push([r.name, r.add]); } if (r.mul) { mul *= r.mul; why.push([r.name, r.mul, true]); } } if (R && d.core.r < R.realm) { const k = 1 / (1 + (R.realm - d.core.r) * 0.8); mul *= k; why.push(["Beyond your realm", k, true]); }
  v = Math.round(v * mul * 100) / 100; d.rt.density = v; d.rt.densityWhy = why; if (v > d.core.bestDensity) { d.core.bestDensity = v; touch(p, "core"); } return v;
}
export const densityName = (v) => (v >= 5 ? "§6Primordial" : v >= 3.2 ? "§eHeavenly" : v >= 2.2 ? "§dAbundant" : v >= 1.5 ? "§bRich" : v >= 1 ? "§aGentle" : "§7Thin");

const AMBIENT = { azure: [["ambient_petal", [0.95, 0.72, 0.85]], ["ambient_mote", [0.6, 0.9, 1]]], beast: [["ambient_leaf", [0.45, 0.8, 0.35]], ["ambient_mote", [0.7, 1, 0.5]]], crimson: [["ambient_ember", [1, 0.5, 0.2]], ["ambient_ash", [0.75, 0.45, 0.35]]], frozen: [["ambient_snow", [0.85, 0.95, 1]]], battlefield: [["ambient_ash", [0.35, 0.33, 0.4]], ["ambient_mote", [0.5, 0.45, 0.9]]], abyss: [["ambient_spore", [0.6, 0.35, 1]], ["ambient_mote", [0.45, 0.3, 0.9]]], heaven: [["ambient_mote", [1, 0.95, 0.7]], ["ambient_petal", [1, 0.95, 0.85]]], immortal: [["ambient_petal", [0.98, 0.65, 0.6]], ["ambient_ember", [1, 0.8, 0.4]]] };
const TRACK = { azure: "wild", beast: "wild", crimson: "dread", frozen: "dread", battlefield: "dread", abyss: "dread", heaven: "heaven", immortal: "heaven" };
/** @type {(p: any) => string | undefined} */ let placeTrack = () => undefined; export const setPlaceTrack = (fn) => { placeTrack = fn; };
export function music(p, track) { const rt = data(p).rt; if (rt.track === track) return; rt.track = track; try { if (!track || !data(p).set.music) p.stopMusic(); else p.playMusic("poti.music." + track, { loop: true, fade: 2, volume: 0.55 }); } catch { /* gone */ } }
function weigh(p, d, R) {
  const gap = R ? R.realm - d.core.r : 0; if (gap > 0 && !d.rt.trib && !d.rt.session) { const k = Math.min(4, gap); buff(p, "pressure", 6, { allDmg: -0.1 * k, def: -0.08 * k, qiRegen: -0.15 * k, speed: 0 }); if (!d.rt.fogged) { d.rt.fogged = true; p.fogSettings.push("poti:mood_pressure", "poti_pressure"); } if ((d.rt.warnAt ?? -9999) + 2400 < now()) { d.rt.warnAt = now(); say(p, `§c§oThe Qi here weighs on you like deep water. §7Recommended realm: ${REALMS[R.realm].color}${REALMS[R.realm].name}`); } }
  else { if (d.rt.buffs.pressure) unbuff(p, "pressure"); if (d.rt.fogged) { d.rt.fogged = false; p.fogSettings.remove("poti_pressure"); } }
}
export function startRegions() {
  let k = 0; loop("regions", 10, () => { const list = players(); if (!list.length) return; k++; for (const [i, p] of list.entries()) { if ((k + i) % 4) continue; const d = data(p), R = regionAt(p.dimension, p.location); d.rt.region = R; const old = d.rt.regionSaid; densityAt(p); weigh(p, d, R);
    const t = d.rt.battle && d.rt.battle > now() ? "battle" : d.rt.session?.track ?? placeTrack(p) ?? TRACK[R?.id]; music(p, t);
    if (R && AMBIENT[R.id]) { const [n, c] = AMBIENT[R.id][Math.floor(k / 4) % AMBIENT[R.id].length]; particle(n, p.dimension, p.location, { color: c, only: p }); }
    if (R && R.id !== old) { if (d.rt.regionAt && now() - d.rt.regionAt < 100) continue; d.rt.regionAt = now(); d.rt.regionSaid = R.id; const first = !d.log.regions[R.id]; if (first) { d.log.regions[R.id] = 1; touch(p, "log"); if (R.id !== "mortal") { actionTitle(p, `${R.color}${R.name}`, `§7${R.text.split(". ")[0]}.`, 14, 70, 26); soundTo(p, "gong", 0.8, 0.9); gainInsight(p, 4 + R.realm * 2); } } else if (old || R.id !== "mortal") actionTitle(p, "", `${R.color}${R.name}`, 8, 30, 16); emit("region", p, R.id, first); } } });
}
export const recommended = (R) => `${REALMS[R.realm].color}${REALMS[R.realm].name}§r`;
void clamp; void stats; void world; void chance;
