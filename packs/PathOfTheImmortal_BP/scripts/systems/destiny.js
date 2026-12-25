// The examination at the root stele, and the rare treasures that improve what it reveals.
import { data, touch, save } from "../core/store.js";
import { stats } from "../core/stats.js";
import { emit } from "../core/bus.js";
import { wait, ok, rand, clamp, weighted, V, guard, pick } from "../core/util.js";
import { particle, model, sound, soundTo, actionTitle, animate, burst, ring, fade } from "../core/fx.js";
import { ROOTS, CONSTITUTIONS, BLOODLINES, ELEMENTS, GRADES, ATTRIBUTES, attributeGrade, rootById, constitutionById, bloodlineById } from "../data/destiny.js";
import { say, nameplate, gainInsight, learnMethod } from "./progress.js";
import { useHeld } from "../core/inv.js";

const spread = () => clamp(Math.round((rand(1, 100) + rand(1, 100) + rand(1, 100)) / 3 + (Math.random() < 0.06 ? rand(15, 40) : 0)), 5, 100);
/** Rolls once in a lifetime. The result is stored before the light show, so leaving early cannot change it. */
export function rollDestiny(p) {
  const d = data(p), c = d.core; if (c.examined) return false; const root = weighted(ROOTS); c.root = root.id; c.rootPure = 0; for (const k in c.attrs) c.attrs[k] = spread(); c.con = weighted(CONSTITUTIONS).id; c.conKnown = false; c.blood = "none"; c.examined = true; touch(p, "core"); save(p); return true;
}
const running = new Set();
export async function examine(p, stele) {
  const d = data(p), c = d.core; if (running.has(p.id)) return; if (c.examined) { report(p); return; } if (d.rt.med || d.rt.trib || d.rt.busy) return; running.add(p.id); d.rt.busy = true; rollDestiny(p); const root = rootById(c.root), g = GRADES[root.grade], dim = p.dimension;
  const at = stele ? V.add(V.floor(stele), { x: 0.5, y: 0, z: 0.5 }) : V.add(p.location, V.mul(V.face(p), 2.5)); const rarity = ["common", "uncommon", "rare", "epic", "legendary", "mythic"].indexOf(root.grade);
  try {
    const side = V.norm({ x: p.location.x - at.x, y: 0, z: p.location.z - at.z }); const cam = V.add(V.up(at, 2.6), V.mul(V.yaw(side, 38), 5.2)); try { p.camera.setCamera("minecraft:free", { location: cam, facingLocation: V.up(at, 1.3), easeOptions: { easeTime: 1.2 } }); } catch { /* camera unavailable */ }
    animate(p, "seal"); sound("temple_bell", dim, at, 0.9, 0.9); say(p, "§7You lay your palm on the cold stone. It lays something on you in return."); await wait(26);
    const others = Object.keys(ELEMENTS).filter((e) => e !== "none" && e !== "sword"); for (let i = 0; i < 9; i++) { if (!ok(p)) return; const e = pick(others); particle(`rune_${i % 4}`, dim, V.up(at, 1.4), { color: e, radius: 1.5 }); model("ring", dim, V.up(at, 0.4 + (i % 3) * 0.7), { size: 0.9, life: 0.5, color: e, motion: "spin", speed: 4 }); soundTo(p, "stone_grind", 0.35, 0.8 + i * 0.09); await wait(8 - Math.min(4, Math.floor(i / 2))); }
    sound("thunder_charge", dim, at, 0.8, 1); particle("qi_gather", dim, V.up(at, 1), { color: "none", radius: 4 }); await wait(30); if (!ok(p)) return;
    for (const [i, e] of root.el.entries()) { model("pillar", dim, V.add(at, V.ring({ x: 0, y: 0, z: 0 }, root.el.length > 1 ? 0.7 : 0, i * (360 / root.el.length))), { size: 1 + rarity * 0.35, life: 3.6, color: e, must: true }); burst(dim, V.up(at, 1.5), e, 1.4 + rarity * 0.4); ring(dim, at, e, 4 + rarity * 1.5, 0.8); await wait(4); } if (rarity >= 2) { model("halo", dim, V.up(at, 3.4), { size: 1.6 + rarity * 0.4, life: 3.4, color: root.el[0], motion: "spin", speed: 2, must: true }); fade(p, { red: 1, green: 0.96, blue: 0.85 }, 0.1, 0.1, 0.9); }
    sound(rarity >= 3 ? "break_success" : "light_chime", dim, at, 1); actionTitle(p, `${g.color}${root.name}`, `§7${g.name} · ${root.el.map((e) => ELEMENTS[e].color + ELEMENTS[e].name).join("§7, ")}`, 6, 80, 20); await wait(76);
  } finally { running.delete(p.id); if (ok(p)) { d.rt.busy = false; try { p.camera.clear(); } catch { /* gone */ } } }
  if (!ok(p)) return; report(p); if (!c.methods.length) learnMethod(p, "breath_of_dawn"); nameplate(p); gainInsight(p, 3, true); emit("examined", p, root);
}
/** Written summary; also shown in the Codex. */
export function destinyText(p) {
  const c = data(p).core; if (!c.examined) return "§7Your spiritual root has never been examined. Find Su Lan at the root stele in Clearwater Village."; const r = rootById(c.root), g = GRADES[r.grade], con = constitutionById(c.con), bl = bloodlineById(c.blood);
  return `${g.color}§l${r.name}§r ${c.rootPure ? "§e" + "*".repeat(c.rootPure) : ""}\n§7${g.name} root. Speed ${Math.round((1 + (r.speed * (1 + c.rootPure * 0.12) - 1)) * 100)}%, tribulations ${Math.round(r.trib * 100)}%.\n§f${r.perkText}\n\n§6Constitution: §f${c.conKnown ? con.name + (c.conDeep ? ` +${c.conDeep}` : "") : c.con === "ordinary" ? con.name : "§7Something sleeps in your bones. A Marrow-Cleansing Lotus would wake it."}${c.conKnown || c.con === "ordinary" ? `\n§7${con.text}` : ""}\n\n§6Bloodline: §f${bl.name}\n§7${c.blood === "none" ? `${c.bloodDrops}/3 fragments absorbed` : bl.text + (c.bloodDrops > 3 ? ` §8(depth ${c.bloodDrops - 3})` : "")}\n\n${Object.entries(ATTRIBUTES).map(([k, a]) => `§7${a.name}: ${attributeGrade(c.attrs[k])} §8${Math.round(c.attrs[k])}`).join("\n")}`;
}
export function report(p) { say(p, `§8§m--------------------§r\n${destinyText(p)}\n§8§m--------------------§r`); if (data(p).core.examined && ["common", "uncommon"].includes(rootById(data(p).core.root).grade)) say(p, "§7§oSu Lan: Ordinary roots outlive the interesting ones. They have to learn something."); }

