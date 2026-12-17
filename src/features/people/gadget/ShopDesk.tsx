import { Visitor } from "../events/Promenade";
import { Product } from "./Product";
import type { ShopSetup } from "./shopModel";

function Tools() {
  return (
    <g id="bg-tool">
      <g data-tool="pen">
        <path d="M-36 -30L0 0" stroke="#091829" strokeWidth="8" />
        <path d="M-36 -30L-9 -7" stroke="#fd9d36" strokeWidth="5" />
        <path d="M-9 -7L0 0" stroke="#fff7c0" strokeWidth="3" />
        <circle r="10" fill="url(#bg-amber)" />
      </g>
      <g data-tool="needle">
        <path d="M-12 -21L0 0" stroke="#ebf6f7" strokeWidth="3.1" />
        <path d="M-9 -15Q-22 -35 -32 -12T-35 22" stroke="#ffb647" strokeWidth="1.9" fill="none" />
      </g>
      <use data-tool="sticker" href="#bg-decal" transform="scale(.97)" />
      <g data-tool="press">
        <rect x="-17" y="-25" width="34" height="33" fill="#141d2a" rx="5" />
        <rect x="-13" y="-22" width="27" height="25" fill="#b14629" rx="3" />
        <path d="M-16 5H17" stroke="url(#bg-gold)" strokeWidth="6" />
        <path d="M-1 -22L-22 -37" stroke="#091829" strokeWidth="10" />
        <path d="M-1 -22L-22 -37" stroke="#ffbd60" strokeWidth="6" />
      </g>
    </g>
  );
}

