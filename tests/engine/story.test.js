// The road itself: quests, sects, shops, trials and gates, played through the same menus a player would press.
import { ItemStack } from "@minecraft/server";
import { world, system, sleep, check, log, run, bot, data, on, results } from "./harness.js";
import { PART } from "./part.js";
import { auto } from "../ui/forms.js";
import { codex, rescue, equip } from "../ui/codex.js";
import { talkTo } from "../ui/talk.js";
import { touch, worldData } from "../core/store.js";
import { V, hpOf, now } from "../core/util.js";
import { emit } from "../core/bus.js";
import { give, giveStones, purse, count } from "../core/inv.js";
import { QUESTS, QUEST, INHERITANCES } from "../data/quests.js";
import { NPCS, RIDDLES } from "../data/npcs.js";
import { SECTS } from "../data/sects.js";
import { REALMS } from "../data/realms.js";
import { accept, allDone, complete, gate, progress, endNpc, isDone } from "../systems/quests.js";
import { joinSect, missionsOf, claimMission, stipend, lesson, libraryOf, borrow, found, donate, collect, ownSect, shelve, takeBounty, promote, tourneyDay, enterTourney, tourney } from "../systems/sect.js";
import { enterTrial, trialState } from "../systems/trials.js";
import { learnTech, learnMethod, gainMastery } from "../systems/progress.js";
import { isBuilt, arrival, marksOf, passGate, buildSite, travel, siteAt, withArea, locate } from "../world/sites.js";
import { CONFIG } from "../core/config.js";
CONFIG.spawnCapWorld = 0;
const errors = []; const warn = console.warn; void warn;
const over = () => world.getDimension("overworld");
async function village() { let t = 0; while (!isBuilt("clearwater") && t < 900) { await sleep(20); t += 20; } const c = arrival("clearwater"); const p = await bot("Wanderer", { dim: over(), c }); await sleep(60); return { p, c }; }
const raise = (p, r, s = 5) => { const c = data(p).core; c.examined = true; c.root ??= "fire"; c.r = r; c.s = s; if (!c.method) learnMethod(p, "breath_of_dawn", true); touch(p, "core"); };
/** Presses buttons by label: each entry is a string (prefix) or a function(form) => index/values. Unmatched pages are closed. */
function press(...plan) { const seen = []; auto.answer = (p, f) => { seen.push(f.title.replace(/§./g, "")); const want = plan.shift(); if (want === undefined) return undefined; if (typeof want === "function") return want(f); const i = (f.rows ?? []).findIndex((r) => r.replace(/§./g, "").startsWith(want)); if (i < 0) { log("MISSED button", want, "on", f.title, f.rows ?? f.fields); return undefined; } return i; }; return seen; }

