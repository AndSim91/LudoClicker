import { venueArt } from "../arena/venueArt";

/** The same centre line and foot plane run through the rented room and the stadium. */
export function GymFloor({ bare = false }: { bare?: boolean }) {
  const width = 1080;
  const x = 320 - width / 2;
  return (
    <>
      <defs>
        <linearGradient id="gym-varnish" x2="0" y2="1">
          <stop stopColor="#04101f" stopOpacity=".96" />
          <stop offset=".18" stopColor="#072448" stopOpacity=".36" />
          <stop offset="1" stopColor="#020b1a" stopOpacity=".94" />
        </linearGradient>
        <radialGradient id="gym-reflection">
          <stop stopColor="#fff5c3" />
          <stop offset=".23" stopColor="#ffba53" stopOpacity=".68" />
          <stop offset="1" stopColor="#ea7026" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gym-skylight">
          <stop stopColor="#99ffff" stopOpacity=".69" />
          <stop offset="1" stopColor="#1fbcf6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-1400" y="139" width="3440" height="90" fill="#051322" />
      {bare ? (
        // Use the unpainted boards between the old court lines.
        <svg x={x} y="139" width={width} height="58" opacity=".76">
          <defs>
            <pattern id="gym-boards" patternUnits="userSpaceOnUse" width="270" height="58" viewBox="126 37 119 255"
              preserveAspectRatio="none">
              <image href={venueArt.parquet} width="610" height="336" preserveAspectRatio="none" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#gym-boards)" />
        </svg>
      ) : (
        <image href={venueArt.parquet} x={x} y="139" width={width} height="58"
          preserveAspectRatio="none" opacity=".68" />
      )}
      <rect x="-1400" y="139" width="3440" height="54" fill="url(#gym-varnish)" />
      <path d="M-1200 140H1840" stroke="#7ab5d0" strokeOpacity=".36" />
      <g fill="url(#gym-reflection)">
        <ellipse cx="320" cy="153" rx="230" ry="36" opacity=".67" />
      </g>
      <path d="M610 146h40l-67 46h-60zM656 146h41l-52 46h-56z" fill="#6ec7ff" opacity=".14" />
      <ellipse cx="627" cy="157" rx="105" ry="24" fill="url(#gym-skylight)" opacity=".42" />
    </>
  );
}
