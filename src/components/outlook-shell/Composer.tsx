import type { Ref } from "react";
import { MAIL_SENDER_ADDRESS } from "../../content/emailAddresses";
import { getEmailBuildLength } from "../../content/emailBuild";
import { EMAIL_PRESENTATION_LEVELS } from "../../content/emailPresentation";
import { getShortGoalProgress } from "../../content/shortGoals";
import { FIRST_EVENT_TUTORIAL_SCENE_ID, isTutorialSceneFinished } from "../../game/tutorialProgress";
import { useGameSelector } from "../../game/GameStateContext";
import { getSendingEmails } from "../../game/runtimeIndexes";
import {
  selectActiveContact,
  selectActiveEmail,
  selectRecentEmailsPerMinute,
} from "../../game/selectors";
import type { GameState } from "../../game/types";
import { getRarityClassName } from "../../shared/rarityPresentation";
import { Icon } from "../common/Icon";
import { WritingFlowMeter } from "./WritingFlowMeter";
import { CampaignEmailContent } from "./CampaignEmailContent";
import { LevelZeroProofreadText } from "./LevelZeroProofreadText";
import { COMPOSER_FONTS, COMPOSER_SIZES, useComposerFont } from "./useComposerFont";

/** Sopra questo ritmo la bozza smette di animarsi e mostra il conteggio. */
export const EMAIL_RUSH_PER_MINUTE = 30;

function InvitationProgress({ state }: { state?: GameState }) {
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
      <span>{remaining === 1 ? "Invia l'ultima email" : `Invia altre ${remaining} email`}</span>
    </p>
  );
}

export function Composer({
  state: stateOverride,
  bodyRef,
  onWrite,
  onSend,
  onAutomaticSendingChange,
}: {
  state?: GameState;
  bodyRef?: Ref<HTMLDivElement>;
  onWrite: () => void;
  onSend: () => void;
  onAutomaticSendingChange: (enabled: boolean) => void;
}) {
  const selection = useGameSelector(
    (state) => ({
      email: selectActiveEmail(state),
      contact: selectActiveContact(state),
      writingPower: state.player.writingPower,
      automaticSending: state.automation.autoSendEmails,
      sending: getSendingEmails(state.emails).length > 0,
      hasWritingCollaborator: state.collaborators.some(
        (collaborator) => collaborator.assignment === "writing",
      ),
      rushRate: state.collaborators.some((collaborator) => collaborator.assignment === "writing")
        ? selectRecentEmailsPerMinute(state)
        : 0,
    }),
    stateOverride,
    (left, right) =>
      left.email === right.email &&
      left.contact === right.contact &&
      left.writingPower === right.writingPower &&
      left.automaticSending === right.automaticSending &&
      left.sending === right.sending &&
      left.hasWritingCollaborator === right.hasWritingCollaborator &&
      left.rushRate === right.rushRate,
  );
  const { email, contact } = selection;
  const { font, changeFont } = useComposerFont();
  if (!email || !contact) {
    return (
      <main className="empty-composer">
        <Icon name="mail" />
        <h1>Nessuna bozza disponibile</h1>
        <p>Hai utilizzato tutti i contatti disponibili. Le prossime fonti arrivano dalle attività esterne.</p>
      </main>
    );
  }
  const buildLength = getEmailBuildLength(email);
  const rush = selection.rushRate >= EMAIL_RUSH_PER_MINUTE;
  const plainText = email.presentationLevel < 3 && !rush;
  const displayedRevealedCharacters = Math.floor(email.revealedCharacters);
  const displayedWritingPower = Math.round(selection.writingPower);
  const readyToSend = email.status === "readyToSend";
  const progressPercent = Math.min(100, (email.revealedCharacters / Math.max(1, buildLength)) * 100);
  const bodyLabel = readyToSend
    ? "Corpo del messaggio. Email completata. Premi Invia per spedirla."
    : "Corpo del messaggio. Premi un tasto o fai clic per continuare a scrivere.";
  return (
    <main className="composer" data-email-status={email.status}>
      <div className="composer-toolbar">
        <strong>{!plainText && !rush ? "Anteprima mail" : "Messaggio"}</strong>
        {plainText && (
          <>
            <select
              aria-label="Tipo di carattere"
              value={font.family}
              onChange={(event) => changeFont({ ...font, family: event.currentTarget.value })}
            >
              {COMPOSER_FONTS.map((family) => <option key={family}>{family}</option>)}
            </select>
            <select
              aria-label="Dimensione carattere"
              value={font.size}
              onChange={(event) => changeFont({ ...font, size: Number(event.currentTarget.value) })}
            >
              {COMPOSER_SIZES.map((size) => <option key={size} value={size}>{size} px</option>)}
            </select>
          </>
        )}
        {!rush && (
          <span className="composer-format">
            Liv. {email.presentationLevel} · {EMAIL_PRESENTATION_LEVELS[email.presentationLevel].label}
          </span>
        )}
        <button className="send-command" type="button" disabled={!readyToSend} onClick={onSend}><Icon name="send" /> Invia</button>
      </div>
      <div
        className="mail-fields"
        data-tutorial-region="composer-header"
        data-tutorial-target="true"
      >
        <div><span>Da:</span><strong>{MAIL_SENDER_ADDRESS}</strong></div>
        <div><span>A:</span><mark
          className={`rarity-address ${getRarityClassName(contact.rarity, Boolean(contact.secretLegendaryId))}`}
          data-tutorial-region="composer-recipient"
          data-tutorial-target="true"
        >{contact.firstName} {contact.lastName} &lt;{contact.email}&gt;</mark></div>
        <div><span>Oggetto:</span><strong>{email.presentationLevel === 0 ? <LevelZeroProofreadText text={email.subject} typos={email.typos?.subject} /> : email.subject}</strong></div>
        <InvitationProgress state={stateOverride} />
      </div>
      <div
        ref={bodyRef}
        className="mail-body"
        style={plainText ? { fontFamily: `"${font.family}", sans-serif`, fontSize: font.size } : undefined}
        data-tutorial-region="composer-body"
        data-tutorial-target="true"
        role="button"
        tabIndex={0}
        aria-label={bodyLabel}
        onClick={onWrite}
      >
        {rush ? (
          <div className="composer-rush">
            <Icon name="send" />
            <span>La Redazione sta scrivendo</span>
            <strong>{selection.rushRate.toLocaleString("it-IT")} email/min</strong>
          </div>
        ) : (
          <CampaignEmailContent
            email={email}
            revealedCharacters={email.revealedCharacters}
            showCaret={email.status === "writing"}
            showHtmlEditor
          />
        )}
        {selection.sending && !rush ? <div className="sending-toast"><Icon name="send" /> Invio in corso…</div> : null}
      </div>
      <div className="composer-status">
        {/* Decorative: the exact count stays in the text on the right. */}
        <span className="composer-progress" aria-hidden="true" style={{ width: `${progressPercent}%` }} />
        <label className="composer-auto-send-toggle">
          <span>Invio automatico</span>
          <input
            type="checkbox"
            checked={selection.automaticSending}
            onChange={(event) => onAutomaticSendingChange(event.currentTarget.checked)}
          />
        </label>
        <em>{readyToSend
            ? "Email completa · premi Invia per spedirla"
            : selection.hasWritingCollaborator
              ? "Digitazione in corso… · la Redazione scrive con te"
              : "Digitazione in corso…"}</em>
        <WritingFlowMeter state={stateOverride} />
        <span className="composer-status-count">{displayedRevealedCharacters} / {buildLength} caratteri · {displayedWritingPower} per input</span>
      </div>
    </main>
  );
}
