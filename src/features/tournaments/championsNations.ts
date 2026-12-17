import { getNpcSchoolPool } from "../../content/tournamentSchools";

// Stesso ordine sulle tribune della finale e durante la premiazione.
const nations = getNpcSchoolPool("champions").map(school => school.nation);
nations.splice(Math.floor(nations.length / 2), 0, "Italia");
export const CHAMPIONS_NATIONS: readonly string[] = nations;
