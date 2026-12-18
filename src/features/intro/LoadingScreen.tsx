import "./loadingScreen.css";

export function LoadingScreen() {
  return (
    <div className="pov-loading">
      <canvas className="pov-waves" width="1440" height="810" aria-hidden="true" />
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
