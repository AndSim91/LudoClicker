import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { STORAGE_KEYS } from "../../shared/storageKeys";
import { FINALE_DURATION_MS } from "./endingSequence";

type Phase = "salute" | "loading" | "playing" | "paused" | "silent";
const DEFAULT_VOLUME = 40;

function readVolume() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.creditsVolume);
    if (saved && /^\d+$/.test(saved) && Number(saved) <= 100) return Number(saved);
  } catch { /* Il browser può bloccare la memoria locale. */ }
  return DEFAULT_VOLUME;
}

function applyVolume(audio: HTMLAudioElement, volume: number) {
  audio.muted = volume === 0;
  audio.volume = volume / 100;
}

// Le animazioni CSS procedono da sole tra due eventi del lettore. Riallinearle
// dopo buffering, salti o ritorno in scheda evita di ridisegnare React a ogni fotogramma.
function syncScene(scene: HTMLDivElement, audio: HTMLAudioElement, force: boolean) {
  if (!scene.getAnimations) return;
  const scale = Number.isFinite(audio.duration) && audio.duration > 0 ? FINALE_DURATION_MS / (audio.duration * 1000) : 1;
  const elapsed = audio.currentTime * 1000 * scale;
  const marker = scene.querySelector(".ending-farewell")?.getAnimations()[0];
  if (!force && (!marker || Math.abs(Number(marker.currentTime) - elapsed) < 100)) return;
  for (const animation of scene.getAnimations({ subtree: true })) {
    if (!("animationName" in animation) || typeof animation.animationName !== "string") continue;
    if (!animation.animationName.startsWith("ending-") && animation.animationName !== "moment-progress") continue;
    animation.playbackRate = scale * audio.playbackRate;
    animation.currentTime = elapsed;
  }
}

export function useFinaleMusic() {
  const scene = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLAudioElement>(null);
  const [phase, setPhase] = useState<Phase>("salute");
  const [finished, setFinished] = useState(false);
  const [volume, setVolume] = useState(readVolume);

  function changeVolume(value: number) {
    if (track.current) applyVolume(track.current, value);
    setVolume(value);
    try {
      localStorage.setItem(STORAGE_KEYS.creditsVolume, String(value));
    } catch { /* Il volume resta valido per questa riproduzione. */ }
  }

  function play() {
    const audio = track.current;
    if (!audio?.canPlayType("audio/mpeg")) {
      setPhase("silent");
      return;
    }
    // La prima riproduzione parte dal clic su «Avanti», anche sui browser mobili.
    applyVolume(audio, volume);
    setPhase("loading");
    if (!audio.src) audio.src = "/assets/audio/a-story-of-ludoclicker.mp3";
    void audio.play().catch(() => setPhase("silent"));
  }

  function repeatMusic() {
    const audio = track.current;
    if (!audio) return;
    // Il primo "ended" libera la scena dal tempo del brano. Da qui il lettore
    // ripete solo la musica, senza riavvolgere né i titoli né l'ingresso degli atleti.
    setFinished(true);
    audio.loop = true;
    audio.currentTime = 0;
    play();
  }

  useLayoutEffect(() => {
    const audio = track.current;
    const root = scene.current;
    if (!audio || !root) return;
    if (phase === "loading") {
      const timeout = window.setTimeout(() => setPhase("silent"), 10_000);
      return () => window.clearTimeout(timeout);
    }
    if (phase === "silent") {
      // Anche senza rete o se il browser rifiuta l'audio si può vedere il finale.
      if (audio.src) audio.pause();
      if (finished) return;
      const remaining = Math.max(0, FINALE_DURATION_MS - audio.currentTime * 1000);
      const timer = window.setTimeout(() => setFinished(true), remaining);
      return () => window.clearTimeout(timer);
    }
    if (phase !== "playing" || finished) return;
    const align = () => syncScene(root, audio, true);
    const check = () => syncScene(root, audio, false);
    align();
    audio.addEventListener("timeupdate", check);
    audio.addEventListener("seeked", align);
    audio.addEventListener("ratechange", align);
    return () => {
      audio.removeEventListener("timeupdate", check);
      audio.removeEventListener("seeked", align);
      audio.removeEventListener("ratechange", align);
    };
  }, [phase, finished]);

  useEffect(() => {
    const audio = track.current;
    return () => {
      if (audio?.src) audio.pause();
    };
  }, []);

  // Il lettore resta montato attraverso il saluto e i titoli.
  const player = {
    ref: track,
    onPlaying: () => setPhase("playing"),
    onWaiting: () => setPhase("loading"),
    onPause: () => {
      // Un'interruzione del sistema può fermare la musica anche senza buffering.
      if (!track.current?.ended && phase === "playing") setPhase("paused");
    },
    onEnded: repeatMusic,
    onError: () => setPhase("silent"),
  };
  return { scene, phase, finished, player, play, volume, changeVolume };
}
