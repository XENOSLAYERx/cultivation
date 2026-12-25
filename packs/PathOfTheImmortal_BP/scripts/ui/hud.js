// The heads-up display: one or two short lines above the hotbar, built from a custom glyph font.
// Priority: ritual or tribulation > short message > meditation > foe and status. Rewritten only when something changed.
import { world } from "@minecraft/server";
import { data } from "../core/store.js";
import { stats } from "../core/stats.js";
import { loop, players, now, clamp, alive, hpOf, V, DIR8, bar, ok, short } from "../core/util.js";
import { G } from "../data/glyphs.js";
import { REALMS, slotCount, powerOf } from "../data/realms.js";
import { TECH } from "../data/techniques.js";
import { ELEMENTS } from "../data/destiny.js";
import { VARIANTS } from "../data/creatures.js";
import { medLine } from "../systems/cultivation.js";
import { profile, stunned } from "../systems/combat.js";
import { costOf, atPeak, isBottleneck } from "../systems/progress.js";
import { cdLeft } from "../systems/techniques.js";
import { held, bare } from "../core/inv.js";

/** n glyph beads filled to a fraction. */
export function beads(kind, frac, n = 5) { let s = ""; const v = clamp(frac, 0, 1) * n; for (let i = 0; i < n; i++) s += G[kind + clamp(Math.round((v - i) * 4), 0, 4)]; return s; }
const trackers = []; /** Other systems add one tracker line (quest, bounty, party): fn(player) => string | undefined */ export const onTracker = (fn, prio = 0) => { trackers.push({ fn, prio }); trackers.sort((a, b) => b.prio - a.prio); };
/** Arrow and distance toward a location, relative to where the player looks. */
export function pointer(p, loc) { const d = V.sub(loc, p.location); const a = ((V.toYaw(d) - p.getRotation().y + 540) % 360) - 180; return `${G["dir" + ((Math.round(a / 45) + 8) % 8)]}§f${short(Math.hypot(d.x, d.z))}m`; }
function danger(mine, f) { const k = f.power / mine; return k > 2.2 ? "§4deadly" : k > 1.35 ? "§cstrong" : k > 0.75 ? "§eeven" : k > 0.4 ? "§aweak" : "§8trifling"; }
function foeLine(p, st, rt) {
  if (!rt.foe || now() - rt.foeAt > 120) return ""; const e = rt.foeEnt?.id === rt.foe && ok(rt.foeEnt) ? rt.foeEnt : (rt.foeEnt = world.getEntity(rt.foe)); if (!alive(e)) return ""; const f = profile(e); if (!f || f.vanilla || f.c?.type === "boss") return ""; const h = hpOf(e); const nm = `${VARIANTS[f.variant]?.name ?? ""}${f.elite && e.nameTag ? e.nameTag.split("\n")[0] : f.name}`; return `${f.el ? G["el_" + f.el] : ""}§f${nm} ${beads("foe", h.cur / h.max, 4)} ${danger(st.power, f)}§r${stunned(e) ? " §e✶" : ""}`;
}
function sealLine(p, d) { const s = held(p); if (!s || bare(s.typeId) !== "dao_seal") return ""; const n = slotCount(d.core.r); let out = ""; for (let i = 0; i < n; i++) { const t = TECH[d.tech.slots[i]]; if (!t) continue; const cd = cdLeft(p, t.id), sel = d.tech.sel === i; out += `${sel ? "§f[" : " "}${G["el_" + t.el] ?? ""}${cd > 0 ? `§c${Math.ceil(cd / 20)}` : ""}${sel ? "§f]" : " "}`; } const t = TECH[d.tech.slots[d.tech.sel]]; return out + (t ? ` ${ELEMENTS[t.el].color}${t.name}` : ""); }
export function line(p) {
  const d = data(p), rt = d.rt, c = d.core, set = d.set; if (rt.trib) return rt.trib.line || "§6The sky is looking at you"; if (rt.lineOverride) return rt.lineOverride; if (rt.med) { const m = medLine(p); return rt.msg && rt.msg.until > now() ? `${rt.msg.text}\n${m.split("\n")[1] ?? ""}` : m; }
  const st = stats(p), out = []; if (rt.msg && rt.msg.until > now()) out.push(rt.msg.text); else { const f = foeLine(p, st, rt) || sealLine(p, d); if (f) out.push(f); else if (set.hud > 0) for (const t of trackers) { const s = t.fn(p); if (s) { out.push(s); break; } } }
  if (set.hud === 0 && !out.length) return ""; if (!c.examined && c.r === 0) return out[0] ?? ""; const fight = now() - rt.combatAt < 200; const pct = c.cp / costOf(c); let low = `${G["realm" + c.r]}${set.hud > 1 ? ` ${REALMS[c.r].color}${c.s}` : ""} `; if (c.r > 0) low += `${beads("qi", c.qi / st.qiMax, 5)}${set.hud > 1 || fight ? `§b${Math.floor(c.qi)}` : ""} `; if (!fight || set.hud > 1) low += atPeak(c) || (isBottleneck(c) && pct >= 1) ? `${beads("cp", 1, 5)}§e!` : beads("cp", pct, 5); if (rt.shield && rt.shield.until > now()) low += ` ${G.i_bell}§f${Math.ceil(rt.shield.hp)}`; if (c.dev >= 15) low += ` ${G["dev" + clamp(Math.ceil(c.dev / 25), 1, 4)]}§d${Math.round(c.dev)}`; if (c.inj >= 5) low += ` ${G.i_droplet}§c${Math.round(c.inj)}`; if (rt.elephants && now() - rt.elephantsAt < 160) low += ` ${G.i_fist}§6x${rt.elephants}`; if (rt.phase.n && st.perk === "phases") low += ` §ax${rt.phase.n}`; out.push(low); return out.join("\n");
}
export function startHud() {
  loop("hud", 2, () => { const t = now(); for (const [i, p] of players().entries()) { const rt = data(p).rt; const fast = rt.trib || rt.med?.pulse || rt.lineOverride; if (!fast && (t / 2 + i) % 3) continue; const s = line(p); if (!s && !rt.hudText) continue; if (s === rt.hudText && t - (rt.hudAt ?? -99) < 30) continue; rt.hudText = s; rt.hudAt = t; try { p.onScreenDisplay.setActionBar(s || " "); } catch { /* gone */ } } });
}
void bar; void DIR8; void powerOf;
