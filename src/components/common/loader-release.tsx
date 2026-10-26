"use client";

import { useLayoutEffect } from "react";

import { useLoaderStore } from "@/hooks/use-loader";

/** Mark the intro as done: un-gates the header's entrance (and the stage). */
export const releaseLoader = () => useLoaderStore.setState({ ready: true, revealed: true });

/**
 * What the intro loader would have released, for a page that has no loader —
 * the robot form of `/` and every sub-page (`/work`, `/services`, `/contact`).
 * `SiteHeader` reveals itself only on `useLoaderStore.revealed`, so without
 * this its bar would never fade in. Also tells a later client-side visit to `/`
 * to skip the intro (see `IntroLoader`).
 */
export const LoaderRelease = () => {
  useLayoutEffect(releaseLoader, []);
  return null;
};
