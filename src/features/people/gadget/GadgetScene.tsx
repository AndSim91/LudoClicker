import { memo, useLayoutEffect, useRef, type RefObject } from "react";
import { useGameTimeSource } from "../../../game/GameTimeContext";
import { AthleteAtDesk } from "../AthleteAtDesk";
import { sectorStaff } from "../sectorStaff";
import { playSectorScene } from "../sceneMotion";
import { Caruggio } from "./Caruggio";
import { ProductSymbols } from "./Product";
import { ShopDesk, ShopFront } from "./ShopDesk";
import { ShopInterior } from "./ShopInterior";
import { ShopTeam } from "./ShopTeam";
import { set } from "./shopSvg";
import { bindShop } from "./bindShop";
import type { ShopSetup } from "./shopModel";
import "./gadget.css";

function Pencil() {
  return (
    <g>
      <path d="M-7 96L-2 91" stroke="#211633" strokeWidth="1.55" />
      <path d="M-7 96L-2 91" stroke="#f5a450" strokeWidth="1.03" />
      <path d="M-2.8 91.8L-2 91" stroke="#f36f64" strokeWidth="1.1" />
      <path d="M-7 96L-7.5 96.6" stroke="#fbe4ab" strokeWidth=".59" />
      {sectorStaff.seller.gender === "female" && (
        <circle cx="-5.86" cy="97.22" r=".87" fill="#43ded2" stroke="#ffe396" strokeWidth=".3" />
      )}
    </g>
  );
}

type Props = ShopSetup & { active: boolean };

// Le vendite e il tempo di sviluppo cambiano a ogni tick. I nodi della scena
// restano gli stessi finché non cambia qualcosa di visibile.
function sameShop(a: Props, b: Props) {
  return (
    a.catalog.join() === b.catalog.join() &&
    (Object.keys(a) as (keyof Props)[]).every((k) =>
      k === "catalog" || k === "secondProgress" || k === "thirdProgress" || a[k] === b[k])
  );
}

export function GadgetScene(props: Props) {
  const root = useRef<SVGSVGElement>(null);
  const { second, third, secondProgress, thirdProgress } = props;
  // A change of percentage updates only the two bars, leaving the animation clock running.
  useLayoutEffect(() => {
    if (second) set(root.current?.querySelector('[data-tray-progress="0"]'), "width", .46 * secondProgress);
    if (third) set(root.current?.querySelector('[data-tray-progress="1"]'), "width", .46 * thirdProgress);
  }, [second, third, secondProgress, thirdProgress, props.task, props.trays]);
  return <ShopDrawing root={root} setup={props} />;
}

const ShopDrawing = memo(function ShopDrawing({ root, setup: props }: {
  root: RefObject<SVGSVGElement | null>;
  setup: Props;
}) {
  const { active, ...setup } = props;
  const paused = useGameTimeSource()?.isPaused;
  const clock = useRef({ time: 0, start: 0, task: setup.task, product: setup.product });
  useLayoutEffect(() => {
    const time = clock.current;
    if (time.task !== setup.task || time.product !== setup.product) {
      time.start = time.time;
      time.task = setup.task;
      time.product = setup.product;
    }
    const still = setup.task === "test" ? 1.05 : setup.task === "sale" ? 3.6 : 1.02;
    const draw = bindShop(root.current!, setup);
    return playSectorScene(
      root.current!,
      active && !paused && setup.task !== "empty",
      time,
      seconds => draw(seconds - time.start, seconds),
      paused ? time.time : time.start + still,
    );
  });
  const symbols = new Set(setup.catalog);
  for (const id of [setup.product, setup.second, setup.third]) if (id) symbols.add(id);
  const desk = <ShopDesk setup={setup} />;
  return (
    <svg
      ref={root}
      viewBox="0 0 1200 316"
      className="gadget-scene"
      data-task={setup.task}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <Caruggio />
      <ProductSymbols catalog={[...symbols]} />
      <ShopInterior setup={setup} />
      <ShopTeam count={setup.assistants} />
      {setup.task === "empty" ? (
        desk
      ) : (
        <g transform="translate(660 269) scale(.96)" id="bg-person">
          <AthleteAtDesk profile={sectorStaff.seller} headgear={<Pencil />}>
            <g transform={`scale(${1 / 0.96}) translate(-660 -269)`}>{desk}</g>
          </AthleteAtDesk>
        </g>
      )}
      <ShopFront setup={setup} />
    </svg>
  );
}, (a, b) => sameShop(a.setup, b.setup));
