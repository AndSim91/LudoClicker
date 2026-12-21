import { memo } from "react";
import { vectorWithDefs } from "../staticSvgCache";
import { SportLight } from "../AthleteLights";
import type { WorkshopSetup } from "./workshopModel";
import { Part } from "./WorkshopArt";

function Sword() {
  return (
    <>
      <g id="of-bounce">
        <ellipse cx="796" cy="216" rx="242" ry="28" fill="url(#of-azure)" />
        <ellipse cx="690" cy="201" rx="179" ry="152" fill="url(#of-azure)" opacity=".36" />
        <path d="M620 227H960" stroke="#7cfaff" strokeWidth="2" />
      </g>
      <g id="of-sword">
        <ellipse cx="775" cy="213" rx="166" ry="6.6" fill="#1a1025" opacity=".64" />
        <path d="M628 205H711V216H628Z" fill="#172333" stroke="#614336" strokeWidth="2" />
        <path
          d="M705 198H945A6 6 0 0 1 945 210H704Z"
          fill="#608697"
          stroke="#20354b"
          strokeWidth="2"
        />
        <path d="M718 200H941" stroke="#e2ece4" strokeWidth="3" opacity=".73" />
        <g id="of-radiance">
          <ellipse cx="823" cy="204" rx="165" ry="38" fill="url(#of-azure)" />
          <path d="M725 204H942" stroke="#10ddff" strokeWidth="17" opacity=".67" />
        </g>
        <g id="of-handpiece">
          <g transform="translate(687 204) scale(6.45)">
            <SportLight x={0} y={0} angle={90} kind="long" color="#00acff" held={false} />
          </g>
        </g>
        <path d="M637 194H661V214H637Z" fill="url(#of-wrap)" />
        <path
          d="M632 191V217M665 192V216M695 192V216M704 192V216"
          stroke="url(#of-chrome)"
          strokeWidth="4"
        />
        <rect
          x="666"
          y="194"
          width="26"
          height="18"
          rx="3"
          fill="#152233"
          stroke="#a67045"
          strokeWidth="1.8"
        />
        <rect id="of-contact" x="670" y="199" width="16" height="7" rx="2" fill="#46f9c2" />
        <path
          id="of-scars"
          d="M647 195L641 201M657 209L653 213M728 198L737 209M742 199L746 203M808 207L817 201M857 201L862 207M899 198L890 207"
          fill="none"
          stroke="#fff5c3"
          strokeWidth="2.3"
        />
        <g id="of-damaged">
          <path
            d="M720 203L730 210L748 198L765 204H805"
            stroke="#ff6441"
            strokeWidth="3.3"
            fill="none"
          />
          <path
            d="M686 192L680 198L686 206L680 211M900 197L895 204L901 210"
            stroke="#182338"
            fill="none"
            strokeWidth="3"
          />
          <ellipse cx="685" cy="201" rx="79" ry="45" fill="url(#of-warm)" opacity=".71" />
        </g>
        <path d="M697 191H708V215H697Z" fill="url(#of-copper)" stroke="#4e2a2a" strokeWidth="1.2" />
        <path d="M713 214V219H726V200H720V214" fill="#27273a" stroke="#9b8960" strokeWidth="1.6" />
        <g id="of-polish">
          {[0, 1, 2, 3].map((i) => (
            <use key={i} href="#of-star" />
          ))}
        </g>
      </g>
    </>
  );
}

const batteries = vectorWithDefs("of-copper", "of-chrome");

