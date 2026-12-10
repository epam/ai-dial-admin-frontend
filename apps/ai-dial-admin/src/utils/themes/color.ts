const HEX_COLOR = /^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_LENGTH = 7;
const BLACK_LUMINANCE_OFFSET = 0.05;
const WHITE_LUMINANCE_OFFSET = 1.05;

export const isHexColor = (value?: string): value is string => value != null && HEX_COLOR.test(value);

export const withAlpha = (hex: string, alpha: string): string => `${hex.slice(0, RGB_LENGTH)}${alpha}`;

const toLinear = (channel: number): number => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

const getRelativeLuminance = (hex: string): number => {
  const [red, green, blue] = [1, 3, 5].map((start) => toLinear(parseInt(hex.slice(start, start + 2), 16)));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

export const isDarkColor = (hex: string): boolean => {
  const luminance = getRelativeLuminance(hex) + BLACK_LUMINANCE_OFFSET;
  return WHITE_LUMINANCE_OFFSET / luminance > luminance / BLACK_LUMINANCE_OFFSET;
};
