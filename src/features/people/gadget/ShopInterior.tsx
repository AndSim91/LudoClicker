import type { ShopSetup } from "./shopModel";
import { ShopWindow } from "./ShopWindow";
import { vectorWithDefs } from "../staticSvgCache";

const storefront = vectorWithDefs("bg-column", "bg-teal", "bg-gold", "bg-wood", "bg-awningunit");

export function ShopInterior({ setup }: { setup: ShopSetup }) {
  const { orders, online, booth, design, lab } = setup;
  return (
    <>
      <defs>
        <g id="bg-column">
          <path d="M-16 0H16V309H-16Z" fill="url(#bg-teal)" stroke="#071a2a" strokeWidth="3" />
          <path d="M-8 9V288M9 10V278" stroke="#32687d" strokeWidth="2.5" />
          <path d="M-5 35V264M5 35V264" stroke="#081e2b" strokeWidth="3" />
          <path d="M-18 280H18L21 316H-21Z" fill="url(#bg-teal)" stroke="#0a1823" strokeWidth="2" />
          <path
            d="M-18 277H18M-19 289H19M-16 24H16M-18 15H18M-16 267H16"
            stroke="url(#bg-gold)"
            strokeWidth="5"
          />
          <path d="M0 49L4 63L0 77L-4 63Z" fill="#c8954c" />
        </g>
        <g id="bg-awningunit">
          <path
            d="M0 -1H56V19Q42 35 28 19Q14 35 0 19Z"
            fill="#0b1828"
            opacity=".8"
            transform="translate(0 6)"
          />
          <path d="M0 -1H28V17Q14 34 0 17Z" fill="#237587" />
          <path d="M28 -1H56V17Q42 34 28 17Z" fill="#ffe5ab" />
          <path d="M0 11H56V17Q42 34 28 17Q14 34 0 17Z" fill="#431421" opacity=".28" />
          <path d="M0 18Q14 35 28 18Q42 35 56 18" fill="none" stroke="#ffc179" strokeWidth="1.7" />
        </g>
        <g id="bg-frame">
          <rect
            x="-32"
            y="-35"
            width="64"
            height="70"
            rx="3"
            fill="#3c2029"
            stroke="#160e22"
            strokeWidth="4"
          />
          <rect
            x="-28"
            y="-31"
            width="56"
            height="62"
            rx="1"
            fill="#f3b86e"
            stroke="#b65c39"
            strokeWidth="2"
          />
          <path d="M-23 27V-27H23V27Z" fill="#252641" />
          <circle cy="-5" r="15" fill="#dc5640" />
          <path d="M-22 8Q-15 -1 -3 8T22 4V23H-22Z" fill="#36878d" />
          <path d="M-21 12Q-10 4 0 12T21 8M-10 18H9" stroke="#ffe2a5" strokeWidth="2" fill="none" />
          <use href="#bg-crest" transform="translate(0 -7) scale(.67)" />
        </g>
        <g id="bg-bagshape">
          <path d="M-22 6Q-25 -34 0 -33Q23 -32 21 5" fill="none" stroke="#efb559" strokeWidth="5" />
          <path d="M-41 -2H32L40 61H-43Z" fill="url(#bg-panel)" stroke="#081626" strokeWidth="2.4" />
          <path d="M31 -2L43 4L51 58L40 61Z" fill="#29778a" stroke="#112337" strokeWidth="2.5" />
          <path d="M-40 1H31M-41 56H37" stroke="#e9b65b" strokeWidth="3" />
          <use href="#bg-crest" transform="translate(-2 26) scale(1.05)" />
          <path d="M-25 43Q-16 39 -5 45T21 41Q14 52 -7 48T-25 43" fill="#46b2bd" />
          <path d="M-20 8Q-25 -26 -2 -27Q19 -26 19 8" stroke="#fdd182" strokeWidth="3" fill="none" />
        </g>
        <g id="bg-hanger" fill="none" stroke="#e7ae65" strokeWidth="2">
          <path d="M-4 -5C-3 -10 6 -9 5 -4Q5 -1 0 1V5L-28 17H28L0 5" />
        </g>
        <g id="bg-parcel">
          <use href="#bg-packet" />
          <path d="M-30 -22H26V3H-30Z" fill="#143a4d" />
          <use href="#bg-crest" transform="translate(-3 -10) scale(.51)" />
        </g>
      </defs>
      <path d="M289 -5H1399V319H270V295H289Z" fill="#111627" />
      <path d="M321 0H1188V305H321Z" fill="url(#bg-warm)" />
      <rect x="321" width="880" height="269" fill="url(#bg-bricks)" opacity=".64" />
      <path d="M1180 0H1390V316H1180Z" fill="#321f30" />
      <path d="M1179 0H1398V316H1179Z" fill="url(#bg-bricks)" />
      <use href="#bg-shutter" transform="translate(1276 57) scale(2.6 3.5)" />
      <path d="M918 7H1182V212H918Z" fill="#120f23" opacity=".5" />
      {!orders && !online && (
        <g id="bg-backwall">
          <path d="M1006 28H1164V180H1006Z" fill="#281825" stroke="#69382d" strokeWidth="5" />
          {Array.from({ length: 7 }, (_, i) => (
            <g key={i} transform={`translate(${1015 + i * 19} 119)`}>
              <rect
                y={-32 - ((i * 13) % 33)}
                width="15"
                height={32 + ((i * 13) % 33)}
                rx="2"
                fill={["#86402c", "#265563", "#4a3435", "#9f5e32"][i % 4]}
              />
              <rect x="2" y={-24 - ((i * 13) % 33)} width="11" height="3" fill="#dea657" />
            </g>
          ))}
          <g transform="translate(1110 27)">
            <path d="M-31 0H31V83L0 97L-31 83Z" fill="#eed7af" stroke="#43202a" strokeWidth="3" />
            <path d="M-7 0H7V94L0 97L-7 94ZM-31 38H31V53H-31Z" fill="#c33d31" />
            <path d="M-25 4V79L0 90L25 79V4" stroke="#b06a3f" fill="none" strokeWidth="1.6" />
            <path d="M-37 1H37" stroke="url(#bg-gold)" strokeWidth="6" />
          </g>
          <path d="M1006 125H1163M1006 204H1163" stroke="url(#bg-wood)" strokeWidth="11" />
          <path d="M1011 122H1157M1011 199H1157" stroke="#e7aa65" strokeWidth="2" />
          <use href="#bg-packet" transform="translate(1113 195) scale(1.06)" />
        </g>
      )}

      <ShopWindow setup={setup} />
      <g key={String(booth > 0)} ref={storefront} strokeLinecap="round" strokeLinejoin="round">
        <use href="#bg-column" transform="translate(307)" />
        <use href="#bg-column" transform="translate(594)" />
        <use href="#bg-column" transform="translate(1183)" />
        <path d="M605 0H1173V20H605Z" fill="url(#bg-wood)" />
        <path d="M607 22H1174" stroke="#171324" strokeWidth="9" />
        <path d="M609 22H1172" stroke="#ca8143" strokeWidth="3" />
        {booth > 0 && (
          <g id="bg-awning">
            {Array.from({ length: 10 }, (_, i) => (
              <use key={i} href="#bg-awningunit" x={610 + 56 * i} />
            ))}
          </g>
        )}
      </g>
      {!design && (
        <g id="bg-notes">
          <g transform="translate(915 102) rotate(7)">
            <path d="M-50 -54H47L53 50L-51 54Z" fill="#251622" opacity=".56" transform="translate(4 7)" />
            <path d="M-50 -54H47L53 50L-51 54Z" fill="#f3c27b" stroke="#e6ab59" strokeWidth="2.5" />
            <path d="M-43 -47H39V44H-43Z" fill="#194760" />
            <path
              d="M-37 -29H33M-37 26H33M-28 -37V32M23 -37V32M-36 37H-9M19 36H33"
              stroke="#56899a"
              strokeWidth="1.7"
              fill="none"
            />
            <path
              d="M-27 21Q-13 13 -7 -28Q-4 -1 9 10Q-4 9 -7 18Q-16 7 -27 21ZM-18 17Q-30 20 -11 25M8 13Q23 19 2 24"
              fill="none"
              stroke="#c6ecdc"
              strokeWidth="2.1"
            />
            <circle cy="-47" r="5" fill="#ff613b" stroke="#7f392b" strokeWidth="1.7" />
            <path d="M24 24H63V58H24Z" transform="rotate(-16 24 24)" fill="#ff8054" />
            <path d="M34 33L40 40L55 16" stroke="#722d36" strokeWidth="3" fill="none" />
          </g>
          <path d="M1016 139L1047 134L1053 167L1022 170Z" fill="#fcac49" />
          <path d="M1023 145L1040 142M1026 153L1038 151" stroke="#883839" strokeWidth="3" />
          <path d="M1053 139L1083 145L1080 178L1048 173Z" fill="#f58858" />
        </g>
      )}
      {lab > 0 && (
        <g id="bg-revision">
          <path d="M720 44H848V116H720Z" fill="#502832" stroke="#8b4e33" strokeWidth="4" />
          <path d="M726 61H843" stroke="url(#bg-metal)" strokeWidth="7" />
          <path d="M745 56V93M784 58L775 97M780 58L795 95M828 54L819 97" stroke="#141628" strokeWidth="10" />
          <path d="M745 54V89M784 58L774 94M780 58L795 93M828 54L819 92" stroke="#bbb69f" strokeWidth="5" />
          <path d="M745 74V93M780 78L774 96M788 79L795 95M824 74L819 96" stroke="#133d4c" strokeWidth="10" />
          <path d="M745 74V91M780 78L774 94M788 79L795 93M824 74L819 94" stroke="#349897" strokeWidth="5.5" />
        </g>
      )}
      {design > 0 && (
        <g id="bg-printer">
          <rect
            x="862"
            y="43"
            width="128"
            height="163"
            rx="9"
            fill="#0f182a"
            stroke="#a98968"
            strokeWidth="3"
          />
          <rect
            x="868"
            y="48"
            width="116"
            height="145"
            rx="5"
            fill="url(#bg-panel)"
            stroke="#385467"
            strokeWidth="2"
          />
          <rect
            x="878"
            y="62"
            width="96"
            height="104"
            fill="#101c33"
            rx="4"
            stroke="#020816"
            strokeWidth="2.7"
          />
          <path d="M886 65V160M964 65V160" stroke="url(#bg-metal)" strokeWidth="4.3" />
          <path d="M886 151L892 143H957L964 151V157H886Z" fill="#389ba7" />
          <path d="M888 152H962" stroke="#94fff5" strokeWidth="3" />
          <g id="bg-printModel" clipPath="url(#bg-printMask)">
            <use id="bg-printHere" transform="translate(924 122) scale(.53)" />
          </g>
          <clipPath id="bg-printMask">
            <rect id="bg-mask" x="886" y="106" width="80" height="46" />
          </clipPath>
          <g id="bg-carriage">
            <path d="M882 -5H969M882 3H969" stroke="#849ba3" strokeWidth="4" />
            <g id="bg-extruder">
              <path d="M-5 6H5L1 15H-2Z" fill="url(#bg-gold)" />
              <rect
                x="-11"
                y="-13"
                width="22"
                height="23"
                rx="3"
                fill="#1e3d48"
                stroke="#64bac2"
                strokeWidth="1.6"
              />
              <circle r="6.4" cy="-2" fill="#081a2a" stroke="#bde9de" strokeWidth="1.3" />
              <path d="M-3 -2H3M0 -5V1" stroke="#609598" strokeWidth="1.8" />
              <ellipse id="bg-hot" cy="14" rx="24" ry="18" fill="url(#bg-blue)" />
            </g>
          </g>
          <path d="M895 169H957V188H895Z" fill="#112239" stroke="#598491" strokeWidth="1.7" />
          <path d="M902 179H937" stroke="#102337" strokeWidth="6" />
          <rect id="bg-machine" x="902" y="177" width="24" height="4" rx="2" fill="#29fcd9" />
          <circle cx="947" cy="179" r="5" fill="#f89841" />
          <path d="M878 65H906L878 114ZM974 99V115L943 165H930Z" fill="#acf8fc" opacity=".11" />
        </g>
      )}
      {(orders > 0 || online > 0) && (
        <g id="bg-terminal">
          <rect
            x="1008"
            y="49"
            width="144"
            height="101"
            rx="9"
            fill="#171c2a"
            stroke="#d7a671"
            strokeWidth="3"
          />
          <rect x="1016" y="57" width="128" height="79" rx="3" fill="#153c50" />
          {orders > 0 && (
            <g id="bg-orders">
              <path d="M1017 57H1143V69H1017Z" fill="#2c7381" />
              <path d="M1023 62H1054M1134 62H1137" stroke="#84e0d9" strokeWidth="3" />
              <g id="bg-slips">
                {Array.from({ length: orders }, (_, i) => (
                  <g key={i} transform={`translate(1023 ${76 + i * 12})`}>
                    <rect y="-3" width="6" height="6" rx="1" fill="#82e9c6" />
                    <rect className="slip" x="11" y="-2.5" width="35" height="4" rx="1" fill="#76abb3" />
                  </g>
                ))}
              </g>
            </g>
          )}
          <path d="M1057 152H1102L1107 167H1052Z" fill="#222b37" />
          <path d="M1037 167H1124" stroke="url(#bg-metal)" strokeWidth="6" />
          {orders > 0 && <use href="#bg-packet" transform="translate(1043 208)" />}
          {orders > 0 && <use href="#bg-packet" transform="translate(1116 207) scale(1.08)" />}
          {online > 0 && (
            <g id="bg-online">
              {!orders && <use href="#bg-crest" transform="translate(1046 96) scale(1.3)" />}
              <path d="M1023 128H1071" stroke="#10273c" strokeWidth="4" />
              <path d={`M1023 128h${online * 5.25}`} stroke="#6be7dc" strokeWidth="3" />
              <use href="#bg-parcel" transform="translate(1105 161) scale(.87)" />
              <path d="M1080 72H1139V132H1080Z" fill="#f3dbad" />
              <use id="bg-webProduct" transform="translate(1110 96) scale(.49)" />
              <rect x="1088" y="120" width="42" height="6" rx="3" fill="#218285" />
              <g id="bg-alert">
                <circle cx="1139" cy="58" r="18" fill="#ff6551" stroke="#472638" strokeWidth="3" />
                <path
                  d="M1128 50H1132L1136 60H1145L1148 53H1134M1137 65H1138M1145 65H1146"
                  stroke="#fff9de"
                  strokeWidth="2.9"
                  fill="none"
                />
              </g>
            </g>
          )}
        </g>
      )}
      <g id="bg-light">
        <path d="M774 -10V28" stroke="#201829" strokeWidth="5" />
        <path d="M746 59L624 223H926L804 59Z" fill="url(#bg-suncone)" />
        <path
          d="M732 57L743 42L762 34V27H786V34L807 42L818 57Z"
          fill="url(#bg-teal)"
          stroke="#2f1825"
          strokeWidth="3"
        />
        <path d="M751 40L762 36M743 48H798M732 56H818" stroke="url(#bg-gold)" strokeWidth="3" />
        <ellipse cx="775" cy="59" rx="40" ry="4.6" fill="#fff5a2" />
        <ellipse cx="775" cy="62" rx="110" ry="57" fill="url(#bg-amber)" opacity=".84" />
      </g>
      <g id="bg-dust">
        {Array.from({ length: 26 }, (_, i) => (
          <circle
            key={i}
            cx={619 + ((i * 113) % 337)}
            cy={40 + ((i * i * 31) % 159)}
            r={0.54 + ((i * 1.78) % 1.27)}
            fill="#ffe9a1"
          />
        ))}
      </g>
    </>
  );
}
