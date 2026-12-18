import previews from "./scenePreviews.json";

const versions: Record<string, string> = previews.images;

/** Un URL nuovo solo quando cambiano i pixel della foto. */
export function previewUrl(name: string) {
  const folder = name === "primo-podio" ? "ander-games" : "scenes";
  const url = `/assets/${folder}/${name}.webp`;
  return versions[name] ? `${url}?v=${versions[name]}` : url;
}