export function ShopDesk({ setup }: { setup: ShopSetup }) {
  const samples =
    setup.task === "sale" ? setup.catalog : setup.task !== "empty" && setup.product ? [setup.product] : [];
  return (
    <g id="bg-desk">
      <path d="M732 199H1157L1198 236V316H693V230Z" fill="#331927" stroke="#1b1220" strokeWidth="5" />
      <path d="M698 236H1194V316H698Z" fill="url(#bg-wood)" />
      <path
        d="M711 249H1175V318H711ZM850 249V319M1030 249V319"
        stroke="#532229"
        strokeWidth="5"
        fill="none"
      />
      <path d="M729 249H829M869 249H1008M1050 249H1157" stroke="#ecac64" strokeWidth="3" />
      <use href="#bg-crest" transform="translate(945 283) scale(1.23)" opacity=".72" />
      {setup.lab > 0 && (
        <g id="bg-updesk">
          <path d="M698 233H1196V317H698Z" fill="url(#bg-panel)" stroke="#071a2a" strokeWidth="4" />
          <path
            d="M712 252H890V308H712ZM903 252H1046V308H903ZM1056 252H1184V308H1056Z"
            fill="#0c2536"
            stroke="#287283"
            strokeWidth="2.7"
          />
          <path d="M905 254H1044M715 255H887M1058 255H1181" stroke="#51968e" strokeWidth="2.3" />
          <path
            d="M920 272H1032M920 296H1032M1070 272H1173M1070 296H1173"
            stroke="#081625"
            strokeWidth="3"
            fill="none"
          />
          <path
            d="M966 265H986M966 286H986M1111 265H1131M1111 286H1131"
            stroke="url(#bg-gold)"
            strokeWidth="5"
          />
          <path d="M714 299Q770 263 807 285T888 274V307H714Z" fill="#1e5b70" />
          <path d="M715 293Q748 269 771 283T827 290T886 280V307H715Z" fill="#1c405a" />
          <use href="#bg-crest" transform="translate(800 276) scale(1.16)" />
        </g>
      )}
      <path
        d="M696 229L727 195H1158L1196 229V241H697Z"
        fill="url(#bg-wood)"
        stroke="#4d2122"
        strokeWidth="3"
      />
      <path d="M694 226L724 194H1163L1199 226Z" fill="#cd7f40" />
      <path d="M699 224L726 196H1158L1193 224Z" fill="url(#bg-warm)" opacity=".4" />
      <path d="M699 225H1194M724 196H1159" stroke="#ffce72" strokeWidth="2" />
      <path
        d="M731 201H831M720 218H767M817 214H938M1057 207H1156M1103 215H1172"
        stroke="#7b3624"
        strokeWidth="2"
        opacity=".66"
      />
      <ellipse cx="791" cy="210" rx="150" ry="21" fill="url(#bg-amber)" opacity=".81" />
      {setup.lab > 0 && (
        <g id="bg-mat">
          <path d="M724 222L742 199H978L1002 222Z" fill="#14626c" stroke="#132236" strokeWidth="2" />
          <path d="M734 219L748 202H974L991 219Z" fill="none" stroke="#88e3cd" strokeWidth="1.5" />
          <path
            d="M759 202L749 219M786 202L779 219M815 202L811 219M844 202L843 219M874 202L876 219M905 202L909 219M935 202L943 219M963 202L975 219M742 211H982"
            fill="none"
            stroke="#80cba5"
            opacity=".48"
          />
        </g>
      )}
      {setup.rhythm > 0 && (
        <g id="bg-rhythm">
          <rect
            x="713"
            y="253"
            width="175"
            height="54"
            rx="7"
            fill="#0a1427"
            stroke="#ae7442"
            strokeWidth="2.5"
          />
          <path d="M723 279H877" stroke="#385977" strokeWidth="3" />
          <g id="bg-beats">
            {Array.from({ length: 11 }, (_, i) => (
              <rect
                key={i}
                x={724 + i * 14.75}
                y="275"
                width="7"
                height="11"
                fill={["#fa8d56", "#69f3d9", "#fff4a8"][i % 3]}
                rx="3.5"
              />
            ))}
          </g>
          <rect
            id="bg-hit"
            x="791"
            y="264"
            width="21"
            height="30"
            rx="5"
            fill="none"
            stroke="#fff1c8"
            strokeWidth="2.8"
          />
        </g>
      )}
      {setup.trays > 0 && (
        <g id="bg-extra">
          {[setup.second, setup.third].slice(0, setup.trays).map((id, i) => (
            <g key={i} data-tray={id ?? "free"} transform={`translate(${935 - 61 * i} 197)`}>
              <rect
                x="-29"
                y="-6"
                width="57"
                height="20"
                fill="#0b1c2a"
                stroke="#528194"
                strokeWidth="1.7"
                rx="4"
              />
              <rect x="-24" y="8" width="46" height="3" rx="1" fill="#36485e" />
              {id && (
                <>
                  <rect
                    x="-24"
                    y="8"
                    width={0.46 * (i ? setup.thirdProgress : setup.secondProgress)}
                    height="3"
                    fill="#61dac5"
                    rx="1"
                  />
                  <use href={"#bg-" + id} transform={`translate(0 -18) scale(.42) rotate(${-5 + i * 10})`} />
                </>
              )}
            </g>
          ))}
        </g>
      )}
      <g id="bg-countertop">
        {setup.orders > 0 && (
          <g id="bg-ticket">
            <path
              d="M1034 209L1045 176H1113L1126 210V219H1034Z"
              fill="#30465b"
              stroke="#201724"
              strokeWidth="3"
            />
            <path d="M1046 181H1110L1115 197H1041Z" fill="#132436" />
            <path
              d="M1050 187H1055M1062 187H1067M1074 187H1079M1086 187H1091M1098 187H1103M1049 193H1104"
              stroke="#ef9b53"
              strokeWidth="3"
            />
            <path d="M1043 208H1116" stroke="#0f1824" strokeWidth="6" />
            {setup.task === "sale" && (
              <g id="bg-receipt">
                <path
                  d="M1058 209H1100V249L1095 246L1091 249L1086 246L1080 249L1075 246L1070 249L1065 246L1058 249Z"
                  fill="#fff1c9"
                />
                <path
                  d="M1064 217H1092M1064 223H1086M1064 229H1094M1081 237H1093"
                  stroke="#50414a"
                  strokeWidth="2.7"
                />
              </g>
            )}
          </g>
        )}
      </g>
      {setup.task === "sketch" && (
        <g id="bg-sketch">
          <path d="M742 198L817 198L839 219L718 221Z" fill="#fae6b6" stroke="#744237" strokeWidth="2" />
          <path
            d="M751 203H785L788 214L740 215ZM794 203H816M798 209H821M802 214H826"
            stroke="#52778b"
            strokeWidth="1.7"
            fill="none"
          />
          <path id="bg-pencil" d="M0 0L-34 -43" stroke="#ee9b3c" strokeWidth="5" />
          <path
            id="bg-ink"
            d="M755 209L769 205L777 211H754L761 207"
            fill="none"
            stroke="#2d495e"
            strokeWidth="2.5"
            strokeDasharray="63"
          />
          <g transform="translate(899 194)">
            <path d="M-23 -43L-11 -7M-2 -51V-17M20 -45L10 -13" stroke="url(#bg-gold)" strokeWidth="5" />
            <path d="M-20 -30H20L16 10H-15Z" fill="url(#bg-panel)" stroke="#271822" strokeWidth="2.7" />
            <use href="#bg-crest" transform="translate(0 -10) scale(.72)" />
          </g>
        </g>
      )}
      {setup.task === "sale" && (
        <g id="bg-gift">
          <g id="bg-bag">
            <use href="#bg-bagshape" />
          </g>
          {setup.cross > 0 && (
            <g id="bg-pair">
              <use transform="scale(.68)" />
            </g>
          )}
        </g>
      )}
      {samples.length > 0 && (
        <>
          <ellipse id="bg-shadow" cx="781" cy="214" rx="58" ry="5.6" fill="#21131f" opacity=".48" />
          <clipPath id="bg-mouth" clipPathUnits="userSpaceOnUse">
            <rect id="bg-opening" x="580" y="-100" width="640" height="520" />
          </clipPath>
          <g id="bg-hero" clipPath="url(#bg-mouth)">
            <ellipse id="bg-flare" cy="-2" rx="105" ry="96" fill="url(#bg-amber)" />
            <g id="bg-item">
              {samples.map((id) => (
                <g key={id} data-sample={id}>
                  <Product id={id} live />
                </g>
              ))}
            </g>
            <g id="bg-inspect">
              <circle
                r="48"
                stroke="#70fdeb"
                strokeWidth="2.7"
                fill="#57ddec"
                fillOpacity=".08"
                strokeDasharray="18 10 5 15"
              />
              <path d="M-23 0L-6 17L25 -16" stroke="#9bffe5" strokeWidth="8" fill="none" />
            </g>
            <g id="bg-shine">
              {Array.from({ length: 7 }, (_, i) => (
                <use key={i} href="#bg-star" />
              ))}
            </g>
            <g id="bg-sparks">
              {Array.from({ length: 10 }, (_, i) => (
                <path key={i} stroke={i % 3 ? "#ffb32f" : "#ffffc7"} strokeWidth={i % 2 ? 2.3 : 3} />
              ))}
            </g>
          </g>
          <Tools />
        </>
      )}
    </g>
  );
}

