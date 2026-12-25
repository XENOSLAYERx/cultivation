// Menus for the things you work at: the furnace, the anvil and the array core.
import { data } from "../core/store.js";
import { stats } from "../core/stats.js";
import { V, now, ok, clamp, report } from "../core/util.js";
import { count, hasAll, needText, purse, held, bare, refineOf } from "../core/inv.js";
import { RECIPES, RECIPE, PILL, PILL_QUALITY, HERB, ITEM, WEAPON, ARMOR_SET, FORGE, ALCHEMY_RANKS, RARITY, itemName } from "../data/items.js";
import { REALMS } from "../data/realms.js";
import { ELEMENTS } from "../data/destiny.js";
import { knowsRecipe, brew, brewBonus, maxBatch, research, RESEARCH_ITEMS, forge, refine, refineCost, refineChance } from "../systems/alchemy.js";
import { alchemyRank, tip, say } from "../systems/progress.js";
import { ARRAYS, flagsOf, arrayAt, light, quench, onCore, PACES } from "../systems/formation.js";
import { useBlock } from "../systems/blocks.js";
import { menu, inputs, itemIcon, openSoon, pages, read } from "./forms.js";

/** Starts something that needs the player's hands, after the menu has closed. A returned text is the reason it stopped. */
export function run(p, promise) { Promise.resolve(promise).then((why) => { if (why && ok(p)) say(p, "§7" + why); }).catch((e) => report("action", e)); }
const have = (p, need) => (hasAll(p, need) ? "ready" : "missing " + Object.entries(need).filter(([k, n]) => count(p, k) < n).map(([k]) => itemName(k)).slice(0, 2).join(", "));

