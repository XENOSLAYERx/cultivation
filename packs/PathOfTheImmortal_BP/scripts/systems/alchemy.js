// Alchemy and forging. Both are short games of attention played above the hotbar, never a hidden dice roll.
import { ItemStack } from "@minecraft/server";
import { data, touch } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { now, V, clamp, wait, ok, alive, rand, chance, pick } from "../core/util.js";
import { particle, sound, soundTo, burst, model, animate, actionTitle } from "../core/fx.js";
import { RECIPES, RECIPE, PILL, PILL_QUALITY, HERB, HERBS, ITEM, WEAPON, FORGE, ALCHEMY_RANKS, itemName } from "../data/items.js";
import { REALMS } from "../data/realms.js";
import { bare, full, give, giveStack, hasAll, takeAll, take, count, held, refineOf, setRefine, pay, purse } from "../core/inv.js";
import { say, tip, gainAlchemy, alchemyRank, gainInsight } from "./progress.js";
import { isKnownHerb, identify } from "./items.js";
import { onSwingAnswer } from "./answers.js";

export const knowsRecipe = (p, pill) => !!RECIPE[pill].known || data(p).craft.recipes.includes(pill);
export function learnRecipe(p, pill, quiet = false) { if (knowsRecipe(p, pill)) return false; data(p).craft.recipes.push(pill); touch(p, "craft"); if (!quiet) { say(p, `§2Recipe learned: §f${itemName(pill)}`); soundTo(p, "page"); } emit("recipe", p, pill); return true; }
/** Pill quality from precision 0..1. -1 means the batch is lost. */
export function qualityOf(x) { return x >= 0.93 ? 3 : x >= 0.8 ? 2 : x >= 0.62 ? 1 : x >= 0.36 ? 0 : -1; }
/** What helps or hurts before the first flame is lit. Shown in the furnace menu. */
export function brewBonus(p, r) { const d = data(p), st = stats(p), rank = alchemyRank(d.craft.xp); const parts = [["Alchemy rank", clamp((rank - r.rank) * 0.035, -0.18, 0.14)], ["Difficulty", -(r.diff - 1) * 0.014], ["Sect, root and treasures", st.alchemy * 0.45], ["Comprehension", (d.core.attrs.comprehension - 10) * 0.0009], ["Practice with this pill", Math.min(0.08, (d.craft.made?.[r.pill] ?? 0) * 0.008)]]; return { total: parts.reduce((s, x) => s + /** @type {number} */ (x[1]), 0), parts: parts.filter((x) => Math.abs(/** @type {number} */ (x[1])) > 0.002) }; }
export const maxBatch = (p) => 1 + Math.min(3, alchemyRank(data(p).craft.xp));

const HEATS = [["Gathering heat", "§6", 0.52, 0.17], ["Settling heat", "§b", 0.34, 0.13], ["Flaring heat", "§c", 0.72, 0.11]];
function gauge(t, lo, hi) { const n = 21; let s = ""; for (let i = 0; i < n; i++) { const v = (i + 0.5) / n; s += Math.abs(v - t) < 0.5 / n + 0.001 ? "§f█" : v >= lo && v <= hi ? "§a█" : v > 0.92 ? "§4█" : "§8█"; } return s; }
/**
 * Three heats. Every tap feeds the fire, the furnace cools by itself, sneaking opens the vent.
 * Returns precision 0..1, or -1 when the player walks away or the furnace overheats.
 */
