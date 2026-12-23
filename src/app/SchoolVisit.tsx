import { Activity, useState, type ReactNode } from "react";

// Activity conserva la sala e sospende effetti, orologi e sottoscrizioni.
// Evitiamo di caricarla in anticipo se la prima pagina è la Posta.
export function SchoolVisit({ visible, retain, children }: {
  visible: boolean;
  retain: boolean;
  children: ReactNode;
}) {
  const [visited, setVisited] = useState(visible);
  const mounted = visible || (retain && visited);
  if (visited !== mounted) setVisited(mounted);
  if (!mounted) return null;
  return <Activity mode={visible ? "visible" : "hidden"}>{children}</Activity>;
}
