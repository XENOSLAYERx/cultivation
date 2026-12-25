// Player and world saves. One plain object per player, split into sections; each section is one dynamic property.
// Only sections that changed are written: twice a second, when the player leaves and when the world closes.
import { world, system } from "@minecraft/server";
import { loop, report } from "./util.js";

export const SAVE_VERSION = 1;
const MAX = 30000; // a dynamic property string may hold 32767 bytes
/** Default values double as the schema: missing keys are filled in, so old saves keep working after updates. */
const SECTIONS = {
  core: () => ({ v: SAVE_VERSION, examined: false, root: null, rootPure: 0, con: "ordinary", conKnown: false, conDeep: 0, blood: "none", bloodDrops: 0,
    attrs: { constitution: 10, soul: 10, comprehension: 10, luck: 10, bloodline: 10, talent: 10 },
    r: 0, s: 1, cp: 0, qi: 20, dev: 0, inj: 0, insight: 0, karma: 0, pulses: 0, bestDensity: 0, pity: {}, primed: {}, method: null, methods: [], body: 0, bodyXp: 0, title: null, titles: [] }),
  tech: () => ({ known: {}, slots: [null, null, null, null, null, null], sel: 0, path: null, intent: 0 }),
  craft: () => ({ xp: 0, recipes: [], herbs: {}, brews: 0, tries: [], perfect: 0, forged: 0 }),
  gear: () => ({ art: [null, null] }),
  quest: () => ({ active: {}, done: [], flags: {}, track: null, inherit: {}, riddles: 0 }),
  sect: () => ({ id: null, rank: 0, contrib: 0, total: 0, missions: [], day: -1, stipend: -1, lesson: -1, wins: 0, left: -99, own: null }),
  beasts: () => ({ list: [], out: null, order: "follow", n: 0 }),
  log: () => ({ kills: {}, bosses: {}, regions: {}, sites: {}, bounty: null, bounties: 0, boxes: 0, day: -1, duels: 0, trophies: 0, deaths: 0, met: {}, trials: {}, endless: 0, coffers: {} }),
  set: () => ({ quality: 2, hud: 1, shake: true, music: true, pulseHelp: false, kit: false, scale: 1 }),
  misc: () => ({ ret: null, seat: null, mail: [] }),
};
const cache = new Map();

function fill(def, val) {
  if (val === undefined || val === null) return def;
  if (typeof def !== "object" || def === null || Array.isArray(def)) return val;
  for (const k in def) val[k] = fill(def[k], val[k]);
  return val;
}
/** Runtime-only state; rebuilt on join, never saved. */
const freshRuntime = () => ({ cd: {}, statDirty: true, stats: null, statAt: 0, combatAt: -9999, hurtAt: -9999, mercyUntil: 0, shield: null, buffs: {}, phase: { last: null, n: 0 }, harmony: 0, hits: 0, elephants: 0, elephantsAt: 0, tempo: 0, tempoAt: 0, lastAttackAt: 0, foe: null, foeAt: 0, region: null, density: 1, med: null, trib: null, duel: null, session: null, undyingAt: -99999, msg: null, busy: false });

export function data(player) {
  let p = cache.get(player.id); if (p) return p;
  p = { id: player.id, name: player.name, dirty: new Set(), rt: freshRuntime() };
  for (const s in SECTIONS) {
    let val; const raw = player.getDynamicProperty("poti:" + s);
    if (typeof raw === "string") { try { val = JSON.parse(raw); } catch (e) { report(`save section ${s} of a player was unreadable and has been kept aside`, e); player.setDynamicProperty(`poti:${s}_broken`, raw); } }
    p[s] = fill(SECTIONS[s](), val);
  }
  cache.set(player.id, p); return p;
}
export function touch(player, ...sections) { const p = data(player); for (const s of sections) p.dirty.add(s); p.rt.statDirty = true; }
export function save(player) {
  const p = cache.get(player.id); if (!p?.dirty.size) return;
  for (const s of p.dirty) {
    const raw = JSON.stringify(p[s]);
    if (raw.length > MAX) { report(`save section ${s} is too large (${raw.length})`, "kept the previous save"); continue; }
    player.setDynamicProperty("poti:" + s, raw);
  }
  p.dirty.clear();
}
export function forget(id) { cache.delete(id); }
export function wipe(player) { for (const s in SECTIONS) player.setDynamicProperty("poti:" + s, undefined); cache.delete(player.id); }
export const loaded = (id) => cache.get(id);

// ---------------------------------------------------------------- shared world state
let W = null;
const WORLD_DEFAULT = () => ({ v: 1, seed: 0, sites: {}, cells: {}, sects: {}, tourney: { day: -1, open: false }, gates: {}, bossAt: {}, endings: {}, arrays: [], stash: {} });
export function worldData() {
  if (W) return W; let raw; try { raw = world.getDynamicProperty("poti:world"); const n = Number(world.getDynamicProperty("poti:world_n") ?? 0); if (n > 1) for (let i = 1; i < n; i++) raw += world.getDynamicProperty("poti:world_" + i) ?? ""; } catch { return WORLD_DEFAULT(); }
  try { W = fill(WORLD_DEFAULT(), typeof raw === "string" ? JSON.parse(raw) : undefined); } catch (e) { report("world save unreadable", e); W = WORLD_DEFAULT(); }
  return W;
}
let worldDirty = false;
export const touchWorld = () => { worldDirty = true; };
export function saveWorld() { if (!W || !worldDirty) return; worldDirty = false; const raw = JSON.stringify(W), n = Math.max(1, Math.ceil(raw.length / MAX)); for (let i = 0; i < n; i++) world.setDynamicProperty(i ? "poti:world_" + i : "poti:world", raw.slice(i * MAX, i * MAX + MAX)); world.setDynamicProperty("poti:world_n", n); }

export function startStore() {
  // Twice a second, but only what changed: closing the game right after a breakthrough must never lose it.
  loop("autosave", 10, () => { for (const p of world.getAllPlayers()) save(p); saveWorld(); });
  system.beforeEvents.shutdown.subscribe(() => { try { for (const p of world.getAllPlayers()) save(p); saveWorld(); } catch (e) { report("save on shutdown", e); } });
  world.beforeEvents.playerLeave.subscribe((ev) => { try { save(ev.player); } catch (e) { report("save on leave", e); } });
  world.afterEvents.playerLeave.subscribe((ev) => forget(ev.playerId));
}
