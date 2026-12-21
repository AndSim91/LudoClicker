import { BLACK_BLADE, RAINBOW_BLADE, RAINBOW_STOPS } from "../../content/athleteLooks";

const rainbow = `linear-gradient(to top, ${RAINBOW_STOPS.join(", ")})`;

export function AppearanceSwatch({ color, shop, selected }: {
  color: string;
  shop?: "blade" | "tunic";
  selected?: boolean;
}) {
  const special = color === BLACK_BLADE || color === RAINBOW_BLADE;
  const classes = [shop && `shop-${shop}`, special && "special-blade"].filter(Boolean).join(" ");
  const style = shop ? { color } : { backgroundColor: color };
  return (
    <i aria-hidden="true" className={classes}
      style={{ ...style, backgroundImage: color === RAINBOW_BLADE ? rainbow : undefined }}>
      {selected && "✓"}
    </i>
  );
}
