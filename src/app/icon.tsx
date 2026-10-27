import { ImageResponse } from "next/og";

import { BRAND, LEAF_PATH, LEAF_VEIN_PATH, LEAF_VIEWBOX } from "@/lib/brand";

// Generated favicon — the neon-green brand leaf on a dark rounded tile. Doubles as the
// PWA icon referenced by `app/manifest.ts`.
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 112,
          background: `radial-gradient(60% 60% at 50% 42%, ${BRAND.blueDeep} 0%, ${BRAND.background} 70%)`,
        }}
      >
        <svg width="320" height="320" viewBox={LEAF_VIEWBOX}>
          <path d={`${LEAF_PATH} ${LEAF_VEIN_PATH}`} fill={BRAND.neon} fillRule="evenodd" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
