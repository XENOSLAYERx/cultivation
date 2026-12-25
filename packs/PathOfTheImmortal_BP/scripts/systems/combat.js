// One damage pipeline for everything: weapons, techniques, creatures, companions and the world itself.
//   damage = base x (attacker power / defender power) x modifiers x (1 - defence)
import { world, EntitySwingSource, Difficulty } from "@minecraft/server";
import { data } from "../core/store.js";
import { stats, affinity, buffOf } from "../core/stats.js";
import { emit, on } from "../core/bus.js";
import { CONFIG } from "../core/config.js";
import { clamp, now, soon, later, alive, ok, isPlayer, hpOf, chance, V, effect, rand, guard, report } from "../core/util.js";
import { particle, sound, burst, ring, model, beam, pop, soundTo } from "../core/fx.js";
import { refineOf, bare, held, bag } from "../core/inv.js";
import { CREATURE, VARIANTS } from "../data/creatures.js";
import { OVERCOMES } from "../data/destiny.js";
import { powerOf } from "../data/realms.js";
import { WEAPON } from "../data/items.js";
import { MASTERY } from "../data/techniques.js";
import { gainQi, gainIntent, gainBody, gainMastery, rankOf } from "./progress.js";

// ---------------------------------------------------------------- who is how strong
const profiles = new Map();
const TOUGH = { "minecraft:warden": 3, "minecraft:wither": 3, "minecraft:ender_dragon": 2.6, "minecraft:elder_guardian": 1.8, "minecraft:ravager": 1.6, "minecraft:evocation_illager": 1.4 };
const DIFF = { [Difficulty.Peaceful]: 0.7, [Difficulty.Easy]: 0.75, [Difficulty.Normal]: 1, [Difficulty.Hard]: 1.25 };
let diff = 1, diffAt = -999; const difficulty = () => { if (now() - diffAt > 200) { diffAt = now(); diff = DIFF[world.getDifficulty()] ?? 1; } return diff; };
/** Stores a creature's cultivation on the entity itself so it survives reloads. */
export function setLevel(e, r, s = 1, o = {}) { e.setDynamicProperty("poti:lv", JSON.stringify([r, s, o.variant ?? 0, o.hp ?? 1, o.atk ?? 1, o.owner ?? "", o.elite ?? ""])); profiles.delete(e.id); return profile(e); }
/**
 * Players grow more than their power number says: weapons, techniques, intent and gear add up. This keeps an equal
 * opponent a matter of several seconds at every realm. Bosses carry their own values (tough, bite) in data/creatures.js.
 */
const toughness = (r, id) => (id === "heart_demon" ? 6.6 * Math.pow(1.17, r) : 2.5 * Math.pow(1.14, r));
export function profile(e) {
  let f = profiles.get(e.id); if (f) return f; const type = e.typeId, c = CREATURE[type];
  if (!c && type !== "poti:duelist") { f = { vanilla: true, r: 0, s: 1, power: TOUGH[type] ?? 1, hp: 1, atk: 1, def: 0, el: null, name: null }; profiles.set(e.id, f); return f; }
  let lv; try { const raw = e.getDynamicProperty("poti:lv"); lv = raw ? JSON.parse(String(raw)) : null; } catch { lv = null; }
  const mid = c ? (Array.isArray(c.realm) ? c.realm[0] : c.realm) : 1; const [r, s, variant, hp, atk, owner, elite] = lv ?? [mid, c?.stage ?? 3, 0, 1, 1, "", ""];
  const va = VARIANTS[variant] ?? VARIANTS[0]; f = { c, r, s, variant, power: powerOf(r, s), hp: hp * va.hp * (owner ? 1 : c?.tough ?? toughness(r, c?.id)), atk: atk * va.atk * (c?.bite ?? 1), def: c?.type === "boss" ? 0.12 : c?.heavy ? 0.15 : 0, el: c?.el ?? null, owner, elite, name: c?.name, base: c?.atk ?? 5 };
  if (lv) profiles.set(e.id, f); return f;
}
export const forgetProfile = (id) => { profiles.delete(id); last.delete(id); credit.delete(id); stun.delete(id); marks.delete(id); vuln.delete(id); };
export const ownerOf = (e) => { const f = profile(e); return f.owner ? world.getAllPlayers().find((p) => p.id === f.owner) : undefined; };

