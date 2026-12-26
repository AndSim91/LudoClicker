import { useRef, type MouseEvent } from "react";
import { Icon } from "../../components/common/Icon";
import { ProgressBar } from "../../components/common/ProgressBar";
import { GADGET_DEFINITIONS } from "../../content/gadgets";
import { getGadgetWorkProgress } from "../../game/gadgetEconomy";
import type { GadgetProductId, GadgetState } from "../../game/types";
import { WorkButton, WorkNotes } from "./GadgetDetail";
import { ReadyTest } from "./GadgetWorkshop";
import { workTime, type GadgetRow, type WorkAction, type Workshop } from "./workshopModel";

function PhoneWork({ row, model, onWork }: { row: GadgetRow; model: Workshop; onWork: WorkAction }) {
  const { action, id, status, position, product } = row;
  const name = GADGET_DEFINITIONS[id].name;
  const bench = model.benches.find(item => item.work.productId === id);
  const ms = bench?.ms ?? action?.ms ?? model.queue[position - 1]?.ms;
  const title = position ? status : product.projectPurchased && product.prototypeCompleted ? "Revisione" : "Progetto";
  return (
    <>
      <h2>
        <span>{title}</span> · {name}
        {ms !== undefined && <small><Icon name="clock" />{workTime(ms)}</small>}
      </h2>
      <WorkNotes row={row} />
      {model.productivity <= 0 && <p className="gadget-caution">Assegna un collaboratore per far avanzare il lavoro.</p>}
      {bench ? (
        <div className="gadget-phone-progress">
          <strong>{status}</strong>
          <ProgressBar label={`Lavoro su ${name}`} value={getGadgetWorkProgress(bench.work)} paused={!Number.isFinite(ms)} />
        </div>
      ) : <WorkButton row={row} onWork={onWork} inBar />}
    </>
  );
}

export function GadgetPhoneActions({ gadgets, current, model, onWork, onStart, onSkip }: {
  gadgets: GadgetState;
  current?: GadgetRow;
  model: Workshop;
  onWork: WorkAction;
  onStart: (id: GadgetProductId) => void;
  onSkip: (id: GadgetProductId) => void;
}) {
  const lastTap = useRef(-Infinity);
  const ready = gadgets.minigame?.status === "ready";
  const row = current ?? model.rows.find(item => item.id === "keychain" && item.action?.kind === "development");
  if (!ready && !row?.action && !row?.position && !model.benches.some(item => item.work.productId === row?.id)) return null;

  // A second tap must not remove a just-queued job or buy a revision after skipping a test.
  function guardRepeat(event: MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element) || !event.target.closest("button")) return;
    if (event.detail > 0 && event.timeStamp - lastTap.current < 500) event.stopPropagation();
    lastTap.current = event.timeStamp;
  }

  return (
    <aside className="gadget-phone-actions" aria-label="Azioni Gadget" onClickCapture={guardRepeat}>
      {ready ? <ReadyTest gadgets={gadgets} onStart={onStart} onSkip={onSkip} /> :
        row && <PhoneWork row={row} model={model} onWork={onWork} />}
    </aside>
  );
}
