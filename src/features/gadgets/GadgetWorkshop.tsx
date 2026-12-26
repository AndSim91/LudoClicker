import { useEffect, useRef, useState } from "react";
import { Activity, ChartColumn } from "lucide-react";
import { Icon } from "../../components/common/Icon";
import { ProgressBar } from "../../components/common/ProgressBar";
import { GADGET_DEFINITIONS, GADGET_PROJECT_UNLOCK_SALES, getNextGadgetProductId } from "../../content/gadgets";
import { getGadgetWorkProgress } from "../../game/gadgetEconomy";
import { SKIPPED_GADGET_COLLAUDO_SCORE } from "../../game/gadgetFlow";
import { getGadgetFamilyUnitsSold } from "../../game/gadgetRarity";
import type { GameState, GadgetProductId, GadgetState } from "../../game/types";
import { formatWholeCurrency } from "../../shared/formatters";
import { SectorScene } from "../people/SectorScene";
import { shopSetup } from "../people/gadget/shopModel";
import { GadgetIncome, GadgetQueue, GadgetStats } from "./GadgetOverview";
import { StaffNotice, WorkButton } from "./GadgetDetail";
import { salesLeft, workTime, type EditQueue, type Workshop, type WorkAction } from "./workshopModel";

function Milestone({ model }: { model: Workshop }) {
  const { rows, leader } = model;
  const last = rows.filter(row => !row.incoming).at(-1);
  if (!last) return null;
  const nextId = getNextGadgetProductId(last.id);
  if (nextId && last.product.accepted) {
    const sold = getGadgetFamilyUnitsSold(last.product);
    const remaining = Math.max(0, GADGET_PROJECT_UNLOCK_SALES - sold);
    const incoming = rows.some(row => row.id === nextId && row.incoming);
    return (
      <div className="gadget-goal">
        <div><strong>{incoming ? "Prossimo ritorno" : "Prossimo progetto"}</strong>
          <span>{sold} / {GADGET_PROJECT_UNLOCK_SALES} vendite</span></div>
        <ProgressBar value={sold} max={GADGET_PROJECT_UNLOCK_SALES} label="Vendite per il prossimo gadget" />
        <p>{GADGET_DEFINITIONS[last.id].name} · Ancora {salesLeft(remaining)}</p>
      </div>
    );
  }
  if (!nextId) {
    const missing = rows.reduce((sum, row) => sum + row.missingMastery, 0);
    if (missing) return <p>Maestrie da raggiungere sulle varianti sbloccate · <b>{missing}</b></p>;
  }
  if (!nextId && last.product.accepted && !leader) return <p>Maestria raggiunta per tutte le varianti sbloccate.</p>;
  if (leader) return <p>Più ricavi del mese · <b>{GADGET_DEFINITIONS[leader.id].name} · {formatWholeCurrency(leader.revenue)}</b></p>;
  return <p>{last.product.projectPurchased ? "Dopo il collaudo la vendita è automatica." : "Apri il prodotto nel catalogo per vedere costo e durata."}</p>;
}

function Benches({ model, choosing, onChoose }: {
  model: Workshop; choosing?: boolean; onChoose?: () => void;
}) {
  const { benches, free } = model;
  return (
    <div className="gadget-benches" aria-label="Banchi di lavoro">
      {benches.map(({ work, ms }, index) => {
        const name = GADGET_DEFINITIONS[work.productId].name;
        const progress = getGadgetWorkProgress(work);
        return (
          <div className="gadget-bench" key={work.productId}>
            <Icon name="flask" />
            <span><b>Banco {index + 1} · </b>{work.kind === "development" ? "Progetto" : "Revisione"} {name}</span>
            <ProgressBar label={`Avanzamento ${name}`} value={progress} paused={!Number.isFinite(ms)} />
            <strong>{Math.floor(progress)}%</strong><strong>{workTime(ms)}</strong>
          </div>
        );
      })}
      {free > 0 && onChoose && (
        <div className="gadget-free">
          <Icon name="flask" />
          <span>{free === 1 ? `Banco ${benches.length + 1} · Libero` : `${free} banchi liberi`}</span>
          <button type="button" className="gadget-link" aria-label={choosing ? "Mostra tutto il catalogo" : "Scegli lavoro"} aria-pressed={choosing} onClick={onChoose}>
            <span>{choosing ? "Tutto il catalogo" : "Scegli lavoro"}</span>
            <span>{choosing ? "Mostra tutti" : free === 1 ? "1 banco libero" : `${free} banchi liberi`}</span>
            <Icon name="chevron" />
          </button>
        </div>
      )}
    </div>
  );
}

export function GadgetTestButtons({ id, onStart, onSkip, inCard }: {
  id: GadgetProductId;
  onStart: (id: GadgetProductId) => void;
  onSkip: (id: GadgetProductId) => void;
  inCard?: boolean;
}) {
  return (
    <div className="gadget-test-buttons">
      <button type="button" className="gadget-command primary" onClick={() => onStart(id)}>
        <Icon name="play" />{inCard ? "Collauda" : "Avvia collaudo"}
      </button>
      <button type="button" className="gadget-command" aria-describedby="gadget-skip-note"
        onClick={() => onSkip(id)}>Salta · {SKIPPED_GADGET_COLLAUDO_SCORE}%</button>
    </div>
  );
}

