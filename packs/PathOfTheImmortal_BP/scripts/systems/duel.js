// Duels: with other cultivators, and with people who have opinions about your footwork.
import { data, touch } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit, on } from "../core/bus.js";
import { V, now, ok, alive, hpOf, wait, pick, later, effect, rand, clamp, players, guard, loop } from "../core/util.js";
import { particle, sound, soundTo, actionTitle, model, burst, ring } from "../core/fx.js";
import { SKINS } from "../data/skins.js";
import { realmLabel } from "../data/realms.js";
import { setLevel, onDying, stunFor, profile, foeHit, mercy } from "./combat.js";
import { grounded } from "./attacks.js";
import { begin, fightOf, SCRIPTS } from "./bosses.js";
import { say, tip } from "./progress.js";

export const RING = 15;
// ---------------------------------------------------------------- how a person fights: three schools on top of shared footwork
const M = {
  cuts: [3, async (F, t) => { for (let i = 0; i < 1 + F.phase; i++) { if (!F.K.live() || !alive(t)) return; F.K.face(t.location); F.K.A(i % 2 ? "slash_b" : "slash_a"); F.K.cone(F.K.dir(t.location), 3.6, 100, 0.4, 4.2, { fx: (l) => F.K.P("slash", V.up(l, 1), { radius: 2.4, yaw: F.e.getRotation().y, color: F.el }) }); await wait(10); } }],
  qi: [2.4, async (F, t) => { for (let i = 0; i < F.phase; i++) { if (!alive(t)) return; F.K.face(t.location); F.K.A("slash_a"); F.K.shot(V.up(t.location, 0.9), 4.6, { kind: "crescent", size: 0.9, speed: 15, width: 1.2, color: F.el }); await wait(12); } }],
  thrust: [2, (F, t) => { F.K.A("thrust"); return F.K.charge(t.location, 10, 5.4, { sec: 0.5, cry: "sword_draw", dust: F.el }); }],
  rain: [1.4, async (F, t) => { F.K.A("point"); for (let i = 0; i < 3 + F.phase; i++) { const l = grounded(F.K.dim, i % 2 && alive(t) ? t.location : V.ring(F.K.here(), rand(2, 9), rand(360))); F.K.M("sword", V.up(l, 0.2), { size: 1.1, life: 1.1, motion: "fall", height: 10, speed: 1.3, color: F.el, pitch: 90 }); F.K.circle(l, 1.7, 0.75, 4.6, { snd: "sword_swing" }); await wait(5); } }],
  fists: [3, async (F, t) => { for (let i = 0; i < 2 + F.phase; i++) { if (!F.K.live() || !alive(t)) return; F.K.face(t.location); F.K.A("punch"); F.K.cone(F.K.dir(t.location), 3, 90, 0.35, 3.8, { snd: "fist_hit", fx: () => F.K.P("impact", V.add(V.up(F.K.here(), 1), V.mul(F.K.dir(t.location), 1.6)), { size: 1.4 }) }); await wait(8); } }],
  slam: [2, (F, t) => { F.K.A("leap"); return F.K.leap(t.location, 6, 3.2, { shake: 0.4 }); }],
  bull: [2, (F, t) => F.K.charge(t.location, 10, 5.4, { cry: "roar_big" })],
  lotus: [2.6, async (F, t) => { F.K.A("cast"); for (let i = 0; i < 1 + F.phase; i++) { if (!alive(t)) return; F.K.circle(t.location, 2.4, 0.75, 4.8, { fx: (l) => { F.K.M("lotus", l, { size: 1.2, life: 0.8, color: F.el }); burst(F.K.dim, V.up(l, 0.4), F.el, 1.2); } }); await wait(11); } }],
  orbs: [2.4, async (F, t) => { F.K.A("cast"); const b = F.K.dir(t.location); for (const a of F.phase > 1 ? [-18, 0, 18] : [0]) F.K.shot(V.add(V.up(F.K.here(), 1), V.mul(V.yaw(b, a), 12)), 4.4, { color: F.el, speed: 13 }); await wait(8); }],
  step: [1.6, async (F, t) => { F.K.blink(V.add(t.location, V.mul(V.face(t), -2.2))); F.K.face(t.location); F.K.circle(t.location, 1.8, 0.45, 5, { fx: (l) => F.K.P("slash", V.up(l, 1), { radius: 2, color: F.el }), snd: "sword_swing" }); }],
  ward: [1, async (F) => { F.K.A("guard"); effect(F.e, "resistance", 50, 2); F.K.M("bell", F.K.here(), { size: 1.1, life: 2.4, color: F.el }); F.K.S("shield_on", null, 0.8); await wait(20); F.K.circle(F.K.here(), 3.6, 0.7, 4.4, { knock: 1.4 }); }],
};
const STYLE = { sword: ["cuts", "qi", "thrust", "rain", "step"], fist: ["fists", "slam", "bull", "ward"], arts: ["lotus", "orbs", "step", "ward"] };
for (const s in STYLE) SCRIPTS["duel_" + s] = { r: RING, every: [46, 38, 30], person: true, moves: Object.fromEntries(STYLE[s].map((k) => [k, M[k]])) };

