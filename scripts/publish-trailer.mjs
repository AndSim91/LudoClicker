import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { game, portableOutput } from "./trailer/assets.mjs";

// Solo npm run trailer:publish aggiorna le tracce. Vite le copia come file statici.
execFileSync(process.execPath, ["scripts/trailer/index.mjs", "--if-changed"], {
  cwd: game,
  env: { ...process.env, NODE_ENV: "production", TRAILER_PORTABLE: "1" },
  stdio: "inherit",
});

const dir = join(game, "public/trailer");
const temp = mkdtempSync(join(dirname(portableOutput), "tracks-"));

function track(type, ext) {
  const file = join(temp, "temp." + ext);
  execFileSync(ffmpeg.path, [
    "-v",
    "error",
    "-nostdin",
    "-i",
    portableOutput,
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
  renameSync(file, join(temp, name));
  return { name, bytes: data.length };
}

try {
  const tracks = { video: track("v", "mp4"), audio: track("a", "m4a") };
  writeFileSync(join(temp, "tracks.json"), JSON.stringify(tracks));
  mkdirSync(dir, { recursive: true });
  // Admin deve poter leggere la coppia precedente finché la nuova non è completa.
  const names = [tracks.video.name, tracks.audio.name];
  for (const name of [...names, "tracks.json"]) renameSync(join(temp, name), join(dir, name));
  for (const name of readdirSync(dir)) {
    if (/^[a-f0-9]{20}\.(mp4|m4a)$/.test(name) && !names.includes(name)) rmSync(join(dir, name));
  }
  console.log("[trailer] Tracce pronte. Includi public/trailer nel prossimo commit.");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
