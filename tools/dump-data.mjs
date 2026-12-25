// Dumps the runtime data tables as JSON so the Python art generators read the same source of truth.
import fs from "node:fs"; import path from "node:path"; import url from "node:url";
const root = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "packs/PathOfTheImmortal_BP/scripts/data"); const out = {};
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) { const m = await import(url.pathToFileURL(path.join(dir, f))); for (const [k, v] of Object.entries(m)) if (typeof v !== "function") out[k] = v; }
fs.mkdirSync(path.join(root, "build"), { recursive: true }); fs.writeFileSync(path.join(root, "build/data.json"), JSON.stringify(out));
