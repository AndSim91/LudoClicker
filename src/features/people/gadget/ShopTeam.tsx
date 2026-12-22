import { memo } from "react";
import { AthleteAtDesk } from "../AthleteAtDesk";
import { sectorStaff } from "../sectorStaff";

const stations = [
  { role: "orders", profile: sectorStaff.editor, x: 1145, y: 210, scale: -.59 },
  { role: "packing", profile: sectorStaff.technician, x: 814, y: 190, scale: .51 },
  { role: "pickup", profile: sectorStaff.helper, x: 184, y: 246, scale: .57 },
] as const;

/** The rear benches sit behind the seller and the counter. Each actor has its own joints. */
export const ShopTeam = memo(function ShopTeam({ count }: { count: number }) {
  return stations.slice(0, count).map(({ role, profile, x, y, scale }) => (
    <g key={role} data-assistant={role} transform={`translate(${x} ${y}) scale(${scale} ${Math.abs(scale)})`}>
      <AthleteAtDesk profile={profile}>
        <path d="M37 -45H178L190 -28V58H37Z" fill="#243744" stroke="#181923" strokeWidth="4" />
        <path d="M37 -45H177L190 -28H37Z" fill="#936141" stroke="#efac63" strokeWidth="3" />
        {role === "orders" ? (
          <g transform="translate(113 -49) skewX(-16)">
            <rect x="-43" y="-25" width="94" height="34" rx="4" fill="#172f45" stroke="#91bab8" strokeWidth="3" />
            <path d="M-31 -14H40M-32 -4H-10M0 -4H30" stroke="#ffc577" strokeWidth="5" strokeDasharray="7 6" />
          </g>
        ) : (
          <g data-parcel="">
            <use href="#bg-parcel" transform="scale(1.34)" />
            <path d="M-4 -29H5V3H-4Z" fill="#e2a353" />
          </g>
        )}
      </AthleteAtDesk>
      {role === "pickup" && (
        <g>
          <path d="M-38 -32H196V126H-38Z" fill="url(#bg-wood)" stroke="#35242a" strokeWidth="4" />
          <path d="M-33 -25H190M-33 -11H191" stroke="#da9e62" strokeWidth="4" />
          <use href="#bg-crest" transform="translate(13 44) scale(1.3)" />
        </g>
      )}
    </g>
  ));
});
