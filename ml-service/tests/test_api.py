import os
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app


TOKEN = "test-only-service-token"
CLIENT = TestClient(app)


def zone(zone_id: str, addition_rate: float = 1, deletion_rate: float = 1):
    return {
        "state_ut": "Synthetic State",
        "zone_id": zone_id,
        "zone_name": f"Synthetic Zone {zone_id}",
        "previousCount": 100,
        "newCount": 100,
        "additions": 1,
        "deletions": 1,
        "retained": 99,
        "additionRate": addition_rate,
        "deletionRate": deletion_rate,
    }


def payload(zones):
    return {"sessionId": "synthetic-session", "zoneStats": zones}


class ReviewApiTests(unittest.TestCase):
    def test_health_endpoint_reports_service_without_exposing_token(self):
        with patch.dict(os.environ, {"ML_SERVICE_TOKEN": TOKEN}):
            response = CLIENT.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["inference_configured"])
        self.assertNotIn(TOKEN, response.text)

    def test_review_flags_a_synthetic_zone_rate_outlier(self):
        zones = [
            zone("Z-1", addition_rate=1),
            zone("Z-2", addition_rate=1),
            zone("Z-3", addition_rate=1),
            zone("Z-4", addition_rate=20),
        ]
        with patch.dict(os.environ, {"ML_SERVICE_TOKEN": TOKEN}):
            response = CLIENT.post(
                "/v1/review",
                json=payload(zones),
                headers={"X-ML-Service-Token": TOKEN},
            )

        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertEqual(result["status"], "completed")
        self.assertEqual(result["model"], "unsupervised_aggregate_statistics")
        self.assertEqual(len(result["anomalies"]), 1)
        self.assertEqual(result["anomalies"][0]["zone_id"], "Z-4")
        self.assertEqual(result["anomalies"][0]["metric"], "additionRate")
        self.assertIn("not proof", result["notice"])

    def test_review_reports_insufficient_zone_data_without_fabricated_findings(self):
        with patch.dict(os.environ, {"ML_SERVICE_TOKEN": TOKEN}):
            response = CLIENT.post(
                "/v1/review",
                json=payload([zone("Z-1"), zone("Z-2"), zone("Z-3")]),
                headers={"X-ML-Service-Token": TOKEN},
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "insufficient_data")
        self.assertEqual(response.json()["anomalies"], [])

    def test_review_rejects_invalid_rates_and_individual_record_fields(self):
        invalid_rate = [zone("Z-1", addition_rate=-1)]
        invalid_rate.extend(zone(f"Z-{index}") for index in range(2, 5))
        with patch.dict(os.environ, {"ML_SERVICE_TOKEN": TOKEN}):
            rate_response = CLIENT.post(
                "/v1/review",
                json=payload(invalid_rate),
                headers={"X-ML-Service-Token": TOKEN},
            )
            personal_data_response = CLIENT.post(
                "/v1/review",
                json=payload([{**zone(f"Z-{index}"), "record_id": "not-accepted"} for index in range(1, 5)]),
                headers={"X-ML-Service-Token": TOKEN},
            )

        self.assertEqual(rate_response.status_code, 422)
        self.assertEqual(personal_data_response.status_code, 422)

    def test_review_requires_service_authentication_and_configuration(self):
        body = payload([zone(f"Z-{index}") for index in range(1, 5)])
        with patch.dict(os.environ, {"ML_SERVICE_TOKEN": TOKEN}):
            unauthorized = CLIENT.post("/v1/review", json=body)
        self.assertEqual(unauthorized.status_code, 401)

        with patch.dict(os.environ, {"ML_SERVICE_TOKEN": ""}):
            unavailable = CLIENT.post(
                "/v1/review",
                json=body,
                headers={"X-ML-Service-Token": TOKEN},
            )
        self.assertEqual(unavailable.status_code, 503)


if __name__ == "__main__":
    unittest.main()
