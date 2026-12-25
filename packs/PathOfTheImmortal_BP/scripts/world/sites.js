// Places: where they are, when they are built, who stands in them, and what their blocks do.
import { world, system, BlockVolume, LocationWaypoint, WaypointTexture } from "@minecraft/server";
import { data, touch, worldData, touchWorld, saveWorld } from "../core/store.js";
import { CONFIG } from "../core/config.js";
import { emit, on } from "../core/bus.js";
import { V, players, ok, loop, wait, hash, hashInt, dayCount, now, later, report, clamp, effect, randInt, pick, guard } from "../core/util.js";
import { actionTitle, soundTo, sound, particle, ring, fade, model } from "../core/fx.js";
import { SITES, SITE, GATES, ISLES, WAYSIDES, WAYSIDE, FIRST_LOOT } from "../data/sites.js";
import { STRUCTURES } from "../data/structures.js";
import { REGIONS, REGION } from "../data/regions.js";
import { REALMS } from "../data/realms.js";
import { BOSS } from "../data/creatures.js";
import { NPCS, NPC } from "../data/npcs.js";
import { SKINS } from "../data/skins.js";
import { SECT } from "../data/sects.js";
import { bare } from "../core/inv.js";
import { say, tip, gainInsight } from "../systems/progress.js";
import { onQuiet, spawnFoe } from "../systems/enemies.js";
import { onDensity, setPlaceTrack, setRegionOverride } from "./regions.js";
import { openCoffer } from "../systems/loot.js";

const over = () => world.getDimension("minecraft:overworld"); const sites = () => worldData().sites; const cells = () => worldData().cells;
/** Where a site stands: { x, y, z } is the north-west corner's floor level; undefined before it has been planned. */
export const place = (id) => sites()[id];
export const isBuilt = (id) => !!sites()[id]?.b;
/** World position of a mark inside a site or wayside. */
const markAt = (o, struct, m) => { const s = STRUCTURES[struct].size; void s; return { x: o.x + m[2], y: o.y + m[3], z: o.z + m[4], yaw: m[5] }; };
export function marksOf(id, kind) { const s = SITE[id], o = sites()[id]; return o ? STRUCTURES[s.struct].marks.filter((m) => m[0] === kind).map((m) => ({ id: m[1], ...markAt(o, s.struct, m) })) : []; }
export const centerOf = (id) => { const o = sites()[id], z = STRUCTURES[SITE[id].struct].size; return o && { x: o.x + z[0] / 2, y: o.y + 1, z: o.z + z[2] / 2 }; };
export function arrival(id) { const a = marksOf(id, "arrive")[0]; return a ?? centerOf(id); }

// ---------------------------------------------------------------- planning: one pass over the seed, a few milliseconds at a time
const far = (x, z, min) => Object.entries(sites()).every(([id, o]) => { if (SITE[id].dim !== "minecraft:overworld") return true; const s = STRUCTURES[SITE[id].struct].size; return Math.hypot(o.x + s[0] / 2 - x, o.z + s[2] / 2 - z) >= min; });
let planning = false;
export async function planSites() {
  if (planning) return; planning = true; const S = sites(), dim = over(); try {
    for (const s of SITES) if (s.pos && !S[s.id]) { const z = STRUCTURES[s.struct].size; S[s.id] = { x: s.pos[0] - Math.floor(z[0] / 2), y: s.pos[1], z: s.pos[2] - Math.floor(z[2] / 2), b: 0 }; }
    const spawn = world.getDefaultSpawnLocation(); const seed = hash(spawn.x, spawn.z, 77); const put = (id, x, z) => { const q = STRUCTURES[SITE[id].struct].size; S[id] = { x: Math.round(x - q[0] / 2), y: 0, z: Math.round(z - q[2] / 2), b: 0 }; touchWorld(); };
    const centre = {}; for (const R of REGIONS) { if (!R.biome) continue; for (const [dx, dz] of [[0, 0], [700, 0], [-700, 0], [0, 700], [0, -700]]) { let l; try { l = dim.calculateClosestBiomeFromSeed({ x: spawn.x + dx, y: 90, z: spawn.z + dz }, R.biome); } catch { l = undefined; } await wait(1); if (l) { centre[R.id] = l; break; } } }
    for (const s of SITES) {
      if (s.pos || S[s.id]) continue; const R = REGION[s.region];
      if (s.at) { const [lo, hi] = s.at === "spawn" ? CONFIG.villageDistance : [260, 420]; const a0 = hashInt(360, seed, s.at.length); for (let i = 0; i < 24; i++) { const a = a0 + i * 47, r = lo + (hi - lo) * ((i % 5) / 5); const x = spawn.x + Math.cos(a) * r, z = spawn.z + Math.sin(a) * r; if (far(x, z, 150) || i === 23) { put(s.id, x, z); break; } } continue; }
      const c = centre[s.region]; let done = false; if (c) for (let i = 0; i < 40 && !done; i++) { const r = 40 + i * 34, a = (hashInt(628, seed, R.realm, i)) / 100; const probe = { x: c.x + Math.cos(a) * r, y: 90, z: c.z + Math.sin(a) * r }; if ((R.id !== "mortal" && Math.hypot(probe.x - S.clearwater.x - 32, probe.z - S.clearwater.z - 32) < CONFIG.cradleRadius + 50) || !far(probe.x, probe.z, 140)) continue; let l; try { l = dim.calculateClosestBiomeFromSeed(probe, R.biome); } catch { l = undefined; } if (i % 2) await wait(1); if (l && Math.hypot(l.x - probe.x, l.z - probe.z) < 70 && far(l.x, l.z, 140)) { put(s.id, l.x + (l.x - probe.x) * 0.5, l.z + (l.z - probe.z) * 0.5); done = true; } }
      if (!done) { const a = (hashInt(628, seed, s.id.length, R.realm)) / 100; for (let i = 0; i < 30; i++) { const r = 700 + R.realm * 260 + i * 60, b = a + i * 0.7; const x = spawn.x + Math.cos(b) * r, z = spawn.z + Math.sin(b) * r; if (far(x, z, 140)) { put(s.id, x, z); break; } } } await wait(1);
    } touchWorld(); saveWorld(); } catch (e) { report("plan sites", e); } finally { planning = false; }
}

