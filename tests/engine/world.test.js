// The world: every block used by a structure exists, every structure places, every site finds ground, every villager moves in.
import { BlockPermutation } from "@minecraft/server";
import { world, system, sleep, check, log, run, bot, data } from "./harness.js";
import { PART } from "./part.js";
import { PALETTE } from "./palette.js";
import { STRUCTURES } from "../data/structures.js";
import { SITES, SITE } from "../data/sites.js";
import { NPCS, NPC } from "../data/npcs.js";
import { place, isBuilt, marksOf, centerOf, arrival, buildSite, npcId, npcHome, locate, withArea, siteAt } from "../world/sites.js";
import { regionAt } from "../world/regions.js";
import { V } from "../core/util.js";

const over = () => world.getDimension("overworld");
async function part0() {
  let bad = 0; for (const [n, st] of PALETTE) { try { const b = BlockPermutation.resolve(n, st); if (b.type.id !== n) { bad++; log("BADBLOCK", n, b.type.id); } } catch (e) { bad++; log("BADBLOCK", n, st, String(e)); } } check("palette", bad === 0, `${PALETTE.length} permutations`);
  const dim = world.getDimension("poti:trial"); let i = 0; for (const [name, S] of Object.entries(STRUCTURES)) {
    const o = { x: 3000 + (i++ % 7) * 80, y: 60, z: 3000 + Math.floor(i / 7) * 80 }; const [w, h, d, g] = S.size; let okk = true, why = ""; const t0 = Date.now();
    log("next", name); await withArea("t_" + name, dim, { x: o.x, z: o.z }, { x: o.x + w, z: o.z + d }, async () => { world.structureManager.place("poti:" + name, dim, o, { includeEntities: false }); await sleep(2);
      const at = (m) => ({ x: Math.floor(o.x + m[2]), y: Math.floor(o.y + g + m[3]), z: Math.floor(o.z + m[4]) }); for (const m of S.marks) { const l = at(m), b = dim.getBlock(l), u = b?.above(), f = b?.below(); const near = (t) => { for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) if (dim.getBlock({ x: l.x + x, y: l.y + y, z: l.z + z })?.typeId === "poti:" + t) return true; return false; };
        if (["npc", "arrive", "exit", "vault", "boss", "tourney", "vaultboss", "center", "home"].includes(m[0])) { if (!b?.isAir && !["poti:sect_banner"].includes(b?.typeId) && b?.isSolid) { okk = false; why += ` ${m[0]}:${m[1]} in ${b?.typeId};`; } if (u?.isSolid) { okk = false; why += ` ${m[0]}:${m[1]} head in ${u?.typeId};`; } if (!f || f.isAir) { okk = false; why += ` ${m[0]}:${m[1]} floats;`; } }
        if (m[0] === "gate" && !near("realm_gate")) { okk = false; why += ` no gate ${m[1]};`; } if (m[0] === "altar" && !near("inheritance_altar")) { okk = false; why += ` no altar ${m[1]};`; } if (m[0] === "rune" && b?.typeId !== "poti:rune_pillar") { okk = false; why += ` rune ${m[1]} is ${b?.typeId};`; } }
      if (S.marks.some((m) => m[0] === "boss")) { let g_ = false; for (const e of [...dim.getBlocks(new (await import("@minecraft/server")).BlockVolume(o, { x: o.x + w - 1, y: o.y + h - 1, z: o.z + d - 1 }), { includeTypes: ["poti:challenge_gong"] }, true).getBlockLocationIterator()]) g_ = true; if (!g_) { okk = false; why += " no gong;"; } } });
    check("place " + name, okk, `${w}x${h}x${d} ${Date.now() - t0}ms${why}`);
  }
}
async function part1() {
  let t = 0; while (!isBuilt("clearwater") && t < 1200) { await sleep(20); t += 20; } check("clearwater built", isBuilt("clearwater"), `after ${t} ticks`); if (!isBuilt("clearwater")) return; const c = arrival("clearwater"); log("clearwater at", V.floor(c), "spawn", world.getDefaultSpawnLocation());
  if (PART === 1) for (const s of SITES) if (s.dim === "minecraft:overworld") { const o = place(s.id); log("site", s.id, o ? `${o.x},${o.z}` : "MISSING", o ? Math.round(Math.hypot(o.x - c.x, o.z - c.z)) + "m" : ""); if (!o) check("planned " + s.id, false); }
  const p = await bot("Walker", { dim: over(), c: { x: c.x, y: c.y, z: c.z } }); await sleep(80); const near = over().getEntities({ type: "poti:npc", location: c, maxDistance: 90 }); const want = NPCS.filter((n) => npcHome(n.id)?.site === "clearwater"); check("clearwater people", near.length === want.length, `${near.length}/${want.length} ${near.map(npcId).join()}`); check("kit", !!data(p).set.kit); check("site known", siteAt(p)?.id === "clearwater"); check("first quest", "m1" in data(p).quest.active);
  const mine = SITES.filter((x) => x.dim === "minecraft:overworld" && x.id !== "clearwater").filter((x, i) => (PART === 5 ? ["sect_frost", "sword_tomb", "oath_field", "glass_court"].includes(x.id) : i % 4 === PART - 1)); for (const s of mine) {
    const o = place(s.id); if (!o) continue; const t0 = Date.now(); const okk = await buildSite(s.id); const ms = Date.now() - t0; if (!check("build " + s.id, okk, ms + "ms")) continue; const a = arrival(s.id); await withArea("look", over(), { x: a.x - 40, z: a.z - 40 }, { x: a.x + 40, z: a.z + 40 }, async () => { p.teleport(a); let ids = []; const need = NPCS.filter((n) => npcHome(n.id)?.site === s.id).map((n) => n.id); for (let i = 0; i < 10; i++) { await sleep(20); ids = over().getEntities({ type: "poti:npc", location: centerOf(s.id), maxDistance: 60 }).map(npcId); if (i > 1 && need.every((n) => ids.includes(n))) break; } void ( over().getEntities({ type: "poti:npc", location: centerOf(s.id), maxDistance: 60 }).map(npcId)); const b = over().getBlock(p.location); check("stand at " + s.id, !b?.isSolid && siteAt(p)?.id === s.id, `y ${Math.round(a.y)} region ${regionAt(over(), p.location)?.id}/${s.region} at ${b?.typeId} below ${b?.below()?.typeId}`); check("region " + s.id, regionAt(over(), p.location)?.id === s.region); if (need.length) check("people " + s.id, need.every((n) => ids.includes(n)), ids.join()); });
  }
}
run("world" + PART, async () => { await (PART === 0 ? part0 : part1)(); });
void system; void SITE; void NPC; void locate;