const last = new Map(); const credit = new Map(); const stun = new Map(); export const marks = new Map(); const vuln = new Map();
export const stunned = (e) => (stun.get(e.id) ?? 0) > now();
export function stunFor(e, sec) { if (!alive(e)) return; const f = isPlayer(e) ? null : profile(e); if (f?.c?.type === "boss") sec *= 0.35; stun.set(e.id, Math.max(stun.get(e.id) ?? 0, now() + sec * 20)); effect(e, "slowness", sec * 20, 6); effect(e, "weakness", sec * 20, isPlayer(e) ? 0 : 6); particle("confusion", e.dimension, V.up(e.location, 0.4), { color: "light", time: 1 }); }
export function slow(e, sec, amp = 1) { if (alive(e)) effect(e, "slowness", sec * 20, amp); }
/** Temporary extra damage taken by a target. */
export function expose(e, sec, mul) { vuln.set(e.id, { until: now() + sec * 20, mul }); }

// ---------------------------------------------------------------- friend or foe
const NEVER = new Set(["minecraft:item", "minecraft:xp_orb", "minecraft:armor_stand", "minecraft:villager_v2", "minecraft:villager", "minecraft:wandering_trader", "minecraft:iron_golem", "minecraft:snow_golem", "minecraft:painting", "minecraft:boat", "minecraft:chest_boat", "minecraft:minecart", "minecraft:arrow", "minecraft:npc", "minecraft:agent", "poti:npc", "poti:fx", "poti:seat", "poti:flying_sword", "minecraft:lightning_bolt", "minecraft:ender_crystal", "minecraft:leash_knot"]);
/** @type {(a: any, b: any) => boolean} */ let partyCheck = () => false; export const setPartyCheck = (fn) => { partyCheck = fn; };
export function canFight(a, b) { if (a.id === b.id) return false; const da = data(a), db = data(b); if (da.rt.duel && da.rt.duel.foes?.includes(b.id) && da.rt.duel.live) return true; if (da.rt.duel || db.rt.duel) return false; return CONFIG.openPvp && !partyCheck(a, b); }
export function isFoe(p, e, aimed = false) {
  if (!alive(e) || NEVER.has(e.typeId)) return false; if (isPlayer(e)) return isPlayer(p) && canFight(p, e); const t = e.typeId;
  if (t.startsWith("poti:")) return !e.matches({ families: ["poti_ally"] }); if (e.matches({ families: ["monster"] })) return true; if (!aimed) return data(p).rt.foe === e.id;
  return !e.getComponent("minecraft:is_tamed") && !e.nameTag;
}
export function foesNear(p, dim, loc, r, max = 24) { const out = []; for (const e of dim.getEntities({ location: loc, maxDistance: r + 1.2, excludeFamilies: ["poti_fx", "inanimate"], closest: 40 })) if (Math.abs(e.location.y - loc.y) < Math.max(3.5, r) && isFoe(p, e)) { out.push(e); if (out.length >= max) break; } return out; }
export function foesInCone(p, r, deg, max = 24) { const f = V.face(p), o = p.location, cos = Math.cos((deg / 2) * Math.PI / 180); return foesNear(p, p.dimension, o, r, max * 2).filter((e) => { const d = V.sub(e.location, o), l = Math.hypot(d.x, d.z); return l < 1.6 || (d.x * f.x + d.z * f.z) / l >= cos; }).slice(0, max); }
export function foesOnLine(p, dim, from, dir, len, width, max = 24) { const mid = V.add(from, V.mul(dir, len / 2)); return foesNear(p, dim, mid, len / 2 + width, 40).map((e) => { const d = V.sub(V.up(e.location, 0.8), from), t = clamp(d.x * dir.x + d.y * dir.y + d.z * dir.z, 0, len); return { e, t, off: V.dist(V.add(from, V.mul(dir, t)), V.up(e.location, 0.8)) }; }).filter((x) => x.off <= width + 0.9).sort((a, b) => a.t - b.t).slice(0, max).map((x) => x.e); }
/** The foe under (or nearest to) the crosshair: forgiving, because thumbs are not mice. */
export function aimed(p, range = 20, assist = 12) {
  try { for (const h of p.getEntitiesFromViewDirection({ maxDistance: range, excludeFamilies: ["poti_fx", "inanimate"] })) if (isFoe(p, h.entity, true)) return h.entity; } catch { /* unloaded */ }
  const v = p.getViewDirection(), o = p.getHeadLocation(); let best, score = Math.cos((assist * Math.PI) / 180);
  for (const e of foesNear(p, p.dimension, p.location, range)) { const d = V.norm(V.sub(V.up(e.location, 0.9), o)); const k = d.x * v.x + d.y * v.y + d.z * v.z - (data(p).rt.foe === e.id ? -0.02 : 0); if (k > score) { score = k; best = e; } } return best;
}
/** Where the player is looking: a foe's feet, the ground, or the farthest point in range. */
export function aimPoint(p, range = 20, assist = 12) {
  const t = aimed(p, range, assist); if (t) return { loc: t.location, target: t }; let hit; try { hit = p.getBlockFromViewDirection({ maxDistance: range, includePassableBlocks: false }); } catch { /* unloaded */ }
  const loc = hit ? V.add(hit.block.location, { x: 0.5, y: 1, z: 0.5 }) : V.add(p.getHeadLocation(), V.mul(p.getViewDirection(), range)); if (!hit) { const g = p.dimension.getBlockBelow(loc, { includePassableBlocks: false, maxDistance: 24 }); if (g) loc.y = g.location.y + 1; } return { loc };
}

