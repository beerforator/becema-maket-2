import manifest from './imageManifest.json';
import {sitePath,appPath} from './sitePaths';

const byVariant = new Map(Object.values(manifest).flatMap(info => info.variants.map(item => [item.src, info])));
export function imageInfo(source) { return manifest[appPath(source)] || byVariant.get(appPath(source)); }
export function deliveryImage(source) { return sitePath(imageInfo(source)?.variants.at(-1).src || source); }
export function drawingAsset(source) { return sitePath(imageInfo(source)?.drawing); }
export function responsiveImage(source, pixels) {
  const variants = imageInfo(source)?.variants;
  return sitePath(variants?.find(item => item.width >= pixels)?.src || variants?.at(-1).src || source);
}
