import json
import numpy as np
from sklearn.metrics import classification_report, confusion_matrix

CLASSES = ["Clean", "Soiling", "Physical_Defect"]
DEFECT_IDX = 2


def predict_with_defect_threshold(probs: np.ndarray, threshold: float) -> np.ndarray:
    preds = np.argmax(probs, axis=1)
    defect_mask = probs[:, DEFECT_IDX] >= threshold
    preds[defect_mask] = DEFECT_IDX
    return preds


def main():
    with open("metrics/test_predictions.json", "r", encoding="utf-8") as f:
        data = json.load(f)

    y_true = np.array(data["y_true"])
    probs = np.array(data["probs"])

    for th in [0.50, 0.35, 0.25, 0.20]:
        preds = predict_with_defect_threshold(probs, th)
        cm = confusion_matrix(y_true, preds, labels=[0, 1, 2])
        report = classification_report(
            y_true, preds, target_names=CLASSES, output_dict=True, zero_division=0
        )
        print(f"=== Threshold Physical_Defect >= {th:.2f} ===")
        print("Confusion matrix (rows=actual, cols=pred):\n", cm)
        print(
            f"Defect recall: {report['Physical_Defect']['recall']:.4f} | "
            f"Defect precision: {report['Physical_Defect']['precision']:.4f} | "
            f"Macro F1: {report['macro avg']['f1-score']:.4f}\n"
        )


if __name__ == "__main__":
    main()
