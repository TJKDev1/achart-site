// The site's icons and its Open Graph image, made at build time from the brand's SVG files
// (src/brand) and the default theme.
import { encodePng } from "./png.ts";
import { blankImage, fillPath, type Image } from "./raster.ts";
import { brandTeal, resolveTheme } from "./theme/resolve.ts";
import { defaultTheme } from "./theme/themes.ts";

interface Drawing {
  width: number;
  height: number;
  d: string;
}

/** The viewBox size and path data of a one-path brand file. */
export function drawingOf(svg: string): Drawing {
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/u.exec(svg);
  const d = /\sd="([^"]+)"/u.exec(svg)?.[1];
  if (box === null || d === undefined) throw new Error("not a one-path brand file");
  return { width: Number(box[1]), height: Number(box[2]), d };
}

/**
 * A brand file for a browser tab: teal for light tab bars, the light teal for dark ones. The
 * files fill with currentColor, which an icon has no page to inherit from.
 */
export function tabIcon(svg: string): string {
  const style = `<style>path{fill:${brandTeal.light}}@media (prefers-color-scheme:dark){path{fill:${brandTeal.dark}}}</style>`;
  return svg.replace(/(<svg[^>]*>)/u, `$1${style}`);
}

/** The default theme's dark background with `drawing` in teal, `size` pixels tall, centred. */
function onBrand(width: number, height: number, drawing: Drawing, size: number): Image {
  const image = blankImage(width, height, resolveTheme(defaultTheme, "dark").bg);
  const scale = size / drawing.height;
  const at = { scale, x: (width - drawing.width * scale) / 2, y: (height - size) / 2 };
  fillPath(image, drawing.d, at, brandTeal.dark);
  return image;
}

/** The 1200 × 630 image link previews show: the wordmark. */
export function ogImage(wordmarkSvg: string): Uint8Array {
  return encodePng(onBrand(1200, 630, drawingOf(wordmarkSvg), 120));
}

/** The 180 × 180 home-screen icon: the mark, with clear space of a quarter of its height. */
export function touchIcon(markSvg: string): Uint8Array {
  return encodePng(onBrand(180, 180, drawingOf(markSvg), 120));
}
