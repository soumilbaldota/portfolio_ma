import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { SiteNav } from "../../components/SiteNav";
import { InlineReport } from "../../components/InlineReport";
import { SnugTpuPlots } from "../../components/SnugTpuPlots";
import { SimambaArch } from "../../components/SimambaArch";
import { SuperforkArch } from "../../components/SuperforkArch";
import { NatVsIpv6Diagram } from "../../components/NatVsIpv6Diagram";
import { JptHarnessDiagram } from "../../components/JptHarnessDiagram";
import { blogs, getBlogBySlug, readBlogMarkdown } from "../../content/blogs";

export function generateStaticParams() {
  return blogs.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogBySlug(slug);
  if (!post) return { title: "Not found" };
  return { title: `${post.title} - Soumil Baldota` };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogBySlug(slug);
  if (!post) notFound();

  const markdown = readBlogMarkdown(post.file);
  const wide = Boolean(post.reportHref);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <SiteNav />
      <main className={`mx-auto ${wide ? "max-w-[1060px]" : "max-w-[780px]"} px-5 pt-12 pb-24`}>
        <Link
          href="/writing"
          className="inline-block font-mono-ui text-[12px] text-[var(--muted)] hover:text-[var(--ink)] mb-6"
        >
          ← All writing
        </Link>

        <header className="pb-6 mb-8 border-b border-[var(--hair)]">
          <div className="font-mono-ui text-[12px] text-[var(--faint)] mb-2">
            {post.date}
          </div>
          <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.45rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-[var(--ink)]">
            {post.title}
          </h1>
        </header>

        {post.videoUrl && (
          <div className="mb-8">
            <video
              controls
              playsInline
              preload="metadata"
              className="w-full rounded-xl border border-[var(--hair)] bg-[#171717]"
            >
              <source src={post.videoUrl} type="video/mp4" />
            </video>
          </div>
        )}

        {post.reportHref && (
          <InlineReport src={post.reportHref} label={post.reportLabel} />
        )}

        {post.slug === "simamba" && <SimambaArch />}

        {post.slug === "container-forking-in-the-kernel" && <SuperforkArch />}

        {post.slug === "fuck-nat-encrypted-ipv6-chat" && <NatVsIpv6Diagram />}

        {post.slug === "your-gpu-is-lying-to-you" && <JptHarnessDiagram />}

        {post.slug !== "forking-a-secret-without-reading-it" && (
          <article className={`blog-prose ${wide ? "max-w-[740px]" : ""}`}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
          </article>
        )}

        {post.slug === "making-tpus-go-brrr" && <SnugTpuPlots />}
      </main>
    </div>
  );
}
