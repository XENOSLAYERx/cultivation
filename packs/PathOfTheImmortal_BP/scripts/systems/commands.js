// Slash commands: two for every player, the rest for world owners who want to test or repair something.
import { system, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus } from "@minecraft/server";
import { data, touch, wipe, save } from "../core/store.js";
import { clamp, soon, ok, isPlayer } from "../core/util.js";
import { emit } from "../core/bus.js";
import { stats } from "../core/stats.js";
import { REALMS, MAX_REALM } from "../data/realms.js";
import { say, learnMethod } from "./progress.js";
import { openSoon } from "../ui/forms.js";
import { codex, rescue } from "../ui/codex.js";

const good = (message) => ({ status: CustomCommandStatus.Success, message }), bad = (message) => ({ status: CustomCommandStatus.Failure, message });
const self = (fn) => (origin) => { const p = origin.sourceEntity; if (!p || !isPlayer(p)) return bad("Only a player can use this."); soon(() => { if (ok(p)) fn(p); }, "command"); return good(""); };
const each = (fn) => (_origin, targets, ...args) => { const list = (targets ?? []).filter((e) => isPlayer(e)); if (!list.length) return bad("No player matches."); soon(() => { for (const p of list) if (ok(p)) fn(p, ...args); }, "command"); return good(`${list.length} player${list.length === 1 ? "" : "s"} changed.`); };

system.beforeEvents.startup.subscribe((ev) => {
  const R = ev.customCommandRegistry, any = { permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false }, op = { permissionLevel: CommandPermissionLevel.GameDirectors, cheatsRequired: true }; const who = { name: "player", type: CustomCommandParamType.PlayerSelector };
  R.registerCommand({ name: "poti:codex", description: "Open the Codex of the Path", ...any }, self((p) => openSoon(p, () => codex(p))));
  R.registerCommand({ name: "poti:home", description: "Return to safety when stuck (five minutes between uses)", ...any }, self((p) => rescue(p)));
  R.registerCommand({ name: "poti:realm", description: "Set a player's realm (0 to 13) and stage (1 to 9)", ...op, mandatoryParameters: [who, { name: "realm", type: CustomCommandParamType.Integer }], optionalParameters: [{ name: "stage", type: CustomCommandParamType.Integer }] }, each((p, r, s = 1) => { const c = data(p).core; c.r = clamp(r, 0, MAX_REALM); c.s = clamp(s, 1, REALMS[c.r].stages); c.cp = 0; c.examined = true; c.root ??= "fire"; if (!c.method) learnMethod(p, "breath_of_dawn"); touch(p, "core"); c.qi = stats(p).qiMax; say(p, `§7A quiet voice says: §f${REALMS[c.r].name}, stage ${c.s}§7.`); emit("realm", p, c.r); }));
  R.registerCommand({ name: "poti:insight", description: "Give a player insight", ...op, mandatoryParameters: [who, { name: "amount", type: CustomCommandParamType.Integer }] }, each((p, n) => { const c = data(p).core; c.insight = clamp(c.insight + n, 0, 99999); touch(p, "core"); }));
  R.registerCommand({ name: "poti:reset", description: "Erase one player's whole path and begin again", ...op, mandatoryParameters: [who, { name: "sure", type: CustomCommandParamType.Boolean }] }, each((p, sure) => { if (!sure) return; wipe(p); data(p); save(p); say(p, "§7The river closes over your name. You wake again, and nobody remembers but the water. §8(leave and rejoin the world to begin)"); }));
});