// ---------------------------------------------------------------- building
const MADE = /plank|brick|glass|door|_bed|chest|furnace|torch|concrete|wool|crafting|farmland|fence|carpet|rail|slab|stairs|terracotta_|lantern/; const SOFT = /leaves|log|wood$|grass$|tall_|fern|flower|vine|bamboo|snow_layer|mushroom|cactus|bush|sapling|web|poppy|dandelion|tulip|daisy|rose|lilac|peony|cluster|herb_|sugar|kelp|carpet|pumpkin|melon|litter|petals|azalea|^minecraft:air/;
/** Ground height under trees and plants; water surfaces count as ground but are reported. */
function terrain(dim, x, z) { let b = dim.getTopmostBlock({ x, z }); if (!b) return undefined; const top = b.location.y; let made = false; for (let i = 0; i < 40 && b; i++) { const id = b.typeId; if (!id.startsWith("poti:") && MADE.test(id) && !id.includes("leaves")) made = true; if (b.isLiquid) return { y: b.location.y, top, wet: true, made, id }; if (!b.isAir && !SOFT.test(bare(id).replace("minecraft:", "")) && !SOFT.test(id)) return { y: b.location.y, top, wet: false, made, id }; b = b.below(); } return b ? { y: b.location.y, top, wet: false, made, id: b.typeId } : undefined; }
const areas = new Set();
export async function withArea(name, dim, from, to, fn) {
  const M = world.tickingAreaManager, id = "poti:" + name, o = { dimension: dim, from: { x: from.x, y: 0, z: from.z }, to: { x: to.x, y: 0, z: to.z } }; const drop = () => { try { if (M.hasTickingArea(id)) M.removeTickingArea(id); } catch { /* already gone */ } areas.delete(id); };
  const spots = []; for (let x = from.x; ; x = Math.min(to.x, x + 16)) { for (let z = from.z; ; z = Math.min(to.z, z + 16)) { spots.push({ x, y: 64, z }); if (z >= to.z) break; } if (x >= to.x) break; } const ready = () => spots.every((l) => dim.isChunkLoaded(l));
  // The promise of createTickingArea can stay pending when areas come and go in the same second, so readiness is read from the chunks themselves.
  let up = false; for (let i = 0; i < 12 && !up; i++) { try { drop(); await wait(2); M.createTickingArea(id, o).catch(() => {}); areas.add(id); } catch (e) { if (i === 11) throw e; await wait(20); continue; } for (let k = 0; k < 60 && !up; k++) { await wait(5); up = ready(); } }
  try { if (!up) throw new Error("the land did not load: " + name); return await fn(); } finally { drop(); }
}
/** Signed distance to the pad's rounded outline: negative inside. */
function edge(x, z, w, d, r) { const dx = Math.max(r - x, x - (w - 1 - r)), dz = Math.max(r - z, z - (d - 1 - r)); const o = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0); return o - r; }
/** Clears the air, sets a structure on its pad and melts the edges into the surrounding land. */
async function settle(dim, struct, X, Y, Z, maxTop) {
  const [w, , d, g, r] = STRUCTURES[struct].size; const top = Math.min(dim.heightRange.max - 1, maxTop + 2); let n = 0;
  for (let z = 0; z < d; z++) { let a = 0; while (a < w && edge(a, z, w, d, r) > 0.4) a++; const b = w - 1 - a; if (top > Y + 1 && b >= a) { dim.fillBlocks(new BlockVolume({ x: X + a, y: Y + 1, z: Z + z }, { x: X + b, y: top, z: Z + z }), "minecraft:air", { ignoreChunkBoundErrors: true }); if (++n % 6 === 0) await wait(1); } }
  world.structureManager.place("poti:" + struct, dim, { x: X, y: Y - g, z: Z }, { includeEntities: false }); await wait(1);
  const B = 7; for (let x = -B; x < w + B; x++) for (let z = -B; z < d + B; z++) { const e = edge(x, z, w, d, r); if (e <= 0.4 ? e < -3 : e > B) continue; const px = X + x, pz = Z + z;
    if (e <= 0.4) { let y = Y - g - 1; for (let k = 0; k < 28; k++, y--) { const b = dim.getBlock({ x: px, y, z: pz }); if (!b || (!b.isAir && !b.isLiquid && !SOFT.test(b.typeId))) break; b.setType(k > 3 ? "minecraft:stone" : dim.getBlock({ x: px, y: Y - g, z: pz })?.typeId ?? "minecraft:stone"); } }
    else { const t = terrain(dim, px, pz); if (!t || t.wet && Math.abs(t.y - Y) < 2) continue; const k = clamp((e - 0.4) / B, 0, 1), want = Math.round(Y + (t.y - Y) * k * k * (3 - 2 * k)); if (t.y > want) { for (let y = t.top; y > want; y--) dim.getBlock({ x: px, y, z: pz })?.setType("minecraft:air"); dim.getBlock({ x: px, y: want, z: pz })?.setType(t.id); } else if (t.y < want) { const sub = /grass|podzol|moss/.test(t.id) ? "minecraft:dirt" : t.wet ? "minecraft:gravel" : t.id; for (let y = t.y + 1; y < want; y++) dim.getBlock({ x: px, y, z: pz })?.setType(sub); dim.getBlock({ x: px, y: want, z: pz })?.setType(t.wet ? "minecraft:gravel" : t.id); } }
    if (++n % 26 === 0) await wait(1); }
}
/** Tries nearby spots and prefers level, dry, untouched ground. */
async function survey(dim, X, Z, w, d, reach, high) {
  const step = 8, H = new Map(); let n = 0; for (let x = -reach; x <= w + reach; x += step) for (let z = -reach; z <= d + reach; z += step) { let t; try { t = terrain(dim, X + x, Z + z); } catch { t = undefined; } H.set(x + "," + z, t); if (++n % 24 === 0) await wait(1); }
  let best = null; for (let ox = -reach; ox <= reach; ox += step) for (let oz = -reach; oz <= reach; oz += step) { const ys = []; let wet = 0, made = 0, top = 0, miss = 0; for (let x = 0; x <= w; x += step) for (let z = 0; z <= d; z += step) { const t = H.get(ox + x + "," + (oz + z)); if (!t) { miss++; continue; } ys.push(t.y); top = Math.max(top, t.top); if (t.wet) wet++; if (t.made) made++; } if (ys.length < 4) continue; ys.sort((a, b) => a - b); const mid = ys[Math.floor(ys.length * (high ? 0.7 : 0.5))]; const spread = ys[Math.floor(ys.length * 0.9)] - ys[Math.floor(ys.length * 0.1)]; const cost = spread * (high ? 0.7 : 1.4) + (wet / ys.length) * 34 + made * 40 + miss * 3 + Math.hypot(ox, oz) * 0.06 - (high ? mid * 0.35 : 0) + (mid < 62 ? 20 : 0); if (!best || cost < best.cost) best = { cost, X: X + ox, Z: Z + oz, y: mid, top, made }; }
  return best;
}
const working = new Set(); export const building = (id) => working.has(id);
/** Builds a planned site. Safe to call twice; the second call waits for the first. */
export async function buildSite(id) {
  const o = sites()[id], s = SITE[id]; if (!o) return false; while (working.has(id)) await wait(10); if (o.b) return true; working.add(id); const dim = world.getDimension(s.dim), [w, h, d, g] = STRUCTURES[s.struct].size;
  try { if (s.pos) { await withArea("site_" + id, dim, { x: o.x, z: o.z }, { x: o.x + w, z: o.z + d }, async () => { world.structureManager.place("poti:" + s.struct, dim, { x: o.x, y: o.y - g, z: o.z }, { includeEntities: false }); await wait(2); }); o.b = 1; touchWorld(); saveWorld(); if (s.from) later(20, () => bridge(s)); }
    else { const reach = 24; await withArea("site_" + id, dim, { x: o.x - reach - 8, z: o.z - reach - 8 }, { x: o.x + w + reach + 8, z: o.z + d + reach + 8 }, async () => { const b = await survey(dim, o.x, o.z, w, d, reach, s.high); if (!b) throw new Error("no ground under " + id); const y = clamp(b.y, 58, dim.heightRange.max - h - 4); await settle(dim, s.struct, b.X, y, b.Z, b.top); Object.assign(o, { x: b.X, y, z: b.Z, b: 1 }); touchWorld(); saveWorld(); }); }
    if (id === "clearwater") emit("villageReady"); emit("built", id); return true;
  } catch (e) { report("build " + id, e); return false; } finally { working.delete(id); }
}
/** Stepping stones between the fixed places of a floating world; no one should need a flying sword to finish the story. */
async function bridge(s) {
  const a = centerOf(s.from), b = centerOf(s.id), I = ISLES[s.dim]; if (!a || !b) return; const dim = world.getDimension(s.dim), len = V.flat(a, b), dir = V.norm({ x: b.x - a.x, y: 0, z: b.z - a.z }), side = { x: -dir.z, z: dir.x }; const za = STRUCTURES[SITE[s.from].struct].size, zb = STRUCTURES[s.struct].size; const start = Math.min(za[0], za[2]) / 2 - 5, end = len - Math.min(zb[0], zb[2]) / 2 + 5;
  await withArea("way_" + s.id, dim, { x: Math.min(a.x, b.x) - 4, z: Math.min(a.z, b.z) - 4 }, { x: Math.max(a.x, b.x) + 4, z: Math.max(a.z, b.z) + 4 }, async () => { const ya = a.y - 1, yb = b.y - 1; for (let t = start, i = 0; t <= end; t += 1, i++) { if (i % 5 === 4) continue; const k = (t - start) / (end - start), y = Math.round(ya + (yb - ya) * k); for (let c = -1; c <= 1; c++) { const q = dim.getBlock({ x: a.x + dir.x * t + side.x * c, y, z: a.z + dir.z * t + side.z * c }); if (q?.isAir) q.setType(c === 0 ? I.stone : I.trim); } if (i % 12 === 0) await wait(1); } });
}
let busyBuild = 0;
async function queueBuild(id) { if (busyBuild >= 1 || working.has(id)) return; busyBuild++; try { await buildSite(id); } finally { busyBuild--; } }

