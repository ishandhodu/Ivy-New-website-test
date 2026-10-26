/**
 * Home view — the Ivy Devs showreel ("The internet is being rebuilt"), a
 * scroll-driven WebGL showreel (the GetLayers AI Studio template, rebranded). A Server Component that
 * composes the fixed nav and the scroll stage; all motion/3D lives in the
 * client leaves under `views/home/` and `components/3d/`.
 */
import { getImageProps } from "next/image";
import { preload } from "react-dom";

import { homeContent } from "@/data/content/home";
import { IntroLoader } from "@/views/home/intro-loader";
import { SiteHeader } from "@/components/common/site-header";
import { ShowreelStage } from "@/views/home/showreel-stage";
import { RobotHome } from "@/views/robot-home";

/**
 * The hero's front image is the phone's LCP element, and the stage that renders
 * it mounts only after hydration — so its `priority` never reached the served
 * HTML and the fetch started ~3 s late on 4G. Preloaded from the server with
 * the same candidates `next/image` will pick, so the bytes are in flight while
 * the scripts download.
 */
const preloadHeroImage = () => {
  const { props } = getImageProps({ src: homeContent.hero.images.front, alt: "", fill: true, sizes: "64vmin" });
  preload(props.src, { as: "image", imageSrcSet: props.srcSet, imageSizes: props.sizes, fetchPriority: "high" });
};

export const HomeView = ({ robot = false }: { robot?: boolean }) => {
  // A robot gets the words at rest, in the HTML (D-016) — no loader, no stage.
  if (robot) return <RobotHome />;
  preloadHeroImage();
  return (
  <>
    {/* Immersive intro: turns the brand leaf, then lifts to reveal the page.
        Flips `useLoaderStore.ready` (page uncover) then `revealed` (header). */}
    <IntroLoader />

    {/* SiteHeader self-reveals its (normal-flow) nav bar once the loader has
        fully lifted — see its own `useLoaderStore.revealed` spring. Animating a
        wrapper's opacity around the fixed <header> snapped instead of fading.
        The stage is NOT opacity-gated: it renders at full opacity *under* the
        opaque loader (WebGL warms up) and is simply UNCOVERED when the loader
        lifts — fading a live WebGL surface in would hitch the reveal. */}
    <SiteHeader nav={homeContent.nav} logo={homeContent.logo} cta={homeContent.headerCta} />
    <main>
      <ShowreelStage content={homeContent} />
    </main>
  </>
);
};
