import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motionReduced } from "../../shared/motion";
import { Icon, type IconName } from "../../components/common/Icon";
import { GAME_CONFIG } from "../../game/config";
import type { GameState, MomentKey } from "../../game/types";
import { ChroniclesArt } from "./chronicles/ChroniclesArt";
import { CouncilArt } from "./council/CouncilArt";
import { FinaleScene } from "./FinaleScene";
import { CthulhuBattle } from "../tournaments/CthulhuBattle";
import { FoundationArt } from "./foundation/FoundationArt";
import { foundationDuration } from "./foundation/sequence";
import { GadgetArt } from "./GadgetArt";
import { LegendaryArt } from "./LegendaryArt";
import { NationalArt } from "./national/NationalArt";
import { ChampionsArt } from "./champions/ChampionsArt";
import { ReptileArt } from "./reptile/ReptileArt";
import { SocialArt } from "./SocialArt";
import { SuperbaArt } from "./superba/SuperbaArt";
import { SUPERBA_EDITIONS } from "../../content/superbaEditions";
import { TAPPA_ONE_DURATION_MS, TappaOneArt } from "./TappaOneArt";
import { describeMoment, MOMENT_DURATION_MS, type MomentContent } from "./momentContent";

export { MOMENT_DURATION_MS };

export { FINALE_DURATION_MS } from "./endingSequence";

type TimedContent = Exclude<MomentContent, { kind: "finale" }>;

const OUTLOOK_ICONS: Record<TimedContent["kind"], IconName> = {
  council: "people",
  legendary: "spark",
  victory: "trophy",
  foundation: "flag",
  inflation: "coin",
  superba: "trophy",
  chronicles: "key",
  social: "megaphone",
  gadget: "gift",
  tappa: "trophy",
  cthulhu: "trophy",
};

/** Lama di Luce letterhead: three crossed blades, green, white and red. */
const DECREE_BLADES = [["is-green", -32], ["is-red", 32], ["is-white", 0]] as const;
const SPORT_SWORD_LABEL = "Spada per combattimento sportivo";

/* Modalità Onde art; the Outlook skin hides it and keeps the sober card. */
function MomentArt({ content, finished }: { content: TimedContent; finished: boolean }) {
  if (content.kind === "cthulhu") return <CthulhuBattle victory={content.battle.won} />;
  if (content.kind === "council") return <CouncilArt content={content} finished={finished} />;
  if (content.kind === "legendary") return <LegendaryArt content={content} finished={finished} />;
  if (content.kind === "inflation") {
    return (
      <div className="moment-art moment-decree" aria-hidden="true">
        <div className="moment-decree-sheet">
          <span className="moment-decree-logo">
            <svg viewBox="0 0 80 80">
              {DECREE_BLADES.map(([color, angle]) => (
                <g key={color} className={color} transform={`rotate(${angle} 40 46)`}>
                  <rect className="moment-decree-blade" x="37" y="5" width="6" height="41" rx="3" />
                  <rect className="moment-decree-guard" x="32" y="46" width="16" height="3.5" rx="1.5" />
                  <rect className="moment-decree-grip" x="37.5" y="49.5" width="5" height="15" rx="1.5" />
                  <circle className="moment-decree-guard" cx="40" cy="66" r="2.6" />
                </g>
              ))}
            </svg>
            LAMA DI LUCE
          </span>
          <strong className="moment-decree-title">{content.title}</strong>
          <p className="moment-decree-body">{content.body}</p>
          <div className="moment-decree-price">
            <span>{SPORT_SWORD_LABEL}</span>
            <s>{content.oldPrice}</s>
            <b>{content.newPrice}</b>
          </div>
          <span className="moment-decree-stamp">{content.increase}</span>
        </div>
      </div>
    );
  }
  if (content.kind === "chronicles") return <ChroniclesArt finished={finished} />;
  if (content.kind === "social") return <SocialArt followers={content.followers} finished={finished} />;
  if (content.kind === "gadget") return <GadgetArt finished={finished} />;
  if (content.kind === "tappa") return <TappaOneArt still={motionReduced()} />;
  if (content.kind === "superba") return <SuperbaArt finished={finished} />;
  if (content.kind === "victory") {
    if (content.level === "national") return <NationalArt photo={content.photo} finished={finished} />;
    if (content.level === "champions") return <ChampionsArt finished={finished} />;
    if (content.level === "reptile") return <ReptileArt duo={content.duo} finished={finished} />;
    return (
      <svg className="moment-art" viewBox="0 0 400 340" aria-hidden="true">
        <g className="moment-rays">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <path key={angle} d="M200 80 L190 -130 L210 -130z" transform={`rotate(${angle} 200 80)`} />
          ))}
        </g>
        <g className="moment-blade is-left">
          <line className="moment-blade-glow" x1="120" y1="310" x2="120" y2="70" />
          <line className="moment-blade-core" x1="120" y1="310" x2="120" y2="70" />
        </g>
        <g className="moment-blade is-right">
          <line className="moment-blade-glow" x1="280" y1="310" x2="280" y2="70" />
          <line className="moment-blade-core" x1="280" y1="310" x2="280" y2="70" />
        </g>
        <circle className="moment-flash" cx="200" cy="196" r="34" />
        <g className="moment-trophy"><g transform="translate(0 -78)">
          <path d="M165 100 h70 v28 a35 35 0 0 1 -70 0z" />
          <path className="moment-trophy-handle" d="M165 108 h-18 a18 18 0 0 0 21 28 M235 108 h18 a18 18 0 0 1 -21 28" />
          <rect x="192" y="162" width="16" height="22" />
          <rect x="176" y="184" width="48" height="11" rx="2" />
        </g></g>
      </svg>
    );
  }
  return <FoundationArt content={content} finished={finished} />;
}

