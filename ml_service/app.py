import os
import pickle
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from prediction import predict_route_traffic

app = FastAPI(
    title="SR University Smart Route AI Prediction Service",
    description="Microservice providing machine learning traffic congestion & travel time inference for SR University stakeholders.",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Blueprint Section 21 POST /predict Request/Response Schemas
class PredictApiRequest(BaseModel):
    distance: float
    hour: int
    dayOfWeek: int
    historicalTravelTime: float
    trafficLevel: Optional[str] = "MODERATE"

class PredictApiResponse(BaseModel):
    predictedTravelTime: float
    congestionLevel: str
    trafficLevel: Optional[str] = "MODERATE"
    confidence: float

# Legacy Route Predict Request/Response Schemas
class PredictRequest(BaseModel):
    routeId: int
    distanceKm: float
    hourOfDay: int
    dayOfWeek: int
    isWeekend: int
    isPeakHour: int
    vehicleDensity: int
    weatherCode: Optional[int] = 0 # 0=Clear, 1=Rainy, 2=Foggy

class PredictResponse(BaseModel):
    routeId: int
    predictedTravelTimeMinutes: float
    predictedCongestionLevel: float
    congestionCategory: str
    confidenceScore: float
    safetyScore: float
    recommendationAlert: str

MODEL_TIME = None
MODEL_CONG = None

def load_models():
    global MODEL_TIME, MODEL_CONG
    time_path = "traffic_time_model.pkl"
    cong_path = "traffic_cong_model.pkl"
    
    if os.path.exists(time_path) and os.path.exists(cong_path):
        try:
            with open(time_path, "rb") as f:
                MODEL_TIME = pickle.load(f)
            with open(cong_path, "rb") as f:
                MODEL_CONG = pickle.load(f)
        except Exception:
            pass

@app.on_event("startup")
def startup_event():
    load_models()

@app.get("/")
def root():
    return {
        "service": "SR University Smart Route AI Prediction Engine",
        "status": "ONLINE",
        "version": "2.0.0"
    }

# Blueprint Endpoint: POST /predict
@app.post("/predict", response_model=PredictApiResponse)
def predict(req: PredictApiRequest):
    res = predict_route_traffic(
        distance=req.distance,
        hour=req.hour,
        day_of_week=req.dayOfWeek,
        historical_time=req.historicalTravelTime,
        traffic_level=req.trafficLevel or "MODERATE"
    )
    return PredictApiResponse(**res)

# Legacy Endpoint: POST /api/predict/congestion
@app.post("/api/predict/congestion", response_model=PredictResponse)
def predict_congestion(req: PredictRequest):
    features = np.array([[
        req.routeId,
        req.distanceKm,
        req.hourOfDay,
        req.dayOfWeek,
        req.isWeekend,
        req.isPeakHour,
        req.vehicleDensity,
        req.weatherCode
    ]])
    
    try:
        if MODEL_TIME is not None and MODEL_CONG is not None:
            pred_time = float(MODEL_TIME.predict(features)[0])
            pred_cong = float(MODEL_CONG.predict(features)[0])
        else:
            pred_time = (req.distanceKm / 35.0) * 60.0
            pred_cong = 45.0

        pred_cong = max(0.0, min(100.0, pred_cong))
        pred_time = round(max(5.0, pred_time), 1)
        
        if pred_cong < 30:
            category = "LOW"
            safety = 95.0
            alert = "Smooth traffic flow. Recommended route."
        elif pred_cong < 65:
            category = "MODERATE"
            safety = 85.0
            alert = "Moderate traffic congestion expected. Standard speed."
        elif pred_cong < 85:
            category = "HEAVY"
            safety = 72.0
            alert = "Heavy traffic congestion detected. Consider alternate route."
        else:
            category = "CRITICAL"
            safety = 58.0
            alert = "Severe gridlock alert. High delay expected!"

        return PredictResponse(
            routeId=req.routeId,
            predictedTravelTimeMinutes=pred_time,
            predictedCongestionLevel=round(pred_cong, 1),
            congestionCategory=category,
            confidenceScore=94.5,
            safetyScore=safety,
            recommendationAlert=alert
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction Error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=5000, reload=True)
