import { GymNight } from "./GymNight";
import { DOME } from "./gymView/gymWindows";

// I due bordi dell'apertura racchiudono 91 delle 364 unità verticali.
// Le nervature finiscono sul bordo interno, davanti al panorama di Genova.
export function GymDome() {
  return (
    <g className="gym-dome">
      <defs>
        <linearGradient id="gym-shell" x2="0" y2="1">
          <stop stopColor="#041325" /><stop offset=".46" stopColor="#164260" />
          <stop offset=".77" stopColor="#102d4b" /><stop offset="1" stopColor="#041023" />
        </linearGradient>
        <linearGradient id="gym-rim" x2="0" y2="1">
          <stop stopColor="#518398" /><stop offset=".48" stopColor="#122839" />
          <stop offset=".58" stopColor="#4a8ba6" /><stop offset="1" stopColor="#97d9ea" />
        </linearGradient>
        <ellipse id="gym-aperture" cx={DOME.x + DOME.w / 2} cy={DOME.y + DOME.h / 2} rx={DOME.w / 2} ry={DOME.h / 2} />
        <clipPath id="gym-skylight-opening"><use href="#gym-aperture" /></clipPath>
        <g id="gym-ribs" fill="none">
          {Array.from({ length: 10 }, (_, i) => {
            const x = 320 + Math.sin(i * Math.PI / 20) * 549;
            const y = -102 + Math.cos(i * Math.PI / 20) * 45.5;
            const end = 320 + i * 95;
            return (
              <g key={i}>
                <path d={`M${x} ${y - 5} Q${end} ${y + 22} ${end + i * 15} 0`} stroke="#021125" strokeWidth="9" />
                <path d={`M${x} ${y - 5} Q${end} ${y + 22} ${end + i * 15} 0`} stroke="#376382" strokeWidth="1.6" />
              </g>
            );
          })}
          <path d="M845 -109Q928 -113 1060 -151M835 -91Q965 -91 1060 -99M829 -74Q987 -61 1060 -55" stroke="#03132a" strokeWidth="6" />
        </g>
      </defs>
      <rect x="-500" y="-158" width="1640" height="166" fill="url(#gym-shell)" />
      <use href="#gym-ribs" />
      <use href="#gym-ribs" transform="translate(640 0) scale(-1 1)" />
      <ellipse cx="320" cy="-96" rx="586" ry="53" fill="#030f22" stroke="#396584" strokeWidth="2" />
      <ellipse cx="320" cy="-96" rx="582" ry="49" fill="none" stroke="#f4b670" strokeWidth="1.6" strokeDasharray="37 6" />
      <use href="#gym-aperture" stroke="#020916" strokeWidth="12" />
      <use href="#gym-aperture" stroke="url(#gym-rim)" strokeWidth="6" />
      <g clipPath="url(#gym-skylight-opening)">
        <GymNight />
      </g>
      <path d="M-420 -13Q320 -42 1060 -13V1H-420Z" fill="#030d1c" stroke="#376787" strokeWidth="2" />
      <path d="M-410 -9Q320 -37 1050 -9" fill="none" stroke="#ecb970" strokeWidth="1.4" />
    </g>
  );
}
