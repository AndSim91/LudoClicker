import "./loadingScreen.css";

const layers = ["#073457", "#074369", "#066180", "#078190", "#0d97a0"];

export function LoadingScreen() {
  return (
    <div className="pov-loading">
      <svg className="pov-waves" viewBox="0 0 1440 810">
        {layers.map((fill, i) => (
          <path key={fill} fill={fill} transform={`translate(0 ${608 + i * 44})`}
            style={{ animationDuration: `${6.5 + i * .9}s`, animationDelay: `${-i * 2.8}s` }}
            d="M0 0q90 -47 180 -13T360 0q90 -33 180 2T720 0q90 -47 180 -13T1080 0q90 -33 180 2T1440 0q90 -47 180 -13T1800 0q90 -33 180 2T2160 0V260H0Z" />
        ))}
      </svg>
      <div className="pov-loader">
        <div className="pov-crest">
          <img src="/assets/ordine-emblem.webp" alt="" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <i key={i} style={{
            left: `${50 + (i % 2 ? 1 : -1) * (80 + 35 * Math.floor(i / 2))}%`,
            top: `${48 + Math.cos(i * 3.43) * 41}%`,
            animationDelay: `${-i * .9}s`,
          }} />)}
        </div>
        <strong>Caricamento in corso</strong>
        <div className="pov-meter"><span /></div>
      </div>
    </div>
  );
}
