"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

import { markStageWarm, type StagePart } from "@/hooks/use-stage-warm";

/**
 * Draws a `frameloop`-gated canvas once, at mount, so its first live frame is
 * a plain frame.
 *
 * The stage's canvases start at `frameloop="never"` and switch on when their
 * scene scrolls into range (`useSceneFlag`). Never drawn until then, each one
 * compiled and linked its programs and uploaded its buffers in the frame the
 * flag flipped — on the main thread, mid-scroll (the sphere at gp 0.1 and the
 * aurora at the portfolio's lead-in: 200–350 ms frames, 2026-10-03). Here the
 * programs compile in parallel (`compileAsync`, KHR_parallel_shader_compile)
 * and one frame is drawn while the canvas is still hidden.
 *
 * Mount it as the canvas's last child, inside the same Suspense as anything
 * that loads (a model), so the whole scene is in the graph when it runs.
 *
 * `name` (the homepage scenes) reports the scene warm once that frame is
 * drawn, or once it has failed, so nothing waits on it; the phone intro loader
 * lifts only when every stage scene has (`use-stage-warm.ts`).
 */
export function Prewarm({ name }: { name?: StagePart }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let live = true;
    gl.compileAsync(scene, camera)
      .then(() => {
        if (!live) return;
        gl.render(scene, camera);
        if (name) markStageWarm(name);
      })
      .catch(() => {
        /* a lost context: the first live frame compiles instead */
        if (live && name) markStageWarm(name);
      });
    return () => {
      live = false;
    };
  }, [gl, scene, camera, name]);
  return null;
}
