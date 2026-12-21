import { ContactPortrait } from "../../features/people/ContactPortrait";
import type { MailItem } from "./gymMail";

export function SenderAvatar({ message }: { message: MailItem }) {
  const name = message.sender.trim();
  if (!message.athlete) return name.charAt(0).toUpperCase();
  return <ContactPortrait contact={{ id: name, firstName: name.split(" ")[0], rarity: "common", forms: [] }} />;
}
