// Montaggio V11. Le durate sono in fotogrammi, gli intervalli delle animazioni in millisecondi.
// ID, fotogrammi, inizio, fine, [larghezza, altezza, proporzione della scena, centro del ritaglio].
const shots = [
  ["room", 106, 4540, 7470, [1080, 1920, 0.5625]],
  ["office", 95, 780, 5510, [1840, 1140, 3.7974683544303796, 0.405]],
  ["port", 95, 60, 4990, [1980, 1130, 3.7974683544303796, 0.575]],
  ["gym1", 17, 130, 1370, [1600, 1220]],
  ["gym25", 19, 0, 1050, [1640, 1120]],
  ["gym50", 21, 440, 1540, [1776, 1130]],
  ["gym100", 24, 130, 1150, [1840, 1000]],
  ["gym250", 26, 550, 1570, [1940, 1060]],
  ["gym500", 29, 160, 1430, [1900, 960]],
  ["gym1000", 33, 580, 2070, [2420, 1050]],
  ["introLesson", 74, 130, 3590, [2096, 1080, 2.25, 0.447]],
  ["lesson", 74, 405, 4630, [1488, 1424, 1.0449438202247192]],
  ["champions", 137, 21957, 28680, [1680, 1270, 2.1333333333333333]],
  ["live", 125, 0, 0, null],
  ["harbor", 128, 0, 5790, [1912, 1602, 1.7777777777777777, 0.77]],
  ["legend", 122, 350, 6130, [1560, 1880, 1.6]],
];
export const fps = 25,
  total = 45 * fps;
let cursor = 0;
export const plan = shots.map(([id, frames, start, end, viewport]) => {
  const first = cursor;
  cursor += frames;
  return { id, first, frames, start, end, viewport };
});
if (cursor !== total) throw Error("La sequenza deve durare esattamente 45 secondi");

export function timeAt(shot, i) {
  let t = i / (shot.frames - 1);
  if (shot.id === "room") {
    // Entrata graduale sul portatile e rallentamento finale.
    const rise = 0.325,
      fall = 0.125,
      distance = 1 - (rise + fall) * 0.5;
    t =
      (t < rise
        ? (0.5 * t * t) / rise
        : t < 1 - fall
          ? t - 0.5 * rise
          : distance - (0.5 * (1 - t) ** 2) / fall) / distance;
  }
  return shot.start + (shot.end - shot.start) * t;
}
export function members(f) {
  const i = Math.max(0, Math.min(168, f - 296));
  return i === 168 ? 1000 : 1 + i + Math.floor(831 * Math.pow(i / 168, 1.76));
}
