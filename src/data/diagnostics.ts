export type DiagnosticClass = 'Clean' | 'Soiling' | 'Physical_Defect';

export interface ClassProbabilities {
  Clean: number;
  Soiling: number;
  Physical_Defect: number;
}

export interface RgbFeatureSummary {
  meanBrightness: number; // 0-1
  dustWarmthIndex: number; // 0-1
  edgeContrastIndex: number; // 0-1
  darkAnomalyRatio: number; // 0-1
  sampledResolution: string;
}

export interface PresetSample {
  id: string;
  label: DiagnosticClass;
  displayLabel: string;
  description: string;
  imageUrl: string;
  captureNote: string;
  probabilities: ClassProbabilities;
  features: RgbFeatureSummary;
}

export const CLASS_ORDER: DiagnosticClass[] = ['Clean', 'Soiling', 'Physical_Defect'];

export const CLASS_META: Record<
  DiagnosticClass,
  {
    colorHex: string;
    barClass: string;
    textClass: string;
    label: string;
    actionSummary: string;
  }
> = {
  Clean: {
    colorHex: '#10B981',
    barClass: 'bg-emerald-500',
    textClass: 'text-emerald-400',
    label: 'Clean',
    actionSummary: 'Nominal surface condition. No maintenance action scheduled.',
  },
  Soiling: {
    colorHex: '#38BDF8',
    barClass: 'bg-sky-400',
    textClass: 'text-sky-400',
    label: 'Soiling',
    actionSummary: 'Surface dust or residue detected. Queue routine washing cycle.',
  },
  Physical_Defect: {
    colorHex: '#F59E0B',
    barClass: 'bg-amber-500',
    textClass: 'text-amber-400',
    label: 'Physical_Defect',
    actionSummary: 'Possible fracture, impact damage, or delamination requiring manual verification.',
  },
};

export const PRESET_SAMPLES: PresetSample[] = [
  {
    id: 'sample-clean',
    label: 'Clean',
    displayLabel: 'Clean',
    description: 'Uniform monocrystalline cells with clear silver busbars and negligible occlusion.',
    imageUrl: '/src/assets/images/solar_panel_clean_1798037179305.jpg',
    captureNote: 'Preset RGB reference · Uniform irradiance',
    probabilities: {
      Clean: 0.78,
      Soiling: 0.14,
      Physical_Defect: 0.08,
    },
    features: {
      meanBrightness: 0.34,
      dustWarmthIndex: 0.12,
      edgeContrastIndex: 0.24,
      darkAnomalyRatio: 0.06,
      sampledResolution: '224 × 224 px (demo)',
    },
  },
  {
    id: 'sample-soiling',
    label: 'Soiling',
    displayLabel: 'Soiling',
    description: 'Dry dust accumulation, sand streaks along the lower frame, and scattered bird residue.',
    imageUrl: '/src/assets/images/solar_panel_soiling_1798037178978.jpg',
    captureNote: 'Preset RGB reference · Borderline dust vs. defect texture',
    probabilities: {
      Clean: 0.11,
      Soiling: 0.61,
      Physical_Defect: 0.28,
    },
    features: {
      meanBrightness: 0.49,
      dustWarmthIndex: 0.67,
      edgeContrastIndex: 0.42,
      darkAnomalyRatio: 0.14,
      sampledResolution: '224 × 224 px (demo)',
    },
  },
  {
    id: 'sample-defect',
    label: 'Physical_Defect',
    displayLabel: 'Physical_Defect',
    description: 'Impact crater on right-center cell with radiating glass fractures and moisture darkening.',
    imageUrl: '/src/assets/images/solar_panel_defect_1798037177254.jpg',
    captureNote: 'Preset RGB reference · High-variance fracture signature',
    probabilities: {
      Clean: 0.07,
      Soiling: 0.39,
      Physical_Defect: 0.54,
    },
    features: {
      meanBrightness: 0.38,
      dustWarmthIndex: 0.19,
      edgeContrastIndex: 0.84,
      darkAnomalyRatio: 0.46,
      sampledResolution: '224 × 224 px (demo)',
    },
  },
];

export interface TriageEvaluation {
  predictedClass: DiagnosticClass;
  topProbability: number;
  secondProbability: number;
  confidenceMargin: number;
  requiresHumanReview: boolean;
  reasons: string[];
  headline: string;
  guidance: string;
  triggerType: 'threshold' | 'borderline_margin' | 'near_threshold' | 'both' | 'clear';
}

export const BORDERLINE_MARGIN_LIMIT = 0.16;
export const NEAR_THRESHOLD_BAND = 0.12;

