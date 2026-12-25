// Meditation. Sit, breathe, answer the pulses of your meridians.
import { data, touch } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit, on } from "../core/bus.js";
import { loop, players, now, later, soon, ok, alive, V, clamp, hpOf, chance, round, isNight } from "../core/util.js";
import { particle, soundTo, animate, stopAnim, sound } from "../core/fx.js";
import { ELEMENTS } from "../data/destiny.js";
import { REALMS } from "../data/realms.js";
import { say, tip, gainCp, gainQi, addDeviation, addInjury, gainInsight, costOf } from "./progress.js";
import { densityAt, densityName } from "../world/regions.js";
import { onBeforeCast } from "./techniques.js";
import { G } from "../data/glyphs.js";

export const meditating = (p) => !!data(p).rt.med;
/** Cultivation per second right now, with the reasons (shown in the Codex). */
export function cultivationRate(p, fierce = false) {
  const d = data(p), c = d.core, st = stats(p), why = []; const add = (n, k) => { if (Math.abs(k - 1) > 0.004) why.push([n, k]); return k; }; let v = d.rt.density || densityAt(p); why.push(["Spiritual density", v]);
  v *= add(st.root ? st.root.name : "Unexamined root", st.root ? 1 + (st.root.speed * st.pure - 1) : 0.8); v *= add(st.method ? st.method.name : "No method", st.methodSpeed); v *= add("Talent, sect and treasures", 1 + st.cult);
  if (st.root && d.rt.region?.el.some((e) => st.root.el.includes(e))) v *= add("Land matches your root", 1.15); if (st.root && st.method && st.root.el.includes(st.method.el)) v *= add("Method matches your root", 1.1); if (st.perk === "moonlit" && isNight()) v *= add("Moonlight", 1.35); if (st.perk === "morning" && !isNight()) v *= add("Sunlight", 1.35); if (c.inj > 0) v *= add("Injury", 1 - c.inj * 0.005); if (fierce) v *= add("Fierce circulation", 1.6); return { v, why };
}
export function startMeditation(p, fierce, o = {}) {
  const d = data(p), rt = d.rt; if (rt.med) return ""; if (!d.core.method) return "You do not know how to breathe yet. Speak with Elder Wen in Clearwater Village, then be examined."; if (now() - rt.combatAt < 120) return "Your blood is still up. Wait a few breaths."; if (!p.isOnGround) return "Sit on solid ground."; if (p.isInWater) return "The river is not a cushion."; if (rt.trib || rt.duel?.live || rt.busy) return "Not now.";
  let seat; const at = o.at ?? p.location; try { seat = p.dimension.spawnEntity("poti:seat", at); } catch { return "There is no room to sit here."; } const c = ELEMENTS[stats(p).root?.el[0] ?? "none"].rgb; seat.setProperty("poti:r", c[0]); seat.setProperty("poti:g", c[1]); seat.setProperty("poti:b", c[2]); seat.setProperty("poti:power", fierce ? 2 : 1);
  if (!seat.getComponent("minecraft:rideable").addRider(p)) { seat.remove(); return "You cannot sit here."; } rt.med = { seat, fierce, t: 0, streak: 0, best: 0, next: 60, pulse: null, gained: 0, stillUntil: now() + 6, sec: 0, note: "", noteUntil: 0, ritual: !!o.ritual }; d.set.kit = d.set.kit; animate(p, "lotus", { blendOutTime: 0.3 }); soundTo(p, "meditate_loop", 0.6); if (!o.ritual) tip(p, "§7Sneak to rise. When the marker meets the light: §ftap, jump or use an item§7.", 4); emit("meditateStart", p); return "";
}
export function stopMeditation(p, quiet = false) { const rt = data(p).rt, m = rt.med; if (!m) return; rt.med = null; if (ok(m.seat)) m.seat.remove(); if (ok(p)) stopAnim(p); if (!quiet && m.gained > 0 && !m.ritual) say(p, `§7You rise. §b+${round(m.gained, 1)} cultivation§7 in ${Math.round(m.sec)}s, best pulse streak §f${m.best}§7.`); touch(p, "core"); }
/** Any tap, jump or item use while seated answers the current pulse. */
export function answer(p) {
  const m = data(p).rt.med; if (!m) return false; const q = m.pulse; if (!q || q.done || now() < m.stillUntil) return true; const wide = data(p).set.pulseHelp ? 3 : 0; const off = Math.abs(q.t - q.hit); if (q.t < q.hit - 14) return true; q.done = true; const grade = off <= 3 + wide ? 2 : off <= 7 + wide ? 1 : 0; settle(p, m, grade); return true;
}
function settle(p, m, grade) {
  const d = data(p), c = d.core, st = stats(p); if (m.onPulse) { m.onPulse(grade); note(m, grade); return; }
  if (grade === 0) { m.streak = 0; note(m, 0); soundTo(p, "pulse_miss", 0.6); if (m.fierce) addDeviation(p, 1.5); emit("pulse", p, 0); return; }
  m.streak++; m.best = Math.max(m.best, m.streak); const { v } = cultivationRate(p, m.fierce); const gain = v * (grade === 2 ? 4 : 2) * (1 + Math.min(8, m.streak) * 0.08); m.gained += gainCp(p, gain, "pulse"); gainQi(p, st.qiMax * (grade === 2 ? 0.05 : 0.025)); c.pulses++; if (grade === 2) { gainInsight(p, 0.12 + c.r * 0.02, true); if (!m.fierce) addDeviation(p, -0.6); } note(m, grade); soundTo(p, grade === 2 ? "pulse_perfect" : "pulse", 0.7, 1 + Math.min(8, m.streak) * 0.04); particle(grade === 2 ? "qi_stream" : "qi_gather", p.dimension, p.location, { color: st.root?.el[0] ?? "none", radius: 1.2 }); touch(p, "core"); emit("pulse", p, grade);
}
const NOTE = ["§8the pulse slips away", "§aflowing", "§e§lperfect"]; function note(m, g) { m.note = NOTE[g]; m.noteUntil = now() + 24; }
const CELLS = 17, HIT = 12; // the light sits past the middle so there is time to see it coming
/** The timing bar shown while a pulse travels. */
export function pulseBar(q, wide) { const at = clamp(Math.round((q.t / q.hit) * HIT), 0, CELLS - 1); let s = ""; const cell = q.hit / HIT; for (let i = 0; i < CELLS; i++) { const off = Math.abs(i - HIT) * cell; s += i === at ? "§f█" : off <= 3 + wide ? "§e█" : off <= 7 + wide ? "§3█" : "§8█"; } return s + "§r"; }
export function medLine(p) {
  const d = data(p), m = d.rt.med, c = d.core; const wide = d.set.pulseHelp ? 3 : 0; const pct = Math.floor((c.cp / costOf(c)) * 100); const top = m.pulse && !m.pulse.done ? pulseBar(m.pulse, wide) : m.noteUntil > now() ? m.note : `§8${"·".repeat(1 + (Math.floor(m.t / 10) % 3))} breathe ${"·".repeat(1 + (Math.floor(m.t / 10) % 3))}`; if (m.ritual) return `${top}\n§7${m.title ?? ""}`;
  const { v } = cultivationRate(p, m.fierce); return `${top}\n${G["realm" + c.r]} ${REALMS[c.r].color}${pct}%  §b+${round(v, 1)}/s  ${densityName(d.rt.density)}§r${m.streak > 1 ? `  §ex${m.streak}` : ""}${c.dev >= 15 ? `  §d${G["dev" + Math.min(4, Math.ceil(c.dev / 25))]} ${Math.round(c.dev)}` : ""}`;
}
export function startCultivation() {
  loop("meditation", 2, () => { for (const p of players()) { const d = data(p), m = d.rt.med; if (!m) continue; if (!ok(m.seat) || !alive(p) || p.dimension.id !== m.seat.dimension.id) { stopMeditation(p); continue; } m.t += 2;
    if (m.t > 8 && !m.seat.getComponent("minecraft:rideable").getRiders().some((r) => r.id === p.id)) { if (m.onLeave) m.onLeave(); stopMeditation(p); continue; } if (m.t % 60 === 0) animate(p, "lotus", { blendOutTime: 0.3 });
    if (m.pulse) { m.pulse.t += 2; if (!m.pulse.done && m.pulse.t > m.pulse.hit + 12) { m.pulse.done = true; if (m.onPulse) { m.onPulse(0); note(m, 0); } else if (m.streak) { m.streak = 0; note(m, 0); } } if (m.pulse.done && m.pulse.t > m.pulse.hit + 14) { m.pulse = null; m.next = m.t + (m.ritual ? 24 : 90 + Math.random() * 70 - Math.min(40, m.streak * 5)); } } else if (m.t >= m.next && !m.hold) { m.pulse = { t: 0, hit: Math.round(clamp(38 - Math.min(10, m.streak), 26, 38)), done: false }; soundTo(p, "pulse", 0.35, 0.7); }
    if (m.t % 20 !== 0) continue; m.sec++; if (m.ritual) continue; const st = stats(p), c = d.core; const { v } = cultivationRate(p, m.fierce); m.gained += gainCp(p, v, "meditation"); gainQi(p, st.qiMax * 0.03 * (1 + st.qiRegen)); if (m.fierce) addDeviation(p, 0.42 * (st.method?.deviation ?? 1)); else { addDeviation(p, -0.5); if (c.inj > 0) addInjury(p, -0.3 * (1 + st.injuryHeal)); } if (st.regen) { const h = hpOf(p); h.set(h.cur + st.regen * 0.5); } if (chance(0.004 + st.luck * 0.00012)) { gainInsight(p, 2 + c.r); soundTo(p, "light_chime", 0.6); say(p, "§d§oFor a moment, the world explains itself."); }
    if (m.sec % 2 === 0) particle(m.fierce ? "qi_stream" : "qi_gather", p.dimension, p.location, { color: st.root?.el[0] ?? "none", radius: 1.4 + Math.min(1.4, d.rt.density * 0.3), q: 0.8 }); if (m.sec % 12 === 0) soundTo(p, "meditate_loop", 0.45); emit("meditate", p, 1, !m.fierce); } });
  on("swing", (p) => { if (data(p).rt.med) answer(p); }); onBeforeCast((p) => (data(p).rt.med ? "§7Not while seated." : "")); on("leave", (p) => stopMeditation(p, true)); on("hurt", (p) => { const m = data(p).rt.med; if (m && !m.ritual) { say(p, "§cYour circulation is broken!"); addDeviation(p, m.fierce ? 8 : 3); stopMeditation(p); } });
}
/** Waits for one timed pulse during a ritual or trial; resolves with 0 (miss), 1 or 2. */
export function askPulse(p) { return new Promise((res) => { const m = data(p).rt.med; if (!m) return res(0); m.hold = false; m.next = m.t; m.onPulse = (g) => { m.hold = true; res(g); }; m.onLeave = () => res(-1); }); }
void soon; void later; void V; void sound;
