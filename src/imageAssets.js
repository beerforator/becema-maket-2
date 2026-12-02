import manifest from './imageManifest.json';

const byVariant = new Map(Object.values(manifest).flatMap(info => info.variants.map(item => [item.src, info])));
export function imageInfo(source) { return manifest[source] || byVariant.get(source); }
export function deliveryImage(source) { return imageInfo(source)?.variants.at(-1).src || source; }
export function drawingAsset(source) { return imageInfo(source)?.drawing; }
export function responsiveImage(source, pixels) {
  const variants = imageInfo(source)?.variants;
  return variants?.find(item => item.width >= pixels)?.src || variants?.at(-1).src || source;
}
