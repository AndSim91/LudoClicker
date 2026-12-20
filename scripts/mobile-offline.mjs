import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// A separate entry point keeps the default site outside the offline worker's scope.
export function mobileOfflinePlugin() {
  let publicDir;
  return {
    name: "ludoclicker-mobile-offline",
    apply: "build",
    enforce: "post",
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle(_, bundle) {
      const index = bundle["index.html"];
      if (!index || index.type !== "asset") return;
      const html = String(index.source).replace("</head>", [
        '<link rel="manifest" href="/mobile/game.webmanifest">',
        '<link rel="apple-touch-icon" href="/mobile/icon-192.png">',
        '</head>',
      ].join("\n"));
      const worker = readFileSync(new URL("./mobile-worker.js", import.meta.url), "utf8");
      const revision = createHash("sha256").update(worker).update(html);
      const urls = Object.keys(bundle).filter(file =>
        file.startsWith("assets/") && !/^assets\/(Admin|trailerMux)/.test(file) &&
        /\.(js|css|woff2?|otf|svg|webp|png|jpg)$/.test(file)
      );
      const assets = readdirSync(publicDir, { recursive: true })
        .map(name => name.replaceAll("\\", "/"))
        .filter(name => /^(assets|email-assets|form-assets|gadget-assets|mobile)\//.test(name) &&
          /\.(webmanifest|woff2?|otf|webp|png|svg|jpg)$/.test(name));
      for (const asset of assets.sort()) revision.update(readFileSync(join(publicDir, asset)));
      const files = ["/mobile/", ...[...new Set([...urls, ...assets])].sort().map(file => "/" + file)];
      const version = revision.update(JSON.stringify(files)).digest("hex").slice(0, 16);
      this.emitFile({ type: "asset", fileName: "mobile/index.html", source: html });
      this.emitFile({
        type: "asset",
        fileName: "mobile/worker.js",
        source: `const version = "${version}";\nconst files = ${JSON.stringify(files)};\n${worker}`,
      });
    },
  };
}
