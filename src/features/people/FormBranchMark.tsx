import { BRANCH_FORM_IDS, FORM_BRANCHES } from "../../content/forms";
import type { FormBranch, FormId } from "../../game/types";
import { BRANCH_WEAPON } from "./athleteEquipment";
import { SportLight } from "./AthleteLights";

const WEAPONS = {
  long: { label: "Long", path: "M0 68 C24 68 13 0 40 0" },
  staff: { label: "Staff", path: "M0 68 H40" },
  dual: { label: "Dual", path: "M0 68 C24 68 13 136 40 136" },
};

/** Le stesse luci della lezione, senza mani e nel colore della corsia. */
export function FormBranchMark({ branch }: { branch: FormBranch }) {
  const kind = BRANCH_WEAPON[branch];
  return (
    <span className="form-path-lane-mark">
      <svg viewBox={kind === "staff" ? "-26 -26 52 52" : "-20 -20 40 40"} aria-hidden="true">
        {kind === "staff" ? (
          <SportLight kind={kind} x={0} y={0} angle={45} color="currentColor" held={false} />
        ) : kind === "dual" ? (
          <>
            <SportLight kind={kind} x={-9} y={9} angle={45} color="currentColor" held={false} />
            <SportLight kind={kind} x={9} y={9} angle={-45} color="currentColor" held={false} />
          </>
        ) : (
          <SportLight kind={kind} x={-11} y={11} angle={45} color="currentColor" held={false} />
        )}
      </svg>
      {WEAPONS[kind].label}
    </span>
  );
}

/** Ogni corsia si illumina all'ingresso con F3, all'uscita con F5. */
export function FormPathFork({ merge = false, isActive }: {
  merge?: boolean;
  isActive: (id: FormId) => boolean;
}) {
  return (
    <svg
      className={`form-path-fork${merge ? " is-merge" : ""}`}
      viewBox="0 0 40 136"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {FORM_BRANCHES.map((branch) => {
        const ids = BRANCH_FORM_IDS[branch];
        const active = isActive(ids[merge ? ids.length - 1 : 0]);
        const kind = BRANCH_WEAPON[branch];
        return <path key={branch} className={active ? `is-${kind}` : undefined} d={WEAPONS[kind].path} />;
      })}
    </svg>
  );
}
