# SolarAI: RGB Solar Panel Diagnostics

Individual research project prepared for the **Uzbekistan Science and Engineering Fair (USEF)** under ISEF-aligned methodology. The project investigates automated RGB fault triage for photovoltaic panels across three classes: `Clean`, `Soiling`, and `Physical_Defect`.

## Dataset & Leakage Control
- **Total unique RGB images:** 574
- **Held-out test set:** 87 images
- **Split integrity:** Zero data leakage across train, validation, and test splits

## Results (ResNet18)
- **Test accuracy:** `58.62%` (baseline) -> `74.71%` (data augmentation + soft class weights)
- **Macro F1:** `0.6453`
- **Best validation F1:** `0.6598` (epoch `11/12`)

| Actual \ Predicted | Clean | Physical_Defect | Soiling |
| :--- | :---: | :---: | :---: |
| **Clean** | 16 | 0 | 12 |
| **Physical_Defect** | 2 | 3 | 5 |
| **Soiling** | 3 | 0 | 46 |

## Error Analysis & Triage Strategy
- **Soiling** achieves high recall (`0.9388`, 46/49), at the cost of flagging 12/28 `Clean` panels as `Soiling`.
- **Physical_Defect** shows precision `1.0000` (3/3) but recall `0.3000` (7/10 missed: 5 predicted as `Soiling`, 2 as `Clean`). To reduce missed defects without overclaiming autonomy, evaluation and UI triage pair probability outputs with a configurable `defect_threshold` (`0.25`) and a `HUMAN_REVIEW` escalation flag.

## Repository Structure
- `src/` — React/Vite interactive demo and triage UI.
- `ml/` — ML pipeline scaffold (`README.md`, `requirements.txt`, `evaluate_thresholds.py`).
- `metrics/sample_prediction.json` — probability schema, `defect_threshold` (`0.25`), and `HUMAN_REVIEW` flag contract.# SolarAI: RGB Solar Panel Diagnostics

Individual research project prepared for the **Uzbekistan Science and Engineering Fair (USEF)** under ISEF-aligned methodology[cite: 1, 5, 7]. The project investigates automated RGB fault triage for photovoltaic panels across three classes: `Clean`, `Soiling`, and `Physical_Defect`[cite: 1, 2, 4, 7].

## Dataset & Leakage Control
- **Total unique RGB images:** 574[cite: 1, 2, 7]
- **Held-out test set:** 87 images[cite: 1, 7]
- **Split integrity:** Zero data leakage across train, validation, and test splits[cite: 1, 7]

## Results (`ResNet18`)
- **Test accuracy:** `58.62%` (baseline) → `74.71%` (data augmentation + soft class weights)[cite: 2, 3, 7]
- **Macro F1:** `0.6453`[cite: 3, 7]
- **Best validation F1:** `0.6598` (epoch `11/12`)[cite: 3, 7]

| Actual \ Predicted | Clean | Physical_Defect | Soiling |
| :--- | :---: | :---: | :---: |
| **Clean** | 16 | 0 | 12 |
| **Physical_Defect** | 2 | 3 | 5 |
| **Soiling** | 3 | 0 | 46 |

## Error Analysis & Triage Strategy
- **Soiling** achieves high recall (`0.9388`, 46/49), at the cost of flagging 12/28 `Clean` panels as `Soiling`[cite: 3, 4, 7].
- **Physical_Defect** shows precision `1.0000` (3/3) but recall `0.3000` (7/10 missed: 5 predicted as `Soiling`, 2 as `Clean`)[cite: 4, 7].
- **Planned mitigations without retraining:** probability threshold tuning for `Physical_Defect`, displaying class probabilities/risk warnings in the demo, and human-in-the-loop review for borderline frames[cite: 5, 7].

## Limitations & Next Steps
- Only 10 `Physical_Defect` test images are available, so recall estimates are noisy[cite: 4, 5, 7].
- Collect more rare physical defect samples, validate thresholds on held-out data, and run field tests on real installations[cite: 5].

## Author & AI Disclosure
- **Author:** Bekhruz Ruslanovich Jarylkaganov[cite: 7]
- **AI Disclosure:** Generative AI tools assisted with drafting presentation text, formatting summaries, and structuring code/UI ideas; dataset splitting, model training, evaluation metrics, confusion matrix analysis, and final verification were executed and reviewed by the student author[cite: 7].
