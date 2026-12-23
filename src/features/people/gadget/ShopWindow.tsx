import type { GadgetProductId } from "../../../game/types";
import type { ShopSetup } from "./shopModel";

const positions: Record<GadgetProductId, [number, number, number]> = {
  keychain: [360, 196, 0.53],
  "sticker-set": [407, 199, 0.58],
  wristband: [455, 199, 0.58],
  mug: [501, 199, 0.63],
  tshirt: [369, 124, 0.7],
  cap: [548, 201, 0.59],
  underwear: [424, 124, 0.554],
  "sports-tshirt": [480, 124, 0.69],
  hoodie: [540, 120, 0.72],
  "custom-hilt": [455, 258, 1.08],
};

function Shelf({ catalog, showcase, featured }: Pick<ShopSetup, "catalog" | "showcase" | "featured">) {
  return (
    <g id="bg-display">
      {catalog.map((id) => {
        const [x, y, size] = positions[id];
        const hanging = y <= 124;
        // Quando l'elsa occupa il ripiano d'onore, si illumina direttamente il prodotto in vetrina.
        const highlight = showcase > 0 && id === featured && catalog.includes("custom-hilt");
        return (
          <g key={id} transform={`translate(${x} ${y})`}>
            <g data-shelf={id} data-hanging={hanging} data-featured={highlight ? id : undefined}>
              {highlight && <ellipse rx={id === "custom-hilt" ? 75 : 38} ry="38" fill="url(#bg-amber)" />}
              {hanging && <use href="#bg-hanger" transform={`translate(0 ${84 - y}) scale(.81)`} />}
              {id === "custom-hilt" && (
                <path d="M-87 16H83M-29 12V6M32 13V6" stroke="url(#bg-gold)" strokeWidth="5" />
              )}
              <use href={"#bg-" + id} transform={`scale(${size})`} />
            </g>
            {showcase > 0 && (
              <use
                href="#bg-tag"
                transform={`translate(0 ${(hanging ? 163 : id === "custom-hilt" ? 283 : 231) - y}) scale(.48)`}
              />
            )}
            <use data-glint={id} href="#bg-star" opacity="0" />
          </g>
        );
      })}
    </g>
  );
}