export async function threeHeats(p, at, diff, ease = 0) {
  const d = data(p), rt = d.rt; let t = 0.2, v = 0, over = 0; const off = onSwingAnswer(p, () => { v += 0.034; particle("ember", p.dimension, V.up(at, 0.6), { color: "fire", radius: 0.3 }); soundTo(p, "random.fizz", 0.12, 1.6); }); const scores = []; const assist = d.set.pulseHelp ? 0.05 : 0;
  try { for (const [i, [name, color, mid, half0]] of /** @type {any[][]} */ (HEATS).entries()) { const half = clamp(half0 + ease + assist - diff * 0.0055, 0.055, 0.24); let c = mid, good = 0, n = 0; const T = 62, drift = rand(0, 6); soundTo(p, "furnace", 0.7, 0.8 + i * 0.2);
    for (let k = 0; k < T; k++) { if (!ok(p) || !alive(p) || V.dist(p.location, at) > 5.5) { tip(p, "§7You leave the furnace, and the furnace leaves you."); return -1; } if (now() - rt.combatAt < 20) { tip(p, "§cThe fight ruins your concentration."); return -1; }
      c = mid + Math.sin(k * 0.07 * (1 + diff * 0.05) + drift) * (0.05 + diff * 0.009); v -= 0.0042 + t * 0.0022; if (p.isSneaking) v -= 0.012; v *= 0.86; t = clamp(t + v, 0, 1); const lo = c - half, hi = c + half; if (k > 9) { n++; const e = Math.abs(t - c); good += e <= half ? 1 : clamp(1 - (e - half) / 0.12, 0, 1) * 0.5; } if (t > 0.92) { if (++over > 14) { sound("pill_fail", p.dimension, at, 1); burst(p.dimension, V.up(at, 0.8), "fire", 1.8); return -1; } } else over = Math.max(0, over - 1);
      rt.lineOverride = `${gauge(t, lo, hi)}\n${color}${name} §7${i + 1}/3 · tap: fire${i === 1 ? " · sneak: vent" : ""}`; if (k % 10 === 0) { particle("flame", p.dimension, V.up(at, 0.15), { color: i === 1 ? "water" : "fire", radius: 0.3, q: 0.5 }); if (k % 20 === 0) particle("incense", p.dimension, V.up(at, 1.1), { color: "none", radius: 0.4 }); } await wait(2); }
    scores.push(good / Math.max(1, n)); soundTo(p, scores[i] > 0.75 ? "pulse_perfect" : scores[i] > 0.45 ? "pulse" : "pulse_miss", 0.8); }
  } finally { off(); rt.lineOverride = null; } return scores.reduce((a, b) => a + b, 0) / 3;
}

/** Refines a known recipe. auto: number replaces the game (tests). */
export async function brew(p, at, pill, batch = 1, auto) {
  const d = data(p), rt = d.rt, r = RECIPE[pill]; if (!r || !knowsRecipe(p, pill)) return "You do not know this recipe."; if (rt.busy) return "Your hands are full."; batch = clamp(batch, 1, maxBatch(p)); const miss = Object.keys(r.need).find((h) => HERB[h] && !isKnownHerb(p, h)); if (miss) return `You have not identified ${itemName(miss)} yet. Use it in your hand to study it.`; const need = Object.fromEntries(Object.entries(r.need).map(([k, n]) => [k, n * batch])); if (!takeAll(p, need)) return "You lack the ingredients."; rt.busy = true;
  try { particle("ember", p.dimension, V.up(at, 0.7), { color: "wood", radius: 0.5 }); const raw = auto ?? await threeHeats(p, at, r.diff + (batch - 1) * 0.7, stats(p).alchemy * 0.12); if (!ok(p)) return ""; const x = raw < 0 ? -1 : clamp(raw * 0.92 + brewBonus(p, r).total + (chance(clamp(stats(p).luck, 0, 100) * 0.002) ? 0.08 : 0) + 0.04, 0, 1); const q = raw < 0 ? -1 : qualityOf(x); d.craft.brews++; d.craft.made ??= {};
    if (q < 0) { say(p, pick(["§7The mixture turns grey and sighs.", "§7What comes out is round, technically.", "§7Granny Mo would have words. You are glad she is not here."]) + " §8(You still learn something.)"); gainAlchemy(p, 3 + r.diff * 1.5); sound("pill_fail", p.dimension, at, 0.8); for (const [k, n] of Object.entries(need)) if (HERB[k] && n > 1) give(p, k, Math.floor(n / 3)); emit("craftFail", p, pill); return ""; }
    const extra = d.sect.id === "verdant" && chance(0.35) ? 1 : 0; const n = r.yield * batch + extra; give(p, pill + PILL_QUALITY[q].key, n); d.craft.made[pill] = (d.craft.made[pill] ?? 0) + batch; if (q === 3) d.craft.perfect++; touch(p, "craft"); gainAlchemy(p, (6 + r.diff * 4) * [1, 1.25, 1.6, 2.2][q] * (0.6 + batch * 0.4)); if (q >= 2) gainInsight(p, q * 1.5 + r.diff * 0.4); say(p, `§a${n}x ${PILL_QUALITY[q].color}${PILL_QUALITY[q].name} ${PILL[pill].name}§a. §7(precision ${Math.round(x * 100)}%)`); actionTitle(p, "", `${PILL_QUALITY[q].color}${PILL_QUALITY[q].name}`, 2, 26, 10);
    sound("pill_done", p.dimension, at, 1, 0.9 + q * 0.12); model("orb", p.dimension, V.up(at, 1.2), { size: 0.5 + q * 0.12, life: 1.6, color: ["none", "wood", "water", "yang"][q], motion: "rise", height: 0.8, speed: 1 }); particle(q >= 2 ? "treasure" : "qi_gather", p.dimension, V.up(at, 1.2), { color: ["none", "wood", "water", "yang"][q], radius: 0.7 }); emit("craft", p, pill, q, n); return "";
  } finally { rt.busy = false; }
}

