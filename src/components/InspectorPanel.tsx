import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, MouseEvent as ReactMouseEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  RotateCcw,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import {
  CLASS_META,
  CLASS_ORDER,
  PRESET_SAMPLES,
  analyzeImagePixels,
  evaluateTriage,
  type ClassProbabilities,
  type DiagnosticClass,
  type PresetSample,
  type RgbFeatureSummary,
} from '../data/diagnostics';

interface InspectorPanelProps {
  onOpenBenchmarks: () => void;
}

interface ActiveInputState {
  sourceType: 'preset' | 'upload';
  presetId: string | null;
  title: string;
  subtitle: string;
  imageUrl: string;
  probabilities: ClassProbabilities;
  features: RgbFeatureSummary;
  expectedLabel?: DiagnosticClass;
}

interface ProbeReadout {
  xPct: number;
  yPct: number;
  imgX: number;
  imgY: number;
  r: number;
  g: number;
  b: number;
}

const DEFAULT_THRESHOLD = 0.5;

function presetToState(preset: PresetSample): ActiveInputState {
  return {
    sourceType: 'preset',
    presetId: preset.id,
    title: preset.displayLabel,
    subtitle: preset.captureNote,
    imageUrl: preset.imageUrl,
    probabilities: preset.probabilities,
    features: preset.features,
    expectedLabel: preset.label,
  };
}

