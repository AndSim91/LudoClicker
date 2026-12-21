import { vectorWithDefs } from "../staticSvgCache";
import { AthleteFigure } from "../AthleteFigure";
import { SportLight } from "../AthleteLights";
import { sectorStaff } from "../sectorStaff";
import { POSES } from "../athletePoses";
import { EventsRollup } from "../EventsRollup";
import type { EventSetup } from "./eventSetup";

const sidewalls = vectorWithDefs("pa-fabric", "pa-blue");
const { host, helper } = sectorStaff;

function Counter({ setup }: { setup: EventSetup }) {
  return (
    <>
      <g id="pa-counter">
        <ellipse cx="338" cy="247" rx="92" ry="8" fill="#3c3540" opacity=".55" />
        <path
          d="M259 194L393 245M415 194L282 245M255 191L252 245M420 191L424 245"
          fill="none"
          stroke="#273448"
          strokeWidth="5"
        />
        <path
          d="M248 188L262 181H410L427 188V195H248Z"
          fill="#6c412e"
          stroke="#2b3044"
          strokeWidth="1.8"
        />
        <path d="M248 188L262 181H410L427 188Z" fill="#d39a61" />
        {!setup.branded && (
          <g id="pa-cloth">
            <path
              d="M249 192H427L430 244Q403 247 379 245Q330 243 305 246Q263 249 245 245Z"
              fill="url(#pa-fabric)"
              stroke="#063654"
              strokeWidth="1.6"
            />
            <path d="M252 193L263 244H255ZM420 193L410 245H419Z" fill="#041f36" opacity=".38" />
            <path
              d="M248 238Q287 243 322 239T428 238"
              fill="none"
              stroke="#f8c763"
              strokeWidth="2"
            />
            <use href="#pa-school" transform="translate(337 217) scale(.54)" />
          </g>
        )}
        {setup.branded && (
          <g id="pa-station">
            <path
              d="M245 190H431L425 246H249Z"
              fill="url(#pa-blue)"
              stroke="#10445a"
              strokeWidth="1"
            />
            <g fill="#1eabbe">
              <use href="#pa-crest" transform="translate(247 239) scale(.54 .82)" />
              <use href="#pa-crest" transform="translate(427 239) scale(-.54 .82)" />
            </g>
            <use href="#pa-school" transform="translate(337 218) scale(.63)" />
            <path d="M248 243H425M246 193H429" stroke="url(#pa-gold)" strokeWidth="2.5" />
          </g>
        )}
        <path d="M261 187L268 180H291L285 188Z" fill="#eadebe" stroke="#ab6844" strokeWidth="2" />
        <path d="M261 182L268 177H291L285 183Z" fill="#fff7de" />
        <path d="M267 181L272 178H284L279 181Z" fill="#1d7f9d" />
        {setup.qr && (
          <g id="pa-qr" transform="translate(-85 0)">
            <path d="M363 188L372 159H388L396 188Z" fill="#2b6278" />
            <path
              d="M362 188L365 158H389L387 188Z"
              fill="#fff4d5"
              stroke="#133344"
              strokeWidth="1.5"
            />
            <path d="M367 162H385" stroke="#14788d" strokeWidth="2.5" />
            <path
              fill="#041532"
              d="M367 166h6v6h-6z M379 166h5v6h-5z M367 178h6v5h-6z M375 166h2v3h-2z M374 171h3v3h4v2h-6z M375 178h4v5h-2v-3h-2z M367 174h5v2h-5z M381 178h3v2h-3z M381 181h2v2h-2z"
            />
            <g id="pa-scan">
              <path d="M365 167H385" stroke="#1bfff3" strokeWidth="2.1" />
              <use href="#pa-star" transform="translate(384 167) scale(.8)" />
            </g>
          </g>
        )}
        {setup.gadgets && (
          <g id="pa-booth">
            <path
              d="M392 186V176H404V186ZM404 186V167H417V186Z"
              stroke="#111d31"
              strokeWidth="2"
              fill="#24868d"
            />
            <path d="M394 179H401M406 172H415" stroke="#fde399" strokeWidth="2.3" />
            <path
              transform="translate(70 0)"
              d="M277 187L279 164L295 158L310 164L312 186Z"
              fill="url(#pa-blue)"
              stroke="#378395"
              strokeWidth="1.2"
            />
            <path
              transform="translate(70 0)"
              d="M287 166Q288 149 295 149Q301 149 303 166"
              stroke="#ffd279"
              strokeWidth="2"
              fill="none"
            />
            <use href="#pa-school" transform="translate(365 175) scale(.245)" />
          </g>
        )}
      </g>
      {setup.display && (
        <g id="pa-display">
          <path d="M425 246L448 226L483 246Z" fill="#07213f" />
          <g id="pa-sabers">
            {["#219fff", "#ff49b3", "#4affb8"].map((color, j) => (
              <SportLight
                key={color}
                kind="long"
                x={437 + j * 16}
                y={216}
                angle={10 * (j - 1)}
                extent={59}
                color={color}
                held={false}
              />
            ))}
          </g>
          <path
            d="M426 220L480 220L476 247H432Z"
            fill="url(#pa-blue)"
            stroke="#59768a"
            strokeWidth="2"
          />
          <path d="M430 226H477" stroke="#d3a66d" strokeWidth="2" />
          <use href="#pa-school" transform="translate(453 236) scale(.23)" />
        </g>
      )}
      {setup.black && (
        <g id="pa-black" transform="translate(508 249)">
          <ellipse cy="2" rx="35" ry="5.6" fill="#37334c" opacity=".41" />
          <g id="pa-black-fabric">
            <rect
              x="-26"
              y="-120"
              rx="2"
              width="52"
              height="117"
              fill="#0b0d10"
              stroke="#52617b"
              strokeWidth="1.7"
            />
            <path d="M-19 -113V-20M19 -113V-20" stroke="#556875" opacity=".5" />
            <use href="#pa-school" transform="translate(0 -72) scale(.7)" />
            <path d="M-15 -32H15M-11 -26H11" stroke="#fff8d3" strokeWidth="2.4" />
            <path d="M-26 -119H26" stroke="#aabdb9" strokeWidth="3.3" />
          </g>
          <rect x="-31" y="-7" width="62" height="7" fill="url(#pa-post)" rx="2" />
        </g>
      )}
      {setup.poster && (
        <g id="pa-poster" transform="translate(170 249)">
          <ellipse cy="2" rx="36" ry="6" fill="#37334c" opacity=".41" />
          <g id="pa-poster-fabric">
            <g transform="scale(1.81) translate(-133 -88)">
              <EventsRollup />
            </g>
          </g>
        </g>
      )}
    </>
  );
}