// ---------------------------------------------------------------- applying damage
let FORCED = null;
/** Applies exactly `dmg` hit points of harm. Fast multi-hits bypass the short vanilla immunity window. */
export function inflict(target, dmg, source, cause = "entityAttack") {
  if (!alive(target) || dmg <= 0) return 0; const h = target.getComponent("minecraft:health"), cur = h.currentValue; const inWindow = now() - (last.get(target.id) ?? -99) < 10;
  if (inWindow && !isPlayer(target) && cur - dmg > 0.5) { h.setCurrentValue(cur - dmg); pop(target, "hit_sparks", { color: "none", q: 0.6 }); return dmg; }
  if (inWindow && isPlayer(target)) { const f = shieldPlayer(target, dmg, source); if (f <= 0) return 0; if (cur - f > 0.5) { h.setCurrentValue(cur - f); return f; } }
  FORCED = { id: target.id, dmg }; let raw = inWindow ? 1e5 + (now() % 1000) * 10 : Math.max(1, dmg); if (raw < 1) raw = 1;
  try { target.applyDamage(raw, { cause, damagingEntity: ok(source) ? source : undefined }); } catch { /* target vanished */ } finally { FORCED = null; } last.set(target.id, now()); return dmg;
}
const gearCache = new Map(); const TYPE_FOR = { sword: "sword", spear: "spear", fist: "fist", palm: "fist", body: "fist", elemental: "staff", soul: "staff", forbidden: "staff" };
/** The best fitting weapon on the hotbar guides techniques, so holding a slip never costs power. */
export function weaponFactor(p, cat) {
  const type = TYPE_FOR[cat]; if (!type) return { mul: 1, focus: 0 }; const key = p.id + type; const c = gearCache.get(key); if (c && now() - c.at < 30) return c; let mul = 0, focus = 0, el = null; const inv = bag(p);
  for (let i = 0; i < 9; i++) { const s = inv.getItem(i), w = s && WEAPON[bare(s.typeId)]; if (!w || w.type !== type) continue; const k = w.atk * (1 + refineOf(s) * 0.06) * 0.034; if (k > mul) { mul = k; focus = w.focus; el = w.el; } }
  const r = { mul: 1 + mul - (mul === 0 && type === "sword" ? 0.15 : 0), focus, el, at: now() }; gearCache.set(key, r); return r;
}
/**
 * A player's technique, weapon art or lingering effect striking a target.
 * o: el, cat, tech, pierce (0..1), mul, crit (bonus), sure (no crit roll), dot (no procs), raw (skip modifiers)
 */
