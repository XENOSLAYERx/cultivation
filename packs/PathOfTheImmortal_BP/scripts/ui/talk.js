// Conversations. Every service in the world is reached by speaking to the person who offers it.
import { world } from "@minecraft/server";
import { data, touch, worldData } from "../core/store.js";
import { stats, buff, BODY_LAYERS, intentLevel, bodyCost } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { guard, soon, later, ok, pick, dayCount, hash, hashInt, V, now, hpOf, chance } from "../core/util.js";
import { soundTo, animate, particle, healBurst } from "../core/fx.js";
import { NPC, RIDDLES } from "../data/npcs.js";
import { QUEST, QUESTS } from "../data/quests.js";
import { ITEM, HERB, HERBS, WEAPON, RECIPES, RECIPE, RARITY, ALCHEMY_RANKS, itemName } from "../data/items.js";
import { TECH, TGRADES, SWORD_PATHS, CATEGORIES } from "../data/techniques.js";
import { SECT, SECTS, RANKS } from "../data/sects.js";
import { REALMS } from "../data/realms.js";
import { REGION } from "../data/regions.js";
import { ELEMENTS } from "../data/destiny.js";
import { count, take, give, giveStack, pay, purse, valueOf, bag, bare, giveStones } from "../core/inv.js";
import { offers, soonFrom, turnIns, accept, complete, rewardText, questColor, progress, endNpc, isActive } from "../systems/quests.js";
import { canJoin, joinSect, leaveSect, nextRank, promote, missionsOf, missionText, missionHave, claimMission, stipend, lesson, libraryOf, borrow, bountyPool, takeBounty, claimBounty, mySect } from "../systems/sect.js";
import { examine } from "../systems/destiny.js";
import { artOf, makeManual, loosePages, isKnownHerb, identify, herbKnown } from "../systems/items.js";
import { learnRecipe, knowsRecipe } from "../systems/alchemy.js";
import { sparWith, inDuel } from "../systems/duel.js";
import { say, tip, addInjury, gainInsight, gainBody, addDeviation, alchemyRank } from "../systems/progress.js";
import { heal } from "../systems/combat.js";
import { npcId, npcHome, marksOf, siteAt } from "../world/sites.js";
import { menu, confirm, read, openSoon, itemIcon } from "./forms.js";
import { furnaceMenu, anvilMenu, herbNotes, run } from "./craft.js";

