// Everything that makes a cultivator grow, in one place so no system can bypass a rule.
import { data, touch } from "../core/store.js";
import { stats, bodyCost, BODY_LAYERS, intentLevel } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { CONFIG } from "../core/config.js";
import { clamp, round, later, now, hpOf, effect, ok, chance } from "../core/util.js";
import { particle, sound, soundTo, animate, actionTitle, ring, model } from "../core/fx.js";
import { REALMS, MAX_REALM, stageCost, realmLabel, slotCount } from "../data/realms.js";
import { TECH, METHOD, MASTERY, TGRADES, INTENT_LEVELS } from "../data/techniques.js";
import { ALCHEMY_RANKS } from "../data/items.js";

export const say = (p, text) => { try { p.sendMessage(text); } catch { /* gone */ } };
/** Short message above the hotbar; the HUD shows it in place of its bars for a moment. */
export function tip(p, text, seconds = 2.5) { const rt = data(p).rt; rt.msg = { text, until: now() + seconds * 20 }; }

// ---------------------------------------------------------------- cultivation points and stages
export const costOf = (c) => stageCost(c.r, c.s);
export const atPeak = (c) => c.s >= REALMS[c.r].stages && c.cp >= costOf(c);
export const isBottleneck = (c) => c.r > 0 && (c.s === 3 || c.s === 6);
export const bottleneckCost = (c) => 5 + c.r * 4;
export function gainCp(p, amount, src = "") {
  const d = data(p), c = d.core; if (!(amount > 0) || (c.r >= MAX_REALM && c.s >= 9 && c.cp >= costOf(c))) return 0; amount *= CONFIG.cultivationRate; let left = amount;
  for (let guard = 0; guard < 12 && left > 0; guard++) {
    const need = costOf(c); const k = Math.min(left, need - c.cp); c.cp += k; left -= k; if (need - c.cp < 1e-6) c.cp = need; if (c.cp < need) break;
    if (c.s >= REALMS[c.r].stages) { if (d.rt.told !== c.r) { d.rt.told = c.r; if (c.r < MAX_REALM) { say(p, `§eYour ${REALMS[c.r].name} realm is full to the brim. Open the Codex and choose §fBreakthrough§e when you are ready.`); soundTo(p, "temple_bell", 0.7); } } break; }
    if (isBottleneck(c)) { if (d.rt.told !== c.r + "." + c.s) { d.rt.told = c.r + "." + c.s; say(p, `§eA bottleneck. The next door needs understanding, not Qi. §7(${bottleneckCost(c)} insight, Codex > Breakthrough)`); soundTo(p, "stone_grind", 0.6); } break; }
    c.cp = 0; c.s++; stageUp(p);
  }
  touch(p, "core"); void src; return amount - left;
}
export function stageUp(p) {
  const d = data(p), c = d.core; d.rt.statDirty = true; const st = stats(p); c.qi = Math.min(st.qiMax, c.qi + st.qiMax * 0.5); touch(p, "core"); const R = REALMS[c.r];
  soundTo(p, "break_success", 0.7, 1.15); particle("qi_stream", p.dimension, p.location, { color: R.glow, radius: 1.2 }); ring(p.dimension, p.location, R.glow, 3.2, 0.7); actionTitle(p, "", `${R.color}${R.name} §f· stage ${c.s}`, 4, 26, 10); emit("stage", p, c.r, c.s);
}
/** Spend insight to pass a bottleneck. */
export function breakBottleneck(p) {
  const d = data(p), c = d.core; if (!isBottleneck(c) || c.cp < costOf(c)) return "Your stage is not yet full."; const cost = bottleneckCost(c); if (c.insight < cost) return `You need ${cost} insight (you have ${Math.floor(c.insight)}). Study manuals, finish quests, answer pulses perfectly or fight stronger foes.`;
  c.insight -= cost; c.cp = 0; c.s++; stageUp(p); animate(p, "seal"); return "";
}
export function losePart(p, frac) { const c = data(p).core; const v = c.cp * frac; c.cp -= v; touch(p, "core"); return v; }