export function ShopFront({ setup }: { setup: ShopSetup }) {
  return (
    <>
      {setup.booth > 0 && (
        <g id="bg-booth" transform="translate(12 57) scale(.803)">
          <path d="M240 199H378V304H240Z" fill="#4a2d2c" />
          <path d="M248 225V306M363 220V311" stroke="#b19a7b" strokeWidth="8" />
          <path
            d="M229 235L241 213H368L385 236V289Q346 301 300 292Q254 287 229 296Z"
            fill="url(#bg-panel)"
            stroke="#0e162a"
            strokeWidth="3"
          />
          <path
            d="M231 238H382M230 287Q272 276 311 285T382 282"
            stroke="#e9b05e"
            fill="none"
            strokeWidth="3"
          />
          <path
            d="M231 278Q250 272 277 282L340 283L369 271L381 276V282Q350 288 311 284T231 286Z"
            fill="#388ca1"
          />
          <use href="#bg-crest" transform="translate(305 262) scale(.96)" />
          <g id="bg-stall">
            {setup.catalog.slice(0, 3).map((id, i) => (
              <use key={id} href={"#bg-" + id} transform={`translate(${257 + i * 43} 207) scale(.47)`} />
            ))}
          </g>
        </g>
      )}
      {setup.task === "sale" && (
        <g id="bg-buyer">
          {[1, 5, 0, 2, 4].map((i) => (
            <Visitor key={i} index={i} shopping />
          ))}
        </g>
      )}
      {setup.task === "sale" && (
        <g id="bg-bought">
          <use href="#bg-bagshape" />
        </g>
      )}
      {setup.task === "sale" && setup.training > 0 && (
        <g id="bg-hearts">
          <path
            id="bg-heart"
            d="M0 11Q-19 -3 -12 -10Q-6 -15 0 -7Q9 -16 14 -8Q17 -1 0 11"
            fill="#ff6c63"
            stroke="#ffdfaa"
            strokeWidth="2.1"
          />
          <use href="#bg-star" transform="translate(23 -10) scale(.63)" />
          <use href="#bg-star" transform="translate(-18 10) scale(.45)" />
        </g>
      )}
      <rect x="-179" y="-2" width="1558" height="320" fill="url(#bg-edges)" pointerEvents="none" />
    </>
  );
}
