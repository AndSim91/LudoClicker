import { memo } from "react";
import { vectorWithDefs } from "../staticSvgCache";
import { HarborWindow } from "../../harbor/HarborWindow";
import { frameHarbor } from "../../harbor/harborGeometry";

const seat = vectorWithDefs("rd-chair");

// La tenda copre il bordo destro del vetro. Lasciamo la lampada alla sua sinistra.
const view = frameHarbor(570, -56, 570, { left: 757, top: 0, bottom: 228 });

// Le superfici immobili sono già dipinte nel fondale. Solo le quinte che
// proiettano luce, coprono gli attori o si muovono rimangono vettoriali.
export const OfficeSetting = memo(function OfficeSetting() {
  return (
    <>
      <defs>
        <linearGradient id="rd-teal">
          <stop stopColor="#0e313d" />
          <stop offset=".32" stopColor="#377f88" />
          <stop offset=".63" stopColor="#1d5e6f" />
          <stop offset="1" stopColor="#081c33" />
        </linearGradient>
        <radialGradient id="rd-dark">
          <stop offset=".53" stopColor="#030d20" stopOpacity="0" />
          <stop offset="1" stopColor="#010619" stopOpacity=".54" />
        </radialGradient>
        <radialGradient id="rd-sun">
          <stop stopColor="#fffdd4" />
          <stop offset=".19" stopColor="#ffce6b" stopOpacity=".84" />
          <stop offset=".54" stopColor="#ff923b" stopOpacity=".27" />
          <stop offset="1" stopColor="#f58032" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rd-ray">
          <stop stopColor="#fff8b6" stopOpacity=".9" />
          <stop offset=".38" stopColor="#fff8cc" stopOpacity=".49" />
          <stop offset="1" stopColor="#fdfec5" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="rd-shades">
          <stop stopColor="#2f7c82" />
          <stop offset=".13" stopColor="#15455e" />
          <stop offset=".25" stopColor="#0b2338" />
          <stop offset=".32" stopColor="#275775" />
          <stop offset=".65" stopColor="#081832" />
          <stop offset=".83" stopColor="#17405b" />
          <stop offset="1" stopColor="#091329" />
        </linearGradient>
        <linearGradient id="rd-gold" x2=".95" y2=".38">
          <stop stopColor="#8f4626" />
          <stop offset=".22" stopColor="#f8a552" />
          <stop offset=".48" stopColor="#ffe2a1" />
          <stop offset=".67" stopColor="#d49242" />
          <stop offset="1" stopColor="#77401f" />
        </linearGradient>
        <linearGradient id="rd-bottom" x2="0" y2="1">
          <stop stopColor="#010819" stopOpacity="0" />
          <stop offset="1" stopColor="#010515" stopOpacity=".72" />
        </linearGradient>
        <linearGradient id="rd-chair">
          <stop stopColor="#0a1525" />
          <stop offset=".4" stopColor="#133144" />
          <stop offset="1" stopColor="#051525" />
        </linearGradient>
        <linearGradient id="rd-screen" x2=".22" y2="1">
          <stop stopColor="#eafffb" />
          <stop offset="1" stopColor="#b0d7dc" />
        </linearGradient>
        <g id="rd-sailing">
          <path d="M-14 0L16 -2L11 2L-10 3Z" fill="#010f22" />
          <path d="M-15 -.4L15 -2" stroke="#ffdfa1" strokeWidth="1.5" />
          <path d="M-2 0V-29M-11 -3L-2 -26L12 -3M-3 -15L5 -14" stroke="#a9cee3" fill="none" strokeWidth=".8" />
          <path d="M-1 -29L6 -27L-1 -25Z" fill="#ffb265" />
          <circle cx="-2" cy="-29" r=".9" fill="#fff4bf" />
        </g>
        <g id="rd-topbranch">
          <path d="M0 0Q-7 -26 -4 -43" fill="none" stroke="#719169" strokeWidth="1.5" />
          <path
            d="M-5 -14Q-21 -12 -32 -28Q-11 -31 -5 -14M-5 -19Q-3 -38 17 -38Q14 -21 -5 -19M-6 -30Q-21 -34 -19 -49Q-5 -45 -6 -30M-5 -37Q-8 -55 3 -61Q11 -49 -5 -37"
            fill="currentColor"
          />
          <path
            d="M-5 -14L-28 -27M-4 -20L14 -37M-6 -30L-18 -47M-5 -37L3 -59"
            stroke="#93cca1"
            opacity=".17"
            fill="none"
            strokeWidth="1"
          />
        </g>
        <g id="rd-four">
          <path d="M0 -6Q.6 -.7 5 0Q.6 .7 0 6Q-.6 .7 -5 0Q-.6 -.7 0 -6" fill="#ffffdd" />
        </g>
      </defs>
      <image href="/assets/redazione/ufficio.webp" width="1200" height="316" />
      <HarborWindow view={view} lights="stars"
        glass="M757 0H1140V228H1061V210H1069V189H1009V205H1016V228H850L806 206H757Z">
        <g transform={`translate(${view.lamp.x} ${view.lamp.y})`}>
          <path className="desk-beam" d="M-2 -2L206 -22V27L-2 2Z" fill="url(#rd-ray)" opacity=".7" />
          <ellipse rx="25" ry="17" fill="url(#rd-sun)" opacity=".56" />
        </g>
      </HarborWindow>
      <g id="rd-stationery">
        <ellipse cx="730" cy="231" rx="34" ry="6" fill="#070e1c" opacity=".69" />
        <path d="M711 214L697 154" stroke="#112433" strokeWidth="5" />
        <path d="M724 213L726 154M729 213L740 162" stroke="#cf8147" strokeWidth="6" />
        <path d="M735 208L748 171" stroke="#68b7b7" strokeWidth="5" />
        <path d="M722 155L726 144L729 155Z" fill="#fee2b2" />
        <path d="M722 201L713 168" stroke="#e9ddc9" strokeWidth="4" />
        <path d="M701 186L743 186L738 227Q720 232 706 227Z" fill="url(#rd-teal)" stroke="#122d43" strokeWidth="2" />
        <path d="M703 191H743M707 223H737" fill="none" stroke="#fcb169" strokeWidth="1.3" />
        <path d="M712 196H735V210H712Z" fill="#bdad85" opacity=".76" />
        <path d="M716 201H731M716 206H726" stroke="#4b5757" strokeWidth="1.8" />
        <path d="M737 236L786 222L840 241L792 246Z" fill="#172339" />
        <path d="M732 234L789 223L835 236L792 243Z" fill="#c8c0ab" stroke="#635753" />
        <path d="M734 231L787 221L834 234L791 241Z" fill="#db9149" />
        <path d="M747 229L788 225L812 231L774 235Z" fill="#d9c8ac" />
        <path d="M776 228L822 221" stroke="#112338" strokeWidth="4" strokeLinecap="round" />
      </g>
      <g transform="matrix(1 -.01 .9 1 444 219)" fill="#b9fff4">
        <rect id="rd-key-near" x="19" y="8.4" width="8.1" height="3.3" rx=".6" opacity="0" />
        <rect id="rd-key-far" x="57" y="8.4" width="8.1" height="3.3" rx=".6" opacity="0" />
        <rect id="rd-key-enter" x="114" y="8.4" width="8.1" height="3.3" rx=".6" fill="#fffed0" opacity="0" />
      </g>
      <g className="desk-boats">
        <use href="#rd-sailing" transform="translate(811 172) scale(.81)" />
        <use href="#rd-sailing" transform="translate(837 174) scale(1.13)" />
        <use href="#rd-sailing" transform="translate(859 173) scale(.58)" />
        <use href="#rd-sailing" transform="translate(1021 180) scale(1.3)" />
      </g>
      <g className="desk-sailboat">
        <use href="#rd-sailing" transform="translate(917 202) scale(1.32)" />
        <path d="M910 168L903 195L890 194Z" fill="#c4ddda" opacity=".85" />
        <path d="M906 196L916 173L931 195Z" fill="#ffe1a6" opacity=".92" />
        <path d="M900 209L928 209M896 214H913" stroke="#65d2e6" opacity=".78" />
      </g>

      {Array.from({ length: 3 }, (_, i) => (
        <path
          key={i}
          className="desk-ripples"
          stroke={i === 0 ? "#fff0a0" : "#b9ffff"}
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".45"
          style={{ animationDelay: `${-i * 0.68}s` }}
          d={
            [
              "M856 181h8m-14 3h7m3 8h6m-15 17h17M974 174h8m-4 9h15m-4 3h6m-24 10h14m-11 13h8m-1 6h13",
              "M788 189h11m-20 11h20m62 1h9m10 17h18M958 171h6m-9 12h16m-4 9h7m-13 25h10",
              "M799 183h5m21 3h16m-7 12h5m25 14h12M937 199h6m-8 13h12m48 -21h6m-5 18h6",
            ][i]
          }
        />
      ))}
      <g className="desk-curtain">
        <path d="M1064 -16C1065 48 1098 104 1145 130C1100 199 1118 262 1081 326H1220V-22Z" fill="url(#rd-shades)" />
        <path d="M1070 -12Q1081 95 1149 129Q1104 208 1093 328" stroke="#92babc" strokeWidth="4" fill="none" />
        <path
          d="M1095 -8Q1102 88 1150 128Q1120 210 1119 325M1134 0Q1123 81 1161 129Q1145 188 1140 324"
          fill="none"
          stroke="#040e21"
          opacity=".48"
          strokeWidth="10"
        />
        <path d="M1138 120Q1163 132 1202 120V131Q1169 143 1140 132Z" fill="url(#rd-gold)" />
        <path d="M1158 134L1152 170L1161 174" fill="none" stroke="#ffd28c" strokeWidth="2" />
        <path d="M1152 158L1144 183L1156 186Z" fill="#db9752" />
      </g>

      <clipPath id="rd-pot">
        <rect width="1200" height="189" />
      </clipPath>
      <g clipPath="url(#rd-pot)">
        <g className="desk-basil">
          <use href="#rd-topbranch" transform="translate(1043 190) rotate(54) scale(1.34)" color="#1e7668" />
          <use href="#rd-topbranch" transform="translate(1041 194) rotate(-52) scale(1.12)" color="#214a4b" />
          <use href="#rd-topbranch" transform="translate(1040 191) rotate(17) scale(1.19)" color="#2a856d" />
          <use href="#rd-topbranch" transform="translate(1044 197) rotate(-21) scale(.93)" color="#409477" />
          <use href="#rd-topbranch" transform="translate(1040 198) rotate(63) scale(.79)" color="#175349" />
        </g>
      </g>
      <g stroke="#fff1ce" strokeLinecap="round" fill="none" strokeWidth="2.7">
        {[296, 301, 306].map((x, i) => (
          <path key={x} className="desk-steam" style={{ animationDelay: `${-i * 1.07}s` }} d={`M${x} 194q-6 -8 0 -15t0 -15`} />
        ))}
      </g>
      <path
        className="desk-dust"
        d="M270 151h.5m-6 -5h.3m26 19h.5m-23 23h.2m56 -24h.5m-3 -17h.5m-27 -12h.3m-22 26h.5m35 18h.3"
        stroke="#fff0b6"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  );
});

