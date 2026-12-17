import type { GadgetProductId } from "../../game/types";

export interface Blueprint {
  product: GadgetProductId;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  // Ogni tratto termina a una frazione del tempo totale di disegno.
  strokes: readonly [until: number, path: string][];
}

export const BLUEPRINTS: readonly Blueprint[] = [
  {
    product: "keychain", x: 244, y: 323, width: 146, height: 244, angle: -8,
    strokes: [
      [.31, "M0 -119a36 36 0 1 1 -.05 0"],
      [.345, "M0 -48V-23"],
      [1, "M-65 -24L0 -43L65 -24V42Q65 82 0 119Q-65 82 -65 42Z"],
    ],
  },
  {
    product: "mug", x: 470, y: 320, width: 198, height: 202, angle: 2,
    strokes: [
      [.28, "M-94 -84a71.5 16 0 1 1 0 .1"],
      [.43, "M45 -44C119 -71 106 54 46 46"],
      [1, "M-94 -84Q-22 -62 49 -84L46 73C45 105 -87 105 -91 73Z"],
    ],
  },
  {
    product: "tshirt", x: 771, y: 311, width: 310, height: 297, angle: -2.75,
    strokes: [
      [.79, "M-44 -139Q0 -122 44 -139L97 -117L159 -43L105 -3L83 -30L89 140Q0 153 -89 140L-83 -30L-105 -3L-159 -43L-97 -117Z"],
      [.88, "M-44 -139Q0 -68 44 -139"],
      [1, "M-87 128Q0 142 87 128"],
    ],
  },
  {
    product: "cap", x: 1049, y: 331, width: 229, height: 188, angle: 4.7,
    strokes: [
      [.405, "M-110 39Q-106 -81 -14 -86Q67 -90 74 34Q-15 18 -110 39Z"],
      [.8, "M-109 39Q-37 12 74 34L129 65Q145 81 101 89Q50 96 -63 69Q-92 65 -109 39Z"],
      [.9, "M-14 -86Q-77 -42 -48 24"],
      [1, "M-14 -86Q48 -36 38 29"],
    ],
  },
];
