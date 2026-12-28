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

export function NatVsIpv6Diagram() {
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
        const seed = 3109 + i * 19;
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
    <figure className="nv-fig-wrap my-8 max-w-full min-w-0">
      <div className="nv-fig max-w-full overflow-x-auto rounded-xl border border-[var(--hair)] p-3.5">
        <svg
          ref={svgRef}
          className="nv-sketch block w-full min-w-[680px] h-auto"
          viewBox="0 0 960 440"
          role="img"
          aria-label="Comparison diagram between IPv4 behind NAT requiring STUN, UDP hole punching, or a relay server versus direct end-to-end encrypted IPv6 peer-to-peer communication."
        >
          {/* TOP PANEL: IPv4 + NAT */}
          <text className="hd c-nat" x="480" y="28" textAnchor="middle">
            IPv4 + NAT (WHY YOU NEED TRICKS)
          </text>

          <rect className="rk c-nat" x="34" y="64" width="150" height="72" data-fill="nat" />
          <text x="109" y="96" textAnchor="middle">Alice</text>
          <text className="code mut" x="109" y="116" textAnchor="middle">192.168.1.5</text>

          <rect className="rk c-nat" x="224" y="64" width="144" height="72" />
          <text x="296" y="95" textAnchor="middle">NAT Router</text>
          <text className="code mut" x="296" y="115" textAnchor="middle">rewrites port</text>

          <rect className="rk dash c-nat" x="408" y="48" width="144" height="104" data-fill="nat" />
          <text x="480" y="80" textAnchor="middle">STUN / Relay</text>
          <text className="s mut" x="480" y="102" textAnchor="middle">UDP hole punch</text>
          <text className="s mut" x="480" y="120" textAnchor="middle">or relay fallback</text>
          <text className="code mut" x="480" y="140" textAnchor="middle">middleman</text>

          <rect className="rk c-nat" x="592" y="64" width="144" height="72" />
          <text x="664" y="95" textAnchor="middle">NAT Router</text>
          <text className="code mut" x="664" y="115" textAnchor="middle">blocks inbound</text>

          <rect className="rk c-nat" x="776" y="64" width="150" height="72" data-fill="nat" />
          <text x="851" y="96" textAnchor="middle">Bob</text>
          <text className="code mut" x="851" y="116" textAnchor="middle">192.168.0.8</text>

          <polyline className="rk both c-nat" points="186,100 222,100" />
          <polyline className="rk both dash c-nat" points="370,100 406,100" />
          <polyline className="rk both dash c-nat" points="554,100 590,100" />
          <polyline className="rk both c-nat" points="738,100 774,100" />

          <polyline className="rk dash c-mut" points="296,140 296,176 664,176 664,140" />
          <text className="code mut" x="480" y="193" textAnchor="middle">
            try UDP hole punching · hope symmetric NAT doesn&apos;t drop it
          </text>

          {/* Divider */}
          <polyline className="rk dash c-mut" points="34,232 926,232" />

          {/* BOTTOM PANEL: DIRECT IPv6 */}
          <text className="hd c-v6" x="480" y="268" textAnchor="middle">
            DIRECT IPv6 (NO NAT, JUST TALK)
          </text>

          <rect className="rk c-v6" x="34" y="294" width="210" height="84" data-fill="v6" />
          <text x="139" y="328" textAnchor="middle">Alice</text>
          <text className="code mut" x="139" y="348" textAnchor="middle">2001:db8::a:4242</text>
          <text className="s mut" x="139" y="366" textAnchor="middle">X25519 keypair</text>

          <rect className="rk c-v6" x="716" y="294" width="210" height="84" data-fill="v6" />
          <text x="821" y="328" textAnchor="middle">Bob</text>
          <text className="code mut" x="821" y="348" textAnchor="middle">2001:db8::b:4242</text>
          <text className="s mut" x="821" y="366" textAnchor="middle">X25519 keypair</text>

          <polyline className="rk both c-v6" points="248,336 712,336" data-sw="2" />
          <text className="t c-v6" x="480" y="322" textAnchor="middle">
            direct encrypted TCP (AES-256-GCM)
          </text>
          <text className="code mut" x="480" y="356" textAnchor="middle">
            publicly routable · 4-byte length framing · verify fingerprint
          </text>

          <text className="s mut" x="480" y="414" textAnchor="middle">
            zero port forwarding · zero STUN · zero relay servers · works over loopback (::1) or IPv4 fallback
          </text>
        </svg>
      </div>
      <figcaption className="mt-2 text-[12.5px] leading-relaxed text-[var(--muted)]">
        <strong className="text-[var(--ink)]">Figure 1.</strong> IPv4 hides
        both peers behind NAT routers, so direct connections usually need STUN,
        UDP hole punching, or a relay server. With public IPv6 addresses, Alice
        and Bob just connect directly and run the X25519 + HKDF-SHA256 +
        AES-256-GCM handshake straight between their terminals.
      </figcaption>
      <style jsx>{`
        .nv-fig {
          background: transparent;
        }
        .nv-sketch {
          color: var(--ink);
          font-family: "Patrick Hand", "Segoe Print", "Comic Sans MS", cursive;
        }
        .nv-sketch :global(text) {
          fill: currentColor;
          font-size: 15px;
          paint-order: stroke;
          stroke: var(--bg);
          stroke-width: 4px;
          stroke-linejoin: round;
        }
        .nv-sketch :global(.t) {
          font-size: 16.5px;
        }
        .nv-sketch :global(.s) {
          font-size: 13px;
        }
        .nv-sketch :global(.code) {
          font-family: "IBM Plex Mono", ui-monospace, Menlo, monospace;
          font-size: 11px;
        }
        .nv-sketch :global(.hd) {
          font-family: "IBM Plex Sans", system-ui, sans-serif;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.12em;
        }
        .nv-sketch :global(.hatch) {
          opacity: 0.25;
        }
        .nv-sketch :global(.mut),
        .nv-sketch :global(.c-mut) {
          color: var(--muted);
        }
        .nv-sketch :global(.c-v6) {
          color: #1d4ed8;
        }
        .nv-sketch :global(.c-nat) {
          color: #c2410c;
        }
        :global(html.dark) .nv-sketch :global(.c-v6) {
          color: #60a5fa;
        }
        :global(html.dark) .nv-sketch :global(.c-nat) {
          color: #fb923c;
        }
        .nv-sketch :global(.rk) {
          fill: none;
          stroke: currentColor;
          stroke-width: 1.5;
          stroke-linejoin: round;
          stroke-linecap: round;
        }
        .nv-sketch :global(.rk.dash) {
          stroke-dasharray: 6 5;
        }
      `}</style>
    </figure>
  );
}
