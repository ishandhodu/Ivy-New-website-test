"use client";

import { isRobotView } from "@/components/common/robot-view";
import { LoaderRelease, releaseLoader } from "@/components/common/loader-release";

// At module evaluation, from the server's marker: the header's entrance spring
// reads `revealed` on its first render.
if (isRobotView()) releaseLoader();

/**
 * What the intro loader would have released, for the robot form of `/`. The
 * robot form renders no loader, and the header reveals itself only on
 * `useLoaderStore.revealed`. Sub-pages use `LoaderRelease` directly.
 */
export const RobotRelease = LoaderRelease;
