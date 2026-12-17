export function PortoAntico() {
  return (
    <>
      <defs>
        <radialGradient id="pa-sun">
          <stop stopColor="#ffffea" />
          <stop offset=".18" stopColor="#fff495" stopOpacity=".78" />
          <stop offset="1" stopColor="#ffb241" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pa-shade" x2=".94" y2=".23">
          <stop stopColor="#1b344c" stopOpacity=".63" />
          <stop offset="1" stopColor="#253453" stopOpacity=".04" />
        </linearGradient>
        <linearGradient id="pa-post">
          <stop stopColor="#ffeac5" />
          <stop offset=".33" stopColor="#a8d1d0" />
          <stop offset=".48" stopColor="#548391" />
          <stop offset="1" stopColor="#214560" />
        </linearGradient>
        <linearGradient id="pa-fabric" x1="0" x2=".54" y2="1">
          <stop stopColor="#35b3cd" />
          <stop offset=".37" stopColor="#1975a6" />
          <stop offset=".89" stopColor="#164478" />
          <stop offset="1" stopColor="#0e305a" />
        </linearGradient>
        <linearGradient id="pa-blue" x1=".2" y1="0" x2=".91" y2=".65">
          <stop stopColor="#124771" />
          <stop offset=".49" stopColor="#0a2441" />
          <stop offset="1" stopColor="#06182d" />
        </linearGradient>
        <linearGradient id="pa-gold">
          <stop stopColor="#df8941" />
          <stop offset=".28" stopColor="#ffe6a5" />
          <stop offset=".66" stopColor="#ffc465" />
          <stop offset="1" stopColor="#cc7b3b" />
        </linearGradient>
        <radialGradient id="pa-flare">
          <stop stopColor="#fffdda" />
          <stop offset=".1" stopColor="#fff2b0" stopOpacity=".99" />
          <stop offset=".54" stopColor="#ffbd72" stopOpacity=".39" />
          <stop offset="1" stopColor="#ffe7b0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pa-ink">
          <stop stopColor="#144460" />
          <stop offset=".45" stopColor="#061b33" />
          <stop offset="1" stopColor="#020e23" />
        </linearGradient>
        <linearGradient id="pa-leaf" x2="1" y2=".6">
          <stop stopColor="#2d8574" />
          <stop offset=".45" stopColor="#105564" />
          <stop offset="1" stopColor="#08283f" />
        </linearGradient>
        <image
          id="pa-school"
          href="/assets/orders/onde.webp"
          x="-32"
          y="-42"
          width="64"
          height="81"
        />
        <path id="pa-star" d="M0 -7L1 -1L8 0L1 1L0 7L-1 1L-8 0L-1 -1Z" fill="#ffffdd" />
        <g id="pa-yacht">
          <path d="M-27 0L25 -4L16 4H-18Z" fill="#174468" />
          <path d="M-27 0L25 -4L22 -1L-21 2Z" fill="#fff9cd" />
          <path d="M-16 -2L-10 -7H4L12 -3" fill="#eea868" />
          <path d="M-3 -5V-60M-22 0L-3 -58L20 -3" stroke="#255572" strokeWidth="1" fill="none" />
          <path d="M-3 -57L8 -54L-3 -51Z" fill="#ff8657" />
        </g>
        <g id="pa-bollard">
          <ellipse rx="23" ry="5" fill="#573953" opacity=".46" />
          <path
            d="M-16 0V-6L-10 -9L-8 -21L-15 -24V-29Q0 -35 15 -29V-24L9 -21L11 -9L16 -6V0Z"
            fill="url(#pa-ink)"
            stroke="#07182a"
            strokeWidth="2"
          />
          <ellipse cy="-29" rx="15" ry="4" fill="#49677a" />
          <path
            d="M-15 -29Q-10 -35 8 -32M-9 -21L-11 -9L-15 -6"
            fill="none"
            stroke="#ffc783"
            strokeWidth="1.8"
          />
        </g>
        <g id="pa-palm">
          <path d="M0 0Q82 -37 146 16Q89 -15 0 3Z" fill="#0b3346" />
          <path
            d="M3 0Q21 -26 58 -19L34 -10Q59 -23 87 -13L53 -9Q86 -15 116 -3L76 -6Q124 -1 139 12L97 2Q121 11 133 36Q104 14 95 5Q105 14 106 40Q87 12 78 1Q87 20 86 43Q66 9 65 0Q69 16 63 39L50 0Q49 21 41 36L39 0Q34 16 20 31L28 1L8 19Z"
            fill="url(#pa-leaf)"
          />
          <path
            d="M0 -1Q71 -21 142 14"
            stroke="#98bc78"
            opacity=".44"
            strokeWidth="1.3"
            fill="none"
          />
        </g>
        <g id="pa-link">
          <path d="M0 169q55 25 110 0" fill="none" stroke="#195068" strokeWidth="2.8" />
          <path d="M0 168q55 25 110 0" fill="none" stroke="#e8d699" strokeWidth=".86" />
          <rect x="-4" y="165" width="8" height="33" fill="url(#pa-post)" stroke="#203d57" />
          <rect x="-6" y="165" width="12" height="4" fill="#223850" rx="2" />
          <rect x="-5" y="164" width="9" height="1.3" fill="#ffe4aa" />
          <rect x="-7" y="195" width="14" height="4" rx="1" fill="#244456" />
        </g>
      </defs>
      <image href="/assets/eventi/porto-antico.webp" x="-720" width="2640" height="316" />
      <circle id="pa-beacon" cx="100" cy="29" r="18" fill="url(#pa-sun)" />
      <g id="pa-lift" fill="none">
        <path d="M-5 -82L-5 -12M5 -82L5 -12M0 -82V-9" stroke="#54728c" strokeWidth="1" />
        <path d="M-16 -6L-7 -13H7L16 -6V5H-16Z" fill="#ece7cf" stroke="#446e86" />
        <path d="M-16 -6H16V2H-16Z" fill="#327ba1" />
        <path d="M-9 -6V2M-3 -6V2M4 -6V2M10 -6V2" stroke="#c5e1dc" />
      </g>
      <g id="pa-skybirds" strokeLinecap="round" fill="none">
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} stroke={i < 3 ? "#244e66" : "#ffffdc"} strokeWidth="1.9" />
        ))}
      </g>
      <g id="pa-ripples">
        {Array.from({ length: 21 }, (_, i) => (
          <use
            key={i}
            href="#pa-star"
            transform={`translate(${i < 10 ? 100 + ((i * 37) % 109) : (i * 317) % 1200} ${146 + ((i * 19) % 39)}) scale(${0.32 + (i % 4) * 0.13})`}
          />
        ))}
      </g>
      <g id="pa-sail">
        <path d="M-41 4Q-20 1 43 2L26 5L-58 6Z" fill="#fffccf" opacity=".7" />
        <use href="#pa-yacht" />
        <path d="M-5 -53Q-9 -31 -26 -10L-6 -9Z" fill="#fff8d8" />
        <path d="M0 -51L0 -9L18 -8Z" fill="#ffe5ae" />
        <path d="M-5 -28L-5 -21L-20 -17L-16 -23Z" fill="#ff8250" />
      </g>
      {Array.from({ length: 25 }, (_, i) => (
        <use key={i} href="#pa-link" x={-785 + i * 110} />
      ))}
    </>
  );
}

