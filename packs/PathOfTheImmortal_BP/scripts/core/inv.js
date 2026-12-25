// Inventory helpers shared by every system that takes or gives items.
import { ItemStack, EquipmentSlot } from "@minecraft/server";
import { ITEM, itemName, WEAPON } from "../data/items.js";
import { later, ok, report } from "./util.js";

export const full = (id) => (id.includes(":") ? id : "poti:" + id);
export const bare = (id) => id.replace(/^poti:/, "");
export const bag = (p) => p.getComponent("minecraft:inventory").container;
export function count(p, id, test) { const c = bag(p), f = full(id); let n = 0; for (let i = 0; i < c.size; i++) { const s = c.getItem(i); if (s && s.typeId === f && (!test || test(s))) n += s.amount; } return n; }
/** Removes n items if the player has them all. */
export function take(p, id, n = 1) {
  if (n <= 0) return true; if (count(p, id) < n) return false; const c = bag(p), f = full(id);
  for (let i = 0; i < c.size && n > 0; i++) { const s = c.getItem(i); if (!s || s.typeId !== f) continue; const k = Math.min(n, s.amount); n -= k; if (s.amount > k) { s.amount -= k; c.setItem(i, s); } else c.setItem(i, undefined); }
  return true;
}
export function hasAll(p, need) { return Object.entries(need).every(([id, n]) => count(p, id) >= n); }
export function takeAll(p, need) { if (!hasAll(p, need)) return false; for (const [id, n] of Object.entries(need)) take(p, id, n); return true; }
/** Gives a stack; whatever does not fit drops at the player's feet. */
export function giveStack(p, stack) { const rest = bag(p).addItem(stack); if (rest) p.dimension.spawnItem(rest, p.location); }
export function give(p, id, n = 1) {
  const f = full(id); let stack; try { stack = new ItemStack(f, 1); } catch (e) { report("unknown item " + f, e); return; }
  const max = stack.maxAmount; if (["tool", "slip"].includes(ITEM[bare(id)]?.kind)) { stack.keepOnDeath = true; for (; n > 0; n--) giveStack(p, stack.clone()); return; } while (n > 0) { const k = Math.min(max, n); giveStack(p, max > 1 ? new ItemStack(f, k) : new ItemStack(f, 1)); n -= max > 1 ? k : 1; }
}
export const giveAll = (p, items) => { for (const [id, n] of Object.entries(items ?? {})) give(p, id, n); };
export const listText = (items) => Object.entries(items ?? {}).map(([id, n]) => `${n}x ${itemName(id)}`).join(", ");
export function needText(p, need) { return Object.entries(need).map(([id, n]) => { const h = count(p, id); return `${h >= n ? "§a" : "§c"}${itemName(id)} ${Math.min(h, 999)}/${n}§r`; }).join("\n"); }

// ---------------------------------------------------------------- spirit stones: the purse is every stone in the bag, change is given
/** @type {[string, number][]} */ const COINS = [["spirit_stone_supreme", 1000], ["spirit_stone_high", 100], ["spirit_stone_mid", 10], ["spirit_stone", 1]];
export const purse = (p) => COINS.reduce((s, [id, v]) => s + count(p, id) * v, 0);
export function giveStones(p, v) { v = Math.round(v); for (const [id, k] of COINS) { const n = Math.floor(v / k); if (n > 0) { give(p, id, n); v -= n * k; } } }
export function pay(p, v) {
  v = Math.round(v); if (purse(p) < v) return false; let left = v;
  for (const [id, k] of [...COINS].reverse()) { const n = Math.min(count(p, id), Math.ceil(left / k)); if (n > 0) { take(p, id, n); left -= n * k; } if (left <= 0) break; }
  if (left < 0) giveStones(p, -left); return true;
}
export const VALUES = { herb: [0, 2, 5, 12, 30, 60], core: { beast_core_minor: 8, beast_core_fine: 24, beast_core_grand: 90, beast_core_sovereign: 420 }, mat: [0, 3, 8, 20, 55, 160, 420] };
export function valueOf(id) {
  const it = ITEM[bare(id)]; if (!it) return 0; if (it.value) return it.value; if (it.kind === "core") return VALUES.core[it.id]; if (it.herb) return VALUES.herb[Math.min(5, it.rarity)];
  if (it.kind === "pill") return Math.round([0, 5, 14, 40, 110, 260, 800][it.rarity] * [1, 1.5, 2.2, 3.4][it.q]); if (it.kind === "weapon") return [0, 24, 70, 190, 520, 1500, 5000][it.rarity]; if (it.kind === "armor") return [0, 10, 40, 110, 300, 700, 2200][it.rarity];
  if (it.kind === "artifact") return [0, 0, 0, 260, 600, 1500, 6000][it.rarity]; if (it.kind === "manual") return [0, 20, 60, 180, 500, 1600, 5200][it.rarity]; if (it.kind === "talisman") return [0, 4, 8, 22][it.rarity]; if (it.kind === "destiny") return 900; return VALUES.mat[it.rarity] ?? 3;
}

// ---------------------------------------------------------------- hands
export const held = (p) => p.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand);
export const weaponOf = (p) => { const s = held(p); return s ? WEAPON[bare(s.typeId)] : undefined; };
export function useHeld(p, id, n = 1) {
  const eq = p.getComponent("minecraft:equippable"), s = eq.getEquipment(EquipmentSlot.Mainhand); if (s?.typeId === full(id) && s.amount >= n) { if (p.getGameMode() === "Creative") return true; if (s.amount > n) { s.amount -= n; eq.setEquipment(EquipmentSlot.Mainhand, s); } else eq.setEquipment(EquipmentSlot.Mainhand, undefined); return true; }
  return take(p, id, n);
}
export const refineOf = (s) => { try { return Number(s?.getDynamicProperty("poti:refine") ?? 0); } catch { return 0; } };
export function setRefine(s, n) { s.setDynamicProperty("poti:refine", n); const w = WEAPON[bare(s.typeId)]; s.setLore(n > 0 ? [`§6Refinement +${n} §7(${Math.round(n * 6)}% stronger)`] : []); if (w && n > 0) s.nameTag = `${n >= 9 ? "§6" : n >= 6 ? "§d" : "§b"}${w.name} +${n}`; return s; }
void later; void ok;
