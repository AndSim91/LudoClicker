import type { Ref } from "react";
import { REACTIONS } from "./socialMotion";
import { DemoBout, type ShowFrame } from "../DemoBout";
import { FollowerCounter } from "./FollowerCounter";

export function Headset() {
  return (
    <g id="rd-headset" opacity="0">
      <path d="M-5 96C-6 87 2.8 85.4 6 91.4" fill="none" stroke="#01091a" strokeWidth="2.1" />
      <path d="M-5.3 95C-5.3 88.3 1 86.3 5.2 90.3" fill="none" stroke="url(#rd-band)" strokeWidth=".58" />
      <path d="M-4.9 98.4Q-2.9 104.5 5.8 101" fill="none" stroke="#020916" strokeWidth="1.1" />
      <path d="M-4.9 98.4Q-2.9 104.5 5.8 101" fill="none" stroke="#9bbac6" strokeWidth=".29" />
      <rect
        x="4.3"
        y="100"
        width="3.3"
        height="1.7"
        rx=".8"
        fill="#060d1f"
        stroke="#86d5e0"
        strokeWidth=".23"
        transform="rotate(-17 5 101)"
      />
      <g transform="rotate(-8 -4 96)">
        <rect x="-7.7" y="92.2" width="6.8" height="8.5" rx="3" fill="#030f22" stroke="#6980ab" strokeWidth=".4" />
        <rect x="-7.6" y="92.6" width="5.6" height="7.5" rx="2.6" fill="#283058" stroke="url(#rd-rgb)" strokeWidth=".63" />
        <rect x="-6.9" y="93.35" width="4.2" height="6" rx="1.9" fill="#0d1433" />
        <use href="#rd-school" transform="translate(-4.75 96.35) scale(.046)" />
      </g>
    </g>
  );
}

