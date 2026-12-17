import type { GameState, TournamentParticipant, TournamentResult } from "../../../game/types";
import { athleteProfile } from "../../people/athleteMotion";
import { gymHonours } from "../../people/gymHonours";
import { formsOf } from "../../tournaments/finalDuel";

function student(id: string) {
  return athleteProfile(["form-3-long"], id).uniform;
}

// Nelle repliche generiche e per i posti senza scheda, il gruppo del concept.
export const SAMPLE_PHOTO = {
  school: "Ordine delle Onde",
  uniforms: [student("chiara"), athleteProfile(["form-3-long"], "eva-parodi", undefined, undefined, "legendary").uniform,
    student("luca"), student("ivan")],
  schoolCup: true,
  academyCup: true,
};

export type TeamPhoto = typeof SAMPLE_PHOTO;

function uniform(person: TournamentParticipant) {
  return athleteProfile(formsOf(person), person.ownedContactId ?? person.id, undefined,
    person.weapon ? [person.weapon] : [], person.secretLegendaryId ? "secret-legendary" : person.rarity).uniform;
}

export function nationalPhoto(state: GameState, result?: TournamentResult): TeamPhoto {
  const { tournaments } = state;
  const uniforms = [...SAMPLE_PHOTO.uniforms];
  if (result) {
    // I due posti centrali spettano ai vincitori. Una doppietta vale un solo volto.
    const team = new Map(result.participants.filter((p) => p.ownedContactId).map((p) => [p.id, p]));
    const order = new Set([result.arenaRanking[0], result.styleRanking[0], ...team.keys()]);
    const seats = [1, 2, 0, 3];
    let index = 0;
    for (const id of order) {
      const person = team.get(id);
      if (!person) continue;
      uniforms[seats[index++]] = uniform(person);
      if (index === seats.length) break;
    }
  }
  const won = gymHonours(tournaments, 0);
  return { school: state.school.name, uniforms, schoolCup: won.has("school"), academyCup: won.has("academy") };
}