export function ShopWindow({ setup }: { setup: ShopSetup }) {
  const { showcase, catalog, featured } = setup;
  return (
    <>
      <path d="M335 37H570V288H335Z" fill="#2b1624" stroke="#130d1d" strokeWidth="7" />
      <path d="M337 54H564V283H337Z" fill="url(#bg-warm)" />
      {!showcase &&
        Array.from({ length: 7 }, (_, i) => (
          <g key={i} transform={`translate(${337 + 33 * i})`}>
            <path d="M0 55v231" stroke="#4d2725" strokeWidth="3" />
            <path d="M3 57v224" stroke="#a56037" strokeWidth="1.5" />
          </g>
        ))}
      <path d="M322 0H589V57H322Z" fill="url(#bg-wood)" stroke="#1b1120" strokeWidth="4" />
      <path d="M331 9H578V46H331Z" fill="#411e22" stroke="#ad653a" strokeWidth="2" />
      {showcase > 0 && (
        <g id="bg-case">
          <rect x="317" y="0" width="273" height="318" fill="url(#bg-panel)" />
          <rect
            x="325"
            y="5"
            width="257"
            height="46"
            rx="8"
            fill="#0a2b3c"
            stroke="url(#bg-gold)"
            strokeWidth="2.4"
          />
          <path
            d="M325 15Q337 15 337 5M569 5Q569 15 582 15M325 41Q337 41 337 51M569 51Q569 41 582 41"
            fill="none"
            stroke="#e7aa55"
            strokeWidth="1.8"
          />
          <path d="M325 55H584V295H325Z" fill="#081b2a" stroke="#081929" strokeWidth="3" />
          <path d="M333 58H574V288H333Z" fill="url(#bg-warm)" stroke="#b17d50" strokeWidth="1.8" />
          <path d="M335 61H573L548 88H348Z" fill="#4a2629" />
          <path d="M341 66H565" stroke="#fff0b0" strokeWidth="4" />
          <path d="M338 68H569L628 178H314Z" fill="url(#bg-suncone)" />
          <path d="M345 80H561" stroke="url(#bg-gold)" strokeWidth="3.2" />
          <path d="M330 298H578M335 303H573" stroke="url(#bg-gold)" strokeWidth="2.5" />
        </g>
      )}
      <g
        id="bg-lettering"
        fontSize="24.8"
        fontWeight="700"
        fontFamily="var(--font-display)"
        textAnchor="middle"
        fill="#ffdfa1"
      >
        <text
          x="453"
          y="37"
          textLength="213"
          lengthAdjust="spacingAndGlyphs"
          stroke="#431c23"
          strokeWidth="2.5"
          paintOrder="stroke"
        >
          Bottega delle Onde
        </text>
        <path d="M332 28L337 24L341 28L337 32ZM565 28L570 24L575 28L570 32Z" />
      </g>
      <g id="bg-emptywindow">
        {!catalog.includes("tshirt") && (
          <use href="#bg-frame" transform="translate(377 121) rotate(-6) scale(.93)" />
        )}
        {!(catalog.includes("underwear") || catalog.includes("sports-tshirt")) && (
          <g>
            <path
              d="M413 88H497V135L455 156L413 135Z"
              fill="url(#bg-panel)"
              stroke="#442331"
              strokeWidth="2.7"
            />
            <path d="M418 92V131L455 149L492 131V92" fill="none" stroke="#fabc62" strokeWidth="2" />
            <path d="M405 86H504" stroke="url(#bg-gold)" strokeWidth="5" />
            <path d="M416 134Q438 120 455 132T494 121L490 132L455 148Z" fill="#287999" />
            <use href="#bg-crest" transform="translate(455 113) scale(1.05)" />
          </g>
        )}
        {!catalog.includes("hoodie") && (
          <g>
            <path d="M522 159L505 105L518 101L538 158Z" fill="#f3b559" stroke="#8f4c38" strokeWidth="2" />
            <path d="M533 159L534 90H548L547 159Z" fill="#ffdd99" stroke="#8f4c38" strokeWidth="2" />
            <path d="M544 159L556 110L567 115L553 159Z" fill="#db724c" stroke="#723931" strokeWidth="2" />
            <path d="M513 128H564L560 159H518Z" fill="url(#bg-teal)" stroke="#201e29" strokeWidth="2.2" />
            <path d="M514 133H562M520 154H559" stroke="url(#bg-gold)" strokeWidth="3" />
          </g>
        )}
      </g>
      <g id="bg-shelves">
        <path
          d="M337 160H571V170H337ZM337 228H571V239H337ZM337 277H571V290H337Z"
          fill="url(#bg-wood)"
          stroke="#492530"
          strokeWidth="1"
        />
        <path d="M339 159H570M339 227H570M339 277H570" stroke="#c27f4a" strokeWidth="3" />
      </g>
      {showcase > 0 && (
        <g id="bg-windowLight" opacity={0.55 + 0.09 * showcase}>
          <path d="M337 164H571L578 225H329ZM337 235H575L582 276H325Z" fill="url(#bg-suncone)" />
          <path d="M341 167H567M341 235H567M340 282H569" stroke="#ffe6a3" strokeWidth="2.8" />
          <ellipse cx="451" cy="234" rx="164" ry="15" fill="url(#bg-amber)" opacity=".52" />
        </g>
      )}
      {featured && showcase > 0 && !catalog.includes("custom-hilt") && (
        <g id="bg-featured">
          <path
            d="M347 265Q380 239 416 259Q382 247 347 265M561 265Q530 239 491 259Q537 247 561 265"
            fill="#f5ba66"
          />
          <ellipse cx="454" cy="256" rx="57" ry="27" fill="url(#bg-amber)" opacity=".8" />
          <path d="M405 273H503L494 267H414Z" fill="#203044" stroke="#d18d46" strokeWidth="2" />
          <g id="bg-best">
            <use href={"#bg-" + featured} transform="translate(454 253) scale(.38)" />
          </g>
          <g id="bg-stars">
            <use href="#bg-star" />
            <use href="#bg-star" />
          </g>
        </g>
      )}
      <Shelf catalog={catalog} showcase={showcase} featured={featured} />
      {showcase > 0 && (
        <g id="bg-glass">
          <path d="M334 59H572V287H334Z" fill="#64c8ee" opacity=".053" />
          <path
            d="M349 58H386L334 139V82ZM394 58H403L334 166V153ZM570 96V124L463 286H444ZM570 192V253L546 287H507Z"
            fill="#fefddb"
            opacity=".115"
          />
          <path d="M340 70V278M568 70V278" stroke="#ffd897" strokeWidth="1.7" />
          <path d="M334 58H573M335 290H573" stroke="url(#bg-gold)" strokeWidth="6" />
          <clipPath id="bg-windowMask">
            <rect x="336" y="64" width="234" height="219" />
          </clipPath>
          <g clipPath="url(#bg-windowMask)">
            <path
              id="bg-windowShine"
              d="M0 0H21L-121 214H-144ZM34 0H39L-104 214H-109Z"
              fill="#fffece"
              opacity=".11"
            />
          </g>
        </g>
      )}
      {!showcase && !catalog.includes("custom-hilt") && (
        <g id="bg-crates">
          <use href="#bg-packet" transform="translate(394 305) scale(1.5)" />
          <use href="#bg-packet" transform="translate(506 307) scale(1.67)" />
        </g>
      )}
    </>
  );
}
