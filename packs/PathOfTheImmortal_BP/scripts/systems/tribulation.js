// Heavenly tribulations. Each kind asks a different question, all of them can be answered, and none of them breaks a block.
import { data, touch } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { wait, V, rand, alive, ok, now, later, hpOf, groundAt, clamp, effect, soon, report, pick } from "../core/util.js";
import { particle, model, sound, soundTo, shake, boltAt, telegraph, ring, burst, beam, actionTitle } from "../core/fx.js";
import { soulBurn, onDying, setLevel, heal, mercy } from "./combat.js";
import { say, tip, gainQi, gainBody, addDeviation } from "./progress.js";
import { onSwingAnswer } from "./answers.js";
import { G } from "../data/glyphs.js";

export const TRIB_NAME = { lightning: ["§eLightning Tribulation", "§7Read the ground. Do not stand where you stood."], fire: ["§cHeavenly Fire Tribulation", "§7Walk with the flames. Cool yourself in the lotus light."], soul: ["§dSoul Tribulation", "§7Answer each ring as it reaches you: tap, jump or use an item."], heart_demon: ["§5Heart Demon Tribulation", "§7It knows everything you know. Defeat it."], void: ["§9Void Tribulation", "§7When space folds, stand within the seals."], ninefold: ["§6Ninefold Tribulation", "§7Nine judgements. Stand for all of them."] };
const g = (T, l) => { const y = groundAt(T.dim, l.x, l.z, T.c.y + 6); return { x: l.x, y: y === undefined || Math.abs(y - T.c.y) > 9 ? T.c.y : y, z: l.z }; };
const live = (T) => !T.over && ok(T.p) && alive(T.p) && T.p.dimension.id === T.dim.id;
/** Wounds from heaven do not close by themselves: only medicine and arts raise the ceiling again (see heal in combat.js). */
const hurt = (T, frac) => { if (live(T)) { T.hits++; soulBurn(T.p, frac * T.sev); if (live(T)) T.cap = hpOf(T.p).cur; } };
const near = (T, l, r) => live(T) && V.flat(T.p.location, l) < r && Math.abs(T.p.location.y - l.y) < 4.5;
const inBounds = (T, l) => { const d = V.flat(l, T.c); return d <= T.r - 1.5 ? l : V.add(T.c, V.mul(V.norm({ x: l.x - T.c.x, y: 0, z: l.z - T.c.z }), T.r - 2)); };
const spot = (T, r = T.r - 3) => g(T, V.ring(T.c, Math.sqrt(Math.random()) * r, rand(360)));

