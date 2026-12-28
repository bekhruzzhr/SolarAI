# SolarAI — ML Pipeline Notes

This folder is the reproducible ML scaffold alongside the React/Vite demo in `bekhruzzhr/SolarAI`.

## Current Repository Status
- **Committed in repo:** React/Vite frontend (`src/`) and threshold-evaluation notes/scripts.
- **Not yet committed in repo:** full local training script and raw RGB image dataset (574 unique images, 87 test images, zero split leakage).

## Recorded ResNet18 Results (Prior Run)
- Baseline accuracy: **58.62%**
- Augmentation + soft class weights: **74.71%** accuracy, **0.6453** Macro F1, **0.6598** best `val_f1` (epoch 11/12)
- `Soiling` recall: **0.9388** (46/49)
- `Physical_Defect` recall: **0.3000** (3/10; 7/10 missed), precision **1.0000** (3/3)

## Next Steps
1. Add `requirements.txt` and `evaluate_thresholds.py` inside `ml/`.
2. Export validation/test probabilities to `metrics/test_predictions.json` and tune the `Physical_Defect` decision threshold.
3. Wire risk flags and human-in-the-loop review into the UI demo.