// ---------------------------------------------------------------- waysides and drifting isles, one hash cell at a time
const CELL = 176, ICELL = 84;
function waysideAt(cx, cz) { const h = hashInt(1e9, cx, cz, 9173); if (h % 100 >= 62) return null; return { x: cx * CELL + 24 + (hashInt((CELL - 60), cx, cz, 1)), z: cz * CELL + 24 + (hashInt((CELL - 60), cx, cz, 2)), h }; }
async function tryWayside(p) {
  if (!CONFIG.waysideStructures || p.dimension.id !== "minecraft:overworld") return; const C = cells(), dim = p.dimension; const cx = Math.floor(p.location.x / CELL), cz = Math.floor(p.location.z / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const key = `${cx + i},${cz + j}`; if (key in C) continue; const w = waysideAt(cx + i, cz + j); if (!w) continue; const dist = Math.hypot(w.x - p.location.x, w.z - p.location.z); if (dist > 100 || dist < 34) continue; const R = regionOf(dim, { x: w.x + 7, y: 90, z: w.z + 7 }); if (!R) continue; if (!far(w.x, w.z, 80)) { C[key] = 0; touchWorld(); continue; }
    const list = WAYSIDES.map((x) => [x, x.w[R.id] ?? x.w["*"]]); let r = w.h % list.reduce((s, x) => s + x[1], 0), W = list[0][0]; for (const [x, k] of list) { if (r < k) { W = x; break; } r -= k; } const [sw, , sd] = STRUCTURES[W.id].size; const ts = []; try { for (const [a, b] of [[0, 0], [sw, 0], [0, sd], [sw, sd], [sw / 2, sd / 2]]) { const t = terrain(dim, Math.floor(w.x + a), Math.floor(w.z + b)); if (!t) return; ts.push(t); } } catch { return; } const ys = ts.map((t) => t.y).sort((a, b) => a - b); if (ys[4] - ys[0] > 7 || ts.some((t) => t.wet || t.made) || ys[2] < 60) { C[key] = 0; touchWorld(); continue; } C[key] = [WAYSIDES.indexOf(W) + 1, w.x, ys[2], w.z]; touchWorld(); await withArea("wayside", dim, { x: w.x - 8, z: w.z - 8 }, { x: w.x + sw + 8, z: w.z + sd + 8 }, () => settle(dim, W.id, w.x, ys[2], w.z, Math.max(...ts.map((t) => t.top)))); return; }
}
async function tryIsle(p) {
  const I = ISLES[p.dimension.id]; if (!I) return; const C = cells(), tag = p.dimension.id[5]; const cx = Math.floor(p.location.x / ICELL), cz = Math.floor(p.location.z / ICELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = cx + i, b = cz + j, key = `${tag}${a},${b}`; if (key in C) continue; const h = hashInt(1e9, a, b, tag.charCodeAt(0)); const st = I.list[h % I.list.length], z = STRUCTURES[st].size; const x0 = a * ICELL + 6 + (hashInt(30, a, b, 5)), z0 = b * ICELL + 6 + (hashInt(30, a, b, 6)), y0 = I.y[0] + (hashInt((I.y[1] - I.y[0]), a, b, 7)); const c = { x: x0 + z[0] / 2, z: z0 + z[2] / 2 }; if (h % 100 > 74 || SITES.some((s) => s.dim === p.dimension.id && Math.hypot(s.pos[0] - c.x, s.pos[2] - c.z) < 76)) { C[key] = 0; touchWorld(); continue; } let near; try { near = [[0, 0], [z[0], 0], [0, z[2]], [z[0], z[2]]].every(([q, w]) => p.dimension.getBlock({ x: x0 + q, y: y0, z: z0 + w })); } catch { near = false; } if (!near) continue; world.structureManager.place("poti:" + st, p.dimension, { x: x0, y: y0 - z[3], z: z0 }, { includeEntities: false }); C[key] = 1; touchWorld(); return; }
}

