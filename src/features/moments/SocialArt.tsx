import { useLayoutEffect, useRef } from "react";
import { Icon } from "../../components/common/Icon";
import { formatStat } from "../../shared/formatters";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import type { ShowFrame } from "../people/DemoBout";
import { EditorialScene } from "../people/editorial/EditorialScene";
import { ease, phase } from "../people/sceneMotion";
import { MOMENT_DURATION_MS } from "./momentContent";
import { useMomentTime } from "./useMomentTime";

// Il ciclo della Redazione dura 12 s. Fermiamoci sul duello pubblicato,
// prima che lo studio prepari il video successivo.
const LAST_POST_FRAME = 10.4;

export function SocialArt({ followers, finished }: { followers: number; finished: boolean }) {
  const hidden = useOutlookTheme();
  const draw = useRef<ShowFrame | null>(null);
  const t = useMomentTime(finished, hidden) * LAST_POST_FRAME / (MOMENT_DURATION_MS / 1000);
  useLayoutEffect(() => {
    if (!hidden) draw.current?.(t);
  }, [t, hidden]);
  if (hidden) return null;

  // Coordinate dell'ufficio (1200 × 316). Il montaggio cede il centro al telefono.
  const pan = ease(4.65, 7.8, t);
  const zoom = 1.77 - .26 * ease(.08, 3.8, t) + .07 * pan;
  const x = 600 - (453 + 232 * pan) * zoom;
  const y = 233 - 155 * zoom;
  const reveal = ease(7.38, 8.37, t);
  const progress = 1 - (1 - phase(7.58, 10.07, t)) ** 3;
  const total = formatStat(followers);
  // Mantieni la stessa larghezza durante il conteggio, anche oltre il milione.
  const fontSize = Math.min(87, 420 / total.length);
  return (
    <div className="moment-art moment-social" role="img" aria-label={`Primo post della scuola, ${total} follower`}>
      <div className="post-camera" style={{ transform: `translate(${x / 12}%, ${y / 3.16}%) scale(${zoom})` }}>
        <EditorialScene active={false} social frameRef={draw} />
      </div>
      <div className="post-shade" />
      <div className="post-harbor" style={{ opacity: ease(7.23, 8.17, t) }} />
      <div className="post-followers" style={{ opacity: reveal, transform: `translateY(${(1 - reveal) * 11}%)` }}>
        <Icon name="people" />
        <span className="social-count" style={{ fontSize: `calc(${fontSize} * var(--post-unit))` }}>
          {formatStat(Math.round(followers * progress))}
        </span>
        <span className="post-label">Follower</span>
      </div>
    </div>
  );
}
