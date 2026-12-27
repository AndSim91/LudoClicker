import { useId } from "react";
import { Info } from "lucide-react";
import type { MemberPermanence } from "./peoplePresentation";

/** C3 «Frase pulita» (14/10/2026): dot and mood in the row, the reasons on hover or focus. */
export function MemberPermanenceLabel({ permanence }: { permanence: MemberPermanence }) {
  const tipId = useId();
  return (
    <span className="member-permanence" data-level={permanence.level} tabIndex={0} aria-describedby={tipId}>
      <i className="member-permanence-dot" aria-hidden="true" />
      {permanence.label}
      {permanence.advice && <Info className="renewal-info" size={13} aria-hidden="true" />}
      <span className="member-permanence-tip" id={tipId} role="tooltip">
        {permanence.detail}
        {permanence.advice && <strong className="renewal-advice">{permanence.advice}</strong>}
        {permanence.profile && <><br />{permanence.profile}</>}
      </span>
    </span>
  );
}
