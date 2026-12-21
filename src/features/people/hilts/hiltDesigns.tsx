import { Diamond, Waves } from "lucide-react";
import type { HiltId } from "../../../content/hilts";
import { LudoLogo } from "../instructorUniform";
import type { HiltEnd, HiltParts } from "./SatinHilt";
import { METALS } from "./hiltMetals";

function cobalt({ body, pair, short, ends }: HiltParts) {
  const m = METALS["cobalt-nebula"];
  const bell = (w: number, y: number): HiltEnd => ({ shape, band }) => <>
    {shape(`M-1.94 2.45 Q-1.09 1.19 -${w} ${y} H${w} Q1.09 1.19 1.94 2.45Z`, 2 * w, m.main, m.side, .37)}
    {band(y, w * 2 + .32, .53, m.rim, .25)}
    {band(y - .095, w * 2 - .25, .21, m.trim)}
    {band(2.39, 4.23, .34, m.rim, .13)}
  </>;
  return <>
    {body(m, 1.97)}
    {pair(2.92, 3.54, .26, m.groove)}
    {!short && pair(3.55, 3.3, .19, m.rim)}
    {ends(bell(2.96, -.28), bell(2.54, -.11))}
  </>;
}

function bloodMoon({ body, pair, short, ends }: HiltParts) {
  const m = METALS["blood-moon"];
  const bevel: HiltEnd = ({ shape }) => <>
    {shape("M-1.94 2.42 L-2.32 1.23 Q-2.35 1.02 -2.02 .87 L1.98 -.94 Q2.36 -1.1 2.34 -.76 L1.94 2.42Z", 4.73, m.main, m.side, .35)}
    {shape("M-2.31 1.3 Q-2.49 .86 -2.07 .68 L2.03 -1.16 Q2.49 -1.34 2.42 -.77 L2.37 -.48 L-2.19 1.57Z", 4.73, m.rim, m.rim, .18)}
    {shape("M-2.11 .84 2.14 -1.05", 4.73, null, m.trim, .22)}
    {shape("M-.94 1.64 1.78 .41", 4.73, null, m.groove, .32)}
  </>;
  return <>
    {body(m, 1.65)}
    {pair(2.38, 4.2, .35, m.groove)}
    {!short && pair(3.02, 3.45, .21, m.rim)}
    {ends(bevel)}
  </>;
}

function darkMatter({ body, pair, short, ends }: HiltParts) {
  const m = METALS["dark-matter"];
  const block: HiltEnd = ({ band }) => <>
    {band(.45, 3.76, 1.37, m.cap, .14)}
    {band(.29, 3.12, .61, m.groove, .08)}
    {band(1.37, 5.63, 1.69, m.cap, .16)}
    {band(1.33, 4.91, 1.05, m.main, .03)}
    {band(1.31, 2.85, .3, m.trim, .04)}
  </>;
  const foot: HiltEnd = ({ band }) => <>
    {band(1.12, 4.22, 2.3, m.cap, .14)}
    {band(1.04, 4.08, 1.35, m.main, .1)}
    {band(.31, 5.34, .83, m.cap, .08)}
    {band(1.91, 5.34, .7, m.cap, .08)}
  </>;
  return <>
    {body(m, 1.1)}
    {pair(2.45, 3.64, .35, m.groove)}
    {!short && pair(3.07, 3.6, .18, m.cap)}
    {ends(block, foot)}
  </>;
}