export const OfficeForeground = memo(function OfficeForeground() {
  return (
    <>
      <g id="rd-chair-seat">
        <g ref={seat}>
          <path d="M338 272Q389 265 434 280Q448 286 443 299L355 303Z" fill="#101726" stroke="#3b5567" strokeWidth="3" />
          <path d="M376 297V322" stroke="#0a1120" strokeWidth="18" />
          <path d="M323 227L343 296L384 305" stroke="#061427" fill="none" strokeLinecap="round" strokeWidth="12" />
          <path
            d="M312 201Q321 185 351 187Q369 188 375 201L393 269Q393 285 368 288L336 287Q325 281 324 268Z"
            fill="url(#rd-chair)"
            stroke="#071329"
            strokeWidth="4"
          />
          <path
            d="M319 207Q326 190 354 192Q367 193 371 211L385 264Q382 276 367 277L338 276Z"
            stroke="#405663"
            fill="#18354a"
            strokeWidth="2"
          />
          <path d="M319 208Q320 195 340 193" stroke="#eda669" strokeWidth="2" fill="none" />
          <path d="M323 211L338 267Q357 277 381 263" fill="none" stroke="#5d8896" opacity=".8" strokeWidth="1.5" strokeDasharray="3 4" />
          <path d="M384 291L382 247Q381 244 391 244H428" stroke="#050d1c" strokeWidth="11" strokeLinejoin="round" fill="none" />
          <path d="M384 245H427" stroke="#516470" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>

      <rect width="1200" height="316" fill="url(#rd-dark)" opacity=".43" />
      <path d="M0 0H1200V36Q843 1 540 1Q125 9 0 42Z" fill="#02102a" opacity=".14" />
      <rect y="257" width="1200" height="60" fill="url(#rd-bottom)" />
      <g transform="translate(18 291)">
        <use href="#rd-topbranch" transform="rotate(33) scale(2.24)" color="#092337" />
        <use href="#rd-topbranch" transform="rotate(72) scale(2.32)" color="#031528" />
        <use href="#rd-topbranch" transform="rotate(-9) scale(2.76)" color="#041322" />
        <use href="#rd-topbranch" transform="rotate(116) scale(2.32)" color="#020d1b" />
        <path d="M-25 -10H47L44 36H-25Z" fill="#050c19" />
      </g>
      <g transform="translate(1138 302)">
        <path d="M-80 19V-17H-10L12 21H-80Z" fill="#030f22" stroke="#142f43" strokeWidth="4" />
        <use href="#rd-topbranch" transform="rotate(-59) scale(1.64)" color="#08192a" />
        <use href="#rd-topbranch" transform="rotate(30) scale(2.4)" color="#040e1c" />
      </g>
    </>
  );
});
