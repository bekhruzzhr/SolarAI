import { useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowUpRight, Info } from 'lucide-react';
import {
  CONFUSION_MATRIX,
  DERIVED_CLASS_METRICS,
  MATRIX_CLASSES,
  MODEL_BENCHMARKS,
  TOTAL_CORRECT_TEST,
  TOTAL_TEST_IMAGES,
} from '../data/diagnostics';

interface BenchmarksViewProps {
  onBackToInspector: () => void;
}

interface SelectedCell {
  row: number;
  col: number;
}

export function BenchmarksView({ onBackToInspector }: BenchmarksViewProps) {
  const [matrixMode, setMatrixMode] = useState<'count' | 'percent'>('count');
  const [selectedCell, setSelectedCell] = useState<SelectedCell>({ row: 1, col: 2 }); // Highlight Physical_Defect -> Soiling error by default

  const accuracyGain =
    MODEL_BENCHMARKS.augmentedAccuracyPct - MODEL_BENCHMARKS.baselineAccuracyPct;

  const activeRowClass = MATRIX_CLASSES[selectedCell.row];
  const activeColClass = MATRIX_CLASSES[selectedCell.col];
  const activeCount = CONFUSION_MATRIX[selectedCell.row][selectedCell.col];
  const activeRowTotal = CONFUSION_MATRIX[selectedCell.row].reduce((a, b) => a + b, 0);
  const activeRowPct = activeRowTotal > 0 ? (activeCount / activeRowTotal) * 100 : 0;
  const isDiagonal = selectedCell.row === selectedCell.col;

  function getCellIntensity(count: number, rowTotal: number, diag: boolean): string {
    if (count === 0) return 'bg-[#0A0F17] text-[#4E617A]';
    const ratio = rowTotal > 0 ? count / rowTotal : 0;
    if (diag) {
      if (ratio >= 0.8) return 'bg-cyan-500/30 text-cyan-100';
      if (ratio >= 0.5) return 'bg-cyan-500/20 text-cyan-200';
      return 'bg-cyan-500/15 text-cyan-200';
    }
    if (ratio >= 0.45) return 'bg-amber-500/25 text-amber-200';
    return 'bg-amber-500/12 text-amber-300';
  }

  return (
    <div className="mx-auto max-w-[1380px] px-5 py-7 sm:px-8 space-y-7">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1F2A3A] pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#E6EDF7] sm:text-[28px] [text-wrap:balance]">
            ResNet18 Evaluation Benchmarks
          </h1>
          <p className="mt-1 text-sm text-[#9FB0C6] max-w-2xl">
            Held-out test results across {TOTAL_TEST_IMAGES} images from the 574-image zero-leakage RGB solar panel dataset.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToInspector}
          className="inline-flex items-center gap-2 rounded-md border border-[#2F3F57] bg-[#0D121A] px-3.5 py-2 text-[13px] font-medium text-[#E6EDF7] transition-colors hover:border-cyan-500/60 hover:bg-[#121925] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
          <span>Back to Inspector</span>
        </button>
      </div>

      {/* Primary KPI Strip */}
      <section
        aria-label="Headline model performance metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-lg border border-[#1F2A3A] bg-[#0D121A] p-4">
          <p className="text-xs text-[#8FA2BA]">Baseline Test Accuracy</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#CBD5E1]">
            {MODEL_BENCHMARKS.baselineAccuracyPct.toFixed(2)}%
          </p>
          <p className="mt-1.5 text-xs text-[#70829A]">Unweighted ResNet18 baseline</p>
        </div>

        <div className="rounded-lg border border-cyan-500/35 bg-[#0D121A] p-4">
          <p className="text-xs text-cyan-300">Aug + Soft Weights Accuracy</p>
          <div className="mt-1.5 flex items-baseline gap-2.5">
            <span className="font-mono text-3xl font-semibold tabular-nums text-[#E6EDF7]">
              {MODEL_BENCHMARKS.augmentedAccuracyPct.toFixed(2)}%
            </span>
            <span className="inline-flex items-center gap-0.5 font-mono text-xs font-medium tabular-nums text-emerald-400">
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              +{accuracyGain.toFixed(2)} pp
            </span>
          </div>
          <p className="mt-1.5 font-mono text-xs tabular-nums text-[#8FA2BA]">
            {TOTAL_CORRECT_TEST} / {TOTAL_TEST_IMAGES} test images correct
          </p>
        </div>

        <div className="rounded-lg border border-[#1F2A3A] bg-[#0D121A] p-4">
          <p className="text-xs text-[#8FA2BA]">Test Macro F1</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#E6EDF7]">
            {MODEL_BENCHMARKS.macroF1.toFixed(4)}
          </p>
          <p className="mt-1.5 text-xs text-[#70829A]">Equal weight across 3 classes</p>
        </div>

        <div className="rounded-lg border border-[#1F2A3A] bg-[#0D121A] p-4">
          <p className="text-xs text-[#8FA2BA]">Best Validation F1</p>
          <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-[#E6EDF7]">
            {MODEL_BENCHMARKS.bestValF1.toFixed(4)}
          </p>
          <p className="mt-1.5 font-mono text-xs tabular-nums text-[#8FA2BA]">
            Epoch {MODEL_BENCHMARKS.bestEpoch} / {MODEL_BENCHMARKS.totalEpochs} checkpoint
          </p>
        </div>
      </section>

      {/* Main Split: Accuracy Jump Visual + Confusion Matrix */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-stretch">
        {/* Accuracy Jump + Per-Class Derived Bars */}
        <section
          aria-labelledby="accuracy-jump-heading"
          className="flex flex-col justify-between rounded-lg border border-[#1F2A3A] bg-[#0D121A] p-5"
        >
          <div>
            <h2 id="accuracy-jump-heading" className="text-base font-semibold text-[#E6EDF7]">
              Accuracy Progression
            </h2>
            <p className="mt-1 text-xs text-[#8FA2BA]">
              Data augmentation and soft class weighting reduced majority-class collapse on held-out RGB evaluation.
            </p>

            {/* Clean SVG Comparison Chart */}
            <div className="mt-6 space-y-5">
              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[#9FB0C6]">Baseline (no aug, unweighted)</span>
                  <span className="font-mono font-semibold tabular-nums text-[#CBD5E1]">
                    {MODEL_BENCHMARKS.baselineAccuracyPct.toFixed(2)}%
                  </span>
                </div>
                <div className="relative h-7 w-full overflow-hidden rounded bg-[#151D2B]">
                  <div
                    className="h-full rounded bg-[#4A5E7A]"
                    style={{ width: `${MODEL_BENCHMARKS.baselineAccuracyPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[#E6EDF7]">
                    Aug + soft weights (best epoch 11/12)
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-cyan-300">
                    {MODEL_BENCHMARKS.augmentedAccuracyPct.toFixed(2)}%
                  </span>
                </div>
                <div className="relative h-7 w-full overflow-hidden rounded bg-[#151D2B]">
                  <div
                    className="h-full rounded bg-cyan-500"
                    style={{ width: `${MODEL_BENCHMARKS.augmentedAccuracyPct}%` }}
                  />
                </div>
              </div>

              {/* Scale ticks */}
              <div className="flex justify-between border-t border-[#1F2A3A] pt-2 font-mono text-[11px] tabular-nums text-[#70829A]">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>
          </div>

          {/* Per-class Precision / Recall / F1 derived strictly from the matrix */}
          <div className="mt-7 border-t border-[#1F2A3A] pt-5">
            <h3 className="text-sm font-semibold text-[#E6EDF7]">
              Per-Class Metrics (Derived from Matrix)
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1F2A3A] text-[11px] font-medium text-[#8FA2BA]">
                    <th className="py-2 pr-3">Class</th>
                    <th className="py-2 px-2 text-right">Support</th>
                    <th className="py-2 px-2 text-right">Precision</th>
                    <th className="py-2 px-2 text-right">Recall</th>
                    <th className="py-2 pl-2 text-right">F1</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A2331] font-mono text-[12px] tabular-nums">
                  {DERIVED_CLASS_METRICS.map((m) => (
                    <tr key={m.label}>
                      <td className="py-2.5 pr-3 font-medium text-[#E6EDF7]">{m.label}</td>
                      <td className="py-2.5 px-2 text-right text-[#9FB0C6]">{m.support}</td>
                      <td className="py-2.5 px-2 text-right text-[#CBD5E1]">
                        {(m.precision * 100).toFixed(1)}%
                      </td>
                      <td
                        className={`py-2.5 px-2 text-right ${
                          m.label === 'Physical_Defect' ? 'font-semibold text-amber-300' : 'text-[#CBD5E1]'
                        }`}
                      >
                        {(m.recall * 100).toFixed(1)}%
                      </td>
                      <td className="py-2.5 pl-2 text-right font-semibold text-[#E6EDF7]">
                        {m.f1.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[#2F3F57] font-mono text-[12px] tabular-nums text-[#E6EDF7]">
                    <td className="pt-2.5 pr-3 font-medium">Macro avg / total</td>
                    <td className="pt-2.5 px-2 text-right text-[#9FB0C6]">{TOTAL_TEST_IMAGES}</td>
                    <td className="pt-2.5 px-2 text-right text-[#9FB0C6]">83.1%</td>
                    <td className="pt-2.5 px-2 text-right text-[#9FB0C6]">60.3%</td>
                    <td className="pt-2.5 pl-2 text-right font-semibold text-cyan-300">
                      {MODEL_BENCHMARKS.macroF1.toFixed(4)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </section>

        {/* Confusion Matrix Panel */}
        <section
          aria-labelledby="matrix-heading"
          className="flex flex-col rounded-lg border border-[#1F2A3A] bg-[#0D121A] p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="matrix-heading" className="text-base font-semibold text-[#E6EDF7]">
                Confusion Matrix (Test Set, n = {TOTAL_TEST_IMAGES})
              </h2>
              <p className="mt-1 text-xs text-[#8FA2BA]">
                Actual rows vs. predicted columns. Click any cell to inspect error direction.
              </p>
            </div>

            <div className="inline-flex items-center rounded border border-[#1F2A3A] bg-[#070A0F] p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setMatrixMode('count')}
                aria-pressed={matrixMode === 'count'}
                className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  matrixMode === 'count'
                    ? 'bg-[#1A2433] text-[#E6EDF7]'
                    : 'text-[#8FA2BA] hover:text-[#E6EDF7]'
                }`}
              >
                Counts
              </button>
              <button
                type="button"
                onClick={() => setMatrixMode('percent')}
                aria-pressed={matrixMode === 'percent'}
                className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  matrixMode === 'percent'
                    ? 'bg-[#1A2433] text-[#E6EDF7]'
                    : 'text-[#8FA2BA] hover:text-[#E6EDF7]'
                }`}
              >
                Row %
              </button>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[420px] border-separate border-spacing-1.5 text-center">
              <thead>
                <tr>
                  <th className="p-2 text-left text-[11px] font-medium text-[#70829A]">
                    Actual \ Pred
                  </th>
                  {MATRIX_CLASSES.map((colLabel) => (
                    <th
                      key={colLabel}
                      className="p-2 font-mono text-[12px] font-medium text-[#CBD5E1]"
                    >
                      {colLabel}
                    </th>
                  ))}
                  <th className="p-2 text-right font-mono text-[11px] font-medium text-[#70829A]">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {CONFUSION_MATRIX.map((rowValues, r) => {
                  const rowTotal = rowValues.reduce((a, b) => a + b, 0);
                  const rowLabel = MATRIX_CLASSES[r];
                  return (
                    <tr key={rowLabel}>
                      <th
                        scope="row"
                        className="pr-2 py-2 text-left font-mono text-[12px] font-medium text-[#E6EDF7] whitespace-nowrap"
                      >
                        {rowLabel}
                      </th>
                      {rowValues.map((count, c) => {
                        const diag = r === c;
                        const isSelected = selectedCell.row === r && selectedCell.col === c;
                        const pct = rowTotal > 0 ? (count / rowTotal) * 100 : 0;
                        const colorClass = getCellIntensity(count, rowTotal, diag);

                        return (
                          <td key={`${r}-${c}`} className="p-0">
                            <button
                              type="button"
                              onClick={() => setSelectedCell({ row: r, col: c })}
                              aria-label={`Actual ${rowLabel}, Predicted ${MATRIX_CLASSES[c]}: ${count} images (${pct.toFixed(1)}% of actual ${rowLabel})`}
                              className={`flex h-20 w-full flex-col items-center justify-center rounded border font-mono tabular-nums transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-400 ${colorClass} ${
                                isSelected
                                  ? 'border-[#E6EDF7] ring-1 ring-[#E6EDF7]/50'
                                  : 'border-transparent hover:border-[#4F627D]'
                              }`}
                            >
                              <span className="text-xl font-semibold">
                                {matrixMode === 'count' ? count : `${pct.toFixed(1)}%`}
                              </span>
                              <span className="mt-0.5 text-[11px] opacity-80">
                                {matrixMode === 'count' ? `${pct.toFixed(1)}%` : `${count} img`}
                              </span>
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-2 pl-2 text-right font-mono text-xs tabular-nums text-[#8FA2BA]">
                        {rowTotal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Selected Cell Explanation */}
          <div className="mt-4 rounded-md border border-[#1F2A3A] bg-[#090D14] p-3.5 text-[13px]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-mono text-xs text-[#E6EDF7]">
                Actual <span className="font-semibold">{activeRowClass}</span> → Predicted{' '}
                <span className="font-semibold">{activeColClass}</span>
              </p>
              <span
                className={`font-mono text-xs font-medium tabular-nums ${
                  isDiagonal ? 'text-cyan-300' : 'text-amber-300'
                }`}
              >
                {activeCount} / {activeRowTotal} ({activeRowPct.toFixed(1)}%)
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9FB0C6]">
              {isDiagonal
                ? `${activeCount} actual ${activeRowClass} panels were correctly classified as ${activeColClass}.`
                : activeCount === 0
                  ? `No actual ${activeRowClass} panels were misclassified as ${activeColClass} on the held-out split.`
                  : `${activeCount} actual ${activeRowClass} panels were misclassified as ${activeColClass}. ${
                      activeRowClass === 'Physical_Defect'
                        ? 'Missing physical defects motivated the adjustable Human Review threshold in the Inspector.'
                        : 'Lighting glare and surface texture overlap can resemble dust accumulation in pure RGB images.'
                    }`}
            </p>
          </div>

          {/* Matrix legend */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-[#8FA2BA]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-cyan-500/35" aria-hidden="true" />
              <span>Correct predictions (diagonal)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-500/30" aria-hidden="true" />
              <span>Misclassifications (off-diagonal)</span>
            </span>
          </div>
        </section>
      </div>

      {/* Limitations & AI Disclosure */}
      <section
        aria-labelledby="disclosure-heading"
        className="grid grid-cols-1 gap-5 rounded-lg border border-[#1F2A3A] bg-[#0D121A] p-5 md:grid-cols-2"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <div>
            <h2 id="disclosure-heading" className="text-sm font-semibold text-[#E6EDF7]">
              10-Image Physical_Defect Test Limit
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#9FB0C6]">
              Only <span className="font-mono text-[#E6EDF7]">10</span> held-out test images belong
              to <span className="font-mono text-[#E6EDF7]">Physical_Defect</span> (3 detected, 5
              labeled <span className="font-mono">Soiling</span>, 2 labeled{' '}
              <span className="font-mono">Clean</span>). Each single image shifts class recall by{' '}
              <span className="font-mono tabular-nums text-[#E6EDF7]">10.0 pp</span>, so reported
              defect recall has high statistical variance. Expanding defect samples and adding
              threshold-gated human review are required before field deployment.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 md:border-l md:border-[#1F2A3A] md:pl-5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-[#E6EDF7]">
              Simulation Honesty & AI Disclosure
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#9FB0C6]">
              This interactive inspector runs <span className="text-[#E6EDF7]">simulated demo scoring</span>{' '}
              in the browser (<span className="text-amber-300">Real Weights Pending</span>)—uploaded
              photos are scored with deterministic RGB pixel heuristics, not live PyTorch ResNet18
              inference. The confusion matrix and headline metrics above reflect the project&apos;s
              reported zero-leakage evaluation. AI tools assisted in building this student
              presentation web interface.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
