import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { game, output } from "./trailer/assets.mjs";

// Durante la pubblicazione si prepara il materiale una volta sola. Nel browser
// l'Admin monta le due tracce senza ricomprimerle o avviare funzioni sul server.
const render = process.env.VERCEL === "1" || process.argv.includes("--render");
if (render) {
  execFileSync(process.execPath, ["scripts/trailer/index.mjs", "--if-changed"], {
    cwd: game,
    env: { ...process.env, NODE_ENV: "production", TRAILER_PORTABLE: "1" },
    stdio: "inherit",
  });
}
if (existsSync(output)) {
  const dir = join(game, "dist/trailer");
  mkdirSync(dir, { recursive: true });
  const track = (type, ext) => {
    const file = join(dir, "temp." + ext);
    execFileSync(ffmpeg.path, [
      "-v",
      "error",
      "-nostdin",
      "-y",
      "-i",
      output,
      "-map",
      "0:" + type + ":0",
      "-c",
      "copy",
      "-movflags",
      "+faststart",
      file,
    ]);
    const data = readFileSync(file);
    const hash = createHash("sha256").update(data).digest("hex");
    const name = hash.slice(0, 20) + "." + ext;
    renameSync(file, join(dir, name));
    return { name, bytes: data.length };
  };
  const tracks = { video: track("v", "mp4"), audio: track("a", "m4a") };
  writeFileSync(join(dir, "tracks.json"), JSON.stringify(tracks));
  console.log("[trailer] Video e musica pronti per Admin");
}
