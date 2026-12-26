import { memo, useLayoutEffect, useRef, type RefObject } from "react";
import { useGameTimeSource } from "../../../game/GameTimeContext";
import { playSectorScene } from "../sceneMotion";
import { AthleteAtDesk } from "../AthleteAtDesk";
import { bindTypingPose } from "../applyTypingPose";
import type { TypingGesture } from "../typingPose";
import { sectorStaff } from "../sectorStaff";
import { DeskMail, PaperPlane } from "./DeskMail";
import { OfficeSetting, OfficeForeground } from "./OfficeSetting";
import { OFFICE_CYCLE, officeLayers, pulse, typingGesture } from "./officeMotion";
import { bindPaperFlight } from "./paperFlight";
import type { ShowFrame } from "../DemoBout";
import { Headset, Reactions, SocialStudio } from "./SocialStudio";
import { bindSocialStudio, SOCIAL_CYCLE } from "./socialMotion";
import { bindMail } from "./mailMotion";
import "./editorial.css";

const SOCIAL_POST_FRAME = 8.06;

function bindEditorialScene(root: SVGSVGElement, showFrame: ShowFrame | null) {
  const layers = officeLayers(root);
  const type = bindTypingPose(root);
  const mail = bindMail(root, layers);
  const studio = showFrame && bindSocialStudio(layers, showFrame);
  const fly = bindPaperFlight(root, layers, !!studio);
  if (!studio) {
    layers.alpha("stationery", 1);
    layers.move("stationery", "translate(0 0)");
  }
  return (time: number, input?: TypingGesture) => {
    const t = time % (studio ? SOCIAL_CYCLE : OFFICE_CYCLE);
    // Stesso gesto, con Invio al termine del montaggio invece che a fine email.
    const gestureTime = studio
      ? t <= 6.24
        ? (t * 4.53) / 6.24
        : 4.53 + ((t - 6.24) * (OFFICE_CYCLE - 4.53)) / (SOCIAL_CYCLE - 6.24)
      : t;
    const gesture = input ?? typingGesture(gestureTime);
    type(gesture);
    layers.alpha("key-near", gesture.typing > 0.6 && gesture.nearTap < 0.27 ? 1 : 0);
    layers.alpha("key-far", gesture.typing > 0.6 && gesture.farTap < 0.27 ? 1 : 0);
    layers.alpha("key-enter", gesture.press);
    layers.move("chair-seat", `translate(${-3 * gesture.follow} 0) rotate(${-2.8 * gesture.follow} 368 289)`);

    if (studio) {
      if (time < 2.5) mail(1 + time);
      layers.alpha("ack", pulse(6.17, 6.32, 6.42, 6.68, t) * 0.7);
      studio(time, t);
    } else {
      mail(t);
      layers.alpha("ack", pulse(4.5, 4.74, 4.84, 5.25, t) * 0.72);
    }
    fly(t);
  };
}

// La finestra del primo post può coprire lo stesso ufficio ancora aperto.
// Isoliamo i riferimenti SVG dopo aver collegato i gesti ai nodi della scena.
function isolateOffice(root: SVGSVGElement, prefix: string) {
  const originals = new Map<Attr, string>();
  for (const element of root.querySelectorAll("*")) {
    for (const attr of element.attributes) {
      if (attr.name === "id" ? attr.value.startsWith("rd-") : attr.value.includes("#rd-")) {
        originals.set(attr, attr.value);
        attr.value = attr.value.replace("rd-", prefix + "-rd-");
      }
    }
  }
  return () => originals.forEach((value, attr) => { attr.value = value; });
}

export type OfficeFrame = ReturnType<typeof bindEditorialScene>;
type OfficeProps = { active: boolean; social: boolean; followers?: number; frameRef?: RefObject<OfficeFrame | null> };

// Il settore si ripete in autonomia. Il filmato pilota gli stessi gesti con il suo orologio.
export const EditorialScene = memo(function EditorialScene({ active, social, followers, frameRef }: OfficeProps) {
  const paused = useGameTimeSource()?.isPaused;
  const ref = useRef<SVGSVGElement>(null);
  const clipRef = useRef<ShowFrame>(null);
  // Scheda e pannello si alternano su mobile. Solo lo sblocco in corso parte dalla Redazione.
  const clock = useRef({ social, time: social ? SOCIAL_POST_FRAME : 0.56 });
  useLayoutEffect(() => {
    if (clock.current.social !== social) clock.current = { social, time: social ? 0 : 0.56 };
    const progress = clock.current;
    const root = ref.current!;
    const draw = bindEditorialScene(root, social ? clipRef.current : null);
    if (frameRef) {
      const restore = isolateOffice(root, social ? "post" : "draft");
      frameRef.current = draw;
      return () => {
        frameRef.current = null;
        restore();
      };
    }
    return playSectorScene(root, active && !paused, progress, draw, paused ? progress.time : social ? SOCIAL_POST_FRAME : 2.94);
  }, [active, social, frameRef, paused]);
  return (
    <svg className={social ? "editorial-scene is-social" : "editorial-scene"} ref={ref} viewBox="0 0 1200 316" aria-hidden="true">
      <OfficeSetting />
      <DeskMail />
      {social && <SocialStudio clipRef={clipRef} followers={followers} />}
      <g transform="translate(377 266)">
        <AthleteAtDesk profile={sectorStaff.editor} headgear={social ? <Headset /> : null} />
      </g>
      <OfficeForeground />
      <PaperPlane />
      {social && <Reactions />}
    </svg>
  );
});