const ACTS = {
  /** Strikes where you are, where you are going, and in lines. A near miss tempers the body. */
  async lightning(T, waves = 9) {
    for (let i = 0; i < waves && live(T); i++) {
      T.line = `§e${G.el_lightning} Bolt ${i + 1}/${waves}`; const delay = Math.max(15, 26 - i * 1.1), p = T.p, pts = []; const v = p.getVelocity(); pts.push(g(T, inBounds(T, V.add(p.location, { x: v.x * delay * 0.7, y: 0, z: v.z * delay * 0.7 })))); if (i > 1) pts.push(g(T, p.location)); for (let k = 0; k < Math.min(5, 1 + Math.floor(i / 2)); k++) pts.push(spot(T));
      if (i % 3 === 2) { const a = rand(360); for (let k = -4; k <= 4; k++) pts.push(g(T, inBounds(T, V.add(p.location, V.mul(V.ring({ x: 0, y: 0, z: 0 }, 1, a), k * 2.8))))); } const r = 2.1 + i * 0.05; for (const l of pts) telegraph(T.dim, l, r, delay / 20, [1, 0.85, 0.3]); sound("thunder_charge", T.dim, p.location, 0.5, 1 + i * 0.05); await wait(delay); if (!live(T)) return;
      let struck = false, grazed = false; pts.forEach((l, k) => { if (k < 5) boltAt(T.dim, l, "lightning", 1.2); else particle("spark_bolt", T.dim, l, { color: "lightning", radius: 1 }); if (near(T, l, r)) struck = true; else if (near(T, l, r + 1.4)) grazed = true; }); shake(T.dim, p.location, 0.4, 0.3);
      if (struck) { hurt(T, 0.17); if (stats(p).perk === "heavenbolt") gainQi(p, stats(p).qiMax * 0.15); } else if (grazed) { gainBody(p, 2 + stats(p).power * 0.2); gainQi(p, stats(p).qiMax * 0.06); tip(p, "§eThe near miss tempers you.", 1.2); } await wait(9);
    }
  },
  /** Heat builds all the time; two rotating walls of flame and falling suns drive you from one patch of shade to the next. */
  async fire(T, sec = 40) {
    let heat = 0, ang = rand(360), pool = null, t = 0; const spin = pick([-1, 1]); while (t < sec * 20 && live(T)) {
      const p = T.p, l = p.location; ang += spin * (3.1 + (t / (sec * 20)) * 2.2); heat += 1.15; if (!pool || pool.until < t) { pool = { l: spot(T), until: t + 130 }; model("lotus", T.dim, pool.l, { size: 1.7, life: 6.4, color: "ice", must: true }); particle("zone_ring", T.dim, pool.l, { radius: 2.3, time: 6.2, color: "ice" }); }
      if (near(T, pool.l, 2.4)) { heat = Math.max(0, heat - 7); if (t % 10 === 0) particle("frost", T.dim, l, { color: "ice", radius: 0.8 }); } for (const s of [0, 180]) { const dir = V.ring({ x: 0, y: 0, z: 0 }, 1, ang + s); if (t % 5 === 0) for (let k = 2; k < T.r; k += 2.2) particle("flame", T.dim, g(T, V.add(T.c, V.mul(dir, k))), { color: "fire", radius: 0.7, q: 0.7 }); const rel = V.sub(l, T.c), along = rel.x * dir.x + rel.z * dir.z, off = Math.abs(rel.x * dir.z - rel.z * dir.x); if (along > 1.2 && off < 0.95 && Math.abs(rel.y) < 2 && (T.burnAt ?? 0) < now()) { T.burnAt = now() + 16; heat += 14; hurt(T, 0.09); } }
      if (t % 45 === 20) { const s = g(T, l); telegraph(T.dim, s, 2.4, 1, [1, 0.45, 0.1]); model("orb", T.dim, s, { size: 1.8, life: 1.1, motion: "fall", height: 14, speed: 1.1, color: "fire", must: true }); later(20, () => { if (T.over) return; burst(T.dim, V.up(s, 0.4), "fire", 1.6); sound("fire_burst", T.dim, s, 0.8); if (near(T, s, 2.5)) { heat += 18; hurt(T, 0.12); } }); }
      if (heat >= 100) { heat = 55; hurt(T, 0.2); p.setOnFire(2); tip(p, "§cYour blood boils over!", 1.2); } T.line = `§c${G.el_fire} Heat ${"§c█".repeat(Math.ceil(heat / 12.5))}${"§8█".repeat(8 - Math.min(8, Math.ceil(heat / 12.5)))} §7${Math.ceil((sec * 20 - t) / 20)}s`; await wait(5); t += 5;
    }
  },
  /** Rings close in; answer each as it touches you. The rhythm changes, and false rings pass straight through. */
  async soul(T, rings = 9) {
    for (let i = 0; i < rings && live(T); i++) {
      const p = T.p, fake = i > 2 && Math.random() < 0.28; const dur = Math.max(20, 34 - i * 1.4), r0 = 9; T.answered = null; const c = fake ? [0.5, 0.5, 0.6] : [0.95, 0.45, 1]; sound(fake ? "soul_wail" : "temple_bell", T.dim, p.location, 0.6, fake ? 1.6 : 0.8 + i * 0.04); const off = onSwingAnswer(p, () => { if (T.answered === null) T.answered = T.k; });
      for (T.k = 0; T.k <= dur + 6 && live(T); T.k += 2) { const l = p.location, r = r0 * (1 - T.k / dur); if (r > 0.3) for (let a = 0; a < 360; a += 36) particle("sword_glint", T.dim, V.ring(l, r, a + T.k * 4, 0.5), { color: c, radius: 0.1, q: 0.35 }); const at = clamp(Math.round((T.k / dur) * 12), 0, 15); let s = ""; for (let q = 0; q < 16; q++) s += q === at ? "§f█" : q >= 11 && q <= 13 ? (fake ? "§8█" : "§d█") : "§8█"; T.line = `${s}\n${fake ? "§8a hollow ring: let it pass" : "§danswer!"} §7${i + 1}/${rings}`; if (T.answered !== null) break; await wait(2); } off(); if (!live(T)) return;
      const hit = T.answered !== null && Math.abs(T.answered - dur) <= (data(p).set.pulseHelp ? 7 : 5); if (fake ? T.answered !== null : !hit) { hurt(T, 0.19); addDeviation(p, 3); sound("soul_wail", T.dim, p.location, 0.8, 0.8); particle("skull", T.dim, p.location, { color: "yin" }); T.line = "§5the voices find a way in"; } else { sound("pulse_perfect", T.dim, p.location, 0.7); ring(T.dim, p.location, fake ? "none" : "soul", 3, 0.4); T.line = "§aunmoved"; } await wait(12);
    }
  },
  /** Space folds. Only the seals hold, and each time there are fewer of them. */
  async void(T, cycles = 6) {
    for (let i = 0; i < cycles && live(T); i++) {
      const n = i < 2 ? 3 : i < 4 ? 2 : 1, sec = Math.max(2.5, 4 - i * 0.28); const seals = []; for (let k = 0; k < n; k++) { let l; for (let q = 0; q < 8; q++) { l = spot(T); if (V.flat(l, T.p.location) > (i > 1 ? 4 : 2.5) && seals.every((s) => V.flat(s, l) > 4)) break; } seals.push(l); model("ring", T.dim, l, { size: 1.5, life: sec + 0.6, motion: "spin", speed: 1.2, color: "light", must: true }); particle("zone_ring", T.dim, l, { radius: 2, time: sec, color: "light" }); } sound("void_implode", T.dim, T.c, 0.7, 0.6); model("star", T.dim, V.up(T.c, 3), { size: 1.2 + i * 0.2, life: sec, motion: "spin", speed: 6 + i, color: "space", must: true });
      for (let t = 0; t < sec * 20 && live(T); t += 5) { T.line = `§9${G.el_space} Space folds in §f${((sec * 20 - t) / 20).toFixed(1)}s`; const p = T.p, v = V.sub(T.c, p.location), l = Math.hypot(v.x, v.z); if (l > 1.5 && t % 10 === 0 && !seals.some((s) => near(T, s, 2.1))) try { p.applyKnockback({ x: (v.x / l) * 0.28, z: (v.z / l) * 0.28 }, 0.02); } catch { /* seated */ } particle("void_pull", T.dim, V.up(T.c, 1.5), { radius: 7, color: "space", q: 0.5 }); await wait(5); } if (!live(T)) return;
      const safe = seals.some((s) => near(T, s, 2.3)); ring(T.dim, T.c, "space", T.r, 0.5); shake(T.dim, T.c, 0.6, 0.4); sound("void_implode", T.dim, T.c, 1, 1.1); particle("wisp", T.dim, T.c, { color: "space", radius: 8 }); if (!safe) { hurt(T, 0.24); effect(T.p, "slowness", 30, 2); } else tip(T.p, "§9The seal holds.", 1); await wait(14);
    }
  },
  /** A duel against yourself. The heart demon scales to you and borrows your habits. */
  async heart_demon(T, limit = 150) {
    const p = T.p, c = data(p).core; const e = T.dim.spawnEntity("poti:heart_demon", g(T, V.add(T.c, V.mul(V.face(p), 5)))); T.foe = e; setLevel(e, c.r, c.s, { hp: 0.7 + T.sev * 0.35, atk: 0.75 + T.sev * 0.2, owner: "", elite: "trib:" + p.id }); e.nameTag = `§5Heart Demon of ${p.name}`; emit("bossSpawn", e, [p]); let t = 0;
    while (live(T) && alive(e) && t < limit * 20) { T.line = `§5The heart demon wears your face  §7${Math.ceil(limit - t / 20)}s`; if (V.dist(e.location, T.c) > T.r + 6) e.tryTeleport(g(T, V.ring(T.c, 4, rand(360)))); await wait(10); t += 10; } if (alive(e)) { if (live(T)) { say(p, "§5It smiles, and stays. You could not finish it in time."); T.fail(); } if (ok(e)) e.remove(); } else if (live(T)) { burst(T.dim, V.up(p.location, 1), "yin", 2); await wait(20); }
  },
  async ninefold(T) {
    const seq = [["lightning", 3], ["void", 2], ["soul", 3], ["fire", 11], ["lightning", 3], ["soul", 3], ["void", 2], ["heart_demon", 80]]; for (let i = 0; i < seq.length && live(T); i++) { actionTitle(T.p, "", `§6Judgement ${i + 1} of 9`, 4, 24, 8); sound("gong", T.dim, T.p.location, 0.9, 0.7 + i * 0.05); await wait(18); await ACTS[seq[i][0]](T, seq[i][1]); if (live(T)) heal(T.p, hpOf(T.p).max * 0.12); } if (!live(T)) return;
    actionTitle(T.p, "§6The Ninth", "§7find the quiet place", 4, 50, 10); const eye = spot(T, T.r * 0.6); telegraph(T.dim, T.c, T.r, 3.2, [1, 0.6, 0.15]); model("ring", T.dim, eye, { size: 1.4, life: 3.8, color: "light", motion: "spin", speed: 1, must: true }); particle("zone_ring", T.dim, eye, { radius: 1.9, time: 3.2, color: "light" }); sound("thunder_charge", T.dim, T.c, 1.2, 0.5); T.line = "§6stand in the eye"; await wait(64); if (!live(T)) return; for (let k = 0; k < 9; k++) boltAt(T.dim, k ? g(T, V.ring(T.c, 7, k * 45)) : eye, "yang", 1.8); shake(T.dim, T.c, 1, 1); if (!near(T, eye, 2.2)) hurt(T, 0.45); await wait(20);
  },
};
/** Runs one tribulation. Resolves true when it was endured. Lethal harm ends it with the player barely alive. */
export async function runTribulation(p, type, sev) {
  const d = data(p), rt = d.rt; const T = { p, dim: p.dimension, c: { ...p.location }, r: 14, sev, hits: 0, over: false, failed: false, line: "", cap: hpOf(p).cur }; T.fail = () => { T.failed = true; T.over = true; }; rt.trib = T; const [title, hint] = TRIB_NAME[type]; const fog = type === "fire" ? "poti:mood_tribulation_fire" : "poti:mood_tribulation"; p.fogSettings.push(fog, "poti_trib"); actionTitle(p, title, hint, 10, 60, 14); say(p, `${title}§r §7- ${hint.slice(2)}`); sound("thunder_charge", T.dim, T.c, 1, 0.6); model("ring", T.dim, T.c, { size: T.r / 1.5, life: 3, color: type === "fire" ? "fire" : "lightning", must: true }); rt.battle = now() + 4000;
  const edge = (async () => { while (!T.over) { await wait(20); if (T.over) return; if (!ok(p) || !alive(p) || p.dimension.id !== T.dim.id) return T.fail(); const h = hpOf(p); if (T.cap !== undefined && h.cur > T.cap) h.set(T.cap); else T.cap = h.cur; const dist = V.flat(p.location, T.c); particle("zone_ring", T.dim, T.c, { radius: T.r, time: 1, color: type === "fire" ? "fire" : "lightning", q: 0.6 }); if (dist > T.r + 3) { T.away = (T.away ?? 0) + 1; tip(p, `§cReturn to the circle! ${6 - T.away}`, 1.2); if (T.away >= 6) { say(p, "§7You fled from the judgement."); return T.fail(); } } else T.away = 0; } })();
  try { await wait(56); await ACTS[type](T); } catch (e) { report("tribulation " + type, e); if (ok(p)) T.fail(); } const won = !T.failed && ok(p) && alive(p); T.over = true; void edge; if (T.foe && ok(T.foe)) T.foe.remove(); rt.trib = null; rt.battle = 0; if (ok(p)) { p.fogSettings.remove("poti_trib"); p.extinguishFire(); if (won) { heal(p, 100); emit("tribulation", p, type, T.hits); } touch(p, "core"); } return won;
}
onDying(10, (p) => { const T = data(p).rt.trib; if (!T || T.over) return false; mercy(p, 80); T.fail(); soon(() => { hpOf(p).set(2); effect(p, "resistance", 60, 4); p.extinguishFire(); }); return true; });
void beam; void soundTo;