export function SocialStudio({ clipRef, followers }: { clipRef: Ref<ShowFrame>; followers?: number }) {
  return (
    <>
      <defs>
        <linearGradient id="rd-rgb" x1="0" x2="1" y1="0" y2=".24">
          <stop stopColor="#ff899c" />
          <stop offset=".31" stopColor="#d47bff" />
          <stop offset=".65" stopColor="#6c94ff" />
          <stop offset="1" stopColor="#5dfff5" />
        </linearGradient>
        <linearGradient id="rd-band" x1=".2" y1=".04" x2=".8" y2="1">
          <stop stopColor="#80fefc" />
          <stop offset=".41" stopColor="#e4ffff" />
          <stop offset=".7" stopColor="#fff5fc" />
          <stop offset="1" stopColor="#ff87d9" />
        </linearGradient>
        <radialGradient id="rd-lilac">
          <stop stopColor="#e195ff" stopOpacity=".85" />
          <stop offset=".42" stopColor="#b048fc" stopOpacity=".38" />
          <stop offset="1" stopColor="#984bfe" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rd-reelglow">
          <stop stopColor="#fbf5ff" stopOpacity="0" />
          <stop offset=".36" stopColor="#46e7ff" stopOpacity=".06" />
          <stop offset=".62" stopColor="#7fefff" stopOpacity=".57" />
          <stop offset=".7" stopColor="#b2edff" stopOpacity=".22" />
          <stop offset="1" stopColor="#82bdff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rd-studio" x2="0" y2="1">
          <stop stopColor="#0b1638" />
          <stop offset=".64" stopColor="#325b83" />
          <stop offset="1" stopColor="#142356" />
        </linearGradient>
        <linearGradient id="rd-post" x2=".75" y2="1">
          <stop stopColor="#ffb675" />
          <stop offset=".42" stopColor="#ff627b" />
          <stop offset="1" stopColor="#ed3d9b" />
        </linearGradient>
        <linearGradient id="rd-concert" x2=".15" y2="1">
          <stop stopColor="#4df0ef" stopOpacity=".72" />
          <stop offset=".87" stopColor="#52f4ff" stopOpacity="0" />
        </linearGradient>
        <path id="rd-love" d="M0 -6C-11 -19 -22 -3 0 11C22 -3 11 -19 0 -6Z" fill="url(#rd-post)" stroke="#ffedef" strokeWidth="1.25" />
        <clipPath id="rd-screen-mask">
          <rect x="7" y="8" width="196" height="115" rx="3" />
        </clipPath>
        <clipPath id="rd-vertical">
          <rect x="-32" y="-56" width="64" height="112" rx="7" />
        </clipPath>
        <clipPath id="rd-footage">
          <rect x="7" y="8" width="196" height="86" />
        </clipPath>

        <radialGradient id="rd-turquoise">
          <stop stopColor="#a4fff8" stopOpacity=".76" />
          <stop offset=".26" stopColor="#35e4e9" stopOpacity=".41" />
          <stop offset="1" stopColor="#00dedc" stopOpacity="0" />
        </radialGradient>
        <image id="rd-school" href="/assets/orders/onde.webp" x="-32" y="-42" width="64" height="81" />
        <g id="rd-bout-art" className="social-clip">
          <rect x="-130" y="0" width="350" height="205" fill="url(#rd-studio)" />
          <path d="M-80 126H160V167H-80Z" fill="#204866" />
          <path d="M-80 126H159" stroke="#6980ab" strokeWidth="1.3" />
          <path d="M-45 72H-34L45 154H-28Z M-15 72H-8L66 154H5Z" fill="url(#rd-concert)" opacity=".62" />
          <path d="M115 72H125L96 153H39Z M80 72H89L75 152H10Z" fill="url(#rd-concert)" opacity=".4" />
          <ellipse cx="93" cy="112" rx="77" ry="76" fill="url(#rd-lilac)" opacity=".64" />
          <ellipse cx="-5" cy="124" rx="68" ry="63" fill="url(#rd-turquoise)" opacity=".52" />
          <ellipse cx="38" cy="144" rx="79" ry="13" stroke="#84c9d1" strokeWidth="1.4" fill="#0b243f" fillOpacity=".41" />
          <g opacity=".25" transform="translate(38 144) scale(.67 .15)">
            <use href="#rd-school" />
          </g>
          <DemoBout ref={clipRef} />
        </g>
      </defs>

      <g id="rd-studio-light" opacity="0">
        <ellipse cx="481" cy="49" rx="252" ry="134" fill="url(#rd-lilac)" opacity=".63" />
        <ellipse cx="694" cy="111" rx="213" ry="189" fill="url(#rd-turquoise)" opacity=".5" />
        <ellipse cx="485" cy="248" rx="422" ry="53" fill="url(#rd-lilac)" opacity=".28" />
        <ellipse cx="761" cy="230" rx="135" ry="26" fill="url(#rd-turquoise)" opacity=".65" />
        <g fill="none" strokeLinecap="round">
          <path d="M410 24H651M97 262H857" stroke="url(#rd-rgb)" strokeWidth="12" opacity=".14" />
          <path d="M410 24H651M97 262H857" stroke="url(#rd-rgb)" strokeWidth="6" opacity=".36" />
          <path d="M410 24H651M97 262H857" stroke="url(#rd-rgb)" strokeWidth="2.4" />
          <path d="M457 239L610 236" stroke="url(#rd-rgb)" strokeWidth="2.5" />
        </g>
      </g>
      <g id="rd-camera" opacity="0">
        <path d="M554 64V73H589V64" fill="#21324b" stroke="#7eaace" strokeWidth="1.6" />
        <rect x="540" y="44" width="61" height="23" rx="10" fill="#0a1126" stroke="#7ca0bd" strokeWidth="2.2" />
        <rect x="545" y="47" width="50" height="16" rx="7" fill="#162844" />
        <circle cx="570" cy="55" r="11" fill="#060e27" stroke="#5286ad" strokeWidth="2" />
        <circle cx="570" cy="55" r="6.8" fill="#1d2559" stroke="#ae8feb" />
        <circle cx="570" cy="55" r="4.3" fill="#080e27" />
        <circle cx="572" cy="52.5" r="2" fill="#cdfdfa" />
        <circle id="rd-record" cx="589" cy="55" r="2.5" fill="#78fff2" />
      </g>
      <g transform="matrix(1 -.012 -.026 1 472 71)" clipPath="url(#rd-screen-mask)">
        <g id="rd-video">
          <rect x="7" y="8" width="196" height="115" fill="#071328" />
          <g clipPath="url(#rd-footage)">
            <use href="#rd-bout-art" transform="translate(67 -65)" />
          </g>
          <g stroke="#c7ffff" strokeWidth="1.8" fill="none" opacity=".73">
            <path d="M15 27V16H26M184 16H195V27M15 75V86H26M184 86H195V75" />
          </g>
          <circle id="rd-rec" cx="26" cy="26" r="4.8" fill="#ff5577" />
          <rect x="7" y="94" width="196" height="29" fill="#0b1128" />
          <path d="M16 101L28 108L16 115Z" fill="#defdff" />
          <g strokeWidth="9">
            <path d="M35 103H64M92 103H116" stroke="#4cb2cf" />
            <path d="M67 103H89M119 103H152" stroke="#af75ed" />
          </g>
          <path d="M36 115H152" stroke="#169d96" strokeWidth="6" />
          <path
            d="M38 115H43L46 113L48 117L52 114L57 116L63 114L68 116L76 115L80 113L82 117L87 114L91 116L94 114L99 115H107L110 113L113 117L117 113L119 115H127L130 114L134 117L138 113L142 116L149 115"
            stroke="#8ff8d8"
            strokeWidth="1.1"
            fill="none"
          />
          <path id="rd-scrub" d="M-3 96H3L0 101ZM0 100V121" stroke="#ffdc90" strokeWidth="2.3" fill="#ffdc90" />
          <g id="rd-post-button">
            <rect x="159" y="97" width="38" height="22" rx="6" fill="url(#rd-post)" />
            <path d="M164 106L190 100L184 115L178 110L175 114V109Z" fill="#fff" />
            <path d="M175 109L188 102" stroke="#bc3273" strokeWidth="1.3" />
          </g>
          <g id="rd-published">
            <rect x="7" y="93" width="196" height="31" fill="#09686f" />
            <circle cx="47" cy="108" r="10.5" fill="#acffe5" />
            <path d="M42 108L46 112L53 104" stroke="#007776" fill="none" strokeWidth="3" strokeLinecap="round" />
            <text x="66" y="114" fill="#defff5" className="game-text" fontSize="17" fontWeight="700">
              Pubblicato
            </text>
          </g>
        </g>
      </g>

      <g id="rd-stand" opacity="0">
        <PhoneStand />
        {followers !== undefined && <FollowerCounter followers={followers} />}
      </g>
    </>
  );
}

