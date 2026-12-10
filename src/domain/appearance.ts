export const defaultPalette = {
  background: "#f8fafc",
  buttons: "#1765f3",
  cards: "#ffffff",
  text: "#13223b",
  subtext: "#69758a",
};
export type StorePalette = typeof defaultPalette;
export function paletteFor(
  value?: Partial<StorePalette>,
  legacy?: string,
): StorePalette {
  const result = {
    ...defaultPalette,
    buttons: legacy || defaultPalette.buttons,
  };
  for (const key of Object.keys(result) as (keyof StorePalette)[]) {
    const color = value?.[key];
    if (color && /^#[0-9a-f]{6}$/i.test(color)) result[key] = color;
  }
  return result;
}
export function readableOn(hex: string) {
  const rgb = hex
    .slice(1)
    .match(/../g)!
    .map((v) => {
      const c = parseInt(v, 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] > 0.179
    ? "#101828"
    : "#ffffff";
}