export function Palms() {
  return (
    <g id="pa-front">
      <g fill="#163249">
        <path d="M-94 311Q-57 157 -51 -32H-12Q-15 140 -33 308Z M1232 308Q1229 89 1205 -24H1245Q1286 168 1295 318Z" />
        <path d="M-87 303Q-51 136 -44 -30H-28Q-33 137 -61 302Z M1227 -25H1243Q1281 138 1287 311H1260Q1252 66 1227 -25" fill="#284c56"/>
        <path d="M-38 17L-23 45L-42 68L-28 88L-49 113L-32 139L-52 163L-39 189L-59 214L-48 247L-70 277 M1249 20L1231 45L1254 68L1236 95L1258 118L1242 143L1261 165L1246 196L1267 217L1253 248L1276 277" fill="none" stroke="#0f2c42" opacity=".58" strokeWidth="9" />
      </g>
      <g transform="translate(0 287) scale(1.4)">
        <use href="#pa-bollard" />
      </g>
      <path
        d="M3 261Q29 296 109 327M1197 278Q1142 310 1093 322"
        fill="none"
        stroke="#562e32"
        strokeWidth="11"
      />
      <path
        d="M3 259Q29 294 109 325M1197 276Q1142 308 1093 320"
        fill="none"
        stroke="#bd8653"
        strokeWidth="6"
        strokeDasharray="4 1"
      />
      <use href="#pa-bollard" transform="translate(1191 301) scale(1.65)" />
      <g id="pa-leaves">
        <use href="#pa-palm" transform="translate(-36 -9) scale(-1.26 1.1) rotate(13)" />
        <use href="#pa-palm" transform="translate(-28 -7) scale(-1.05 1.17) rotate(49)" />
        <use href="#pa-palm" transform="translate(1229 -6) rotate(28) scale(1.3)" />
        <use href="#pa-palm" transform="translate(1239 -9) rotate(67) scale(.93)" />
        <use href="#pa-palm" transform="translate(-16 -10) rotate(31) scale(.94)" />
        <use href="#pa-palm" transform="translate(-22 0) rotate(77) scale(.8)" />
        <use href="#pa-palm" transform="translate(1229 -18) scale(-1.07 1.07) rotate(15)" />
        <use href="#pa-palm" transform="translate(1210 -5) scale(-.77 .9) rotate(63)" />
        <use href="#pa-palm" transform="translate(1215 0) scale(-1.25 .68) rotate(-8)" />
      </g>
      <path
        d="M-720 287Q-47 242 68 326H-720ZM1135 316Q1200 241 1920 303V317Z"
        fill="#082137"
        opacity=".6"
      />

    </g>
  );
}
