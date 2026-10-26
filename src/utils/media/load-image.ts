import { getImageProps } from "next/image";

/**
 * Canvas textures from the Next image optimizer (WebP/AVIF) rather than the
 * raw files. `getImageProps` at a square `width` returns the candidate the
 * optimizer would serve for that size (its 2× entry), so a 400 request lands
 * near 1024 px, a 320 request near 640 px.
 */
export const optimisedSrc = (src: string, width: number): string =>
  getImageProps({ src, alt: "", width, height: width }).props.src;

/** Resolves once the image has decoded enough to draw — a canvas engine must
 *  only ever be handed loaded images (they cache rendered cards by identity). */
export const loadImage = (src: string, width: number): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = optimisedSrc(src, width);
  });
