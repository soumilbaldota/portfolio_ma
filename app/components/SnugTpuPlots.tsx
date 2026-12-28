"use client";

export function SnugTpuPlots() {
  return (
    <section className="my-8 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--hair)] bg-[var(--surface)] p-4">
          <div className="text-[12.5px] font-semibold text-[var(--ink)] mb-2">
            DFlash Throughput on v6e (tok/s, higher is better)
          </div>
          <svg viewBox="0 0 360 140" className="w-full h-auto block">
            <text x="8" y="32" fontSize="11.5" fontWeight="600" fill="var(--muted)">Stock RPA</text>
            <rect x="112" y="16" width="131" height="22" rx="5" fill="#c53030" />
            <text x="250" y="32" fontSize="11.5" fontWeight="700" fill="var(--ink)">1,621</text>

            <text x="8" y="72" fontSize="11.5" fontWeight="600" fill="var(--muted)">Attention Patch</text>
            <rect x="112" y="56" width="190" height="22" rx="5" fill="#15803d" />
            <text x="309" y="72" fontSize="11.5" fontWeight="700" fill="var(--ink)">2,357</text>

            <text x="8" y="112" fontSize="11.5" fontWeight="600" fill="var(--muted)">Static-32</text>
            <rect x="112" y="96" width="200" height="22" rx="5" fill="#0284c7" />
            <text x="319" y="112" fontSize="11.5" fontWeight="700" fill="var(--ink)">2,482</text>
          </svg>
          <div className="text-[11.5px] text-[var(--faint)] mt-1">
            32 concurrent requests, k=15 drafts.
          </div>
        </div>

        <div className="rounded-xl border border-[var(--hair)] bg-[var(--surface)] p-4">
          <div className="text-[12.5px] font-semibold text-[var(--ink)] mb-2">
            Attention Latency on v5e (ms, lower is better)
          </div>
          <svg viewBox="0 0 360 140" className="w-full h-auto block">
            <g transform="translate(0,0)">
              <text x="8" y="28" fontSize="11" fontWeight="700" fill="var(--ink)">Verify</text>
              <rect x="66" y="12" width="212" height="9" rx="3" fill="#c53030" />
              <text x="284" y="20" fontSize="9.5" fill="var(--muted)">70.7</text>
              <rect x="66" y="24" width="46" height="9" rx="3" fill="#15803d" />
              <text x="118" y="32" fontSize="9.5" fill="#15803d" fontWeight="700">15.2 ms</text>
            </g>
            <g transform="translate(0,46)">
              <text x="8" y="28" fontSize="11" fontWeight="700" fill="var(--ink)">Mixed</text>
              <rect x="66" y="12" width="201" height="9" rx="3" fill="#0284c7" />
              <text x="273" y="20" fontSize="9.5" fill="var(--muted)">66.9 (Static-32)</text>
              <rect x="66" y="24" width="145" height="9" rx="3" fill="#15803d" />
              <text x="217" y="32" fontSize="9.5" fill="#15803d" fontWeight="700">48.3 ms</text>
            </g>
            <g transform="translate(0,92)">
              <text x="8" y="28" fontSize="11" fontWeight="700" fill="var(--ink)">Prompt</text>
              <rect x="66" y="12" width="163" height="9" rx="3" fill="#0284c7" />
              <text x="235" y="20" fontSize="9.5" fill="var(--muted)">54.4 (Static-32)</text>
              <rect x="66" y="24" width="116" height="9" rx="3" fill="#15803d" />
              <text x="188" y="32" fontSize="9.5" fill="#15803d" fontWeight="700">38.8 ms</text>
            </g>
          </svg>
          <div className="text-[11.5px] text-[var(--faint)] mt-1">
            Matches Static-32 on verify, beats it on mixed &amp; long prompts.
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--hair)] bg-[var(--surface)] p-4">
        <div className="text-[12.5px] font-semibold text-[var(--ink)] mb-2">
          DP Bucket Mean TTFT Reduction vs. Power-of-Two (Equal Budget K=9)
        </div>
        <svg viewBox="0 0 640 155" className="w-full h-auto block">
          <line x1="118" y1="10" x2="118" y2="140" stroke="var(--hair)" strokeWidth="1.5" />
          <text x="8" y="36" fontSize="12" fontWeight="700" fill="var(--ink)">rag_qa</text>
          <rect x="118" y="16" width="210" height="14" rx="4" fill="#0284c7" />
          <text x="334" y="27" fontSize="11" fontWeight="700" fill="#0284c7">v5e: +5.8%</text>
          <rect x="118" y="34" width="420" height="14" rx="4" fill="#15803d" />
          <text x="544" y="45" fontSize="11" fontWeight="700" fill="#15803d">v6e: +11.7%</text>

          <text x="8" y="84" fontSize="12" fontWeight="700" fill="var(--ink)">prefill_1800</text>
          <rect x="118" y="64" width="205" height="14" rx="4" fill="#0284c7" />
          <text x="329" y="75" fontSize="11" fontWeight="700" fill="#0284c7">v5e: +5.7%</text>
          <rect x="118" y="82" width="165" height="14" rx="4" fill="#15803d" />
          <text x="289" y="93" fontSize="11" fontWeight="700" fill="#15803d">v6e: +4.6%</text>

          <text x="8" y="128" fontSize="12" fontWeight="700" fill="var(--ink)">tbench</text>
          <rect x="118" y="112" width="184" height="14" rx="4" fill="#0284c7" />
          <text x="308" y="123" fontSize="11" fontWeight="700" fill="#0284c7">v5e: +5.1%</text>
        </svg>
      </div>

      <div className="rounded-xl border border-[var(--hair)] bg-[var(--surface)] p-4">
        <div className="text-[12.5px] font-semibold text-[var(--ink)] mb-2">
          Worst-Case Throughput Loss vs. Optimal k (v5e, 7 Workloads, smaller is better)
        </div>
        <svg viewBox="0 0 600 124" className="w-full h-auto block">
          <text x="8" y="30" fontSize="12" fontWeight="700" fill="var(--muted)">Static k=7</text>
          <rect x="132" y="14" width="356" height="22" rx="5" fill="#c53030" />
          <text x="496" y="30" fontSize="12" fontWeight="700" fill="var(--ink)">-7.9%</text>

          <text x="8" y="68" fontSize="12" fontWeight="700" fill="var(--muted)">Static k=15</text>
          <rect x="132" y="52" width="324" height="22" rx="5" fill="#d97706" />
          <text x="464" y="68" fontSize="12" fontWeight="700" fill="var(--ink)">-7.2%</text>

          <text x="8" y="106" fontSize="12" fontWeight="700" fill="#15803d">SnugTPU</text>
          <rect x="132" y="90" width="144" height="22" rx="5" fill="#15803d" />
          <text x="284" y="106" fontSize="12" fontWeight="700" fill="#15803d">-3.2%</text>
        </svg>
      </div>
    </section>
  );
}
