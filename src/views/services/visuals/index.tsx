"use client";

// The six showcase visuals as lazy chunks. The stage mounts one at a time (two
// during a cross-fade), so each chunk — three.js, orbloom, the tunnel engine —
// downloads only when its chapter is reached; the next chapter's chunk is
// fetched ahead (`preloadVisual`) but not mounted.
import dynamic from "next/dynamic";
import type { ComponentType } from "react";

import type { ServiceVisual, ServiceVisualId } from "@/data/content/services";

import type { VisualProps } from "./types";

type Loaders = { [K in ServiceVisualId]: () => Promise<ComponentType<VisualProps<K>>> };

const loaders: Loaders = {
  "site-tunnel": () => import("./site-tunnel").then((m) => m.SiteTunnel),
  "workflow-window": () => import("./workflow-window").then((m) => m.WorkflowWindow),
  "agent-orb": () => import("./agent-orb").then((m) => m.AgentOrb),
  "product-dashboard": () => import("./product-dashboard").then((m) => m.ProductDashboard),
  "blocky-grid": () => import("./blocky-grid").then((m) => m.BlockyGridVisual),
  "instant-quote": () => import("./instant-quote").then((m) => m.InstantQuote),
};

const lazy = <K extends ServiceVisualId>(load: Loaders[K]) => dynamic(load, { ssr: false, loading: () => null });

const SiteTunnel = lazy<"site-tunnel">(loaders["site-tunnel"]);
const WorkflowWindow = lazy<"workflow-window">(loaders["workflow-window"]);
const AgentOrb = lazy<"agent-orb">(loaders["agent-orb"]);
const ProductDashboard = lazy<"product-dashboard">(loaders["product-dashboard"]);
const BlockyGrid = lazy<"blocky-grid">(loaders["blocky-grid"]);
const InstantQuote = lazy<"instant-quote">(loaders["instant-quote"]);

/** Fetch a visual's chunk without mounting it (the module cache keeps it). */
export const preloadVisual = (id: ServiceVisualId | undefined) => {
  if (id) void loaders[id]().catch(() => {});
};

/** One visual, picked by its content's `kind` (keeps each one's props typed). */
export const ServiceVisualView = ({ visual, ...rest }: Omit<VisualProps, "visual"> & { visual: ServiceVisual }) => {
  switch (visual.kind) {
    case "site-tunnel":
      return <SiteTunnel visual={visual} {...rest} />;
    case "workflow-window":
      return <WorkflowWindow visual={visual} {...rest} />;
    case "agent-orb":
      return <AgentOrb visual={visual} {...rest} />;
    case "product-dashboard":
      return <ProductDashboard visual={visual} {...rest} />;
    case "blocky-grid":
      return <BlockyGrid visual={visual} {...rest} />;
    case "instant-quote":
      return <InstantQuote visual={visual} {...rest} />;
  }
};
