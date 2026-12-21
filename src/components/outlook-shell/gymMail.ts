import type { InboxMessage } from "../../game/types";

/** I biglietti della palestra esistono solo nella vista, senza data né stato di lettura. */
export type MailItem = Pick<InboxMessage, "id" | "sender" | "subject" | "preview"> &
  Partial<Pick<InboxMessage, "receivedAt" | "unread" | "stackCount" | "digest">> &
  { athlete?: true };

const GYM_MAIL: MailItem[] = [
  {
    id: "gym-glove",
    sender: "Segreteria",
    subject: "Un guanto cerca casa",
    preview: "Abbiamo trovato un guanto sinistro sotto la panca. Chi ha preso due destri dopo la lezione può passare in segreteria per lo scambio.",
  },
  {
    id: "gym-photo",
    sender: "Viola Conti",
    athlete: true,
    subject: "Foto di gruppo",
    preview: "Stavolta nessuno ha chiuso gli occhi. In compenso, con le spade accese davanti alle facce, siamo tutti dello stesso azzurro.",
  },
  {
    id: "gym-dinner",
    sender: "Marco Serra",
    athlete: true,
    subject: "Pizza dopo la lezione",
    preview: "Il pizzaiolo ci ha tenuto il solito tavolo lungo. Ha chiesto solo di lasciare le spade all’ingresso. Si ricorda ancora del lampadario.",
  },
];

export function getGymMail(id: string | null) {
  return GYM_MAIL.find((message) => message.id === id);
}

export function getGymMailRows(focusedCount: number, selectedId: string | null) {
  // Le comunicazioni di gioco prendono il posto dei biglietti, salvo quello aperto.
  return GYM_MAIL.filter((message, index) => index + focusedCount < 5 || message.id === selectedId);
}
