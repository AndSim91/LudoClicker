export function ChroniclesLight() {
    return (
    <defs>
      <clipPath id="ck-arch"><path d="M391 543V328a249 249 0 0 1 498 0v215Z" /></clipPath>
      <filter id="ck-silhouette" colorInterpolationFilters="sRGB">
        <feColorMatrix values=".16 0 0 0 .025  0 .16 0 0 .03  0 0 .16 0 .105  0 0 0 1 0" />
      </filter>
      <linearGradient id="ck-shadow" x2="0" y2="1">
        <stop stopColor="#180f27" stopOpacity=".72" /><stop offset="1" stopColor="#180f27" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="ck-rays" x2="0" y2="1">
        <stop stopColor="#ffe8a7" stopOpacity=".25" /><stop offset="1" stopColor="#ffdc98" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="ck-footer" x2="0" y2="1">
        <stop stopColor="#040e23" stopOpacity="0" /><stop offset=".27" stopColor="#060e25" stopOpacity=".35" />
        <stop offset=".56" stopColor="#020a19" stopOpacity=".91" /><stop offset="1" stopColor="#030818" />
      </linearGradient>
      <radialGradient id="ck-vignette" r=".69">
        <stop offset=".33" stopColor="#010617" stopOpacity="0" /><stop offset="1" stopColor="#010714" stopOpacity=".76" />
      </radialGradient>
      {[["gold", "#ffae34"], ["sun", "#fff6be"], ["ice", "#42dfff"]].map(([id, color]) => (
        <radialGradient id={`ck-${id}`} key={id}>
          <stop stopColor={color} /><stop offset=".5" stopColor={color} stopOpacity=".28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      ))}
      <path id="ck-star" d="M0 -8Q.5 -.5 6 0Q.5 .5 0 8Q-.5 .5 -6 0Q-.5 -.5 0 -8" />
      <g id="ck-flare" fill="url(#ck-sun)">
        <ellipse rx="330" ry="6" /><ellipse rx="51" ry="72" />
        <use href="#ck-star" transform="scale(3.5)" fill="#fffdf3" />
      </g>
    </defs>
  );
}

export function ChroniclesDust({ time }: { time: number }) {
  return Array.from({ length: 104 }, (_, i) => {
    const x = i * 337 % 1280 + 29 * Math.sin(i + time * .71);
    const y = (i * 193 % 762 + 762 - (19 + i % 27) * time) % 762;
    return <use key={i} href="#ck-star" transform={`translate(${x} ${y}) scale(${i % 6 ? .43 : 1})`}
      fill={i % 2 ? "#ffe09e" : "#a6eaff"} opacity={.46 + .44 * Math.sin(i + 3.16 * time)} />;
  });
}