export function InspectorPanel({ onOpenBenchmarks }: InspectorPanelProps) {
  const [activeInput, setActiveInput] = useState<ActiveInputState>(() =>
    presetToState(PRESET_SAMPLES[2]) // Start on Physical_Defect so threshold & review behavior are immediately demonstrable
  );
  const [threshold, setThreshold] = useState<number>(DEFAULT_THRESHOLD);
  const [contrastMode, setContrastMode] = useState<'rgb' | 'edges'>('rgb');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [probe, setProbe] = useState<ProbeReadout | null>(null);
  const [objectUrlRef, setObjectUrlRef] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const probeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Clean up previously created object URLs on unmount or replacement
  useEffect(() => {
    return () => {
      if (objectUrlRef) {
        URL.revokeObjectURL(objectUrlRef);
      }
    };
  }, [objectUrlRef]);

  // Reset probe canvas whenever the active image changes
  useEffect(() => {
    probeCanvasRef.current = null;
    setProbe(null);
  }, [activeInput.imageUrl]);

  const triage = evaluateTriage(activeInput.probabilities, threshold);
  const defectProb = activeInput.probabilities.Physical_Defect;

  function selectPreset(preset: PresetSample) {
    setUploadError(null);
    setActiveInput(presetToState(preset));
  }

  function processUploadedFile(file: File) {
    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload a valid RGB image file (JPG, PNG, or WebP).');
      return;
    }
    setUploadError(null);

    const nextUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const { probabilities, features } = analyzeImagePixels(img);
      if (objectUrlRef) {
        URL.revokeObjectURL(objectUrlRef);
      }
      setObjectUrlRef(nextUrl);
      setActiveInput({
        sourceType: 'upload',
        presetId: null,
        title: file.name,
        subtitle: `Uploaded RGB image · Client-side heuristic demo (${(file.size / 1024).toFixed(0)} KB)`,
        imageUrl: nextUrl,
        probabilities,
        features,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(nextUrl);
      setUploadError('Could not decode this image file. Try another PNG or JPG.');
    };
    img.src = nextUrl;
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
    event.target.value = '';
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
  }

  function handleStageMouseMove(event: ReactMouseEvent<HTMLDivElement>) {
    const imgEl = imageRef.current;
    if (!imgEl || !imgEl.complete || imgEl.naturalWidth === 0) {
      return;
    }

    const rect = imgEl.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width;
    const relY = (event.clientY - rect.top) / rect.height;

    if (relX < 0 || relX > 1 || relY < 0 || relY > 1) {
      setProbe(null);
      return;
    }

    try {
      if (!probeCanvasRef.current) {
        const off = document.createElement('canvas');
        off.width = Math.min(320, imgEl.naturalWidth);
        off.height = Math.min(240, imgEl.naturalHeight);
        const ctx = off.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(imgEl, 0, 0, off.width, off.height);
        probeCanvasRef.current = off;
      }

      const canvas = probeCanvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const px = Math.min(canvas.width - 1, Math.max(0, Math.floor(relX * canvas.width)));
      const py = Math.min(canvas.height - 1, Math.max(0, Math.floor(relY * canvas.height)));
      const pixel = ctx.getImageData(px, py, 1, 1).data;

      setProbe({
        xPct: relX * 100,
        yPct: relY * 100,
        imgX: Math.floor(relX * imgEl.naturalWidth),
        imgY: Math.floor(relY * imgEl.naturalHeight),
        r: pixel[0],
        g: pixel[1],
        b: pixel[2],
      });
    } catch {
      setProbe(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1380px] px-5 py-7 sm:px-8">
      {/* Compact context heading */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#1F2A3A] pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#E6EDF7] sm:text-[28px] [text-wrap:balance]">
            Interactive RGB Fault Inspector
          </h1>
          <p className="mt-1 text-sm text-[#9FB0C6] max-w-2xl">
            Select a preset drone capture or upload a panel photo to test class probabilities and tune the{' '}
            <span className="font-mono text-[#E6EDF7]">Physical_Defect</span> review threshold.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenBenchmarks}
          className="inline-flex items-center gap-2 rounded-md border border-[#2F3F57] bg-[#0D121A] px-3.5 py-2 text-[13px] font-medium text-[#E6EDF7] transition-colors hover:border-cyan-500/60 hover:bg-[#121925] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
        >
          <span>View Test Matrix & Metrics</span>
          <ArrowRight className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
        </button>
      </div>

      {/* Asymmetric Split Console */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-[360px_minmax(0,1fr)] items-start">
        {/* LEFT RAIL: Upload, Presets, Threshold Calibration */}
        <aside className="space-y-6">
          {/* Upload Dropzone */}
          <section aria-labelledby="upload-heading" className="rounded-lg border border-[#1F2A3A] bg-[#0D121A] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="upload-heading" className="text-sm font-semibold text-[#E6EDF7]">
                Input Image
              </h2>
              <span className="text-xs font-mono text-[#70829A]">JPG / PNG / WebP</span>
            </div>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Upload a solar panel RGB image"
              className={`group flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-4 py-5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                isDragging
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-[#2F3F57] bg-[#090D14] hover:border-cyan-500/60 hover:bg-[#101723]'
              }`}
            >
              <Upload
                className={`mb-2 h-5 w-5 transition-colors ${
                  isDragging ? 'text-cyan-300' : 'text-[#70829A] group-hover:text-cyan-400'
                }`}
                aria-hidden="true"
              />
              <p className="text-[13px] font-medium text-[#E6EDF7]">
                Upload panel RGB image
              </p>
              <p className="mt-0.5 text-xs text-[#70829A]">
                Drag and drop or click to browse
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Choose solar panel image file"
            />
            {uploadError && (
              <p role="alert" className="mt-2.5 text-xs text-amber-300">
                {uploadError}
              </p>
            )}
          </section>

          {/* 3 Preset Sample Cards */}
          <section aria-labelledby="presets-heading" className="rounded-lg border border-[#1F2A3A] bg-[#0D121A] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="presets-heading" className="text-sm font-semibold text-[#E6EDF7]">
                Preset Samples
              </h2>
              <span className="text-xs text-[#70829A]">3 RGB classes</span>
            </div>

            <div className="space-y-2.5">
              {PRESET_SAMPLES.map((sample) => {
                const isSelected = activeInput.presetId === sample.id;
                const meta = CLASS_META[sample.label];
                const imgFailed = failedImages[sample.id];

                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => selectPreset(sample)}
                    aria-pressed={isSelected}
                    className={`flex w-full items-center gap-3 rounded-md border p-2.5 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                      isSelected
                        ? 'border-cyan-400/70 bg-[#121C2A]'
                        : 'border-[#1F2A3A] bg-[#090D14] hover:border-[#2F3F57] hover:bg-[#101723]'
                    }`}
                  >
                    <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded border border-[#1F2A3A] bg-[#070A0F]">
                      {!imgFailed ? (
                        <img
                          src={sample.imageUrl}
                          alt={`${sample.displayLabel} solar panel RGB inspection sample`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [sample.id]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-[#0F1622] text-[#70829A]">
                          <ImageIcon className="h-4 w-4" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-[13px] font-semibold text-[#E6EDF7]">
                          {sample.displayLabel}
                        </span>
                        <span className={`font-mono text-[11px] tabular-nums ${meta.textClass}`}>
                          {(sample.probabilities[sample.label] * 100).toFixed(0)}%
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-[#8FA2BA]">
                        {sample.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Physical_Defect Threshold Calibration */}
          <section
            aria-labelledby="threshold-heading"
            className="rounded-lg border border-[#1F2A3A] bg-[#0D121A] p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <h2 id="threshold-heading" className="text-sm font-semibold text-[#E6EDF7]">
                  Review Threshold
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setThreshold(DEFAULT_THRESHOLD)}
                disabled={Math.abs(threshold - DEFAULT_THRESHOLD) < 0.001}
                className="inline-flex items-center gap-1 text-xs text-[#8FA2BA] hover:text-[#E6EDF7] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset 0.50</span>
              </button>
            </div>

            <div className="flex items-baseline justify-between gap-2 mb-3">
              <label
                htmlFor="defect-threshold-slider"
                className="text-xs font-mono text-[#9FB0C6]"
              >
                Physical_Defect trigger
              </label>
              <span className="font-mono text-2xl font-semibold tabular-nums text-amber-400">
                {threshold.toFixed(2)}
              </span>
            </div>

            <input
              id="defect-threshold-slider"
              type="range"
              min={0.1}
              max={0.9}
              step={0.01}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              aria-label="Physical_Defect human review probability threshold"
              className="solar-slider"
            />

            <div className="mt-2 flex items-center justify-between font-mono text-[11px] tabular-nums text-[#70829A]">
              <span>0.10</span>
              <span>0.30</span>
              <span>0.50</span>
              <span>0.70</span>
              <span>0.90</span>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-[#1F2A3A] pt-3">
              {[0.25, 0.5, 0.75].map((presetVal) => {
                const active = Math.abs(threshold - presetVal) < 0.005;
                return (
                  <button
                    key={presetVal}
                    type="button"
                    onClick={() => setThreshold(presetVal)}
                    className={`flex-1 rounded border py-1.5 font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                        : 'border-[#1F2A3A] bg-[#090D14] text-[#8FA2BA] hover:border-[#2F3F57] hover:text-[#E6EDF7]'
                    }`}
                  >
                    {presetVal.toFixed(2)}
                  </button>
                );
              })}
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#8FA2BA]">
              Triggers amber <span className="text-amber-300 font-medium">Human Review Required</span>{' '}
              when <span className="font-mono text-[#CBD5E1]">P(Physical_Defect) ≥ {threshold.toFixed(2)}</span>,
              when within <span className="font-mono tabular-nums">0.12</span> below threshold (for P ≥ 0.22),
              or when top-2 class margin drops below <span className="font-mono tabular-nums">0.16</span>.
            </p>
          </section>
        </aside>

        {/* RIGHT MAIN STAGE: RGB Image Viewport + Triage Alert + Probability Bars */}
        <main className="min-w-0 space-y-6">
          {/* RGB Inspection Stage */}
          <section
            aria-label="Solar panel inspection viewport"
            className="overflow-hidden rounded-lg border border-[#1F2A3A] bg-[#0D121A]"
          >
            {/* Stage Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F2A3A] px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  <span className="truncate font-mono text-sm font-semibold text-[#E6EDF7]">
                    {activeInput.title}
                  </span>
                  <span className="text-[#40516B]" aria-hidden="true">·</span>
                  <span className="text-xs text-[#8FA2BA]">
                    {activeInput.sourceType === 'preset' ? 'Preset RGB Sample' : 'Uploaded Image'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#70829A]">{activeInput.subtitle}</p>
              </div>

              <div className="inline-flex items-center rounded border border-[#1F2A3A] bg-[#070A0F] p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setContrastMode('rgb')}
                  aria-pressed={contrastMode === 'rgb'}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    contrastMode === 'rgb'
                      ? 'bg-[#1A2433] text-[#E6EDF7]'
                      : 'text-[#8FA2BA] hover:text-[#E6EDF7]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Standard RGB</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContrastMode('edges')}
                  aria-pressed={contrastMode === 'edges'}
                  className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    contrastMode === 'edges'
                      ? 'bg-[#1A2433] text-cyan-300'
                      : 'text-[#8FA2BA] hover:text-[#E6EDF7]'
                  }`}
                >
                  High-Contrast
                </button>
              </div>
            </div>

            {/* Image Container with interactive crosshair pixel probe */}
            <div className="relative bg-[#070A0F]">
              <div
                className="relative mx-auto aspect-[4/3] w-full max-h-[460px] overflow-hidden cursor-crosshair select-none"
                onMouseMove={handleStageMouseMove}
                onMouseLeave={() => setProbe(null)}
              >
                {!failedImages[activeInput.imageUrl] ? (
                  <img
                    ref={imageRef}
                    src={activeInput.imageUrl}
                    alt={`Inspection view of ${activeInput.title} solar panel`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [activeInput.imageUrl]: true,
                      }))
                    }
                    className={`h-full w-full object-cover transition-[filter] duration-200 ${
                      contrastMode === 'edges'
                        ? 'grayscale contrast-[1.85] brightness-[1.06]'
                        : ''
                    }`}
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#0C1119] text-[#8FA2BA]">
                    <ImageIcon className="h-8 w-8 text-[#4F627D]" aria-hidden="true" />
                    <p className="text-sm font-medium">{activeInput.title}</p>
                    <p className="text-xs text-[#70829A]">Preview unavailable — upload a local image to inspect.</p>
                  </div>
                )}

                {/* Subtle crosshair guide on active hover */}
                {probe && (
                  <>
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 w-px bg-cyan-400/50"
                      style={{ left: `${probe.xPct}%` }}
                      aria-hidden="true"
                    />
                    <div
                      className="pointer-events-none absolute left-0 right-0 h-px bg-cyan-400/50"
                      style={{ top: `${probe.yPct}%` }}
                      aria-hidden="true"
                    />
                    <div
                      className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300"
                      style={{ left: `${probe.xPct}%`, top: `${probe.yPct}%` }}
                      aria-hidden="true"
                    />
                  </>
                )}

                {/* Bottom pixel readout bar */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 py-2.5 font-mono text-[11px] tabular-nums text-[#D8E2F0]">
                  <span>
                    {probe
                      ? `XY (${probe.imgX}, ${probe.imgY}) · RGB(${probe.r}, ${probe.g}, ${probe.b})`
                      : 'Hover image to probe pixel RGB coordinates'}
                  </span>
                  <span className="hidden sm:inline text-[#A5B6CC]">
                    {activeInput.features.sampledResolution}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Triage Warning / Verdict Banner */}
          <section
            role="status"
            aria-live="polite"
            className={`rounded-lg border p-4 sm:p-5 transition-colors ${
              triage.requiresHumanReview
                ? 'border-amber-500/50 bg-amber-500/[0.08]'
                : 'border-emerald-500/35 bg-emerald-500/[0.06]'
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                {triage.requiresHumanReview ? (
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0">
                  <h2
                    className={`text-base font-semibold ${
                      triage.requiresHumanReview ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {triage.headline}
                  </h2>
                  <ul className="mt-1.5 space-y-1 text-[13px] leading-relaxed text-[#CBD5E1]">
                    {triage.reasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs leading-relaxed text-[#9FB0C6]">
                    {triage.guidance}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-start sm:items-end font-mono tabular-nums border-t border-[#1F2A3A]/70 pt-2.5 sm:border-t-0 sm:pt-0">
                <span className="text-[11px] text-[#8FA2BA]">Top prediction</span>
                <span className="text-sm font-semibold text-[#E6EDF7]">
                  {triage.predictedClass}
                </span>
                <span className="mt-1 text-xs text-[#9FB0C6]">
                  Margin {(triage.confidenceMargin * 100).toFixed(1)} pp
                </span>
              </div>
            </div>
          </section>

          {/* Class Probabilities Panel */}
          <section
            aria-labelledby="probabilities-heading"
            className="rounded-lg border border-[#1F2A3A] bg-[#0D121A] p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="probabilities-heading" className="text-sm font-semibold text-[#E6EDF7]">
                  Class Probabilities (Simulated Softmax Output)
                </h2>
                <p className="mt-0.5 text-xs text-[#70829A]">
                  Vertical amber line on <span className="font-mono">Physical_Defect</span> tracks your active{' '}
                  <span className="font-mono tabular-nums">{threshold.toFixed(2)}</span> threshold.
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#8FA2BA]">
                Σ ={' '}
                {(
                  activeInput.probabilities.Clean +
                  activeInput.probabilities.Soiling +
                  activeInput.probabilities.Physical_Defect
                ).toFixed(2)}
              </span>
            </div>

            <div className="space-y-4">
              {CLASS_ORDER.map((cls) => {
                const value = activeInput.probabilities[cls];
                const pct = value * 100;
                const meta = CLASS_META[cls];
                const isDefect = cls === 'Physical_Defect';
                const defectTriggered = isDefect && defectProb >= threshold;

                return (
                  <div key={cls}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[13px] font-medium text-[#E6EDF7]">
                          {meta.label}
                        </span>
                        {triage.predictedClass === cls && (
                          <span className="text-[11px] text-[#8FA2BA]">· Argmax</span>
                        )}
                        {defectTriggered && (
                          <span className="text-[11px] font-medium text-amber-400">
                            · ≥ Threshold
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          defectTriggered ? 'text-amber-300' : 'text-[#E6EDF7]'
                        }`}
                      >
                        {pct.toFixed(1)}%
                      </span>
                    </div>

                    <div className="relative h-3.5 w-full overflow-hidden rounded bg-[#182230]">
                      <div
                        className={`h-full rounded transition-transform duration-200 origin-left ${meta.barClass}`}
                        style={{
                          width: '100%',
                          transform: `scaleX(${Math.max(0.005, Math.min(1, value))})`,
                        }}
                      />

                      {/* Live threshold marker overlaid directly on Physical_Defect bar */}
                      {isDefect && (
                        <div
                          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-amber-200 shadow-[0_0_0_1px_rgba(7,10,15,0.9)]"
                          style={{ left: `${threshold * 100}%` }}
                          title={`Review threshold: ${(threshold * 100).toFixed(0)}%`}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Compact simulated RGB signal readout (explains heuristic inputs honestly) */}
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[#1F2A3A] pt-4 sm:grid-cols-4">
              <div>
                <p className="text-[11px] text-[#70829A]">Mean luminance</p>
                <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#E6EDF7]">
                  {(activeInput.features.meanBrightness * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#70829A]">Dust warmth index</p>
                <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#E6EDF7]">
                  {activeInput.features.dustWarmthIndex.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#70829A]">Edge contrast index</p>
                <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#E6EDF7]">
                  {activeInput.features.edgeContrastIndex.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#70829A]">Dark cell ratio</p>
                <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#E6EDF7]">
                  {(activeInput.features.darkAnomalyRatio * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
