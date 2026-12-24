import { usePhone } from "../../shared/usePhone";
import { useOutlookTheme } from "../../shared/useOutlookTheme";
import type { Ref } from "react";
import { getCollaboratorAssignmentLabel } from "../../content/collaboratorRoles";
import { MAIL_SENDER_ADDRESS } from "../../content/emailAddresses";
import { getEmailBuildLength } from "../../content/emailBuild";
import { EMAIL_PRESENTATION_LEVELS } from "../../content/emailPresentation";
import { getShortGoalProgress, getShortGoalReward } from "../../content/shortGoals";
import { FIRST_EVENT_TUTORIAL_SCENE_ID, isTutorialSceneFinished } from "../../game/tutorialProgress";
import { useGameSelector } from "../../game/GameStateContext";
import { getSendingEmails } from "../../game/runtimeIndexes";
import {
  selectActiveContact,
  hasAutomaticWriter,
  selectActiveEmail,
  selectRecentEmailsPerMinute,
} from "../../game/selectors";
import type { GameState } from "../../game/types";
import { getRarityClassName } from "../../shared/rarityPresentation";
import { Icon } from "../common/Icon";
import { WritingFlowMeter } from "./WritingFlowMeter";
import { CampaignEmailContent } from "./CampaignEmailContent";
import { LevelZeroProofreadText } from "./LevelZeroProofreadText";
import { PhoneWritingHint } from "./PhoneWritingHint";
import { PhoneDraftOffice } from "./PhoneDraftOffice";
import { PhoneWritingControl } from "./PhoneWritingControl";
import { usePhoneWriting } from "./usePhoneWriting";

/** Sopra questo ritmo la bozza smette di animarsi e mostra il conteggio. */
export const EMAIL_RUSH_PER_MINUTE = 30;

function draftGuidance(ready: boolean, paused: boolean, { writing, sector, automaticSending }: {
  writing: boolean;
  sector: string | null;
  automaticSending: boolean;
}) {
  if (ready) return "Email completa · premi Invia per spedirla";
  if (writing) {
    if (paused) return "Scrittura automatica in pausa · premi Riprendi";
    return sector === "Social" ? "Social scrive con te" : "Digitazione in corso… · la Redazione scrive con te";
  }
  const action = "Premi i tasti o tocca la bozza.";
  if (sector) return `${action} Per delegare, in Scuola assegna un collaboratore a ${sector}.`;
  return automaticSending ? `${action} L’invio parte a bozza completa.` : `${action} Quando hai finito, premi Invia.`;
}

function InvitationProgress({ state }: { state?: GameState }) {
  const phone = usePhone();
  const goal = useGameSelector(game => game.shortGoal, state);
  const remaining = useGameSelector((game) => {
    if (game.network.schoolCount || game.shortGoal.completedCount ||
        game.shortGoal.definitionId !== "send-emails" ||
        !isTutorialSceneFinished(game, "first-invitation") ||
        isTutorialSceneFinished(game, FIRST_EVENT_TUTORIAL_SCENE_ID)) return 0;
    return Math.max(0, game.shortGoal.target - getShortGoalProgress(game) - getSendingEmails(game.emails).length);
  }, state);
  if (!remaining) return null;
  return (
    <p className="invitation-progress" role="status">
      <Icon name="flag" />
      <span>{phone ? `Inviti · ${goal.target - remaining} di ${goal.target} · Premio ${getShortGoalReward(goal)} €`
        : remaining === 1 ? "Invia l'ultima email" : `Invia altre ${remaining} email`}</span>
    </p>
  );
}