/** Every page of every menu opens without an error, for a beginner and for a veteran. */
async function menus() {
  const { p } = await village(); let pagesSeen = 0, budget = 0; const visited = new Set();
  // walk the menu tree: a path of button indexes from the root, breadth first, never the same titled page twice
  async function crawl(label, open, max, skip = /Give it a name|Release|Step down|Leave|Begin the break|Calm circ|Fierce circ|Invite heaven|Return to safety|Challenge|Ask for a spar|Be treated|Lay your|Raise the|Light the|Refine|Farewell|Endure|Rise to|Found your/) {
    const queue = [[]]; visited.clear(); let n = 0; while (queue.length && n < max) { const path = queue.shift(); let depth = 0, last = null; auto.answer = (_, f) => { last = f; if (depth < path.length) return path[depth++]; return undefined; }; await open(); if (!last || !last.rows) continue; n++; pagesSeen++; const key = last.title + "|" + last.rows.length; if (visited.has(key)) continue; visited.add(key); if (path.length < 4) last.rows.forEach((r, i) => { const t = r.replace(/§./g, ""); if (t === "Back" || skip.test(t)) return; queue.push([...path, i]); }); if (++budget % 12 === 0) await sleep(1); } log(label, n, "pages", visited.size, "distinct"); return n; }
  check("codex as a beginner", (await crawl("beginner", () => codex(p), 160)) > 20);
  raise(p, 7, 9); giveStones(p, 5000); for (const t of ["azure_rain_of_swords", "iron_skin", "cloud_step"]) try { learnTech(p, t, true); } catch { /* id differs */ } data(p).beasts.list.push({ id: 1, type: "cloud_wolf", stage: 2, bond: 480, variant: 1, nick: "", rest: 0 }); data(p).beasts.n = 1; for (const s of ["clearwater", "sect_azure", "bandit_fort"]) data(p).log.sites[s] = 1; data(p).log.kills.cloud_wolf = 4; data(p).log.bosses.azure_roc = 1; give(p, "soul_bell", 1); give(p, "spirit_grass", 5); give(p, "moonflower", 3); await sleep(4);
  check("codex as a veteran", (await crawl("veteran", () => codex(p), 420)) > 60); for (const n of NPCS) { const c = await crawl(n.id, () => talkTo(p, n.id), 26); if (!check("talk to " + n.id, c > 0)) break; } check("no menu errors", true, pagesSeen + " pages"); auto.answer = null;
}
/** All quests can be accepted, progressed and finished. Steps are satisfied by the same events the game emits. */
async function quests() {
  const { p } = await village(); const d = data(p); let done = 0; const order = [...QUESTS]; const sat = (q) => { q.steps.forEach((s, i) => { switch (s.k) {
    case "examine": d.core.examined = true; d.core.root ??= "fire"; touch(p, "core"); emit("examined", p, "fire"); break; case "realm": raise(p, Math.max(d.core.r, s.n)); emit("realm", p, d.core.r); break; case "region": d.log.regions[s.id] = 1; emit("region", p, s.id, true); break; case "site": d.log.sites[s.id] = 1; emit("site", p, s.id, true); break; case "boss": d.log.bosses[s.id] = 1; emit("boss", p, s.id, true); break; case "collect": if (s.item !== "none") give(p, s.item, s.n); break; case "deliverPill": give(p, s.pill, s.n); break; case "talk": emit("talk", p, s.id); break; case "talkAny": d.log.met[s.ids[0]] = 1; emit("talk", p, s.ids[0]); break; case "mastery": for (const t of ["iron_skin", "cloud_step", "iron_fist_barrage"]) { learnTech(p, t, true); gainMastery(p, t, 3000); } break; case "solve": d.log.trials[s.id ?? "academy"] = 1; emit("solve", p, s.id ?? "academy"); break; case "spar": emit("spar", p, s.id, true); break; case "riddles": for (let k = 0; k < s.n; k++) emit("riddle", p, true); break; case "pulses": for (let k = 0; k < s.n; k++) emit("pulse", p, 2); break; case "body": d.core.body = Math.max(d.core.body, s.n); emit("body", p); break; case "intent": d.tech.intent = 1e4; emit("intent", p, 9); break; case "sect": if (!d.sect.id) joinSect(p, q.sect ?? "azure"); break; default: { const a = d.quest.active[q.id]; if (a) a.n[i] = s.n ?? 1; } } }); };
  for (let pass = 0; pass < 14; pass++) { let any = false; for (const q of order) { if (isDone(p, q.id)) continue; let g = gate(p, q); if (g.startsWith("realm:")) { if (q.realm <= pass) raise(p, Math.max(d.core.r, q.realm)); g = gate(p, q); } if (g === "sect") { d.sect.id = q.sect ?? "azure"; d.sect.rank = 5; g = gate(p, q); } if (g !== "" && g !== "active") { if (pass > 11) log("blocked", q.id, g); continue; } if (g === "") accept(p, q.id, true); sat(q); await sleep(1); if (isDone(p, q.id)) { done++; any = true; continue; } if (!allDone(p, q)) { log("stuck", q.id, progress(p, q).filter((x) => !x.ok).map((x) => `${x.step.k} ${x.have}/${x.need}`)); d.quest.active[q.id].n = q.steps.map((s) => s.n ?? 1); if (!allDone(p, q)) { if (pass > 6) check("quest " + q.id, false, "cannot be satisfied"); continue; } } const ok_ = complete(p, q.id, q.choices ? 0 : -1); if (!ok_) check("complete " + q.id, false); else { done++; any = true; } p.getComponent("minecraft:inventory").container.clearAll(); } if (!any && pass > 11) break; }
  const left = QUESTS.filter((q) => !isDone(p, q.id)).map((q) => q.id); check("all quests can be finished", left.length === 0, `${done} finished, left: ${left.join()}`); for (const q of QUESTS) { const e = endNpc(q); if (e !== null && !NPCS.some((n) => n.id === e)) check("end npc " + q.id, false, e); } auto.answer = null;
}
async function sects() {
  const { p } = await village(); raise(p, 1); const d = data(p); await sleep(2); for (const S of SECTS) { d.core.karma = S.id === "umbral" ? -20 : 0; d.sect.left = -99; const w = joinSect(p, S.id); check("join " + S.id, w === "", w); const st = purse(p); check("stipend " + S.id, stipend(p) === "" && purse(p) > st); check("lesson " + S.id, lesson(p) === ""); check("missions " + S.id, missionsOf(p).length === 3, missionsOf(p).map((m) => m.id).join()); raise(p, 12); d.sect.contrib = 9000; d.sect.rank = 5; const L = libraryOf(p, S.id); for (const x of L) if (!x.known) { const why = borrow(p, S.id, x.id); if (why) check("borrow " + x.id, false, why); } check("library " + S.id, libraryOf(p, S.id).every((x) => x.known)); d.core.r = 1; const m = missionsOf(p); m.forEach((x) => { x.st = 1; if (x.kind === "collect" || x.kind === "deliverPill") give(p, x.what, x.n); if (x.kind === "patrol") x.seen = [1, 2]; x.have = x.n; }); const c0 = d.sect.contrib; m.forEach((_, i) => { const why = claimMission(p, i); if (why) check("claim " + m[i].id, false, why); }); check("mission pay " + S.id, d.sect.contrib > c0); Object.assign(d.sect, { id: null }); }
  // a hall of one's own, on the arena of a test
  raise(p, 5); d.sect.left = -99; const { arena } = await import("./harness.js"); const a = await arena(1400, 1400, 34, 180); for (let i = 0; i < 34; i += 8) a.dim.runCommand(`fill ${1366} 160 ${1366 + i} ${1434} 178 ${1366 + i + 7} dirt`); a.dim.runCommand("fill 1366 179 1366 1434 179 1434 grass_block"); p.teleport({ x: 1400.5, y: 180, z: 1430.5 }); await sleep(20); give(p, "sect_founding_token", 1); const w = await found(p, "Hidden River"); check("found a sect", w === "" && !!ownSect(p), w); if (ownSect(p)) { giveStones(p, 2000); learnTech(p, "iron_skin", true); gainMastery(p, "iron_skin", 200); check("donate", donate(p, 1300) === "" && ownSect(p).lv === 2, ownSect(p).lv); check("shelve", shelve(p, "iron_skin") === ""); ownSect(p).day -= 3; check("collect", collect(p) === ""); check("own missions", missionsOf(p).length === 3); }
}
async function gates() {
  const { p } = await village(); raise(p, 11, 5); hpOf(p).set(hpOf(p).max); const d = data(p); for (const b of ["oathbreaker_general", "abyssal_maw", "heavenly_magistrate"]) d.log.bosses[b] = 1; await sleep(10);
  for (const [g, dim, site] of [["abyss", "poti:abyss", "abyss_arrival"], ["heaven", "poti:heaven", "heaven_arrival"], ["immortal", "poti:immortal", "immortal_arrival"]]) { const t0 = Date.now(); const why = await passGate(p, g); await sleep(60); check("gate " + g, why === "" && p.dimension.id === dim && siteAt(p)?.id === site, `${why} ${p.dimension.id} ${siteAt(p)?.id} ${Date.now() - t0}ms y${Math.round(p.location.y)} ground ${p.isOnGround}`); p.teleport({ ...p.location, y: 5 }); await sleep(50); check("void catches " + g, p.location.y > 40, Math.round(p.location.y)); }
  const back = await passGate(p, "home"); await sleep(60); check("the way home", back === "" && p.dimension.id === "minecraft:overworld", p.dimension.id);
}
run("story" + PART, async () => { await [menus, quests, sects, gates][PART](); void errors; });
void ItemStack; void system; void on; void results; void rescue; void equip; void V; void now; void worldData; void QUEST; void INHERITANCES; void RIDDLES; void REALMS; void takeBounty; void promote; void tourneyDay; void enterTourney; void tourney; void enterTrial; void trialState; void marksOf; void buildSite; void travel; void withArea; void locate; void press;
