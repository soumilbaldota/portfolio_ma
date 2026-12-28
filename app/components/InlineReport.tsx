"use client";

import { useEffect, useRef, useState } from "react";

interface InlineReportProps {
  src: string;
  label?: string;
}

function scopeCss(css: string, scope: string): string {
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const scoped = cleaned
    .replace(/:root\b/g, scope)
    .replace(/\*\s*\{\s*box-sizing:\s*border-box;\s*\}/g, "")
    .replace(/\bbody\s*\{/g, `${scope} {`)
    .replace(/\bhtml\s*\{[^}]*\}/g, "");

  const prefixBlock = (text: string): string => {
    let out = "";
    let i = 0;
    const n = text.length;
    while (i < n) {
      if (text[i] === "@") {
        const b = text.indexOf("{", i);
        if (b === -1) {
          out += text.slice(i);
          break;
        }
        const header = text.slice(i, b + 1);
        let depth = 1;
        let j = b + 1;
        while (j < n && depth > 0) {
          if (text[j] === "{") depth++;
          else if (text[j] === "}") depth--;
          j++;
        }
        const inner = text.slice(b + 1, j - 1);
        out += header + (header.startsWith("@media") ? prefixBlock(inner) : inner) + "}";
        i = j;
        continue;
      }
      const b = text.indexOf("{", i);
      if (b === -1) {
        out += text.slice(i);
        break;
      }
      const sel = text.slice(i, b).trim();
      let depth = 1;
      let j = b + 1;
      while (j < n && depth > 0) {
        if (text[j] === "{") depth++;
        else if (text[j] === "}") depth--;
        j++;
      }
      const body = text.slice(b + 1, j - 1);
      if (sel) {
        const parts = sel
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean)
          .map((p) => (p.startsWith(scope) ? p : `${scope} ${p}`));
        out += `${parts.join(", ")} {${body}}\n`;
      }
      i = j;
    }
    return out;
  };

  return prefixBlock(scoped);
}

export function InlineReport({ src, label }: InlineReportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const styleId = `inline-report-style-${src.replace(/[^a-z0-9]/gi, "-")}`;
    const injectedScripts: HTMLScriptElement[] = [];

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(src);
        if (!res.ok) throw new Error(`Failed to load report (${res.status})`);
        const html = await res.text();
        if (cancelled || !containerRef.current) return;

        const doc = new DOMParser().parseFromString(html, "text/html");

        // Scope and inject CSS once
        const styles = Array.from(doc.querySelectorAll("style"))
          .map((s) => s.textContent || "")
          .join("\n");
        let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
        if (!styleEl) {
          styleEl = document.createElement("style");
          styleEl.id = styleId;
          styleEl.textContent =
            scopeCss(styles, ".inline-report-root") +
            `\n.inline-report-root .container, .inline-report-root .page { max-width: 100%; padding: 0; }` +
            `\n.inline-report-root header, .inline-report-root footer { display: none; }` +
            `\n.inline-report-root { color: #1e293b; border-radius: 16px; }`;
          document.head.appendChild(styleEl);
        }

        // Remove scripts before mounting markup
        const scriptTexts = Array.from(doc.body.querySelectorAll("script")).map(
          (sc) => sc.textContent || ""
        );
        doc.body.querySelectorAll("script").forEach((sc) => sc.remove());

        containerRef.current.innerHTML = doc.body.innerHTML;

        // Run scripts in order scoped cleanly
        for (const code of scriptTexts) {
          const safeCode = code.replace(
            /document\.getElementById\("hdr-meta"\)\.textContent\s*=/g,
            'const _hm = document.getElementById("hdr-meta"); if (_hm) _hm.textContent ='
          );
          const sc = document.createElement("script");
          sc.textContent = `(function(){\n${safeCode}\n})();`;
          document.body.appendChild(sc);
          injectedScripts.push(sc);
        }
        setLoading(false);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load interactive report");
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
      injectedScripts.forEach((sc) => sc.remove());
      const styleEl = document.getElementById(styleId);
      if (styleEl) styleEl.remove();
    };
  }, [src]);

  return (
    <section className="my-10">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="font-mono-ui text-[11.5px] uppercase tracking-[0.12em] text-[var(--faint)]">
          {label ?? "Interactive Report"}
        </span>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[12.5px] text-[var(--accent)] hover:underline"
        >
          Open standalone ↗
        </a>
      </div>
      {loading && (
        <div className="rounded-xl border border-[var(--hair)] bg-[var(--surface)] px-5 py-8 text-center text-[13.5px] text-[var(--muted)]">
          Loading interactive charts...
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-[13.5px] text-red-700">
          {error}
        </div>
      )}
      <div
        ref={containerRef}
        className={`inline-report-root ${loading ? "hidden" : "block"}`}
      />
    </section>
  );
}