const face = (n) => "textures/ui/poti/face/" + n.skin; const quote = (n, t) => `§o"${t}"§r`;
const nearest = (p, type, n) => { const l = p.location; for (let r = 0; r <= 9; r++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { if (Math.max(Math.abs(x), Math.abs(z)) !== r) continue; for (let y = -1; y <= 2; y++) { try { const b = p.dimension.getBlock({ x: Math.floor(l.x) + x, y: Math.floor(l.y) + y, z: Math.floor(l.z) + z }); if (b?.typeId === "poti:" + type) return V.add(b.location, { x: 0.5, y: 0.4, z: 0.5 }); } catch { /* edge of the world */ } } } void n; return V.add(p.location, { x: 0, y: 1, z: 0 }); };

// ---------------------------------------------------------------- quests in conversation
async function offerQuest(p, n, q, back) { await menu(p, { title: questColor(q) + q.name, back, body: `${quote(n, q.offer)}\n\n${q.steps.map((s) => `§7- §f${s.text}`).join("\n")}\n\n§7Reward: ${rewardText(q.reward)}`, rows: [{ text: "Accept", icon: "ok", do: () => { accept(p, q.id, true); say(p, `${questColor(q)}${q.name}§r §7added to your journal.`); soundTo(p, "quest_new", 0.9); } }] }); }
async function turnIn(p, n, q, back) {
  const finish = async (choice) => { if (q.reward.pick) { await menu(p, { title: "§8Choose one art", body: "§7The others can be learned later, elsewhere, with more effort.", rows: q.reward.pick.map((t) => ({ text: TECH[t].name, sub: `${CATEGORIES[TECH[t].cat]}. ${TECH[t].desc}`, icon: "textures/ui/poti/tech/" + t, do: () => { complete(p, q.id, choice, t); } })) }); if (isActive(p, q.id)) say(p, "§7They wait. There is no hurry."); } else complete(p, q.id, choice); if (choice >= 0 && !isActive(p, q.id)) await read(p, questColor(q) + q.name, quote(n, q.choices[choice].reply)); };
  await menu(p, { title: questColor(q) + q.name, back, body: `${quote(n, q.done)}\n\n§7Reward: ${rewardText(q.reward)}`, rows: q.choices ? q.choices.map((c, i) => ({ text: c.text, icon: "quests", do: () => finish(i) })) : [{ text: q.reward.pick ? "Choose your reward" : "Accept the reward", icon: "gift", do: () => finish(-1) }] });
}

// ---------------------------------------------------------------- shops
/** @type {Record<string, any[]>} item, price multiplier, realm needed */
const STOCK = {
  herbshop: [["spirit_grass", 0], ["jade_ginseng", 0], ["cloud_mushroom", 0], ["dragon_fern", 1], ["moonflower", 1], ["ember_blossom", 2], ["healing_pill", 0], ["qi_recovery_pill", 0], ["clear_heart_pill", 1], ["meridian_mending_pill", 2], ["alchemy_furnace", 0], ["spirit_soil", 0]],
  shop: [["blank_talisman", 0], ["fire_talisman", 0], ["shield_talisman", 1], ["escape_talisman", 1], ["contract_talisman", 1], ["cleansing_talisman", 1], ["spirit_iron", 0], ["spirit_silk", 0], ["codex", 0], ["dao_seal", 1], ["meditation_cushion", 0], ["incense_burner", 1], ["refining_anvil", 1], ["formation_core", 2], ["formation_flag", 2], ["paper_lantern", 0], ["minecraft:bread", 0], ["minecraft:arrow", 0], ["minecraft:saddle", 1]],
};
const FLAT = { alchemy_furnace: 25, spirit_soil: 3, meditation_cushion: 10, incense_burner: 14, refining_anvil: 30, formation_core: 40, formation_flag: 10, paper_lantern: 2, codex: 5, dao_seal: 12, "minecraft:bread": 1, "minecraft:arrow": 1, "minecraft:saddle": 12, blank_talisman: 2, contract_talisman: 10, escape_talisman: 9, shield_talisman: 7, fire_talisman: 5, cleansing_talisman: 8, thunder_talisman: 16 }; const LOT = { "minecraft:arrow": 8, "minecraft:bread": 3, paper_lantern: 2, spirit_soil: 4 };
export const priceOf = (id) => FLAT[id] ?? Math.max(1, Math.round(valueOf(id) * 2.2));
/** The peddler's cart changes every day; everybody in the world sees the same cart. */
export function wanderStock() { const day = dayCount(), pool = [["root_dew", 900], ["marrow_lotus", 700], ["bloodline_fragment", 800], ["enlightenment_leaf", 420], ["jade_key", 260], ["frost_petal", 40], ["thunder_root", 40], ["soul_flower", 46], ["void_orchid", 130], ["golden_lotus", 150], ["star_metal", 70], ["thunder_talisman", 16], ["beast_core_fine", 60], ["beast_core_grand", 210], ["manual_profound", 60], ["manual_earth", 150], ["manual_heaven", 340], ["star_compass", 480], ["soul_bell", 420], ["jade_gourd", 460], ["beast_flute", 700], ["cauldron_seal", 760]]; const out = []; for (let i = 0; out.length < 6 && i < 60; i++) { const x = pool[hashInt(pool.length, day * 31 + i, 7)]; if (!out.includes(x)) out.push(x); } return out; }
const icon = (id) => (ITEM[id] ? itemIcon(id) : "shop");
async function shop(p, n, kind, back) {
  const r = data(p).core.r; const rows = kind === "wandershop" ? wanderStock().map(([id, price]) => ({ id, price, lot: 1 })) : STOCK[kind].filter(([, q]) => r >= q).map(([id]) => ({ id, price: priceOf(id), lot: LOT[id] ?? 1 })); const again = () => shop(p, n, kind, back);
  await menu(p, { title: "§8" + n.name, back, body: `§7Your purse: §f${purse(p)}§7 spirit stones.${kind === "wandershop" ? "\n§7The cart is repacked every morning, and never the same way." : ""}`, rows: [{ text: "Sell", sub: "Anything a cultivator might want", icon: "trade", do: () => sell(p, n, again) }, ...rows.map((x) => ({ text: `${itemName(x.id)}${x.lot > 1 ? ` x${x.lot}` : ""}`, sub: `${x.price} spirit stones`, icon: icon(x.id), do: () => buy(p, x, again, async (k) => (pay(p, x.price * k) ? "" : "You cannot afford that.")) }))] });
}
async function buy(p, x, back, charge) {
  const it = ITEM[x.id], unit = x.unit ?? "spirit stones"; const opts = it?.kind === "artifact" || it?.kind === "manual" ? [1] : [1, 5, 10]; const doBuy = async (k) => { const why = await charge(k); if (why) { say(p, "§c" + why); soundTo(p, "pulse_miss", 0.5); } else { if (it?.kind === "manual") giveStack(p, makeManual(loosePages(p, it.grade).id)); else give(p, x.id, x.lot * k); soundTo(p, "coin", 0.9); say(p, `§a+${x.lot * k} ${itemName(x.id)}`); } await back(); };
  await menu(p, { title: `§8${itemName(x.id)}`, back, body: `${it ? `${RARITY[it.rarity].color}${RARITY[it.rarity].name}§r\n§7${it.lore}` : ""}\n\n§7You carry §f${count(p, x.id)}§7. Purse: §f${unit === "spirit stones" ? purse(p) : data(p).sect.contrib} ${unit}§7.`, rows: opts.map((k) => ({ text: `Buy ${x.lot * k}`, sub: `${x.price * k} ${unit}`, icon: "ok", do: () => doBuy(k) })) });
}
async function sell(p, n, back) {
  const c = bag(p), all = new Map(); for (let i = 0; i < c.size; i++) { const s = c.getItem(i); if (!s || s.lockMode !== "none") continue; const id = bare(s.typeId), it = ITEM[id]; if (!it || ["currency", "tool", "slip"].includes(it.kind) || it.id === "sect_founding_token") continue; const v = valueOf(id); if (v > 0) all.set(id, v); } if (!all.size) { await read(p, "§8Sell", "§7Nothing in your bag interests anybody. That is not a judgement.", back); return; }
  await menu(p, { title: "§8Sell", back, body: `§7Your purse: §f${purse(p)}§7 spirit stones.`, rows: [...all].slice(0, 24).map(([id, v]) => ({ text: `${itemName(id)} x${count(p, id)}`, sub: `${Math.max(1, Math.round(v * 0.6))} each`, icon: icon(id), do: async () => { const h = count(p, id), unit = Math.max(1, Math.round(v * 0.6)); await menu(p, { title: `§8${itemName(id)}`, back: () => sell(p, n, back), rows: [...new Set([1, Math.ceil(h / 2), h])].map((k) => ({ text: `Sell ${k}`, sub: `${unit * k} spirit stones`, icon: "ok", do: async () => { if (take(p, id, k)) { giveStones(p, unit * k); soundTo(p, "coin", 0.9); say(p, `§7Sold ${k} ${itemName(id)} for §f${unit * k}§7.`); } await sell(p, n, back); } })) }); } })) });
}

// ---------------------------------------------------------------- the services
/** @type {Record<string, (p: any, n: any, back: () => any) => {text: string, sub?: string, icon: string, do: () => any} | null>} */
const SERVICE = {
  examine: (p) => (data(p).core.examined ? null : { text: "Have your root examined", sub: "Place your palm on the stele", icon: "destiny", do: () => { const m = nearest(p, "root_monolith", 9); run(p, examine(p, V.add(m, { x: -0.5, y: -0.4, z: -0.5 }))); } }),
  alchemy: (p, n, back) => ({ text: "Use the furnace", icon: "alchemy", do: () => furnaceMenu(p, nearest(p, "alchemy_furnace"), back) }),
  herbshop: (p, n, back) => ({ text: "Buy herbs and medicine", icon: "shop", do: () => shop(p, n, "herbshop", back) }),
  shop: (p, n, back) => ({ text: "Browse the goods", icon: "shop", do: () => shop(p, n, "shop", back) }),
  wandershop: (p, n, back) => ({ text: "Look inside the cart", sub: "Rare things, honest prices, neither for long", icon: "shop", do: () => shop(p, n, "wandershop", back) }),
  identify: (p, n, back) => ({ text: "Ask about unknown herbs", icon: "ledger", do: () => identifyAll(p, n, back) }),
  forge: (p, n, back) => ({ text: "Use the anvil", icon: "forge", do: () => anvilMenu(p, nearest(p, "refining_anvil"), back) }),
  bounty: (p, n, back) => ({ text: "Bounties", icon: "quests", do: () => bounties(p, back) }),
  sect: (p, n, back) => ({ text: SECTS.find((s) => s.master === n.id).name, sub: "Membership and rank", icon: "sect", do: () => sectTalk(p, n, back) }),
  library: (p, n, back) => ({ text: "The library", icon: "ledger", do: () => library(p, SECTS.find((s) => s.site === n.home).id, back) }),
  swordpath: (p, n, back) => ({ text: "Sword paths", icon: "sword", do: () => swordPaths(p, back) }),
  spar: (p, n) => ({ text: "Ask for a sparring match", icon: "duel", do: () => spar(p, n) }),
  duelrival: (p, n) => ({ text: "Challenge Lin Kezhan", sub: "He has been waiting. He will deny it", icon: "duel", do: () => spar(p, n, { hp: 1.25, atk: 1.05, ds: 1 }) }),
  sectshop: (p, n, back) => { const S = SECTS.find((s) => s.site === n.home); return { text: "Sect stores", sub: "Paid in contribution", icon: "shop", do: () => sectShop(p, n, S, back) }; },
  missions: (p, n, back) => (data(p).sect.id && SECT[data(p).sect.id].site === n.home ? { text: "Mission board", icon: "quests", do: () => missionBoard(p, back) } : null),
  teachrecipe: (p, n, back) => ({ text: "Ask to be taught a recipe", icon: "alchemy", do: () => teach(p, n, back) }),
  heal: (p, n, back) => ({ text: "Be treated", icon: "heal", do: () => treat(p, n, back) }),
  beasts: (p, n, back) => ({ text: "Spirit beasts", icon: "beasts", do: async () => { const { beastMenu } = await import("./codex.js"); await beastMenu(p, back); } }),
  temper: (p, n, back) => ({ text: "Temper your body", icon: "body", do: () => temper(p, n, back) }),
  formation: (p, n, back) => ({ text: "Learn about formations", icon: "formation", do: () => arrays(p, n, back) }),
  riddle: (p, n, back) => ({ text: "Hear a riddle", sub: "A wrong answer costs one spirit stone", icon: "talk", do: () => riddle(p, n, back) }),
};
async function identifyAll(p, n, back) {
  const mine = herbKnown.filter((h) => count(p, h) > 0 && !isKnownHerb(p, h)); const free = data(p).sect.id === "verdant" || n.id === "granny_mo" && data(p).core.r < 2; if (!mine.length) { await herbNotes(p, back); return; } await menu(p, { title: "§8" + n.name, back, body: quote(n, free ? "Show me. No, the other hand." : "My nose has a price. So does being wrong."), rows: mine.map((h) => { const cost = free ? 0 : 3 * HERB[h].tier * HERB[h].tier; return { text: "An unknown herb", sub: cost ? `${cost} spirit stones` : "Free", icon: itemIcon(h), do: async () => { if (cost && !pay(p, cost)) say(p, "§cYou cannot afford that."); else identify(p, h); await identifyAll(p, n, back); } }; }) });
}
async function bounties(p, back) {
  const B = data(p).log.bounty, b = B && BOUNTY(B.id); if (B?.done) { await menu(p, { title: "§8Bounties", back, body: `§aConfirmed: §f${b?.name ?? "target"}. §7Clerk Ding stamps something with visible satisfaction.`, rows: [{ text: "Collect the reward", icon: "gift", do: () => { const w = claimBounty(p); if (w) say(p, w); } }] }); return; }
  await menu(p, { title: "§8Bounties", back, body: `${b ? `§7You are hunting §c${b.name}§7 in ${REGION[b.region].color}${REGION[b.region].name}§7.\n\n` : ""}§7Confirmed so far: §f${data(p).log.bounties}§7. Taking a new notice replaces the old one.`, rows: bountyPool(p).map((x) => ({ text: x.name, sub: `${REGION[x.region].name}, ${REALMS[REGION[x.region].realm].name}`, icon: "quests", do: async () => { if (await confirm(p, "§8" + x.name, `§7${x.text}\n\nLast seen: ${REGION[x.region].color}${REGION[x.region].name}`, "Take the notice", "Leave it")) takeBounty(p, x.id); else await bounties(p, back); } })) });
}
import { BOUNTIES } from "../data/sects.js"; const BOUNTY = (id) => BOUNTIES.find((x) => x.id === id);

// ---------------------------------------------------------------- sects
export async function sectTalk(p, n, back) {
  const S = SECTS.find((s) => s.master === n.id), s = data(p).sect; if (s.id !== S.id) { const why = canJoin(p, S.id); await menu(p, { title: `§8${S.name}`, back, body: `§o"${S.motto}"§r\n\n§7${S.text}\n\n§fStyle: §7${S.style}\n§fMembers receive: §7${S.benefit}${why ? `\n\n§c${why}` : ""}`, rows: [!why && { text: "Ask to join", icon: "ok", do: async () => { if (await confirm(p, `§8${S.name}`, "§7One sect at a time. If you leave later, your rank and contribution stay behind.", "Kneel and enter", "Not yet")) { animate(p, "bow"); const w = joinSect(p, S.id); if (w) say(p, w); } } }] }); return; }
  await sectOffice(p, back);
}
/** Rank, stipend, lesson. Reached from the sect master and from the Codex. */
export async function sectOffice(p, back) {
  const s = data(p).sect, S = SECT[s.id], R = nextRank(p); const again = () => sectOffice(p, back); const act = (w) => { if (w) say(p, "§7" + w); return again(); };
  await menu(p, { title: `§8${S.name}`, back, body: `${S.color}${RANKS[s.rank].name}\n§7Contribution: §f${s.contrib} §8(${s.total} earned in total)\n§7${S.benefit}\n§7Rank: §f+${Math.round(RANKS[s.rank].cult * 100)}% cultivation speed§7.${R ? `\n\n§7Next: §f${R.name}§7. ${R.okC ? "§a" : "§c"}${s.total}/${R.need} contribution§7, ${R.okR ? "§a" : "§c"}${REALMS[R.realm].name}${R.trial ? "§7, and a trial by combat" : ""}` : ""}`, rows: [R && R.okC && R.okR && { text: `Rise to ${R.name}`, icon: "ok", do: () => run(p, promote(p)) }, { text: "Collect stipend", sub: s.stipend === dayCount() ? "Paid today" : `${RANKS[s.rank].stipend}+ spirit stones`, icon: "gift", do: () => act(stipend(p)) }, { text: "Attend the daily lesson", sub: s.lesson === dayCount() ? "Attended today" : "Once each day", icon: "techniques", do: () => act(lesson(p)) }, { text: "Mission board", icon: "quests", do: () => missionBoard(p, again) }, { text: "Leave the sect", icon: "no", do: async () => { if (await confirm(p, "§8Leave the sect", "§7Your rank, contribution and missions will be lost. The arts you learned remain yours.", "Leave", "Stay")) leaveSect(p); else await again(); } }] });
}
export async function missionBoard(p, back) {
  const list = missionsOf(p); const again = () => missionBoard(p, back); await menu(p, { title: "§8Mission Board", back, body: `§7Contribution: §f${data(p).sect.contrib}§7. The board changes at dawn.`, rows: list.map((m, i) => { const t = missionText(m), h = missionHave(p, m); return { text: t.title, sub: m.st === 2 ? "Done" : m.st === 1 ? (h >= m.n ? "Ready to report" : `${h}/${m.n}`) : `${m.pay} contribution`, icon: m.st === 2 ? "ok" : h >= m.n && m.st === 1 ? "gift" : "quests", do: async () => { if (m.st === 2) { await again(); return; } await menu(p, { title: `§8${t.title}`, back: again, body: `§7${t.text}\n\n§fProgress: ${h}/${m.n}\n§7Reward: §a${m.pay} contribution`, rows: [m.st === 0 && { text: "Accept", icon: "ok", do: () => { m.st = 1; touch(p, "sect"); emit("mission", p, m.id, "taken"); return again(); } }, m.st === 1 && h >= m.n && { text: "Report", icon: "gift", do: () => { const w = claimMission(p, i); if (w) say(p, w); return again(); } }] }); } }; }) });
}
export async function library(p, id, back) {
  const S = SECT[id], mine = data(p).sect.id === id; await menu(p, { title: `§8Library of the ${S.name}`, back, body: mine ? `§7Contribution: §f${data(p).sect.contrib}§7. Scrolls are paid for once and never returned.` : "§7You may read the spines. The rest is for disciples.", rows: libraryOf(p, id).map((x) => ({ text: x.art.name, sub: x.known ? "Known" : `${x.price} contribution, ${RANKS[x.rank].name}`, icon: x.known ? "ok" : TECH[x.id] ? "textures/ui/poti/tech/" + x.id : "ledger", do: async () => { const a = x.art, g = TGRADES[a.grade]; await menu(p, { title: `§8${a.name}`, back: () => library(p, id, back), body: `${g.color}${g.name} grade§7, ${ELEMENTS[a.el].color}${ELEMENTS[a.el].name}§7, requires ${REALMS[a.realm].color}${REALMS[a.realm].name}§r\n§7${a.desc}\n\n§7Price: §f${x.price} contribution§7. Shelf: ${RANKS[x.rank].name}.`, rows: [!x.known && mine && { text: "Study it", icon: x.ok ? "ok" : "lock", do: () => { const w = borrow(p, id, x.id); if (w) say(p, "§7" + w); return library(p, id, back); } }] }); } })) });
}
async function sectShop(p, n, S, back) {
  const s = data(p).sect, mine = s.id === S.id; if (!mine) { await read(p, "§8" + n.name, quote(n, "For disciples only. I do not make the rules. I do enjoy them."), back); return; } const again = () => sectShop(p, n, S, back);
  await menu(p, { title: "§8Sect Stores", back, body: `§7Contribution: §f${s.contrib}`, rows: S.stock.map(([id, price, rank]) => ({ text: itemName(id), sub: s.rank < rank ? `For ${RANKS[rank].name}s` : `${price} contribution`, icon: s.rank < rank ? "lock" : icon(id), do: () => (s.rank < rank ? again() : buy(p, { id, price, lot: 1, unit: "contribution" }, again, async (k) => { if (s.contrib < price * k) return "Not enough contribution."; s.contrib -= price * k; touch(p, "sect"); return ""; })) })) });
}

// ---------------------------------------------------------------- teachers and healers
export async function swordPaths(p, back) {
  const t = data(p).tech, il = intentLevel(t.intent); const open = il >= 3 || data(p).misc.pathOpen; await menu(p, { title: "§8Sword Paths", back, body: `${open ? "§7Five roads. You may walk one at a time." : "§cYour sword intent must reach level 3, or the Sword Tomb must accept you."}\n§7Current: §f${SWORD_PATHS.find((x) => x.id === t.path)?.name ?? "none"}${t.path ? `\n§7Changing roads costs §f${20 + il * 10} insight§7.` : ""}`, rows: SWORD_PATHS.map((s) => ({ text: s.name, sub: `${s.style}. ${s.text}`, icon: t.path === s.id ? "ok" : open ? "sword" : "lock", do: async () => { if (!open || t.path === s.id) return swordPaths(p, back); const cost = t.path ? 20 + il * 10 : 0; if (!(await confirm(p, `§8${s.name}`, `§7${s.text}${cost ? `\n\n§7This costs §f${cost} insight§7 (you have ${Math.floor(data(p).core.insight)}).` : ""}`, "Walk this road", "Not this one"))) return swordPaths(p, back); if (data(p).core.insight < cost) { say(p, "§cNot enough insight."); return; } data(p).core.insight -= cost; t.path = s.id; touch(p, "tech"); touch(p, "core"); data(p).rt.statDirty = true; say(p, `${s.color}${s.name}§7: ${s.text}`); soundTo(p, "sword_draw", 1); particle("sword_glint", p.dimension, V.up(p.location, 1), { color: "sword", radius: 1.4 }); emit("path", p, s.id); } })) });
}
const STYLE = { lu_sanbian: ["sword", "wind"], lin_kezhan: ["sword", "sword"], huo_mei: ["fist", "fire"], mei_san: ["arts", "dark"] };
function spar(p, n, o = {}) {
  if (inDuel(p)) return; if (data(p).core.r < 1) { say(p, `§e${n.name}§r: §oCome back when you can feel your own Qi. I would only be hitting a coat rack.`); return; } const [style, el] = STYLE[n.id] ?? ["fist", "none"], c = data(p).core; const yard = marksOf(n.home, "tourney")[0];
  run(p, sparWith(p, { id: n.id, name: n.name, skin: n.skin, style, el, r: c.r, s: Math.min(9, c.s + (o.ds ?? 0)), hp: o.hp ?? 0.9, atk: o.atk ?? 0.85, at: yard && V.flat(yard, p.location) < 60 ? yard : undefined, lines: n.id === "lin_kezhan" ? { win: pick(["As expected. I shall be magnanimous about it for only a week.", "You dropped your guard, your sword, and your dignity, in that order."]), lose: pick(["The sun was in my eyes. It is a very loyal sun.", "Again tomorrow. Tell no one. ...Tell Bai Yunhe, if you must."]) } : { win: "Again. Your weight was on the wrong foot, and so was your mind.", lose: "Good. Now do it without being angry." } }).then((r) => (r === "win" ? "" : "")));
}
async function treat(p, n, back) {
  const c = data(p).core, h = hpOf(p); const cost = Math.round((data(p).sect.id === "verdant" ? 0 : 4) + (data(p).sect.id === "verdant" ? 0.25 : 0.6) * c.inj + (h.cur < h.max ? 2 : 0)); if (c.inj < 1 && h.cur >= h.max) { await read(p, "§8" + n.name, quote(n, "You are perfectly well. Go away before it becomes a habit."), back); return; } await menu(p, { title: "§8" + n.name, back, body: `${quote(n, "Hold still. No, stiller.")}\n\n§7Spiritual injury: §c${Math.round(c.inj)}%§7\nWounds: §c${Math.round(h.max - h.cur)}`, rows: [{ text: "Be treated", sub: `${cost} spirit stones`, icon: "heal", do: () => { if (!pay(p, cost)) { say(p, `§e${n.name}§r: §oThen pay in quiet. Sit by the wall and breathe.`); addInjury(p, -5); return; } heal(p, h.max); addInjury(p, -Math.max(35, c.inj * 0.7)); healBurst(p); } }] });
}
async function temper(p, n, back) {
  const d = data(p), c = d.core, s = d.sect.id === "crimson"; const cost = Math.round((10 + c.body * 6) * (s ? 0.7 : 1)); const L = BODY_LAYERS.length; await menu(p, { title: "§8Body Tempering", back, body: `${quote(n, "Pain is only the body asking whether you meant it.")}\n\n§7Layers tempered: §f${c.body}/${L}§7   Progress to ${BODY_LAYERS[c.body] ?? "nothing further"}: §f${Math.floor(c.bodyXp)}/${bodyCost(c.body)}\n§7Hot iron, cold water, repeat. Hurts, costs hunger, never kills.`, rows: [{ text: "Endure one round", sub: `${cost} spirit stones`, icon: "body", do: () => { if (hpOf(p).cur < 9) { say(p, `§e${n.name}§r: §oEat something first. I am not carrying you.`); return; } if (now() - (d.rt.temperAt ?? -9999) < 600) { say(p, `§e${n.name}§r: §oLet it cool. You, I mean. Half a minute.`); return; } if (!pay(p, cost)) { say(p, "§cYou cannot afford that."); return; } d.rt.temperAt = now(); let i = 0; const beat = () => { if (!ok(p) || i++ >= 5) { if (ok(p)) { gainBody(p, 14 + c.r * 4); addDeviation(p, -2); } return; } p.applyDamage(1); soundTo(p, "hammer", 0.8, 0.8 + i * 0.08); particle("ember", p.dimension, V.up(p.location, 1), { color: "fire", radius: 0.7 }); later(12, beat); }; beat(); } }] });
}
async function teach(p, n, back) {
  const rank = alchemyRank(data(p).craft.xp); const list = RECIPES.filter((r) => !r.known && !knowsRecipe(p, r.pill)); if (!list.length) { await read(p, "§8" + n.name, quote(n, "There is nothing left that I can teach you. Get out. I am very proud. Get out."), back); return; } const mult = data(p).sect.id === "verdant" ? 0.6 : 1;
  await menu(p, { title: "§8Hidden Recipes", back, body: quote(n, "You could discover these yourself. It would cost you your eyebrows. I ask only for stones."), rows: list.map((r) => { const cost = Math.round((30 + r.diff * r.diff * 14) * mult), okk = rank + 1 >= r.rank; return { text: itemName(r.pill), sub: okk ? `${cost} spirit stones` : `Requires ${ALCHEMY_RANKS[r.rank - 1].name}`, icon: okk ? itemIcon(r.pill) : "lock", do: async () => { if (!okk) return teach(p, n, back); if (await confirm(p, `§8${itemName(r.pill)}`, `§7${ITEM[r.pill].lore}\n\n§7Ingredients: §f${Object.entries(r.need).map(([k, v]) => `${v} ${itemName(k)}`).join(", ")}\n\n§7Price: §f${cost} spirit stones`, "Learn it", "Another time")) { if (pay(p, cost)) learnRecipe(p, r.pill); else say(p, "§cYou cannot afford that."); } return teach(p, n, back); } }; }) });
}
async function arrays(p, n, back) { await menu(p, { title: "§8Formations", back, body: `${quote(n, "A formation is a question asked in five places at once.")}\n\n§fHow to build one\n§71. Place a §fFormation Core§7.\n2. Count §ffive paces§7 north, east, south and west of it, and stand a §fFormation Flag§7 on each.\n3. Touch the core and choose which array it should breathe.\n\n§7A flag may stand one block higher or lower than the core. If one is missing, its place glows red when you try.`, rows: [["formation_core", 32], ["formation_flag", 8]].map(([id, price]) => ({ text: `Buy ${itemName(String(id))}`, sub: `${price} spirit stones`, icon: "formation", do: async () => { if (pay(p, Number(price))) { give(p, String(id), 1); soundTo(p, "coin", 0.9); } else say(p, "§cYou cannot afford that."); return arrays(p, n, back); } })) }); }
async function riddle(p, n, back) {
  const q = data(p).quest; q.riddles ??= 0; const R = RIDDLES[q.riddles % RIDDLES.length]; const order = R.a.map((a, i) => ({ a, i })); order.sort((x, y) => hash(x.i + q.riddles * 7, 3) - hash(y.i + q.riddles * 7, 3)); await menu(p, { title: "§8" + n.name, back, body: quote(n, R.q), rows: order.map((o) => ({ text: o.a, icon: "talk", do: async () => { const right = o.i === R.c; if (right) { q.riddles++; touch(p, "quest"); soundTo(p, "pulse_perfect", 0.9); gainInsight(p, q.riddles <= RIDDLES.length ? 6 : 2); if (q.riddles % 4 === 0) give(p, chance(0.4) ? "jade_key" : "spirit_stone_mid", 1); say(p, `§e${n.name}§r: §o${pick(["Yes. It was funnier in the original wind.", "Correct! I had hoped to keep that stone.", "Hm! You think sideways. Good. Straight ahead is mostly walls."])}`); } else { pay(p, 1); soundTo(p, "pulse_miss", 0.7); say(p, `§e${n.name}§r: §o${pick(["No. One stone, please. Wisdom has overheads.", "Wrong, but wrong in an interesting place."])}`); } emit("riddle", p, right); } })) });
}

// ---------------------------------------------------------------- the conversation itself
export async function talkTo(p, id) {
  const n = NPC[id]; if (!n) return; const d = data(p), met = d.log.met[id] ?? 0; if (!met || now() - (d.rt.talkAt?.[id] ?? -9999) > 400) { d.log.met[id] = met + 1; touch(p, "log"); } (d.rt.talkAt ??= {})[id] = now(); emit("talk", p, id); const greet = n.greet[met === 0 ? 0 : (met % Math.max(1, n.greet.length - 1)) + (n.greet.length > 1 ? 1 : 0)] ?? n.greet[0]; await room(p, n, greet.replace("{name}", p.name));
}
async function room(p, n, line) {
  const back = () => room(p, n, line); const T = turnIns(p, n.id), O = offers(p, n.id); const doing = Object.keys(data(p).quest.active).map((q) => QUEST[q]).filter((q) => q && endNpc(q) === n.id && !T.includes(q)); const soon = !O.length && !T.length ? soonFrom(p, n.id) : null;
  await menu(p, { title: "§8" + n.name, body: `§7${n.title}\n\n§r${quote(n, line)}${doing.length ? "\n\n" + doing.map((q) => `${questColor(q)}${q.name}§r\n${progress(p, q).map((s) => `${s.ok ? "§a✔" : "§7-"} ${s.text}${s.need > 1 ? ` §8${Math.min(s.have, s.need)}/${s.need}` : ""}`).join("\n")}`).join("\n") : ""}${soon ? `\n\n§8Something is on their mind, but they would rather wait until you reach ${REALMS[soon.realm].name}.` : ""}`, rows: [...T.map((q) => ({ text: `${q.name} (finished)`, icon: "gift", do: () => turnIn(p, n, q, back) })), ...O.map((q) => ({ text: q.name, sub: "New quest", icon: "quests", do: () => offerQuest(p, n, q, back) })), ...n.svc.map((s) => SERVICE[s]?.(p, n, back)), n.topics.length && { text: "Talk", icon: face(n), do: () => topics(p, n, back) }, { text: "Farewell", icon: "ok" }] });
}
async function topics(p, n, back) { await menu(p, { title: "§8" + n.name, back, body: "§7What would you like to ask about?", rows: n.topics.map(([label, text]) => ({ text: label, icon: "talk", do: () => read(p, "§8" + label, quote(n, text), () => topics(p, n, back)) })) }); }
export function startTalk() {
  world.beforeEvents.playerInteractWithEntity.subscribe((ev) => { const e = ev.target, p = ev.player; if (e?.typeId !== "poti:npc") return; ev.cancel = true; soon(() => { if (!ok(e) || !ok(p)) return; const id = npcId(e); if (!id) return; const d = data(p); if (now() - (d.rt.talkTick ?? -99) < 8 || d.rt.menu) return; d.rt.talkTick = now(); if (now() - d.rt.combatAt < 60) { tip(p, "§7This is not the moment for conversation."); return; } try { e.playAnimation("animation.poti.human.talk", { blendOutTime: 0.3 }); } catch { /* fine */ } openSoon(p, () => talkTo(p, id)); }, "talk"); });
}
void QUESTS; void HERBS; void WEAPON; void RECIPE; void worldData; void stats; void buff; void mySect; void npcHome; void siteAt; void artOf;