export function hit(p, target, base, o = {}) {
  if (!alive(target) || !ok(p)) return 0; const st = stats(p), d = data(p), rt = d.rt; const tp = isPlayer(target) ? { power: stats(target).power, def: 0, hp: 1, el: null } : profile(target);
  let sum = 1 + st.allDmg + affinity(st, o.el), mul = o.mul ?? 1; const cat = o.cat;
  if (o.melee) { sum += st.meleeDmg; if (o.sword) sum += st.swordDmg; if (o.fist) sum += st.bodyDmg; }
  else { const g = weaponFactor(p, cat); mul *= g.mul; sum += st.techDmg + g.focus; if (cat === "sword") sum += st.swordDmg; else if (cat === "fist" || cat === "palm" || cat === "body") sum += st.bodyDmg; else if (cat === "spear") sum += st.meleeDmg; else if (cat === "soul") sum += st.soulDmg; if (o.tech) mul *= MASTERY[rankOf(d.tech.known[o.tech] ?? 0)].dmg; }
  if (o.el === "fire" || o.el === "yang") sum += st.fireDmg; if (tp.el && OVERCOMES[o.el]?.includes(tp.el)) mul *= 1.2; if (tp.el && tp.el === o.el) mul *= 0.85;
  if (st.perk === "ember" && target.getComponent("minecraft:onfire")) mul *= 1.12; if (st.perk === "rime" && target.getEffect("slowness")) mul *= 1.1; if (st.perk === "phases") mul *= 1 + rt.phase.n * 0.08;
  const vx = vuln.get(target.id); if (vx && vx.until > now()) mul *= vx.mul;
  let crit = false; if (!o.dot && !o.sure && chance(st.crit + (o.crit ?? 0) + (o.melee && st.perk === "whetstone" ? 0.1 : 0))) { crit = true; mul *= 1 + st.critDmg; }
  const ratio = clamp(st.power / tp.power, 0.1, 8); const def = tp.def * (1 - (o.pierce ?? 0)); const dmg = (base * ratio * sum * mul * (1 - def) * rand(0.94, 1.06)) / tp.hp;
  return land(p, target, dmg, { ...o, crit });
}
function land(p, target, dmg, o) {
  const d = data(p), rt = d.rt, st = stats(p); if (isPlayer(target)) dmg *= 0.55; credit.set(target.id, { p: p.id, cat: o.cat ?? (o.melee ? "weapon" : ""), tech: o.tech, el: o.el, at: now() }); rt.combatAt = now(); rt.foe = target.id; rt.foeAt = now();
  const m = marks.get(target.id); if (m && m.until > now()) m.sum += dmg; const real = inflict(target, dmg, p);
  if (o.crit) { pop(target, "impact", { color: "light", size: 1.3 }); sound("random.orb", target.dimension, target.location, 0.35, 0.6); if (st.perk === "storm" && !o.arc) { const o2 = foesNear(p, target.dimension, target.location, 7, 6).find((e) => e.id !== target.id); if (o2) { beam(target.dimension, V.up(target.location, 1), V.up(o2.location, 1), "lightning", true); later(2, () => hit(p, o2, 6, { el: "lightning", dot: true, arc: true })); } } }
  if (!o.dot) { if (st.lifesteal > 0) heal(p, Math.min(4, real * st.lifesteal * (o.melee ? 1 : 0.6)), true); if (st.perk === "nineyin" && !o.melee) effect(target, "weakness", 60, 0); if (o.cat === "sword") gainIntent(p, 1.1); if (["fist", "palm", "body"].includes(o.cat)) gainBody(p, 0.5); }
  emit("dealt", p, target, real, o); return real;
}
/** A companion's skill: the beast's cultivation, the owner's bonuses, and credit to the owner. */
export function allyHit(p, e, target, base, o = {}) {
  if (!alive(target) || !ok(e) || !isFoe(p, target, true)) return 0; const f = profile(e), t = isPlayer(target) ? { power: stats(target).power, def: 0, hp: 1.8, el: null } : profile(target), st = stats(p); let mul = f.atk * (1 + st.beastDmg) * (1 + st.allDmg * 0.5) * (1 + f.r * 0.09); if (t.el && OVERCOMES[o.el]?.includes(t.el)) mul *= 1.2; const vx = vuln.get(target.id); if (vx && vx.until > now()) mul *= vx.mul;
  const dmg = (base * mul * clamp(f.power / t.power, 0.1, 8) * (1 - t.def) * rand(0.94, 1.06)) / t.hp; credit.set(target.id, { p: p.id, cat: "beast", el: o.el, at: now() }); const real = inflict(target, dmg, e); emit("dealt", p, target, real, { cat: "beast", el: o.el, dot: true }); return real;
}
/** Harm from a creature. Works on players, companions and summoned allies alike. */
export function foeHit(src, target, base, o = {}) {
  if (!alive(target)) return 0; const f = ok(src) ? profile(src) : { power: o.power ?? 1, atk: 1 }; const mul = f.atk * difficulty() * (o.mul ?? 1);
  if (isPlayer(target)) { const st = stats(target); const dmg = base * mul * clamp(f.power / st.power, 0.08, 5) * (1 - st.def * (1 - (o.pierce ?? 0))); data(target).rt.combatAt = now(); if (o.noDodge) data(target).rt.noDodge = now(); return inflict(target, dmg, src, o.cause ?? "entityAttack"); }
  const t = profile(target); return inflict(target, (base * mul * clamp(f.power / t.power, 0.1, 6)) / t.hp, src);
}
/** Scripted harm measured in fractions of maximum vitality: tribulations, trials, falling into the void. */
export function soulBurn(p, frac, cause = "magic") { if (!alive(p)) return 0; const h = hpOf(p); return inflict(p, Math.max(0.5, h.max * frac), undefined, cause); }
/** For a moment nothing can hurt a player: after a lost duel, a failed trial or tribulation, while blows still hang in the air. */
export const mercy = (p, ticks = 60) => { data(p).rt.mercyUntil = now() + ticks; };
export function heal(p, v, quiet = false) {
  if (!alive(p) || v <= 0) return 0; const pl = isPlayer(p); if (pl) { const st = stats(p); if (st.perk === "radiant") v *= 1.2; if (st.perk === "kindled" && !quiet) data(p).rt.kindled = now() + 160; if (buffOf(p, "cursed")) v *= 0.5; }
  const h = hpOf(p), b = h.cur; h.set(b + v); const T = pl ? data(p).rt.trib : null; if (T) T.cap = Math.max(T.cap ?? 0, Math.min(h.max, b + v)); if (!quiet && h.cur > b) { particle("heal", p.dimension, p.location, { color: "wood", radius: 0.8 }); } return v;
}
export function setShield(p, amount, sec, o = {}) { const st = stats(p); if (st.perk === "orevein") amount *= 1.25; data(p).rt.shield = { hp: amount, max: amount, until: now() + sec * 20, ...o }; sound("shield_on", p.dimension, p.location, 0.8); }

