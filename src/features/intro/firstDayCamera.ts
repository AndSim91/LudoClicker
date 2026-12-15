// The laptop display is the origin. Positive z points towards the seated player.
// Each stop describes the position of the eyes and the turn of the head, in degrees.
export const INTRO_MS = 12_000;

export function cameraPath(width: number, height: number) {
  const focal = Math.max(width * 0.595, height * 0.82);
  const screenScale = Math.min(560 / width, 315 / height);
  const close = focal * screenScale;
  const portrait = width < height;
  const back = portrait ? 1350 : 1170;
  const turn = portrait ? 32 : 26;

  function stop(ms: number, x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0) {
    return {
      offset: ms / INTRO_MS,
      easing: "cubic-bezier(.42,0,.4,1)",
      transform: `translateZ(${focal}px) rotateZ(${roll}deg) rotateX(${pitch}deg) rotateY(${yaw}deg) translate3d(${-x}px,${-y}px,${-z}px)`,
    };
  }

  // Distance = focal length × display scale makes the first and last frame
  // exactly life size, even if the browser is taller than the laptop display.
  return {
    focal,
    screenScale,
    frames: [
      stop(0, 0, 0, close),
      stop(460, 0, 0, close),
      stop(2600, -4, -362, back, -0.15, portrait ? -13 : -5.6, -0.45),
      stop(4250, -146, -532, back + 90, -turn, -4, -1.6),
      stop(4830, -158, -524, back + 105, -turn - 1, -3.4, -1.2),
      stop(6310, 0, -555, back + 120, 0, 8, 0.4),
      stop(7850, 140, -528, back + 90, turn, 1.7, 1.25),
      stop(8430, 156, -516, back + 78, turn + 1.6, 1.1, 0.85),
      stop(9970, 13, -350, back - 80, 0.6, -12, 0.2),
      stop(10460, 9, -333, back - 120, 0.45, -12, 0.15),
      stop(INTRO_MS, 0, 0, close),
    ],
  };
}

export function playFirstDay(stage: HTMLElement, camera: HTMLElement, done: () => void) {
  // Project each surface in paint order. Intersecting planes in a single
  // preserve-3d context can otherwise cut through the display as the head turns.
  const planes = Array.from(camera.children) as HTMLElement[];
  let animations: Animation[] = [];
  function frameRoom() {
    const position = animations[0]?.currentTime ?? 0;
    for (const animation of animations) animation.cancel();
    const { clientWidth, clientHeight } = stage;
    if (!clientWidth || !clientHeight) return done();
    const path = cameraPath(clientWidth, clientHeight);
    stage.style.setProperty("--screen-scale", String(path.screenScale));
    stage.style.setProperty("--loader-scale", String(Math.min(1, clientWidth / clientHeight * 0.68)));
    const models = planes.map((plane) => getComputedStyle(plane).transform);
    animations = planes.map((plane, index) => {
      const frames = path.frames.map((frame) => ({
        ...frame,
        transform: `perspective(${path.focal}px) ${frame.transform} ${models[index]}`,
      }));
      const animation = plane.animate(frames, { duration: INTRO_MS, fill: "both" });
      animation.currentTime = position;
      return animation;
    });
    animations[0].onfinish = done;
  }

  frameRoom();
  window.addEventListener("resize", frameRoom);
  return () => {
    window.removeEventListener("resize", frameRoom);
    for (const animation of animations) animation.cancel();
    stage.style.removeProperty("--screen-scale");
    stage.style.removeProperty("--loader-scale");
  };
}
