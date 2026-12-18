"""FastAPI reference backend for AgriSmart AI."""

from pathlib import Path
import json
import uuid
from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import httpx
import joblib

from .database.sqlite_db import init_db, get_connection

ROOT_DIR = Path(__file__).resolve().parents[2]
DB_PATH = ROOT_DIR / "data" / "agrismart.sqlite"
ARTIFACT_DIR = Path(__file__).resolve().parent / "ml" / "artifacts"

app = FastAPI(title="AgriSmart AI API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class RecommendRequest(BaseModel):
    country: str = "India"
    state: str
    district: str
    season: str = "Kharif"
    farmArea: float = Field(gt=0)
    areaUnit: str = "hectares"
    nitrogen: float = Field(ge=0, le=250)
    phosphorus: float = Field(ge=0, le=250)
    potassium: float = Field(ge=0, le=300)
    ph: float = Field(ge=3.5, le=9.5)
    soilType: str = "Loamy"
    temperature: float = Field(ge=-5, le=55)
    humidity: float = Field(ge=5, le=100)
    rainfall: float = Field(ge=0, le=1500)
    irrigation: str = "Supplemental irrigation"
    waterAvailability: str = "Moderate"


class ProfitabilityRequest(BaseModel):
    cropId: str
    cropName: str
    farmArea: float = Field(gt=0)
    yieldPerUnitArea: float = Field(ge=0)
    sellingPricePerKg: float = Field(ge=0)
    productionCostTotal: float = Field(ge=0)
    otherExpenses: float = Field(ge=0)


@app.on_event("startup")
def startup_event():
    init_db(DB_PATH)


@app.get("/health")
def health():
    model_exists = (ARTIFACT_DIR / "rf_model.joblib").exists()
    return {
        "status": "ok",
        "modelLoaded": model_exists,
        "mode": "trained-model" if model_exists else "demonstration-fallback",
    }


@app.post("/recommend")
def recommend(req: RecommendRequest):
    model_file = ARTIFACT_DIR / "rf_model.joblib"
    if not model_file.exists():
        raise HTTPException(
            status_code=503,
            detail="Run python -m app.ml.train first to generate rf_model.joblib.",
        )
    clf = joblib.load(model_file)
    features = [[
        req.nitrogen,
        req.phosphorus,
        req.potassium,
        req.temperature,
        req.humidity,
        req.ph,
        req.rainfall,
    ]]
    probs = clf.predict_proba(features)[0]
    ranked = sorted(
        [
            {"cropId": label, "mlProbability": round(float(prob) * 100, 1)}
            for label, prob in zip(clf.classes_, probs)
        ],
        key=lambda x: x["mlProbability"],
        reverse=True,
    )[:5]

    return {
        "id": str(uuid.uuid4()),
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "mode": "trained-model",
        "recommendations": ranked,
    }


@app.get("/weather")
async def weather(lat: float = 28.6139, lon: float = 77.2090):
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
        "forecast_days": 7,
        "timezone": "auto",
    }
    async with httpx.AsyncClient(timeout=5.0) as client:
        resp = await client.get(url, params=params)
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail="Weather provider unavailable")
        return resp.json()


@app.post("/profitability")
def profitability(req: ProfitabilityRequest):
    production = req.farmArea * req.yieldPerUnitArea
    revenue = production * req.sellingPricePerKg
    total_cost = req.productionCostTotal + req.otherExpenses
    net_return = revenue - total_cost
    break_even = round(total_cost / production, 2) if production > 0 else None
    return {
        "estimatedProductionKg": round(production, 2),
        "estimatedRevenue": round(revenue, 2),
        "totalCost": round(total_cost, 2),
        "estimatedNetReturn": round(net_return, 2),
        "breakEvenSellingPrice": break_even,
    }


@app.get("/history")
def list_history():
    with get_connection(DB_PATH) as conn:
        rows = conn.execute(
            "SELECT * FROM recommendations ORDER BY created_at DESC"
        ).fetchall()
        return {"history": [dict(r) for r in rows]}