export function Composer({
  state: stateOverride,
  isPaused = false,
  practice = false,
  bodyRef,
  onWrite,
  onSend,
  onAutomaticSendingChange,
}: {
  state?: GameState;
  isPaused?: boolean;
  practice?: boolean;
  bodyRef?: Ref<HTMLDivElement>;
  onWrite: () => void;
  onSend: () => void;
  onAutomaticSendingChange: (enabled: boolean) => void;
}) {
  const phone = usePhone();
  const outlook = useOutlookTheme();
  const illustrated = phone && !practice && !outlook;
  const selection = useGameSelector(
    (state) => {
      const writing = hasAutomaticWriter(state);
      return {
        email: selectActiveEmail(state),
        contact: selectActiveContact(state),
        writingPower: state.player.writingPower,
        inputs: state.statistics.inputs,
        automaticSending: state.automation.autoSendEmails,
        sending: getSendingEmails(state.emails).length > 0,
        writing,
        sector: state.unlocks.collaborators ? getCollaboratorAssignmentLabel("writing", state.unlocks.social) : null,
        rushRate: writing ? selectRecentEmailsPerMinute(state) : 0,
      };
    },
    stateOverride,
    (left, right) =>
      left.email === right.email &&
      left.contact === right.contact &&
      left.writingPower === right.writingPower &&
      left.inputs === right.inputs &&
      left.automaticSending === right.automaticSending &&
      left.sending === right.sending &&
      left.writing === right.writing &&
      left.sector === right.sector &&
      left.rushRate === right.rushRate,
  );
  const { email, contact } = selection;
  const buildLength = email ? getEmailBuildLength(email) : 0;
  const { handlers, effects } = usePhoneWriting(phone && email && contact ? {
    id: email.id, progress: email.revealedCharacters, length: buildLength, inputs: selection.inputs,
  } : null, onWrite);
  const office = illustrated && (
    <PhoneDraftOffice id={email?.id} progress={email ? email.revealedCharacters / Math.max(1, buildLength) : 0}
      sending={selection.sending} paused={isPaused} />
  );
  if (!email || !contact) {
    return (
      <main className="empty-composer">
        {office}
        <Icon name="mail" />
        <h1>Nessuna bozza disponibile</h1>
        <p>Hai utilizzato tutti i contatti disponibili. Le prossime fonti arrivano dalle attività esterne.</p>
      </main>
    );
  }
  const rush = !isPaused && email.status === "writing" && selection.rushRate >= EMAIL_RUSH_PER_MINUTE;
  const htmlPreview = email.presentationLevel >= 3 && !rush;
  const displayedRevealedCharacters = Math.floor(email.revealedCharacters);
  const displayedWritingPower = Math.round(selection.writingPower);
  const readyToSend = email.status === "readyToSend";
  const rarityClass = getRarityClassName(contact.rarity, Boolean(contact.secretLegendaryId));
  const progressPercent = Math.min(100, (email.revealedCharacters / Math.max(1, buildLength)) * 100);
  const bodyLabel = readyToSend
    ? "Corpo del messaggio. Email completata. Premi Invia per spedirla."
    : phone ? "Corpo del messaggio. Tocca per continuare a scrivere."
      : "Corpo del messaggio. Premi un tasto o fai clic per continuare a scrivere.";
  return (
    <main className={illustrated ? "composer phone-draft" : "composer"} data-email-status={email.status}
      {...(!readyToSend && handlers)}>
      {office}
      {!phone && <div className="composer-toolbar">
        <strong className="game-title">{htmlPreview ? "Anteprima mail" : "Messaggio"}</strong>
        {!rush && (
          <span className="composer-format">
            Liv. {email.presentationLevel} · {EMAIL_PRESENTATION_LEVELS[email.presentationLevel].label}
          </span>
        )}
        <button className="send-command" type="button" disabled={!readyToSend} onClick={onSend}><Icon name="send" /> Invia</button>
      </div>}
      <div
        className="mail-fields"
        data-tutorial-region="composer-header"
        data-tutorial-target="true"
      >
        <div><span>Da:</span><strong>{MAIL_SENDER_ADDRESS}</strong></div>
        <div className="draft-recipient">
          <span aria-hidden={illustrated}>{illustrated
            ? `${contact.firstName[0] ?? ""}${contact.lastName[0] ?? ""}` : "A:"}</span>
          <mark
            className={`rarity-address ${rarityClass}`}
            data-tutorial-region="composer-recipient"
            data-tutorial-target="true"
          >
            {illustrated ? <>
              <span className={`rarity-name ${rarityClass}`}>
                {contact.firstName} {contact.lastName}
              </span>
              <small>{contact.email}</small>
            </> : `${contact.firstName} ${contact.lastName}${practice ? "" : ` <${contact.email}>`}`}
          </mark>
        </div>
        <div><span>Oggetto:</span><strong>{email.presentationLevel === 0 ? <LevelZeroProofreadText text={email.subject} typos={email.typos?.subject} /> : email.subject}</strong></div>
        <InvitationProgress state={stateOverride} />
      </div>
      <div
        ref={bodyRef}
        className="mail-body"
        data-tutorial-region="composer-body"
        data-tutorial-target="true"
        role="button"
        tabIndex={0}
        aria-label={bodyLabel}
        onClick={(event) => {
          if (!phone || (!readyToSend && event.detail === 0)) onWrite();
        }}
      >
        {rush ? (
          <div className="composer-rush">
            <Icon name="send" />
            <span>{selection.sector === "Social" ? "Social sta scrivendo" : "La Redazione sta scrivendo"}</span>
            <strong>{selection.rushRate.toLocaleString("it-IT")} email/min</strong>
          </div>
        ) : (
          <CampaignEmailContent
            email={email}
            revealedCharacters={email.revealedCharacters}
            showCaret={email.status === "writing"}
            showHtmlEditor
            touch={phone}
          />
        )}
        {!phone && selection.sending && !rush ? <div className="sending-toast"><Icon name="send" /> Invio in corso…</div> : null}
      </div>
      {phone && (
        <div className="phone-writing-effects" ref={effects} aria-hidden="true">
          <span /><span /><span /><span /><span /><span />
        </div>
      )}
      {illustrated && (
        <PhoneWritingControl ready={readyToSend} count={displayedRevealedCharacters}
          length={buildLength} inputs={selection.inputs}
          sending={selection.sending && !selection.automaticSending && !displayedRevealedCharacters}
          onWrite={onWrite} onSend={onSend} />
      )}
      {phone && !illustrated && email.status === "writing" && !selection.writing && (
        <PhoneWritingHint key={email.id} progress={email.revealedCharacters} />
      )}
      <div className="composer-status">
        {/* Decorative: the exact count stays in the text on the right. */}
        {!illustrated && <span className="composer-progress" aria-hidden="true" style={{ width: `${progressPercent}%` }} />}
        <label className="composer-auto-send-toggle" title="Spedisce l’email appena la bozza è completa. La scrittura è separata.">
          <span>{phone ? "Invio auto" : "Invio automatico"}</span>
          <input
            type="checkbox"
            aria-label="Invio automatico"
            checked={selection.automaticSending}
            onChange={(event) => onAutomaticSendingChange(event.currentTarget.checked)}
          />
        </label>
        {!phone && <em>{draftGuidance(readyToSend, isPaused, selection)}</em>}
        <WritingFlowMeter state={stateOverride} />
        {!illustrated && (phone && readyToSend ? (
          <button type="button" className="phone-send" data-tutorial-region="composer-body" onClick={onSend}>
            <Icon name="send" /> Invia
          </button>
        ) : (
          <span className="composer-status-count">{displayedRevealedCharacters} / {buildLength}{!phone && ` caratteri · ${displayedWritingPower} per input`}</span>
        ))}
      </div>
    </main>
  );
}
