// Every boss move is executed against a player who stands still, then the boss is killed and the spoils are checked.
// All arenas run side by side in one world, 160 blocks apart.
import { PART } from "./part.js";
import { arena, bot, check, sleep, run, log, data, on } from "./harness.js";
import { summonBoss, bossMoves, runMove, fightOf } from "../systems/bosses.js";
import { BOSSES } from "../data/creatures.js";
import { hpOf } from "../core/util.js";
import { system } from "@minecraft/server";
run("bosses", async () => {
  const got = new Set(); on("boss", (p, id, first) => got.add(p.name + id + first)); const hurt = {}; on("hurt", (p, v) => { hurt[p.name] = (hurt[p.name] ?? 0) + v; });
  await Promise.all(BOSSES.filter((_, i) => i % 2 === PART).map(async (row, i) => {
    const id = row.id, a = await arena(200 + i * 160, 200 + PART * 400, 24); if (!i) { a.dim.runCommand("gamerule domobspawning false"); a.dim.runCommand("gamerule keepinventory true"); } const p = await bot("P_" + id, a, { x: 0, z: 5 }), d = data(p); d.core.examined = true; d.core.root = "metal"; d.core.r = row.realm; d.core.s = row.stage; d.rt.statDirty = true;
    const F = summonBoss(id, a.dim, a.c, p, { wait: 99999 }); check(id + " spawns", !!F && fightOf(F.e) === F); F.phase = 2; const res = [];
    for (const m of bossMoves(id)) { const h = p.getComponent("minecraft:health"); if (!h || h.currentValue <= 0) { p.respawn(); await sleep(4); } p.getComponent("minecraft:health").resetToMaxValue(); p.teleport({ x: a.c.x, y: a.c.y, z: a.c.z + 5 }); F.e.tryTeleport(a.c); await sleep(3); hurt[p.name] = 0; const t0 = system.currentTick; let ok = true; try { await Promise.race([runMove(F, m, p), sleep(200).then(() => { ok = false; })]); } catch (e) { check(id + "." + m, false, String(e) + e.stack); continue; } await sleep(22); res.push(`${m}:${hurt[p.name].toFixed(0)}/${system.currentTick - t0}t${ok ? "" : "(long)"}`); if (!F.e.isValid) { check(id + " survives its own move " + m, false); break; } }
    log("MOVES", id, res.join(" ")); if (p.getComponent("minecraft:health").currentValue <= 0) { p.respawn(); await sleep(4); } p.teleport({ x: a.c.x, y: a.c.y, z: a.c.z + 5 }); F.hurt.set(p.id, 10); await sleep(24); for (const x of ["resistance", "invisibility"]) F.e.removeEffect(x); hpOf(F.e).set(1); F.e.applyDamage(99999, { cause: "entityAttack", damagingEntity: p }); await sleep(26);
    check(id + " can be killed", !F.e.isValid || hpOf(F.e).cur <= 0); if (id !== "heart_demon") { check(id + " pays out", got.has(p.name + id + true)); const free = p.getComponent("minecraft:inventory").container.emptySlotsCount; check(id + " loot in bag", 36 - free >= Math.min(2, row.loot.length), 36 - free); } check(id + " fight closed", !fightOf(F.e)); check(id + " adds removed", F.adds.every((x) => !x.isValid)); p.disconnect();
  }));
});
