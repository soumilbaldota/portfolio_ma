import Link from "next/link";
import { SiteNav } from "./components/SiteNav";
import { blogs } from "./content/blogs";
import { education, experience, profile, projectGroups, projects } from "./content/library";

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <SiteNav />

      <main className="mx-auto max-w-[780px] px-5 pt-14 pb-24">
        {/* Intro */}
        <section className="pb-12 border-b border-[var(--hair)] flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-6">
          <div>
            <h1 className="font-display text-[clamp(1.85rem,4.5vw,2.75rem)] font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--ink)] whitespace-nowrap">
              {profile.name}
            </h1>
            <p className="mt-4 max-w-[56ch] text-[16px] leading-[1.65] text-[var(--prose)]">
              {profile.blurb} M.S. in Computer Science from{" "}
              <span className="text-[var(--ink)] font-medium">Columbia University</span>, starting
              Jan 4 at <span className="text-[var(--ink)] font-medium">Cloudflare</span> as a
              Systems Engineer on the Performance / MAPS team.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-[var(--muted)]">
              <a
                href={`mailto:${profile.email}`}
                className="underline decoration-[var(--hair)] underline-offset-4 hover:text-[var(--ink)] hover:decoration-[var(--ink)] transition-colors"
              >
                {profile.email}
              </a>
              <a
                href={profile.github}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[var(--hair)] underline-offset-4 hover:text-[var(--ink)] hover:decoration-[var(--ink)] transition-colors"
              >
                GitHub
              </a>
              <a
                href={profile.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[var(--hair)] underline-offset-4 hover:text-[var(--ink)] hover:decoration-[var(--ink)] transition-colors"
              >
                LinkedIn
              </a>
              <a
                href={profile.calendar}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[var(--hair)] underline-offset-4 hover:text-[var(--ink)] hover:decoration-[var(--ink)] transition-colors"
              >
                Calendar
              </a>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://github.com/soumilbaldota.png"
            alt={profile.name}
            width={112}
            height={112}
            className="h-24 w-24 sm:h-28 sm:w-28 rounded-full border border-[var(--hair)] object-cover shrink-0 bg-[var(--surface)]"
          />
        </section>

        {/* Writing (Date + Title only, reverse-chronological) */}
        <section id="writing" className="py-12 border-b border-[var(--hair)]">
          <div className="flex items-baseline justify-between mb-5">
            <h2 className="font-mono-ui text-[11.5px] uppercase tracking-[0.12em] text-[var(--faint)]">
              Writing
            </h2>
            <Link
              href="/writing"
              className="text-[12.5px] text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
            >
              All posts →
            </Link>
          </div>
          <ul className="divide-y divide-[var(--hair-soft)]">
            {blogs.map((post) => (
              <li key={post.slug}>
                <Link
                  href={`/writing/${post.slug}`}
                  className="group flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 py-3 transition-colors"
                >
                  <span className="text-[15px] font-medium text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                    {post.title}
                  </span>
                  <span className="font-mono-ui text-[12px] text-[var(--faint)] shrink-0">
                    {post.date}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Experience */}
        <section id="experience" className="py-12 border-b border-[var(--hair)]">
          <h2 className="font-mono-ui text-[11.5px] uppercase tracking-[0.12em] text-[var(--faint)] mb-6">
            Experience
          </h2>
          <div className="space-y-8">
            {experience.map((job) => (
              <div key={job.id} className="grid sm:grid-cols-[150px_1fr] gap-1.5 sm:gap-6">
                <div className="font-mono-ui text-[12px] text-[var(--faint)] pt-0.5">
                  {job.dates}
                </div>
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-[22px] flex items-center justify-center shrink-0">
                    {job.logo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={job.logo}
                        alt={`${job.company} logo`}
                        className={`object-contain ${
                          job.logoWide ? "h-[8px] w-auto max-w-[40px]" : "h-[18px] w-[18px]"
                        } ${job.logoInvertDark ? "logo-invert" : "logo-blue-pop"}`}
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-semibold text-[var(--ink)] leading-snug">
                      {job.company}
                    </h3>
                    <div className="text-[13.5px] text-[var(--muted)] mt-0.5">
                      {job.role} · {job.location}
                    </div>
                    <p className="text-[14.5px] leading-[1.6] text-[var(--prose)] mt-2">
                      {job.summary}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Education */}
        <section id="education" className="py-12 border-b border-[var(--hair)]">
          <h2 className="font-mono-ui text-[11.5px] uppercase tracking-[0.12em] text-[var(--faint)] mb-6">
            Education
          </h2>
          <div className="space-y-6">
            {education.map((edu) => (
              <div key={edu.school} className="grid sm:grid-cols-[150px_1fr] gap-1.5 sm:gap-6">
                <div className="font-mono-ui text-[12px] text-[var(--faint)] pt-0.5">
                  {edu.dates}
                </div>
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-[22px] flex items-center justify-center shrink-0">
                    {edu.logo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={edu.logo}
                        alt={`${edu.school} logo`}
                        className="h-[18px] w-[18px] object-contain logo-blue-pop"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-semibold text-[var(--ink)] leading-snug">
                      {edu.school}
                    </h3>
                    <div className="text-[14px] text-[var(--prose)] mt-0.5">
                      {edu.degree} · {edu.gpa}
                    </div>
                    {edu.note && (
                      <div className="text-[13px] text-[var(--muted)] mt-0.5">{edu.note}</div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Projects */}
        <section id="projects" className="py-12">
          <h2 className="font-mono-ui text-[11.5px] uppercase tracking-[0.12em] text-[var(--faint)] mb-6">
            Selected Projects
          </h2>
          <div className="space-y-8">
            {projectGroups.map((group) => {
              const items = projects.filter((p) => p.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group}>
                  <h3 className="text-[13px] font-semibold text-[var(--muted)] mb-3">
                    {group}
                  </h3>
                  <ul className="space-y-3.5">
                    {items.map((proj) => (
                      <li key={proj.id}>
                        <div className="flex flex-wrap items-baseline gap-x-2">
                          {proj.href ? (
                            <a
                              href={proj.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[14.5px] font-semibold text-[var(--ink)] underline decoration-[var(--hair)] underline-offset-4 hover:text-[var(--accent)] hover:decoration-[var(--accent)] transition-colors"
                            >
                              {proj.title}
                            </a>
                          ) : (
                            <span className="text-[14.5px] font-semibold text-[var(--ink)]">
                              {proj.title}
                            </span>
                          )}
                        </div>
                        <p className="text-[13.5px] leading-[1.58] text-[var(--muted)] mt-0.5">
                          {proj.desc}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <footer className="pt-8 border-t border-[var(--hair)] flex flex-wrap justify-between gap-2 text-[12.5px] text-[var(--faint)]">
          <span>{profile.name}</span>
          <span>{profile.location}</span>
        </footer>
      </main>
    </div>
  );
}