function lanterna({ body, mid, short, ends, band }: HiltParts) {
  const m = METALS.lanterna;
  const roof: HiltEnd = ({ band, shape }) => <>
    {band(1.1, 4.05, 2.14, m.ochre)}
    {band(.98, 3.46, 1.46, m.warm, .12)}
    {band(1.02, 1.85, 1.21, m.bar, .09)}
    {band(1.02, .92, 1.18, m.warm, .05)}
    {shape("M-2.94 .24 -1.78 -.65 H1.78 L2.94 .24Z", 6.07, m.gold, m.gold, .19)}
    {band(.27, 5.95, .32, m.warm)}
    {band(1.65, 5.95, .49, m.gold)}
    {band(2.13, 4.72, .62, m.red, .08)}
  </>;
  const foot: HiltEnd = ({ band, shape }) => <>
    {shape("M-2 2.63H2L2.59 .66H-2.59Z", 5.44, m.main, m.outline, .3)}
    {band(1.6, 4.95, .64, m.red, .12)}
    {band(.8, 5.15, .45, m.ochre, .09)}
    {band(.25, 5.83, .72, m.gold, .2)}
  </>;
  return <>
    {body(m, 1.85)}
    {short ? band(mid, 3.18, .19, m.groove) : [-2.2, -1.1, 0, 1.1, 2.2].map(d =>
      <g key={d}>{band(mid + d, 3.15, .22, m.groove)}</g>)}
    {ends(roof, foot)}
  </>;
}

function abisso({ body, mid, short, ends, pair, icon }: HiltParts) {
  const m = METALS.abisso;
  const wave: HiltEnd = ({ shape }) => <>
    {shape("M-1.92 2.42 C-1.92 1.42 -3.18 1.54 -3.18 .36 C-3.18 -.42 -2.22 -1.26 -1.09 -1.12 C.36 -.98 1.03 .27 2.92 -.62 C3.13 -.72 3.19 -.44 3.14 -.13 C2.95 1.57 1.64 1.26 1.92 2.42Z", 6.66, m.main, m.outline, .4)}
    {shape("M-2.6 .37 C-1.08 -1.76 -.13 1.62 2.62 .15", 6.66, null, m.surf, .62)}
  </>;
  const drop: HiltEnd = ({ shape }) => <>
    {shape("M-1.92 2.5 Q-1.29 1.98 -2.23 1.52 C-3.28 .71 -2.5 -.32 0 -1.15 C2.5 -.32 3.28 .71 2.23 1.52 Q1.29 1.98 1.92 2.5Z", 5.66, m.main, m.outline, .42)}
    {shape("M-2.03 .82 Q0 -1.1 2.03 .82", 5.66, null, m.surf, .57)}
  </>;
  const size = short ? 3.09 : 3.43;
  return <>
    {body(m, 2.07)}
    {pair(2.53, 4.25, .33, m.surf)}
    <g transform={`rotate(-39 0 ${mid})`}>
      <Waves x={-size / 2} y={mid - size / 2} size={size} stroke={icon(m.waves)} strokeWidth={2.5} />
    </g>
    {!short && pair(3.1, 3.3, .25, m.groove)}
    {ends(wave, drop)}
  </>;
}

function meridiana({ body, mid, short, ends, pair, icon }: HiltParts) {
  const m = METALS.meridiana;
  const cut = (w: number, b: number): HiltEnd => ({ shape, icon, band }) => <>
    {shape(`M-1.82 2.56 L-${w} 1.13 L-${b} -.63 H${b} L${w} 1.13 L1.82 2.56Z`, w * 2 + .38, m.main, m.trim, .38)}
    <Diamond x={-1.335} y={1.03 - 1.335} size={2.67} fill={icon(m.stone)} stroke={icon(m.trim)} strokeWidth={2.4} />
    {band(2.69, 4.23, .32, m.outline, .07)}
  </>;
  const size = short ? 2.13 : 2.86;
  return <>
    {body(m, 1.88)}
    <Diamond x={-size / 2} y={mid - size / 2} size={size} fill={icon(m.stone)} stroke={icon(m.trim)} strokeWidth={2.5} />
    {!short && pair(3.22, 3.7, .26, m.outline)}
    {!short && pair(3.89, 3.46, .18, m.outline)}
    {ends(cut(3.05, 1.54), cut(2.84, .56))}
  </>;
}

const designs = { "cobalt-nebula": cobalt, "blood-moon": bloodMoon, "dark-matter": darkMatter, lanterna, abisso, meridiana };

export function drawHilt(id: HiltId, parts: HiltParts) {
  const metal = METALS[id];
  return <>
    {designs[id](parts)}
    {"logo" in metal && <LudoLogo x={0} y={parts.mid} h={parts.short ? 2.78 : 4.7} color={metal.logo} />}
  </>;
}