// ---------------------------------------------------------------- alchemy
export async function furnaceMenu(p, at, back = null) {
  const c = data(p).craft, rank = alchemyRank(c.xp), next = ALCHEMY_RANKS[rank + 1]; const known = RECIPES.filter((r) => knowsRecipe(p, r.pill)); await menu(p, { title: "§8Alchemy Furnace", body: `§2${ALCHEMY_RANKS[rank].name}§r ${next ? `§7${Math.floor(c.xp)}/${next.xp} to ${next.name}` : "§6There is no higher title."}\n§7Recipes known: §f${known.length}/${RECIPES.length}§7   Perfect batches: §f${c.perfect}`, back, rows: [{ text: "Refine a pill", sub: "Tap to feed the fire, sneak to vent it", icon: "alchemy", do: () => recipes(p, at, 0, back) }, { text: "Research", sub: "Combine herbs and discover new recipes", icon: "fire", do: () => researchMenu(p, at, back) }, { text: "Herb notes", sub: "What you have identified so far", icon: "ledger", do: () => herbNotes(p, () => furnaceMenu(p, at, back)) }] });
}
async function recipes(p, at, page, back) {
  const list = RECIPES.filter((r) => knowsRecipe(p, r.pill)); const { rows, last } = pages(list, page, 9); await menu(p, { title: "§8Recipes", back: () => furnaceMenu(p, at, back), rows: [...rows.map((r) => ({ text: itemName(r.pill), sub: have(p, r.need), icon: itemIcon(r.pill), do: () => recipePage(p, at, r.pill, back) })), page < last && { text: "More", icon: "ledger", do: () => recipes(p, at, page + 1, back) }] });
}
const oddsText = (p, r) => { const b = brewBonus(p, r); return /** @type {[string, number][]} */ (b.parts).map(([n, v]) => `§7${n}: ${v >= 0 ? "§a+" : "§c"}${Math.round(v * 100)}`).join("\n"); };
async function recipePage(p, at, pill, back) {
  const r = RECIPE[pill], P = PILL[pill], rank = alchemyRank(data(p).craft.xp); const unknown = Object.keys(r.need).filter((h) => HERB[h] && (data(p).craft.herbs[h] ?? 0) < 1); const can = [1, 2, 3, 4].filter((n) => n <= maxBatch(p) && hasAll(p, Object.fromEntries(Object.entries(r.need).map(([k, v]) => [k, v * n])))); const go = (n) => run(p, brew(p, at, pill, n));
  await menu(p, { title: `§8${P.name}`, back: () => recipes(p, at, 0, back), body: `§7${P.lore}\n\n${needText(p, r.need)}\n\n§7Yield: §f${r.yield}§7   Difficulty: §f${r.diff}/10§7   Suggested rank: ${rank >= r.rank ? "§a" : "§c"}${ALCHEMY_RANKS[r.rank].name}§r\n${oddsText(p, r)}${unknown.length ? `\n\n§cUnidentified: ${unknown.map((h) => HERB[h].name).join(", ")}. §7Use the herb in your hand to study it, or ask an alchemist.` : ""}`, rows: can.length && !unknown.length ? can.map((n) => ({ text: n === 1 ? "Light the furnace" : `Refine ${n} batches at once`, sub: n === 1 ? "" : "Harder to control", icon: "fire", do: () => go(n) })) : [{ text: "You cannot refine this yet", icon: "lock", do: () => recipes(p, at, 0, back) }] });
}
async function researchMenu(p, at, back) {
  const opts = RESEARCH_ITEMS().filter((i) => count(p, i) > 0); if (opts.length < 2) { await read(p, "§8Research", "§7You need at least two different herbs, cores or strange materials in your bag before the furnace has anything to argue with.", () => furnaceMenu(p, at, back)); return; }
  const names = ["-", ...opts.map((i) => `${itemName(i)} (${count(p, i)})`)]; const v = await inputs(p, { title: "Research", submit: "Light the furnace", fields: [["label", "Choose up to four ingredients. A near miss tells you which ones belong together."], ...[1, 2, 3, 4].flatMap((n) => [["dropdown", `Ingredient ${n}`, names, 0], ["slider", "Amount", 1, 3, 1]])] }); if (!v) return furnaceMenu(p, at, back);
  const mix = {}; for (let i = 0; i < 4; i++) { const id = opts[Number(v[i * 2]) - 1]; if (id) mix[id] = (mix[id] ?? 0) + Number(v[i * 2 + 1]); } run(p, research(p, at, mix));
}
export async function herbNotes(p, back) { const h = data(p).craft.herbs; await read(p, "§8Herb Notes", Object.values(HERB).map((x) => { const k = h[x.id] ?? 0; return k >= 1 ? `§a${x.name} §8tier ${x.tier} ${ELEMENTS[x.el].color}${ELEMENTS[x.el].name}\n§7${x.lore}` : k > 0 ? `§e${x.name} §7half understood (${Math.round(k * 100)}%)` : `§8An unknown herb of tier ${x.tier}`; }).join("\n\n"), back); }

