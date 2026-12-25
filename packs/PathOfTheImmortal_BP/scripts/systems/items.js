// What happens when a player uses one of the add-on's items.
import { world, ItemStack } from "@minecraft/server";
import { data, touch } from "../core/store.js";
import { stats, buff } from "../core/stats.js";
import { on, emit } from "../core/bus.js";
import { now, later, guard, chance, clamp, V, hpOf, effect, alive, round, pick, soon, ok, wait } from "../core/util.js";
import { particle, sound, soundTo, animate, burst, ring, telegraph, boltAt, model, healBurst, actionTitle } from "../core/fx.js";
import { ITEM, HERB, HERBS, PILL, PILL_QUALITY, RECIPES, RARITY, ARTIFACT, itemName } from "../data/items.js";
import { TECH, METHOD, TECHNIQUES, METHODS, TGRADES, CATEGORIES } from "../data/techniques.js";
import { REALMS, slotCount } from "../data/realms.js";
import { ELEMENTS } from "../data/destiny.js";
import { bare, full, useHeld, giveStack, held } from "../core/inv.js";
import { say, tip, gainCp, gainQi, gainBody, addDeviation, addInjury, gainInsight, gainMastery, gainAlchemy, alchemyRank, learnTech, knows } from "./progress.js";
import { castSlot, cast, cdLeft } from "./techniques.js";
import { hit, foesInCone, aimed, setShield, heal } from "./combat.js";
import { meditating, answer } from "./cultivation.js";
import { useDestiny } from "./destiny.js";
import { isListening } from "./answers.js";

// ---------------------------------------------------------------- manuals
export const artOf = (id) => (id.startsWith("method:") ? METHOD[id.slice(7)] : TECH[id] ?? METHOD[id]);
/** A manual whose technique is written on the item itself. */
export function makeManual(id) {
  const m = artOf(id), s = new ItemStack(`poti:manual_${m.grade}`, 1); s.setDynamicProperty("poti:tech", m.id); s.nameTag = `${TGRADES[m.grade].color}Manual: ${m.name}`; s.setLore([`§7${m.cat ? CATEGORIES[m.cat] + " technique" : "Cultivation method"} · ${ELEMENTS[m.el].color}${ELEMENTS[m.el].name}`, `§7Requires ${REALMS[m.realm].color}${REALMS[m.realm].name}`, `§7Study cost: §d${TGRADES[m.grade].insight} insight`]); return s;
}
/** What an unwritten manual of a grade turns out to hold: loose pages of common arts, never a secret of an inheritance, a guardian or a hidden quest. */
export function loosePages(p, grade) {
  const all = [...TECHNIQUES, ...METHODS].filter((t) => t.grade === grade && /^(shop|drop|bounty|sect:\w+:[0-2])/.test(t.src)); const fresh = all.filter((t) => !knows(p, t.id)), near = fresh.filter((t) => t.realm <= data(p).core.r + 1); return pick(near.length ? near : fresh.length ? fresh : all.length ? all : [TECH.golden_bell]);
}
export function artFromManual(p, stack) { const raw = stack.getDynamicProperty("poti:tech"); if (typeof raw === "string" && artOf(raw)) return artOf(raw); return loosePages(p, ITEM[bare(stack.typeId)].grade); }
/** Shared rule for learning anything: realm first, then insight. Returns "" on success. */
export function study(p, id, free = false) {
  const d = data(p), m = artOf(id); if (knows(p, m.id)) return "You already know this art."; if (d.core.r < m.realm) return `Your realm is too low. ${m.name} requires ${REALMS[m.realm].name}.`; const cost = free ? 0 : TGRADES[m.grade].insight; if (d.core.insight < cost) return `You need ${cost} insight to understand this (you have ${Math.floor(d.core.insight)}).`; d.core.insight -= cost; touch(p, "core"); learnTech(p, m.id); animate(p, "seal"); particle("rune_1", p.dimension, V.up(p.location, 1), { color: m.el, radius: 1.4 }); particle("qi_gather", p.dimension, p.location, { color: m.el, radius: 1.6 }); return "";
}
function useManual(p, stack) {
  const m = artFromManual(p, stack), d = data(p); if (!stack.getDynamicProperty("poti:tech")) { const w = makeManual(m.id); w.amount = 1; if (!useHeld(p, stack.typeId)) return; giveStack(p, w); say(p, `§7The loose pages fall into order: §f${m.name}§7. Open them again to study.`); return; } if (knows(p, m.id)) { if (!useHeld(p, stack.typeId)) return; if (TECH[m.id]) { gainMastery(p, m.id, 25 + TGRADES[m.grade].rank * 15); say(p, `§7You compare notes with yourself. ${m.name} mastery deepens.`); } else gainInsight(p, 8 + TGRADES[m.grade].rank * 5); return; }
  const why = study(p, m.id); if (why) { say(p, `${TGRADES[m.grade].color}${m.name}§r §7- ${m.desc}\n§c${why}`); soundTo(p, "page", 0.5, 0.7); return; } useHeld(p, stack.typeId); void d;
}

