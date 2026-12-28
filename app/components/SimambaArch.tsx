"use client";

interface LayerSpec {
  short: string;
  sub: string;
  w: number;
  h: number;
  d: number;
  front: string;
  top: string;
  side: string;
}

const TRAP: LayerSpec[] = [
  { short: "x_t", sub: "RMSNorm", w: 16, h: 74, d: 14, front: "#bae6fd", top: "#e0f2fe", side: "#7dd3fc" },
  { short: "Proj", sub: "q,k,v,Δ,A", w: 28, h: 86, d: 22, front: "#dcfce7", top: "#f0fdf4", side: "#86efac" },
  { short: "RoPE", sub: "causal", w: 24, h: 66, d: 20, front: "#bbf7d0", top: "#dcfce7", side: "#4ade80" },
  { short: "Trap", sub: "width-2", w: 44, h: 60, d: 34, front: "#4ade80", top: "#86efac", side: "#16a34a" },
  { short: "Gate", sub: "z · y", w: 24, h: 56, d: 18, front: "#fde68a", top: "#fef3c7", side: "#fcd34d" },
  { short: "Out", sub: "y_t", w: 16, h: 74, d: 14, front: "#ddd6fe", top: "#ede9fe", side: "#c4b5fd" },
];

const SIMP: LayerSpec[] = [
  { short: "x_t", sub: "RMSNorm", w: 16, h: 74, d: 14, front: "#bae6fd", top: "#e0f2fe", side: "#7dd3fc" },
  { short: "Proj", sub: "q,k,v,Δ,A,s", w: 28, h: 86, d: 22, front: "#dcfce7", top: "#f0fdf4", side: "#86efac" },
  { short: "RoPE", sub: "causal", w: 24, h: 66, d: 20, front: "#bbf7d0", top: "#dcfce7", side: "#4ade80" },
  { short: "Simp", sub: "width-3 (-lag2)", w: 56, h: 80, d: 40, front: "#ef4444", top: "#f87171", side: "#dc2626" },
  { short: "Gate", sub: "z · y", w: 24, h: 56, d: 18, front: "#fde68a", top: "#fef3c7", side: "#fcd34d" },
  { short: "Out", sub: "y_t", w: 16, h: 74, d: 14, front: "#ddd6fe", top: "#ede9fe", side: "#c4b5fd" },
];

function TensorRow({
  title,
  meta,
  metaColor,
  layers,
}: {
  title: string;
  meta: string;
  metaColor: string;
  layers: LayerSpec[];
}) {
  const W = 760;
  const H = 152;
  const baseY = 118;
  const dims = layers.map((L) => ({
    ...L,
    dx: Math.round(L.d * 0.42),
    dy: Math.round(L.d * 0.3),
  }));
  const totalW = dims.reduce((s, L) => s + L.w + L.dx, 0) + (dims.length - 1) * 34;
  let x = Math.round((W - totalW) / 2);

  return (
    <div>
      <div className="flex items-center justify-between text-[12px] font-semibold px-1 mb-1">
        <span className="text-[#1e293b]">{title}</span>
        <span style={{ color: metaColor }}>{meta}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
        {dims.map((L, i) => {
          const curX = x;
          const y = baseY - L.h;
          const top = `${curX},${y} ${curX + L.dx},${y - L.dy} ${curX + L.w + L.dx},${y - L.dy} ${curX + L.w},${y}`;
          const side = `${curX + L.w},${y} ${curX + L.w + L.dx},${y - L.dy} ${curX + L.w + L.dx},${y + L.h - L.dy} ${curX + L.w},${y + L.h}`;
          const ax1 = curX + L.w + L.dx + 6;
          const ax2 = ax1 + 18;
          const ay = baseY - Math.min(L.h, dims[i + 1]?.h ?? L.h) * 0.5;
          x = ax2 + 10;
          return (
            <g key={L.short + i}>
              <polygon points={top} fill={L.top} stroke="#1e293b" strokeWidth="1.2" />
              <polygon points={side} fill={L.side} stroke="#1e293b" strokeWidth="1.2" />
              <rect x={curX} y={y} width={L.w} height={L.h} fill={L.front} stroke="#1e293b" strokeWidth="1.3" />
              <text x={curX + L.w / 2} y={baseY + 16} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e293b">
                {L.short}
              </text>
              <text x={curX + L.w / 2} y={baseY + 29} textAnchor="middle" fontSize="9.5" fill="#475569">
                {L.sub}
              </text>
              {i < dims.length - 1 && (
                <line x1={ax1} y1={ay} x2={ax2} y2={ay} stroke="#475569" strokeWidth="1.4" strokeDasharray="3 2" />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function SimambaArch() {
  return (
    <section className="my-8">
      <div className="rounded-xl border border-[#cbd5e1] bg-[#dbeaf2] p-4 overflow-x-auto">
        <TensorRow
          title="Matched Trapezoid"
          meta="Width-2 · smoother gradients"
          metaColor="#15803d"
          layers={TRAP}
        />
        <div className="border-t border-dashed border-[#94a3b8] my-3" />
        <TensorRow
          title="Simamba Simpson"
          meta="Width-3 · negative lag-2 term"
          metaColor="#c53030"
          layers={SIMP}
        />
      </div>
      <div className="text-[12px] text-[var(--faint)] mt-2">
        Both variants share the same Mamba-style block layout and swap only the SISO recurrence.
      </div>
    </section>
  );
}