// ---------------------------------------------------------------- Qi, deviation, injury
export function gainQi(p, v) { const c = data(p).core, st = stats(p); const b = c.qi; c.qi = clamp(c.qi + v, 0, st.qiMax); data(p).dirty.add("core"); return c.qi - b; }
export function spendQi(p, v) { const c = data(p).core; if (c.qi < v) return false; c.qi -= v; data(p).dirty.add("core"); return true; }
export function addDeviation(p, v) {
  const d = data(p), c = d.core, st = stats(p); if (v > 0) v *= 1 - clamp(st.calm, 0, 0.75); const before = c.dev; c.dev = clamp(c.dev + v, 0, 100); touch(p, "core");
  for (const lim of [60, 85]) if (before < lim && c.dev >= lim) { say(p, lim === 60 ? "§dYour Qi begins to twist. §7Meditate calmly, or take a Clear Heart Pill." : "§5Heart demons whisper. One more push and your Qi will turn on you."); soundTo(p, "soul_wail", 0.5); }
  if (c.dev >= 100) deviate(p); return c.dev - before;
}
/** Qi deviation: painful and memorable, but it never takes more than part of the current stage. */
export function deviate(p) {
  const c = data(p).core; c.dev = 45; const lost = losePart(p, 0.15); addInjury(p, 22); say(p, `§5§lQi deviation!§r §7Your meridians tear. You lose ${round(lost)} cultivation of this stage and carry an injury.`); actionTitle(p, "§5Qi Deviation", "§7breathe... breathe...", 4, 40, 20);
  sound("break_fail", p.dimension, p.location); particle("void_pull", p.dimension, p.location, { color: "dark", radius: 2.5 }); effect(p, "nausea", 120); effect(p, "weakness", 400, 0); const h = hpOf(p); h.set(Math.max(2, h.cur * 0.5)); emit("deviation", p);
}
export function addInjury(p, v) { const c = data(p).core, st = stats(p); if (v > 0 && st.perk === "steadfast") v *= 0.5; const b = c.inj; c.inj = clamp(c.inj + v, 0, 100); touch(p, "core"); if (v > 0 && b < 30 && c.inj >= 30) say(p, "§cA spiritual injury settles in. §7You cultivate and fight at reduced strength until it heals. Calm meditation and Mending Pills help."); }
export function addKarma(p, v) { const c = data(p).core; if (!v) return; c.karma = clamp(c.karma + v, -500, 500); touch(p, "core"); say(p, v > 0 ? `§e+${v} karma` : `§5${v} karma`); }
export function gainInsight(p, v, quiet = false) { if (!(v > 0)) return 0; const d = data(p); v = v * (1 + stats(p).insight) * CONFIG.masteryRate; d.core.insight += v; touch(p, "core"); if (!quiet) say(p, `§d+${round(v, 1)} insight`); return v; }

