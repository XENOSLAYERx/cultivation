import { world, system } from "@minecraft/server";
system.beforeEvents.startup.subscribe((ev) => { const r = ev.blockComponentRegistry; r.registerCustomComponent("poti:use", { onPlayerInteract() {} }); r.registerCustomComponent("poti:herb", { onRandomTick() {} }); r.registerCustomComponent("poti:burner", { onTick() {} }); });