/** Bloodline fragments, root dew, marrow lotus and enlightenment leaves. */
export const useDestiny = guard("destiny item", (p, id) => {
  const d = data(p), c = d.core; if (!c.examined) { say(p, "§7You would not know what you were changing. Have your root examined first."); return; } const L = V.up(p.location, 0.6); const fx = (col) => { animate(p, "seal"); particle("qi_stream", p.dimension, p.location, { color: col, radius: 1.4 }); burst(p.dimension, L, col, 1.8); sound("break_success", p.dimension, p.location, 0.8, 1.2); };
  if (id === "bloodline_fragment") {
    if (c.bloodDrops >= 8) { say(p, "§7Your blood already speaks at full voice."); return; } if (!useHeld(p, id)) return; c.bloodDrops++; fx([0.9, 0.1, 0.15]);
    if (c.blood === "none" && c.bloodDrops >= 3) { const pot = c.attrs.bloodline / 100; const b = weighted(BLOODLINES.filter((x) => x.weight > 0), (x) => x.weight * (x.weight >= 50 ? 1.4 - pot : x.weight < 12 ? 0.4 + pot * 1.8 : 0.8 + pot * 0.5)); wake(p, b.id); } else if (c.blood === "none") say(p, `§4A heartbeat that is not yours answers. §7(${c.bloodDrops}/3)`); else say(p, `§4The ancestor speaks louder. §7(depth ${c.bloodDrops - 3}/5)`);
  } else if (id === "root_dew") { if (!useHeld(p, id)) return; fx(rootById(c.root).el[0]); if (c.rootPure < 3) { c.rootPure++; say(p, `§aYour root shines clearer. §7Purity ${"*".repeat(c.rootPure)} (+12% speed and affinity)`); } else { c.attrs.talent = Math.min(100, c.attrs.talent + 5); say(p, "§aYour root is already flawless. The dew sharpens your talent instead. §7(+5)"); } }
  else if (id === "marrow_lotus") { if (!useHeld(p, id)) return; fx("wood"); if (!c.conKnown) { c.conKnown = true; const k = constitutionById(c.con); actionTitle(p, "§6" + k.name, "§7" + k.text, 8, 80, 20); say(p, `§6Your constitution awakens: §f${k.name}§6. §7${k.text}`); } else if (c.conDeep < 2) { c.conDeep++; say(p, `§6Your constitution deepens. §7(+${c.conDeep})`); } else { c.attrs.constitution = Math.min(100, c.attrs.constitution + 5); say(p, "§6The lotus strengthens your frame. §7(+5 constitution)"); } }
  else if (id === "enlightenment_leaf") { if (!useHeld(p, id)) return; fx("light"); c.attrs.comprehension = Math.min(100, c.attrs.comprehension + 6); say(p, "§eFor a moment the leaf is a forest. §7(+6 comprehension)"); gainInsight(p, 20); }
  touch(p, "core"); stats(p); emit("destiny", p, id);
});
export function wake(p, id) { const c = data(p).core, b = bloodlineById(id); c.blood = id; c.bloodDrops = Math.max(3, c.bloodDrops); touch(p, "core"); actionTitle(p, "§4" + b.name, "§7your bloodline awakens", 8, 80, 20); model("halo", p.dimension, V.up(p.location, 2.4), { size: 2, life: 3, color: [0.95, 0.2, 0.2], motion: "spin", speed: 1.5, must: true }); sound("roar_big", p.dimension, p.location, 0.8, 1.2); say(p, `§4The blood of the ${b.name} answers you. §7${b.text}`); emit("bloodline", p, id); }
