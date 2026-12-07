import argparse
import hashlib
import json
import random
from itertools import product
from pathlib import Path
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StrictBool
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, f1_score, precision_recall_curve
from sklearn.preprocessing import StandardScaler

from .model import FEATURE_NAMES, FEATURE_VERSION, FeatureRow, FeatureVersion, RoommateModel

SEED = 42
ProfileId = Annotated[int, Field(strict=True, gt=0)]
FeedbackValue = StrictBool | Literal[0, 1] | None


class FeedbackRow(BaseModel):
    leftId: ProfileId
    rightId: ProfileId
    featureVersion: FeatureVersion
    features: FeatureRow
    previewScore: Annotated[int, Field(strict=True, ge=0, le=100)]
    leftSuitable: FeedbackValue
    rightSuitable: FeedbackValue

    def label(self) -> int | None:
        if self.leftSuitable == 0 or self.rightSuitable == 0:
            return 0
        if self.leftSuitable == 1 and self.rightSuitable == 1:
            return 1
        return None


def read_feedback(raw: bytes) -> list[FeedbackRow]:
    rows = []
    for line_number, line in enumerate(raw.decode("utf-8-sig").splitlines(), start=1):
        if not line.strip():
            continue
        try:
            row = FeedbackRow.model_validate_json(line)
        except ValueError as error:
            raise ValueError(f"Invalid feedback on line {line_number}") from error
        if row.leftId >= row.rightId:
            raise ValueError(f"Expected ascending profile IDs on line {line_number}")
        if row.label() is not None:
            rows.append(row)
    return rows


def split_by_profile(rows: list[FeedbackRow]) -> dict[str, list[FeedbackRow]]:
    profile_ids = sorted({profile for row in rows for profile in (row.leftId, row.rightId)})
    random.Random(SEED).shuffle(profile_ids)
    train_end = round(0.70 * len(profile_ids))
    validation_end = round(0.85 * len(profile_ids))
    groups = {
        "train": set(profile_ids[:train_end]),
        "validation": set(profile_ids[train_end:validation_end]),
        "test": set(profile_ids[validation_end:]),
    }
    splits = {
        name: [row for row in rows if row.leftId in group and row.rightId in group]
        for name, group in groups.items()
    }
    for name, split in splits.items():
        if {row.label() for row in split} != {0, 1}:
            raise ValueError(f"The {name} split needs labeled pairs from both classes. Collect more feedback.")
    return splits


def train(raw: bytes) -> dict:
    rows = read_feedback(raw)
    splits = split_by_profile(rows)
    labels = {name: [row.label() for row in split] for name, split in splits.items()}
    scaler = StandardScaler().fit([row.features for row in splits["train"]])
    values = {name: scaler.transform([row.features for row in split]) for name, split in splits.items()}

    best_model = None
    best_ap = -1.0
    for regularization, class_weight in product((0.1, 1.0, 10.0), (None, "balanced")):
        model = LogisticRegression(C=regularization, class_weight=class_weight, max_iter=1000)
        model.fit(values["train"], labels["train"])
        validation_scores = model.predict_proba(values["validation"])[:, 1]
        validation_ap = average_precision_score(labels["validation"], validation_scores)
        if validation_ap > best_ap:
            best_model = model
            best_ap = validation_ap

    validation_scores = best_model.predict_proba(values["validation"])[:, 1]
    precisions, recalls, thresholds = precision_recall_curve(labels["validation"], validation_scores)
    f1_and_thresholds = (
        (2 * precision * recall / (precision + recall) if precision + recall else 0, -threshold)
        for precision, recall, threshold in zip(precisions[:-1], recalls[:-1], thresholds, strict=True)
    )
    _, negative_threshold = max(f1_and_thresholds)
    threshold = float(-negative_threshold)
    test_scores = best_model.predict_proba(values["test"])[:, 1]
    parameters = {
        "featureVersion": FEATURE_VERSION,
        "features": list(FEATURE_NAMES),
        "mean": scaler.mean_.tolist(),
        "scale": scaler.scale_.tolist(),
        "weights": best_model.coef_[0].tolist(),
        "intercept": best_model.intercept_[0].item(),
    }
    digest = hashlib.sha256(json.dumps(parameters, sort_keys=True).encode()).hexdigest()[:16]
    artifact = {
        "modelVersion": f"logistic-{digest}",
        **parameters,
        "datasetSha256": hashlib.sha256(raw).hexdigest(),
        "seed": SEED,
        "C": best_model.C,
        "classWeight": best_model.class_weight,
        "counts": {name: len(split) for name, split in splits.items()},
        "excludedCrossGroupPairs": len(rows) - sum(map(len, splits.values())),
        "validationAveragePrecision": best_ap,
        "validationThreshold": threshold,
        "test": {
            "averagePrecision": average_precision_score(labels["test"], test_scores),
            "f1": f1_score(labels["test"], test_scores >= threshold),
            "structuredCosineAveragePrecision": average_precision_score(
                labels["test"], [row.previewScore for row in splits["test"]]
            ),
        },
    }
    RoommateModel.model_validate(artifact)
    return artifact


def main() -> None:
    parser = argparse.ArgumentParser(description="Train the roommate ranking model from exported JSONL feedback.")
    parser.add_argument("feedback", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()

    try:
        artifact = train(args.feedback.read_bytes())
        serialized = json.dumps(artifact, indent=2, allow_nan=False) + "\n"
        with args.output.open("x", encoding="utf-8") as output:
            output.write(serialized)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(json.dumps({"modelVersion": artifact["modelVersion"], "counts": artifact["counts"], "test": artifact["test"]}))


if __name__ == "__main__":
    main()
