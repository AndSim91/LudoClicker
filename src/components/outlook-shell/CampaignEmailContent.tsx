import {
  getEmailBuildLength,
  getEmailTextRevealCount,
} from "../../content/emailBuild";
import { EMAIL_PRESENTATION_LEVELS } from "../../content/emailPresentation";
import { getEmailLayout } from "../../content/emailLayouts";
import { getFinalEmailTextSections } from "../../content/finalEmail";
import type { CampaignEmail } from "../../game/types";
import { LevelZeroProofreadText } from "./LevelZeroProofreadText";
import { FinalEmailDocument } from "./campaign-email/FinalEmailDocument";
import { followDraft } from "./campaign-email/followDraft";
import { HtmlEmailSourcePreview } from "./campaign-email/HtmlEmailSourcePreview";

export function CampaignEmailContent({
  email,
  revealedCharacters = getEmailBuildLength(email),
  showCaret = false,
  showHtmlEditor = false,
  touch = false,
}: {
  email: CampaignEmail;
  revealedCharacters?: number;
  showCaret?: boolean;
  showHtmlEditor?: boolean;
  touch?: boolean;
}) {
  const level = email.presentationLevel;
  const format = EMAIL_PRESENTATION_LEVELS[level];

  if (level >= 3) {
    const layout = getEmailLayout(level, email.templateId);
    return (
      <div data-mail-layout={layout.name}>
        {showHtmlEditor ? (
          <HtmlEmailSourcePreview
            email={email}
            revealedCharacters={revealedCharacters}
            showCaret={showCaret}
          />
        ) : (
          <FinalEmailDocument
            email={email}
            revealedCharacters={email.body.length}
            showCaret={showCaret}
          />
        )}
      </div>
    );
  }

  const textRevealedCharacters = getEmailTextRevealCount({ ...email, revealedCharacters });
  const visible = email.body.slice(0, textRevealedCharacters);
  const signature = level === 2
    ? getFinalEmailTextSections(email.body, level).find(section => section.key === "signature")
    : undefined;
  return (
    <div
      ref={showHtmlEditor ? followDraft : undefined}
      className={`typed-copy typed-copy-level-${level}`}
      aria-label={`Email in formato ${format.label}`}
      data-email-presentation={level}
    >
      {level === 0 ? (
        <LevelZeroProofreadText
          text={email.body}
          typos={email.typos?.body}
          revealedCharacters={textRevealedCharacters}
          showCaret={showCaret}
        />
      ) : (
        <>
          {signature && visible.length > signature.start ? (
            <>
              {visible.slice(0, signature.start)}
              <span className="typed-signature">{visible.slice(signature.start)}</span>
            </>
          ) : visible}
          {showCaret ? <i className="text-caret" /> : null}
        </>
      )}
      {showCaret && showHtmlEditor && !visible && (
        <span className="draft-hint" aria-hidden="true">
          {touch ? "Tocca qui per iniziare…" : "Premi un tasto o fai clic qui per iniziare…"}
        </span>
      )}
    </div>
  );
}