// ---------------------------------------------------------------- the player's side of every blow (runs inside a before-event: no world edits here)
export const guards = []; // extra listeners: (player, damage, source) => new damage | undefined
function shieldPlayer(p, dmg, src) {
  const d = data(p), rt = d.rt, st = stats(p); const t = now();
  for (const g of guards) { const r = g(p, dmg, src); if (r !== undefined) dmg = r; if (dmg <= 0) return 0; }
  if (st.perk === "voidstep" && rt.noDodge !== t && chance(0.08)) { soon(() => { particle("void_pull", p.dimension, V.up(p.location, 1), { color: "space", radius: 1.2 }); soundTo(p, "void_implode", 0.4, 1.6); }); return 0; }
  const sh = rt.shield; if (sh && sh.until > t && sh.hp > 0) { const a = Math.min(sh.hp, dmg); sh.hp -= a; dmg -= a; const broke = sh.hp <= 0; soon(() => { particle("impact", p.dimension, V.up(p.location, 1), { color: sh.color ?? "metal", size: broke ? 2 : 1 }); sound(broke ? "shield_break" : "shield_on", p.dimension, p.location, 0.6, 1.3); if (sh.onHit) sh.onHit(p, src, a, broke); }); if (broke) rt.shield = null; }
  return dmg;
}
const savers = []; /** Registers a last-moment rescue: fn(player, source) returns true when death was refused. */
export const onDying = (prio, fn) => { savers.push({ prio, fn }); savers.sort((a, b) => a.prio - b.prio); };
const WORLD_CAUSES = new Set(["fall", "drowning", "suffocation", "lava", "fire", "fireTick", "campfire", "soulCampfire", "magma", "contact", "freezing", "stalagmite", "stalactite", "flyIntoWall", "fallingBlock", "anvil", "blockExplosion", "entityExplosion", "lightning"]);