// ---------------------------------------------------------------- who is where
/** The land around the first village is always gentle, whatever region the world happened to put there. */
const cradle = (dim, l) => { const o = dim.id === "minecraft:overworld" && sites().clearwater; return !!o && Math.hypot(o.x + 32 - l.x, o.z + 32 - l.z) < CONFIG.cradleRadius; };
const regionOf = (dim, l) => { if (cradle(dim, l)) return REGION.mortal; try { const b = dim.getBiome(l)?.id; return REGIONS.find((r) => r.biome === b) ?? REGION.mortal; } catch { return undefined; } };
/** The site whose grounds contain a location (a margin of 6 blocks), or undefined. */
export function siteHere(dimId, l, margin = 6) { for (const s of SITES) { if (s.dim !== dimId) continue; const o = sites()[s.id]; if (!o?.b) continue; const z = STRUCTURES[s.struct].size; if (l.x >= o.x - margin && l.z >= o.z - margin && l.x <= o.x + z[0] + margin && l.z <= o.z + z[2] + margin && Math.abs(l.y - o.y) < 48) return s; } return undefined; }
export const siteAt = (p) => siteHere(p.dimension.id, p.location);
function waysideHere(p) { if (p.dimension.id !== "minecraft:overworld") return undefined; const cx = Math.floor(p.location.x / CELL), cz = Math.floor(p.location.z / CELL); const c = cells()[`${cx},${cz}`]; if (!Array.isArray(c)) return undefined; const W = WAYSIDES[c[0] - 1], z = STRUCTURES[W.id].size; return p.location.x > c[1] - 2 && p.location.z > c[3] - 2 && p.location.x < c[1] + z[0] + 2 && p.location.z < c[3] + z[2] + 2 && Math.abs(p.location.y - c[2]) < 24 ? { ...W, key: `${cx},${cz}` } : undefined; }
function track(p) {
  const d = data(p), s = siteAt(p), old = d.rt.site; d.rt.site = s?.id; if (s && s.id !== old) { const first = !d.log.sites[s.id]; const c = REGION[s.region].color; if (first) { d.log.sites[s.id] = dayCount() + 1; touch(p, "log"); gainInsight(p, 3 + REGION[s.region].realm * 1.5, true); actionTitle(p, `${c}${s.name}`, `§7${s.text}`, 12, 66, 22); soundTo(p, "temple_bell", 0.8, 0.9); } else if (now() - (d.rt.siteShown?.[s.id] ?? -9999) > 1200) actionTitle(p, "", `${c}${s.name}`, 8, 34, 14); (d.rt.siteShown ??= {})[s.id] = now(); emit("site", p, s.id, first); if (s.id === "sleeping_hill") wakeHill(p); }
  if (!s) { const w = waysideHere(p); if (w && d.rt.wayside !== w.key) { d.rt.wayside = w.key; const k = "w" + w.key; if (!d.log.sites[k]) { d.log.sites[k] = 1; touch(p, "log"); gainInsight(p, 1.5 + d.core.r * 0.5, true); actionTitle(p, "", `§e${w.name}`, 8, 40, 14); say(p, `§e${w.name}§r §7- §o${w.text}`); soundTo(p, "light_chime", 0.6); emit("wayside", p, w.id); } } }
}
/** The old dragon turns over once a day. */
function wakeHill(p) { const W = worldData(); if (W.stash.hill === dayCount()) return; const m = marksOf("sleeping_hill", "elite")[0]; if (!m) return; W.stash.hill = dayCount(); touchWorld(); later(40, () => { if (!ok(p)) return; try { spawnFoe("earth_dragon", p.dimension, m, 5, 5, { hp: 1.6, persist: true }); sound("roar_big", p.dimension, m, 1, 0.7); say(p, "§2§oThe hill stops breathing. Then it stands up."); } catch { /* unloaded */ } }); }

