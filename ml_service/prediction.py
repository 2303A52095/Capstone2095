import numpy as np

def predict_route_traffic(distance: float, hour: int, day_of_week: int, historical_time: float, traffic_level: str = "MODERATE"):
    is_peak = 1 if (7 <= hour <= 9 or 17 <= hour <= 19) else 0
    is_weekend = 1 if day_of_week >= 5 else 0

    speed_multiplier = 1.0
    if traffic_level == "HIGH" or traffic_level == "HEAVY":
        speed_multiplier = 1.45
    elif traffic_level == "CRITICAL":
        speed_multiplier = 1.85
    elif traffic_level == "LOW":
        speed_multiplier = 0.88

    if is_peak:
        speed_multiplier *= 1.2

    base_time = historical_time if historical_time > 0 else (distance / 40.0) * 60.0
    predicted_time = round(base_time * speed_multiplier, 1)

    congestion = "LOW"
    if speed_multiplier > 1.6:
        congestion = "CRITICAL"
    elif speed_multiplier > 1.3:
        congestion = "HIGH"
    elif speed_multiplier > 1.05:
        congestion = "MODERATE"

    confidence = round(0.85 + (0.05 if not is_peak else 0.03), 2)

    return {
        "predictedTravelTime": predicted_time,
        "congestionLevel": congestion,
        "trafficLevel": congestion,
        "confidence": confidence
    }
