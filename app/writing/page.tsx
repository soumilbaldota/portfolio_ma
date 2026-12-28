import Link from "next/link";
import type { Metadata } from "next";
import { SiteNav } from "../components/SiteNav";
import { blogs } from "../content/blogs";

export const metadata: Metadata = {
  title: "Writing — Soumil Baldota",
  description: "Notes and essays on systems, kernels, ML efficiency, and data analysis.",
};

export default function WritingIndexPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <SiteNav />
      <main className="mx-auto max-w-[780px] px-5 pt-14 pb-24">
        <h1 className="font-display text-[32px] font-semibold tracking-[-0.025em] mb-8">
          Writing
        </h1>
        <ul className="divide-y divide-[var(--hair)] border-t border-b border-[var(--hair)]">
          {blogs.map((post) => (
            <li key={post.slug}>
              <Link
                href={`/writing/${post.slug}`}
                className="group flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 py-4"
              >
                <span className="text-[16px] font-medium text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                  {post.title}
                </span>
                <span className="font-mono-ui text-[12.5px] text-[var(--faint)] shrink-0">
                  {post.date}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
