import os
import secrets
import statistics
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator

load_dotenv()


MINIMUM_ZONE_COUNT = 4
MODIFIED_Z_SCORE_LIMIT = 3.5

app = FastAPI(
    title="VoteSuraksha Aggregate Review Service",
    version="1.0.0",
    description="Unsupervised statistical review of zone-level comparison aggregates.",
)


class ZoneAggregate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    state_ut: str = Field(default="", max_length=100)
    zone_id: str = Field(min_length=1, max_length=100)
    zone_name: str = Field(default="", max_length=200)
    previousCount: int = Field(ge=0)
    newCount: int = Field(ge=0)
    additions: int = Field(ge=0)
    deletions: int = Field(ge=0)
    retained: int = Field(ge=0)
    additionRate: float = Field(ge=0, le=100, allow_inf_nan=False)
    deletionRate: float = Field(ge=0, le=100, allow_inf_nan=False)


class ReviewRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    sessionId: str = Field(min_length=1, max_length=100)
    zoneStats: list[ZoneAggregate] = Field(max_length=1000)

    @model_validator(mode="after")
    def require_unique_zones(self):
        zone_keys = [(zone.state_ut, zone.zone_id) for zone in self.zoneStats]
        if len(set(zone_keys)) != len(zone_keys):
            raise ValueError("zoneStats must not contain duplicate state/zone identifiers.")
        return self


class Anomaly(BaseModel):
    state_ut: str
    zone_id: str
    zone_name: str
    metric: Literal["additionRate", "deletionRate"]
    observed_rate: float
    median_rate: float
    difference: float
    method: Literal["modified_z_score", "iqr_fence", "zero_dispersion"]
    explanation: str


class ReviewResponse(BaseModel):
    status: Literal["completed", "insufficient_data"]
    model: Literal["unsupervised_aggregate_statistics"]
    method: Literal["median_mad_iqr"]
    zone_count: int
    anomalies: list[Anomaly]
    notice: str


def _metric_anomalies(
    zones: list[ZoneAggregate],
    metric: Literal["additionRate", "deletionRate"],
) -> list[Anomaly]:
    values = [getattr(zone, metric) for zone in zones]
    median_rate = statistics.median(values)
    absolute_deviations = [abs(value - median_rate) for value in values]
    mad = statistics.median(absolute_deviations)

    quartiles = statistics.quantiles(values, n=4, method="inclusive")
    first_quartile, third_quartile = quartiles[0], quartiles[2]
    interquartile_range = third_quartile - first_quartile

    anomalies = []
    for zone, observed_rate in zip(zones, values):
        difference = observed_rate - median_rate
        method: Literal["modified_z_score", "iqr_fence", "zero_dispersion"]
        is_outlier = False

        if mad > 0:
            method = "modified_z_score"
            modified_z_score = 0.6745 * difference / mad
            is_outlier = abs(modified_z_score) >= MODIFIED_Z_SCORE_LIMIT
        elif interquartile_range > 0:
            method = "iqr_fence"
            lower_fence = first_quartile - 1.5 * interquartile_range
            upper_fence = third_quartile + 1.5 * interquartile_range
            is_outlier = observed_rate < lower_fence or observed_rate > upper_fence
        else:
            method = "zero_dispersion"
            is_outlier = difference != 0

        if not is_outlier:
            continue

        metric_label = "addition" if metric == "additionRate" else "deletion"
        anomalies.append(
            Anomaly(
                state_ut=zone.state_ut,
                zone_id=zone.zone_id,
                zone_name=zone.zone_name,
                metric=metric,
                observed_rate=round(observed_rate, 6),
                median_rate=round(median_rate, 6),
                difference=round(difference, 6),
                method=method,
                explanation=(
                    f"{metric_label.capitalize()} rate is {observed_rate:.2f}% "
                    f"versus a zone median of {median_rate:.2f}%."
                ),
            )
        )

    return anomalies


def analyze_aggregates(request: ReviewRequest) -> ReviewResponse:
    zone_count = len(request.zoneStats)
    if zone_count < MINIMUM_ZONE_COUNT:
        return ReviewResponse(
            status="insufficient_data",
            model="unsupervised_aggregate_statistics",
            method="median_mad_iqr",
            zone_count=zone_count,
            anomalies=[],
            notice=(
                f"At least {MINIMUM_ZONE_COUNT} zones are required for a "
                "cross-zone statistical review."
            ),
        )

    anomalies = [
        *_metric_anomalies(request.zoneStats, "additionRate"),
        *_metric_anomalies(request.zoneStats, "deletionRate"),
    ]
    return ReviewResponse(
        status="completed",
        model="unsupervised_aggregate_statistics",
        method="median_mad_iqr",
        zone_count=zone_count,
        anomalies=anomalies,
        notice=(
            "Statistical outliers are review signals, not proof of fraud or "
            "verified irregularities. This unsupervised method is not a trained model."
        ),
    )


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "votesuraksha-ml",
        "inference_configured": bool(os.getenv("ML_SERVICE_TOKEN")),
        "method": "median_mad_iqr",
    }


@app.post("/v1/review", response_model=ReviewResponse)
def review_aggregates(
    request: ReviewRequest,
    x_ml_service_token: str | None = Header(default=None),
):
    expected_token = os.getenv("ML_SERVICE_TOKEN")
    if not expected_token:
        raise HTTPException(
            status_code=503,
            detail="ML service authentication is not configured.",
        )
    if not x_ml_service_token or not secrets.compare_digest(x_ml_service_token, expected_token):
        raise HTTPException(status_code=401, detail="Invalid service authorization.")

    return analyze_aggregates(request)
