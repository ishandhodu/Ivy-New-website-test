import { CaseStudyView, caseStudyMetadata, caseStudyParams } from "@/views/case-study";

interface CaseStudyPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = caseStudyParams;

export async function generateMetadata({ params }: CaseStudyPageProps) {
  return caseStudyMetadata((await params).slug);
}

export default async function CaseStudyPage({ params }: CaseStudyPageProps) {
  return <CaseStudyView slug={(await params).slug} />;
}