// ---------------------------------------------------------------- techniques
export const rankOf = (xp) => { let r = 0; for (let i = 0; i < MASTERY.length; i++) if (xp >= MASTERY[i].xp) r = i; return r; };
export const knows = (p, id) => (METHOD[id] ? data(p).core.methods.includes(id) : id in data(p).tech.known);
export function learnTech(p, id, silent = false) {
  if (METHOD[id]) return learnMethod(p, id, silent); const t = TECH[id], d = data(p); if (!t || id in d.tech.known) return false;
  d.tech.known[id] = 0; const free = d.tech.slots.findIndex((s, i) => !s && i < slotCount(d.core.r)); if (free >= 0) d.tech.slots[free] = id; touch(p, "tech");
  if (!silent) { const g = TGRADES[t.grade]; say(p, `§aLearned ${g.color}${t.name}§a.${free >= 0 ? ` §7Placed on Technique Slip ${["I", "II", "III", "IV", "V", "VI"][free]}.` : " §7Equip it from Codex > Techniques."}`); soundTo(p, "page"); soundTo(p, "light_chime", 0.6); }
  emit("learn", p, id); return true;
}
export function learnMethod(p, id, silent = false) { const c = data(p).core, m = METHOD[id]; if (!m || c.methods.includes(id)) return false; c.methods.push(id); if (!c.method || METHOD[c.method].speed < m.speed) c.method = id; touch(p, "core"); if (!silent) { say(p, `§aYou have learned to breathe anew: ${TGRADES[m.grade].color}${m.name}§a.`); soundTo(p, "page"); } emit("learn", p, id); return true; }
export function setMethod(p, id) { const c = data(p).core; if (!c.methods.includes(id)) return; c.method = id; touch(p, "core"); }
export function gainMastery(p, id, v) {
  const d = data(p); if (!(id in d.tech.known)) return; const st = stats(p); const k = 1 + (d.core.attrs.comprehension - 10) * 0.008 + st.insight * 0.5; const b = rankOf(d.tech.known[id]); d.tech.known[id] = Math.min(MASTERY[4].xp, d.tech.known[id] + v * k * CONFIG.masteryRate); d.dirty.add("tech"); const a = rankOf(d.tech.known[id]);
  if (a > b) { const t = TECH[id]; say(p, `§6${t.name} §ereaches §f${MASTERY[a].name}§e.`); soundTo(p, "break_success", 0.6, 1.3); particle("petal", p.dimension, p.location, { color: t.el, radius: 1.4 }); gainInsight(p, 2 + a * 3); emit("mastery", p, id, a); }
}
export function gainIntent(p, v, quiet = true) {
  if (!(v > 0)) return; const d = data(p), st = stats(p); const b = intentLevel(d.tech.intent); d.tech.intent += v * (1 + st.intent) * CONFIG.masteryRate; d.dirty.add("tech"); const a = intentLevel(d.tech.intent); if (!quiet) say(p, `§f+${round(v)} sword intent`);
  if (a > b) { d.rt.statDirty = true; actionTitle(p, "§f" + INTENT_LEVELS[a].name, "§7the sword listens a little closer", 6, 40, 14); soundTo(p, "sword_draw"); model("sword", p.dimension, { ...p.location, y: p.location.y + 3 }, { size: 1.4, life: 2.4, color: "sword", motion: "spin", speed: 3 }); emit("intent", p, a); if (a === 3 && !d.tech.path) say(p, "§bFive sword paths open before you. §7Codex > Sword to walk one."); }
  if (a >= 7 && d.core.r >= 5 && !("sword_domain" in d.tech.known)) learnTech(p, "sword_domain");
}

// ---------------------------------------------------------------- body tempering
export function gainBody(p, v) {
  const d = data(p), c = d.core, st = stats(p); if (c.body >= 9 || !(v > 0)) return; v *= (1 + st.temper) * CONFIG.masteryRate; c.bodyXp += v; touch(p, "core"); const mul = 1 + st.temperCost;
  while (c.body < 9 && c.bodyXp >= bodyCost(c.body) * mul) { c.bodyXp -= bodyCost(c.body) * mul; c.body++; d.rt.statDirty = true; actionTitle(p, "", `§6${BODY_LAYERS[c.body - 1]} tempered §7(${c.body}/9)`, 4, 36, 12); soundTo(p, "hammer", 0.9, 0.8); particle("ember", p.dimension, p.location, { color: "yang", radius: 1 }); emit("body", p, c.body); }
}
export const alchemyRank = (xp) => { let r = 0; ALCHEMY_RANKS.forEach((x, i) => { if (xp >= x.xp) r = i; }); return r; };
export function gainAlchemy(p, v) { const c = data(p).craft; const b = alchemyRank(c.xp); c.xp += v * CONFIG.masteryRate; touch(p, "craft"); const a = alchemyRank(c.xp); if (a > b) { say(p, `§2You are now a §f${ALCHEMY_RANKS[a].name}§2.`); soundTo(p, "pill_done"); emit("alchemyRank", p, a); } }
export function grantTitle(p, t) { const c = data(p).core; if (!c.titles.includes(t)) c.titles.push(t); c.title = t; touch(p, "core"); say(p, `§6Title earned: ${t}`); nameplate(p); }
export function nameplate(p) { if (!ok(p)) return; const c = data(p).core; p.nameTag = `${c.title ? `§6${c.title}§r\n` : ""}${p.name}\n${realmLabel(c.r, c.s)}`; }
void chance; void later;
