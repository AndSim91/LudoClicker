import { useState } from "react";
import { STORAGE_KEYS } from "../../shared/storageKeys";
import typography from "../../styles/typography.module.css";

export const COMPOSER_FONTS = [typography.bodyFamily, "Segoe UI", "Verdana", "Georgia"];
export const COMPOSER_SIZES = [16, 18, 20, 22];
const DEFAULT_FONT = { family: typography.bodyFamily, size: 18 };

function readFont(): typeof DEFAULT_FONT {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.composerFont);
    if (raw) {
      const { family: savedFamily, size } = JSON.parse(raw);
      const family = savedFamily === "Barlow" ? DEFAULT_FONT.family : savedFamily;
      if (COMPOSER_FONTS.includes(family) && COMPOSER_SIZES.includes(size)) return { family, size };
    }
  } catch {
    // Preferenza mancante o illeggibile.
  }
  return DEFAULT_FONT;
}

/** La tipografia segue il dispositivo, anche quando si importa un'altra partita. */
export function useComposerFont() {
  const [font, setFont] = useState(readFont);
  function changeFont(next: typeof DEFAULT_FONT) {
    setFont(next);
    try {
      localStorage.setItem(STORAGE_KEYS.composerFont, JSON.stringify(next));
    } catch {
      // Con lo spazio locale bloccato la scelta vale finché l'editor è aperto.
    }
  }
  const fontFamily = font.family === DEFAULT_FONT.family
    ? "var(--font-body)"
    : `"${font.family}", var(--font-body)`;
  return { font, changeFont, fontFamily };
}
