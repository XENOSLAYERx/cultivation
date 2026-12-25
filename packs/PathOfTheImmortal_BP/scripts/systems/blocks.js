// Custom block components, and one table of what each functional block does when used.
import { system } from "@minecraft/server";
import { guard, chance, V, later } from "../core/util.js";
import { particle, sound } from "../core/fx.js";
import { data } from "../core/store.js";
import { holdUse } from "./items.js";
import { bare, held, useHeld } from "../core/inv.js";
import { startMeditation, meditating, answer } from "./cultivation.js";
import { examine } from "./destiny.js";
import { say, tip } from "./progress.js";

/** block id (without namespace) -> (player, block) => void. Other systems add their own entries. */
export const useBlock = {
  meditation_cushion(p, b) { const why = startMeditation(p, p.isSneaking, { at: V.add(b.location, { x: 0.5, y: 0.2, z: 0.5 }) }); if (why) tip(p, "§7" + why, 3); },
  root_monolith(p, b) { examine(p, b.location); },
  incense_burner(p, b) { particle("incense", b.dimension, V.add(b.location, { x: 0.5, y: 0.8, z: 0.5 }), { color: "none", radius: 0.6 }); tip(p, "§7Sandalwood and patience. §b+0.15 spiritual density §7nearby."); },
  stone_lion(p, b) { sound("stone_grind", b.dimension, b.location, 0.4, 1.4); tip(p, "§7You are fairly sure it blinked."); },
};
const onInteract = guard("block use", (ev) => {
  const p = ev.player, b = ev.block; if (!p || !b) return; const id = bare(b.typeId); const rt = data(p).rt; if (rt.blockAt && system.currentTick - rt.blockAt < 5) return; rt.blockAt = system.currentTick; holdUse(p); if (meditating(p)) { answer(p); return; } const fn = useBlock[id]; if (fn) fn(p, b);
});
export function registerComponents() {
  system.beforeEvents.startup.subscribe((ev) => {
    const r = ev.blockComponentRegistry; r.registerCustomComponent("poti:use", { onPlayerInteract: onInteract });
    r.registerCustomComponent("poti:herb", { onRandomTick: guard("herb growth", ({ block }) => { const g = block.permutation.getState("poti:growth"); if (g >= 2) return; const soil = block.below()?.typeId; if (chance(soil === "poti:spirit_soil" ? 0.5 : 0.18)) block.setPermutation(block.permutation.withState("poti:growth", g + 1)); }) });
    r.registerCustomComponent("poti:burner", { onTick: guard("incense", ({ block, dimension }) => particle("incense", dimension, V.add(block.location, { x: 0.5, y: 0.75, z: 0.5 }), { color: "none", radius: 0.5 })) });
  });
}
void held; void useHeld; void say; void later;
