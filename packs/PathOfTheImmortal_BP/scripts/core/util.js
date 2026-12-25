import { system, world } from "@minecraft/server";
import { CONFIG } from "./config.js";

// ---------------------------------------------------------------- numbers and randomness
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
export const chance = (p) => Math.random() < p;
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const round = (v, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
export function weighted(list, w = (x) => x.weight ?? x.w ?? 1) {
  let r = Math.random() * list.reduce((s, x) => s + w(x), 0);
  for (const x of list) if ((r -= w(x)) <= 0) return x;
  return list[list.length - 1];
}
export function shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = randInt(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Whole number 0..max-1 from the same inputs, always the same. */
export const hashInt = (max, ...n) => Math.floor(hash(...n) * max);
/** Stable pseudo-random fraction 0..1 for a set of inputs. */
export function hash(...n) {
  let h = 2166136261;
  for (const v of n) { const s = String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 0x9e37; h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
export function short(n) { return n >= 1e6 ? round(n / 1e6, 1) + "m" : n >= 1e4 ? round(n / 1e3, 1) + "k" : String(Math.round(n)); }
export function mmss(sec) { sec = Math.max(0, Math.ceil(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; }
export function bar(v, max, n = 10, on = "§a", off = "§8") { const k = clamp(Math.round((v / Math.max(1e-6, max)) * n), 0, n); return on + "|".repeat(k) + off + "|".repeat(n - k) + "§r"; }

// ---------------------------------------------------------------- vectors
export const V = {
  add: (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }),
  sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }),
  mul: (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k }),
  len: (a) => Math.hypot(a.x, a.y, a.z),
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
  flat: (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  norm: (a) => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; },
  up: (a, y) => ({ x: a.x, y: a.y + y, z: a.z }),
  floor: (a) => ({ x: Math.floor(a.x), y: Math.floor(a.y), z: Math.floor(a.z) }),
  mid: (a) => ({ x: Math.floor(a.x) + 0.5, y: Math.floor(a.y), z: Math.floor(a.z) + 0.5 }),
  /** Horizontal unit vector the entity faces. */
  face: (e) => { const d = e.getViewDirection(); const l = Math.hypot(d.x, d.z) || 1; return { x: d.x / l, y: 0, z: d.z / l }; },
  /** Rotate around the vertical axis by degrees. */
  yaw: (a, deg) => { const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return { x: a.x * c - a.z * s, y: a.y, z: a.x * s + a.z * c }; },
  /** Point on a circle. */
  ring: (c, r, deg, y = 0) => ({ x: c.x + Math.cos((deg * Math.PI) / 180) * r, y: c.y + y, z: c.z + Math.sin((deg * Math.PI) / 180) * r }),
  /** Yaw in degrees (Minecraft convention) of a direction. */
  toYaw: (d) => (Math.atan2(-d.x, d.z) * 180) / Math.PI,
  toPitch: (d) => (-Math.asin(clamp(d.y / (V.len(d) || 1), -1, 1)) * 180) / Math.PI,
};

// ---------------------------------------------------------------- scheduling with isolated failures
const seen = new Set();
export function report(where, e) {
  const msg = `[Path of the Immortal] ${where}: ${e?.message ?? e}${e?.stack ? "\n" + e.stack : ""}`; const key = msg.slice(0, 160);
  if (seen.has(key) && !CONFIG.debug) return; seen.add(key); console.warn(msg);
}
/** Entities and chunks may vanish between ticks; those errors are expected, everything else is reported. */
const benign = (e) => /Invalid|not valid|unloaded|Unloaded|outside of|LocationIn|LocationOut|is undefined, expected|Entity.*removed/i.test(String(e?.name) + String(e?.message));
export function guard(where, fn) { return (...a) => { try { const r = fn(...a); if (r && typeof r.catch === "function") r.catch((e) => { if (!benign(e)) report(where, e); }); return r; } catch (e) { if (!benign(e)) report(where, e); } }; }
export const later = (ticks, fn, where = "later") => system.runTimeout(guard(where, fn), Math.max(1, Math.round(ticks)));
export const soon = (fn, where = "soon") => system.run(guard(where, fn));
export const loop = (where, ticks, fn) => { const f = guard(where, fn); return system.runInterval(() => { if (!CONFIG.debug) return f(); const t = Date.now(); f(); const c = (COST[where] ??= { ms: 0, n: 0, max: 0 }), d = Date.now() - t; c.ms += d; c.n++; if (d > c.max) c.max = d; }, ticks); };
/** Milliseconds spent per loop while CONFIG.debug is on. */
export const COST = /** @type {Record<string, {ms:number,n:number,max:number}>} */ ({});
/** Runs fn(i) every `ticks`, `count` times. Returning false (or throwing) stops it. */
export function every(ticks, count, fn, where = "every") {
  let i = 0; const run = () => { try { if (fn(i) === false || ++i >= count) system.clearRun(id); } catch (e) { system.clearRun(id); if (!benign(e)) report(where, e); } };
  const id = system.runInterval(run, Math.max(1, Math.round(ticks))); if (count > 0) soon(() => { i = 0; run(); }, where); return { stop: () => system.clearRun(id) };
}
export const wait = (ticks) => system.waitTicks(Math.max(1, Math.round(ticks)));
export const now = () => system.currentTick;

// ---------------------------------------------------------------- world helpers
export const ok = (e) => { try { return !!e && e.isValid; } catch { return false; } };
export const alive = (e) => { try { return !!e && e.isValid && (e.getComponent("minecraft:health")?.currentValue ?? 1) > 0; } catch { return false; } };
export const isPlayer = (e) => e?.typeId === "minecraft:player";
export const players = () => world.getAllPlayers().filter((p) => ok(p));
export function hpOf(e) { const h = e.getComponent("minecraft:health"); return h ? { cur: h.currentValue, max: h.effectiveMax, set: (v) => h.setCurrentValue(clamp(v, 0, h.effectiveMax)) } : { cur: 1, max: 1, set() {} }; }
export function healEntity(e, amount) { if (!alive(e)) return 0; const h = hpOf(e); const v = Math.min(h.max, h.cur + amount); h.set(v); return v - h.cur; }
/** Highest solid ground at x/z, searching down from the given height. */
export function groundAt(dim, x, z, fromY) {
  const r = dim.heightRange; const y = Math.min(r.max - 1, Math.floor(fromY ?? r.max - 1));
  const b = dim.getBlockBelow({ x: Math.floor(x), y, z: Math.floor(z) }, { includePassableBlocks: false, includeLiquidBlocks: false }); return b ? b.location.y + 1 : undefined;
}
export function snap(dim, p, up = 6) { const y = groundAt(dim, p.x, p.z, p.y + up); return y === undefined || Math.abs(y - p.y) > up + 10 ? { ...p } : { x: p.x, y, z: p.z }; }
export function passable(b) { return !!b && (b.isAir || b.isLiquid || !b.isSolid); }
/** Longest safe step along a direction that does not enter solid blocks. */
export function safeStep(e, dir, dist) {
  const dim = e.dimension; let last = e.location;
  for (let d = 0.5; d <= dist; d += 0.5) {
    const p = V.add(e.location, V.mul(dir, d)); let hit = false;
    try { const a = dim.getBlock(p), b = dim.getBlock(V.up(p, 1)); if (!passable(a) || !passable(b)) { const s = V.up(p, 1.05); if (passable(dim.getBlock(s)) && passable(dim.getBlock(V.up(s, 1)))) { last = s; continue; } hit = true; } } catch { hit = true; }
    if (hit) break; last = p;
  }
  return last;
}
export const DIR8 = ["S", "SW", "W", "NW", "N", "NE", "E", "SE"];
export const dayCount = () => world.getDay();
export const isNight = () => { const t = world.getTimeOfDay(); return t > 13000 && t < 23000; };
export function effect(e, id, ticks, amplifier = 0, showParticles = false) { try { e.addEffect(id, Math.max(1, Math.round(ticks)), { amplifier, showParticles }); } catch { /* immune or gone */ } }
export function wrapLines(t, n) { const out = []; let l = ""; for (const w of String(t).split(" ")) { if ((l + w).length > n) { out.push(l.trim()); l = ""; } l += w + " "; } if (l.trim()) out.push(l.trim()); return out; }
