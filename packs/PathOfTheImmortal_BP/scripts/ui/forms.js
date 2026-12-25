// Thin, touch-friendly layer over the game's own forms. Big buttons, short pages, always a way back.
import { system } from "@minecraft/server";
import { ActionFormData, ModalFormData, FormCancelationReason, uiManager } from "@minecraft/server-ui";
import { data } from "../core/store.js";
import { ok, wait, report } from "../core/util.js";
import { soundTo } from "../core/fx.js";

/** Test hook: scripted players cannot press buttons, so tests answer menus here. fn(player, form) => index | values | undefined */
export const auto = { /** @type {any} */ answer: null };
async function open(p, form) { for (let i = 0; i < 40; i++) { if (!ok(p)) return null; const r = await form.show(p); if (r.canceled && r.cancelationReason === FormCancelationReason.UserBusy) { await wait(5); continue; } return r; } return null; }
/** Buttons are pale, so bright colour codes are swapped for darker cousins on them. */
const INK = { f: "r", 7: "8", e: "n", 6: "n", g: "n", p: "n", b: "3", s: "3", a: "2", q: "2", c: "4", d: "5", u: "5", 9: "1", h: "8", i: "8" }; const ink = (s) => String(s).replace(/§([0-9a-u])/g, (_, c) => "§" + (INK[c] ?? c));
export const itemIcon = (id) => "textures/items/poti/" + id.replace("poti:", "");
const live = (list) => list.filter((x) => x);
/**
 * One page of buttons. rows: { text, sub, icon, do } | { label } | { header } | "-" | falsy.
 * Resolves after the chosen button's action has finished; false when the page was closed.
 */
export async function menu(p, { title, body = "", rows = [], back = null, sound = "page" }) {
  const list = live(rows), acts = []; const f = new ActionFormData().title(title); if (body) f.body(body);
  for (const r of list) { if (r === "-") f.divider(); else if (r.label !== undefined) f.label(r.label); else if (r.header !== undefined) f.header(r.header); else { f.button(ink(r.sub ? `${r.text}\n§r§8${r.sub}` : r.text), r.icon ? (r.icon.includes("/") ? r.icon : "textures/ui/poti/icon/" + r.icon) : undefined); acts.push(r.do ?? (() => {})); } }
  if (back) { f.button("Back", "textures/ui/poti/icon/no"); acts.push(back); }
  if (sound) soundTo(p, sound, 0.35, 1.1); let sel; if (auto.answer) { sel = auto.answer(p, { title, body, rows: list.filter((r) => r !== "-" && r.text !== undefined).map((r) => r.text).concat(back ? ["Back"] : []) }); if (sel === undefined || sel < 0) return false; } else { const r = await open(p, f); if (!r || r.canceled || r.selection === undefined) return false; sel = r.selection; }
  if (!ok(p) || !acts[sel]) return false; try { await acts[sel](p); } catch (e) { report("menu " + title.replace(/§./g, ""), e); } return true;
}
export async function confirm(p, title, body, yes = "Yes", no = "No") { let v = false; await menu(p, { title, body, rows: [{ text: yes, icon: "ok", do: () => { v = true; } }, { text: no, icon: "no" }] }); return v; }
/** A page of inputs. fields: ["toggle"|"slider"|"dropdown"|"text"|"label", label, ...]. Resolves to the values (labels skipped) or null. */
export async function inputs(p, { title, fields, submit = "Confirm" }) {
  const f = new ModalFormData().title(title); const keep = []; fields.forEach((x, i) => { const [k, label, a, b, c, d] = x; if (k === "toggle") f.toggle(label, { defaultValue: !!a }); else if (k === "slider") f.slider(label, a, b, { defaultValue: c, valueStep: d ?? 1 }); else if (k === "dropdown") f.dropdown(label, a, { defaultValueIndex: b ?? 0 }); else if (k === "text") f.textField(label, a ?? "", { defaultValue: b ?? "" }); else f.label(label); if (k !== "label") keep.push(i); }); f.submitButton(submit); soundTo(p, "page", 0.35, 1.1);
  if (auto.answer) return auto.answer(p, { title, fields }) ?? null; const r = await open(p, f); if (!r || r.canceled || !r.formValues) return null; const v = r.formValues; return keep.map((i) => v[i]);
}
/** Text pages with a single way out. */
export const read = (p, title, body, back) => menu(p, { title, body, rows: back ? [] : [{ text: "Close", icon: "ok" }], back });
/** Opens a menu outside of the event that asked for it; one menu per player at a time. */
export function openSoon(p, fn) { const rt = data(p).rt; if (rt.menu) return; rt.menu = true; system.run(async () => { try { if (ok(p)) await fn(p); } catch (e) { report("menu", e); } finally { rt.menu = false; } }); }
export const closeAll = (p) => { try { uiManager.closeAllForms(p); } catch { /* none open */ } };
export const pages = (list, page, size = 8) => ({ rows: list.slice(page * size, page * size + size), last: Math.max(0, Math.ceil(list.length / size) - 1) });