// ---------------------------------------------------------------- people keep to their places
const WANDER = ["clearwater", "sect_azure", "sect_verdant", "sect_crimson", "sect_frost", "sect_umbral"]; const roam = (id) => { const l = WANDER.filter(isBuilt); return l.length ? l[hashInt(l.length, dayCount(), id.length)] : "clearwater"; };
/** Where to find somebody today: { dim, loc } or null. */
export function npcHome(id) { const n = NPC[id]; if (!n) return null; if (n.home === "wander") { const s = roam(id), a = arrival(s); return a ? { dim: SITE[s].dim, loc: { x: a.x + (id === "tianji" ? -3 : 3), y: a.y, z: a.z - 2 }, site: s, yaw: 180 } : null; } const m = marksOf(n.home, "npc").find((x) => x.id === id); return m ? { dim: SITE[n.home].dim, loc: { x: m.x, y: m.y, z: m.z }, site: n.home, yaw: m.yaw, built: isBuilt(n.home) } : null; }
function people(p) {
  const s = data(p).rt.site ?? SITES.find((x) => x.dim === p.dimension.id && isBuilt(x.id) && V.flat(centerOf(x.id), p.location) < 70)?.id; if (!s || !isBuilt(s)) return; for (const n of NPCS) { const h = npcHome(n.id); if (!h || h.site !== s) continue; if (V.dist(h.loc, p.location) > 60) continue; let here; try { if (!p.dimension.getBlock(h.loc)) continue; here = p.dimension.getEntities({ type: "poti:npc", tags: ["npc_" + n.id], location: h.loc, maxDistance: 90 }); } catch { continue; }
    if (!here.length) { const e = p.dimension.spawnEntity("poti:npc", h.loc); e.addTag("npc_" + n.id); e.nameTag = `§e${n.name}§r\n§7${n.title}`; e.setProperty("poti:skin", Math.max(0, SKINS.indexOf(n.skin))); e.setRotation({ x: 0, y: h.yaw ?? 180 }); } else { for (const x of here.slice(1)) x.remove(); if (V.dist(here[0].location, h.loc) > 2.5) here[0].teleport(h.loc, { rotation: { x: 0, y: h.yaw ?? 180 } }); } }
  for (const e of p.dimension.getEntities({ type: "poti:npc", location: p.location, maxDistance: 60 })) { const id = e.getTags().find((t) => t.startsWith("npc_"))?.slice(4); if (!id) continue; const h = npcHome(id); if (!h || h.dim !== p.dimension.id || V.dist(h.loc, e.location) > 95) e.remove(); }
}
export const npcId = (e) => e.getTags().find((t) => t.startsWith("npc_"))?.slice(4);

