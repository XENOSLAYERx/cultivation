// Realm breakthroughs: preparation, ritual, tribulation, result. Failure costs time and pride, never a stage.
import { data, touch, save } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { wait, now, ok, alive, clamp, chance, V, hpOf, players, report, round, soon } from "../core/util.js";
import { particle, model, sound, soundTo, animate, actionTitle, ring, shake, orbitShot, burst, fade } from "../core/fx.js";
import { REALMS, MAX_REALM } from "../data/realms.js";
import { TECH } from "../data/techniques.js";
import { ITEM, PILL, PILL_QUALITY, itemName } from "../data/items.js";
import { BOSS } from "../data/creatures.js";
import { count, take, bare } from "../core/inv.js";
import { say, atPeak, losePart, addInjury, rankOf, nameplate, alchemyRank, gainInsight, grantTitle } from "./progress.js";
import { startMeditation, stopMeditation, askPulse } from "./cultivation.js";
import { runTribulation, TRIB_NAME } from "./tribulation.js";
import { densityAt } from "../world/regions.js";

/** Every way to have "chosen a path" before the soul is transformed; swords are only one of them. */
const pathWalked = (d) => !!d.tech.path || d.core.body >= 3 || alchemyRank(d.craft.xp) >= 2 || d.sect.rank >= 2 || !!d.sect.own || Object.values(d.tech.known).some((x) => rankOf(x) >= 3);
/** Best pill of its family in the bag: [item id, quality index]. */
function bestPill(p, base) { for (let q = 3; q >= 0; q--) { const id = base + PILL_QUALITY[q].key; if (count(p, id) > 0) return [id, q]; } return null; }
const MASTERY_NAME = ["Initiate", "Adept", "Major Success", "Perfection", "Transcendent"];
/** Requirements for entering the next realm, with progress, for the Codex and the ritual itself. */
export function requirements(p) {
  const d = data(p), c = d.core, next = REALMS[c.r + 1]; if (!next) return []; const out = [{ ok: atPeak(c), text: `${REALMS[c.r].name} filled to the peak`, have: "" }]; const primed = c.primed[c.r + 1] !== undefined;
  for (const n of next.needs) switch (n.k) {
    case "examined": out.push({ ok: c.examined, text: "Spiritual root examined", have: "", hint: "Su Lan, Clearwater Village" }); break;
    case "method": out.push({ ok: !!c.method, text: "A cultivation method learned", have: "", hint: "The examiner will teach you" }); break;
    case "pulses": out.push({ ok: c.pulses >= n.n, text: "Meridian pulses answered", have: `${Math.min(c.pulses, n.n)}/${n.n}`, hint: "Meditate and tap when the marker meets the light" }); break;
    case "item": { const id = bare(n.id); if (primed) { out.push({ ok: true, text: `${itemName(id)} already absorbed`, have: "" }); break; } const have = PILL[id] ? PILL_QUALITY.reduce((s, q) => s + count(p, id + q.key), 0) : count(p, id); out.push({ ok: have >= n.n, text: itemName(id), have: `${Math.min(have, n.n)}/${n.n}`, item: id, n: n.n, hint: PILL[id] ? "Refine it at an alchemy furnace" : "Dropped in the Immortal Territories" }); break; }
    case "techniques": { const k = Object.keys(d.tech.known).length; out.push({ ok: k >= n.n, text: "Techniques known", have: `${Math.min(k, n.n)}/${n.n}` }); break; }
    case "density": { const v = d.rt.density || densityAt(p); out.push({ ok: v >= n.n, text: "Spiritual density here", have: `${round(v, 1)}/${n.n}`, hint: "Azure Mountains, or a gathering array" }); break; }
    case "boss": { const id = bare(n.id); out.push({ ok: !!d.log.bosses[id], text: `Defeated ${BOSS[id].name}`, have: "" }); break; }
    case "regions": { const k = Object.keys(d.log.regions).filter((x) => x !== "mortal").length; out.push({ ok: k >= n.n, text: "Great regions visited", have: `${Math.min(k, n.n)}/${n.n}` }); break; }
    case "mastery": { const k = Object.values(d.tech.known).filter((x) => rankOf(x) >= n.rank).length; out.push({ ok: k >= n.n, text: `Techniques at ${MASTERY_NAME[n.rank]}`, have: `${Math.min(k, n.n)}/${n.n}` }); break; }
    case "path": out.push({ ok: pathWalked(d), text: "A path chosen", have: "", hint: "A sword path, 3 tempered layers, Pill Adept, Core Disciple, or one technique at Perfection" }); break;
    case "body": out.push({ ok: c.body >= n.n, text: "Body layers tempered", have: `${Math.min(c.body, n.n)}/${n.n}` }); break;
    case "inheritance": { const k = Object.keys(d.quest.inherit).length; out.push({ ok: k >= n.n, text: "Inheritances received", have: `${Math.min(k, n.n)}/${n.n}` }); break; }
    default: report("breakthrough", "unknown requirement " + n.k);
  }
  return out;
}
/** Success chance before the ritual, itemised so nothing about it is hidden from the player. */
export function successChance(p) {
  const d = data(p), c = d.core, st = stats(p), r = c.r + 1, next = REALMS[r]; if (!next) return { total: 0, parts: [] };
  /** @type {[string, number][]} */ const parts = [["Base", next.chance]]; const add = (n, v) => { if (Math.abs(v) >= 0.005) parts.push([n, v]); };
  if (next.chance < 1) { const it = next.needs.find((n) => n.k === "item"); if (it && PILL[bare(it.id)]) { const q = c.primed[r] ?? bestPill(p, bare(it.id))?.[1] ?? 0; add(`${PILL_QUALITY[q].name} pill`, PILL_QUALITY[q].chance); } add("Spiritual density", clamp((d.rt.density - 1.5) * 0.05, -0.05, 0.14)); add("Luck", clamp(st.luck * 0.0008, -0.03, 0.08)); add("Hard lessons", (c.pity[r] ?? 0) * 0.12); add("Deviation", -c.dev * 0.0025); add("Injury", -c.inj * 0.003); }
  return { total: clamp(parts.reduce((s, x) => s + x[1], 0), 0.05, 1), parts };
}
export function canBreak(p) { const d = data(p), c = d.core; if (c.r >= MAX_REALM) return "There is no realm above you. Only the sky."; const miss = requirements(p).find((x) => !x.ok); if (miss) return `Not yet: ${miss.text}${miss.have ? ` (${miss.have})` : ""}.${miss.hint ? ` ${miss.hint}.` : ""}`; if (d.rt.busy || d.rt.trib || d.rt.duel || d.rt.session) return "Finish what you are doing first."; if (now() - d.rt.combatAt < 160) return "Not with blood in the air. Find a quiet moment."; if (hpOf(p).cur < hpOf(p).max * 0.6) return "Heal your wounds first."; return ""; }
/** The whole sequence. Safe against disconnects: the pill, once absorbed, is remembered for the next attempt. */
export async function breakthrough(p) {
  const why = canBreak(p); if (why) return why; const d = data(p), c = d.core, rt = d.rt, st = stats(p), r = c.r + 1, next = REALMS[r], dim = p.dimension; const chanceNow = successChance(p); if (rt.med) stopMeditation(p, true); await wait(2);
  const sit = startMeditation(p, false, { ritual: true }); if (sit) return sit; rt.busy = true; const m = rt.med; m.hold = true; m.title = `${next.color}${next.name}`; let won = false;
  try {
    const it = next.needs.find((n) => n.k === "item"); let q = c.primed[r]; if (it && q === undefined) { const id = bare(it.id); if (PILL[id]) { const b = bestPill(p, id); take(p, b[0], 1); q = b[1]; } else { take(p, id, it.n); q = 0; } c.primed[r] = q; touch(p, "core"); save(p); }
    const at = { ...p.location }; const stop = orbitShot(p, 7, 5.5, 2.4, 0.55); actionTitle(p, `${next.color}Breakthrough`, `§7${REALMS[c.r].name} §f» ${next.color}${next.name}`, 12, 80, 20); sound("break_start", dim, at, 1);
    for (let i = 0; i < 6 && ok(p) && rt.med === m; i++) { particle("qi_gather", dim, at, { color: next.glow, radius: 2 + i * 0.5 }); particle(`rune_${i % 4}`, dim, V.up(at, 1), { color: next.glow, radius: 1.6 + i * 0.2 }); if (i % 2 === 0) model("ring", dim, V.up(at, 0.1 + i * 0.35), { size: 1.4 + i * 0.35, life: 7 - i, motion: "spin", speed: 1 + i * 0.3, color: next.glow, must: true }); await wait(24); } stop();
    if (!ok(p) || rt.med !== m) return "The ritual was broken. Nothing is lost.";
    let bonus = 0; if (next.chance < 1) { say(p, "§7Three gates stand along your spine. §fGuide the Qi through them on the beat."); for (let i = 0; i < 3; i++) { m.title = `${next.color}Gate ${i + 1} of 3`; const g = await askPulse(p); if (g < 0 || !ok(p) || rt.med !== m) { if (ok(p)) say(p, "§7You rise too early. The Qi settles back; nothing is lost."); return ""; } bonus += [-0.04, 0.02, 0.05][g]; soundTo(p, g === 2 ? "pulse_perfect" : g ? "pulse" : "pulse_miss", 0.9, 0.9 + i * 0.12); burst(dim, V.up(p.location, 0.8), g ? next.glow : "dark", 1 + g * 0.6); await wait(10); } }
    stopMeditation(p, true); await wait(6); let failedTrib = false;
    if (next.trib) { const sev = severity(p, r, q ?? 0); const res = await runTribulation(p, next.trib, sev); if (!ok(p)) return ""; if (!res) failedTrib = true; else bonus += 0.22; await wait(12); }
    if (!ok(p) || !alive(p)) return ""; const roll = clamp(chanceNow.total + bonus, 0.05, 1); won = !failedTrib && chance(roll);
    if (won) await ascend(p, r); else fail(p, r, failedTrib, roll);
  } catch (e) { report("breakthrough", e); if (ok(p)) say(p, "§7The attempt dissolved. Nothing is lost."); } finally { rt.busy = false; if (ok(p)) { stopMeditation(p, true); if (next.trib) soon(() => { try { p.camera.clear(); } catch { /* gone */ } }); } } void st; return "";
}
/** How hard the sky presses. Shown to the player before the attempt. */
export function severity(p, r, q = 0) { const c = data(p).core, st = stats(p); let s = (st.root?.trib ?? 1) * (1 + st.trib) * (1 - q * 0.05) * (0.85 + r * 0.02); if (c.karma < 0) s *= 1 + Math.min(0.15, -c.karma * 0.001); else s *= 1 - Math.min(0.08, c.karma * 0.0006); s *= 1 - Math.min(0.25, (c.pity[r] ?? 0) * 0.08); return clamp(s, 0.45, 1.7); }
export const tribulationText = (p) => { const r = data(p).core.r + 1, t = REALMS[r]?.trib; if (!t) return ""; const s = severity(p, r, data(p).core.primed[r] ?? 0); return `${TRIB_NAME[t][0]}§r §7(${s < 0.75 ? "mild" : s < 1.05 ? "moderate" : s < 1.35 ? "severe" : "dreadful"})`; };
async function ascend(p, r) {
  const d = data(p), c = d.core, R = REALMS[r], dim = p.dimension, l = p.location; c.r = r; c.s = 1; c.cp = 0; delete c.pity[r]; delete c.primed[r]; c.dev = Math.max(0, c.dev - 30); d.rt.told = null; d.rt.statDirty = true; c.qi = stats(p).qiMax; touch(p, "core"); save(p);
  animate(p, "ascend"); try { p.addEffect("levitation", 26, { amplifier: 1, showParticles: false }); p.addEffect("slow_falling", 90, { showParticles: false }); p.addEffect("resistance", 100, { amplifier: 4, showParticles: false }); } catch { /* gone */ }
  model("pillar", dim, l, { size: 2.2, life: 3.6, color: R.glow, must: true }); model("halo", dim, V.up(l, 3), { size: 2.6, life: 3.4, color: R.glow, motion: "spin", speed: 1.5, must: true }); for (let i = 0; i < 3; i++) { ring(dim, l, R.glow, 5 + i * 4, 0.7); particle("petal", dim, V.up(l, 1), { color: R.glow, radius: 2.5 }); sound(i ? "temple_bell" : "break_success", dim, l, 1, 1 + i * 0.12); await wait(12); if (!ok(p)) return; } shake(dim, l, 0.5, 0.8, 30); const h = hpOf(p); h.set(h.max);
  actionTitle(p, `${R.color}${R.name}`, `§f${R.unlock[0]}`, 8, 80, 24); say(p, `§l${R.color}You have entered ${R.name}.§r\n§7Now open to you:\n${R.unlock.map((u) => `§f - ${u}`).join("\n")}`); if (r >= 3) for (const o of players()) if (o.id !== p.id) say(o, `§7The heavens stir: §f${p.name}§7 has entered ${R.color}${R.name}§7.`); nameplate(p); gainInsight(p, 6 + r * 4); if (r === MAX_REALM) grantTitle(p, "Immortal Emperor"); emit("realm", p, r); await wait(30);
}
function fail(p, r, byTrib, roll) {
  const d = data(p), c = d.core; c.pity[r] = Math.min(5, (c.pity[r] ?? 0) + 1); const lost = losePart(p, byTrib ? 0.1 : 0.15); addInjury(p, byTrib ? 20 : 25); sound("break_fail", p.dimension, p.location); fade(p, { red: 0.25, green: 0, blue: 0.05 }, 0.1, 0.2, 0.8); shake(p.dimension, p.location, 0.6, 0.6); particle("burst", p.dimension, V.up(p.location, 1), { color: "dark", size: 2 }); animate(p, "kneel");
  actionTitle(p, "§cThe door stays shut", "§7but it has moved", 6, 60, 20); say(p, `§cBreakthrough failed${byTrib ? " beneath the tribulation" : ` §7(the odds were ${Math.round(roll * 100)}%)`}§c.§7 You lose ${round(lost)} cultivation and carry an injury. The pill's strength stays in you, and each failure teaches you §f+12%§7 for next time.`); emit("breakFail", p, r); save(p);
}
/** Immortal Emperors may invite heaven to try again, forever. */
export async function endlessTribulation(p) {
  const d = data(p); if (d.core.r < MAX_REALM) return "Only an Immortal Emperor may invite heaven to try again."; if (d.rt.busy || d.rt.trib || d.rt.duel || d.rt.session) return "Finish what you are doing first."; d.rt.busy = true; const kinds = ["lightning", "void", "soul", "fire", "heart_demon"]; let i = 0;
  try { for (;;) { actionTitle(p, "§6Endless Tribulation", `§7Wave ${i + 1}`, 6, 30, 10); await wait(40); if (!ok(p) || !alive(p)) break; const won = await runTribulation(p, kinds[i % kinds.length], 0.9 + i * 0.12); if (!won || !ok(p)) break; i++; gainInsight(p, 10 + i * 4); if (i % 3 === 0) { const { give } = await import("../core/inv.js"); give(p, "immortal_essence", 1 + Math.floor(i / 3)); } } if (ok(p)) { const best = i > d.log.endless; if (best) { d.log.endless = i; touch(p, "log"); } say(p, `§6Endless Tribulation:§f ${i} wave${i === 1 ? "" : "s"} endured.${best ? " §eA new record." : ` §7Best: ${d.log.endless}`}`); emit("endless", p, i); } } finally { d.rt.busy = false; } return "";
}
void TECH; void ITEM;
