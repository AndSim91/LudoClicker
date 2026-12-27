import { ChevronRight } from "lucide-react";
import { Activity, useId } from "react";
import { getCollaboratorAssignmentLabel } from "../../content/collaboratorRoles";
import { getAutomaticAssignmentRoles } from "../../game/collaboratorManagement";
import { getAvailableSwords, getEffectiveDamagedSwords } from "../../game/equipment";
import { useGameStateSlices } from "../../game/GameStateContext";
import { selectActiveEmail } from "../../game/selectors";
import type { CollaboratorMasteryRole as Role, GameState } from "../../game/types";
import { OndeSectorBody } from "./OndeSectorBody";
import { PhoneSectorIcon } from "./PhoneSectorPanel";
import { StaffingStepper } from "./StaffingStepper";
import { roleExpenses } from "./roleExpenses";

function summary(role: Role, count: number, state: GameState) {
  if (role === "instructor") return "Vai ai corsi";
  if (!count) return "Nessun addetto";
  switch (role) {
    case "writing":
      if (state.unlocks.social) return "Contenuti ed email";
      return selectActiveEmail(state) ? "Email in scrittura" : "In attesa";
    case "events": {
      const active = state.acquisitionEvents.filter(event => event.status === "running").length;
      return active ? `${active} in corso` : "Nessuno in corso";
    }
    case "equipment": {
      const broken = getEffectiveDamagedSwords(state.equipment);
      if (broken) return broken === 1 ? "1 spada rotta" : `${broken} spade rotte`;
      const ready = getAvailableSwords(state.equipment);
      return ready === 1 ? "1 spada pronta" : `${ready} spade pronte`;
    }
    case "gadget": {
      const work = state.gadgets.activeWorks.length;
      if (work) return work === 1 ? "1 progetto in corso" : `${work} progetti in corso`;
      const items = Object.values(state.gadgets.products).filter(product => product.accepted).length;
      return items === 1 ? "1 prodotto attivo" : `${items} prodotti attivi`;
    }
  }
}

export function PhoneSectorList({
  outlook, openRole, counts, targets, available, locked, onIncrement, onDecrement, onOpen, onOpenCourses,
}: {
  outlook: boolean;
  openRole: Role | null;
  counts: Record<Role, number>;
  targets: GameState["collaboratorManagement"]["targets"];
  available: number;
  locked: boolean;
  onIncrement: (role: Role) => void;
  onDecrement: (role: Role) => void;
  onOpen: (role: Role) => void;
  onOpenCourses?: () => void;
}) {
  const state = useGameStateSlices(["acquisitionEvents", "emails", "equipment", "gadgets", "unlocks"]);
  const previewId = useId();
  return (
    <div className={outlook ? "phone-sector-list" : "phone-sector-grid"}>
      {getAutomaticAssignmentRoles(state).map(role => {
        if (!outlook && role === "instructor") return null;
        const label = role === "instructor" ? "Istruttori" : getCollaboratorAssignmentLabel(role, state.unlocks.social);
        const courses = role === "instructor" && onOpenCourses;
        const expenses = roleExpenses(role);
        return (
          <div className={outlook ? "phone-sector-row" : "phone-sector-card"} key={role}
            data-sector={role} data-empty={!counts[role] || undefined}>
            {outlook ? <button type="button" className="phone-sector-open"
              aria-label={courses ? "Istruttori · Vai ai corsi" : `Gestisci ${label}`}
              onClick={courses || (() => onOpen(role))}>
              <PhoneSectorIcon role={role} social={state.unlocks.social} />
              <span>
                <strong>{label}<ChevronRight aria-hidden="true" /></strong>
                <small>{summary(role, counts[role], state)}</small>
              </span>
            </button> : (
              <div className="phone-sector-preview">
                {/* Il pannello aperto ospita già il disegno con gli stessi identificatori SVG. */}
                <div id={`${previewId}-${role}`}>
                  {role !== openRole && (
                    <Activity mode={openRole ? "hidden" : "visible"}>
                      <OndeSectorBody role={role} staff={counts[role]} variant="preview" />
                    </Activity>
                  )}
                </div>
                <button type="button" aria-label={`Gestisci ${label}`} aria-describedby={`${previewId}-${role}`}
                  onClick={() => onOpen(role)}>
                  <strong>{label}</strong><ChevronRight aria-hidden="true" />
                </button>
              </div>
            )}
            <StaffingStepper label={label} actual={counts[role]} target={targets[role] ?? 0}
              available={available} locked={locked}
              onIncrement={() => onIncrement(role)} onDecrement={() => onDecrement(role)} />
            {expenses && <small className="role-expenses">{expenses}</small>}
          </div>
        );
      })}
    </div>
  );
}