const onHurt = guard("damage", (ev) => {
  const t = ev.hurtEntity, src = ev.damageSource.damagingEntity, cause = ev.damageSource.cause; let dmg = ev.damage; const forced = FORCED && FORCED.id === t.id; const tick = now();
  if (isPlayer(t)) {
    const st = stats(t), rt = data(t).rt; if (rt.mercyUntil > tick && !["void", "selfDestruct", "starve"].includes(cause)) { ev.cancel = true; return; } if (forced) dmg = FORCED.dmg;
    else if (src && isPlayer(src)) { if (src.id !== t.id && !canFight(src, t)) { ev.cancel = true; return; } if (src.id !== t.id) dmg = weaponHit(src, t, ev) * 0.55 * (1 - st.def); }
    else if (src && src.typeId.startsWith("poti:")) { const f = profile(src); if (stunned(src) && cause === "entityAttack") { ev.cancel = true; return; } dmg = f.base * f.atk * difficulty() * clamp(f.power / st.power, 0.08, 5) * (1 - st.def); }
    else if (src) dmg = (dmg / Math.pow(st.power, 0.85)) * (1 - st.def * 0.5);
    else if (WORLD_CAUSES.has(cause)) { if (st.fireproof && ["fire", "fireTick", "magma", "campfire"].includes(cause)) { ev.cancel = true; return; } const r = data(t).core.r; if (cause === "fall" && (r >= 5 || buffOf(t, "light"))) { ev.cancel = true; return; } dmg /= 1 + r * 0.35; }
    if (src) { rt.combatAt = rt.hurtAt = tick; rt.lastFoe = src.id; }
    if (cause !== "starve" && cause !== "void" && cause !== "selfDestruct") dmg = shieldPlayer(t, dmg, src);
    if (dmg <= 0) { ev.cancel = true; last.set(t.id, tick); return; }
    const cur = hpOf(t).cur; if (dmg >= cur && cause !== "void" && cause !== "selfDestruct") for (const s of savers) if (s.fn(t, src, cause)) { ev.cancel = true; last.set(t.id, tick); return; }
    if (src && st.perk === "pureyang" && cause === "entityAttack" && !isPlayer(src)) soon(() => { if (alive(src)) { src.setOnFire(4); hit(t, src, 3, { el: "yang", dot: true }); } });
  } else {
    if (forced) dmg = FORCED.dmg;
    else if (src && isPlayer(src)) {
      if (t.matches({ families: ["poti_ally"] }) || t.typeId === "poti:npc") { ev.cancel = true; return; }
      if (cause === "projectile") { const st = stats(src), f = profile(t); dmg = (dmg * clamp(st.power / f.power, 0.1, 8) * (1 + st.allDmg) * (1 - f.def)) / f.hp; mark(src, t, "bow"); } else if (cause === "entityAttack" || cause === "maceSmash") dmg = weaponHit(src, t, ev); else if (cause === "thorns") dmg *= stats(src).power / profile(t).power;
    } else if (src) { const a = profile(src), f = profile(t); const base = a.vanilla ? dmg : a.base * a.atk; dmg = (base * clamp(a.power / f.power, 0.1, 6) * (1 - f.def)) / f.hp; if (stunned(src)) { ev.cancel = true; return; } if (a.owner) credit.set(t.id, { p: a.owner, cat: "beast", at: tick }); }
    else if (t.typeId.startsWith("poti:")) { const f = profile(t); if (WORLD_CAUSES.has(cause) || cause === "magic" || cause === "wither") dmg = Math.min(dmg, 4) / (f.power * f.hp) * (f.c?.type === "boss" ? 0.3 : 1); }
  }
  ev.damage = Math.max(0.01, dmg); last.set(t.id, tick);
});
function mark(p, t, cat) { const rt = data(p).rt; credit.set(t.id, { p: p.id, cat, at: now() }); rt.combatAt = now(); rt.foe = t.id; rt.foeAt = now(); }

