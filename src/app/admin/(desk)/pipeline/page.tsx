import type { Metadata } from "next";

import { PipelineView } from "@/views/admin/pipeline";

export const metadata: Metadata = { title: "Pipeline" };

export default function DeskPipelinePage() {
  return <PipelineView />;
}
