"use client";

import { useInView } from "@react-spring/web";

import { PixelGlass } from "@/components/3d/lazy";

/**
 * The contact page's 3D plate — GetLayers "Pixel Glass" (a glass ivy leaf
 * bending the IVY DEVS wordmark). Renders only while on screen.
 */
export const ContactScene = ({ className = "" }: { className?: string }) => {
  const [ref, inView] = useInView({ rootMargin: "10% 0px" });
  return (
    <div ref={ref} aria-hidden="true" className={`relative overflow-hidden rounded-panel bg-ink ${className}`}>
      <PixelGlass className="absolute inset-0" active={inView} />
    </div>
  );
};