/** Basic strikes with the held weapon, including sword paths and weapon spirits. */
function weaponHit(p, t, ev) {
  const st = stats(p), d = data(p), rt = d.rt, stack = held(p), w = stack && WEAPON[bare(stack.typeId)]; const f = isPlayer(t) ? { power: stats(t).power, def: 0, hp: 1, el: null } : profile(t); const isSword = w?.type === "sword" || !!stack?.typeId.endsWith("_sword"); const fist = !stack || w?.type === "fist"; const el = w?.el ?? "none"; const path = isSword ? d.tech.path : null;
  let base = ev.damage; if (w) base = Math.max(base, w.atk * 0.9) * (1 + refineOf(stack) * 0.06); if (!stack) base = Math.max(base, 2 + d.core.body * 0.9);
  let sum = 1 + st.allDmg + st.meleeDmg + affinity(st, el), mul = 1; if (isSword) sum += st.swordDmg; if (fist) sum += st.bodyDmg; if (f.el && OVERCOMES[el]?.includes(f.el)) mul *= 1.2; const t0 = now();
  let pierce = 0; if (path === "void") pierce = 0.35; if (path === "execution") { const h = hpOf(t); mul *= 1 + 0.45 * (1 - h.cur / h.max); } if (path === "azure_cloud") { if (t0 - rt.tempoAt > 60) rt.tempo = 0; rt.tempo = Math.min(8, rt.tempo + 1); rt.tempoAt = t0; mul *= 1 + rt.tempo * 0.025; } const primed = path === "primordial" && t0 - rt.lastAttackAt >= 60; if (primed) mul *= 3; rt.lastAttackAt = t0;
  const dom = buffOf(p, "domain"); if (dom && isSword) mul *= 1.4; if (st.perk === "ember" && t.getComponent("minecraft:onfire")) mul *= 1.12; if (st.perk === "rime" && t.getEffect("slowness")) mul *= 1.1; const vx = vuln.get(t.id); if (vx && vx.until > t0) mul *= vx.mul;
  const crit = chance(st.crit + (st.perk === "whetstone" ? 0.1 : 0)); if (crit) mul *= 1 + st.critDmg; const dmg = (base * clamp(st.power / f.power, 0.1, 8) * sum * mul * (1 - f.def * (1 - pierce)) * rand(0.94, 1.06)) / f.hp;
  mark(p, t, isSword ? "sword" : fist ? "fist" : w?.type ?? "weapon"); rt.hits++; const m = marks.get(t.id); if (m && m.until > t0) m.sum += dmg;
  soon(() => {
    if (!ok(p)) return; const l = ok(t) ? V.up(t.location, 1) : V.add(p.location, V.mul(V.face(p), 2)); const dim = p.dimension; gainQi(p, st.qiMax * (st.perk === "tempered" && rt.hits % 3 === 0 ? 0.045 : 0.012)); if (st.lifesteal) heal(p, Math.min(3, dmg * f.hp * st.lifesteal), true);
    if (isSword) { gainIntent(p, w ? 1 : 0.6); particle("slash", dim, V.up(l, -0.2), { color: el === "none" ? "sword" : el, radius: 1.5, yaw: p.getRotation().y }); if (rt.foe) learnBySword(p); } if (fist) { gainBody(p, 0.35); particle("impact", dim, l, { color: el === "none" ? "metal" : el, size: 0.9 }); } if (crit) { particle("impact", dim, l, { color: "light", size: 1.4 }); if (st.perk === "storm") { const o = foesNear(p, dim, l, 7, 6).find((e) => e.id !== t.id); if (o) { beam(dim, l, V.up(o.location, 1), "lightning", true); hit(p, o, 6, { el: "lightning", dot: true }); } } }
    if (alive(t) && w) weaponSpirit(p, t, w, st); if (primed) { burst(dim, l, "chaos", 2); sound("sword_draw", dim, l, 1, 0.7); }
    if (path === "shadow" && chance(0.25)) later(5, () => { if (!alive(t)) return; model("sword", dim, V.up(t.location, 1.4), { size: 0.9, life: 0.35, color: "dark", yaw: rand(360), pitch: 90 }); particle("slash", dim, V.up(t.location, 1), { color: "dark", radius: 1.6, yaw: rand(360) }); hitRaw(p, t, dmg * f.hp * 0.7); });
    if (path === "azure_cloud") { effect(p, "speed", 50, 0); if (rt.tempo >= 8 && t0 - (rt.qiSlash ?? -99) > 30) { rt.qiSlash = t0; emit("swordQi", p); } } emit("melee", p, t, dmg, { cat: isSword ? "sword" : fist ? "fist" : "weapon" });
  }); return dmg;
}
function hitRaw(p, t, dmg) { const f = isPlayer(t) ? { hp: 1 } : profile(t); credit.set(t.id, { p: p.id, cat: "sword", at: now() }); inflict(t, dmg / f.hp, p); }
function learnBySword(p) { const d = data(p); for (const id of d.tech.slots) if (id && chance(0.04)) gainMastery(p, id, 0.5); }
function weaponSpirit(p, t, w, st) {
  const dim = t.dimension, l = t.location; switch (w.el) {
    case "fire": case "yang": if (chance(0.3)) { t.setOnFire(3); particle("flame", dim, l, { color: "fire", radius: 0.5 }); } break;
    case "ice": slow(t, 1.6, 1); particle("frost", dim, l, { color: "ice", radius: 0.6, q: 0.6 }); break;
    case "lightning": if (chance(0.22)) { boltSmall(dim, l); hit(p, t, 4, { el: "lightning", dot: true }); } break;
    case "dark": if (chance(0.25)) { effect(t, "wither", 50, 0); particle("wisp", dim, l, { color: "dark", radius: 0.5 }); } break;
    case "space": if (chance(0.25)) { expose(t, 3, 1.15); particle("void_pull", dim, V.up(l, 1), { color: "space", radius: 1 }); } break;
    case "wind": if (chance(0.3)) effect(p, "speed", 40, 1); break; case "water": if (chance(0.25)) gainQi(p, st.qiMax * 0.02); break; case "light": if (chance(0.25)) heal(p, 1); break; case "earth": case "metal": if (chance(0.18)) stunFor(t, 0.6); break; case "wood": if (chance(0.2)) heal(p, 1); break; case "yin": if (chance(0.25)) effect(t, "weakness", 60, 0); break; default: }
}
function boltSmall(dim, l) { model("bolt", dim, l, { size: 0.7, life: 0.25, color: "lightning" }); particle("spark_bolt", dim, l, { color: "lightning", radius: 0.6 }); }

