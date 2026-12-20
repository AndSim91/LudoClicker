import { spawn } from "node:child_process";
import { relative, resolve } from "node:path";

// Una sola esportazione alla volta. Un salvataggio durante le riprese
// accoda una nuova verifica invece di avviare altre istanze di Chromium.
export function queueRenderer(run, delay = 3000) {
  let timer,
    active = false,
    pending = false,
    closed = false;
  function request() {
    if (closed) return;
    pending = true;
    clearTimeout(timer);
    if (!active) timer = setTimeout(start, delay);
  }
  async function start() {
    pending = false;
    active = true;
    try {
      if ((await run()) === 2) pending = true;
    } catch (error) {
      console.error("[trailer]", error.message);
    } finally {
      active = false;
      if (pending) request();
    }
  }
  return {
    request,
    close() {
      closed = true;
      clearTimeout(timer);
    },
  };
}

export function relevant(file) {
  const name = file.replaceAll("\\", "/");
  return (
    /^(src|public|scripts\/trailer)\//.test(name) &&
    !name.startsWith("public/trailer/") &&
    !/(?:\.test\.|\.spec\.|\.md$|\/__tests__\/)/.test(name)
  );
}

export function automatic(root) {
  const run = () =>
    new Promise((resolve, reject) => {
      const child = spawn(process.execPath, ["scripts/trailer/index.mjs", "--if-changed"], {
        cwd: root,
        // Anche quando il server è in sviluppo, gira la stessa regia dell'export manuale.
        env: { ...process.env, NODE_ENV: "production" },
        windowsHide: true,
        stdio: ["ignore", "inherit", "inherit"],
      });
      child.once("error", reject);
      child.once("close", resolve);
    });
  const queue = queueRenderer(run);
  queue.request();
  return {
    change(file) {
      if (relevant(relative(root, resolve(root, file)))) queue.request();
    },
    close: queue.close,
  };
}

export function trailerPlugin() {
  return {
    name: "ludoclicker-trailer",
    configureServer(server) {
      if (
        process.env.npm_lifecycle_event !== "dev" ||
        process.env.TRAILER_AUTO === "0" ||
        process.env.VITEST ||
        server.config.server.watch === null
      )
        return;
      const job = automatic(server.config.root);
      const onFile = (event, file) => {
        if (["add", "change", "unlink"].includes(event)) job.change(file);
      };
      server.watcher.on("all", onFile);
      server.httpServer?.once("close", () => {
        job.close();
        server.watcher.off("all", onFile);
      });
      server.config.logger.info("[trailer] Aggiornamento automatico attivo");
    },
  };
}
