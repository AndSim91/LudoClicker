import { LockKeyhole } from "lucide-react";
import "../../styles/record-sleeve.css";

export function RecordSleeve({ cover, locked }: { cover: string; locked?: boolean }) {
  return <span className="music-sleeve" aria-hidden="true">
    <img className="music-vinyl" src="/assets/audio/vinyl.webp" alt="" />
    {locked ? <span className="music-mystery"><LockKeyhole /></span> :
      <img className="music-cover" src={cover} alt="" />}
  </span>;
}