// ---------------------------------------------------------------- finding the way
/** key: site id, "region:<id>" or "boss:<id>" -> { dim, loc } or null. */
export function locate(key) {
  if (key.startsWith("boss:")) { const s = SITES.find((x) => x.boss === key.slice(5)); return s ? locate(s.id) : null; } if (key.startsWith("region:")) { const id = key.slice(7), R = REGION[id]; if (R.dim !== "minecraft:overworld") { const g = Object.entries(GATES).find(([, x]) => SITE[x.to].region === id)?.[0]; const s = SITES.find((x) => STRUCTURES[x.struct].marks.some((m) => m[0] === "gate" && m[1] === g)); return s ? locate(s.id) : null; } const s = SITES.find((x) => x.region === id && x.kind === "sect") ?? SITES.find((x) => x.region === id); return s ? locate(s.id) : null; }
  const s = SITE[key], o = sites()[key]; if (!s || !o) return null; if (s.dim !== "minecraft:overworld" && !isBuilt(key)) return { dim: s.dim, loc: centerOf(key) }; const c = o.b ? arrival(key) : centerOf(key); return { dim: s.dim, loc: { x: c.x, y: o.b ? c.y : 80, z: c.z } };
}
const marks = new Map();
/** Shows (or moves, or clears) the player's golden waypoint on the locator bar. */
export function setWaypoint(p, goal) { const old = marks.get(p.id); const key = goal ? `${goal.dim}:${Math.round(goal.loc.x)}:${Math.round(goal.loc.z)}` : ""; if (old?.key === key) return; try { if (old?.w) p.locatorBar.removeWaypoint(old.w); } catch { /* bar cleared */ } if (!goal) { marks.delete(p.id); return; } try { const w = new LocationWaypoint({ dimension: world.getDimension(goal.dim), ...V.floor(goal.loc) }, { textureBoundsList: [{ lowerBound: 0, texture: WaypointTexture.SmallStar }] }, { red: 1, green: 0.82, blue: 0.25 }); p.locatorBar.addWaypoint(w); marks.set(p.id, { key, w }); } catch { marks.set(p.id, { key, w: null }); } }