export function evaluateTriage(
  probs: ClassProbabilities,
  defectThreshold: number
): TriageEvaluation {
  const entries = (Object.entries(probs) as [DiagnosticClass, number][]).sort(
    (a, b) => b[1] - a[1]
  );
  const [predictedClass, topProbability] = entries[0];
  const [, secondProbability] = entries[1];
  const confidenceMargin = Math.max(0, topProbability - secondProbability);

  const pDefect = probs.Physical_Defect;
  const thresholdBreached = pDefect >= defectThreshold;
  const borderlineMargin = confidenceMargin < BORDERLINE_MARGIN_LIMIT;
  const nearThresholdRisk =
    !thresholdBreached &&
    pDefect >= 0.22 &&
    defectThreshold - pDefect <= NEAR_THRESHOLD_BAND;

  const reasons: string[] = [];

  if (thresholdBreached) {
    reasons.push(
      `P(Physical_Defect) is ${(pDefect * 100).toFixed(1)}%, meeting or exceeding the ${(defectThreshold * 100).toFixed(0)}% safety threshold.`
    );
  }
  if (nearThresholdRisk) {
    reasons.push(
      `P(Physical_Defect) (${(pDefect * 100).toFixed(1)}%) sits within ${(NEAR_THRESHOLD_BAND * 100).toFixed(0)} percentage points below the active threshold.`
    );
  }
  if (borderlineMargin) {
    reasons.push(
      `Top-2 class margin is only ${(confidenceMargin * 100).toFixed(1)} pp (${entries[0][0]} vs. ${entries[1][0]}), indicating borderline ambiguity.`
    );
  }

  const requiresHumanReview = thresholdBreached || borderlineMargin || nearThresholdRisk;

  let triggerType: TriageEvaluation['triggerType'] = 'clear';
  if (thresholdBreached && (borderlineMargin || nearThresholdRisk)) {
    triggerType = 'both';
  } else if (thresholdBreached) {
    triggerType = 'threshold';
  } else if (borderlineMargin) {
    triggerType = 'borderline_margin';
  } else if (nearThresholdRisk) {
    triggerType = 'near_threshold';
  }

  if (requiresHumanReview) {
    return {
      predictedClass,
      topProbability,
      secondProbability,
      confidenceMargin,
      requiresHumanReview: true,
      reasons,
      headline: 'Human Review Required',
      guidance:
        'Route image to a technician before clearing the panel. Because Physical_Defect recall was 30.0% on the 10-image test subset, conservative triage prevents missed structural faults.',
      triggerType,
    };
  }

  return {
    predictedClass,
    topProbability,
    secondProbability,
    confidenceMargin,
    requiresHumanReview: false,
    reasons: [
      `P(Physical_Defect) (${(pDefect * 100).toFixed(1)}%) is safely below the ${(defectThreshold * 100).toFixed(0)}% review threshold with a ${(confidenceMargin * 100).toFixed(1)} pp top-2 margin.`,
    ],
    headline: `Auto-Triage: ${predictedClass}`,
    guidance: CLASS_META[predictedClass].actionSummary,
    triggerType: 'clear',
  };
}

/**
 * Deterministic client-side RGB heuristic analyzer for uploaded images.
 * Produces repeatable probability vectors responsive to actual pixel statistics
 * (luminance, warm dust saturation, high-frequency fracture edges, dark patches).
 * Clearly marked in the UI as a simulated demo until real ResNet18 weights are wired.
 */
