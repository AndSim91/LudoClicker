import { memo } from "react";
import { SchoolSprite } from "../SchoolSprite";

const arch = "M181 289V151C181 -85 1099 -85 1099 151V289Z";

function SidePanel() {
  return (
    <g>
      <path d="M0 -5H155V392L0 458Z" fill="#121522" />
      <path d="M15 -5H138V363L15 412Z" stroke="#725039" strokeWidth="4" fill="url(#council-wood)" />
      <path d="M29 -5H126V351L29 390Z" stroke="#ca9658" strokeOpacity=".47" fill="#0b1220" />
      <path d="M143 0H178V388L143 402Z" fill="url(#council-brass)" />
      <path d="M148 0H173V388L148 399Z" fill="#1e1b21" />
      <SchoolSprite part="banner" x={9} y={38} width={142} height={180} />
      <image href="/assets/orders/onde.webp" x="48" y="69" width="64" height="90" />
      <ellipse cx="92" cy="279" rx="150" ry="177" fill="url(#council-amber)" />
      <g transform="translate(90 285)">
        <path d="M-23 -37H23L16 30L0 47L-16 30Z" fill="#251a1d" stroke="#b37c3a" strokeWidth="3" />
        <path d="M-18 -32H18L12 21H-12Z" fill="#ffb344" />
        <path d="M-9 -32H9L7 21H-7Z" fill="#fffae1" />
        <path d="M-27 -39H27L0 -57ZM-21 25H21L0 40Z" fill="url(#council-brass)" stroke="#ffcc72" />
        <circle cy="-56" r="4" fill="#ffcc72" />
        <ellipse rx="67" ry="108" fill="url(#council-amber)" />
      </g>
    </g>
  );
}

const CouncilRoom = memo(function CouncilRoom() {
  return (
    <>
      <defs>
        <linearGradient id="council-brass">
          <stop stopColor="#794321" /><stop offset=".18" stopColor="#f4b65d" />
          <stop offset=".45" stopColor="#ffe4a8" /><stop offset=".68" stopColor="#b67332" />
          <stop offset=".92" stopColor="#ffdc8a" /><stop offset="1" stopColor="#844025" />
        </linearGradient>
        <linearGradient id="council-wood">
          <stop stopColor="#251620" /><stop offset=".19" stopColor="#724331" />
          <stop offset=".32" stopColor="#3b2425" /><stop offset=".77" stopColor="#492d29" />
          <stop offset="1" stopColor="#130f19" />
        </linearGradient>
        <radialGradient id="council-amber">
          <stop stopColor="#ffe3a3" stopOpacity=".84" /><stop offset=".26" stopColor="#fc9628" stopOpacity=".43" />
          <stop offset="1" stopColor="#ef7312" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="council-aqua">
          <stop stopColor="#acffff" /><stop offset=".26" stopColor="#3bedfd" stopOpacity=".58" />
          <stop offset="1" stopColor="#00b6f2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="council-beam">
          <stop stopColor="#fff5c3" stopOpacity="0" /><stop offset="1" stopColor="#ffedac" stopOpacity=".54" />
        </linearGradient>
        <clipPath id="council-bay"><path d={arch} /></clipPath>
        <radialGradient id="council-reflection" cx=".5" cy=".87" r=".7">
          <stop stopColor="#20a8c8" stopOpacity=".3" /><stop offset=".58" stopColor="#0d3458" stopOpacity=".14" />
          <stop offset="1" stopColor="#02091a" stopOpacity=".62" />
        </radialGradient>
      </defs>
      <path d="M0 0H1280V800H0Z" fill="#0a1120" />
      <image href="/assets/intro/parquet.webp" y="372" width="1280" height="428" preserveAspectRatio="xMidYMin slice" opacity=".23" />
      <path d="M152 0H1128V390H152Z" fill="url(#council-wood)" />
      <path d={arch} stroke="#080f21" strokeWidth="56" />
      <path d={arch} stroke="url(#council-brass)" strokeWidth="33" />
      <path d={arch} stroke="url(#council-wood)" strokeWidth="29" />
      <path d={arch} stroke="#b78242" strokeWidth="6" />
      <g clipPath="url(#council-bay)">
        <image href="/assets/porto-genova.webp" x="181" y="-162" width="918" height="517" opacity=".84" />
        <path d="M170 -5H1110V290H170Z" fill="url(#council-reflection)" />
        {Array.from({ length: 42 }, (_, i) => (
          <circle key={i} cx={234 + i * 389 % 829} cy={i * 47 % 153} r={i % 3 ? .75 : 1.3}
            fill={i % 3 ? "#ebfaff" : "#ffd58f"} opacity=".64" />
        ))}
      </g>
    </>
  );
});

const WindowFrame = memo(function WindowFrame() {
  return (
    <>
      <g clipPath="url(#council-bay)">
        {[-2, -1, 1, 2].map((n) => (
          <g key={n} transform={`translate(${640 + n * 178} 0)`}>
            <path d="M-8 -10H8V296H-8Z" fill="#090f19" stroke="#694836" strokeWidth="2" />
            <path d="M-3 -10V296" stroke="#667087" strokeOpacity=".65" />
          </g>
        ))}
        <path d="M180 190C180 -33 1100 -33 1100 190" fill="none" stroke="#08162a" strokeWidth="9" />
        <path d="M180 190C180 -33 1100 -33 1100 190" fill="none" stroke="#cc9c58" strokeWidth="1.6" />
        <path d="M640 0V22M626 23L640 8 654 23 640 38Z" stroke="url(#council-brass)" strokeWidth="3" fill="#072240" />
        <path d="M640 14L644 23 640 32 636 23Z" fill="#ffe5a7" />
      </g>
      <path d="M145 290H1135V309H145Z" fill="url(#council-wood)" stroke="#b47839" strokeWidth="2" />
      <path d="M148 320H1132V380H148Z" fill="#161724" stroke="#734f38" strokeWidth="4" />
      <SidePanel />
      <g transform="translate(1280 0) scale(-1 1)"><SidePanel /></g>
      <ellipse cx="640" cy="530" rx="557" ry="137" fill="#030c17" opacity=".86" />
    </>
  );
});

export function HarborWindow({ t }: { t: number }) {
  // La finestra ritaglia lo stesso panorama dei titoli di coda.
  return (
    <>
      <CouncilRoom />
      <g clipPath="url(#council-bay)">
        <g transform={`translate(972 94) rotate(${12 * Math.sin(t * 1.2)})`}>
          <path d="M0 -2L-420 -68V26L0 2Z" fill="url(#council-beam)" />
          <circle r="30" fill="url(#council-amber)" />
          <circle r="3.5" fill="#fffdca" />
        </g>
      </g>
      <WindowFrame />
    </>
  );
}
