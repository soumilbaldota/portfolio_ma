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
            `\n.inline-report-root header, .inline-report-root footer, .inline-report-root .topnav, .inline-report-root article.card > h1:first-child { display: none; }` +
            `\n.inline-report-root { background: transparent; border-radius: 16px; }` +
            `\nhtml.dark .inline-report-root {
              --bg: #111110;
              --card: #1a1a18;
              --surface: #1a1a18;
              --stage-bg: #1e293b;
              --mouth-bg: #1e293b;
              --ink: #f3f2ed;
              --muted: #a1a098;
              --border: #2a2a26;
              --shadow: 0 6px 22px rgba(0, 0, 0, 0.35);
            }` +
            `\nhtml.dark .inline-report-root .tabs { background: #232320; border-color: #2a2a26; }` +
            `\nhtml.dark .inline-report-root .tabs button { color: #a1a098; }` +
            `\nhtml.dark .inline-report-root .tabs button.active { background: #1a1a18; color: #f3f2ed; }` +
            `\nhtml.dark .inline-report-root select { background: #232320; color: #f3f2ed; border-color: #2a2a26; }` +
            `\nhtml.dark .inline-report-root .why-chip, html.dark .inline-report-root .chip, html.dark .inline-report-root .clip { background: #232320; border-color: #2a2a26; color: #e6e5de; }` +
            `\nhtml.dark .inline-report-root .clip p { color: #d6d5ce; }` +
            `\nhtml.dark .inline-report-root .matrix th { background: #232320; color: #a1a098; border-color: #2a2a26; }` +
            `\nhtml.dark .inline-report-root .matrix td { border-color: #2a2a26; }` +
            `\nhtml.dark .inline-report-root .info-dot { background: #232320; border-color: #3f3f3a; color: #a1a098; }` +
            `\nhtml.dark .inline-report-root .zone-label, html.dark .inline-report-root .zone-sub { fill: #f1f5f9; }` +
            `\nhtml.dark .inline-report-root article.card p, html.dark .inline-report-root article.card ul, html.dark .inline-report-root article.card ol { color: #d6d5ce; }` +
            `\nhtml.dark .inline-report-root article.card code { background: #262623; color: #e6e5de; }` +
            `\nhtml.dark .inline-report-root .stage { background: #1c222a; border-color: #2f3a47; }` +
            `\nhtml.dark .inline-report-root .sbox { background: #20201d; border-color: #2e2e2a; }` +
            `\nhtml.dark .inline-report-root .sbox ul { color: #d6d5ce; }` +
            `\nhtml.dark .inline-report-root .realm { color: #60a5fa; }` +
            `\nhtml.dark .inline-report-root .ns { color: #fb923c; }` +
            `\nhtml.dark .inline-report-root .fig { background-color: #16171a; background-image: radial-gradient(rgba(226, 232, 240, 0.08) 1px, transparent 1.2px); border-color: #2f333b; }` +
            `\nhtml.dark .inline-report-root .fig svg { color: #e2e8f0; }` +
            `\nhtml.dark .inline-report-root .fig svg text { stroke: #16171a; }` +
            `\nhtml.dark .inline-report-root .fig svg .rk[data-solid] { fill: #16171a; }` +
            `\nhtml.dark .inline-report-root .fig svg .mut, html.dark .inline-report-root .fig svg .c-mut { color: #94a3b8; }` +
            `\nhtml.dark .inline-report-root .fig svg .c-realm { color: #60a5fa; }` +
            `\nhtml.dark .inline-report-root .fig svg .c-ns { color: #fb923c; }` +
            `\nhtml.dark .inline-report-root #ah path { stroke: #e2e8f0; }` +
            `\nhtml.dark .inline-report-root figcaption { color: #a1a098; }` +
            `\nhtml.dark .inline-report-root figcaption b { color: #f3f2ed; }`;
          document.head.appendChild(styleEl);
        }

        // Collect scripts (external + inline) before removing from markup
        const scriptEls = Array.from(doc.body.querySelectorAll("script"));
        const extSrcs = scriptEls.filter((sc) => sc.src).map((sc) => sc.src);
        const scriptTexts = scriptEls.filter((sc) => !sc.src).map((sc) => sc.textContent || "");
        scriptEls.forEach((sc) => sc.remove());

        containerRef.current.innerHTML = doc.body.innerHTML;

        // Also inject any Google Fonts <link> tags not already present
        Array.from(doc.head.querySelectorAll('link[rel="stylesheet"]')).forEach((lnk) => {
          const href = lnk.getAttribute("href");
          if (href && !document.querySelector(`link[href="${href}"]`)) {
            const el = document.createElement("link");
            el.rel = "stylesheet";
            el.href = href;
            document.head.appendChild(el);
          }
        });

        // Load external scripts (e.g. roughjs) first
        for (const extSrc of extSrcs) {
          const ext = document.createElement("script");
          ext.src = extSrc;
          await new Promise<void>((resolve) => {
            ext.onload = () => resolve();
            ext.onerror = () => resolve();
            document.body.appendChild(ext);
          });
          injectedScripts.push(ext);
        }
        // Run inline scripts in order
        for (const code of scriptTexts) {
          if (!code.trim()) continue;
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
