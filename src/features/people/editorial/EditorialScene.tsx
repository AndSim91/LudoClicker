import { memo, useLayoutEffect, useRef } from "react";
import { motionReduced } from "../../../shared/motion";
import { AthleteAtDesk } from "../AthleteAtDesk";
import { bindTypingPose } from "../applyTypingPose";
import { athleteProfile } from "../athleteMotion";
import { DeskMail, PaperPlane } from "./DeskMail";
import { OfficeSetting, OfficeForeground } from "./OfficeSetting";
import { OFFICE_CYCLE, officeLayers, pulse, typingGesture } from "./officeMotion";
import { bindPaperFlight } from "./paperFlight";
import type { ShowFrame } from "./SocialBout";
import { Headset, Reactions, SocialStudio } from "./SocialStudio";
import { bindSocialStudio, SOCIAL_CYCLE } from "./socialMotion";
import { bindMail } from "./mailMotion";
import "./editorial.css";

const editor = athleteProfile(["form-1", "course-x", "form-2", "course-y"], "marta-2");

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
  return (time: number) => {
    const t = time % (studio ? SOCIAL_CYCLE : OFFICE_CYCLE);
    // Stesso gesto, con Invio al termine del montaggio invece che a fine email.
    const gestureTime = studio
      ? t <= 6.24
        ? (t * 4.53) / 6.24
        : 4.53 + ((t - 6.24) * (OFFICE_CYCLE - 4.53)) / (SOCIAL_CYCLE - 6.24)
      : t;
    const gesture = typingGesture(gestureTime);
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

// Il ciclo grafico è indipendente dai salvataggi e dalla velocità di invio delle email.
export const EditorialScene = memo(function EditorialScene({ active, social }: { active: boolean; social: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const clipRef = useRef<ShowFrame>(null);
  const clock = useRef({ social, time: social ? 0 : 0.56 });
  useLayoutEffect(() => {
    if (clock.current.social !== social) clock.current = { social, time: social ? 0 : 0.56 };
    const progress = clock.current;
    const draw = bindEditorialScene(ref.current!, social ? clipRef.current : null);
    let frame = 0,
      previous = 0;
    const tick = (now: number) => {
      if (now - previous >= 32) {
        if (previous) progress.time += Math.min(0.1, (now - previous) / 1000);
        draw(progress.time);
        previous = now;
      }
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (!active || motionReduced()) draw(social ? 8.06 : 2.94);
      else {
        draw(progress.time);
        frame = requestAnimationFrame(tick);
      }
    };
    sync();
    if (!active) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    reduced?.addEventListener?.("change", sync);
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced?.removeEventListener?.("change", sync);
    };
  }, [active, social]);
  return (
    <svg className={social ? "editorial-scene is-social" : "editorial-scene"} ref={ref} viewBox="0 0 1200 316" aria-hidden="true">
      <OfficeSetting />
      <DeskMail />
      {social && <SocialStudio clipRef={clipRef} />}
      <g transform="translate(377 266)">
        <AthleteAtDesk profile={editor} headgear={social ? <Headset /> : null} />
      </g>
      <OfficeForeground />
      <PaperPlane />
      {social && <Reactions />}
    </svg>
  );
});
