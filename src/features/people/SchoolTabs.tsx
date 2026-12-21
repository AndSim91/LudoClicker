export type SchoolPage = "gym" | "members" | "training";

export function SchoolTabs({ page, onChange, training }: {
  page: SchoolPage;
  onChange: (page: SchoolPage) => void;
  training: boolean;
}) {
  const tab = (id: SchoolPage, label: string) => (
    <button type="button" aria-pressed={page === id} onClick={() => onChange(id)}>{label}</button>
  );
  return (
    <div className="phone-tabs school-tabs" role="group" aria-label="Scuola">
      {tab("gym", "Palestra")}
      {training && tab("training", "Corsi")}
      {tab("members", "Iscritti")}
    </div>
  );
}
