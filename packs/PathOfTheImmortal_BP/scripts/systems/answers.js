// One shared "answer" input: a tap, a jump or any item use. Works with touch, controller and keyboard alike.
import { world, InputButton, ButtonState } from "@minecraft/server";
import { on, emit } from "../core/bus.js";
import { guard } from "../core/util.js";
const listeners = new Map();
/** Calls fn on every answer by this player until the returned function is called. */
export function onSwingAnswer(p, fn) { if (!listeners.has(p.id)) listeners.set(p.id, new Set()); const s = listeners.get(p.id); s.add(fn); return () => s.delete(fn); }
export const isListening = (p) => (listeners.get(p.id)?.size ?? 0) > 0;
export function startAnswers() { const fire = (p) => { for (const f of [...(listeners.get(p.id) ?? [])]) f(); }; on("swing", fire); on("useAnswer", fire); world.afterEvents.playerButtonInput.subscribe(guard("jump answer", (ev) => { if (ev.button === InputButton.Jump && ev.newButtonState === ButtonState.Pressed) { fire(ev.player); emit("jump", ev.player); } })); on("leave", (p) => listeners.delete(p.id)); }
