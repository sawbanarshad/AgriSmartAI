from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_profitability_endpoint():
    res = client.post(
        "/profitability",
        json={
            "cropId": "wheat",
            "cropName": "Wheat",
            "farmArea": 2,
            "yieldPerUnitArea": 3500,
            "sellingPricePerKg": 24,
            "productionCostTotal": 70000,
            "otherExpenses": 10000,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["estimatedProductionKg"] == 7000
    assert body["estimatedRevenue"] == 168000
    assert body["estimatedNetReturn"] == 88000
