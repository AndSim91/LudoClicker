import { watch } from "node:fs";
import { join } from "node:path";
import { automatic } from "./auto.mjs";

const root = process.cwd();
const job = automatic(root);
for (const dir of ["src", "public", "scripts/trailer"]) {
  watch(dir, { recursive: true }, (_, file) => job.change(join(dir, file || "index")));
}
console.log("[trailer] Osservo le scene e le risorse. Ctrl+C per uscire.");