export function analyzeImagePixels(image: HTMLImageElement): {
  probabilities: ClassProbabilities;
  features: RgbFeatureSummary;
} {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (!ctx) {
    return {
      probabilities: { Clean: 0.36, Soiling: 0.38, Physical_Defect: 0.26 },
      features: {
        meanBrightness: 0.4,
        dustWarmthIndex: 0.35,
        edgeContrastIndex: 0.35,
        darkAnomalyRatio: 0.15,
        sampledResolution: `${image.naturalWidth} × ${image.naturalHeight} px`,
      },
    };
  }

  ctx.drawImage(image, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const gray = new Float32Array(size * size);
  let brightnessSum = 0;
  let warmSum = 0;
  let darkCount = 0;
  const pixelCount = size * size;

  for (let i = 0; i < pixelCount; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = l;
    brightnessSum += l;

    // Warm dust / ochre sand excess over blue channel
    const warmth = Math.max(0, (r * 0.65 + g * 0.35) - b);
    warmSum += warmth;
    if (l < 0.18) darkCount++;
  }

  let edgeSum = 0;
  let strongEdgeCount = 0;
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const idx = y * size + x;
      const gx =
        -gray[idx - size - 1] +
        gray[idx - size + 1] -
        2 * gray[idx - 1] +
        2 * gray[idx + 1] -
        gray[idx + size - 1] +
        gray[idx + size + 1];
      const gy =
        -gray[idx - size - 1] -
        2 * gray[idx - size] -
        gray[idx - size + 1] +
        gray[idx + size - 1] +
        2 * gray[idx + size] +
        gray[idx + size + 1];
      const mag = Math.sqrt(gx * gx + gy * gy);
      edgeSum += mag;
      if (mag > 0.62) strongEdgeCount++;
    }
  }

  const innerCount = (size - 2) * (size - 2);
  const meanBrightness = Math.min(1, brightnessSum / pixelCount);
  const dustWarmthIndex = Math.min(1, (warmSum / pixelCount) * 3.4);
  const edgeContrastIndex = Math.min(1, (strongEdgeCount / innerCount) * 3.8 + (edgeSum / innerCount) * 0.45);
  const darkAnomalyRatio = Math.min(1, (darkCount / pixelCount) * 2.2);

  // Softmax logits from simple image statistics
  const logitClean = 1.6 - dustWarmthIndex * 2.8 - edgeContrastIndex * 2.0 - darkAnomalyRatio * 0.9;
  const logitSoiling = -0.1 + dustWarmthIndex * 3.6 + (meanBrightness - 0.35) * 1.1;
  const logitDefect = -0.3 + edgeContrastIndex * 2.8 + darkAnomalyRatio * 1.8 - dustWarmthIndex * 0.4;

  const maxLogit = Math.max(logitClean, logitSoiling, logitDefect);
  const eC = Math.exp(logitClean - maxLogit);
  const eS = Math.exp(logitSoiling - maxLogit);
  const eD = Math.exp(logitDefect - maxLogit);
  const sum = eC + eS + eD;

  // Keep rounded 2-decimal probabilities summing strictly to 1.00
  const pC = Number((eC / sum).toFixed(2));
  const pS = Number((eS / sum).toFixed(2));
  const pD = Number(Math.max(0, 1 - pC - pS).toFixed(2));

  return {
    probabilities: {
      Clean: pC,
      Soiling: pS,
      Physical_Defect: pD,
    },
    features: {
      meanBrightness,
      dustWarmthIndex,
      edgeContrastIndex,
      darkAnomalyRatio,
      sampledResolution: `${image.naturalWidth || size} × ${image.naturalHeight || size} px`,
    },
  };
}

// =========================================================================
// Reported Evaluation Benchmarks (Exact student project results)
// =========================================================================

export const MODEL_BENCHMARKS = {
  totalDatasetImages: 574,
  leakagePolicy: 'Zero leakage split',
  baselineAccuracyPct: 58.62,
  augmentedAccuracyPct: 74.71,
  macroF1: 0.6453,
  bestValF1: 0.6598,
  bestEpoch: 11,
  totalEpochs: 12,
  architecture: 'ResNet18 (RGB input)',
  strategyLabel: 'Augmentation + soft class weights',
};

// Rows = Actual, Columns = Predicted in exact user order
export const MATRIX_CLASSES: DiagnosticClass[] = ['Clean', 'Physical_Defect', 'Soiling'];

export const CONFUSION_MATRIX: number[][] = [
  [16, 0, 12], // Actual Clean
  [2, 3, 5],   // Actual Physical_Defect
  [3, 0, 46],  // Actual Soiling
];

export interface DerivedClassMetric {
  label: DiagnosticClass;
  support: number;
  predictedTotal: number;
  tp: number;
  fp: number;
  fn: number;
  precision: number;
  recall: number;
  f1: number;
}

export const DERIVED_CLASS_METRICS: DerivedClassMetric[] = MATRIX_CLASSES.map((label, r) => {
  const tp = CONFUSION_MATRIX[r][r];
  const support = CONFUSION_MATRIX[r].reduce((acc, v) => acc + v, 0);
  const predictedTotal = CONFUSION_MATRIX.reduce((acc, row) => acc + row[r], 0);
  const fp = predictedTotal - tp;
  const fn = support - tp;
  const precision = predictedTotal > 0 ? tp / predictedTotal : 0;
  const recall = support > 0 ? tp / support : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return {
    label,
    support,
    predictedTotal,
    tp,
    fp,
    fn,
    precision,
    recall,
    f1,
  };
});

export const TOTAL_TEST_IMAGES = DERIVED_CLASS_METRICS.reduce((acc, m) => acc + m.support, 0);
export const TOTAL_CORRECT_TEST = DERIVED_CLASS_METRICS.reduce((acc, m) => acc + m.tp, 0);