// ---------------------------------------------------------------- pills
/** Medicine lingers. Swallowing cultivation pills back to back wastes most of them. */
const residue = (rt) => { const t = now(); rt.tox = Math.max(0, (rt.tox ?? 0) - (t - (rt.toxAt ?? t)) / 1800); rt.toxAt = t; return rt.tox; };
export function swallow(p, pid, q) {
  const P = PILL[pid], Q = PILL_QUALITY[q], d = data(p), rt = d.rt, st = stats(p); if (P.effect === "break") { say(p, `§7${P.name} is swallowed during a breakthrough. §fCodex > Breakthrough§7.`); return false; } if (P.effect === "beast") { say(p, "§7Feed this to a companion: §fCodex > Beasts§7."); return false; }
  const slow = ["cp", "body", "insight"].includes(P.effect); const tox = slow ? residue(rt) : 0; const mul = Q.mult * (st.perk === "swordborn" ? 0.85 : 1) / (1 + tox * 0.45); const v = P.v * mul; const max = hpOf(p);
  switch (P.effect) {
    case "qi": gainQi(p, st.qiMax * Math.min(1, v / 100)); particle("qi_gather", p.dimension, p.location, { color: "water", radius: 1.4 }); break;
    case "heal": heal(p, v + max.max * 0.08 * Q.mult); break;
    case "cp": if (d.core.r === 0) { say(p, "§7Your meridians are still closed; most of it leaks away."); } gainCp(p, v * (1 + d.core.r * 0.25), "pill"); addDeviation(p, 2); particle("qi_stream", p.dimension, p.location, { color: "none", radius: 1.2 }); break;
    case "body": gainBody(p, v); effect(p, "weakness", 100, 0); effect(p, "nausea", 60); particle("ember", p.dimension, p.location, { color: "fire", radius: 0.8 }); break;
    case "calm": addDeviation(p, -v); particle("water", p.dimension, p.location, { color: "light", radius: 0.9 }); break;
    case "mend": addInjury(p, -v); healBurst(p); break;
    case "fury": buff(p, "fury", 180, { allDmg: 0.12 * Q.mult, crit: 0.04 * Q.mult }); burst(p.dimension, V.up(p.location, 1), "fire", 1.4); animate(p, "roar"); break;
    case "insight": gainInsight(p, v); model("halo", p.dimension, V.up(p.location, 2.2), { size: 0.9, life: 1.6, color: "yang", motion: "spin", speed: 2 }); break;
    default: return false;
  }
  if (slow) { rt.tox = tox + 1; if (tox > 0.8) tip(p, "§6Medicine still lingers in your blood; the effect is weaker.", 3); } soundTo(p, "random.eat", 0.7, 1.2); soundTo(p, "light_chime", 0.4, 1.2 + q * 0.1); emit("pill", p, pid, q); return true;
}

// ---------------------------------------------------------------- herbs
export const isKnownHerb = (p, id) => (data(p).craft.herbs[id] ?? 0) >= 1;
export function identify(p, id, quiet = false) {
  const h = HERB[id], c = data(p).craft; if (isKnownHerb(p, id)) return; c.herbs[id] = 1; touch(p, "craft"); gainAlchemy(p, 4 + h.tier * 4); gainInsight(p, h.tier, true); if (!quiet) { say(p, `§a${h.name} identified. §7${ELEMENTS[h.el].color}${ELEMENTS[h.el].name}§7 nature, tier ${h.tier}. ${h.lore}`); soundTo(p, "light_chime", 0.7, 1.3); } emit("identify", p, id);
}
function studyHerb(p, id) {
  const h = HERB[id], d = data(p); if (isKnownHerb(p, id)) { const uses = RECIPES.filter((r) => r.need[id] && (r.known || d.craft.recipes.includes(r.pill))).map((r) => itemName(r.pill)); say(p, `§a${h.name} §7- ${ELEMENTS[h.el].color}${ELEMENTS[h.el].name}§7, tier ${h.tier}. ${uses.length ? `Used in: §f${uses.join(", ")}` : "You know no recipe that uses it yet."}`); return; }
  if (!useHeld(p, id)) return; const seen = d.craft.herbs[id] ?? 0, k = clamp(0.62 + alchemyRank(d.craft.xp) * 0.13 + d.core.attrs.comprehension * 0.002 - h.tier * 0.13 + seen, 0.12, 1); if (chance(k)) { identify(p, id); return; }
  d.craft.herbs[id] = Math.min(0.9, seen + 0.22); touch(p, "craft"); const side = pick([["poison", 80, "Your tongue goes numb."], ["nausea", 120, "The horizon tilts."], ["slowness", 100, "Your feet forget you."], ["hunger", 160, "Your stomach files a complaint."], ["blindness", 50, "Everything is very dark and slightly minty."]]); effect(p, side[0], side[1], 0); say(p, `§7You taste it. ${side[2]} §8(You learn a little about the herb.)`); soundTo(p, "pill_fail", 0.4, 1.4);
}
export const herbKnown = HERBS.map((h) => h.id);

