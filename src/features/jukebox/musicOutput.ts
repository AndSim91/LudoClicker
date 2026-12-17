import { useState } from "react";
import { STORAGE_KEYS } from "../../shared/storageKeys";

function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function store(key: string, value: string | number | boolean) {
  try { localStorage.setItem(key, String(value)); } catch { /* Resta valido per la sessione. */ }
}

export function applyVolume(audio: HTMLAudioElement, volume: number) {
  audio.muted = volume === 0;
  audio.volume = volume / 100;
}

export function useMusicOutput(darkMode: boolean) {
  const [level, setLevel] = useState(() => {
    const old = read(STORAGE_KEYS.creditsVolume);
    return old && /^\d+$/.test(old) && Number(old) <= 100 ? Number(old) : 40;
  });
  const [muted, setMuted] = useState(() => read(STORAGE_KEYS.musicMuted) === "true");
  const [quietOutlook, setQuiet] = useState(() => read(STORAGE_KEYS.quietOutlook) !== "false");
  const [override, setOverride] = useState(false);
  const [theme, setTheme] = useState(darkMode);
  if (theme !== darkMode) {
    setTheme(darkMode);
    setOverride(false);
  }
  const quiet = !darkMode && quietOutlook && !override;
  const volume = muted || quiet ? 0 : level;

  function changeVolume(value: number) {
    setLevel(value);
    store(STORAGE_KEYS.creditsVolume, value);
    setMuted(false);
    store(STORAGE_KEYS.musicMuted, false);
    if (!darkMode) setOverride(true);
  }

  function toggleMute() {
    if (!volume) changeVolume(level || 40);
    else {
      setMuted(true);
      store(STORAGE_KEYS.musicMuted, true);
    }
  }

  function changeQuietOutlook(value: boolean) {
    setQuiet(value);
    setOverride(false);
    store(STORAGE_KEYS.quietOutlook, value);
  }

  return { volume, changeVolume, toggleMute, quietOutlook, changeQuietOutlook };
}
