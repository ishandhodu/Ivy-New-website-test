import { preloadShowreelScenes } from "@/components/3d/lazy";

/**
 * One of the homepage's first-screen images, as the homepage will ask for it:
 * a `next/image` `srcSet` + `sizes` (the browser picks the same candidate the
 * homepage's `<img>` will), or a plain URL (the flight tiles' CSS backgrounds).
 */
export interface WarmImage {
  src: string;
  srcSet: string;
  sizes: string;
  /** A WebGL texture: three's loaders fetch in CORS mode, so match it for the same cache entry. */
  crossOrigin?: "anonymous";
}

const decodeImage = ({ src, srcSet, sizes, crossOrigin }: WarmImage): Promise<void> => {
  const img = new Image();
  img.decoding = "async";
  if (crossOrigin) img.crossOrigin = crossOrigin;
  if (srcSet) {
    img.sizes = sizes;
    img.srcset = srcSet;
  }
  img.src = src;
  return img.decode();
};

/**
 * What the homepage needs before its first scroll, fetched while the phone
 * welcome screen counts down (ADR-0042): the route itself, the five scenes'
 * chunks (three.js, fiber, drei and each scene, evaluated now so the homepage
 * mounts them from the module cache), and its first-screen images at the
 * exact URLs it will request. Resolves once everything has settled and never
 * rejects: a piece that failed simply loads again on the homepage, as it
 * always did.
 */
export const warmHome = async (prefetch: (href: string) => void, images: readonly WarmImage[]): Promise<void> => {
  prefetch("/");
  await Promise.allSettled([preloadShowreelScenes(), ...images.map(decodeImage)]);
};
