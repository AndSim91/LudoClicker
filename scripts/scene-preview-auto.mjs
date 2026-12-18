import { spawn } from "node:child_process";
import { relative } from "node:path";

export const folder = "public/assets/scenes";
export const manifest = "src/features/ludowiki/scenePreviews.json";
const podium = "public/assets/ander-games/primo-podio.webp";
export const previewPath = name => name === "primo-podio" ? podium : `${folder}/${name}.webp`;

export function isPreviewInput(name) {
  const file = name.replaceAll("\\", "/");
  if (file === manifest || file === podium || file.startsWith(folder + "/") || /\.(test|spec)\./.test(file)) return false;
  return /^(src\/.*\.(tsx?|jsx?|css|json)|scripts\/scene-preview.*|public\/.*\.(webp|png|jpe?g|svg|avif|gif|woff2?)|index\.html|package-lock\.json)$/.test(file);
}

function refresh(root) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["scripts/scene-previews.mjs", "--if-changed"], {
      cwd: root, windowsHide: true, stdio: "inherit",
      env: { ...process.env, NODE_ENV: "development" },
    });
    child.once("error", reject);
    child.once("close", code => {
      if (code === 0) resolve();
      else reject(new Error(`[LudoWiki] Generazione miniature non completata (codice ${code})`));
    });
  });
}

export function scenePreviewPlugin() {
  return {
    name: "ludowiki-scene-previews",
    apply: config => !process.env.VITEST && config.server?.watch !== null,
    // Solo il manifesto finale deve avvisare Vite, non ogni singola immagine.
    config: () => ({ server: { watch: { ignored: [`**/${folder}/**`, `**/${podium}`] } } }),
    async configResolved(config) {
      if (config.command === "build") await refresh(config.root);
    },
    configureServer(server) {
      if (server.config.server.watch === null || server.config.isPreview) return;
      let timer, busy = false, pending = false, closed = false;
      function schedule() {
        if (closed) return;
        pending = true;
        clearTimeout(timer);
        if (!busy) timer = setTimeout(update, 1000);
      }
      async function update() {
        busy = true;
        pending = false;
        try {
          await refresh(server.config.root);
        } catch (error) {
          server.config.logger.error(error.message);
        } finally {
          busy = false;
          if (pending) schedule();
        }
      }
      function change(event, file) {
        if (["change", "add", "unlink"].includes(event) && isPreviewInput(relative(server.config.root, file))) schedule();
      }
      server.watcher.on("all", change);
      server.httpServer?.once("close", () => {
        closed = true;
        clearTimeout(timer);
        server.watcher.off("all", change);
      });
      schedule();
    },
  };
}
