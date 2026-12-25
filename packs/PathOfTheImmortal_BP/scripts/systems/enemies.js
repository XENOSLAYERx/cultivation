// Wild creatures: how they fight, and how they come to be where they are.
import { world, system } from "@minecraft/server";
import { data, worldData } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { CONFIG } from "../core/config.js";
import { loop, players, V, chance, randInt, rand, weighted, clamp, now, alive, ok, guard, later, groundAt, isNight, passable, effect, pick, isPlayer, hpOf } from "../core/util.js";
import { particle, sound, model, animate, telegraph, pop } from "../core/fx.js";
import { CREATURE, VARIANTS } from "../data/creatures.js";
import { REALMS, realmLabel } from "../data/realms.js";
import { setLevel, profile, stunned, setShield } from "./combat.js";
import { kit, preyOf, victims, grounded } from "./attacks.js";

// ---------------------------------------------------------------- abilities: (kit, prey, creature row) => void. cd in seconds, range in blocks.
const A = {
  sword_wave: { cd: 6, range: 14, run: (K, t, c) => { K.face(t.location); K.A("slash_a"); const dir = K.dir(t.location); K.line(K.here(), dir, 12, 1.2, 0.7, c.atk * 1.3, { each: () => {}, snd: "sword_qi" }); later(14, () => K.live() && K.M("crescent", V.up(K.here(), 0.6), { size: 0.9, life: 0.6, motion: "forward", speed: 20, yaw: V.toYaw(dir), color: K.c === "none" ? "sword" : K.c })); } },
  blink: { cd: 9, range: 16, min: 5, run: (K, t) => { K.blink(V.ring(t.location, 2.6, rand(360))); K.face(t.location); } },
  shadow_bolt: { cd: 5, range: 18, min: 3, run: (K, t, c) => { K.face(t.location); K.A("cast"); later(9, () => K.live() && alive(t) && K.shot(V.up(t.location, 1), c.atk * 1.2, { color: "dark", speed: 14 })); } },
  blood_drain: { cd: 12, range: 7, run: (K, t, c) => { K.A("seal"); K.S("dark_pulse", null, 0.6); let n = 0; const id = system.runInterval(() => { if (!K.live() || !alive(t) || V.dist(t.location, K.e.location) > 8.5 || n++ > 5) { system.clearRun(id); return; } K.hit(t, c.atk * 0.28, { noDodge: true }); particle("line", K.dim, V.up(t.location, 1), { color: [0.9, 0.05, 0.1], dir: V.norm(V.sub(V.up(K.e.location, 1), V.up(t.location, 1))), len: V.dist(t.location, K.e.location) }); const h = hpOf(K.e); h.set(h.cur + 1.2); }, 9); } },
  charge: { cd: 8, range: 13, min: 3.5, run: (K, t, c) => K.charge(t.location, 10, c.atk * 1.4) },
  spear_charge: { cd: 7, range: 15, min: 3.5, run: (K, t, c) => { K.A("thrust"); return K.charge(t.location, 12, c.atk * 1.5, { sec: 0.6, cry: "dash", dust: "light" }); } },
  war_cry: { cd: 18, range: 14, run: (K) => { K.S("war_drum", null, 0.8); K.A("roar"); K.P("ring_wave", K.here(), { radius: 8, time: 0.5 }); for (const o of K.dim.getEntities({ location: K.here(), maxDistance: 10, families: ["poti_enemy"] })) { effect(o, "speed", 120, 0); effect(o, "strength", 120, 0); } } },
  leap: { cd: 6, range: 11, min: 3, run: (K, t, c) => K.leap(V.add(t.location, V.mul(t.getVelocity?.() ?? { x: 0, y: 0, z: 0 }, 6)), c.atk * 1.2, 2.2, { shake: 0.15, pitch: 1.4, sec: 0.65 }) },
  void_spit: { cd: 6, range: 16, min: 4, run: (K, t, c) => { K.face(t.location); later(6, () => K.live() && alive(t) && K.shot(V.up(t.location, 0.4), c.atk, { color: "space", boom: 2.2, up: 0.7, speed: 11, on: (v) => effect(v, "slowness", 40, 1) })); } },
  light_bolt: { cd: 6, range: 20, min: 4, run: (K, t, c) => { K.A("cast"); for (let i = 0; i < 3; i++) later(8 + i * 6, () => K.live() && alive(t) && K.shot(V.up(t.location, 1), c.atk * 0.7, { color: "light", speed: 17, size: 0.5, kind: "star" })); } },
  guard: { cd: 14, range: 10, run: (K) => { K.A("guard"); effect(K.e, "resistance", 60, 1); K.M("mirror", V.add(K.here(), V.mul(V.face(K.e), 0.9)), { size: 0.9, life: 2.6, color: "yang", yaw: K.e.getRotation().y }); K.S("shield_on", null, 0.6); } },
  soul_wail: { cd: 15, range: 9, run: (K, t, c) => { K.A("roar"); K.circle(K.here(), 6, 1, c.atk * 1.1, { snd: "soul_wail", on: (v) => { effect(v, "slowness", 60, 1); effect(v, "weakness", 80, 0); } }); } },
  ground_slam: { cd: 7, range: 6, run: (K, t, c) => { K.A("slam"); K.circle(K.here(), 4.4, 0.95, c.atk * 1.5, { knock: 1.4, shake: 0.35 }); } },
  ember_ring: { cd: 9, range: 7, run: (K, t, c) => { K.circle(K.here(), 4, 0.9, c.atk, { warn: [1, 0.5, 0.1], fx: (l) => { K.P("flame", l, { radius: 3 }); K.P("ring_wave", l, { radius: 4, time: 0.4 }); }, snd: "fire_burst", on: (v) => v.setOnFire(3) }); } },
  lightning_spit: { cd: 6, range: 16, min: 3, run: (K, t) => K.bolt(t.location, 1.9, 0.85, profile(K.e).base * 1.4) },
  coil: { cd: 11, range: 5, run: (K, t, c) => { K.S("hiss"); K.circle(K.here(), 3.2, 0.7, c.atk * 0.8, { warn: [0.8, 0.8, 1], fx: (l) => K.P("spark_bolt", l, { radius: 2.4 }), snd: "thunder", vol: 0.3, pitch: 1.6, on: (v) => effect(v, "slowness", 50, 2) }); } },
  dive: { cd: 7, range: 18, min: 3, run: async (K, t, c) => { K.S("screech", null, 0.7, 1.2); const l = { ...t.location }; telegraph(K.dim, grounded(K.dim, l), 2, 0.9, [1, 0.8, 0.3]); await system.waitTicks(16); if (!K.live()) return; const d = V.sub(V.up(l, 0.5), K.e.location); K.e.applyKnockback({ x: clamp(d.x * 0.3, -4, 4), z: clamp(d.z * 0.3, -4, 4) }, clamp(d.y * 0.18, -1.4, 0.2)); await system.waitTicks(4); if (!K.live()) return; K.P("feather", l, { radius: 1.2, color: "light" }); for (const v of victims(K.dim, l, 2.2, 5)) K.hit(v, c.atk * 1.3); later(8, () => { if (K.live()) K.e.applyKnockback({ x: 0, z: 0 }, 0.6); }); } },
  shell_guard: { cd: 12, range: 8, run: (K) => { effect(K.e, "resistance", 80, 2); effect(K.e, "slowness", 80, 5); K.M("bell", K.here(), { size: 1.3, life: 4, color: "wood" }); K.S("shield_on", null, 0.7, 0.7); } },
  vanish: { cd: 13, range: 14, run: (K, t, c) => { effect(K.e, "invisibility", 50); K.P("wisp", K.here(), { radius: 1.4, color: "dark" }); K.S("dark_pulse", null, 0.4, 1.4); later(40, () => { if (!K.live() || !alive(t)) return; K.blink(V.add(t.location, V.mul(V.face(t), -2))); K.face(t.location); K.circle(t.location, 1.9, 0.45, c.atk * 1.6, { fx: (l) => K.P("slash", V.up(l, 1), { radius: 2, color: "dark" }), snd: "sword_swing" }); }); } },
  venom: { cd: 7, range: 5, run: (K, t, c) => { const dir = K.dir(t.location); K.face(t.location); K.line(K.here(), dir, 5.5, 1, 0.65, c.atk * 1.1, { warn: [0.6, 1, 0.2], on: (v) => effect(v, "poison", 80, 0), snd: "hiss", pitch: 1.2 }); } },
  burrow: { cd: 12, range: 15, min: 4, run: async (K, t, c) => { effect(K.e, "invisibility", 40); effect(K.e, "resistance", 40, 4); K.P("dust", K.here(), { radius: 1.6 }); K.S("stone_grind", null, 0.8, 1.2); await system.waitTicks(26); if (!alive(K.e) || !alive(t)) return; const l = { ...t.location }; K.circle(l, 2.6, 0.75, c.atk * 1.5, { knock: 0.6, shake: 0.3 }); await system.waitTicks(15); if (alive(K.e)) { K.e.tryTeleport(grounded(K.dim, l)); K.P("dust", l, { radius: 2 }); } } },
  frost_bolt: { cd: 5, range: 17, min: 3, run: (K, t, c) => { K.face(t.location); later(6, () => K.live() && alive(t) && K.shot(V.up(t.location, 0.9), c.atk * 1.1, { color: "ice", trail: "frost", kind: "crystal", size: 0.45, snd: "ice_shatter", on: (v) => effect(v, "slowness", 60, 1) })); } },
  dust: { cd: 9, range: 9, run: (K, t, c) => { K.circle(t.location, 2.8, 1, c.atk * 0.8, { warn: [0.6, 0.4, 1], fx: (l) => K.P("ambient_spore", l, {}), snd: "void_implode", vol: 0.4, on: (v) => { effect(v, "blindness", 50); effect(v, "levitation", 20, 0); } }); } },
  stone_breath: { cd: 10, range: 13, run: (K, t, c) => { K.face(t.location); K.S("roar_maw", null, 0.9, 1.1); const dir = K.dir(t.location); K.cone(dir, 11, 60, 1.2, c.atk * 1.5, { fx: (l) => { for (let i = 1; i < 6; i++) K.P("dust", V.add(l, V.mul(dir, i * 2)), { radius: i * 0.6 }); }, snd: "stone_grind", pitch: 0.7, on: (v) => effect(v, "slowness", 60, 2) }); } },
};
/** Bounty twists: one extra trick per elite. */
const TWIST = {
  poison: { cd: 9, range: 12, run: (K, t, c) => K.circle(t.location, 3, 1, c.atk * 0.8, { warn: [0.5, 1, 0.2], fx: (l) => K.P("ambient_spore", l, {}), on: (v) => effect(v, "poison", 140, 1) }) },
  enrage: { cd: 12, range: 20, run: (K) => { const h = hpOf(K.e); if (h.cur / h.max > 0.6) return; effect(K.e, "speed", 200, 1); effect(K.e, "strength", 200, 1); K.S("wolf_howl", null, 1.2, 0.8); K.P("flame", K.here(), { radius: 1.2, color: "fire" }); } },
  vanish: A.vanish, drain: { ...A.blood_drain, cd: 8 },
  summon: { cd: 16, range: 18, run: (K) => { const type = K.e.typeId; if (K.dim.getEntities({ type, location: K.here(), maxDistance: 24 }).length > 4) return; K.S("war_drum", null, 1); for (let i = 0; i < 2; i++) { const f = profile(K.e); spawnFoe(type, K.dim, grounded(K.dim, V.ring(K.here(), 3, rand(360))), f.r, Math.max(1, f.s - 3), { elite: "summon", hp: 0.45 }); } } },
  clone: { cd: 18, range: 18, run: (K, t) => { K.S("fox_cry", null, 1); K.P("ring_wave", K.here(), { color: "water", radius: 2 }); const f = profile(K.e); for (let i = 0; i < 2; i++) spawnFoe(K.e.typeId, K.dim, grounded(K.dim, V.ring(t.location, 5, rand(360))), f.r, f.s, { elite: "summon", hp: 0.12, atk: 0.5 }); K.blink(V.ring(t.location, 6, rand(360))); } },
  shield: { cd: 15, range: 18, run: (K) => { effect(K.e, "resistance", 100, 2); effect(K.e, "regeneration", 100, 1); K.M("bell", K.here(), { size: 1.2, life: 5, color: "yang", must: true }); K.S("temple_bell", null, 0.8); } },
};
export const ABILITIES = A;

