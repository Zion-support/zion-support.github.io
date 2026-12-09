export type Rgb = readonly [number, number, number];

const HEX_RADIX = 16;
const MAX_CHANNEL_VALUE = 255;
const SRGB_BREAKPOINT = 0.04045;
const SRGB_DIVISOR = 12.92;
const SRGB_OFFSET = 0.055;
const SRGB_SCALE = 1.055;
const SRGB_EXPONENT = 2.4;
const RED_WEIGHT = 0.2126;
const GREEN_WEIGHT = 0.7152;
const BLUE_WEIGHT = 0.0722;
const LUMINANCE_OFFSET = 0.05;
const NORMAL_AA_THRESHOLD = 4.5;
const NORMAL_AAA_THRESHOLD = 7;
const LARGE_AA_THRESHOLD = 3;

export interface HexColor {
  hex: string;
  rgb: Rgb;
}

export type ContrastResult =
  | { valid: false; error: string }
  | {
      valid: true;
      ratio: number;
      foreground: string;
      background: string;
      normalAA: boolean;
      normalAAA: boolean;
      largeAA: boolean;
      largeAAA: boolean;
    };

export function parseHexColor(input: string): HexColor | null {
  const value = input.trim().replace(/^#/, '');
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) {
    return null;
  }
  const expanded = value.length === 3
    ? Array.from(value, character => character + character).join('')
    : value;
  const hex = expanded.toLowerCase();
  return {
    hex: `#${hex}`,
    rgb: [
      Number.parseInt(hex.slice(0, 2), HEX_RADIX),
      Number.parseInt(hex.slice(2, 4), HEX_RADIX),
      Number.parseInt(hex.slice(4, 6), HEX_RADIX),
    ],
  };
}

function linearChannel(channel: number): number {
  const normalized = channel / MAX_CHANNEL_VALUE;
  return normalized <= SRGB_BREAKPOINT
    ? normalized / SRGB_DIVISOR
    : ((normalized + SRGB_OFFSET) / SRGB_SCALE) ** SRGB_EXPONENT;
}

// W3C WCAG 2.2, relative luminance and contrast ratio:
// https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
function relativeLuminance([red, green, blue]: Rgb): number {
  return RED_WEIGHT * linearChannel(red)
    + GREEN_WEIGHT * linearChannel(green)
    + BLUE_WEIGHT * linearChannel(blue);
}

export function calculateContrast(foreground: string, background: string): ContrastResult {
  const foregroundColor = parseHexColor(foreground);
  const backgroundColor = parseHexColor(background);
  if (!foregroundColor || !backgroundColor) {
    return { valid: false, error: 'Enter two valid 3- or 6-digit hex colors, such as #fff or #123456.' };
  }
  const first = relativeLuminance(foregroundColor.rgb);
  const second = relativeLuminance(backgroundColor.rgb);
  const ratio = (Math.max(first, second) + LUMINANCE_OFFSET)
    / (Math.min(first, second) + LUMINANCE_OFFSET);
  return {
    valid: true,
    ratio,
    foreground: foregroundColor.hex,
    background: backgroundColor.hex,
    // Compare the full precision result; rounding is only for display.
    normalAA: ratio >= NORMAL_AA_THRESHOLD,
    normalAAA: ratio >= NORMAL_AAA_THRESHOLD,
    largeAA: ratio >= LARGE_AA_THRESHOLD,
    largeAAA: ratio >= NORMAL_AA_THRESHOLD,
  };
}

