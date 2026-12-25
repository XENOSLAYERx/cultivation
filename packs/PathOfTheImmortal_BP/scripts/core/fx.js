// Everything the player sees and hears. All effects respect each viewer's quality setting.
import { MolangVariableMap, CameraShakeType, system, world } from "@minecraft/server";
import { CONFIG } from "./config.js";
import { data } from "./store.js";
import { V, later, soon, ok, guard } from "./util.js";
import { FX_KINDS, SOUND_VARY } from "../data/skins.js";
import { ELEMENTS } from "../data/destiny.js";

const QUALITY = [0.3, 0.6, 1];
export const rgb = (c) => (Array.isArray(c) ? c : ELEMENTS[c]?.rgb ?? [1, 1, 1]);
const seers = new Map(); let seerTick = -1;
/** Players near a location, cached for the current tick. */
export function viewers(dim, loc, r = 52) {
  if (seerTick !== system.currentTick) { seers.clear(); seerTick = system.currentTick; }
  let list = seers.get(dim.id); if (!list) { list = dim.getPlayers().map((p) => ({ p, l: p.location, q: data(p).set.quality })); seers.set(dim.id, list); }
  return list.filter((v) => Math.abs(v.l.x - loc.x) < r && Math.abs(v.l.z - loc.z) < r);
}
/**
 * Spawns a particle effect for every nearby viewer.
 * o: color (rgb array or element id), radius, size, time (seconds), yaw, dir + len (for line effects), only (player), min (quality below which it is skipped)
 */
export function particle(name, dim, loc, o = {}) {
  const list = o.only ? [{ p: o.only, q: data(o.only).set.quality }] : viewers(dim, loc); if (!list.length) return;
  const c = rgb(o.color ?? "none"); const maps = [];
  for (const v of list) {
    if (v.q < (o.min ?? 0)) continue;
    let m = maps[v.q];
    if (!m) {
      m = maps[v.q] = new MolangVariableMap(); m.setColorRGB("variable.color", { red: c[0], green: c[1], blue: c[2] }); m.setFloat("variable.q", QUALITY[v.q] * (o.q ?? 1));
      m.setFloat("variable.radius", o.radius ?? 1); m.setFloat("variable.size", o.size ?? 1); m.setFloat("variable.time", o.time ?? 1); m.setFloat("variable.yaw", o.yaw ?? 0);
      if (o.dir) { m.setFloat("variable.dx", o.dir.x); m.setFloat("variable.dy", o.dir.y); m.setFloat("variable.dz", o.dir.z); m.setFloat("variable.len", o.len ?? 1); }
    }
    try { v.p.spawnParticle(name.includes(":") ? name : "poti:" + name, loc, m); } catch { /* chunk not loaded for this viewer */ }
  }
}
/** A line of motes (or lightning) between two points. */
export function beam(dim, a, b, color, bolt = false) { const d = V.sub(b, a), len = V.len(d); if (len > 0.1) particle(bolt ? "line_bolt" : "line", dim, a, { color, dir: V.mul(d, 1 / len), len: Math.min(len, 40) }); }
/** Ground warning: an outline that fills up over `sec` seconds. */
export function telegraph(dim, loc, radius, sec, color = [1, 0.25, 0.1]) { const l = V.up(loc, 0.05); particle("telegraph", dim, l, { radius, time: sec, color, q: 1 }); particle("telegraph_fill", dim, l, { radius, time: sec, color, q: 1 }); }
export function telegraphLine(dim, from, dir, len, width, sec, color = [1, 0.25, 0.1]) { for (let d = width; d <= len; d += width * 1.7) telegraph(dim, V.add(from, V.mul(dir, d)), width, sec, color); }

// ---------------------------------------------------------------- effect models
let live = 0; export const liveModels = () => live;
const KIND = Object.fromEntries(FX_KINDS.map((k, i) => [k, i]));
export const MOTION = { still: 0, spin: 1, fall: 2, forward: 3, rise: 4, orbit: 5, sink: 6 };
/**
 * Spawns one 3D effect model. o: size, life (s), color, motion, speed, height, yaw, pitch, roll, must (ignores the cap)
 * Returns the entity (or undefined when the cap is reached).
 */
export function model(kind, dim, loc, o = {}) {
  if (live >= CONFIG.fxCap && !o.must) return undefined;
  let e; try { e = dim.spawnEntity("poti:fx", loc); } catch { return undefined; }
  live++; const c = rgb(o.color ?? "none"), life = o.life ?? 1; const set = (k, v) => e.setProperty("poti:" + k, v); const ang = (a) => ((((a ?? 0) + 180) % 360) + 360) % 360 - 180;
  set("kind", KIND[kind] ?? 0); set("motion", MOTION[o.motion ?? "still"]); set("life", life); set("size", Math.min(24, o.size ?? 1)); set("speed", Math.min(60, o.speed ?? 1)); set("height", Math.min(40, o.height ?? 0));
  set("yaw", ang(o.yaw)); set("pitch", ang(o.pitch)); set("roll", ang(o.roll)); set("r", c[0]); set("g", c[1]); set("b", c[2]);
  let gone = false; const drop = () => { if (gone) return; gone = true; live--; if (ok(e)) e.remove(); }; later(life * 20, drop, "fx"); e.potiDrop = drop; return e;
}
export function dropModel(e) { if (e?.potiDrop) e.potiDrop(); }

