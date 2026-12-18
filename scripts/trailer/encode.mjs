import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { pipeline } from "node:stream/promises";
import { join } from "node:path";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { artwork, clip, song } from "./assets.mjs";
import { useArtwork } from "./video/lettering.mjs";
import { fps, plan, total } from "./timeline.mjs";
import { init, W, H } from "./video/draw.mjs";
import { render } from "./video/render.mjs";

const run = (...args) =>
  execFileSync(ffmpeg.path, ["-v", "error", "-nostdin", ...args], { windowsHide: true });
export function extractSport(dir) {
  // La sola ripresa reale è un segmento MJPEG di 125 fotogrammi, privo di audio.
  run(
    "-i",
    clip,
    "-an",
    "-c:v",
    "copy",
    "-frames:v",
    String(plan.find((s) => s.id === "live").frames),
    "-start_number",
    "0",
    join(dir, "live-%d.jpg"),
  );
}

export async function encode(dir, path, { faces, logo }) {
  await init(faces, logo);
  if (!faces.headline) useArtwork(JSON.parse(gunzipSync(readFileSync(artwork))));
  const args = [
    "-v",
    "error",
    "-nostdin",
    "-f",
    "rawvideo",
    "-pix_fmt",
    "rgba",
    "-s",
    W + "x" + H,
    "-r",
    String(fps),
    "-i",
    "pipe:0",
    "-ss",
    "14.55",
    "-t",
    String(total / fps),
    "-i",
    song,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-map_metadata",
    "-1",
    "-vf",
    "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,setsar=1,format=yuv420p",
    "-vcodec",
    "libx264",
    "-preset",
    "medium",
    "-profile:v",
    "high",
    "-level:v",
    "4.1",
    "-g",
    "50",
    "-crf",
    "16.5",
    "-maxrate",
    "18M",
    "-bufsize",
    "36M",
    "-threads",
    "6",
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-af",
    "aresample=48000,afade=t=in:st=0:d=0.035,afade=t=out:st=43.13:d=1.86:curve=qua",
    "-ac",
    "2",
    "-c:a",
    "aac",
    "-b:a",
    "256k",
    "-movflags",
    "+faststart",
    "-metadata",
    "title=LudoClicker | Trailer verticale",
    "-metadata",
    "artist=Ordine delle Onde",
    path,
  ];
  const encoder = spawn(ffmpeg.path, args, {
    stdio: ["pipe", "ignore", "inherit"],
    windowsHide: true,
  });
  async function* frames() {
    for (let f = 0; f < total; f++) yield (await render(dir, f)).data();
  }
  try {
    const [[code]] = await Promise.all([once(encoder, "close"), pipeline(frames(), encoder.stdin)]);
    if (code !== 0) throw Error("FFmpeg non riuscito: " + code);
  } finally {
    if (encoder.exitCode === null) encoder.kill();
  }
  const check = run(
    "-xerror",
    "-i",
    path,
    "-map",
    "0:v:0",
    "-map",
    "0:a:0",
    "-progress",
    "pipe:1",
    "-f",
    "null",
    "-",
  ).toString();
  if (Number([...check.matchAll(/frame=(\d+)/g)].at(-1)?.[1]) !== total)
    throw Error("Esportazione incompleta");
}