function PhoneStand() {
  return (
    <g strokeLinecap="round">
      <ellipse cx="790" cy="236" rx="56" ry="8" fill="#0b0c1a" opacity=".69" />
      <path d="M745 235Q745 224 788 224Q831 224 831 235V239H745Z" fill="#0a1525" stroke="#253956" strokeWidth="2" />
      <ellipse cx="788" cy="232" rx="42" ry="6.8" fill="#243754" stroke="#507395" strokeWidth="1.7" />
      <ellipse cx="788" cy="233" rx="21" ry="3" fill="#07172c" />
      <g id="rd-mast">
        <path d="M788 231V112" stroke="#0c1022" strokeWidth="14" />
        <path d="M784 230V112" stroke="#6b8cac" strokeWidth="3" />
        <path d="M778 220H798V228H778Z" fill="#0d1930" />
        <g transform="translate(788 132)">
          <circle r="77" fill="#092641" fillOpacity=".26" stroke="#07152a" strokeWidth="14" />
          <circle r="77" fill="none" stroke="#476982" strokeWidth="8" />
          <g id="rd-rim-lit">
            <circle r="126" fill="url(#rd-reelglow)" />
            <circle r="77" fill="none" stroke="url(#rd-band)" strokeWidth="9" strokeDasharray="116.96 4" transform="rotate(43)" />
            <circle r="77" fill="none" stroke="#fff" strokeWidth="3.3" opacity=".74" />
          </g>
          <path d="M-7 72H7V84H-7Z" fill="#121832" stroke="#6597b4" strokeWidth="1.3" />
          <g id="rd-phone">
            <path d="M-38 -32V-12M38 -21V-9" stroke="#6593a3" strokeWidth="4" />
            <rect x="-37" y="-62" width="74" height="124" rx="12" fill="#060f24" stroke="url(#rd-band)" strokeWidth="1.7" />
            <g clipPath="url(#rd-vertical)">
              <rect x="-32" y="-56" width="64" height="112" fill="url(#rd-studio)" />
              <g id="rd-phone-logo">
                <circle r="45" fill="url(#rd-lilac)" opacity=".86" />
                <use href="#rd-school" transform="translate(0 -3) scale(.58)" />
                <rect x="-21" y="31" width="42" height="3" rx="1.5" fill="#111633" />
                <rect id="rd-loading" x="-21" y="31" width="0" height="3" rx="1.5" fill="#95ffff" />
              </g>
              <g id="rd-posted">
                <use href="#rd-bout-art" transform="translate(-21 -63) scale(.55)" />
                <path d="M-32 -54H32V-35H-32Z M-32 31H32V56H-32Z" fill="#061528" />
                <use href="#rd-school" transform="translate(-23 -42) scale(.14)" />
                <path d="M-14 -42H14M-25 46H10" stroke="#e0eefa" strokeWidth="3" />
                <path d="M-25 37H24" stroke="#397492" strokeWidth="2.3" />
                <path id="rd-length" d="M-25 37H24" stroke="#ff93bf" strokeWidth="2.3" />
                <use href="#rd-love" id="rd-tiny-heart" transform="translate(20 46) scale(.5)" />
              </g>
            </g>
            <rect x="-11" y="-58" width="22" height="5.6" rx="2.8" fill="#02091a" />
            <circle cx="6" cy="-55.4" r="1.4" fill="#22547a" />
          </g>
        </g>
      </g>
    </g>
  );
}

export function Reactions() {
  return (
    <g id="rd-likes">
      <defs>
        <g id="rd-follow">
          <rect x="-26" y="-13" width="52" height="26" fill="#dc4269" rx="12" stroke="#ffc6bb" strokeWidth="1.5" />
          <path d="M-8 12H3L-9 19Z" fill="#dc4269" />
          <text x="5" y="5" fill="#fffce1" className="game-text" fontSize="15" fontWeight="700">
            +1
          </text>
          <path d="M-18 6Q-18 -1 -12 -1Q-6 -1 -6 6Z" fill="#fff5dd" />
          <circle cx="-12" cy="-5.5" r="3.8" fill="#fff5dd" />
        </g>
      </defs>
      {Array.from({ length: REACTIONS }, (_, i) => (
        <use key={i} id={"rd-like-" + i} href={i % 3 === 2 ? "#rd-follow" : "#rd-love"} opacity="0" />
      ))}
      <ellipse id="rd-reel-flash" cx="788" cy="132" rx="86" ry="90" fill="url(#rd-turquoise)" opacity="0" />
    </g>
  );
}