// ---------------------------------------------------------------- travel
export async function travel(p, dimId, loc, o = {}) { const d = data(p); d.rt.moving = true; try { fade(p, o.color ?? { red: 0.02, green: 0.02, blue: 0.06 }, 0.4, 0.7, 0.7); soundTo(p, "void_implode", 0.6, 1.2); await wait(9); if (!ok(p)) return; effect(p, "slow_falling", 80); p.teleport(loc, { dimension: world.getDimension(dimId), rotation: { x: 0, y: loc.yaw ?? p.getRotation().y } }); await wait(10); if (ok(p)) soundTo(p, "light_chime", 0.7); } finally { d.rt.moving = false; } }
export const homeOf = (p) => { const d = data(p), own = d.sect.own && worldData().sects[d.sect.own]; if (own) return { dim: "minecraft:overworld", loc: { x: own.x + 0.5, y: own.y, z: own.z + 0.5 } }; const s = d.sect.id && isBuilt(SECT[d.sect.id].site) && d.log.sites[SECT[d.sect.id].site] ? SECT[d.sect.id].site : "clearwater"; if (!isBuilt(s)) return null; return { dim: "minecraft:overworld", loc: arrival(s) }; };
/** Passing a gate. Returns "" when the traveller is on the way, otherwise the reason. */
export async function passGate(p, gate) {
  const d = data(p); if (d.rt.trib || d.rt.duel || d.rt.moving) return "Not now."; if (gate === "home") { const back = homeOf(p); const w = locate("oath_field"); const to = d.misc.gateBack ?? w ?? back; if (!to) return "The gate leads nowhere yet."; await travel(p, "minecraft:overworld", d.misc.gateBack?.loc ?? to.loc); return ""; }
  if (gate === "vault_out") { const m = marksOf("azure_ruins", "exit")[0]; if (m) await travel(p, "minecraft:overworld", m); return ""; } const G = GATES[gate]; if (!G) return "The gate is only a stone."; if (!d.log.bosses[G.boss]) return G.shut; if (d.core.r < G.realm) return `The threshold weighs you and declines. §7Recommended realm: ${REALMS[G.realm].color}${REALMS[G.realm].name}`; if (p.dimension.id === "minecraft:overworld") { const l = p.location; d.misc.gateBack = { loc: { x: l.x, y: l.y, z: l.z } }; touch(p, "misc"); } tip(p, "§7The gate opens the way an eye opens.", 4); if (!isBuilt(G.to)) { say(p, "§8The far side is still deciding to exist. Hold on."); if (!(await buildSite(G.to))) return "The far side does not answer. Try again in a moment."; } if (!ok(p)) return ""; await travel(p, SITE[G.to].dim, arrival(G.to)); return "";
}
/** Places a player may return to by spirit boat: safe places they have already stood in. */
export const boatStops = (p) => SITES.filter((s) => s.safe && isBuilt(s.id) && data(p).log.sites[s.id] && s.dim === "minecraft:overworld"); export const boatFare = (p, id) => Math.round(4 + data(p).core.r * 3 + (locate(id) ? V.flat(locate(id).loc, p.location) : 0) / 90);
/** Nobody dies of falling off the world: the void hands people back to the last firm ground they stood on. */
function catchFall(p) { const id = p.dimension.id; if (!ISLES[id] && id !== "poti:trial") return; const rt = data(p).rt, l = p.location; if (p.isOnGround && l.y > 40) rt.firm = { ...l, dim: id }; if (l.y < 24) { const s = SITES.find((x) => x.dim === id && x.kind === "arrival"); const to = rt.firm?.dim === id ? rt.firm : s ? arrival(s.id) : null; if (!to) return; effect(p, "slow_falling", 100); p.teleport(V.up(to, 0.6)); soundTo(p, "wind_gust", 0.9); tip(p, "§7The void returns you, slightly chewed."); const h = p.getComponent("minecraft:health"); if (h) h.setCurrentValue(Math.max(1, h.currentValue - h.effectiveMax * 0.15)); } }

