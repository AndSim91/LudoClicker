import { usePhone } from "../../shared/usePhone";
import { useMediaQuery } from "../../shared/useMediaQuery";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  resolveTutorialBody,
  resolveTutorialRegions,
  type TutorialRuntimeContext,
  type TutorialRegionId,
  type TutorialSceneDefinition,
  type TutorialStep,
} from "../../content/tutorialScenes";
import { applyTutorialTreatments, scrollToTutorialRegion } from "./tutorialRegions";
import { getStepVoice } from "./tutorialVoices";
import { TutorialSignal } from "./TutorialSignal";
import { KeywordText } from "../../components/common/KeywordText";
import { getFormLogo } from "../../content/formLogos";
import { getFormDefinition } from "../../content/forms";

export function TutorialLayer({
  scene,
  step,
  stepIndex,
  context,
  onContinue,
  onBack,
  isReviewing = false,
  onSkip,
}: {
  scene: TutorialSceneDefinition;
  step: TutorialStep;
  stepIndex: number;
  context: TutorialRuntimeContext;
  onContinue: () => void;
  /** «Indietro»: one step back; hidden on the first step. */
  onBack?: () => void;
  /** An objective already done, revisited with «Indietro». */
  isReviewing?: boolean;
  onSkip: () => void;
}) {
  const continueButtonRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const focusRegions = resolveTutorialRegions(step.focusRegions, context);
  const hiddenRegions = resolveTutorialRegions(step.hiddenRegions, context);
  const phone = usePhone();
  const shortScreen = useMediaQuery("(max-height: 480px)");
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const scrollRegion = step.scrollToRegion;
  const waitingForEvent = phone && step.id === "wait-free-sparring" && !isReviewing;
  const assigning = step.id === "assign-first-collaborator" || step.id === "assign-first-instructor";
  const compact = phone && (shortScreen || assigning) && step.kind === "objective" && !!scrollRegion && !isReviewing;
  const expanded = expandedStep === step.id;
  const body = resolveTutorialBody(step.body, context, phone)
    .map(line => phone ? line.replaceAll("a sinistra", "in basso") : line);
  const voice = getStepVoice(scene, stepIndex);
  const focusRegionKey = focusRegions.join(",");
  const hiddenRegionKey = hiddenRegions.join(",");

  useEffect(() => {
    const focused = focusRegionKey
      ? focusRegionKey.split(",") as TutorialRegionId[]
      : [];
    const hidden = hiddenRegionKey
      ? hiddenRegionKey.split(",") as TutorialRegionId[]
      : [];
    // A lazy view can mount after its step. Scroll once, as soon as the target exists.
    let pendingScroll = scrollRegion;
    const apply = () => {
      const restore = applyTutorialTreatments(focused, hidden);
      if (pendingScroll && scrollToTutorialRegion(pendingScroll, cardRef.current, phone)) {
        pendingScroll = undefined;
      }
      return restore;
    };
    let isObserving = true;
    let restoreTreatments = apply();
    const observer = new MutationObserver((mutations) => {
      if (!isObserving || typeof document === "undefined") return;
      if (!mutations.some(({ addedNodes, removedNodes }) =>
        addedNodes.length > 0 || removedNodes.length > 0
      )) return;
      restoreTreatments();
      restoreTreatments = apply();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Ricalcola lo spazio libero alla rotazione o all'apertura delle istruzioni.
    // Lo scorrimento manuale, invece, non deve riportare il giocatore al pulsante.
    const card = cardRef.current;
    let resize: ResizeObserver | undefined;
    if (phone && scrollRegion && card && typeof ResizeObserver !== "undefined") {
      resize = new ResizeObserver(() => scrollToTutorialRegion(scrollRegion, card, phone));
      resize.observe(card);
      if (card.parentElement) resize.observe(card.parentElement);
    }

    return () => {
      isObserving = false;
      resize?.disconnect();
      observer.disconnect();
      restoreTreatments();
    };
  }, [focusRegionKey, hiddenRegionKey, scrollRegion, phone]);

  useEffect(() => {
    if (step.kind === "dialog") continueButtonRef.current?.focus();
  }, [step]);

  return (
    <>
    {step.kind === "dialog" ? <div className="tutorial-veil" aria-hidden="true" /> : null}
    <div data-step={step.id} className={[
      "tutorial-layer",
      `is-${step.kind}`,
      step.cardPlacement ? `is-card-${step.cardPlacement}` : "",
    ].filter(Boolean).join(" ")}>
      <button
        className="tutorial-skip"
        type="button"
        aria-label="Salta questa scena"
        onClick={onSkip}
      >
        Salta
      </button>
      {!waitingForEvent && <TutorialSignal regionIds={focusRegions} cardRef={cardRef} voice={voice.id} />}
      <section
        ref={cardRef}
        className="tutorial-card"
        data-voice={voice.id}
        data-compact={compact || undefined}
        role={step.kind === "dialog" ? "dialog" : "status"}
        aria-modal={step.kind === "dialog" && !step.opensEquipment ? "true" : undefined}
        aria-labelledby={step.title ? "tutorial-step-title" : undefined}
        aria-label={!step.title && step.kind === "dialog" ? voice.name : undefined}
        aria-describedby="tutorial-step-copy"
      >
        <header>
          <span className="tutorial-voice">
            <i className="tutorial-monogram" aria-hidden="true">{voice.monogram}</i>
            {step.kind === "dialog" ? (
              <>
                <b>{voice.name}</b>
                <small>{voice.role}</small>
              </>
            ) : (
              <b>Tutorial</b>
            )}
          </span>
          <span className="tutorial-step-meta">
            <small>{stepIndex + 1} / {scene.steps.length}</small>
            {/* S2 (09/10/2026): a second «Salta» inside the card, next to the counter. */}
            <button className="tutorial-skip-inline" type="button" onClick={onSkip}>Salta</button>
          </span>
        </header>
        {step.title ? <h2 id="tutorial-step-title">{step.title}</h2> : null}
        <div id="tutorial-step-copy" className="tutorial-copy" hidden={compact && !expanded}>
          {body.map((paragraph) => <p key={paragraph}><KeywordText text={paragraph} /></p>)}
        </div>
        {step.formLogos ? (
          <div className="tutorial-forms" aria-hidden="true">
            {step.formLogos.map((group, groupIndex) => (
              <div className="tutorial-forms-stage" key={groupIndex}>
                {group.map((formId) => (
                  <span
                    className="tutorial-form"
                    key={formId}
                    style={{ "--form-index": step.formLogos!.flat().indexOf(formId) } as CSSProperties}
                  >
                    <img src={getFormLogo(formId).assetPath} alt="" />
                    {/* F3L → F3: the tutorial talks about the Form, not the weapon. */}
                    <small>{getFormDefinition(formId)?.shortName.replace(/[LSD]$/, "")}</small>
                  </span>
                ))}
              </div>
            ))}
          </div>
        ) : null}
        {isReviewing ? <p className="tutorial-done">✓ Fatto</p> : null}
        <div className="tutorial-actions">
          {onBack && stepIndex > 0 ? (
            <button className="tutorial-back" type="button" onClick={onBack}>
              ‹ Indietro
            </button>
          ) : null}
          {step.kind === "dialog" || isReviewing ? (
            <button
              ref={continueButtonRef}
              className="tutorial-continue"
              type="button"
              onClick={onContinue}
            >
              Continua
            </button>
          ) : waitingForEvent ? null : compact ? (
            <button type="button" className="tutorial-back" aria-controls="tutorial-step-copy"
              aria-expanded={expanded} onClick={() => setExpandedStep(expanded ? null : step.id)}>
              {expanded ? "Riduci" : "Istruzioni"}
            </button>
          ) : (
            <div className="tutorial-waiting" aria-live="polite">
              <i aria-hidden="true" />
              In attesa della tua azione
            </div>
          )}
        </div>
      </section>
    </div>
    </>
  );
}
