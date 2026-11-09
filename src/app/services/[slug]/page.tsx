import { ServiceDetailView, serviceDetailMetadata, serviceDetailParams } from "@/views/service-detail";

interface ServiceDetailPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = serviceDetailParams;

export async function generateMetadata({ params }: ServiceDetailPageProps) {
  return serviceDetailMetadata((await params).slug);
}

export default async function ServiceDetailPage({ params }: ServiceDetailPageProps) {
  return <ServiceDetailView slug={(await params).slug} />;
}