export function ReadyTest({ gadgets, onStart, onSkip }: {
  gadgets: GadgetState;
  onStart: (id: GadgetProductId) => void;
  onSkip: (id: GadgetProductId) => void;
}) {
  const { minigame, minigameQueue } = gadgets;
  if (minigame?.status !== "ready") return null;
  return (
    <>
      <h2 aria-live="polite">
        <Activity aria-hidden="true" />
        <span>Collaudo pronto</span>
        <b>{GADGET_DEFINITIONS[minigame.productId].name}</b>
        {!!minigameQueue?.length && <small>{minigameQueue.length === 1 ? "1 altro collaudo" : `${minigameQueue.length} altri collaudi`}</small>}
      </h2>
      <GadgetTestButtons id={minigame.productId} onStart={onStart} onSkip={onSkip} />
      <small id="gadget-skip-note">{minigame.kind === "revision"
        ? "Se salti, tieni la qualità migliore. Nuove varianti al 50%."
        : "Se salti, il prodotto va in vendita al 50% di qualità."}</small>
    </>
  );
}

export function GadgetWorkshop({ state, model, outlook, phone, choosing, onChoose, onWork, onStart, onSkip, onOpenStaff, onEditQueue }: {
  state: GameState;
  model: Workshop;
  outlook: boolean;
  phone: boolean;
  choosing: boolean;
  onChoose: () => void;
  onWork: WorkAction;
  onEditQueue: EditQueue;
  onStart: (id: GadgetProductId) => void;
  onSkip: (id: GadgetProductId) => void;
  onOpenStaff?: () => void;
}) {
  const { rows, productivity, leader, benches } = model;
  const { minigame, minigameQueue } = state.gadgets;
  const ready = !phone && minigame?.status === "ready" ? minigame.productId : undefined;
  const phoneBench = benches.length ? "Scegli lavoro" : model.free === 1 ? "Banco 1 libero" : `${model.free} banchi liberi`;
  const project = rows.find(row => row.action?.kind === "development");
  const first = project?.id === "keychain" ? project : undefined;
  const overview = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    if (phone || !overview.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting));
    observer.observe(overview.current);
    return () => observer.disconnect();
  }, [phone]);
  return (
    <>
      <section ref={overview} className="gadget-workshop" aria-label="Riepilogo Gadget"
        data-tutorial-region="gadget-overview" data-tutorial-target="true">
        {!outlook && <SectorScene role="gadget" idle={productivity <= 0}
          shop={shopSetup(state, productivity <= 0, leader?.id, model.staff)} />}
        <div className="gadget-priority">
          {phone && <div className="gadget-phone-overview">
            <details>
              <summary aria-label="Bottega delle Onde · Statistiche e collaboratori">
                <h1>Bottega delle Onde</h1><ChartColumn aria-hidden="true" />
              </summary>
              <GadgetStats model={model} onOpenStaff={onOpenStaff} />
              <GadgetIncome model={model} />
              {benches.length > 0 && <Benches model={model} />}
            </details>
            {model.queue.length > 0
              ? <GadgetQueue model={model} funds={state.school.euros} onEdit={onEditQueue} />
              : <button className="gadget-link" type="button" aria-pressed={choosing}
                  aria-label={choosing ? "Mostra tutto il catalogo" : "Scegli lavoro"} onClick={onChoose}>
                  <Icon name="flask" />{choosing ? "Mostra tutti" : phoneBench}
                </button>}
          </div>}
          {ready ? (
            <ReadyTest gadgets={state.gadgets} onStart={onStart} onSkip={onSkip} />
          ) : first ? (
            <>
              <h2>Crea il primo Portachiavi</h2>
              <p>Avvia il progetto, collauda il prototipo e lascia la vendita ai Collaboratori.</p>
              {productivity <= 0 && <StaffNotice onOpenStaff={onOpenStaff} />}
              {!phone && <WorkButton row={first} onWork={onWork} />}
            </>
          ) : (
            !phone && <h2>{project ? `Nuovo progetto · ${GADGET_DEFINITIONS[project.id].name}` :
              benches.length ? (productivity > 0 ? "Laboratorio al lavoro" : "Laboratorio in pausa") : "Bottega delle Onde"}</h2>
          )}
          {!first && <Milestone model={model} />}
          {productivity <= 0 && !first && <StaffNotice selling={!benches.length && !project} onOpenStaff={onOpenStaff} />}
        </div>
      </section>
      {!phone && <div className="gadget-dock">
        {compact && ready && (
          <button className="gadget-command primary" type="button" onClick={() => onStart(ready)}>
            <Icon name="play" />Avvia collaudo · {GADGET_DEFINITIONS[ready].name}
            {minigameQueue?.length ? ` · +${minigameQueue.length}` : ""}
          </button>
        )}
        <div className="gadget-bench-strip">
          <Benches model={model} choosing={choosing} onChoose={onChoose} />
          {model.queue.length > 0
            ? <GadgetQueue model={model} funds={state.school.euros} onEdit={onEditQueue} />
            : !model.free && rows.some(row => row.action?.queue) && (
                <button className="gadget-link" type="button" aria-pressed={choosing} onClick={onChoose}>
                  {choosing ? "Mostra tutti" : "Scegli lavoro"}
                </button>
              )}
        </div>
      </div>}
    </>
  );
}
