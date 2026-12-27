import { useEffect, useRef } from "react";
import { getEmailBuildSource } from "../../../content/emailBuild";
import type { CampaignEmail } from "../../../game/types";
import { followDraft } from "./followDraft";

export function HtmlEmailSourcePreview({
  email,
  revealedCharacters,
  showCaret,
}: {
  email: CampaignEmail;
  revealedCharacters: number;
  showCaret: boolean;
}) {
  const source = getEmailBuildSource(email);
  const visibleCharacters = Math.min(source.length, Math.max(0, revealedCharacters));
  const visibleSource = source.slice(0, visibleCharacters);
  const codeRef = useRef<HTMLPreElement>(null);
  const complete = visibleCharacters === source.length;
  // Il primo elemento visibile è il logo. Segui il codice effettivo anche se cambia il modello.
  const logo = source.indexOf("<img ");
  const preparing = logo >= 0 && visibleCharacters <= source.indexOf(">", logo);
  const phase = visibleCharacters > logo ? "Inserimento del logo"
    : visibleSource.includes("</style>") ? "Preparazione dell’intestazione"
    : "Impaginazione dell’invito";

  useEffect(() => {
    const codeElement = codeRef.current;
    if (codeElement) codeElement.scrollTop = codeElement.scrollHeight;
  }, [visibleSource]);

  return (
    <div
      className={`email-source-workspace email-source-workspace-level-${email.presentationLevel}`}
      aria-label="Composizione HTML dell'email"
      data-email-source-length={source.length}
      data-email-source-revealed={visibleCharacters}
      data-preparing={preparing || undefined}
    >
      <section
        key={complete ? "ready" : "draft"}
        className="email-source-preview"
        aria-label="Anteprima dell'email in costruzione"
      >
        {preparing && <strong className="game-title">{phase}…</strong>}
        <div
          ref={complete ? undefined : followDraft}
          className="email-source-preview-canvas"
          dangerouslySetInnerHTML={{ __html: preparing ? "" : visibleSource }}
        />
      </section>
      {!complete && (
        <section className="email-source-code-panel" aria-label="Codice HTML in costruzione">
          {!preparing && <span className="email-source-panel-label">Codice HTML</span>}
          <pre
            ref={codeRef}
            className="email-source-code"
            aria-label="Codice HTML scritto"
            data-email-source-code-length={visibleCharacters}
          >{visibleSource}{showCaret && <i className="email-source-code-caret" aria-hidden="true" />}</pre>
        </section>
      )}
    </div>
  );
}