// ---------------------------------------------------------------- research: combining what the forest never planted together
export const RESEARCH_ITEMS = () => [...HERBS.map((h) => h.id), "beast_core_minor", "beast_core_fine", "beast_core_grand", "beast_core_sovereign", "crimson_crystal", "frost_essence", "war_spirit_shard", "ape_heart", "void_crystal", "heaven_dew"];
/** How close a mixture is to a recipe: 1 is exact. */
function likeness(mix, need) { const ks = new Set([...Object.keys(mix), ...Object.keys(need)]); let same = 0, all = 0; for (const k of ks) { const a = mix[k] ?? 0, b = need[k] ?? 0; same += Math.min(a, b); all += Math.max(a, b); } return same / all; }
export async function research(p, at, mix, auto) {
  const d = data(p), rt = d.rt; const total = Object.values(mix).reduce((a, b) => a + b, 0); if (Object.keys(mix).length < 2 || total < 2) return "Combine at least two different things."; if (!hasAll(p, mix)) return "You do not have all of that."; if (rt.busy) return "Your hands are full."; const key = Object.entries(mix).sort().map(([k, n]) => k + n).join("+"); takeAll(p, mix); let best = null, score = 0; for (const r of RECIPES) { if (r.known || knowsRecipe(p, r.pill)) continue; const k = likeness(mix, r.need); if (k > score) { score = k; best = r; } }
  rt.busy = true; try { const raw = auto ?? await threeHeats(p, at, 4, 0.03); if (!ok(p)) return ""; d.craft.tries = [key, ...d.craft.tries.filter((x) => x !== key)].slice(0, 40); touch(p, "craft"); for (const h of Object.keys(mix)) if (HERB[h] && !isKnownHerb(p, h) && chance(0.6)) identify(p, h);
    if (best && score >= 0.999 && raw > 0.3) { if (alchemyRank(d.craft.xp) + 1 < best.rank) { say(p, `§dSomething enormous almost happens. §7You have found a true formula, but your hands are not steady enough for it. §8(needs ${ALCHEMY_RANKS[best.rank - 1].name})`); gainAlchemy(p, 14); return ""; } actionTitle(p, "§6Discovery!", `§f${itemName(best.pill)}`, 6, 60, 20); sound("break_success", p.dimension, at, 1, 1.2); particle("treasure", p.dimension, V.up(at, 1.2), { color: "yang", radius: 1.4 }); learnRecipe(p, best.pill); give(p, best.pill, 1); gainAlchemy(p, 40 + best.diff * 12); gainInsight(p, 6 + best.diff * 2); emit("discovery", p, best.pill); return ""; }
    if (best && score >= 0.55) { const right = Object.keys(mix).filter((k) => best.need[k]).map(itemName), wrong = Object.keys(mix).filter((k) => !best.need[k]).map(itemName); say(p, `§eThe fire turns gold for a heartbeat. §7So close. ${right.length ? `§a${right.join(", ")}§7 wanted to be there${wrong.length ? `; §c${wrong.join(", ")}§7 did not` : ", but in different numbers"}.` : ""}`); gainAlchemy(p, 14); soundTo(p, "light_chime", 0.7, 0.8); return ""; }
    if (chance(0.45)) { burst(p.dimension, V.up(at, 0.9), "fire", 2); sound("fire_burst", p.dimension, at, 1, 0.8); p.applyDamage(2); say(p, "§cIt explodes. §7This is called research."); } else { sound("pill_fail", p.dimension, at, 0.8); say(p, "§7The result is brown, and warm, and best left undescribed."); } gainAlchemy(p, 6); emit("craftFail", p, null); return "";
  } finally { rt.busy = false; }
}

