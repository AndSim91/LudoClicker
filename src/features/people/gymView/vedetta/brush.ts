import { fur, type Part } from "./fur";
import type { Projection } from "./pose";

export type Brush = ReturnType<typeof createBrush>;
export const ink = "#0b1528";
const identity: Projection = (x, y) => [x, y];

export function createBrush(c: CanvasRenderingContext2D) {
  const paths = new Map<string, Path2D>();
  function path(d: string, fill: string | null, stroke?: string, width = 1) {
    let p = paths.get(d);
    if (!p) {
      p = new Path2D(d);
      paths.set(d, p);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function dot(
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string | CanvasGradient,
    stroke?: string | null,
    width = 1,
    angle = 0,
  ) {
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function light(x: number, y: number, r: number, center: string, edge: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, center);
    g.addColorStop(1, edge);
    dot(x, y, r, r, g);
  }
  function local(x: number, y: number, angle = 0, sx = 1, sy = sx) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(sx, sy);
  }
  function done() {
    c.restore();
  }

  // Proietta anche i punti di controllo: le strisce seguono la coda e il muso
  // segue la testa senza dover ridisegnare un secondo profilo.
  function draw(id: Part, project: Projection = identity) {
    const [fill, stroke, width, commands] = fur[id];
    c.beginPath();
    for (const cmd of commands) {
      switch (cmd[0]) {
        case "M":
          c.moveTo(...project(cmd[1], cmd[2]));
          break;
        case "L":
          c.lineTo(...project(cmd[1], cmd[2]));
          break;
        case "Q":
          c.quadraticCurveTo(...project(cmd[1], cmd[2]), ...project(cmd[3], cmd[4]));
          break;
        case "C":
          c.bezierCurveTo(
            ...project(cmd[1], cmd[2]),
            ...project(cmd[3], cmd[4]),
            ...project(cmd[5], cmd[6]),
          );
          break;
        case "Z":
          c.closePath();
      }
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function cluster(ids: Part[], project?: Projection) {
    for (const id of ids) draw(id, project);
  }
  return { c, path, dot, light, local, done, draw, cluster };
}
