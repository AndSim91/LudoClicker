import { useState } from "react";
import { LUDODEX_LEGENDARIES } from "../../content/ludowiki";
import { LIGHT_INFLATION_MOMENT } from "../../game/lightInflation";
import { FINALE_MOMENT, FOUNDATION_MOMENT, getEverEnrolledLegendaryIds } from "../../game/moments";
import type { GameState, MomentKey } from "../../game/types";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import {
  describeFoundation,
  describeGenericMoment,
  describeMoment,
  getFoundationSceneNumbers,
  type MomentContent,
} from "../moments/momentContent";
import { GALLERY_SCENES, scenePreviewName } from "./sceneGallery";
import { previewUrl } from "./previewUrl";

/** Foundation and Inflazione di Luce play every time, so they are never in `seen`. */
function isSceneUnlocked(state: GameState, key: MomentKey): boolean {
  if (key === "legendary") return getEverEnrolledLegendaryIds(state).length > 0;
  if (key === FOUNDATION_MOMENT) return state.network.schoolCount > 0;
  if (key === LIGHT_INFLATION_MOMENT) return state.lightInflation.increases > 0;
  return state.moments.seen.includes(key);
}

type Choice = { value: string; label: string };

function getChoices(state: GameState, key: MomentKey): Choice[] {
  if (key === "legendary") {
    const ids = new Set<string>(getEverEnrolledLegendaryIds(state));
    return [
      { value: "", label: "Scena generica" },
      ...LUDODEX_LEGENDARIES.filter((legendary) => ids.has(legendary.id))
        .map((legendary) => ({ value: legendary.id, label: `${legendary.firstName} ${legendary.lastName}` })),
    ];
  }
  if (key === FOUNDATION_MOMENT) {
    return [
      { value: "", label: "Scena generica" },
      ...getFoundationSceneNumbers(state).map((number) => ({ value: String(number), label: `Sede n° ${number}` })),
    ];
  }
  return [];
}

function describeScene(state: GameState, key: MomentKey, choice: string): MomentContent {
  if (!choice) return describeGenericMoment(state, key);
  return key === "legendary" ? describeMoment(state, `legendary:${choice}`) : describeFoundation(state, Number(choice));
}

function SceneCard({ state, sceneKey, showPreview, onReplay }: {
  state: GameState;
  sceneKey: MomentKey;
  showPreview: boolean;
  onReplay?: (content: MomentContent) => void;
}) {
  const [choice, setChoice] = useState("");
  const content = describeScene(state, sceneKey, choice);
  const choices = getChoices(state, sceneKey);
  const selectId = `scene-choice-${sceneKey.replace(/\W/g, "-")}`;
  return (
    <article className="scene-card">
      {showPreview && (
        <div className="scene-art" aria-hidden="true">
          <img src={previewUrl(scenePreviewName(content))} alt="" loading="lazy" decoding="async" />
          {onReplay && <span className="scene-play">▶</span>}
        </div>
      )}
      <div className="scene-copy">
        <small>{content.kicker}</small>
        <strong>{content.title}</strong>
        {choices.length > 1 ? (
          <>
            <label className="sr-only" htmlFor={selectId}>Dati da mostrare</label>
            <select id={selectId} value={choice} onChange={(event) => setChoice(event.target.value)}>
              {choices.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </>
        ) : null}
        <button
          type="button"
          className="scene-replay"
          aria-label={`Rivedi · ${content.title}`}
          onClick={() => onReplay?.(describeScene(state, sceneKey, choice))}
          disabled={!onReplay}
        >
          ▶ Rivedi
        </button>
      </div>
    </article>
  );
}

export function ScenesSection({ state, onReplay }: { state: GameState; onReplay?: (content: MomentContent) => void }) {
  const outlook = useOutlookTheme();
  const [onlySeen, setOnlySeen] = useState(false);
  // I vecchi salvataggi con il finale di Eldorado non devono svelare i nomi segreti.
  const scenes = GALLERY_SCENES.filter((key) => key !== FINALE_MOMENT || state.finale?.cthulhu?.wins);
  const seen = new Set(scenes.filter((key) => isSceneUnlocked(state, key)));
  const unlocked = seen.size;
  return (
    <section className="scenes-section" aria-labelledby="scenes-title">
      <header className="scenes-summary">
        <strong id="scenes-title">{unlocked === 1 ? "1 scena vista" : `${unlocked} scene viste`}</strong>
        <small>{unlocked < scenes.length ? "Le altre si scoprono giocando." : "Le hai viste tutte."}</small>
        <label>
          <input type="checkbox" checked={onlySeen} onChange={(event) => setOnlySeen(event.target.checked)} />
          Solo viste
        </label>
      </header>
      <div className="scenes-grid">
        {scenes.map((key) => seen.has(key) ? (
          <SceneCard key={key} state={state} sceneKey={key} showPreview={!outlook} onReplay={onReplay} />
        ) : onlySeen ? null : (
          <article key={key} className="scene-card is-locked" aria-label="Scena da scoprire">
            <div className="scene-art" aria-hidden="true"><span>???</span></div>
            <div className="scene-copy"><small>Da scoprire</small><strong>???</strong></div>
          </article>
        ))}
      </div>
    </section>
  );
}
