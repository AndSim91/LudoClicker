import { useContext, useLayoutEffect, useRef } from "react";
import { motionReduced, watchSceneMotion } from "../../../shared/motion";
import { sceneQuality } from "../../../shared/graphicsQuality";
import { GymInView } from "../gymBoutRenderer";
import { watchSvgSize } from "../watchSvgSize";
import { createEffects, lightSource } from "./templeEffects";
import "./temple.css";

function lightLayer(canvas: HTMLCanvasElement, front: SVGSVGElement) {
  let frame = 0;
  let generation = 0;
  let previous = -Infinity;
  let interval = 0;
  let effects: ReturnType<typeof createEffects> | undefined;

  function stop() {
    generation++;
    cancelAnimationFrame(frame);
    delete canvas.dataset.active;
    effects?.dispose();
    effects = undefined;
  }
  function draw(now: number) {
    try {
      if (now - previous >= interval - 0.75) {
        effects!.draw();
        previous = now;
      }
      frame = requestAnimationFrame(draw);
    } catch {
      stop();
    }
  }
  function resize() {
    stop();
    const quality = sceneQuality();
    if (motionReduced() || !quality.backgroundFps) return;
    interval = 1000 / quality.sceneFps;
    previous = -Infinity;
    const rect = front.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const version = generation;
    const density = devicePixelRatio * quality.scale;
    void lightSource(front, density).then(sources => {
      if (version !== generation) return;
      const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false,
        failIfMajorPerformanceCaveat: new URLSearchParams(window.location.search).get("tempio") !== "webgl2" });
      if (!gl || gl.isContextLost()) return;
      canvas.width = Math.round(rect.width * density);
      canvas.height = Math.round(rect.height * density);
      if (gl.drawingBufferWidth !== canvas.width || gl.drawingBufferHeight !== canvas.height) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      effects = createEffects(gl, front);
      effects.upload(sources);
      effects.draw();
      if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return stop();
      canvas.dataset.active = "true";
      frame = requestAnimationFrame(draw);
    }).catch(() => { if (version === generation) stop(); });
  }
  function lost(event: Event) {
    event.preventDefault();
    stop();
  }
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", resize);
  const unwatch = watchSvgSize(front, resize);
  const unwatchMotion = watchSceneMotion(resize);
  return () => {
    unwatch();
    unwatchMotion();
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", resize);
    stop();
  };
}

export default function TempleLayer() {
  const ref = useRef<HTMLCanvasElement>(null);
  const visible = useContext(GymInView);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const front = canvas?.parentElement?.querySelector<SVGSVGElement>(".gym-front");
    if (!visible || !canvas || !front || typeof ResizeObserver === "undefined") return;
    return lightLayer(canvas, front);
  }, [visible]);
  return <canvas className="temple-layer" data-mode="webgl2" ref={ref} aria-hidden="true" />;
}
