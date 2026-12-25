import { PART } from "./part.js";
import { arena, bot, check, sleep, run, log, data } from "./harness.js";
import { TECHNIQUES } from "../data/techniques.js";
import { cast, implemented } from "../systems/techniques.js";
import { setLevel } from "../systems/combat.js";
import { stats } from "../core/stats.js";
import { liveModels } from "../core/fx.js";
run("techniques", async () => {
  const a = await arena(); a.dim.runCommand("gamerule domobspawning false"); a.dim.runCommand("time set day"); const p = await bot("Caster", a); const d = data(p); d.core.r = 12; d.core.s = 5; d.core.examined = true; d.core.root = "metal"; d.rt.statDirty = true; for (const t of TECHNIQUES) d.tech.known[t.id] = 0; log("power", stats(p).power, "qi", stats(p).qiMax, "impl", implemented().length);
  const dmgCats = new Set(["sword", "fist", "palm", "spear", "elemental", "soul", "forbidden"]); const NO_DMG = new Set(["soul_lantern", "dream_butterfly", "boiling_blood", "frozen_instant", "cotton_cloud_palm"]); const rows = []; let tough = 1;
  for (const t of (Array.isArray(PART) ? PART.map((id) => TECHNIQUES.find((t) => t.id === id)) : TECHNIQUES.filter((_, i) => i % 4 === PART))) {
    for (const e of a.dim.getEntities({ location: a.c, maxDistance: 60, excludeTypes: ["minecraft:player"] })) e.remove(); p.teleport(a.c, { rotation: { x: 0, y: 0 } }); await sleep(2); d.core.qi = 1e6; d.core.dev = 0; p.getComponent("minecraft:health").resetToMaxValue(); const foes = [];
    for (const [x, z] of [[0, 3], [1.6, 4.2], [-1.6, 4.2]]) { const e = a.dim.spawnEntity("poti:tomb_sentinel", { x: a.c.x + x, y: a.c.y, z: a.c.z + z }); tough = setLevel(e, 12, 5, {}).hp; foes.push(e); }
    await sleep(6); const hp = () => foes.map((e) => (e.isValid ? e.getComponent("minecraft:health").currentValue : 0)); const b = hp(), q0 = d.core.qi; d.rt.cd = {}; let r; try { r = cast(p, t.id); } catch (e) { r = "threw " + e; } const spent = q0 - d.core.qi; const long = { nine_suns: 150, rising_mountain_wall: 135, golden_bell: 60, water_mirror: 60, sword_domain: 60, grave_banner: 160, first_dawn: 80, severing_gaze: 165, thorn_prison: 90, orbiting_blades: 40 }[t.id] ?? 66; await sleep(long);
    const af = hp(); const dealt = b.reduce((s, v, i) => s + v - af[i], 0) * tough; rows.push([t.id, Math.round(dealt)]); if (r !== true || (dmgCats.has(t.cat) && !NO_DMG.has(t.id) && dealt < 1) || !(spent > 0)) check("cast " + t.id, false, `r=${r} dealt=${dealt.toFixed(1)} spent=${spent}`); else check("cast " + t.id, true, `dealt=${dealt.toFixed(1)} models=${liveModels()}`); if (!p.isValid) { log("player lost"); break; }
  } log("TABLE", rows.map((r) => r.join(":")).join(" ")); await sleep(80); check("models cleaned up", liveModels() <= 12, liveModels());
});
