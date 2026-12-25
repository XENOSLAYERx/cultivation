// Rewards for defeating creatures. Everyone who took part earns their own; nobody can take another player's share.
import { world, ItemStack } from "@minecraft/server";
import { data, touch } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { chance, randInt, weighted, clamp, guard, players, V, pick, later, ok, isPlayer } from "../core/util.js";
import { particle, sound, pop } from "../core/fx.js";
import { CREATURE, VARIANTS, MANUAL_POOLS } from "../data/creatures.js";
import { full, giveStack, bare, give, giveStones } from "../core/inv.js";
import { itemName, ITEMS, ITEM, RARITY } from "../data/items.js";
import { powerOf } from "../data/realms.js";
import { profile, creditFor, foesNear } from "./combat.js";
import { gainCp, gainInsight, gainQi, addKarma, tip, say } from "./progress.js";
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

// ---------------------------------------------------------------- jade coffers
/** What a coffer of a given tier (0-11, roughly the realm it belongs to) holds. Rarity rises by half a step per tier. */
export function cofferLoot(p, tier) {
  const top = clamp(1 + tier * 0.5, 1, 6), out = []; const near = (kind, ban = []) => ITEMS.filter((i) => i.kind === kind && i.rarity <= top + 0.01 && i.rarity >= top - 2 && !ban.includes(i.id)); const kinds = [["herb", 3], ["pill", 3.2], ["material", 2.6], ["talisman", 2], ["weapon", 0.5], ["armor", 0.8], ["artifact", 0.3], ["core", 1.2]]; const n = 2 + (chance(0.4) ? 1 : 0) + (tier >= 6 ? 1 : 0);
  for (let i = 0; i < n; i++) { let list = [], k; for (let t = 0; t < 6 && !list.length; t++) { k = weighted(kinds, (x) => x[1])[0]; list = near(k, ["bandit_token", "sect_founding_token", "emperor_seal_fragment", "jade_key", "memory_shard", "immortal_ascension_pill"]); } if (!list.length) continue; const it = pick(list); const many = ["weapon", "armor", "artifact"].includes(k) ? 1 : Math.max(1, randInt(1, 2 + Math.floor((top - it.rarity) * 1.5))); out.push([it.id, k === "pill" ? 1 : many]); }
  if (chance(0.16)) out.push(["manual", 1]); if (chance(0.05 + tier * 0.012)) out.push(["jade_key", 1]); if (tier >= 4 && chance(0.03 + tier * 0.008)) out.push([pick(["root_dew", "marrow_lotus", "enlightenment_leaf", "bloodline_fragment"]), 1]); return out;
}
export function openCoffer(p, block, tier, first) {
  const at = V.add(block.location, { x: 0.5, y: 0.6, z: 0.5 }), d = data(p); sound("stone_grind", block.dimension, at, 0.8, 1.2); particle("treasure", block.dimension, at, { color: "yang", radius: 0.6 }); d.log.boxes++; touch(p, "log"); const list = cofferLoot(p, tier); const k = `first_${first?.id}`; if (first && !d.misc[k]) { d.misc[k] = 1; touch(p, "misc"); for (const [i, n] of Object.entries(first.items)) list.unshift([i, n]); }
  later(8, () => { if (!ok(p)) return; const got = []; const v = Math.round(6 * Math.pow(1.62, tier) * (0.7 + Math.random() * 0.8)); giveStones(p, v); got.push(`§b${v} spirit stones' worth`); for (const [id, n] of list) { if (id === "manual") { const s = rollDrop(p, ["manual", 9, 1, 1, tier >= 9 ? "heaven" : tier >= 6 ? "abyss" : tier >= 5 ? "battlefield" : tier >= 3 ? "crimson" : "wander"], 0, 1); if (s) { giveStack(p, s); got.push(`§6${s.nameTag ?? "a technique manual"}`); } } else { give(p, id, n); got.push(`${RARITY[ITEM[id]?.rarity ?? 1].color}${n > 1 ? n + "x " : ""}${itemName(id)}`); } } say(p, `§eThe coffer opens. §7You find ${got.join("§7, ")}§7.`); sound("light_chime", block.dimension, at, 0.9); emit("coffer", p, tier); });
}
