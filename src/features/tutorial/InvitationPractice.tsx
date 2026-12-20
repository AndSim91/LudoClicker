import { useLayoutEffect, useReducer, useRef } from "react";
import { createPortal } from "react-dom";
import { Composer } from "../../components/outlook-shell/Composer";
import { resolveTutorialBody } from "../../content/tutorialScenes";
import { createInitialState, gameReducer } from "../../game/engine";
import { usePhone } from "../../shared/usePhone";
import { useTutorialController } from "./useTutorialController";
import "../../styles/invitation-practice.css";

/** Nessun collegamento al salvataggio o alle azioni della partita in corso. */
export function InvitationPractice({ displayName, onRunningChange, onClose }: {
  displayName: string;
  onRunningChange?: (running: boolean) => void;
  onClose: () => void;
}) {
  const [state, dispatch] = useReducer(gameReducer, displayName,
    (name) => createInitialState(Date.now(), name.trim() || "Preside"));
  const tutorial = useTutorialController({ state, activeView: "mail", dispatch });
  const phone = usePhone();
  const scene = tutorial.activeScene;
  const step = scene?.id === "first-invitation" ? tutorial.activeStep : null;
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const write = () => dispatch({ type: "WRITE", now: state.createdAt });

  useLayoutEffect(() => {
    const element = dialog.current!;
    onRunningChange?.(true);
    if (element.showModal) element.showModal();
    else element.setAttribute("open", "");
    return () => {
      element.close?.();
      onRunningChange?.(false);
    };
  }, [onRunningChange]);

  useLayoutEffect(() => {
    (body.current ?? next.current)?.focus({ preventScroll: true });
  }, [step]);

  return createPortal(
    <dialog ref={dialog} className="invitation-practice" aria-labelledby="practice-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={(event) => {
        if (event.target !== body.current || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
          (event.key.length !== 1 && event.key !== "Enter")) return;
        event.preventDefault();
        write();
      }}>
      <header>
        <strong>A.N.D.E.R. · Esercitazione {step && scene && `· ${tutorial.activeStepIndex + 1}/${scene.steps.length}`}</strong>
        <button type="button" className="secondary" onClick={onClose}>Esci</button>
      </header>
      <h2 id="practice-title">{step ? step.title : "Invito di prova completato"}</h2>
      {step ? resolveTutorialBody(step.body, tutorial.context, phone).map((text) => <p key={text}>{text}</p>)
        : <p>Hai completato il tutorial. La bozza, i contatti e le missioni della partita sono rimasti invariati.</p>}
      {step?.kind === "objective" && (
        <Composer practice state={state} bodyRef={body} onWrite={write}
          onSend={() => dispatch({ type: "SEND_EMAIL", now: state.createdAt })}
          onAutomaticSendingChange={(enabled) => dispatch({
            type: "SET_AUTOMATIC_EMAIL_SENDING", enabled, now: state.createdAt,
          })} />
      )}
      <footer>
        {step && tutorial.activeStepIndex > 0 && (
          <button type="button" className="secondary" onClick={tutorial.goBack}>Indietro</button>
        )}
        {step?.kind === "dialog" && <button type="button" ref={next} onClick={tutorial.continueScene}>Continua</button>}
        {!step && <button type="button" ref={next} onClick={onClose}>Torna alla partita</button>}
      </footer>
    </dialog>,
    document.body,
  );
}
