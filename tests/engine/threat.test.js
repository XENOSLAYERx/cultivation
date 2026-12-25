// A player who only stands there: every ordinary creature, once struck, must reach them and hurt them, and none may do it unfairly fast.
import { arena, bot, check, sleep, run, log, data, on } from "./harness.js";
import { spawnFoe } from "../systems/enemies.js";
import { CREATURE } from "../data/creatures.js";
import { CONFIG } from "../core/config.js";
import { hpOf, alive, ok } from "../core/util.js";
CONFIG.spawnCapWorld = 0;
run("threat", async () => {
  const all = Object.entries(CREATURE).filter(([, c]) => c.type !== "boss" && !c.ally), hits = {}; on("hurt", (p, v) => { (hits[p.name] ??= []).push(v); });
  for (let g = 0; g < all.length; g += 7) await Promise.all(all.slice(g, g + 7).map(async ([id, c], j) => { const i = g + j, name = "Still" + i;
    const a = await arena(200 + j * 130, 1300, 14); if (!i) a.dim.runCommand("gamerule keepinventory true"); const p = await bot(name, a, { x: 0, z: 6 }), d = data(p); d.core.examined = true; d.core.root = "metal"; d.core.r = c.realm[0]; d.core.s = 5; d.rt.statDirty = true; await sleep(30);
    const H = hpOf(p); H.set(H.max); const e = spawnFoe(id, a.dim, a.c, c.realm[0], 5, {}); await sleep(6); hits[name] = []; e.applyDamage(1, { cause: "entityAttack", damagingEntity: p }); let first = 0, died = 0, t = 0;
    for (; t < 300 && !died; t += 5) { await sleep(5); if (!first && hits[name].length) first = t + 5; if (!alive(p)) died = t + 5; if (!ok(e)) break; }
    const sum = hits[name].reduce((x, y) => x + y, 0), max = hpOf(p)?.max ?? H.max; log("THREAT", id, `r${c.realm[0]} | first blow ${(first / 20).toFixed(1)}s | ${hits[name].length} blows, ${(sum / max * 100).toFixed(0)}% of life in ${(t / 20).toFixed(0)}s, worst ${(Math.max(0, ...hits[name]) / max * 100).toFixed(0)}% | down ${died ? (died / 20).toFixed(0) + "s" : "no"}`);
    check(id + " is a threat", hits[name].length > 0 && sum > 0); check(id + " gives time to react", !died || died > 80, died / 20); if (ok(e)) e.remove(); p.disconnect();
  }));
});
