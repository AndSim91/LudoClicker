// Dal bordo illuminato all'ombra del cilindro. Le fasce larghe danno lo
// stesso riflesso satinato al metallo dell'impugnatura e agli inserti.
export type Metal = readonly [number, string][];

function mix(a: string, b: string, t: number) {
  return "#" + [1, 3, 5].map(i => {
    const start = parseInt(a.slice(i, i + 2), 16);
    const end = parseInt(b.slice(i, i + 2), 16);
    return Math.round(start * (1 - t) + end * t).toString(16).padStart(2, "0");
  }).join("");
}

function satin(shade: string, middle: string, base: string, glint: string, edge: string): Metal {
  return [
    [0, mix(glint, edge, .20)], [.035, mix(middle, glint, .33)], [.107, middle], [.177, base],
    [.258, mix(base, glint, .75)], [.325, glint], [.365, mix(glint, edge, .09)], [.425, mix(base, glint, .89)],
    [.52, mix(base, glint, .48)], [.63, base], [.716, middle], [.853, shade], [.911, mix(shade, glint, .175)],
    [.973, mix(shade, glint, .46)], [1, mix(base, edge, .56)],
  ];
}

function tint(metal: Metal, color: string, amount: number): Metal {
  return metal.map(([position, c]) => [position, mix(c, color, amount)]);
}

function polaris(main: Metal, edge: string) {
  const silver: Metal = [[0, "#556171"], [.12, "#bac3cf"], [.34, "#f5f4ed"], [.74, "#9babbc"], [.89, "#657385"], [1, "#c6cfd4"]];
  return {
    main, outline: tint(main, edge, .03), side: tint(main, edge, .16), groove: tint(main, "#02040a", .67),
    rim: tint(main, edge, .36), cap: tint(main, edge, .51), trim: tint(silver, edge, .16),
    logo: mix("#e5eaf1", edge, .24),
  };
}

const ruby = satin("#290712", "#570e1e", "#8b0d1e", "#bd414a", "#ec9192");
const copper = satin("#52211b", "#8b4030", "#bc6147", "#ea9d78", "#ffddbf");
const gold = satin("#906333", "#b78d4d", "#ddb271", "#ffe0ad", "#fff5d3");
const oil = satin("#02121f", "#052b39", "#094454", "#236878", "#83b4bf");
const surf = satin("#118e96", "#25b6bc", "#44d5cc", "#96f2dc", "#c4fff5");
const rose = satin("#8a422a", "#b56d50", "#e29c76", "#ffceb0", "#ffe6ce");

export const METALS = {
  "cobalt-nebula": polaris(satin("#060d29", "#0c1948", "#172e6c", "#435f9d", "#a8beea"), "#a8beea"),
  "blood-moon": polaris(ruby, "#ec9192"),
  "dark-matter": polaris(satin("#050609", "#0d0e13", "#1c1e23", "#44464b", "#909296"), "#909296"),
  lanterna: {
    main: copper, outline: tint(copper, "#763012", .31), gold, ochre: tint(gold, "#451c0b", .40),
    warm: tint(gold, "#fff2bf", .48), bar: tint(gold, "#d8721a", .56), red: tint(ruby, "#360d17", .30),
    groove: tint(copper, "#4f1d13", .48),
  },
  abisso: {
    main: oil, outline: tint(oil, "#4bded2", .29), surf, groove: tint(surf, "#0e5969", .48),
    waves: tint(surf, "#cbfff3", .13),
  },
  meridiana: {
    main: satin("#080810", "#15131e", "#242330", "#504857", "#9b98a4"), outline: rose,
    stone: satin("#b05b1d", "#d98928", "#ffb842", "#ffe388", "#fff4de"), trim: tint(rose, "#fff8df", .14),
  },
};
