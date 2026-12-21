import { HarborWindow } from "../harbor/HarborWindow";
import { frameHarbor } from "../harbor/harborGeometry";

const schoolView = frameHarbor(444, 33, 196, { left: 528, bottom: 140 });

/** Stessa palestra per il duello, il podio e le fotografie della scuola. */
export function SchoolBackdrop({ animated = true }: { animated?: boolean }) {
  return (
    <>
      <image href="/assets/ander-games/palestra.webp" width="640" height="300" preserveAspectRatio="none" />
      <HarborWindow view={schoolView} animated={animated}
        glass="M528 38H574V81H528Z M579 38H624V81H579Z M528 87H574V140H528Z M579 87H624V140H579Z" />
    </>
  );
}

export function StadiumBackdrop({ width = 1280 }: { width?: number }) {
  return <image href="/assets/legendary-arena.webp" width={width} height={width * 5 / 8} />;
}
