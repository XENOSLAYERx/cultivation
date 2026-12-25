// Quests: one small engine that understands every step kind used in data/quests.js.
import { data, touch, worldData, touchWorld } from "../core/store.js";
import { stats, intentLevel } from "../core/stats.js";
import { emit, on } from "../core/bus.js";
import { loop, players, V, chance, isNight, round, later } from "../core/util.js";
import { soundTo, actionTitle, particle } from "../core/fx.js";
import { QUESTS, QUEST } from "../data/quests.js";
import { NPC } from "../data/npcs.js";
import { BOSS } from "../data/creatures.js";
import { PILL_QUALITY, itemName } from "../data/items.js";
import { REALMS } from "../data/realms.js";
import { count, take, giveAll, giveStack, give } from "../core/inv.js";
import { TECH } from "../data/techniques.js";
import { say, tip, gainCp, gainInsight, gainIntent, gainBody, gainAlchemy, addKarma, learnTech, learnMethod, grantTitle, knows, rankOf } from "./progress.js";
import { learnRecipe } from "./alchemy.js";
import { makeManual } from "./items.js";
import { siteAt, locate, npcHome } from "../world/sites.js";
import { onTracker, pointer } from "../ui/hud.js";

const Q = (p) => data(p).quest; const COLOR = { main: "§6", sect: "§b", explore: "§a", hidden: "§d" };
export const questColor = (q) => COLOR[q.type]; export const isDone = (p, id) => Q(p).done.includes(id); export const isActive = (p, id) => id in Q(p).active;
/** Why a quest cannot be taken yet, or "" when it can. */
export function gate(p, q) { const d = data(p); if (isDone(p, q.id)) return "done"; if (isActive(p, q.id)) return "active"; if (d.core.r < q.realm) return `realm:${q.realm}`; if (q.req.some((r) => !isDone(p, r))) return "req"; if (q.sect && d.sect.id !== q.sect) return "sect"; if (q.sectAny && !d.sect.id && !d.sect.own) return "sect"; return ""; }
export const offers = (p, npc) => QUESTS.filter((q) => q.giver === npc && !q.auto && gate(p, q) === "");
/** Quests this person would give later, for a friendly hint. */
export const soonFrom = (p, npc) => QUESTS.find((q) => q.giver === npc && q.type !== "hidden" && gate(p, q).startsWith("realm:"));
export const endNpc = (q) => (q.end === undefined ? q.giver : q.end);
export const turnIns = (p, npc) => Object.keys(Q(p).active).map((id) => QUEST[id]).filter((q) => q && endNpc(q) === npc && allDone(p, q));

