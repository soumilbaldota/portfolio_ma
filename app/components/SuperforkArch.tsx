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

export function SuperforkArch() {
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
        const L = 10;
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
        const seed = 1997 + i * 17;
        const dash = el.classList.contains("dash");
        const o: Record<string, unknown> = {
          seed,
          roughness: parseFloat(el.getAttribute("data-rough") || "1"),
          bowing: 1.1,
          stroke: "currentColor",
          strokeWidth: parseFloat(el.getAttribute("data-sw") || "1.5"),
          disableMultiStroke: dash,
        };
        if (dash) o.strokeLineDash = [7, 6];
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
    <figure className="sf-fig-wrap my-8 max-w-full min-w-0">
      <div className="sf-fig max-w-full overflow-x-auto rounded-xl border border-[var(--hair)] p-3.5">
        <svg
          ref={svgRef}
          className="sf-sketch block w-full min-w-[700px] h-auto"
          viewBox="0 0 980 510"
          role="img"
          aria-label="Three-layer container forking architecture: superforkd and runc in userspace invoke SYS_SUPERFORK (470) in the Linux kernel, which freezes the source container, snapshots its btrfs rootfs, clones cred/fs/pidns, rebuilds file descriptors in fd.c, and optionally clones KVM state for Kata Containers."
        >
          <text className="hd mut" x="490" y="28" textAnchor="middle">
            USERSPACE
          </text>
          <polyline className="rk dash c-mut" points="32,162 948,162" />
          <text className="hd mut" x="490" y="186" textAnchor="middle">
            LINUX KERNEL · SYS_SUPERFORK (470)
          </text>

          {/* Userspace boxes */}
          <rect
            className="rk c-user"
            x="40"
            y="52"
            width="220"
            height="86"
            data-fill="user"
          />
          <text x="150" y="84" textAnchor="middle">
            superforkd
          </text>
          <text className="code mut" x="150" y="106" textAnchor="middle">
            /run/runc/superforkd.sock
          </text>
          <text className="s mut" x="150" y="124" textAnchor="middle">
            validates IDs, replies OK
          </text>

          <rect
            className="rk c-user"
            x="330"
            y="52"
            width="280"
            height="86"
            data-fill="user"
          />
          <text x="470" y="84" textAnchor="middle">
            runc superfork
          </text>
          <text className="code mut" x="470" y="106" textAnchor="middle">
            ContainerConfig + HandOffFds (&lt;=64)
          </text>
          <text className="s mut" x="470" y="124" textAnchor="middle">
            btrfs args · cgroups · ns paths
          </text>

          <rect
            className="rk"
            x="690"
            y="52"
            width="250"
            height="86"
          />
          <text x="815" y="84" textAnchor="middle">
            Source &amp; Clone
          </text>
          <text className="code mut" x="815" y="106" textAnchor="middle">
            containerd-shim / virtiofsd
          </text>
          <text className="s mut" x="815" y="124" textAnchor="middle">
            normal container or Kata VM
          </text>

          <polyline className="rk arrow" points="262,95 328,95" />
          <polyline className="rk arrow" points="470,140 470,210" />
          <text className="code" x="480" y="154">
            syscall(470)
          </text>

          {/* Kernel outer box */}
          <rect
            className="rk c-kern"
            x="40"
            y="212"
            width="900"
            height="210"
            data-fill="kern"
          />
          <text className="t" x="62" y="242">
            kernel/superfork/
          </text>
          <text className="code mut" x="236" y="242">
            14 commits · 65 files changed
          </text>

          {/* 4 Kernel subsystems */}
          <rect className="rk" x="62" y="264" width="198" height="132" />
          <text x="161" y="294" textAnchor="middle">
            1. Freeze &amp; Snapshot
          </text>
          <text className="s mut" x="161" y="320" textAnchor="middle">
            freeze task tree in place
          </text>
          <text className="s mut" x="161" y="340" textAnchor="middle">
            btrfs rootfs snapshot
          </text>
          <text className="code mut" x="161" y="370" textAnchor="middle">
            no CRIU disk dump
          </text>

          <rect className="rk" x="282" y="264" width="198" height="132" />
          <text x="381" y="294" textAnchor="middle">
            2. Tree &amp; Identity
          </text>
          <text className="s mut" x="381" y="320" textAnchor="middle">
            preserve cred* &amp; fs_struct*
          </text>
          <text className="s mut" x="381" y="340" textAnchor="middle">
            translate PIDs &amp; wait4
          </text>
          <text className="code mut" x="381" y="370" textAnchor="middle">
            procfs · pidfd
          </text>

          <rect className="rk c-user" x="502" y="264" width="206" height="132" />
          <text x="605" y="294" textAnchor="middle">
            3. fd.c (4,247 lines)
          </text>
          <text className="s mut" x="605" y="320" textAnchor="middle">
            pipes · Unix sockets · FIFOs
          </text>
          <text className="s mut" x="605" y="340" textAnchor="middle">
            epoll · eventfd · signalfd
          </text>
          <text className="code mut" x="605" y="370" textAnchor="middle">
            inotify · io_uring
          </text>

          <rect className="rk" x="730" y="264" width="188" height="132" />
          <text x="824" y="294" textAnchor="middle">
            4. kvm.c (Kata)
          </text>
          <text className="s mut" x="824" y="320" textAnchor="middle">
            clone guest &amp; irqchip state
          </text>
          <text className="s mut" x="824" y="340" textAnchor="middle">
            rewire KVM eventfds
          </text>
          <text className="code mut" x="824" y="370" textAnchor="middle">
            x86 · arm64 · virt/kvm
          </text>

          <polyline className="rk arrow" points="262,330 280,330" />
          <polyline className="rk arrow" points="482,330 500,330" />
          <polyline className="rk arrow" points="710,330 728,330" />

          {/* Bottom observability strip */}
          <rect
            className="rk dash c-mut"
            x="40"
            y="444"
            width="900"
            height="48"
          />
          <text className="s mut" x="490" y="473" textAnchor="middle">
            Observability: trace/events/superfork.h · bpftrace · superfork_debug_enabled(task)
          </text>

          <polyline className="rk arrow c-kern" points="815,210 815,140" />
          <text className="code c-kern" x="824" y="154">
            wake clone
          </text>
        </svg>
      </div>
      <figcaption className="mt-2 text-[12.5px] leading-relaxed text-[var(--muted)]">
        <strong className="text-[var(--ink)]">Figure 1.</strong> End-to-end
        path from <code>superforkd</code> and <code>runc superfork</code> into{" "}
        <code>SYS_SUPERFORK (470)</code>. Everything stays in RAM except the
        btrfs rootfs snapshot, and KVM guest cloning runs in the same syscall
        when the source is a Kata container.
      </figcaption>
      <style jsx>{`
        .sf-fig {
          background: transparent;
        }
        .sf-sketch {
          color: var(--ink);
          font-family: "Patrick Hand", "Segoe Print", "Comic Sans MS", cursive;
        }
        .sf-sketch :global(text) {
          fill: currentColor;
          font-size: 15px;
          paint-order: stroke;
          stroke: var(--bg);
          stroke-width: 4px;
          stroke-linejoin: round;
        }
        .sf-sketch :global(.t) {
          font-size: 18px;
        }
        .sf-sketch :global(.s) {
          font-size: 13.5px;
        }
        .sf-sketch :global(.code) {
          font-family: "IBM Plex Mono", ui-monospace, Menlo, monospace;
          font-size: 11px;
        }
        .sf-sketch :global(.hd) {
          font-family: "IBM Plex Sans", system-ui, sans-serif;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.12em;
        }
        .sf-sketch :global(.hatch) {
          opacity: 0.35;
        }
        .sf-sketch :global(.mut),
        .sf-sketch :global(.c-mut) {
          color: var(--muted);
        }
        .sf-sketch :global(.c-kern) {
          color: #1d4ed8;
        }
        .sf-sketch :global(.c-user) {
          color: #c2410c;
        }
        :global(html.dark) .sf-sketch :global(.c-kern) {
          color: #60a5fa;
        }
        :global(html.dark) .sf-sketch :global(.c-user) {
          color: #fb923c;
        }
        .sf-sketch :global(.rk) {
          fill: none;
          stroke: currentColor;
          stroke-width: 1.5;
          stroke-linejoin: round;
          stroke-linecap: round;
        }
        .sf-sketch :global(.rk.dash) {
          stroke-dasharray: 6 5;
        }
      `}</style>
    </figure>
  );
}