/**
 * Animated moments (4.2). Spectacular in Modalità Onde, an office notice in the
 * Outlook skin (the CSS decides); «Riduci animazioni» leaves them static.
 * While it plays only «Salta» (or Esc) closes it. At the end of the scene
 * the button reads «Chiudi» and any click closes it.
 * The finale (§ 17.7) follows its soundtrack instead of this timer.
 */
export function MomentLayer({
  state,
  momentKey,
  content: replayed,
  onDismiss,
}: {
  state: GameState;
  /** A queued moment, read from the state; or `content`, a scene replayed from the LudoWiki. */
  momentKey?: MomentKey;
  content?: MomentContent;
  onDismiss: () => void;
}) {
  const content = replayed ?? describeMoment(state, momentKey ?? "council");
  if (content.kind === "finale") {
    return <FinaleScene state={state} content={content} onDismiss={onDismiss} />;
  }
  return <TimedMoment content={content} onDismiss={onDismiss} />;
}

function TimedMoment({ content, onDismiss }: { content: TimedContent; onDismiss: () => void }) {
  const layer = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // Static scenes («Riduci animazioni») are finished from the start.
  const [finished, setFinished] = useState(motionReduced);

  // Dopo il rituale il Grande Antico è già emerso. Riparti dal sigillo
  // acceso, prima del ruggito, mantenendo la scena intera per i vecchi salvataggi.
  const offset = content.kind === "cthulhu" && content.battle.timings ? 2100 : 0;
  const duration = content.kind === "foundation" ? foundationDuration(content.number)
    : content.kind === "tappa" ? TAPPA_ONE_DURATION_MS : MOMENT_DURATION_MS - offset;
  useLayoutEffect(() => {
    if (!offset || !layer.current?.getAnimations) return;
    for (const animation of layer.current.getAnimations({ subtree: true })) animation.currentTime = offset;
  }, [offset]);

  useEffect(() => {
    buttonRef.current?.focus();
    const timer = window.setTimeout(() => setFinished(true), duration);
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onDismiss();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKey);
    };
  }, [onDismiss, content.kind, duration]);

  const secret = content.kind === "legendary" && content.secret;
  const victory = content.kind === "victory" && (content.level === "national" || content.level === "champions" || content.level === "reptile")
    ? ` is-${content.level}` : "";
  return (
    <div
      ref={layer}
      className={`moment-layer is-${content.kind}${secret ? " is-secret" : ""}${victory}${finished ? " is-finished" : ""}`}
      onClick={finished ? onDismiss : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="moment-title"
      aria-describedby={content.kind === "superba" ? "moment-body superba-fame" : "moment-body"}
    >
      <MomentArt content={content} finished={finished} />
      <div className="moment-card">
        <span className="moment-progress" aria-hidden="true">
          <span style={content.kind === "foundation" ? { animationDuration: `${duration}ms` } : undefined} />
        </span>
        <div className="moment-heading">
          <span className="moment-icon" aria-hidden="true">
            {content.kind === "superba"
              ? <img src={SUPERBA_EDITIONS[0].logo} alt="" />
              : <Icon name={OUTLOOK_ICONS[content.kind]} />}
          </span>
          <div>
            <small className="moment-kicker">{content.kicker}</small>
            {content.kind === "cthulhu" && <span className="abyss-call" aria-hidden="true">I sei dell’Ordine</span>}
            <h2 id="moment-title" className="moment-title">{content.title}</h2>
          </div>
        </div>
        <p id="moment-body" className="moment-body">{content.body}</p>
        {content.kind === "superba" && (
          <p className="superba-plaque" id="superba-fame">
            <small>Open · {content.city}</small>
            <strong>Torneo Reptile</strong>
            <span>{content.fameLabel}</span>
          </p>
        )}
        {content.kind === "inflation" ? (
          <p className="moment-price">
            <span>{SPORT_SWORD_LABEL}</span>
            <s>{content.oldPrice}</s> → <b>{content.newPrice} ({content.increase})</b>
          </p>
        ) : null}
        {content.kind === "chronicles" ? (
          <>
            <p className="moment-price"><span>Chiavi disponibili</span><b>0 → 1</b></p>
            <p className="moment-price"><span>Squadra</span><b>{GAME_CONFIG.chroniclesTeamSize} atleti</b></p>
            <p className="moment-price"><span>Dove</span><b>Tornei › Open</b></p>
          </>
        ) : null}
        {content.kind === "tappa" ? (
          // Outlook: the podium as bars (PO, approved 07/10); hidden in Modalità Onde.
          <div className="moment-podium-bars" aria-hidden="true">
            {([[2, "is-second"], [1, "is-first"], [3, "is-third"]] as const).map(([place, className]) => (
              <span key={place} className={className}><b>{place}</b></span>
            ))}
          </div>
        ) : null}
        {content.kind === "foundation" ? (
          <p className="moment-price">
            <span>Stelle del simbolo</span>
            <b>{content.tally}</b>
          </p>
        ) : null}
        {content.kind === "cthulhu" && (
          <div className="abyss-verdict">
            <b>{content.epilogue}</b>
            <span>{content.battle.team.join(" · ")}</span>
          </div>
        )}
        <div className="moment-actions">
          <button ref={buttonRef} type="button" className="moment-skip" onClick={(event) => { event.stopPropagation(); onDismiss(); }}>
            {finished ? "Chiudi" : <>Salta<span className="moment-skip-onde" aria-hidden="true"> ▸</span></>}
          </button>
        </div>
      </div>
    </div>
  );
}
