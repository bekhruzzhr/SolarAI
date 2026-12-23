import { BarChart3, ScanSearch, Info } from 'lucide-react';

export type ActiveView = 'inspector' | 'benchmarks';

interface TopBarProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
}

export function TopBar({ activeView, onChangeView }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#1F2A3A] bg-[#070A0F]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        {/* Brand Badge & Project Subtitle */}
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 20 20"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <rect x="2.5" y="3.5" width="15" height="13" rx="1.5" />
                <line x1="7.5" y1="3.5" x2="7.5" y2="16.5" />
                <line x1="12.5" y1="3.5" x2="12.5" y2="16.5" />
                <line x1="2.5" y1="8" x2="17.5" y2="8" />
                <line x1="2.5" y1="12" x2="17.5" y2="12" />
              </svg>
            </span>
            <span className="text-lg font-semibold tracking-tight text-[#E6EDF7] whitespace-nowrap">
              SolarAI
            </span>
          </div>

          <span className="hidden h-4 w-px bg-[#1F2A3A] sm:inline-block" aria-hidden="true" />

          <p className="text-[13px] text-[#9FB0C6] leading-snug">
            ResNet18 RGB Fault Triage (574 images, zero leakage)
          </p>
        </div>

        {/* Right Controls: Honesty Tag + View Switch */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div
            className="inline-flex items-center gap-1.5 rounded border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[12px] font-medium text-amber-300 whitespace-nowrap shrink-0"
            title="This interactive interface runs simulated client-side scores until trained PyTorch ResNet18 weights are connected."
          >
            <Info className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
            <span>Simulated Demo / Real Weights Pending</span>
          </div>

          <nav
            aria-label="Primary view switcher"
            className="inline-flex items-center rounded-md border border-[#1F2A3A] bg-[#0D121A] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => onChangeView('inspector')}
              aria-pressed={activeView === 'inspector'}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                activeView === 'inspector'
                  ? 'bg-[#1A2433] text-[#E6EDF7]'
                  : 'text-[#8FA2BA] hover:text-[#E6EDF7]'
              }`}
            >
              <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Inspector</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeView('benchmarks')}
              aria-pressed={activeView === 'benchmarks'}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                activeView === 'benchmarks'
                  ? 'bg-[#1A2433] text-[#E6EDF7]'
                  : 'text-[#8FA2BA] hover:text-[#E6EDF7]'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Model Benchmarks</span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
