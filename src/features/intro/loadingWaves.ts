import { ease, pulse } from "../people/sceneMotion";
import { wash } from "./harborWave";

const layers = [
  { crest: "#046992", base: "#032855", flat: "#073457", lift: 382, speed: .77 },
  { crest: "#045c8c", base: "#031b43", flat: "#074369", lift: 306, speed: -.65 },
  { crest: "#076a91", base: "#07305c", flat: "#066180", lift: 256, speed: .96 },
  { crest: "#1683ad", base: "#041a40", flat: "#078190", lift: 206, speed: -.73 },
  { crest: "#0a5988", base: "#051738", flat: "#0d97a0", lift: 164, speed: .92 },
];

// Le stesse cinque onde perdono schiuma e profondità fino a diventare quelle del portatile.
export function loadingWaves(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  const flecks = Array.from({ length: width / 4 + 3 }, (_, i) => (Math.sin(i * 52.13) + Math.cos(i * 7.89)) / 2);
  return (time: number, viewportWidth: number, viewportHeight: number) => {
    if (!ctx || time < .96) return;
    ctx.clearRect(0, 0, width, height);
    wash(ctx, time, viewportWidth, viewportHeight);

    const flat = ease(1.75, 3.36, time);
    layers.forEach(({ crest, base, lift, speed, flat: color }, i) => {
      const t = time - i * .09;
      const surge = pulse(.96, 1.83, 1.96, 2.98, t);
      const y = height + 60 + i * 44 - (height + 60 - 608) * flat - lift * surge;
      const edge = new Path2D();
      const foam = new Path2D();
      for (let x = -4; x <= width + 4; x += flat === 1 ? 8 : 4) {
        const smooth = 18 * Math.sin(.01745 * x + time * speed * 1.35 + i * 2.13) + 7 * Math.cos(.0087 * x + time * .31);
        if (flat === 1) {
          edge.lineTo(x, y + smooth);
          continue;
        }
        const angle = x * (.012 + i * .00067) + time * speed + i * 4.64;
        const rough = 24 * Math.sin(angle) + 10 * Math.sin(1.86 * angle + time * .36)
          + 6 * Math.sin(3.1 * angle - time * .54);
        const swell = 64 * Math.sin(.0047 * x + time * 1.7 + i * .29) + (720 - x) * .067;
        const fleck = flecks[x / 4 + 1];
        const strength = Math.max(0, -rough / 28) * (1 - flat);
        const level = y + rough * (1 - flat) + smooth * flat + surge * swell
          + strength * (5 * fleck + 2 * Math.sin(x * .22 - time * 6));
        edge.lineTo(x, level);
        if (strength > .12) {
          foam.moveTo(x, level);
          foam.lineTo(x + 4, level + (5 + 6 * fleck) * strength);
          if (fleck > .28) {
            foam.moveTo(x, level + 9);
            foam.lineTo(x + 15 * fleck, level + 9 + 2 * Math.cos(angle));
          }
        }
      }
      const sea = new Path2D(edge);
      sea.lineTo(width + 4, height + 2);
      sea.lineTo(-4, height + 2);
      if (flat < 1) {
        const tint = ctx.createLinearGradient(0, y - 45, 0, y + 85);
        tint.addColorStop(0, crest);
        tint.addColorStop(1, base);
        ctx.fillStyle = tint;
        ctx.fill(sea);
        ctx.save();
        ctx.globalAlpha = 1 - flat;
        ctx.strokeStyle = "#acebf4";
        ctx.lineWidth = 2.4;
        ctx.stroke(edge);
        ctx.strokeStyle = "#fff8d8";
        ctx.lineWidth = 3.8;
        ctx.stroke(foam);
        ctx.translate(0, 13);
        ctx.strokeStyle = "#6be1d260";
        ctx.setLineDash([25, 7, 5, 11]);
        ctx.stroke(edge);
        ctx.restore();
      }
      ctx.globalAlpha = flat;
      ctx.fillStyle = color;
      ctx.fill(sea);
      ctx.strokeStyle = "#97eed144";
      ctx.lineWidth = 3;
      ctx.stroke(edge);
      ctx.globalAlpha = 1;
    });
  };
}