// ---------------------------------------------------------------- brains: only creatures near a player think
const brains = new Map();
function wake(e) { if (!ok(e) || !e.typeId.startsWith("poti:") || brains.has(e.id)) return; const c = CREATURE[e.typeId]; if (!c || c.type === "boss" || c.ally) return; brains.set(e.id, { e, next: now() + randInt(30, 80), cds: {} }); }
function think(b) {
  const e = b.e, t0 = now(); if (t0 < b.next || stunned(e)) return; const f = profile(e), c = f.c; if (!c || f.owner) return; if (e.matches({ families: ["poti_ally"] })) { brains.delete(e.id); return; }
  let t; if (c.neutral) { try { t = e.target; } catch { /* calm */ } if (!alive(t)) { b.next = t0 + 20; return; } } else t = preyOf(e, 22); if (!t) { b.next = t0 + 24; return; } const d = V.dist(e.location, t.location); const list = (c.abilities ?? []).map((n) => [n, A[n]]); const tw = twistOf.get(e.id) ?? twistFrom(e); if (tw) list.push(["twist", TWIST[tw]]);
  const open = list.filter(([n, a]) => a && (b.cds[n] ?? 0) <= t0 && d <= a.range && d >= (a.min ?? 0)); if (!open.length) { b.next = t0 + 10; return; } const [n, a] = pick(open); b.cds[n] = t0 + a.cd * 20 * rand(0.85, 1.25); b.next = t0 + (f.variant || f.elite ? 34 : 50) + randInt(0, 20); a.run(kit(e), t, { ...c, atk: c.atk });
}
const twistOf = new Map(); const twistFrom = (e) => { try { const t = e.getDynamicProperty("poti:twist"); if (t) twistOf.set(e.id, t); return t; } catch { return undefined; } };