// ---------------------------------------------------------------- sound, camera, animation
const vary = (name, pitch) => pitch * (1 + (Math.random() * 2 - 1) * (SOUND_VARY[name] ?? 0)); // the same blow never sounds twice the same
export function sound(name, dim, loc, volume = 1, pitch = 1) { try { dim.playSound(name.includes(".") ? name : "poti." + name, loc, { volume, pitch: vary(name, pitch) }); } catch { /* unloaded */ } }
export function soundTo(p, name, volume = 1, pitch = 1) { try { p.playSound(name.includes(".") ? name : "poti." + name, { volume, pitch: vary(name, pitch) }); } catch { /* gone */ } }
export function shake(dim, loc, intensity = 0.3, sec = 0.3, r = 16) { for (const v of viewers(dim, loc, r)) if (data(v.p).set.shake) try { v.p.camera.addShake({ intensity: Math.min(1, intensity * (1 - V.dist(v.l, loc) / (r * 1.6))), duration: sec, type: CameraShakeType.Rotational }); } catch { /* mounted camera */ } }
export function animate(e, name, o = {}) { try { e.playAnimation(name.startsWith("animation.") ? name : "animation.poti.human." + name, { blendOutTime: 0.15, controller: "poti.act", ...o }); } catch { /* gone */ } }
export function stopAnim(e) { try { e.playAnimation("animation.poti.human.salute", { controller: "poti.act", stopExpression: "1", blendOutTime: 0.1 }); } catch { /* gone */ } }
export function fade(p, color = { red: 0, green: 0, blue: 0 }, inT = 0.4, hold = 0.4, out = 0.6) { try { p.camera.fade({ fadeColor: color, fadeTime: { fadeInTime: inT, holdTime: hold, fadeOutTime: out } }); } catch { /* no camera */ } }
/** A slow orbiting shot around the player. Always hands the camera back. */
export function orbitShot(p, sec, radius = 5, height = 2.2, turns = 0.6) {
  const c0 = p.location, a0 = p.getRotation().y + 90; const steps = Math.max(2, Math.round(sec / 1.2)); const step = sec / steps; let done = false;
  const at = (i) => { const pos = V.ring(c0, radius, a0 + (i / steps) * 360 * turns, height); let t = pos; try { const h = p.dimension.getBlockFromRay(V.up(c0, 1.4), V.norm(V.sub(pos, V.up(c0, 1.4))), { maxDistance: radius, includePassableBlocks: false }); if (h) t = V.add(V.up(c0, 1.4), V.mul(V.norm(V.sub(pos, V.up(c0, 1.4))), Math.max(1.2, V.dist(h.block.center(), V.up(c0, 1.4)) - 1))); } catch { /* unloaded */ } return t; };
  const go = guard("orbit", (i) => { if (done || !ok(p)) return; if (i > steps) return end(); p.camera.setCamera("minecraft:free", { location: at(i), facingLocation: V.up(c0, 1.2), ...(i ? { easeOptions: { easeTime: step } } : {}) }); later(i ? step * 20 : 1, () => go(i + 1)); });
  const end = () => { if (done) return; done = true; if (ok(p)) try { p.camera.clear(); } catch { /* gone */ } }; go(0); later(sec * 20 + 20, end); return end;
}
export function actionTitle(p, title, subtitle = "", inT = 8, stay = 50, out = 16) { try { p.onScreenDisplay.setTitle(title, { subtitle, fadeInDuration: inT, stayDuration: stay, fadeOutDuration: out }); } catch { /* gone */ } }

// ---------------------------------------------------------------- composed effects used in many places
export function burst(dim, loc, color, scale = 1) { particle("burst", dim, loc, { color, size: scale }); particle("impact", dim, loc, { color, size: scale }); }
export function ring(dim, loc, color, radius = 3, time = 0.5) { particle("ring_wave", dim, loc, { color, radius, time }); }
export function boltAt(dim, loc, color = "lightning", big = 1) { model("bolt", dim, loc, { size: 1.6 * big, life: 0.35, color, yaw: Math.random() * 180 }); particle("spark_bolt", dim, loc, { color, radius: 0.9 * big }); particle("impact", dim, V.up(loc, 0.3), { color, size: 2 * big }); sound("thunder", dim, loc, 0.9, 0.9 + Math.random() * 0.3); }
export function healBurst(e, color = "wood") { if (ok(e)) { particle("heal", e.dimension, e.location, { color, radius: 0.8 }); sound("heal", e.dimension, e.location, 0.6); } }
export const pop = (e, name, o) => { if (ok(e)) particle(name, e.dimension, e.location, o); };
export { soon };
void world;