export const creditFor = (id) => { const c = credit.get(id); return c && now() - c.at < 300 ? c : undefined; };

export function startCombat() {
  world.beforeEvents.entityHurt.subscribe(onHurt);
  world.afterEvents.entityRemove.subscribe((ev) => { const id = ev.removedEntityId; later(40, () => forgetProfile(id)); });
  // Spears, and walkers of the void path, reach further than an arm.
  world.afterEvents.playerSwingStart.subscribe(guard("reach", (ev) => {
    const p = ev.player; emit("swing", p, ev.swingSource); if (ev.swingSource !== EntitySwingSource.Attack) return; const w = ev.heldItemStack && WEAPON[bare(ev.heldItemStack.typeId)]; const reach = w?.type === "spear" ? 5.5 : w?.type === "sword" && data(p).tech.path === "void" ? 6 : 0; if (!reach) return; const rt = data(p).rt; if (now() - (rt.reachAt ?? -99) < 8) return;
    const h = p.getEntitiesFromViewDirection({ maxDistance: reach, excludeFamilies: ["poti_fx", "inanimate"] }).find((x) => isFoe(p, x.entity, true)); if (!h || h.distance < 3.4) return; rt.reachAt = now(); try { h.entity.applyDamage(w.atk, { cause: "entityAttack", damagingEntity: p }); } catch (e) { report("reach", e); } beam(p.dimension, V.up(p.location, 1.3), V.up(h.entity.location, 1), w.el === "none" ? "sword" : w.el);
  }));
  // Refusing death: undying frames and plumes. Dreams, duels and trials register their own.
  onDying(50, (p) => { const st = stats(p), rt = data(p).rt; if (!(st.undying > 0) || now() - rt.undyingAt < 12000) return false; rt.undyingAt = now(); soon(() => { hpOf(p).set(hpOf(p).max * 0.45); effect(p, "resistance", 60, 3); ring(p.dimension, p.location, "yang", 5, 0.8); particle("feather", p.dimension, p.location, { color: "fire", radius: 1.4 }); sound("shield_break", p.dimension, p.location, 1, 0.7); p.sendMessage("§6Death looks at you, then at its list, and moves on. §7(ready again in 10 minutes)"); }); return true; });
}
