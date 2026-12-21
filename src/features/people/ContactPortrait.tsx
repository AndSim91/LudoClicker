import { memo } from "react";
import { getSecretLegendaryForms } from "../../content/secretLegendaries";
import { isSecretLegendaryId } from "../../game/legendaryAvailability";
import type { SpecialCollaboratorId } from "../../game/types";
import { AthletePortrait } from "./AthletePortrait";
import { memberProfile, type Member, type Student } from "./memberProfile";
import "../../styles/member-portrait.css";

/** Lo stesso ritratto degli iscritti, senza i comandi di personalizzazione. */
export const ContactPortrait = memo(function ContactPortrait({ contact, student = contact, owned }: {
  contact: Member & Student;
  student?: Student;
  owned?: readonly string[];
}) {
  return <AthletePortrait profile={memberProfile(contact, student, "presentation", owned)} />;
});

/** Avversari esterni e Leggendari conosciuti che non sono più in rubrica. */
export const LegendaryPortrait = memo(function LegendaryPortrait({ id, retained }: {
  id: SpecialCollaboratorId;
  retained?: Student;
}) {
  const secretLegendaryId = isSecretLegendaryId(id) ? id : undefined;
  const forms = retained?.forms ?? (secretLegendaryId ? getSecretLegendaryForms(secretLegendaryId) : []);
  return <ContactPortrait contact={{ id, specialProfileId: id, secretLegendaryId, rarity: "legendary", forms }} />;
});
