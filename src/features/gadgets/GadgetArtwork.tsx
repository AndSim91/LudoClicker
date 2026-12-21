import { memo } from "react";
import { getGadgetRarityClassName } from "../../content/gadgetRarities";
import type { GadgetProductId, GadgetRarity } from "../../game/types";

const PRODUCT_ARTWORK_URLS: Record<GadgetProductId, string> = {
  keychain: "/gadget-assets/portachiavi.webp",
  "sticker-set": "/gadget-assets/set-adesivi.webp",
  wristband: "/gadget-assets/polsino.webp",
  mug: "/gadget-assets/tazza.webp",
  tshirt: "/gadget-assets/maglietta.webp",
  cap: "/gadget-assets/cappellino.webp",
  underwear: "/gadget-assets/mutande.webp",
  "sports-tshirt": "/gadget-assets/maglietta-sportiva.webp",
  hoodie: "/gadget-assets/felpa.webp",
  "custom-hilt": "/gadget-assets/elsa-personalizzata.webp",
};

const PROCESS_ARTWORK_URLS: Record<GadgetProductId, string> = {
  keychain: "/gadget-assets/process/portachiavi-phases.webp",
  "sticker-set": "/gadget-assets/process/set-adesivi-phases.webp",
  wristband: "/gadget-assets/process/polsino-phases.webp",
  mug: "/gadget-assets/process/tazza-phases.webp",
  tshirt: "/gadget-assets/process/maglietta-phases.webp",
  cap: "/gadget-assets/process/cappellino-phases.webp",
  underwear: "/gadget-assets/process/mutande-phases.webp",
  "sports-tshirt": "/gadget-assets/process/maglietta-sportiva-phases.webp",
  hoodie: "/gadget-assets/process/felpa-phases.webp",
  "custom-hilt": "/gadget-assets/process/elsa-personalizzata-phases.webp",
};

const PROCESS_STAGES = ["sketch", "concept", "render", "prototype"] as const;

export type GadgetProcessStage = (typeof PROCESS_STAGES)[number];

export function GadgetProductArtwork({
  productId,
  rarity = "common",
  locked = false,
  ribbon,
}: {
  productId: GadgetProductId;
  rarity?: GadgetRarity;
  locked?: boolean;
  /** A tape across the photo: «In arrivo» on Gadget di carriera not back yet. */
  ribbon?: string;
}) {
  return (
    <div
      className={`gadget-product-artwork ${getGadgetRarityClassName(rarity)}${
        locked ? " is-locked" : ""
      }`}
      aria-hidden="true"
    >
      <img
        src={PRODUCT_ARTWORK_URLS[productId]}
        alt=""
        width="126"
        height="126"
        loading="lazy"
        decoding="async"
        draggable={false}
      />
      {ribbon ? <span className="gadget-product-ribbon">{ribbon}</span> : null}
    </div>
  );
}

export const GadgetProcessArtwork = memo(function GadgetProcessArtwork({
  productId,
  activeStage,
}: {
  productId: GadgetProductId;
  activeStage: number;
}) {
  return (
    <div className="gadget-process-artwork" aria-hidden="true">
      {PROCESS_STAGES.map((stage, index) => (
        <span
          className={`gadget-process-product-stage is-${stage} ${
            index < activeStage
              ? "is-complete"
              : index === activeStage
                ? "is-active"
                : "is-upcoming"
          }`}
          key={stage}
        >
          <span
            className="gadget-process-product-image"
            style={{ backgroundImage: `url(${PROCESS_ARTWORK_URLS[productId]})` }}
          />
        </span>
      ))}
    </div>
  );
});

const LAB_PRODUCTS: Record<GadgetProductId, string> = {
  keychain: "/assets/gadget-lab/keychain.webp",
  mug: "/assets/gadget-lab/mug.webp",
  tshirt: "/assets/gadget-lab/tshirt.webp",
  cap: "/assets/gadget-lab/cap.webp",
  "sticker-set": "/gadget-assets/banco/set-adesivi.webp",
  wristband: "/gadget-assets/banco/polsino.webp",
  underwear: "/gadget-assets/banco/mutande.webp",
  "sports-tshirt": "/gadget-assets/banco/maglietta-sportiva.webp",
  hoodie: "/gadget-assets/banco/felpa.webp",
  "custom-hilt": "/gadget-assets/banco/elsa-personalizzata.webp",
};

export function GadgetBenchArtwork({ productId }: { productId: GadgetProductId }) {
  return (
    <div className="gadget-bench-art" aria-hidden="true">
      <img src={LAB_PRODUCTS[productId]} alt="" decoding="async" draggable={false} />
    </div>
  );
}