// ---------------------------------------------------------------- the forge
/** A hammer game: strike when the spark crosses the anvil mark. Returns 0..1. */
export async function hammer(p, at, strikes = 4, speed = 1) {
  const rt = data(p).rt; let hits = 0, struck = false; const N = 19, mid = 9; let pos = 0; const off = onSwingAnswer(p, () => { struck = true; });
  try { for (let i = 0; i < strikes; i++) { pos = 0; let dir = 1; struck = false; const sp = (0.62 + i * 0.12) * speed; let result = -1; for (let k = 0; k < 70; k++) { if (!ok(p) || V.dist(p.location, at) > 5.5) return -1; pos += dir * sp; if (pos >= N - 1 || pos <= 0) { dir = -dir; pos = clamp(pos, 0, N - 1); } let s = ""; for (let c = 0; c < N; c++) s += c === Math.round(pos) ? "§f█" : Math.abs(c - mid) <= 1 ? "§6█" : Math.abs(c - mid) <= 3 ? "§e█" : "§8█"; rt.lineOverride = `${s}\n§7Strike ${i + 1}/${strikes} · tap on the ember`; if (struck) { const e = Math.abs(pos - mid); result = e <= 1.5 ? 1 : e <= 3.5 ? 0.6 : 0.15; break; } await wait(1); }
    hits += Math.max(0, result); sound("hammer", p.dimension, at, 1, result === 1 ? 1.2 : 0.8); particle(result >= 0.6 ? "hit_sparks" : "dust", p.dimension, V.up(at, 1.05), { color: "yang", radius: 0.5 }); animate(p, "slam"); await wait(9); } } finally { off(); rt.lineOverride = null; } return hits / strikes;
}
export const forgeable = (p) => FORGE.filter((f) => data(p).core.r + 1 >= f.realm);
export async function forge(p, at, out, auto) {
  const d = data(p), rt = d.rt, f = FORGE.find((x) => x.out === out); if (!f) return "Nobody knows how to make that."; if (d.core.r < f.realm) return `The metal answers only to ${REALMS[f.realm].name}.`; if (rt.busy) return "Your hands are full."; if (!takeAll(p, f.need)) return "You lack the materials."; rt.busy = true; let x; try { x = auto ?? await hammer(p, at, 4, 1); } finally { rt.busy = false; } if (!ok(p)) return ""; if (x < 0) { for (const [k, n] of Object.entries(f.need)) give(p, k, n); return "You step away. The metal cools unharmed."; }
  const s = new ItemStack(full(out), 1); const plus = WEAPON[out] ? (x > 0.95 ? 2 : x > 0.7 ? 1 : 0) : 0; if (plus) setRefine(s, plus); giveStack(p, s); if (ITEM[out].kind === "armor" && x > 0.9) give(p, "spirit_silk", 1); d.craft.forged++; touch(p, "craft"); sound("temple_bell", p.dimension, at, 0.9, 1.3); burst(p.dimension, V.up(at, 1.1), "yang", 1.4); say(p, `§a${itemName(out)}${plus ? ` §b+${plus}` : ""} §7${x > 0.95 ? "Flawless. The hammer hums for a while afterwards." : x > 0.7 ? "Good work." : "It will do. It will also look slightly surprised for ever."}`); emit("forge", p, out, plus); return "";
}
/** Refinement: +1 to +9. Failure never destroys a weapon; past +6 it may slip back one step. */
export const refineCost = (w, n) => ({ stones: Math.round([0, 6, 14, 30, 60, 110, 180][w.r] * (1 + n * 0.8)), iron: 1 + Math.floor(n / 2), star: n >= 6 ? n - 5 : 0 });
export const refineChance = (n) => [1, 1, 1, 0.85, 0.75, 0.65, 0.5, 0.4, 0.3][n] ?? 0;
export async function refine(p, at, auto) {
  const s = held(p), w = s && WEAPON[bare(s.typeId)]; if (!w) return "Hold the weapon you wish to refine."; const n = refineOf(s); if (n >= 9) return "It is finished. It knows."; const c = refineCost(w, n); if (purse(p) < c.stones || count(p, "spirit_iron") < c.iron || count(p, "star_metal") < c.star) return "You lack the materials."; const rt = data(p).rt; if (rt.busy) return "Your hands are full."; const slot = p.selectedSlotIndex; rt.busy = true; let x; try { x = auto ?? await hammer(p, at, 3, 1.1 + n * 0.05); } finally { rt.busy = false; } if (!ok(p) || x < 0) return "You step away. Nothing was spent."; const inv = p.getComponent("minecraft:inventory").container, cur = inv.getItem(slot); if (!cur || cur.typeId !== s.typeId || refineOf(cur) !== n) return "The weapon is no longer in your hand."; if (!pay(p, c.stones) || !take(p, "spirit_iron", c.iron) || !take(p, "star_metal", c.star)) return "You lack the materials.";
  const k = clamp(refineChance(n) + (x - 0.6) * 0.35 + clamp(stats(p).luck, 0, 100) * 0.001, 0.05, 1); const it = inv.getItem(slot); if (auto === 1 || chance(k)) { inv.setItem(slot, setRefine(it, n + 1)); sound("sword_draw", p.dimension, at, 1, 1); burst(p.dimension, V.up(at, 1.1), "yang", 1.2 + n * 0.12); actionTitle(p, "", `§b${w.name} +${n + 1}`, 3, 34, 10); emit("refine", p, w.id, n + 1); } else { const back = n >= 6 && chance(0.6) ? 1 : 0; if (back) inv.setItem(slot, setRefine(it, n - 1)); sound("shield_break", p.dimension, at, 0.9, 0.7); say(p, back ? `§cThe steel recoils. §7${w.name} slips back to +${n - 1}.` : "§cThe steel refuses. §7Nothing is lost but the iron and the evening."); } return "";
}
void HERB; void clamp;