// ---------------------------------------------------------------- spawning
/** Spawns one creature with its cultivation, size and markings already set. */
export function spawnFoe(type, dim, loc, r, s, o = {}) {
  const c = CREATURE[type.includes(":") ? type : "poti:" + type]; const e = dim.spawnEntity("poti:" + c.id, loc); const v = o.variant ?? 0; setLevel(e, r, s, { variant: v, elite: o.elite ?? "", hp: o.hp ?? 1, atk: o.atk ?? 1, owner: o.owner ?? "" }); try { if (c.type === "beast") e.setProperty("poti:variant", v); } catch { /* no such marking */ } const scale = (o.scale ?? 1) * VARIANTS[v].scale * (o.elite && o.elite !== "summon" ? 1.18 : 1) * rand(0.94, 1.06); const step = [60, 75, 90, 100, 115, 130, 150, 175].reduce((a, b) => (Math.abs(b / 100 - scale) < Math.abs(a / 100 - scale) ? b : a)); if (step !== 100) try { e.triggerEvent("poti:scale_" + step); } catch { /* fixed size */ }
  if (v || o.name) e.nameTag = `${v === 2 ? "§6" : v ? "§b" : "§c"}${o.name ?? VARIANTS[v].name + c.name}§r\n${realmLabel(r, s)}`; if (o.twist) { e.setDynamicProperty("poti:twist", o.twist); twistOf.set(e.id, o.twist); } if (o.persist) try { e.triggerEvent("poti:persist"); } catch { /* always persistent */ } wake(e); return e;
}
const quiet = []; /** Places where nothing wild may spawn: fn(dimension, location) => boolean */ export const onQuiet = (fn) => quiet.push(fn);
/** A spot out of arm's reach but inside loaded chunks, standing room included. */
export function spawnSpot(p, lo = 16, hi = 30) { const dim = p.dimension; for (let i = 0; i < 5; i++) { const l = V.ring(p.location, rand(lo, hi), rand(360)); let y; try { y = groundAt(dim, l.x, l.z, p.location.y + 14); if (y === undefined || Math.abs(y - p.location.y) > 18) continue; const b = dim.getBlock({ x: l.x, y, z: l.z }), u = b?.above(); if (!passable(b) || !passable(u) || b.isLiquid || b.below()?.isLiquid) continue; } catch { continue; } const at = { x: Math.floor(l.x) + 0.5, y, z: Math.floor(l.z) + 0.5 }; if (quiet.some((q) => q(dim, at))) continue; return at; } return undefined; }
function populate(p) {
  const d = data(p), R = d.rt.region; if (!R || d.rt.trib || d.rt.session || d.rt.busy || d.rt.duel) return; if (p.dimension.id === "minecraft:overworld" && R.id === "mortal" && !d.core.examined) return; if (world.getDifficulty() === "Peaceful") return; if (p.location.y < 50 && p.dimension.id === "minecraft:overworld") return; if (quiet.some((q) => q(p.dimension, p.location))) return;
  const near = p.dimension.getEntities({ location: p.location, maxDistance: 56, families: ["poti_wild"] }).length; const cap = CONFIG.spawnCapPerPlayer * (R.id === "mortal" && !isNight() ? 0.5 : 1); if (near >= cap || brains.size >= CONFIG.spawnCapWorld || !chance(R.id === "mortal" ? 0.3 : 0.6)) return;
  const at = spawnSpot(p); if (!at) return; const [id] = weighted(R.spawns, (x) => x[1]); const c = CREATURE["poti:" + id], [lo, hi] = c.realm; const luck = stats(p).luck; const mine = d.core.r, top = Math.min(hi, Math.max(lo, R.realm + 1)); const r = clamp(chance(0.7) ? clamp(mine, Math.max(lo, Math.min(R.realm, hi)), top) : randInt(lo, top), lo, hi); const s = clamp(randInt(1, 9) - (r > mine ? 3 : 0), 1, 9);
  const roll = Math.random() / (1 + clamp(luck, 0, 120) * 0.008); const variant = c.type === "beast" ? (roll < VARIANTS[2].chance ? 2 : roll < VARIANTS[2].chance + VARIANTS[1].chance ? 1 : 0) : 0; const pack = variant === 2 ? 1 : id === "cloud_wolf" || id === "abyss_crawler" ? randInt(2, 3) : id.startsWith("bandit") ? randInt(1, 3) : id === "war_wraith" ? randInt(1, 2) : 1; for (let i = 0; i < pack; i++) { const l = i ? grounded(p.dimension, V.ring(at, 2, i * 120)) : at; const type = id === "bandit" && i === 2 ? "bandit_archer" : id; const e = spawnFoe(type, p.dimension, l, r, i ? Math.max(1, s - 1) : s, { variant: i ? 0 : variant }); pop(e, "wisp", { color: c.el ?? "none", radius: 0.6, q: 0.6 }); } if (variant === 2) emit("sovereign", p, id, at);
}
export function startEnemies() {
  world.afterEvents.entitySpawn.subscribe(guard("wake", (ev) => { if (ok(ev.entity) && ev.entity.typeId.startsWith("poti:")) wake(ev.entity); })); world.afterEvents.entityLoad.subscribe(guard("wake", (ev) => { if (ok(ev.entity) && ev.entity.typeId.startsWith("poti:")) wake(ev.entity); })); world.afterEvents.entityRemove.subscribe((ev) => { brains.delete(ev.removedEntityId); twistOf.delete(ev.removedEntityId); });
  let k = 0; loop("minds", 5, () => { k++; let i = 0; for (const [id, b] of brains) { if ((i++ + k) % 2) continue; if (!ok(b.e)) { brains.delete(id); continue; } guard("creature mind", think)(b); } });
  let s = 0; loop("spawner", Math.max(10, Math.round(CONFIG.spawnInterval * 10)), () => { s++; for (const [i, p] of players().entries()) if ((i + s) % 2 === 0) guard("spawner", populate)(p); });
  for (const dim of ["overworld", "poti:abyss", "poti:heaven", "poti:immortal", "poti:trial"]) try { for (const e of world.getDimension(dim).getEntities({ families: ["poti"] })) wake(e); } catch { /* not loaded yet */ }
}
void worldData; void REALMS; void setShield; void isPlayer; void sound; void model; void animate; void particle;
