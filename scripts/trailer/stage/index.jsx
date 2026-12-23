import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../src/appStyles";
import { GenoaHarbor } from "../../../src/features/harbor/GenoaHarbor";
import { RentedRoom } from "../../../src/features/intro/RentedRoom";
import { playFirstDay } from "../../../src/features/intro/playFirstDay";
import "../../../src/features/intro/firstDay.css";
import { EditorialScene } from "../../../src/features/people/editorial/EditorialScene";
import { PortEventScene } from "../../../src/features/people/events/PortEventScene";
import { eventSetup } from "../../../src/features/people/events/eventSetup";
import { LegendaryArt } from "../../../src/features/moments/LegendaryArt";
import { seededRoll } from "../../../src/features/tournaments/finalDuel";
import { getGymLayout } from "../../../src/features/people/gymHall";
import { getGymStageIndex } from "../../../src/content/gymStages";
import { clock } from "./clock.js";
import { gym } from "./gym.jsx";
import { arena } from "./arena.jsx";
import { firstClass, advancedClass } from "./lessons.jsx";
import "./frame.css";

function scene(id) {
  if (id.startsWith("gym")) return gym(Number(id.slice(3)));
  switch (id) {
    case "room":
      return {
        node: (
          <div className="first-day is-playing">
            <div className="pov-camera">
              <RentedRoom />
              <div className="pov-monitor">
                <canvas className="pov-waves" width="1440" height="810" hidden />
                <div className="boot">
                  <img src="/ludoclicker-logo.png" alt="LudoClicker" />
                </div>
              </div>
            </div>
          </div>
        ),
      };
    case "office":
      return { node: <EditorialScene active social={false} /> };
    case "port":
      return {
        node: (
          <PortEventScene
            active
            {...eventSetup({
              "recognizable-stand": 5,
              "wave-rollup": 3,
              "prepared-presentation": 1,
              "qr-cards": 1,
              "coordinated-demo": 1,
              "demo-set": 1,
              "gadget-event-stall": 1,
            })}
          />
        ),
      };
    case "introLesson":
      return { node: firstClass() };
    case "lesson":
      return { node: advancedClass() };
    case "champions":
      return arena();
    case "harbor":
      return { node: <GenoaHarbor /> };
    case "legend":
      return { node: <LegendaryArt finished={false} content={{ secret: false }} /> };
    default:
      throw Error("Scena sconosciuta " + id);
  }
}
async function loadSceneFonts() {
  const styles = getComputedStyle(document.documentElement);
  const primaryFamily = role =>
    styles.getPropertyValue(`--font-${role}`).split(",")[0].trim().replace(/^["']|["']$/g, "");
  if (document.documentElement.hasAttribute("data-local-fonts")) {
    // I due pesi aggiuntivi restano nel browser isolato delle riprese locali.
    const family = primaryFamily("trailer");
    const local = [
      new FontFace(family, "url(/neo-medium.otf)", { weight: "100 600" }),
      new FontFace(family, "url(/neo-bold.otf)", { weight: "601 1000" }),
    ];
    await Promise.all(local.map(async face => document.fonts.add(await face.load())));
    return;
  }
  for (const family of [primaryFamily("body"), primaryFamily("display")]) {
    if (!(await document.fonts.load(`600 24px "${family}"`)).length)
      throw Error("Carattere non caricato: " + family);
  }
}

window.openShot = async ({ id, viewport: [w, h, ratio, center = 0.5] }) => {
  await loadSceneFonts();
  const isGym = id.startsWith("gym");
  const div = document.querySelector("#root");
  const root = createRoot(div);
  const videoClock = clock(isGym);
  if (isGym) {
    const { frame } = getGymLayout(getGymStageIndex(+id.slice(3)));
    ratio = frame.w / frame.h;
  }
  const width = ratio * h;
  div.style.cssText =
    "position:absolute;left:" +
    (w * 0.5 - width * center) +
    "px;top:0;width:" +
    width +
    "px;height:" +
    h +
    "px;--scale:" +
    h +
    "px;";
  div.dataset.shot = id;
  Math.random = seededRoll(isGym ? "scuola-onde-" + id : "onde26");
  const shot = scene(id);
  flushSync(() => root.render(shot.node));
  if (id === "room")
    playFirstDay(
      document.querySelector(".first-day"),
      document.querySelector(".pov-camera"),
      () => {},
    );
  videoClock.seek();
  window.preroll = () => (isGym && id !== "gym1" ? videoClock.sparring() : 0);
  window.checkScene = () => {
    if (!div.querySelector("svg,canvas") || !div.getBoundingClientRect().width)
      throw Error("Scena vuota");
    if (shot.check && !shot.check())
      throw Error("Vittoria del bastone non visibile entro la fine del duello");
  };
  window.frameAt = (t) =>
    videoClock.go(t, (ms) => {
      const node = shot.at?.(ms);
      if (node) flushSync(() => root.render(node));
    });
  return shot.report;
};
