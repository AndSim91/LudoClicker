import { venueArt } from "../../arena/venueArt";
import { ease, phase, pulse } from "../../people/sceneMotion";
import { Sparks } from "../champions/PrizeLight";

const SIDES = [-1, 1];
const wave = (start: number, end: number, t: number) => Math.sin(Math.PI * phase(start, end, t));

function Key({ time }: { time: number }) {
  const fall = ease(.08, 1.66, time);
  const insert = ease(1.51, 1.92, time);
  const turn = 90 * ease(1.99, 2.51, time) + 2.6 * wave(2.32, 2.58, time);
  const fade = ease(2.4, 2.78, time);
  const size = (1.09 - .25 * fall) * (1 - .465 * insert) * (1 - .8 * fade);
  const width = 1 - .62 * wave(.04, 1.19, time);

  return (
    <g transform="translate(640 346)">
      <g transform={`rotate(${turn})`} opacity={1 - ease(2.55, 2.9, time)}>
        <circle r="72" fill="#192d49" stroke="#ffc76f" strokeWidth="2" />
        {[80, 86, 92].map(r => <circle key={r} r={r} fill="none" stroke="#e3b457" strokeDasharray="4 4" />)}
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M0 -93l3 7-3 7-3-7Z" fill="#ffdfa1" transform={`rotate(${i * 30})`} />
        ))}
        <circle r="52" fill="#080f20" stroke="#d59752" strokeWidth="3" />
        <path d="M-11 0A18 18 0 1 1 11 0L17 29H-17Z" fill="#000716" stroke="#ffc96d" strokeWidth="2.3" />
        <circle r="110" fill="url(#ck-gold)" opacity={wave(1.59, 2.94, time)} />
      </g>
      <g className="chronicles-key" opacity={1 - fade}
        transform={`translate(0 ${-98 * (1 - fall)}) rotate(${turn - 7.5 * (1 - fall)}) scale(${size})`}>
        <circle cy="-174" r="205" fill="url(#ck-gold)" opacity=".55" />
        <image href="/assets/chronicles/key.webp" x="-66" y="-241" width="132" height="252" transform={`scale(${width} 1)`} />
        <use href="#ck-flare" transform={`translate(${-34 * width} -205) scale(.71)`} opacity={wave(.16, 1.38, time)} />
      </g>
      <use href="#ck-flare" opacity={wave(1.54, 1.97, time)} />
      <use href="#ck-flare" transform="scale(1.4)" opacity={wave(2.29, 2.89, time)} />
    </g>
  );
}

function Seal({ time }: { time: number }) {
  const progress = ease(2.39, 3.18, time);
  const angle = progress * Math.PI / 2;
  return (
    <>
      {time < 2.9 && <Key time={time} />}
      <Sparks x={640} y={346} progress={phase(2.33, 3.54, time)} color="#fff1ab" />
      {time < 3.47 && (
        <g opacity={pulse(2.58, 2.87, 2.92, 3.47, time)}>
          <ellipse cx="640" cy="308" rx="113" ry="358" fill="url(#ck-gold)" />
          <path d="M640 79V543" stroke="#fffce2" strokeWidth="4" />
        </g>
      )}
      {SIDES.map(side => {
        const color = side > 0 ? "#ffe290" : "#72edff";
        return (
          <g key={side} transform={`translate(640 328) scale(${side} 1)`}>
            <path d="M254 215V0" stroke={color} opacity={progress} strokeWidth="2" />
            <path d="M254 0A254 254 0 0 0 0 -254" fill="none" stroke={color} strokeWidth="3"
              pathLength="1" strokeDasharray="1" strokeDashoffset={1 - progress} opacity={1 - .51 * ease(3.21, 4.75, time)} />
            {time < 3.71 && (
              <g transform={`translate(${254 * Math.cos(angle)} ${-254 * Math.sin(angle)})`} opacity={wave(2.35, 3.71, time)}>
                <circle r="66" fill={side > 0 ? "url(#ck-gold)" : "url(#ck-ice)"} />
                <use href="#ck-flare" transform="scale(.77)" />
              </g>
            )}
          </g>
        );
      })}
    </>
  );
}

export function ChroniclesGate({ time, open }: { time: number; open: number }) {
  return (
    <>
      <g clipPath="url(#ck-arch)">
        {SIDES.map(side => (
          <g key={side} transform={`translate(640 328) scale(${side} 1) translate(249 0)`}>
            {/* Ogni battente ruota sul cardine esterno. Il bordo interno arretra nella sala. */}
            <g className="chronicles-leaf" style={{ transform: `perspective(745px) rotateY(${-87.5 * open}deg)` }}>
              <image href={venueArt.door} x="-250" y="-252" width="250" height="468" />
              <rect x="-250" y="-252" width="250" height="468" fill="#040919" opacity={.58 * open} />
              <path d="M-249 -249V215" stroke="#ffe199" strokeWidth="5" opacity={open} />
            </g>
          </g>
        ))}
      </g>
      <Seal time={time} />
    </>
  );
}
