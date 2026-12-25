// Travelling together: parties, shared rewards, gifts and trade. Every player's save stays their own.
import { ItemStack } from "@minecraft/server";
import { data } from "../core/store.js";
import { emit, on } from "../core/bus.js";
import { players, V, now, ok, loop, hpOf } from "../core/util.js";
import { soundTo } from "../core/fx.js";
import { bag, giveStack, purse, pay, giveStones } from "../core/inv.js";
import { setPartyCheck } from "./combat.js";
import { setFriends } from "./techniques.js";
import { onShare } from "./loot.js";
import { setPartyOf } from "./bosses.js";
import { say } from "./progress.js";
import { onTracker, beads } from "../ui/hud.js";

export const PARTY_MAX = 4; const parties = new Map(); /** player id -> Set of ids (shared object) */ const invites = new Map();
const byId = (id) => players().find((p) => p.id === id);
export const partyIds = (p) => parties.get(p.id) ?? new Set([p.id]);
export const party = (p) => [...partyIds(p)].map(byId).filter(Boolean);
export const sameParty = (a, b) => a === b || (parties.get(a)?.has(b) ?? false);
export const invitation = (p) => { const i = invites.get(p.id); return i && i.until > now() ? i : undefined; };
export function invite(a, b) { if (partyIds(a).size >= PARTY_MAX) return "Your party is full."; if (parties.has(b.id)) return `${b.name} already walks with others.`; invites.set(b.id, { from: a.id, name: a.name, until: now() + 1200 }); say(b, `§b${a.name} asks you to travel together. §7Codex > Fellow Cultivators.`); soundTo(b, "quest_new", 0.7); return ""; }
export function join(p) { const i = invitation(p), a = i && byId(i.from); invites.delete(p.id); if (!a) return "The invitation has faded."; let s = parties.get(a.id); if (!s) { s = new Set([a.id]); parties.set(a.id, s); } if (s.size >= PARTY_MAX) return "That party is full."; s.add(p.id); parties.set(p.id, s); for (const q of party(p)) { say(q, `§b${p.name} joins the party.`); soundTo(q, "light_chime", 0.7); } emit("party", p); return ""; }
export function leaveParty(p) { const s = parties.get(p.id); if (!s) return; for (const q of party(p)) say(q, `§7${p.name} leaves the party.`); s.delete(p.id); parties.delete(p.id); if (s.size === 1) parties.delete([...s][0]); }

// ---------------------------------------------------------------- trade: both sides place an offer, both must confirm the same pair of offers
const trades = new Map();
export const tradeOf = (p) => trades.get(p.id);
export function askTrade(a, b) { if (trades.has(a.id) || trades.has(b.id)) return "Somebody is already bargaining."; if (V.dist(a.location, b.location) > 12 || a.dimension.id !== b.dimension.id) return "Stand closer to each other."; const T = { a: a.id, b: b.id, offer: { [a.id]: { items: [], stones: 0 }, [b.id]: { items: [], stones: 0 } }, yes: new Set(), open: false, until: now() + 2400 }; trades.set(a.id, T); trades.set(b.id, T); say(b, `§e${a.name} wishes to trade. §7Codex > Fellow Cultivators.`); soundTo(b, "coin", 0.8); return ""; }
export function closeTrade(p, why = "") { const T = trades.get(p.id); if (!T) return; for (const id of [T.a, T.b]) { trades.delete(id); const q = byId(id); if (q && why) say(q, `§7${why}`); } }
/** items: [{slot, typeId, amount, name}] taken from the trader's own bag. */
export function setOffer(p, offer) { const T = trades.get(p.id); if (!T) return; T.offer[p.id] = offer; T.yes.clear(); T.until = now() + 2400; const q = byId(T.a === p.id ? T.b : T.a); if (q) { say(q, `§e${p.name} changed the offer. §7Codex > Fellow Cultivators > Trade.`); soundTo(q, "coin", 0.6); } }
function valid(p, o) { const c = bag(p); return purse(p) >= o.stones && o.items.every((i) => { const s = c.getItem(i.slot); return s && s.typeId === i.typeId && s.amount >= i.amount && !s.lockMode?.startsWith?.("inv"); }); }
export function confirmTrade(p) {
  const T = trades.get(p.id); if (!T) return "The bargain is over."; const a = byId(T.a), b = byId(T.b); if (!a || !b) { closeTrade(p, "The other party has gone."); return ""; } T.yes.add(p.id); if (T.yes.size < 2) { say(p === a ? b : a, `§a${p.name} agrees to the trade. §7Confirm to finish it.`); return "wait"; } if (V.dist(a.location, b.location) > 16 || a.dimension.id !== b.dimension.id) { closeTrade(p, "You drifted apart. Nothing changed hands."); return ""; } const oa = T.offer[a.id], ob = T.offer[b.id]; if (!valid(a, oa) || !valid(b, ob)) { closeTrade(p, "Something on the table was no longer there. Nothing changed hands."); return ""; }
  const pull = (q, o) => o.items.map((i) => { const c = bag(q), s = c.getItem(i.slot); const out = s.clone(); out.amount = i.amount; if (s.amount > i.amount) { s.amount -= i.amount; c.setItem(i.slot, s); } else c.setItem(i.slot, undefined); return out; }); const ia = pull(a, oa), ib = pull(b, ob); if (oa.stones) pay(a, oa.stones); if (ob.stones) pay(b, ob.stones); for (const s of ia) giveStack(b, s); for (const s of ib) giveStack(a, s); if (oa.stones) giveStones(b, oa.stones); if (ob.stones) giveStones(a, ob.stones); closeTrade(p, ""); for (const q of [a, b]) { say(q, "§aThe trade is done. Nobody has been cheated, which is rarer than spirit stones."); soundTo(q, "coin", 0.9); emit("trade", q); } return "";
}
export function startSocial() {
  setPartyCheck((a, b) => sameParty(a.id, b.id)); setPartyOf(sameParty); setFriends((p, r) => party(p).filter((q) => ok(q) && q.dimension.id === p.dimension.id && V.dist(q.location, p.location) <= r)); onShare((p) => party(p).filter((q) => q.id !== p.id));
  on("leave", (p) => { leaveParty(p); closeTrade(p, "The other party has gone."); invites.delete(p.id); }); loop("trades", 200, () => { for (const T of new Set(trades.values())) if (T.until < now()) { const p = byId(T.a) ?? byId(T.b); if (p) closeTrade(p, "The bargain went cold."); else { trades.delete(T.a); trades.delete(T.b); } } });
  onTracker((p) => { const m = party(p).filter((q) => q.id !== p.id); if (!m.length || Math.floor(now() / 80) % 2) return undefined; return m.slice(0, 3).map((q) => { const h = hpOf(q); return `§b${q.name.slice(0, 8)} ${beads("hp", h.cur / h.max, 3)}`; }).join(" "); }, 5);
}
void ItemStack; void data;
