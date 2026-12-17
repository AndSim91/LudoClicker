import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { CREDITS_TRACK } from "../../content/musicCatalog";
import { useOptionalMusic } from "../jukebox/usePlayback";
import { applyVolume, useMusicOutput } from "../jukebox/musicOutput";
import { FINALE_DURATION_MS } from "./endingSequence";

type Phase = "salute" | "loading" | "playing" | "paused" | "silent";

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
  const music = useOptionalMusic();
  const darkMode = music?.darkMode ?? true;
  const pausedForOutlook = useRef(false);
  const standalone = useMusicOutput(true);
  const { volume, changeVolume, pauseOnOutlook } = music?.output ?? standalone;
  const jukebox = music?.player;
  useLayoutEffect(() => {
    if (track.current) applyVolume(track.current, volume);
  }, [volume]);

  function play() {
    pausedForOutlook.current = false;
    jukebox?.finishFade();
    const audio = track.current;
    if (!audio?.canPlayType("audio/mpeg")) {
      setPhase("silent");
      return;
    }
    // La prima riproduzione parte dal clic su «Avanti», anche sui browser mobili.
    applyVolume(audio, volume);
    setPhase("loading");
    if (!audio.src) audio.src = CREDITS_TRACK.src;
    void audio.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError" && audio.paused) return;
      setPhase("silent");
    });
  }

  const onModeChange = useEffectEvent(() => {
    if (pauseOnOutlook && (phase === "playing" || phase === "loading")) {
      pausedForOutlook.current = true;
      track.current?.pause();
    } else if (darkMode && pausedForOutlook.current && phase !== "silent") {
      play();
    }
  });
  useLayoutEffect(() => { onModeChange(); }, [darkMode, pauseOnOutlook]);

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

  useLayoutEffect(() => {
    const audio = track.current;
    jukebox?.suspend();
    return () => {
      if (audio?.src) audio.pause();
      jukebox?.resume();
    };
  }, [jukebox]);

  // Il lettore resta montato attraverso il saluto e i titoli.
  const player = {
    ref: track,
    onPlaying: () => setPhase("playing"),
    onWaiting: () => setPhase("loading"),
    onPause: () => {
      // Un'interruzione del sistema può fermare la musica anche senza buffering.
      if (!track.current?.ended && (phase === "playing" || phase === "loading")) setPhase("paused");
    },
    onEnded: repeatMusic,
    onError: () => setPhase("silent"),
  };
  return { scene, phase, finished, player, play, volume, changeVolume };
}
