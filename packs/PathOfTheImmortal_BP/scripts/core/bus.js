// Tiny internal event bus. Systems announce what happened; quests, sects and the interface listen.
import { report } from "./util.js";
const map = new Map();
export function on(name, fn) { if (!map.has(name)) map.set(name, []); map.get(name).push(fn); }
export function emit(name, ...args) { for (const fn of map.get(name) ?? []) { try { fn(...args); } catch (e) { report("event " + name, e); } } }