const Stock = memo(function Stock({ cells }: { cells: number }) {
  return (
    <>
      <Part name="storage" />
      <g id="of-cells" key={cells} ref={batteries}>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${650 + 26 * i} 0)`}>
            <rect x="-11" y="167" width="23" height="17" rx="3" fill="#0a1828" />
            <rect x="-11" y="194" width="22" height="9" rx="2" fill="#0a1828" />
            {i >= 5 - cells && (
              <g className="workshop-cell">
                <rect x="-8" y="157" width="17" height="25" rx="3" fill="url(#of-copper)" />
                <rect x="-6" y="153" width="13" height="6" rx="2" fill="url(#of-chrome)" />
                <rect x="-8" y="163" width="17" height="13" rx="2" fill="#197e87" />
                <rect x="-7" y="167" width="14" height="3" rx="2" fill="#9effde" />
                <rect x="-10" y="195" width="20" height="6" rx="2" fill="#6dfddd" />
              </g>
            )}
          </g>
        ))}
      </g>
    </>
  );
});

export function Workbench({ setup }: { setup: WorkshopSetup }) {
  const { task } = setup;
  return (
    <>
      <Part name="table" />
      {setup.bench && (
        <>
          <Part name="cabinets" />
          <Part name="mat" />
        </>
      )}
      {setup.parts && <Part name="parts" />}
      {setup.register && (
        <>
          <Part name="log" />
          <path
            id="of-trace"
            transform="translate(802 125) skewX(-5)"
            fill="none"
            stroke="#47edcf"
            strokeWidth="3"
          />
        </>
      )}
      {setup.tester && (
        <>
          <Part name="tester" />
          <g transform="translate(732 150) skewX(-5)">
            <path id="of-needle" d="M24 21L24 9" stroke="#9e2731" strokeWidth="2.5" />
            <circle id="of-ready" cx="39" cy="32" r="3" fill="#42ffc8" />
          </g>
        </>
      )}
      <g id="of-tea">
        <Part name="tea" />
        <g id="of-steam" stroke="#fff3c9" fill="none" strokeWidth="3">
          <path d="M980 169Q994 159 983 145T993 115" />
          <path d="M994 170Q1006 162 991 150T997 123" />
        </g>
      </g>
      {(task === "wear" || task === "sword") && <Sword />}
      {(task === "prepare" || task === "full") && <Stock cells={setup.cells} />}
      {(task === "prepare" || task === "sword") && (
        <g id="of-battery">
          <rect
            x="-15"
            y="-6"
            width="30"
            height="12"
            rx="2.5"
            fill="#161c32"
            stroke="#fdd993"
            strokeWidth="1.7"
          />
          <path d="M-12 -5V5M11 -5V5" stroke="#d79c5b" strokeWidth="4" />
          <rect id="of-charge" x="-7" y="-3" width="14" height="6" rx="1" fill="#4bf2c9" />
        </g>
      )}
      {task === "sword" && (
        <g id="of-handtool">
          <path d="M-11 0H49" stroke="#18162a" strokeWidth="7" />
          <path d="M20 0L45 0L51 1" stroke="#fce2aa" strokeWidth="4" />
          <rect
            x="-22"
            y="-7"
            width="43"
            height="14"
            rx="5"
            fill="url(#of-brass)"
            stroke="#49232a"
            strokeWidth="2.3"
          />
          <path d="M12 -6V6M-12 -6V6" stroke="#202234" strokeWidth="4" />
          <path d="M31 -3H39V3H31Z" fill="#734334" />
        </g>
      )}
      {task === "wear" && (
        <g id="of-cloth">
          <path
            d="M-32 19L-19 -5L-9 -15H12L27 -2L32 16L12 21H-20Z"
            fill="#e99a36"
            stroke="#6c372d"
            strokeWidth="2.4"
          />
          <path d="M-26 14L-14 -5L-4 9L11 -11L24 -3L30 12L9 5L-6 14Z" fill="#ffda67" />
          <path d="M-27 15L-6 18L15 13L26 16" stroke="#ffedac" strokeWidth="3" fill="none" />
        </g>
      )}
    </>
  );
}

export function WorkshopFront({ setup }: { setup: WorkshopSetup }) {
  return (
    <>
      {setup.task === "sword" && (
        <>
          <g id="of-solder">
            <circle r="50" fill="url(#of-halo)" />
            <use href="#of-star" transform="scale(1.65)" />
            <g id="of-chips">
              {Array.from({ length: 21 }, (_, i) => (
                <path
                  key={i}
                  fill="none"
                  stroke={i % 3 ? "#ffb32f" : "#ffffc7"}
                  strokeWidth={i % 2 ? 2.3 : 3}
                />
              ))}
            </g>
          </g>
          <g id="of-smoke" stroke="#ffe3bd" strokeWidth="3" fill="none">
            <path />
            <path />
            <path />
          </g>
        </>
      )}
      <Part name="front" />
      {setup.kit && <Part name="kit" />}
      <rect x="-720" width="2640" height="316" fill="url(#of-rim)" />
    </>
  );
}
