import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, posix, relative } from "node:path";
import ts from "typescript";
import { isPreviewInput, manifest, previewPath } from "./scene-preview-auto.mjs";

export const digest = data => createHash("sha256").update(data).digest("hex").slice(0, 16);

// Segui gli import dell'anteprima anche quando una scena viene spostata.
// In public gli indirizzi possono essere costruiti dinamicamente.
export function previewFingerprint() {
  const files = new Map();
  function visit(file) {
    if (file === manifest || files.has(file)) return;
    const source = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
    files.set(file, digest(source));
    if (!/\.(tsx?|jsx?|css)$/.test(file)) return;
    const imports = file.endsWith(".css")
      ? [...source.matchAll(/@import\s+["']([^"']+)/g)].map(match => match[1])
      : ts.preProcessFile(source, true, true).importedFiles.map(item => item.fileName);
    for (const specifier of imports) {
      if (!specifier.startsWith(".")) continue;
      const base = posix.join(dirname(file), specifier.split("?")[0]);
      const path = [".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.tsx", ""]
        .map(ext => base + ext).find(existsSync);
      if (path) visit(path);
    }
  }
  for (const file of ["scripts/scene-previews.jsx", "scripts/scene-previews.mjs", "scripts/scene-preview-cache.mjs",
    "scripts/scene-preview-auto.mjs", "index.html", "package-lock.json"]) visit(file);
  for (const entry of readdirSync("public", { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = posix.join(relative(".", entry.parentPath).replaceAll("\\", "/"), entry.name);
    if (isPreviewInput(file)) {
      if (file.endsWith(".svg")) visit(file);
      else files.set(file, digest(readFileSync(file)));
    }
  }
  return digest(JSON.stringify([...files].sort()));
}

export function readPreviews() {
  if (!existsSync(manifest)) return { images: {} };
  return JSON.parse(readFileSync(manifest, "utf8"));
}

export function previewsCurrent(previous, fingerprint) {
  return previous.source === fingerprint && Object.keys(previous.images).length > 0 &&
    Object.entries(previous.images).every(([name, hash]) => {
      const file = previewPath(name);
      return existsSync(file) && digest(readFileSync(file)) === hash;
    });
}