// ---------------------------------------------------------------- talismans
/** Set by systems/beasts.js and systems/sect.js. */ export const hooks = { /** @type {any} */ contract: null, /** @type {any} */ home: null, /** @type {any} */ codex: null, /** @type {any} */ foundSect: null, /** @type {any} */ door: null };
const TALIS = {
  fire_talisman(p) { const f = V.face(p), l = V.add(V.up(p.location, 1), V.mul(f, 2)); sound("fire_burst", p.dimension, l, 0.9, 1.2); for (let i = 0; i < 3; i++) later(i * 2, () => particle("flame", p.dimension, V.add(p.location, V.mul(f, 2 + i * 1.8)), { color: "fire", radius: 0.8 + i * 0.5 })); burst(p.dimension, l, "fire", 1.4); for (const e of foesInCone(p, 7, 70)) { hit(p, e, 11, { el: "fire", dot: true }); e.setOnFire(4); } },
  thunder_talisman(p) { const t = aimed(p, 24, 20); if (!t) { tip(p, "§7The thunder needs someone to fall on."); return false; } telegraph(p.dimension, t.location, 2, 0.4, [1, 0.9, 0.3]); later(8, () => { const l = ok(t) ? t.location : p.location; boltAt(p.dimension, l, "lightning", 1.4); if (alive(t)) hit(p, t, 36, { el: "lightning", sure: true }); }); },
  shield_talisman(p) { setShield(p, hpOf(p).max * 0.4, 12, { color: "water" }); model("mirror", p.dimension, p.location, { size: 1, life: 0.6, color: "water", yaw: p.getRotation().y }); },
  cleansing_talisman(p) { for (const e of ["poison", "wither", "weakness", "slowness", "blindness", "nausea", "hunger", "darkness", "mining_fatigue"]) try { p.removeEffect(e); } catch { /* none */ } addDeviation(p, -8); p.extinguishFire(); particle("water", p.dimension, p.location, { color: "light", radius: 1.2 }); sound("heal", p.dimension, p.location, 0.8, 1.2); },
  contract_talisman(p) { hooks.contract?.(p, aimed(p, 10, 25)); return false; },
  escape_talisman(p) { escape(p); return false; },
};
async function escape(p) {
  const d = data(p), rt = d.rt; if (rt.trib || rt.duel || rt.session || rt.busy) { tip(p, "§7The talisman will not burn here."); return; } if (rt.escaping) return; rt.escaping = true; const from = { ...p.location }; soundTo(p, "void_implode", 0.6, 1.4); say(p, "§aThe talisman smoulders. Stand still for three breaths.");
  try { for (let i = 0; i < 6; i++) { particle("rune_2", p.dimension, V.up(p.location, 0.2), { color: "wood", radius: 1 + i * 0.1 }); await wait(10); if (!ok(p) || !alive(p)) return; if (V.dist(p.location, from) > 1.6) { tip(p, "§7You moved. The talisman goes out."); return; } } if (!useHeld(p, "escape_talisman")) return; const to = hooks.home?.(p) ?? { loc: world.getDefaultSpawnLocation(), dim: "minecraft:overworld" }; burst(p.dimension, V.up(p.location, 1), "wood", 1.6); p.teleport(to.loc, { dimension: world.getDimension(to.dim) }); effect(p, "slow_falling", 200); soundTo(p, "wind_gust", 0.8); } finally { rt.escaping = false; }
}

