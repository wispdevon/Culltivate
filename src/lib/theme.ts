export const THEMES = ["dark", "light", "grey", "wisp", "rapidraw"] as const;
export type Theme = (typeof THEMES)[number];
export const GREY_SURROUND = "#767676";
export function validTheme(value: unknown): Theme {
  return THEMES.find(theme => theme === value) ?? "dark";
}