// ---------------------------------------------------------------- step progress: some steps are counted, others simply looked up
function status(p, q, i) {
  const s = q.steps[i], d = data(p), a = Q(p).active[q.id], n = a?.n[i] ?? 0, need = s.n ?? 1; const flag = (b) => [b ? 1 : 0, 1];
  switch (s.k) {
    case "examine": return flag(d.core.examined); case "realm": return flag(d.core.r >= s.n); case "region": return flag(!!d.log.regions[s.id]); case "site": return flag(!!d.log.sites[s.id]); case "boss": return flag(!!d.log.bosses[s.id]);
    case "bosses": return [Math.min(need, Object.keys(d.log.bosses).filter((b) => BOSS[b]?.region).length), need]; case "talkAny": return flag(s.ids.some((x) => d.log.met[x])); case "collect": return [Math.min(need, count(p, s.item)), need]; case "intent": return [Math.min(need, intentLevel(d.tech.intent)), need]; case "body": return [Math.min(need, d.core.body), need];
    case "mastery": return [Math.min(need, Object.values(d.tech.known).filter((x) => rankOf(x) >= s.rank).length), need]; case "solve": return flag(!!d.log.trials[s.id]); case "deliverPill": return [Math.min(need, PILL_QUALITY.reduce((t, x) => t + count(p, s.pill + x.key), 0)), need]; case "talk": case "night": case "spar": return flag(n >= 1); default: return [Math.min(need, Math.floor(n)), need];
  }
}
export const progress = (p, q) => q.steps.map((s, i) => { const [have, need] = status(p, q, i); return { text: s.text, have, need, ok: have >= need, step: s }; });
export const allDone = (p, q) => progress(p, q).every((x) => x.ok);
/** Adds to every active counted step that matches. */
function bump(p, test, v = 1) {
  const A = Q(p).active; for (const id in A) { const q = QUEST[id]; if (!q) { delete A[id]; continue; } q.steps.forEach((s, i) => { if (!test(s, q, i)) return; const [h, n] = status(p, q, i); if (h >= n) return; A[id].n[i] = (A[id].n[i] ?? 0) + v; data(p).dirty.add("quest"); const [h2] = status(p, q, i); if (h2 >= n) { soundTo(p, "pulse_perfect", 0.6); tip(p, `§a✔ §f${s.text}`, 2.5); } else if (h2 > h && ["kill", "killWith", "craft", "cast", "riddles"].includes(s.k)) tip(p, `§7${s.text} §f${h2}/${n}`, 1.8); }); } check(p);
}
/** Announces quests that have just become complete, and finishes those that need no turn-in. */
export function check(p) {
  const A = Q(p).active; for (const id of Object.keys(A)) { const q = QUEST[id], a = A[id]; if (!q) { delete A[id]; continue; } const ready = allDone(p, q); if (ready && !a.told) { a.told = 1; data(p).dirty.add("quest"); const e = endNpc(q); if (e === null) { complete(p, id); continue; } soundTo(p, "quest_new", 0.8, 1.2); say(p, `${questColor(q)}${q.name}§r: §aready. §7Return to §f${NPC[e].name}§7.`); } else if (!ready && a.told) a.told = 0; }
  if (data(p).core.examined || Object.keys(A).length === 0) for (const q of QUESTS) if (q.auto && gate(p, q) === "") accept(p, q.id);
}
export function accept(p, id, quiet = false) { const q = QUEST[id], S = Q(p); if (!q || gate(p, q) !== "") return false; S.active[id] = { n: q.steps.map(() => 0), at: Date.now() }; if (!S.track || q.type === "main" || !isActive(p, S.track)) S.track = id; touch(p, "quest"); if (!quiet) { say(p, `\n${questColor(q)}§l${q.name}§r\n§e${NPC[q.giver].name}§r: §o${q.offer}§r\n${q.steps.map((s) => `§7 - ${s.text}`).join("\n")}`); soundTo(p, "quest_new", 0.9); } emit("quest", p, id); later(1, () => check(p)); return true; }
export function abandon(p, id) { const S = Q(p); if (QUEST[id]?.auto) return false; delete S.active[id]; if (S.track === id) S.track = Object.keys(S.active)[0] ?? null; touch(p, "quest"); return true; }
export const track = (p, id) => { Q(p).track = id; touch(p, "quest"); };

