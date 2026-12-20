export type SchoolPage = "gym" | "members" | "staff" | "training";

export function SchoolTabs({ page, onChange, staff, training }: {
  page: SchoolPage;
  onChange: (page: SchoolPage) => void;
  staff: boolean;
  training: boolean;
}) {
  const tab = (id: SchoolPage, label: string) => (
    <button type="button" aria-pressed={page === id} onClick={() => onChange(id)}>{label}</button>
  );
  return (
    <div className="phone-tabs school-tabs" role="group" aria-label="Scuola">
      {tab("gym", "Palestra")}
      {tab("members", "Iscritti")}
      {staff && tab("staff", "Staff")}
      {training && tab("training", "Corsi")}
    </div>
  );
}
