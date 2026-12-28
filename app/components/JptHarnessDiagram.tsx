"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    rough?: {
      svg: (svg: SVGSVGElement) => {
        rectangle: (
          x: number,
          y: number,
          w: number,
          h: number,
          opts?: Record<string, unknown>
        ) => SVGElement;
        linearPath: (
          pts: [number, number][],
          opts?: Record<string, unknown>
        ) => SVGElement;
      };
    };
  }
}

export function JptHarnessDiagram() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const href =
      "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&family=Patrick+Hand&display=swap";
    if (!document.querySelector(`link[href="${href}"]`)) {
      const lnk = document.createElement("link");
      lnk.rel = "stylesheet";
      lnk.href = href;
      document.head.appendChild(lnk);
    }

    const SVGNS = "http://www.w3.org/2000/svg";

    function sketch() {
      const svg = svgRef.current;
      if (!svg || !window.rough) return;
      svg.querySelectorAll("g.rough").forEach((g) => g.remove());
      const rc = window.rough.svg(svg);

      const parsePts = (el: Element): [number, number][] =>
        (el.getAttribute("points") || "")
          .trim()
          .split(/\s+/)
          .map((p) => {
            const [x, y] = p.split(",");
            return [parseFloat(x), parseFloat(y)];
          });

      const head = (
        a: [number, number],
        b: [number, number],
        opts: Record<string, unknown>
      ) => {
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const L = 9;
        const s = 0.46;
        return rc.linearPath(
          [
            [b[0] - L * Math.cos(ang - s), b[1] - L * Math.sin(ang - s)],
            b,
            [b[0] - L * Math.cos(ang + s), b[1] - L * Math.sin(ang + s)],
          ],
          opts
        );
      };

      const colorClasses = (el: Element) =>
        (el.getAttribute("class") || "")
          .split(/\s+/)
          .filter((c) => c.startsWith("c-"))
          .join(" ");

      svg.querySelectorAll(".rk").forEach((el, i) => {
        const seed = 4211 + i * 19;
        const dash = el.classList.contains("dash");
        const o: Record<string, unknown> = {
          seed,
          roughness: parseFloat(el.getAttribute("data-rough") || "1"),
          bowing: 1.05,
          stroke: "currentColor",
          strokeWidth: parseFloat(el.getAttribute("data-sw") || "1.5"),
          disableMultiStroke: dash,
        };
        if (dash) o.strokeLineDash = [6, 5];
        const g = document.createElementNS(SVGNS, "g");
        g.setAttribute("class", `rough ${colorClasses(el)}`);

        const tag = el.tagName.toLowerCase();
        if (tag === "rect") {
          const x = Number(el.getAttribute("x"));
          const y = Number(el.getAttribute("y"));
          const w = Number(el.getAttribute("width"));
          const h = Number(el.getAttribute("height"));
          const fill = el.getAttribute("data-fill");
          if (fill) {
            const hg = document.createElementNS(SVGNS, "g");
            hg.setAttribute("class", `hatch c-${fill}`);
            hg.appendChild(
              rc.rectangle(x, y, w, h, {
                seed: seed + 501,
                roughness: 1.1,
                stroke: "none",
                fill: "currentColor",
                fillStyle: "hachure",
                hachureGap: 8,
                hachureAngle: -41,
                fillWeight: 1,
              })
            );
            g.appendChild(hg);
          }
          g.appendChild(rc.rectangle(x, y, w, h, o));
        } else if (tag === "polyline") {
          const p = parsePts(el);
          g.appendChild(rc.linearPath(p, o));
          const ho = {
            seed: seed + 7,
            roughness: 0.5,
            stroke: "currentColor",
            strokeWidth: o.strokeWidth,
          };
          if (el.classList.contains("arrow") || el.classList.contains("both")) {
            g.appendChild(head(p[p.length - 2], p[p.length - 1], ho));
          }
          if (el.classList.contains("both")) {
            g.appendChild(head(p[1], p[0], ho));
          }
        } else {
          return;
        }

        el.setAttribute("style", "display:none");
        el.parentNode?.insertBefore(g, el);
      });
    }

    if (window.rough) {
      sketch();
      return;
    }

    const existing = document.querySelector(
      'script[src="https://cdn.jsdelivr.net/npm/roughjs@4.6.6/bundled/rough.js"]'
    ) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", sketch);
      return () => existing.removeEventListener("load", sketch);
    }

    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/roughjs@4.6.6/bundled/rough.js";
    sc.onload = sketch;
    document.body.appendChild(sc);
  }, []);

  return (
    <figure className="jpt-fig-wrap my-8 max-w-full min-w-0">
      <div className="jpt-fig max-w-full overflow-x-auto rounded-xl border border-[var(--hair)] p-3.5">
        <svg
          ref={svgRef}
          className="jpt-sketch block w-full min-w-[680px] h-auto"
          viewBox="0 0 960 410"
          role="img"
          aria-label="Two-process jpt measurement harness: a Rust harness sends closed-loop HTTP traffic to vLLM and reads board energy out-of-band through NVML without opening a CUDA context, recording Zeus window, raw NVML counter, and 100 ms power trace."
        >
          <text className="hd mut" x="235" y="28" textAnchor="middle">
            SERVING PROCESS
          </text>
          <text className="hd mut" x="725" y="28" textAnchor="middle">
            MEASUREMENT PROCESS (OUT-OF-BAND)
          </text>

          {/* Left: vLLM */}
          <rect
            className="rk c-gpu"
            x="40"
            y="48"
            width="370"
            height="148"
            data-fill="gpu"
          />
          <text className="t" x="225" y="84" textAnchor="middle">
            vLLM Server (or SGLang / llama.cpp)
          </text>
          <text className="s mut" x="225" y="114" textAnchor="middle">
            owns CUDA context &amp; model weights
          </text>
          <text className="s mut" x="225" y="136" textAnchor="middle">
            runs prefill &amp; batched decode
          </text>
          <text className="code mut" x="225" y="168" textAnchor="middle">
            exposes HTTP inference endpoint
          </text>

          {/* Right: Rust harness */}
          <rect
            className="rk c-rust"
            x="550"
            y="48"
            width="370"
            height="148"
            data-fill="rust"
          />
          <text className="t" x="735" y="84" textAnchor="middle">
            Rust Harness (jpt)
          </text>
          <text className="s mut" x="735" y="114" textAnchor="middle">
            NO CUDA context · zero GPU pollution
          </text>
          <text className="s mut" x="735" y="136" textAnchor="middle">
            drives closed-loop HTTP requests
          </text>
          <text className="code mut" x="735" y="168" textAnchor="middle">
            auto-rejects if views disagree &gt; 5%
          </text>

          {/* HTTP arrow */}
          <polyline className="rk both" points="414,122 546,122" data-sw="1.8" />
          <text className="code" x="480" y="108" textAnchor="middle">
            HTTP traffic
          </text>
          <text className="code mut" x="480" y="142" textAnchor="middle">
            exact tokens
          </text>

          {/* Divider */}
          <polyline className="rk dash c-mut" points="40,234 920,234" />

          {/* Bottom: GPU + 3 energy views */}
          <rect className="rk c-gpu" x="40" y="264" width="370" height="106" />
          <text className="t" x="225" y="302" textAnchor="middle">
            NVIDIA GPU (A6000 / L40 / L40S)
          </text>
          <text className="s mut" x="225" y="328" textAnchor="middle">
            GDDR6 bandwidth · tensor cores
          </text>
          <text className="code mut" x="225" y="350" textAnchor="middle">
            board power (W) + energy counter (mJ)
          </text>

          <rect className="rk dash c-rust" x="550" y="264" width="370" height="106" />
          <text className="s" x="735" y="294" textAnchor="middle">
            3 independent energy views per run
          </text>
          <text className="code mut" x="735" y="318" textAnchor="middle">
            1. Zeus window
          </text>
          <text className="code mut" x="735" y="336" textAnchor="middle">
            2. raw NVML cumulative counter (end - start)
          </text>
          <text className="code mut" x="735" y="354" textAnchor="middle">
            3. integrated 100 ms power trace
          </text>

          {/* Arrows */}
          <polyline className="rk arrow c-gpu" points="225,198 225,262" />
          <text className="code c-gpu" x="235" y="224">
            CUDA kernels
          </text>

          <polyline className="rk arrow c-rust" points="414,317 546,317" />
          <text className="code c-rust" x="480" y="306" textAnchor="middle">
            NVML read
          </text>

          <polyline className="rk arrow c-rust" points="735,262 735,198" />
          <text className="code c-rust" x="745" y="224">
            verify &amp; log
          </text>
        </svg>
      </div>
      <figcaption className="mt-2 text-[12.5px] leading-relaxed text-[var(--muted)]">
        <strong className="text-[var(--ink)]">Figure 1.</strong> Two-process{" "}
        <code>jpt</code> measurement harness: the Rust process drives HTTP
        traffic and cross-checks three independent NVML energy views without
        ever touching CUDA.
      </figcaption>
      <style jsx>{`
        .jpt-fig {
          background: transparent;
        }
        .jpt-sketch {
          color: var(--ink);
          font-family: "Patrick Hand", "Segoe Print", "Comic Sans MS", cursive;
        }
        .jpt-sketch :global(text) {
          fill: currentColor;
          font-size: 14.5px;
          paint-order: stroke;
          stroke: var(--bg);
          stroke-width: 4px;
          stroke-linejoin: round;
        }
        .jpt-sketch :global(.t) {
          font-size: 16.5px;
        }
        .jpt-sketch :global(.s) {
          font-size: 13px;
        }
        .jpt-sketch :global(.code) {
          font-family: "IBM Plex Mono", ui-monospace, Menlo, monospace;
          font-size: 11px;
        }
        .jpt-sketch :global(.hd) {
          font-family: "IBM Plex Sans", system-ui, sans-serif;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.12em;
        }
        .jpt-sketch :global(.hatch) {
          opacity: 0.25;
        }
        .jpt-sketch :global(.mut),
        .jpt-sketch :global(.c-mut) {
          color: var(--muted);
        }
        .jpt-sketch :global(.c-gpu) {
          color: #1d4ed8;
        }
        .jpt-sketch :global(.c-rust) {
          color: #c2410c;
        }
        :global(html.dark) .jpt-sketch :global(.c-gpu) {
          color: #60a5fa;
        }
        :global(html.dark) .jpt-sketch :global(.c-rust) {
          color: #fb923c;
        }
        .jpt-sketch :global(.rk) {
          fill: none;
          stroke: currentColor;
          stroke-width: 1.5;
          stroke-linejoin: round;
          stroke-linecap: round;
        }
        .jpt-sketch :global(.rk.dash) {
          stroke-dasharray: 6 5;
        }
      `}</style>
    </figure>
  );
}