// ---------------------------------------------------------------- rewards
export function rewardText(r) { if (!r) return ""; const o = []; if (r.cp) o.push(`§b${r.cp} cultivation`); if (r.insight) o.push(`§d${r.insight} insight`); if (r.contrib) o.push(`§a${r.contrib} contribution`); if (r.intent) o.push(`§f${r.intent} sword intent`); if (r.body) o.push(`§6${r.body} body tempering`); if (r.alchemy) o.push(`§2${r.alchemy} alchemy experience`); if (r.items) for (const [i, n] of Object.entries(r.items)) o.push(`§f${n > 1 ? n + "x " : ""}${itemName(i)}`); if (r.blocks) for (const [i, n] of Object.entries(r.blocks)) o.push(`§f${n}x ${itemName(i)}`); if (r.techs) for (const t of r.techs) o.push(`§e${TECH[t].name}`); if (r.recipe) o.push(`§2Recipe: ${itemName(r.recipe)}`); if (r.method) o.push("§ea cultivation method"); if (r.pick) o.push("§ea technique of your choice"); if (r.karma) o.push(`§e${r.karma > 0 ? "+" : ""}${r.karma} karma`); if (r.title) o.push(`§6Title: ${r.title}`); return o.join("§7, "); }
export function grant(p, r) {
  if (!r) return; if (r.method) learnMethod(p, r.method); if (r.cp) gainCp(p, r.cp, "quest"); if (r.insight) gainInsight(p, r.insight); if (r.intent) gainIntent(p, r.intent, false); if (r.body) gainBody(p, r.body); if (r.alchemy) gainAlchemy(p, r.alchemy); if (r.items) giveAll(p, r.items); if (r.blocks) giveAll(p, r.blocks); if (r.karma) addKarma(p, r.karma); if (r.title) grantTitle(p, r.title); if (r.recipe && !learnRecipe(p, r.recipe)) gainAlchemy(p, 40);
  if (r.contrib) { const s = data(p).sect; s.contrib += r.contrib; s.total += r.contrib; touch(p, "sect"); } if (r.flag) { Q(p).flags[r.flag] = 1; touch(p, "quest"); } if (r.techs) for (const t of r.techs) if (!knows(p, t)) learnTech(p, t); else giveStack(p, makeManual(t)); if (r.trial) { Q(p).flags["trial_" + r.trial] = 1; touch(p, "quest"); emit("trialOpen", p, r.trial); }
}
/** Hands in a quest. choice: index into q.choices; picked: technique id for "choose one" rewards. */
export function complete(p, id, choice = -1, picked = null) {
  const q = QUEST[id], S = Q(p); if (!q || !isActive(p, id) || !allDone(p, q)) return false; for (const s of q.steps) { if (s.k === "collect" && s.item !== "none") take(p, s.item, s.n); if (s.k === "deliverPill") { let n = s.n; for (const x of PILL_QUALITY) { const k = Math.min(n, count(p, s.pill + x.key)); if (k) { take(p, s.pill + x.key, k); n -= k; } } } }
  delete S.active[id]; S.done.push(id); if (S.track === id) S.track = null; touch(p, "quest"); grant(p, q.reward); if (q.reward.pick) { const t = picked && q.reward.pick.includes(picked) ? picked : q.reward.pick[0]; learnTech(p, t); } const c = q.choices?.[choice]; if (c) { if (c.karma) addKarma(p, c.karma); if (c.flag) { S.flags[c.flag] = 1; ending(p, c.flag); } grant(p, c.reward); S.flags["c_" + id] = choice + 1; }
  actionTitle(p, "", `${questColor(q)}${q.name}`, 6, 44, 16); soundTo(p, "quest_done", 1); particle("treasure", p.dimension, V.up(p.location, 0.4), { color: "yang", radius: 0.9 }); if (endNpc(q) === null) say(p, `${questColor(q)}${q.name}§r §7- ${q.done}`); say(p, `§7Received: ${rewardText(q.reward)}`); emit("questDone", p, id); later(30, () => check(p)); if (!S.track) S.track = Object.keys(S.active)[0] ?? null; return true;
}
/** The three endings of the main story change the sky for everyone in the world. */
function ending(p, flag) { if (!flag.startsWith("end_")) return; const W = worldData(); W.endings[flag] = [...(W.endings[flag] ?? []).filter((n) => n !== p.name), p.name].slice(-12); touchWorld(); emit("ending", p, flag); }