// ---------------------------------------------------------------- dispatch
/** Functional blocks and people answer first; the held item should not go off at the same time. */
export const holdUse = (p) => { data(p).rt.useHold = now() + 6; };
const onUse = guard("item use", (ev) => {
  const p = ev.source, id = bare(ev.itemStack.typeId), it = ITEM[id]; const d = data(p), rt = d.rt; if (isListening(p)) { emit("useAnswer", p); return; } if (meditating(p)) { const q = rt.med.pulse; if (rt.med.ritual || (q && !q.done) || id !== "codex") { answer(p); return; } } if (!it) return; if ((rt.useHold ?? 0) > now()) return; if (rt.useAt === now()) return; rt.useAt = now(); if (d.core.v && !alive(p)) return;
  switch (it.kind) {
    case "tool": if (id === "codex") hooks.codex?.(p); else if (p.isSneaking) cycle(p); else { const s = d.tech.sel; castSlot(p, s < slotCount(d.core.r) ? s : 0); } return;
    case "slip": castSlot(p, it.slot); return;
    case "currency": absorbStone(p, id, it); return;
    case "core": if (d.core.r === 0) { say(p, "§7You have no Qi with which to refine it yet."); return; } if (!useHeld(p, id)) return; gainCp(p, it.cp, "core"); addDeviation(p, 3 + it.rarity * 1.5); burst(p.dimension, V.up(p.location, 1), "earth", 1.2); particle("qi_stream", p.dimension, p.location, { color: "earth", radius: 1.2 }); sound("beast_growl", p.dimension, p.location, 0.5, 1.3); say(p, `§6+${it.cp} cultivation §8from the core. Its owner is not happy about it.`); emit("core", p, id); return;
    case "pill": if (swallow(p, it.pill, it.q)) useHeld(p, id); return;
    case "manual": useManual(p, held(p) ?? ev.itemStack); return;
    case "herb": studyHerb(p, id); return;
    case "destiny": useDestiny(p, id); return;
    case "artifact": wear(p, id); return;
    case "talisman": { if ((rt.talAt ?? -99) > now()) return; rt.talAt = now() + 12; animate(p, "cast"); if (TALIS[id]?.(p) !== false) { useHeld(p, id); emit("talisman", p, id); } return; }
    case "material": if (id === "sect_founding_token") hooks.foundSect?.(p); else if (id === "jade_key") hooks.door?.(p); else say(p, `${RARITY[it.rarity].color}${it.name}§7 - ${it.lore}`); return;
    default: return;
  }
});
function absorbStone(p, id, it) { const d = data(p); if (d.core.r === 0) { say(p, "§7Cold, beautiful, and quite useless to someone without open meridians. Merchants like them."); return; } if (!useHeld(p, id)) return; gainQi(p, stats(p).qiMax * it.qi * 0.03); gainCp(p, { 1: 1.2, 10: 8, 100: 45, 1000: 220 }[it.value], "stone"); particle("qi_gather", p.dimension, p.location, { color: "water", radius: 1 }); soundTo(p, "light_chime", 0.35, 1.5); }
export function cycle(p) { const d = data(p), n = slotCount(d.core.r); for (let i = 1; i <= n; i++) { const s = (d.tech.sel + i) % n; if (d.tech.slots[s]) { d.tech.sel = s; break; } } touch(p, "tech"); const t = TECH[d.tech.slots[d.tech.sel]]; tip(p, t ? `§fSeal: ${ELEMENTS[t.el].color}${t.name}` : "§7No technique inscribed.", 1.8); soundTo(p, "page", 0.4, 1.4); }
export function wear(p, id, slot) {
  const d = data(p), a = ARTIFACT[id]; if (!useHeld(p, id)) return; const s = slot ?? (!d.gear.art[0] ? 0 : d.core.r >= 6 && !d.gear.art[1] ? 1 : 0); const old = d.gear.art[s]; d.gear.art[s] = id; touch(p, "gear"); if (old) giveStack(p, new ItemStack(full(old), 1)); say(p, `${RARITY[a.r].color}${a.name}§7 equipped. §f${a.text}${old ? `\n§7${ARTIFACT[old].name} returns to your bag.` : ""}`); sound("temple_bell", p.dimension, p.location, 0.6, 1.4); particle("ring_wave", p.dimension, p.location, { color: "yang", radius: 2, time: 0.5 });
}
export function takeOff(p, s) { const d = data(p), id = d.gear.art[s]; if (!id) return; d.gear.art[s] = null; touch(p, "gear"); giveStack(p, new ItemStack(full(id), 1)); }
export function startItems() { world.afterEvents.itemUse.subscribe(onUse); on("realm", (p) => { residue(data(p).rt); }); }
void cast; void cdLeft; void round; void soon; void ring; void actionTitle; void TECHNIQUES;
