// Lo zoom del browser e il cambio di monitor possono variare la densità
// dei pixel senza modificare le dimensioni dell'elemento nella pagina.
export function watchSvgSize(element: SVGSVGElement, update: () => void) {
  let resolution: MediaQueryList | undefined;
  function resize() {
    resolution?.removeEventListener("change", resize);
    resolution = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    resolution.addEventListener("change", resize);
    update();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(element);
  return () => {
    observer.disconnect();
    resolution?.removeEventListener("change", resize);
  };
}