// ---------------------------------------------------------------- where to go next
export function goal(p, q) {
  const x = progress(p, q).find((y) => !y.ok); if (!x) { const e = endNpc(q); return e ? npcHome(e) : null; } const s = x.step; switch (s.k) { case "region": return locate("region:" + s.id); case "site": return locate(s.id); case "boss": return locate("boss:" + s.id); case "talk": return npcHome(s.id); case "talkAny": { const o = s.ids.map(npcHome).filter((h) => h && h.dim === p.dimension.id); o.sort((a, b) => V.flat(a.loc, p.location) - V.flat(b.loc, p.location)); return o[0] ?? null; } case "examine": return npcHome("examiner_su"); case "solve": return locate("azure_ruins"); case "spar": return npcHome(s.id); case "meditate": case "night": return s.site ? locate(s.site) : null; case "riddles": return npcHome("tianji"); case "find": return locate("region:" + s.region); default: return null; }
}
export function startQuests() {
  on("examined", (p) => check(p)); on("realm", (p) => check(p)); on("region", (p) => check(p)); on("site", (p) => check(p)); on("boss", (p) => check(p)); on("intent", (p) => check(p)); on("body", (p) => check(p)); on("mastery", (p) => check(p)); on("solve", (p) => check(p)); on("join", (p) => check(p)); on("sect", (p) => check(p));
  on("pulse", (p, g) => { if (g > 0) bump(p, (s) => s.k === "pulses"); }); on("craft", (p) => bump(p, (s) => s.k === "craft")); on("cast", (p, t) => bump(p, (s) => s.k === "cast" && s.cat === t.cat)); on("talk", (p, id) => { bump(p, (s) => s.k === "talk" && s.id === id); check(p); }); on("spar", (p, id, won) => { if (won) bump(p, (s) => s.k === "spar" && s.id === id); }); on("formation", (p) => bump(p, (s) => s.k === "formation")); on("riddle", (p, right) => { if (right) bump(p, (s) => s.k === "riddles"); });
  on("kill", (p, k) => { bump(p, (s) => s.k === "kill" && s.who.includes(k.id)); bump(p, (s) => s.k === "killWith" && s.cats.includes(k.cat)); bump(p, (s, q) => { if (s.k !== "find" || !s.from.split("|").includes(k.id) || data(p).rt.region?.id !== s.region) return false; const a = Q(p).active[q.id]; a.try = (a.try ?? 0) + 1; if (!chance(s.chance + a.try * 0.02)) return false; say(p, `§d§oTangled in the nest: ${s.item}!`); return true; }); });
  on("contract", (p, type) => bump(p, (s) => s.k === "kill" && s.orContract && s.who.includes(type))); on("meditate", (p, sec, calm) => { bump(p, (s) => s.k === "meditate" && (!s.site || siteAt(p)?.id === s.site), sec); if (calm && data(p).core.dev < 20) bump(p, (s) => s.k === "meditateCalm", sec); }); on("dealt", (p, t) => { for (const id in Q(p).active) QUEST[id]?.steps.forEach((s, i) => { if (s.k === "nearBeast" && t.typeId === "poti:" + s.id) Q(p).active[id].n[i] = 0; }); });
  loop("quest watch", 20, () => { for (const p of players()) { const A = Q(p).active; if (!Object.keys(A).length) continue; for (const id in A) { const q = QUEST[id]; if (!q) continue; q.steps.forEach((s, i) => { if (s.k === "nearBeast" && (A[id].n[i] ?? 0) < s.n && p.dimension.getEntities({ type: "poti:" + s.id, location: p.location, maxDistance: 8 }).length) { bump(p, (x, y) => x === s && y === q); tip(p, `§f${s.text.split(" ").slice(0, 3).join(" ")} §b${Math.min(s.n, A[id].n[i])}/${s.n}`, 1.2); } if (s.k === "night" && !(A[id].n[i] ?? 0) && isNight() && siteAt(p)?.id === (q.steps.find((x) => x.k === "site")?.id)) bump(p, (x, y) => x === s && y === q); }); } } });
  let k = 0; loop("quest check", 50, () => { const l = players(); if (l.length) check(l[k++ % l.length]); });
  onTracker((p) => { const S = Q(p), q = QUEST[S.track]; if (!q || !isActive(p, q.id)) return undefined; const x = progress(p, q).find((y) => !y.ok); const g = goal(p, q); const where = g ? (g.dim === p.dimension.id ? pointer(p, g.loc) + " " : "") : ""; if (!x) return `${where}§aReturn to ${NPC[endNpc(q)]?.name ?? "?"}`; const t = x.text.length > 34 ? x.text.slice(0, 33) + "…" : x.text; return `${where}§7${t}${x.need > 1 ? ` §f${round(x.have)}/${x.need}` : ""}`; }, 1);
}
void REALMS; void give; void stats;
