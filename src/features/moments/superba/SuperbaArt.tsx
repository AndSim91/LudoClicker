import { useOutlookTheme } from "../../../shared/useOutlookTheme";
import { ease } from "../../people/sceneMotion";
import { Lighting, ReptileArena } from "../reptile/ReptileArena";
import { useMomentTime } from "../useMomentTime";
import { Harbor } from "./Harbor";
import { MedalTurn } from "./MedalTurn";

const GOLD = ["#a35718", "#ffdb69", "#fffdd3", "#efa53c", "#b76b13", "#ffdb6b", "#fff9bc", "#da9340"];

const colors = (
  <defs>
    <clipPath id="sb-face"><circle r="150" /></clipPath>
    <linearGradient id="sb-metal" x2=".85" y2=".6">
      {GOLD.map((color, i) => <stop key={color} offset={i / (GOLD.length - 1)} stopColor={color} />)}
    </linearGradient>
    <linearGradient id="sb-veil" x2="0" y2="1">
      <stop stopColor="#061634" stopOpacity=".22" /><stop offset=".62" stopColor="#012037" stopOpacity=".12" />
      <stop offset=".98" stopColor="#011329" stopOpacity=".88" />
    </linearGradient>
    <linearGradient id="sb-shade" x2="0" y2="1">
      <stop offset=".5" stopColor="#021125" stopOpacity="0" /><stop offset=".795" stopColor="#021125" stopOpacity=".94" />
      <stop offset=".897" stopColor="#021125" />
    </linearGradient>
    <linearGradient id="sb-beam">
      <stop stopColor="#ffdc72" stopOpacity="0" /><stop offset="1" stopColor="#fff8b6" stopOpacity=".79" />
    </linearGradient>
    <radialGradient id="sb-gilt">
      <stop stopColor="#ffffbb" /><stop offset=".23" stopColor="#ffd454" stopOpacity=".7" />
      <stop offset="1" stopColor="#ff7a0e" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="sb-ice">
      <stop stopColor="#a1fff1" /><stop offset=".43" stopColor="#00b6f4" stopOpacity=".49" />
      <stop offset="1" stopColor="#008afc" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="sb-flash">
      <stop stopColor="#fff" /><stop offset=".47" stopColor="#fffad5" stopOpacity=".86" />
      <stop offset="1" stopColor="#fffcc6" stopOpacity="0" />
    </radialGradient>
  </defs>
);

export function SuperbaArt({ finished }: { finished: boolean }) {
  const outlook = useOutlookTheme();
  const time = useMomentTime(finished, outlook);
  if (outlook) return null;
  const arena = 1 - ease(.68, 1.97, time);
  return (
    <svg className="moment-art moment-superba-art" viewBox="0 0 1200 750" aria-hidden="true">
      {colors}
      <Lighting />
      {arena > 0 && (
        <g opacity={arena}>
          <ReptileArena time={5 + time} lit={.72} />
          <rect width="1200" height="750" fill="url(#rt-letter)" />
        </g>
      )}
      <Harbor time={time} />
      <rect width="1200" height="750" fill="url(#sb-shade)" opacity={ease(1, 2.38, time)} />
      <MedalTurn time={time} />
    </svg>
  );
}