// ---------------------------------------------------------------- forge
export async function anvilMenu(p, at, back = null) {
  const s = held(p), w = s && WEAPON[bare(s.typeId)], n = w ? refineOf(s) : 0; let line = "§7Hold a cultivator's weapon to refine it."; if (w) { const c = refineCost(w, n); line = n >= 9 ? `§6${w.name} +9§7 is finished.` : `§f${w.name}${n ? ` +${n}` : ""} §7» §b+${n + 1}\n${purse(p) >= c.stones ? "§a" : "§c"}${c.stones} spirit stones§7, ${count(p, "spirit_iron") >= c.iron ? "§a" : "§c"}${c.iron} spirit iron${c.star ? `§7, ${count(p, "star_metal") >= c.star ? "§a" : "§c"}${c.star} star metal` : ""}\n§7Success: §f${Math.round(refineChance(n) * 100)}%§7, more with a true hammer. The weapon can never break.${n >= 6 ? " It may slip back one step." : ""}`; }
  await menu(p, { title: "§8Refining Anvil", body: line, back, rows: [w && n < 9 && { text: `Refine ${w.name}`, sub: `To +${n + 1}`, icon: "forge", do: () => run(p, refine(p, at)) }, { text: "Forge weapons", icon: "sword", do: () => forgeList(p, at, "weapon", 0, back) }, { text: "Weave robes", icon: "body", do: () => forgeList(p, at, "armor", 0, back) }] });
}
async function forgeList(p, at, kind, page, back) {
  const list = FORGE.filter((f) => ITEM[f.out].kind === kind); const { rows, last } = pages(list, page, 8); await menu(p, { title: kind === "weapon" ? "§8Weapons" : "§8Robes", back: () => anvilMenu(p, at, back), rows: [...rows.map((f) => ({ text: itemName(f.out), sub: data(p).core.r < f.realm ? `Requires ${REALMS[f.realm].name}` : have(p, f.need), icon: itemIcon(f.out), do: () => forgePage(p, at, f, back) })), page < last && { text: "More", icon: "ledger", do: () => forgeList(p, at, kind, page + 1, back) }] });
}
async function forgePage(p, at, f, back) {
  const it = ITEM[f.out], w = WEAPON[f.out]; const list = () => forgeList(p, at, it.kind, 0, back); const can = data(p).core.r >= f.realm && hasAll(p, f.need); await menu(p, { title: `§8${it.name}`, back: list, body: `${RARITY[it.rarity].color}${RARITY[it.rarity].name}§r\n§7${it.lore}\n\n${w ? `§fAttack ${w.atk}§7, ${w.type}${w.el !== "none" ? `, ${ELEMENTS[w.el].color}${ELEMENTS[w.el].name}` : ""}\n` : `§7Defence §f${Math.round(ARMOR_SET[it.set].def * 100)}§7 per piece\n`}\n${needText(p, f.need)}${data(p).core.r < f.realm ? `\n\n§cRequires ${REALMS[f.realm].name}.` : ""}`, rows: [can ? { text: "Raise the hammer", sub: "Tap when the spark crosses the ember", icon: "forge", do: () => run(p, forge(p, at, f.out)) } : { text: "You cannot make this yet", icon: "lock", do: list }] });
}

// ---------------------------------------------------------------- formations
export async function arrayMenu(p, b) {
  const a = arrayAt(b.dimension, b.location), miss = flagsOf(b).filter((f) => !f.ok); if (a) { await menu(p, { title: `§8${ARRAYS[a.t].name}`, body: `§7${ARRAYS[a.t].text}\n\n§7Lit by §f${a.on ?? "someone"}§7. Burns for another §f${Math.max(1, Math.round((a.until - Date.now()) / 60000))} minutes§7.`, rows: [(a.o === p.id || data(p).set.op) && { text: "Quench the array", icon: "no", do: () => quench(b) }, { text: "Leave it", icon: "ok" }] }); return; }
  await menu(p, { title: "§8Formation Core", body: `${miss.length ? `§cMissing flags: ${miss.map((m) => m.n).join(", ")}.§7 Each stands exactly ${PACES} paces from the core.` : "§aFour flags stand in their places."}\n§7Your purse: §f${purse(p)}§7 spirit stones.`, rows: Object.entries(ARRAYS).map(([k, A]) => ({ text: A.name, sub: `${A.cost} stones, ${A.min} min. ${A.text}`, icon: "formation", do: () => { const why = light(p, b, k); if (why) say(p, "§7" + why); } })) });
}
export function startCraftMenus() {
  const top = (b) => V.add(b.location, { x: 0.5, y: 0.4, z: 0.5 }); const calm = (p) => { if (now() - data(p).rt.combatAt < 60) { tip(p, "§cNot in the middle of a fight."); return false; } return !data(p).rt.busy; };
  useBlock.alchemy_furnace = (p, b) => { if (calm(p)) openSoon(p, () => furnaceMenu(p, top(b))); }; useBlock.refining_anvil = (p, b) => { if (calm(p)) openSoon(p, () => anvilMenu(p, top(b))); }; onCore((p, b) => openSoon(p, () => arrayMenu(p, b)));
}
void stats; void clamp; void PILL_QUALITY;
