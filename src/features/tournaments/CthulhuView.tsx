import { useEffect, useRef, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { CTHULHU, scoreTeam } from "../../game/cthulhu";
import { getSpendableEuros } from "../../game/debt";
import { useGameStateSlices } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";
import { CthulhuArt } from "./CthulhuArt";
import type { ApplyAppearance } from "../../game/athleteAppearance";
import { OpenTeamSelection } from "./OpenTeamSelection";
import { CthulhuStrength, Difference } from "./CthulhuStrength";
import { PierGate } from "./PierGate";
import "../../styles/cthulhu-pier.css";
import { CthulhuReport } from "./CthulhuReport";
import { previousTeam, waitingLabel } from "./cthulhuPresentation";
import { useCthulhuWait } from "./useCthulhuWait";
import { useOpenTeam, type OpenTeamDraft } from "./useOpenTeam";
import "../../styles/cthulhu-preparation.css";

function CthulhuBanner({ won }: { won?: boolean }) {
  return (
    <header className="abyss-hero">
      <CthulhuArt mode={won ? "submerged" : "idle"} />
      <div className="abyss-copy">
        <small className="abyss-kicker">R’lyeh · Torneo segreto</small>
        <h2 id="abyss-title">Cthulhu</h2>
        <p>
          {won
            ? "Le acque di R’lyeh tornano calme. Il sigillo dell’Ordine risplende sulle rovine."
            : "Schiera sei atleti. Vinci in Arena e in Stile per respingere il Grande Antico."}
        </p>
      </div>
      <dl className="abyss-rules">
        <div>
          <dt>
            <Icon name="coin" />
            Costo
          </dt>
          <dd>{CTHULHU.cost} €</dd>
        </div>
        <div>
          <dt>
            <Icon name="clock" />
            Tra due sfide
          </dt>
          <dd>{CTHULHU.months} mesi</dd>
        </div>
        <div>
          <dt>
            <Icon name="warning" />A rischio
          </dt>
          <dd>Tutte le spade</dd>
        </div>
      </dl>
    </header>
  );
}

export function CthulhuView({
  state: override,
  onApplyAppearance,
  onChallenge,
  selectedIds,
  onSelect,
}: OpenTeamDraft & {
  state?: GameState;
  onApplyAppearance?: ApplyAppearance;
  onChallenge?: (ids: string[]) => void;
}) {
  const state = useGameStateSlices(
    ["contacts", "collaborators", "appearancePurchases", "upgrades", "network", "school", "debt", "finale"],
    override,
  );
  const teamDraft = useOpenTeam(state, { selectedIds, onSelect }, CTHULHU.teamSize);
  const { athletes, team, activeIds } = teamDraft;
  const battle = state.finale?.cthulhu;
  const waiting = useCthulhuWait(state);
  // Una nuova sfida accettata apre il resoconto, una richiesta respinta lascia la formazione intatta.
  const [draftAfter, setDraftAfter] = useState(team.length ? battle?.attempts : undefined);
  const report = battle && draftAfter !== battle.attempts;
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = root.current;
    if (section)
      section.scrollIntoView?.({ block: section.clientHeight > window.innerHeight - 80 ? "start" : "nearest" });
  }, [report]);

  function prepare() {
    if (!battle) return;
    if (!team.length) onSelect(previousTeam(athletes, battle.last));
    setDraftAfter(battle.attempts);
  }

  const full = team.length === CTHULHU.teamSize;
  const [replaceId, setReplaceId] = useState<string>();
  const replacing = full ? team.find((person) => person.id === replaceId) : undefined;
  const before = replacing?.visible ? scoreTeam(team) : undefined;
  const canPay = getSpendableEuros(state) >= CTHULHU.cost;
  return (
    <section className={report ? "abyss" : "pier-lobby"} aria-labelledby="abyss-title" ref={root}>
      {report && <CthulhuBanner won={battle?.last.won} />}
      {battle && (
        <div className={report ? "abyss-history" : "abyss abyss-history"}>
          <div className="abyss-nav" role="group" aria-label="Sfide di Cthulhu">
            <button type="button" aria-pressed={report} onClick={() => setDraftAfter(undefined)}>
              <Icon name="book" />
              Ultima sfida
            </button>
            <button
              type="button"
              aria-pressed={!report}
              onClick={() => {
                if (report) prepare();
              }}
            >
              <Icon name="people" />
              {battle.last.won ? "Nuova sfida" : "Rivincita"}
            </button>
          </div>
          <span>
            Sfide <b>{battle.attempts}</b> · Vittorie <b>{battle.wins}</b>
          </span>
          {waiting > 0 && (
            <span>
              <Icon name="clock" />
              {waitingLabel(waiting)}
            </span>
          )}
        </div>
      )}
      {battle && report ? (
        <CthulhuReport last={battle.last} prepare={prepare} />
      ) : (
        <OpenTeamSelection
          tournament="cthulhu"
          teamSize={CTHULHU.teamSize}
          swap={
            full
              ? {
                  replacing,
                  select: setReplaceId,
                  compare:
                    before && replacing
                      ? (candidate, field) => {
                          if (!candidate.visible) return null;
                          const after = scoreTeam(team.map((person) => (person === replacing ? candidate : person)));
                          return <Difference value={after[field]} previous={before[field]} />;
                        }
                      : undefined,
                }
              : undefined
          }
          state={state}
          teamDraft={teamDraft}
          onSelect={onSelect}
          onApplyAppearance={onApplyAppearance}
          previous={battle ? previousTeam(athletes, battle.last) : []}
          header={(profiles) => (
            <header className="chronicles-banner">
              <PierGate team={profiles} />
              <div>
                <h2 id="abyss-title">Cthulhu</h2>
                <strong>R’lyeh · Torneo segreto</strong>
                <p>
                  Schiera sei atleti. Vinci in <b data-discipline="arena">Arena</b> e in{" "}
                  <b data-discipline="style">Stile</b> per respingere il Grande Antico.
                </p>
                <p id="pier-cost">
                  Costo {CTHULHU.cost} € · {CTHULHU.months} mesi tra due sfide
                </p>
                <p id="pier-risk">Se perdi, si rompono tutte le spade della scuola.</p>
              </div>
            </header>
          )}
          strength={
            <div className="pier-strength abyss">
              <CthulhuStrength team={team} complete={full} last={battle?.last} />
            </div>
          }
          launch={
            <button
              type="button"
              className="primary"
              aria-describedby="pier-cost pier-risk"
              disabled={!!replacing || !full || !canPay || !onChallenge || waiting > 0}
              onClick={() => onChallenge?.(activeIds)}
            >
              {replacing
                ? "Completa o annulla il cambio"
                : waiting > 0
                  ? waitingLabel(waiting)
                  : !canPay
                    ? `Servono ${CTHULHU.cost} € disponibili`
                    : `Sfida Cthulhu · ${CTHULHU.cost} €`}
            </button>
          }
        />
      )}
    </section>
  );
}
