import { BlogPostView, blogPostMetadata, blogPostParams } from "@/views/blog-post";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = blogPostParams;

export async function generateMetadata({ params }: BlogPostPageProps) {
  return blogPostMetadata((await params).slug);
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  return <BlogPostView slug={(await params).slug} />;
}