export function Gazebo({ setup }: { setup: EventSetup }) {
  return (
    <>
      <defs>
        <g id="pa-pole">
          <path d="M0 0V133" stroke="#0a2335" strokeWidth="9" />
          <rect x="-3.4" width="6.8" height="132" fill="url(#pa-post)" />
          <path d="M-5 5H5V16H-5ZM-6 69H6V81H-6Z" fill="#152f45" />
          <rect x="-17" y="126" width="34" height="10" rx="3" fill="#142335" />
          <path d="M-14 126L-8 122H8L15 126" fill="#475f6d" />
        </g>
        <g id="pa-fin">
          <path d="M0 0V-181" stroke="#082a43" strokeWidth="3.7" />
          <path d="M-1 -8L-11 0H11L1 -8" fill="#122d46" />
          <path
            d="M0 -196Q-47 -192 -46 -147V-45L0 -58Z"
            fill="url(#pa-blue)"
            stroke="#77dfdf"
            strokeWidth="1.3"
          />
          <path
            d="M-4 -189Q-39 -184 -41 -146L-41 -60L-35 -69L-35 -145Q-33 -179 -4 -189"
            fill="#248faa"
          />
          <path d="M-44 -58Q-17 -88 -2 -92V-84Z" fill="#ffe29a" />
          <path d="M-44 -54Q-20 -77 -2 -79V-66Z" fill="#59d3cf" />
          <use href="#pa-school" transform="translate(-20 -131) scale(.5)" />
        </g>
        <g id="pa-pinlight">
          <circle r="16" fill="url(#pa-flare)" />
          <circle r="3.5" fill="#ffffcd" />
        </g>
        <path
          id="pa-crest"
          d="M0 0Q35 -37 98 -24Q55 -22 27 -6Q72 -23 124 -12Q72 -17 22 1ZM27 6Q66 -6 106 -2Q76 1 43 7Z"
        />
      </defs>
      <path d="M201 233L491 226L713 264L366 270Z" fill="url(#pa-shade)" />
      <ellipse cx="337" cy="233" rx="169" ry="17" fill="#543646" opacity=".27" />
      {setup.branded && (
        <g id="pa-fin-left">
          <use href="#pa-fin" />
        </g>
      )}
      {setup.lit && (
        <g id="pa-fin-right">
          <use href="#pa-fin" transform="scale(-1 1)" />
        </g>
      )}
      <g id="pa-back" strokeLinejoin="round">
        <g opacity=".95">
          <use href="#pa-pole" transform="translate(235 102) scale(.8 .9)" />
          <use href="#pa-pole" transform="translate(442 102) scale(.8 .9)" />
          <path
            d="M210 228L236 107L270 118L312 81L354 119L397 90L440 121L458 97L470 222"
            stroke="#476478"
            strokeWidth="4"
            fill="none"
          />
          <path d="M218 98H460L445 145L232 145Z" fill="#041e34" opacity=".32" />
        </g>
        {setup.sides && (
          <g id="pa-sidewalls" ref={sidewalls} strokeLinejoin="round">
            <path
              d="M206 99L261 108V223L206 239Z"
              fill="url(#pa-fabric)"
              stroke="#15415b"
              strokeWidth="2"
            />
            <path
              d="M471 99L419 110V223L471 239Z"
              fill="url(#pa-blue)"
              stroke="#15415b"
              strokeWidth="2"
            />
            <path
              d="M212 228L243 155L230 201L261 159V185Z M471 220L435 180L456 214L419 199L419 222Z"
              fill="#31d3d4"
              opacity=".54"
            />
            <path d="M216 105L222 235M465 105L460 235" stroke="#d7bb79" strokeWidth="2" />
          </g>
        )}
        {setup.lit && (
          <g id="pa-banner-back">
            <path d="M249 104H428V223H249Z" fill="url(#pa-blue)" />
            <path d="M249 126H428M249 214H428" stroke="#8cc3cc" strokeWidth="1.7" />
            <g fill="#179ab0" opacity=".51">
              <use href="#pa-crest" transform="translate(247 202) scale(.95 1.8)" />
              <use href="#pa-crest" transform="translate(429 202) scale(-.95 1.8)" />
            </g>
            <use href="#pa-school" transform="translate(348 167) scale(.88)" opacity=".42" />
          </g>
        )}
        <g id="pa-table-staff">
          <g id="pa-host">
            <AthleteFigure x={0} facing={1} shape={POSES.standRelaxed()} uniform={host.uniform} gender={host.gender} />
          </g>
          {(setup.display || setup.gadgets) && (
            <g id="pa-helper">
              <AthleteFigure x={0} facing={1} shape={POSES.foldArms()} uniform={helper.uniform} gender={helper.gender} />
            </g>
          )}
        </g>
        {setup.wings && (
          <g id="pa-wings">
            <path
              d="M203 235L181 115H204M473 114H506L474 235"
              fill="none"
              stroke="#365266"
              strokeWidth="3"
            />
            <path
              d="M202 68L136 99L213 98L255 66ZM474 68L540 99L464 98L424 66Z"
              fill="url(#pa-fabric)"
              stroke="#2797aa"
              strokeWidth="2"
            />
            <path d="M137 98H211V119L137 113ZM462 98H539V113L462 119Z" fill="url(#pa-blue)" />
            <path
              d="M138 112L211 118M462 118L539 112"
              fill="none"
              stroke="url(#pa-gold)"
              strokeWidth="2.6"
            />
          </g>
        )}
        <use href="#pa-pole" transform="translate(204 106)" />
        <use href="#pa-pole" transform="translate(472 106)" />
        <g id="pa-fly">
          <path
            d="M188 89L327 39Q338 35 349 39L488 89L489 98H188Z"
            fill="url(#pa-fabric)"
            stroke="#125581"
            strokeWidth="1.6"
          />
          <path d="M187 89L327 38L269 90Z" fill="#4fc1d1" opacity=".64" />
          <path d="M359 43L487 88L415 90Z" fill="#0c2d5a" opacity=".79" />
          <path d="M268 88L332 38L314 87ZM340 37L413 89L369 86Z" fill="#032342" opacity=".3" />
          <path d="M190 87Q253 65 330 38L344 38" fill="none" stroke="#a9eee6" strokeWidth="2" />
          <path d="M189 88Q269 84 334 87Q424 83 488 89" stroke="#1789a9" strokeWidth="2" />
          {setup.branded && (
            <g id="pa-canopy">
              <path d="M188 89Q260 61 327 38Q339 34 351 39Q434 66 488 89Z" fill="url(#pa-blue)" />
              <use href="#pa-school" transform="translate(338 65) scale(.48)" />
              <g fill="#2abdc4">
                <use href="#pa-crest" transform="translate(198 88) scale(.92 .82)" />
                <use href="#pa-crest" transform="translate(479 88) scale(-.92 .82)" />
              </g>
              <path d="M200 86L321 44M356 44L478 86" stroke="url(#pa-gold)" strokeWidth="1.7" />
            </g>
          )}
          <path
            d="M188 89Q223 85 259 87Q298 89 339 86Q411 85 488 89V112Q440 116 400 113Q315 116 267 113Q217 116 188 112Z"
            fill="url(#pa-blue)"
            stroke="#142c4b"
            strokeWidth="1.6"
          />
          <path
            d="M192 111Q274 115 333 112Q432 115 486 111"
            stroke="#7bbccd"
            fill="none"
            strokeWidth="1.9"
          />
          {setup.sign && (
            <g id="pa-lettering">
              <path d="M202 100H227M450 100H475" stroke="#ffc774" strokeWidth="2.3" />
              <text
                x="339"
                y="106"
                textAnchor="middle"
                fill="#fff6da"
                fontSize="17.5"
                fontWeight="800"
                letterSpacing="2.2"
                fontFamily="Segoe UI, sans-serif"
              >
                ORDINE DELLE ONDE
              </text>
            </g>
          )}
          {setup.lit && (
            <g id="pa-glow">
              <rect
                x="189"
                y="86"
                width="298"
                height="29"
                rx="4"
                fill="none"
                stroke="#fed885"
                strokeWidth="2.5"
              />
              <rect
                x="187"
                y="86"
                width="301"
                height="30"
                rx="4"
                fill="none"
                stroke="#ffd679"
                opacity=".22"
                strokeWidth="7"
              />
              {Array.from({ length: 13 }, (_, i) => (
                <use key={i} href="#pa-pinlight" x={200 + i * 23} y={117} />
              ))}
            </g>
          )}
        </g>
      </g>
      <Counter setup={setup} />
    </>
  );
}