// ---------------------------------------------------------------- a founder's hall
export async function buildOwnSect(p, name) {
  void name; const dim = p.dimension, [w, , d] = STRUCTURES.own_hall.size; const X = Math.floor(p.location.x - w / 2), Z = Math.floor(p.location.z - d - 3); if (!far(X + w / 2, Z + d / 2, 70)) return "Too close to a place that already has a name."; const b = await survey(dim, X, Z, w, d, 0, false); if (!b) return "The ground ahead is not loaded. Take a few steps and try again."; if (b.made > 0) return "Something has been built just north of you. Choose open ground."; if (b.cost > 26) return "The land just north of you is too steep or too wet for a gate."; await settle(dim, "own_hall", X, b.y, Z, b.top); const m = STRUCTURES.own_hall.marks.find((x) => x[0] === "home"); return { x: X + Math.floor(m[2]), y: b.y + 1, z: Z + Math.floor(m[4]) };
}

// ---------------------------------------------------------------- coffers
export function useCoffer(p, b) { const s = siteAt(p), d = data(p), k = `${b.location.x},${b.location.y},${b.location.z}`; const last = d.log.coffers[k], day = dayCount(); if (last !== undefined && day - last < 7) { tip(p, `§7Empty. Something will be left here again in ${7 - (day - last)} day${7 - (day - last) === 1 ? "" : "s"}.`); return; } d.log.coffers[k] = day; const keys = Object.keys(d.log.coffers); if (keys.length > 160) for (const x of keys) if (day - d.log.coffers[x] >= 7) delete d.log.coffers[x]; touch(p, "log"); const R = s ? REGION[s.region] : d.rt.region ?? REGION.mortal; openCoffer(p, b, clamp(Math.max(R.realm, 0) + (s && !s.safe ? 1 : 0), 0, 11), s && FIRST_LOOT[s.id] ? { id: s.id, items: FIRST_LOOT[s.id] } : undefined); }

export function startSites() {
  setRegionOverride((dim, l) => { const s = siteHere(dim.id, l, 16); return s ? REGION[s.region] : cradle(dim, l) ? REGION.mortal : undefined; }); setPlaceTrack((p) => SITE[data(p).rt.site ?? ""]?.track); onQuiet((dim, l) => { const s = siteHere(dim.id, l, 12); if (s && (s.safe || s.kind === "guardian")) return true; if (dim.id === "poti:trial") return true; return dim.id === "minecraft:overworld" && Object.values(worldData().sects).some((x) => V.flat(x, l) < 26); });
  onDensity((p) => { const s = SITE[data(p).rt.site ?? ""]; return s?.density ? { name: s.name, add: s.density } : null; });
  for (const id of world.tickingAreaManager.getAllTickingAreas?.() ?? []) { const n = id.identifier ?? ""; if (n.startsWith("poti:site_") || n.startsWith("poti:way_")) try { world.tickingAreaManager.removeTickingArea(n); } catch { /* fine */ } }
  later(20, async () => { await planSites(); await buildSite("clearwater"); });
  let k = 0; loop("sites", 20, () => { const ps = players(); k++; for (const [i, p] of ps.entries()) { track(p); catchFall(p); if ((k + i) % 3 === 0) guard("people", people)(p); if ((k + i) % 4 === 0) (p.dimension.id === "minecraft:overworld" ? tryWayside : tryIsle)(p).catch((e) => report("wayside", e)); } if (k % 3 === 0 && !planning) for (const p of ps) { let near = null; for (const s of SITES) { const o = sites()[s.id]; if (!o || o.b || s.dim !== p.dimension.id) continue; const dist = V.flat(centerOf(s.id), p.location); if (dist < 230 && (!near || dist < near.dist)) near = { id: s.id, dist }; } if (near) { queueBuild(near.id); break; } } });
  loop("void", 5, () => { for (const p of players()) if (p.dimension.id !== "minecraft:overworld") catchFall(p); }); on("leave", (p) => { marks.delete(p.id); });
}
void system; void WAYSIDE; void BOSS; void particle; void ring; void model; void randInt; void pick;