// ---------------------------------------------------------------- the ring
export const inDuel = (p) => !!data(p).rt.duel;
function free(p) { const rt = data(p).rt; if (rt.duel || rt.trib || rt.session || rt.busy || rt.med) return `${p.name} is occupied.`; return ""; }
async function countdown(ps, title) { for (const n of ["3", "2", "1"]) { for (const p of ps) if (ok(p)) { actionTitle(p, "§f" + n, title, 0, 16, 4); soundTo(p, "pulse", 0.8, 1); } await wait(18); } for (const p of ps) if (ok(p)) { actionTitle(p, "§cFight", "", 0, 14, 8); soundTo(p, "gong", 1, 1.1); } }
function drawRing(dim, c) { for (let a = 0; a < 360; a += 30) particle("zone_ring", dim, V.ring(c, RING, a, 0.1), { radius: 0.8, time: 1.2, color: "light" }); }
function restore(p, D) { if (!ok(p)) return; const rt = data(p).rt; rt.duel = null; rt.shield = null; mercy(p); if (alive(p)) { const h = hpOf(p); h.set(Math.max(D.hp0, h.max * 0.6)); for (const e of ["poison", "wither", "slowness", "weakness", "blindness", "levitation", "nausea"]) try { p.removeEffect(e); } catch { /* none */ } p.extinguishFire(); } }
/** Player against a person. opts: name, skin, style, el, r, s, hp, atk, lines{win,lose}. Resolves "win" | "lose" | "none". */
export async function sparWith(p, o) {
  const why = free(p); if (why) { tip(p, "§7" + why); return "none"; } if (hpOf(p).cur < hpOf(p).max * 0.5) { say(p, "§7You are in no state to spar. Heal first."); return "none"; } const rt = data(p).rt, dim = p.dimension; const c = grounded(dim, o.at ?? V.add(p.location, V.mul(V.face(p), 4))); const D = (rt.duel = { live: false, foes: [], hp0: hpOf(p).cur, c, res: null, npc: true }); const e = dim.spawnEntity("poti:duelist", c); e.setProperty("poti:skin", Math.max(0, SKINS.indexOf(o.skin))); const d = data(p); const r = o.r ?? d.core.r, s = o.s ?? clamp(d.core.s + 1, 1, 9); setLevel(e, r, s, { hp: (o.hp ?? 1) * 1.8, atk: (o.atk ?? 1) * 0.6, elite: "duel" }); e.nameTag = `§e${o.name}§r\n${realmLabel(r, s)}`; effect(e, "slowness", 70, 8); effect(e, "weakness", 70, 9);
  const track = data(p).rt.battle; void track; await countdown([p], `§e${o.name}`); if (!ok(p) || !ok(e)) { if (ok(e)) e.remove(); if (ok(p)) restore(p, D); return "none"; } D.live = true; data(p).rt.battle = now() + 4000; const F = begin(e, c, { script: "duel_" + (o.style ?? "sword"), el: o.el ?? "sword", private: p.id, wait: 10, r: RING }); let res = "none"; const t0 = now();
  while (ok(p)) { await wait(4); if (!ok(p)) break; if (D.res) { res = D.res; break; } if (!alive(e)) { res = "win"; break; } const h = hpOf(e); if (h.cur <= h.max * 0.08) { res = "win"; break; } const out = V.flat(p.location, c); if (out > RING + 10 || p.dimension.id !== dim.id) { res = "lose"; say(p, "§7You left the ring."); break; } if (out > RING - 1.5) { drawRing(dim, c); if (out > RING) { const k = V.norm(V.sub(c, p.location)); try { p.applyKnockback({ x: k.x * 0.7, z: k.z * 0.7 }, 0.1); } catch { /* mounted */ } } } if (now() - t0 > 3600) { res = "lose"; say(p, "§7Three minutes. The judge calls it for patience, not for you."); break; } }
  if (F) F.done?.(); if (ok(e)) { particle("wisp", dim, V.up(e.location, 0.8), { color: "light", radius: 0.8 }); if (res === "win") { try { e.playAnimation("animation.poti.human.kneel"); } catch { /* gone */ } } later(res === "win" ? 30 : 10, () => ok(e) && e.remove()); } if (ok(p)) { data(p).rt.battle = 0; restore(p, D); verdict(p, res, o.name); if (res === "win" && o.lines?.lose) say(p, `§e${o.name}§r: ${o.lines.lose}`); if (res === "lose" && o.lines?.win) say(p, `§e${o.name}§r: ${o.lines.win}`); if (res !== "none") emit("spar", p, o.id ?? "", res === "win"); } return res;
}
function verdict(p, res, name) { if (res === "win") { actionTitle(p, "§6Victory", `§7${name} yields`, 4, 44, 14); soundTo(p, "break_success", 0.9); model("halo", p.dimension, V.up(p.location, 2.3), { size: 1, life: 2, color: "yang", motion: "spin", speed: 2 }); } else if (res === "lose") { actionTitle(p, "§7Defeat", "§8nothing lost but the argument", 4, 44, 14); soundTo(p, "break_fail", 0.6, 1.2); } }

