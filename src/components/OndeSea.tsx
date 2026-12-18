import { GenoaHarbor } from "../features/harbor/GenoaHarbor";
import { useOutlookTheme } from "../shared/useOutlookTheme";

export function OndeSea() {
  const outlook = useOutlookTheme();
  return outlook ? null : <GenoaHarbor className="onde-sea" />;
}