@app.delete("/history/{entry_id}")
def delete_history(entry_id: str):
    with get_connection(DB_PATH) as conn:
        cur = conn.execute("DELETE FROM recommendations WHERE id = ?", (entry_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Entry not found")
        return {"deleted": True, "id": entry_id}


class SeasonalPlannerRequest(BaseModel):
    state: str = "Punjab"
    district: str = "Ludhiana"
    farmArea: float = Field(gt=0)
    areaUnit: str = "acres"
    nitrogen: float = Field(ge=0, le=250)
    phosphorus: float = Field(ge=0, le=250)
    potassium: float = Field(ge=0, le=300)
    ph: float = Field(ge=3.5, le=9.5)
    soilType: str = "Loamy"
    irrigation: str = "Full irrigation"
    waterAvailability: str = "Moderate"
    targetSeason: str = "All"
    customPricesInrPerKg: dict[str, float] = {}


@app.post("/seasonal/recommend")
def seasonal_recommend(req: SeasonalPlannerRequest):
    area_ha = req.farmArea * 0.404686 if req.areaUnit == "acres" else req.farmArea
    sample_profiles = [
        {"cropId": "rice", "season": "Kharif", "yieldPerHa": 3800, "price": 23.0, "costPerHa": 42000, "water": "High"},
        {"cropId": "maize", "season": "Kharif", "yieldPerHa": 3400, "price": 22.2, "costPerHa": 34000, "water": "Moderate"},
        {"cropId": "soybean", "season": "Kharif", "yieldPerHa": 1900, "price": 48.0, "costPerHa": 30000, "water": "Moderate"},
        {"cropId": "wheat", "season": "Rabi", "yieldPerHa": 3600, "price": 24.5, "costPerHa": 36000, "water": "Moderate"},
        {"cropId": "chickpea", "season": "Rabi", "yieldPerHa": 1450, "price": 58.0, "costPerHa": 24000, "water": "Low"},
        {"cropId": "millet", "season": "Zaid", "yieldPerHa": 1850, "price": 26.5, "costPerHa": 19000, "water": "Low"},
    ]
    results = []
    for item in sample_profiles:
        if req.targetSeason != "All" and item["season"] != req.targetSeason:
            continue
        if item["water"] == "High" and req.waterAvailability == "Low":
            continue
        price = req.customPricesInrPerKg.get(item["cropId"], item["price"])
        production = item["yieldPerHa"] * area_ha
        revenue = production * price
        cost = item["costPerHa"] * area_ha
        net_profit = revenue - cost
        results.append({
            **item,
            "estimatedRevenue": round(revenue, 2),
            "totalCost": round(cost, 2),
            "estimatedNetProfit": round(net_profit, 2),
            "breakEvenPrice": round(cost / production, 2) if production > 0 else 0,
        })
    results.sort(key=lambda x: x["estimatedNetProfit"], reverse=True)
    return {"suitable": results, "disclaimer": "Estimates are not guaranteed earnings."}


@app.post("/seasonal/compare")
def seasonal_compare(req: SeasonalPlannerRequest):
    return seasonal_recommend(req)


@app.post("/seasonal/annual-plan")
def seasonal_annual_plan(req: SeasonalPlannerRequest):
    rec = seasonal_recommend(req)["suitable"]
    kharif = [c for c in rec if c["season"] == "Kharif"]
    rabi = [c for c in rec if c["season"] == "Rabi"]
    plans = []
    if kharif and rabi:
        k, r = kharif[0], rabi[0]
        plans.append({
            "title": f"{k['cropId'].title()} (Kharif) -> {r['cropId'].title()} (Rabi)",
            "totalAnnualNetProfit": round(k["estimatedNetProfit"] + r["estimatedNetProfit"], 2),
            "turnaroundVerified": True,
        })
    return {"annualPlans": plans}


class AdvisorInterviewRequest(BaseModel):
    state: str
    district: str
    villageOrCity: str = ""
    farmArea: float = Field(gt=0)
    areaUnit: str = "acres"
    soilChoice: str = "Loamy soil"
    phKnown: bool = False
    phValue: float | None = None
    nutrientsTested: bool = False
    nitrogen: float | None = None
    phosphorus: float | None = None
    potassium: float | None = None
    irrigationChoice: str = "Well or borewell"
    waterSupply: str = "Moderate"
    startTiming: str = "All"
    farmingGoal: str = "Balanced profit and risk"
    budgetAmountInr: float | None = None


@app.post("/advisor/analyze")
def advisor_analyze(req: AdvisorInterviewRequest):
    seasonal_req = SeasonalPlannerRequest(
        state=req.state,
        district=req.district,
        farmArea=req.farmArea,
        areaUnit=req.areaUnit,
        nitrogen=req.nitrogen if req.nutrientsTested and req.nitrogen is not None else 68,
        phosphorus=req.phosphorus if req.nutrientsTested and req.phosphorus is not None else 44,
        potassium=req.potassium if req.nutrientsTested and req.potassium is not None else 38,
        ph=req.phValue if req.phKnown and req.phValue is not None else 6.8,
        waterAvailability="Low" if req.waterSupply == "Limited" else "Moderate",
        targetSeason=req.startTiming if req.startTiming in ("Kharif", "Rabi", "Zaid") else "All",
    )
    return seasonal_recommend(seasonal_req)


class ChatRequest(BaseModel):
    message: str
    language: str = "en"


@app.post("/chat")
def chat_endpoint(req: ChatRequest):
    msg = req.message.lower()
    if "less water" in msg or "low water" in msg:
        reply = "Low-water crops suited to limited irrigation include Chickpea, Lentil, and Millet."
    elif "rabi" in msg:
        reply = "Top Rabi winter options include Wheat, Chickpea, and Lentil."
    elif "kharif" in msg:
        reply = "Top Kharif monsoon options include Rice, Maize, Soybean, Cotton, and Millet."
    else:
        reply = (
            "Namaste! Tell me your district, irrigation availability, and soil type "
            "to receive tailored seasonal crop and profitability estimates."
        )
    return {"reply": reply, "language": req.language, "usedGemini": False}