// ---------------------------------------------------------------- player against player
const asks = new Map(); // challenged id -> { from, until, stake }
export const pendingDuel = (p) => { const a = asks.get(p.id); return a && a.until > now() ? a : undefined; };
export function challenge(a, b, stake = 0) { const why = free(a) || free(b); if (why) return why; if (V.dist(a.location, b.location) > 24 || a.dimension.id !== b.dimension.id) return "Stand closer to each other."; asks.set(b.id, { from: a.id, name: a.name, until: now() + 900, stake }); say(b, `§e${a.name} challenges you to a duel${stake ? ` for §f${stake}§e spirit stones` : ""}. §7Accept in §fCodex > Fellow Cultivators§7 within 45 seconds.`); soundTo(b, "gong", 0.8, 1.3); say(a, `§7Challenge sent to ${b.name}.`); return ""; }
export function declineDuel(p) { asks.delete(p.id); }
export async function pvpDuel(a, b, o = {}) {
  asks.delete(a.id); asks.delete(b.id); const why = free(a) || free(b); if (why) return null; const dim = a.dimension, c = grounded(dim, V.mul(V.add(a.location, b.location), 0.5)); const Da = (data(a).rt.duel = { live: false, foes: [b.id], hp0: hpOf(a).cur, c, res: null }), Db = (data(b).rt.duel = { live: false, foes: [a.id], hp0: hpOf(b).cur, c, res: null }); await countdown([a, b], `§e${a.name} §7against §e${b.name}`); if (!ok(a) || !ok(b)) { for (const [p, D] of [[a, Da], [b, Db]]) restore(p, D); return null; } Da.live = Db.live = true; for (const p of [a, b]) { hpOf(p).set(hpOf(p).max); data(p).rt.battle = now() + 4000; } let lose = null; const t0 = now();
  while (!lose) { await wait(4); if (!ok(a) || Da.res === "lose") lose = a; else if (!ok(b) || Db.res === "lose") lose = b; else { for (const p of [a, b]) { const out = p.dimension.id === dim.id ? V.flat(p.location, c) : 99; if (out > RING + 10) { lose = p; break; } if (out > RING) { const k = V.norm(V.sub(c, p.location)); try { p.applyKnockback({ x: k.x * 0.7, z: k.z * 0.7 }, 0.1); } catch { /* mounted */ } drawRing(dim, c); } } if (!lose && now() - t0 > 4800) lose = hpOf(a).cur / hpOf(a).max < hpOf(b).cur / hpOf(b).max ? a : b; } }
  const win = lose === a ? b : a; restore(a, Da); restore(b, Db); if (ok(win)) { data(win).rt.battle = 0; data(win).log.duels++; touch(win, "log"); verdict(win, "win", ok(lose) ? lose.name : "Your opponent"); } if (ok(lose)) { data(lose).rt.battle = 0; verdict(lose, "lose", ""); } ring(dim, c, "yang", RING, 0.8); o.onEnd?.(win, lose); emit("duel", win, lose); return win;
}
export function startDuels() {
  // Nobody dies in a ring: the final blow ends the argument instead.
  onDying(5, (p) => { const D = data(p).rt.duel; if (!D || !D.live) return false; D.res = "lose"; D.live = false; mercy(p); later(1, () => { if (ok(p)) hpOf(p).set(Math.max(2, hpOf(p).max * 0.1)); }); return true; });
  on("leave", (p) => { asks.delete(p.id); }); loop("duel asks", 100, () => { for (const [k, a] of asks) if (a.until < now()) asks.delete(k); });
}
void players; void fightOf; void stunFor; void profile; void foeHit; void pick; void sound; void guard; void stats;
