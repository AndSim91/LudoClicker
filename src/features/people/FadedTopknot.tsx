import { HairBand, type HairAccent } from "./HairBand";
import { TempleFade } from "./TempleFade";

// I due profili hanno gli stessi punti di controllo. La sagoma si ferma di fronte,
// mentre il nodo può proseguire verso la tempia opposta quando si scuote il capo.
function turningPath(side: string, front: string) {
  const number = /-?(?:\d+(?:\.\d+)?|\.\d+)/g;
  const from = side.match(number)!.map(Number);
  const to = front.match(number)!.map(Number);
  const parts = side.split(number);
  return (turn: number) => {
    if (!turn) return side;
    if (turn === 1) return front;
    return from.reduce((path, v, i) => path + " " + (v + (to[i] - v) * turn) + " " + parts[i + 1], parts[0]);
  };
}

const outline = turningPath(
  "M-7 96C-7.08 91.95-6.17 91.21-5.74 89.87L-4.61 88.18L-2.13 85.98C-.72 87.28 1.66 85.73 4.22 86.99C5.89 87.82 6.1 89.13 6 90.94Q7.02 93.17 7 96",
  "M-7 96 C-7.15 92 -6.3 91 -5.84 89.74 L-4.9 88.25 L-2.25 86.48 C-.8 85.97 1.15 85.99 2.45 86.59 C4.5 87.6 5.2 88.25 5.75 89.75 Q7.1 92.4 7 96",
);
const temple = turningPath(
  "M-6.72 96Q-6.7 93.31-5.78 91.15L-3.19 90.41Q.07 90.74 1.49 89.88Q-1.54 91-1.69 93.11C-3.68 93.76-4.46 94.91-4.93 96.88L-6.49 97.39Z",
  "M-6.72 96 Q-6.7 93.31 -5.78 91.15 L-5.01 90.41 Q-4.4 90.32 -3.49 90.25 Q-5.28 90.83 -5.48 93.11 C-5.68 94 -5.56 94.91 -5.93 96.88 L-6.49 97.39 Z",
);
const fringe = turningPath(
  "M-5.84 91.18L-3.22 90.42Q.07 90.74 1.49 89.88L4.98 89.88L6.07 91.24",
  "M-5.84 91.18 L-4.4 90.42 Q-2.8 90.2 0 90.25 L4.54 90.42 L5.87 91.18",
);
const knot = turningPath(
  "M-4.69 88.14C-5.74 87.86-6.87 86.47-7.26 85.91C-7.88 85.24-7.17 84.13-6.7 83.88Q-5.52 82.37-4.38 83.31C-3.68 83.78-2.45 85.01-2.16 85.95",
  "M-1.82 86.58 C-2.15 85.35 -2.52 84.92 -2.41 83.7 C-2.3 82.4 -1.32 82.2 -.65 82.11 Q.63 81.94 1.37 82.34 C2.62 82.94 2.4 84.48 1.79 86.68",
);
const shine = turningPath(
  "M-2.3 87.62C-.12 88.56 2.57 86.84 4.23 88.44M-3.38 88.47Q-2.1 89.6-.01 89.2",
  "M-3.81 88.77 C-2.74 88.14 -.18 87.35 3.74 88.64 M-2.68 89.39 Q-.97 88.92 .51 89.15",
);
const folds = turningPath(
  "M-6.66 85.41Q-5.57 85.48-5.08 83.97M-5.85 86.46C-5.05 86.27-4.57 85.59-4.47 84.84M-4.52 86.33L-4.19 86.61",
  "M-1.55 84.18 Q-.61 83.87 .03 83 M-.27 84.94 C.78 84.51 1.11 84 1.37 83.75 M.53 85.35 L1.32 85.19",
);
const band = turningPath(
  "M-4.63 88.25Q-3.96 86.75-2.03 85.94",
  "M-1.86 86.6 Q.12 85.87 1.81 86.62",
);

export function FadedTopknot({ accent, turn = 0 }: HairAccent & { turn?: number }) {
  const face = Math.min(1, turn);
  const fade = temple(face);
  return (
    <>
      <path d={outline(face)} />
      <TempleFade x2="27%" y2="93%" d={fade} />
      {face > 0 && <g transform="scale(-1 1)" opacity={face}><TempleFade x2="27%" y2="93%" d={fade} /></g>}
      <path fill="none" stroke="#a8c9dc" strokeWidth=".44" d={fringe(face)} />
      <path d={knot(turn)} />
      <g fill="none" stroke="#608da6" strokeWidth=".4">
        <path d={shine(face)} />
        <path d={folds(turn)} />
        <HairBand d={band(turn)} accent={accent} gold="#efb966" width={.76} />
      </g>
    </>
  );
}
