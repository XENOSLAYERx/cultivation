// Rewards for defeating creatures. Everyone who took part earns their own; nobody can take another player's share.
import { world, ItemStack } from "@minecraft/server";
import { data, touch } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { chance, randInt, clamp, guard, players, V, pick, later, ok, isPlayer } from "../core/util.js";
import { particle, sound, pop } from "../core/fx.js";
import { CREATURE, VARIANTS, MANUAL_POOLS } from "../data/creatures.js";
import { full, giveStack, bare } from "../core/inv.js";
import { itemName } from "../data/items.js";
import { powerOf } from "../data/realms.js";
import { profile, creditFor, foesNear } from "./combat.js";
import { gainCp, gainInsight, gainQi, addKarma, tip } from "./progress.js";
import { makeManual, artOf } from "./items.js";

const nearby = []; /** Party members who share a kill: fn(player) => players */ export const onShare = (fn) => nearby.push(fn);
/** Turns a drop entry into item stacks; manuals are rolled from their pool, preferring arts the player lacks. */
export function rollDrop(p, [id, ch, lo, hi, pool], luck = 0, mul = 1) {
  if (!chance(ch * mul * (1 + clamp(luck, -20, 120) * 0.004))) return null; if (id === "manual") { const list = MANUAL_POOLS[pool] ?? MANUAL_POOLS.wander; const d = data(p); const fresh = list.filter((x) => { const a = artOf(x); return !(a.id in d.tech.known) && !d.core.methods.includes(a.id); }); return makeManual(pick(fresh.length ? fresh : list)); } return new ItemStack(full(id), Math.max(1, randInt(lo, hi)));
}
/** Fighting the same kind over and over teaches less and less; a new day clears the memory. */
function staleness(p, type) { const rt = data(p).rt; rt.kin ??= {}; const k = (rt.kin[type] = (rt.kin[type] ?? 0) + 1); return k <= 12 ? 1 : Math.max(0.25, 1 - (k - 12) * 0.04); }
export const levelFactor = (mine, theirs) => clamp(Math.pow(theirs / mine, 1.1), 0.08, 1.8);
export function rewardKill(p, e, f, info, share = 1) {
  const c = f.c, d = data(p), st = stats(p); const id = c.id, v = VARIANTS[f.variant] ?? VARIANTS[0]; const k = levelFactor(st.power, f.power) * share * (f.variant ? 2.5 : 1) * (f.elite && f.elite !== "summon" ? 2 : 1); d.log.kills[id] = (d.log.kills[id] ?? 0) + 1; touch(p, "log");
  if (f.elite !== "summon") { const cp = c.cp * k * staleness(p, id) * (1 + f.r * 0.12); if (d.core.r > 0 || d.core.examined) gainCp(p, cp, "kill"); if (k >= 0.55) gainInsight(p, (0.25 + f.r * 0.12) * (f.variant ? 5 : 1), true); const got = []; for (const drop of c.drops ?? []) { const s = rollDrop(p, drop, st.luck, k < 0.2 ? 0.4 : f.variant ? 1.8 : 1); if (s) got.push(s); } if (f.variant) got.push(new ItemStack(full(f.r >= 6 ? "beast_core_grand" : f.r >= 3 ? "beast_core_fine" : "beast_core_minor"), f.variant)); for (const s of got) giveStack(p, s); if (got.some((s) => !["spirit_stone", "bandit_token"].includes(bare(s.typeId)))) tip(p, `§7Found ${got.map((s) => `§f${s.amount > 1 ? s.amount + "x " : ""}${s.nameTag ?? itemName(s.typeId)}`).join("§7, ")}`, 3); }
  if (st.perk === "nightfall") gainQi(p, st.qiMax * 0.06); if (["demon_cultivator", "bandit", "bandit_archer", "corrupted_immortal"].includes(id) && chance(0.15)) addKarma(p, 1); void v; emit("kill", p, { id, type: c.type, variant: f.variant, elite: f.elite, r: f.r, cat: info?.cat, tech: info?.tech, el: info?.el, loc: e.loc, dim: e.dim });
}
export function startLoot() {
  world.afterEvents.entityDie.subscribe(guard("kill reward", (ev) => {
    const e = ev.deadEntity; if (isPlayer(e)) { emit("playerDied", e, ev.damageSource.damagingEntity); return; } const type = e.typeId; if (!type.startsWith("poti:")) { const src = ev.damageSource.damagingEntity; if (src && isPlayer(src) && e.matches({ families: ["monster"] })) { const d = data(src); if (d.core.r > 0) gainCp(src, 1.5 * levelFactor(stats(src).power, 1), "kill"); emit("killVanilla", src, type); } return; } const f = profile(e), c = f.c ?? CREATURE[type]; if (!c || c.ally) return; if (e.matches({ families: ["poti_ally"] })) { emit("companionDied", e); return; }
    const loc = { ...e.location }, dim = e.dimension, info = creditFor(e.id); const where = { loc, dim: dim.id }; pop(e, "wisp", { color: f.el ?? "none", radius: 0.7 }); emit("creatureDied", e, f, info, loc, dim); if (c.type === "boss") return; const p = info && players().find((q) => q.id === info.p); if (!p) return;
    const team = new Set([p]); for (const fn of nearby) for (const q of fn(p)) if (ok(q) && q.dimension.id === dim.id && V.dist(q.location, loc) < 40) team.add(q); const share = team.size > 1 ? 0.75 : 1; for (const q of team) rewardKill(q, where, f, info, share);
    if (stats(p).perk === "ember" && (info.el === "fire" || e.getComponent("minecraft:onfire"))) later(2, () => { if (!ok(p)) return; particle("flame", dim, loc, { color: "fire", radius: 1.6 }); for (const o of foesNear(p, dim, loc, 3.5, 4)) o.setOnFire(4); }); sound("random.orb", dim, loc, 0.25, 0.8);
  }));
}
void powerOf;
