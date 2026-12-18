import { getGymStageIndex } from "../../content/gymStages";
import { GymAcademy } from "../people/GymAcademy";
import { getGymLayout } from "../people/gymHall";

const layout = getGymLayout(getGymStageIndex(500));

// La camera è più bassa che in allenamento. Il parquet in primo piano
// segue la stessa fuga dei sei finestroni, senza le arene dei duelli.
function planks() {
  const edge = (i: number) => i * 7 + i * i * .81;
  return Array.from({ length: 20 }, (_, row) => {
    const y = edge(row);
    const bottom = edge(row + 1);
    const x = (n: number, h: number) => 640 + (n * 137 + row * 53 % 131) * (1 + h / 425);
    return (
      <g key={row}>
        <path d={`M-480 ${y}H1760`} stroke="#321e23" strokeWidth="1.5" />
        <path d={`M-480 ${y + 1}H1760`} stroke="#ffdfa1" opacity=".34" />
        {Array.from({ length: 17 }, (_, i) => {
          const left = i - 9;
          const tone = (row * 17 + i * 7) % 13;
          return (
            <path key={i} d={`M${x(left, y)} ${y}H${x(left + 1, y)}L${x(left + 1, bottom)} ${bottom}H${x(left, bottom)}Z`}
              fill={tone > 6 ? "#ffc97d" : "#290d24"} fillOpacity={Math.abs(tone - 6) * .028}
              stroke="#351925" strokeWidth=".8" strokeOpacity=".31" />
          );
        })}
      </g>
    );
  });
}

const floor = (
  <svg className="salute-parquet" viewBox="0 0 1280 460" preserveAspectRatio="none">
    <defs>
      <linearGradient id="salute-wood" x2="0" y2="1">
        <stop stopColor="#462630" /><stop offset=".14" stopColor="#b87b4c" />
        <stop offset=".64" stopColor="#a1633a" /><stop offset="1" stopColor="#50313b" />
      </linearGradient>
      <linearGradient id="salute-glass" x2="0" y2="1">
        <stop stopColor="#e0e6ff" stopOpacity=".36" /><stop offset=".43" stopColor="#ffdc97" stopOpacity=".17" />
        <stop offset="1" stopColor="#ffbc5f" stopOpacity="0" />
      </linearGradient>
      <pattern id="salute-grain" width="270" height="27" patternUnits="userSpaceOnUse">
        <path d="M0 1h55m8 0h19M7 3h89M74 6h58M21 7h30m-20 1h33M0 11h62M75 10h42M99 13h22M168 20h70M180 12l60 1M105 23h89"
          stroke="#ffe8be" strokeWidth=".82" opacity=".21" />
        <path d="M12 5h99M29 12h52M0 9h12M75 15h57M28 20h62M151 6h25M190 16h80" stroke="#35142b" opacity=".24" />
      </pattern>
    </defs>
    <rect width="1280" height="460" fill="url(#salute-wood)" />
    {planks()}
    <rect width="1280" height="460" fill="url(#salute-grain)" />
    {[100, 308, 516, 764, 972, 1180].map(x => (
      <path key={x} d={`M${x - 70} 0h140L${640 + (x - 570) * 1.92} 405h-269Z`} fill="url(#salute-glass)" />
    ))}
    <path d="M227 0L-140 460M1053 0L1420 460M0 374H1280" stroke="#ffd19e" strokeWidth="4" opacity=".42" fill="none" />
    <path d="M0 379H1280M0 70H1280" stroke="#411f20" strokeWidth="2" opacity=".6" />
  </svg>
);

const wall = (
  <svg className="salute-wall" viewBox="0 -54 640 185">
    <GymAcademy layout={layout} formLogos={[]} contracts={0} />
  </svg>
);

export function SaluteGym() {
  return (
    <div className="salute-gym">
      {wall}
      {floor}
      <div className="salute-shade" />
      <svg className="salute-rays" viewBox="0 -54 640 185">
        <defs>
          <linearGradient id="salute-shaft" x2="0" y2="1">
            <stop stopColor="#fff8d5" stopOpacity=".17" />
            <stop offset="1" stopColor="#ffda91" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="salute-lamp">
            <stop stopColor="#fffbd7" /><stop offset=".26" stopColor="#ffb553" stopOpacity=".48" />
            <stop offset="1" stopColor="#ffa73c" stopOpacity="0" />
          </radialGradient>
        </defs>
        {[50, 154, 258, 382, 486, 590].map(x => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d={`M-16 0H16L${(320 - x) * .69 + 92} 232h-184Z`} fill="url(#salute-shaft)" />
            <ellipse rx="48" ry="15" fill="url(#salute-lamp)" />
            <rect x="-18" y=".5" width="36" height="1.8" rx=".9" fill="#ffffdd" />
          </g>
        ))}
        <g className="salute-motes">
          {Array.from({ length: 72 }, (_, i) => (
            <circle key={i} cx={(i * 197.6) % 640} cy={12 + (i * 41.3) % 156}
              r={.32 + (i % 5) * .1} fill="#feeac3" opacity={.15 + (i % 4) * .14} />
          ))}
        </g>
      </svg>
    </div>
  );
}
