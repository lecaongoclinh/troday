import math
from pathlib import Path
from typing import Annotated, Literal

from pydantic import BaseModel, Field, model_validator

FEATURE_VERSION = "roommate-pair-v2"
FEATURE_NAMES = (
    "budgetOverlap",
    "budgetMissing",
    "locationCorrespondence",
    "locationMissing",
    "dateProximity",
    "dateMissing",
    "housingCompatible",
    "lifestyleMean",
    "lifestyleMin",
    "lifestyleCoverage",
    "lifestyleCompared",
)
FeatureVersion = Literal["roommate-pair-v2"]
FiniteNumber = Annotated[float, Field(strict=True, allow_inf_nan=False)]
FeatureRow = Annotated[
    list[FiniteNumber], Field(min_length=len(FEATURE_NAMES), max_length=len(FEATURE_NAMES))
]


class ScoreRequest(BaseModel):
    featureVersion: FeatureVersion
    features: list[FeatureRow] = Field(min_length=1, max_length=256)


class RoommateModel(BaseModel):
    modelVersion: str = Field(pattern=r"^logistic-[A-Za-z0-9][A-Za-z0-9_.-]*$")
    featureVersion: FeatureVersion
    features: list[str]
    mean: FeatureRow
    scale: FeatureRow
    weights: FeatureRow
    intercept: FiniteNumber

    @model_validator(mode="after")
    def validate_parameters(self) -> "RoommateModel":
        if tuple(self.features) != FEATURE_NAMES:
            raise ValueError("Unexpected roommate feature order")
        if any(value <= 0 for value in self.scale):
            raise ValueError("Model scale values must be positive")
        return self

    @classmethod
    def load(cls, path: Path) -> "RoommateModel":
        return cls.model_validate_json(path.read_bytes())

    def score(self, features: FeatureRow) -> float:
        logit = self.intercept + math.fsum(
            weight * ((value - mean) / scale)
            for value, mean, scale, weight in zip(features, self.mean, self.scale, self.weights, strict=True)
        )
        if logit >= 0:
            return 1 / (1 + math.exp(-logit))
        odds = math.exp(logit)
        return odds / (1 + odds)
