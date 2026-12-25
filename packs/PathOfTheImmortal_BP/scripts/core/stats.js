// Turns destiny, realm, gear, sect, method, body and temporary effects into one flat set of numbers.
import { EquipmentSlot } from "@minecraft/server";
import { data } from "./store.js";
import { now, clamp } from "./util.js";
import { bare } from "./inv.js";
import { rootById, constitutionById, bloodlineById } from "../data/destiny.js";
import { powerOf, qiCapacity } from "../data/realms.js";
import { METHOD, INTENT_LEVELS } from "../data/techniques.js";
import { ITEM, ARTIFACT, ARMOR_SET } from "../data/items.js";
import { SECT, RANKS } from "../data/sects.js";

export const BODY_LAYERS = ["Skin", "Flesh", "Tendon", "Bone", "Marrow", "Organ", "Blood", "Soul-Shell", "Golden Body"];
export const bodyCost = (layer) => Math.round(60 * Math.pow(1.55, layer));
export const intentLevel = (xp) => { let l = 0; for (let i = 0; i < INTENT_LEVELS.length; i++) if (xp >= INTENT_LEVELS[i].xp) l = i; return l; };
const VANILLA_ARMOR = { leather: [1, 3, 2, 1], golden: [2, 5, 3, 1], chainmail: [2, 5, 4, 1], copper: [2, 4, 3, 1], iron: [2, 6, 5, 2], turtle: [2, 0, 0, 0], diamond: [3, 8, 6, 3], netherite: [3, 8, 6, 3] };
const SLOTS = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet];

function readGear(p) {
  const eq = p.getComponent("minecraft:equippable"); const g = { points: 0, def: 0, sets: {}, sig: "" }; if (!eq) return g;
  SLOTS.forEach((s, i) => {
    const it = eq.getEquipment(s); if (!it) { g.sig += "-"; return; } const id = bare(it.typeId); g.sig += id; const row = ITEM[id];
    if (row?.kind === "armor") { const set = ARMOR_SET[row.set]; g.def += set.def * [0.8, 1.5, 1.1, 0.6][i]; g.sets[row.set] = (g.sets[row.set] ?? 0) + 1; g.points += [1, 3, 2, 1][i] + (row.rarity > 3 ? 1 : 0); } else { const m = id.replace("minecraft:", "").split("_")[0]; g.points += VANILLA_ARMOR[m]?.[i] ?? 0; }
  });
  return g;
}
const BASE = { cult: 0, def: 0, qiMax: 0, qiRegen: 0, regen: 0, allDmg: 0, techDmg: 0, meleeDmg: 0, swordDmg: 0, bodyDmg: 0, soulDmg: 0, fireDmg: 0, crit: 0.05, critDmg: 0.6, lifesteal: 0, cdr: 0, luck: 0, insight: 0, hp: 0, speed: 0, calm: 0, trib: 0, tame: 0, beastDmg: 0, intent: 0, alchemy: 0, temper: 0, temperCost: 0, undying: 0, formation: 0, forbidden: 0, sense: 0, fireproof: 0, injuryHeal: 0, focus: 0 };

/** Cached for one second or until something changes. */
export function stats(p) {
  const d = data(p), rt = d.rt; if (rt.stats && !rt.statDirty && now() - rt.statAt < 20) return rt.stats;
  rt.statDirty = false; rt.statAt = now(); const c = d.core;
  /** @type {Record<string, any>} */ const m = { ...BASE };
  const add = (o, k = 1) => { for (const key in o) if (key === "temperCost") m.temperCost += (o[key] - 1); else if (key in m) m[key] += o[key] * k; };
  const root = c.root ? rootById(c.root) : undefined, con = constitutionById(c.con); const pure = 1 + c.rootPure * 0.12;
  if (c.conKnown || c.con === "ordinary") add(con.mods, 1 + c.conDeep * 0.25); if (c.blood !== "none") add(bloodlineById(c.blood).mods, 1 + Math.max(0, c.bloodDrops - 3) * 0.08);
  const method = c.method ? METHOD[c.method] : undefined; let mk = 0; if (method) { mk = Math.min(1, (c.r + 1) / (method.realm + 1)); add(method.bonus, mk); }
  const sect = d.sect.id ? SECT[d.sect.id] : undefined; if (sect) { add(sect.mods); m.cult += RANKS[d.sect.rank].cult; } else if (d.sect.own) m.cult += 0.12;
  const gear = readGear(p); m.def += gear.def + gear.points * 0.007; for (const id in gear.sets) if (gear.sets[id] >= 4) add(ARMOR_SET[id].set);
  d.gear.art.forEach((a, i) => { if (a && ARTIFACT[a] && (i === 0 || c.r >= 6)) add(ARTIFACT[a].mods); });
  const A = c.attrs; m.luck += A.luck - 10; m.cult += (A.talent - 10) * 0.004; m.qiMax += (A.soul - 10) * 0.002; m.soulDmg += (A.soul - 10) * 0.002; m.def += (A.constitution - 10) * 0.0012; m.insight += (A.comprehension - 10) * 0.005; m.calm += (A.soul - 10) * 0.002;
  m.def += c.body * 0.018; m.bodyDmg += c.body * 0.03; m.meleeDmg += c.body * 0.015; const il = intentLevel(d.tech.intent); m.swordDmg += INTENT_LEVELS[il].dmg;
  const perk = root?.perk; if (perk === "gale") m.speed += 1; if (perk === "timeriver") m.cdr += 0.15; if (perk === "spring") m.qiRegen += 0.25; if (perk === "moonlit") m.soulDmg += 0.1; if (perk === "morning") m.bodyDmg += 0.1; if (perk === "steadfast") m.def += 0.12; if (perk === "radiant") m.calm += 0.25; if (perk === "swordborn") m.intent += 1; if (perk === "whetstone") m.intent += 0.25;
  const t = now(); for (const k in rt.buffs) { const b = rt.buffs[k]; if (b.until <= t) delete rt.buffs[k]; else add(b.mods); }
  m.allDmg -= c.inj * 0.003; m.crit += Math.max(0, m.luck) * 0.0008;
  m.power = powerOf(c.r, c.s); m.qiMax = Math.round(qiCapacity(c.r, c.s) * (1 + m.qiMax)); m.def = clamp(m.def, -0.5, 0.72); m.cdr = Math.min(0.5, m.cdr); m.root = root; m.pure = pure; m.method = method; m.methodSpeed = method ? 1 + (method.speed - 1) * mk : 0.6;
  m.intentLevel = il; m.perk = perk; m.gearSig = gear.sig; m.hpBonus = Math.min(44, Math.floor((c.body * 2 + c.r * 2.4 + m.hp + (A.constitution - 10) / 8) / 4) * 4); m.costMul = perk === "spring" ? 0.85 : 1;
  rt.stats = m; return m;
}
export function buff(p, key, seconds, mods, extra = {}) { const rt = data(p).rt; rt.buffs[key] = { until: now() + seconds * 20, mods, ...extra }; rt.statDirty = true; }
export function unbuff(p, key) { const rt = data(p).rt; delete rt.buffs[key]; rt.statDirty = true; }
export const buffOf = (p, key) => { const b = data(p).rt.buffs[key]; return b && b.until > now() ? b : undefined; };
/** Affinity of a root for an element: full for its own, a shadow of it for chaos roots. */
export function affinity(st, el) { if (!st.root || !el || el === "none") return 0; const r = st.root; if (r.el.includes(el)) return r.affinity * st.pure; return r.perk === "origin" ? r.affinity * 0.75 * st.pure : 0; }
