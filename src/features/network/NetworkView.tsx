import { useEffect, useRef, useState } from "react";
import { ChevronRight, Star } from "lucide-react";
import { Icon } from "../../components/common/Icon";
import { useGameStateSlices } from "../../game/GameStateContext";
import { isOrdineCompletoUnlocked } from "../../game/finale";
import { canFoundSchool, hasPrestigeTitle } from "../../game/progression";
import { getPrestigeReputationPreview, type ReputationSpending } from "../../game/reputation";
import type { GameState, SchoolFoundationDetails } from "../../game/types";
import { formatStat } from "../../shared/formatters";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { CareerProgress } from "./CareerProgress";
import { FoundationDialog } from "./FoundationDialog";
import { NetworkDecision } from "./NetworkDecision";
import { NetworkDetails } from "./NetworkDetails";
import { NetworkMap } from "./NetworkMap";

const ordinals = ["seconda", "terza", "quarta", "quinta", "sesta", "settima", "ottava", "nona", "decima", "undicesima"];

function introduction(state: GameState, titled: boolean, ready: boolean) {
  if (!titled) return "Vinci l’Accademico con questa scuola per aprire un’altra sede.";
  if (!ready) return "Completa la prova del Leggendario in corso prima di aprire un’altra sede.";
  const ordinal = ordinals[state.network.schoolCount];
  const next = ordinal ? `${/^[aeiou]/.test(ordinal) ? "l’" : "la "}${ordinal} scuola` : "una nuova scuola";
  const title = state.tournaments.academyTitlesCurrentSchool ? "l’Accademico" : "il Nazionale";
  return `Hai vinto ${title} a ${state.school.city}. Ora puoi aprire ${next}.`;
}

export function NetworkView({
  state: stateOverride,
  darkMode = true,
  tutorialDetails = false,
  onFoundSchool,
  onFoundationOpenChange,
  onOpenCthulhu,
}: {
  state?: GameState;
  darkMode?: boolean;
  tutorialDetails?: boolean;
  onFoundSchool: (details: SchoolFoundationDetails, spending: ReputationSpending) => void;
  onFoundationOpenChange?: (open: boolean) => void;
  onOpenCthulhu?: () => void;
}) {
  const state = useGameStateSlices(
    ["network", "school", "tournaments", "contacts", "collaborators", "upgrades", "legendaryCollaborators", "achievements", "secretUpgradeDiscoveries", "finale"],
    stateOverride,
  );
  const [founding, setFounding] = useState(false);
  const [careerOpen, setCareerOpen] = useState(() => !state.finale?.cthulhu?.wins && isOrdineCompletoUnlocked(state));
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedSchool, selectSchool] = useState<number>();
  const trigger = useRef<HTMLButtonElement>(null);
  const prepare = () => {
    setCareerOpen(false);
    selectSchool(undefined);
    setFounding(true);
  };
  const close = () => {
    setFounding(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  usePhoneBack(founding, close);
  useEffect(() => {
    onFoundationOpenChange?.(founding);
    return () => onFoundationOpenChange?.(false);
  }, [founding, onFoundationOpenChange]);

  const titled = hasPrestigeTitle(state);
  const ready = canFoundSchool(state);
  const preview = getPrestigeReputationPreview(state);
  const network = state.network;
  const showingDetails = detailsOpen || tutorialDetails;
  const dialog = founding && (
    <FoundationDialog
      inline={darkMode}
      state={state}
      preview={preview}
      ready={ready}
      onCancel={close}
      onConfirm={(details, spending) => {
        setFounding(false);
        onFoundSchool(details, spending);
      }}
    />
  );

  return (
    <main className={`overview-view network-view${darkMode ? " network-onde" : ""}`}>
      <header>
        <Icon name="network" />
        <div>
          <h1>Network delle Onde</h1>
          <p>{darkMode ? introduction(state, titled, ready) : network.schoolCount === 0
            ? "Una sede, per ora. Ogni fondazione rafforza le scuole successive."
            : `${formatStat(network.schoolCount + 1)} sedi, una sola Reputazione.`}</p>
        </div>
        {darkMode ? (
          <button type="button" className="network-link network-stars" aria-expanded={careerOpen} aria-controls={careerOpen ? "network-career" : undefined} onClick={() => setCareerOpen(!careerOpen)}>
            <Star size={21} aria-hidden /> Costellazione <ChevronRight size={16} aria-hidden />
          </button>
        ) : (
          <div className="network-reputation">
            <b>{formatStat(network.reputation)}</b>
            <small>Reputazione non spesa</small>
          </div>
        )}
      </header>

      {darkMode && careerOpen && <CareerProgress state={state} onOpenCthulhu={onOpenCthulhu} showSymbol />}
      <NetworkMap
        key={network.schoolCount}
        darkMode={darkMode}
        selectedSchool={selectedSchool}
        onSelect={selectSchool}
        schools={network.schools}
        schoolCount={network.schoolCount}
        completed={state.finale?.completato}
        current={{ name: state.school.name, city: state.school.city, fame: state.school.fame }}
      />

      {darkMode ? (
        !founding && (
          <>
            <NetworkDecision state={state} preview={preview} ready={ready} titled={titled}
              trigger={trigger} onPrepare={prepare}
              detailsOpen={showingDetails} toggleDetails={() => setDetailsOpen(!detailsOpen)} />
            {showingDetails && <NetworkDetails state={state} preview={preview} />}
          </>
        )
      ) : (
        <>
          <CareerProgress state={state} onOpenCthulhu={onOpenCthulhu} />
          <NetworkDetails state={state} preview={preview} outlookAction={
            <>
              <button type="button" className="network-found" data-tutorial-region="network-found" ref={trigger} disabled={!ready} onClick={() => setFounding(true)}>
                Fonda una nuova scuola…
              </button>
              {titled && !ready && <small className="network-note">Completa prima la prova del Leggendario in corso.</small>}
            </>
          } />
        </>
      )}
      {dialog}
    </main>
  );
}
