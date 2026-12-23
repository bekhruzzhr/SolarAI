import { useState } from 'react';
import { TopBar, type ActiveView } from './components/TopBar';
import { InspectorPanel } from './components/InspectorPanel';
import { BenchmarksView } from './components/BenchmarksView';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('inspector');

  return (
    <div className="min-h-screen flex flex-col bg-[#070A0F] text-[#E6EDF7]">
      <TopBar activeView={activeView} onChangeView={setActiveView} />

      <div className="flex-1">
        {activeView === 'inspector' ? (
          <InspectorPanel onOpenBenchmarks={() => setActiveView('benchmarks')} />
        ) : (
          <BenchmarksView onBackToInspector={() => setActiveView('inspector')} />
        )}
      </div>

      <footer className="mt-auto border-t border-[#1F2A3A] bg-[#070A0F]">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-[#70829A] sm:px-8">
          <span>SolarAI — USEF (ISEF-affiliated) Student Engineering Presentation</span>
          <span>
            574-image zero-leakage RGB dataset · Simulated demo interface (real weights pending)
          </span>
        </div>
      </footer>
    </div>
  );
}
