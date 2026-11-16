import pandas as pd
import numpy as np
import random
from datetime import datetime

def generate_traffic_data(num_samples=2500):
    np.random.seed(42)
    random.seed(42)

    # Expanded Locations across Warangal Urban & Rural, Hanamkonda, Kazipet
    locations = [
        "SR University, Hanamkonda",
        "Hanamkonda Bus Station",
        "Kazipet Junction Railway Station",
        "Warangal Railway Station",
        "NIT Warangal Campus",
        "Kakatiya Medical College (KMC)",
        "Kakatiya University (KU) Campus",
        "Waddepally Lake & Colony",
        "Subedari Collectorate Circle",
        "Mulugu Road Junction",
        "Hunter Road (Kishanpura)",
        "Bhadrakali Temple Circle",
        "Warangal Fort Historic Zone",
        "MGM Hospital Circle",
        "Narsampet Road Highway",
        "Rampur Cross Road",
        "Gundla Singaram",
        "Hanamkonda Chowrastha"
    ]

    routes = [
        # SR University Origins
        {"id": 1, "source": "SR University, Hanamkonda", "destination": "Hanamkonda Bus Station", "name": "SRU -> Hanamkonda BS via Kazipet Highway", "distance": 12.5, "base_time": 22},
        {"id": 2, "source": "SR University, Hanamkonda", "destination": "Hanamkonda Bus Station", "name": "SRU -> Hanamkonda BS via Outer Bypass", "distance": 15.2, "base_time": 20},
        {"id": 3, "source": "SR University, Hanamkonda", "destination": "Kazipet Junction Railway Station", "name": "SRU -> Kazipet Junction via NIT Link Road", "distance": 8.4, "base_time": 14},
        {"id": 4, "source": "SR University, Hanamkonda", "destination": "Warangal Railway Station", "name": "SRU -> Warangal Station via Collectorate", "distance": 16.8, "base_time": 30},
        {"id": 5, "source": "SR University, Hanamkonda", "destination": "NIT Warangal Campus", "name": "SRU -> NIT Campus Direct Corridor", "distance": 7.8, "base_time": 12},
        {"id": 6, "source": "SR University, Hanamkonda", "destination": "Kakatiya Medical College (KMC)", "name": "SRU -> KMC via Mulugu Road", "distance": 14.1, "base_time": 25},
        {"id": 7, "source": "SR University, Hanamkonda", "destination": "Waddepally Lake & Colony", "name": "SRU -> Waddepally via University Circle", "distance": 10.1, "base_time": 17},
        {"id": 8, "source": "SR University, Hanamkonda", "destination": "Bhadrakali Temple Circle", "name": "SRU -> Bhadrakali via Subedari", "distance": 13.6, "base_time": 24},

        # Kazipet Origins
        {"id": 9, "source": "Kazipet Junction Railway Station", "destination": "Hanamkonda Bus Station", "name": "Kazipet -> Hanamkonda BS via Public Garden", "distance": 6.2, "base_time": 12},
        {"id": 10, "source": "Kazipet Junction Railway Station", "destination": "Warangal Railway Station", "name": "Kazipet -> Warangal Station via Main Corridor", "distance": 11.5, "base_time": 22},
        {"id": 11, "source": "Kazipet Junction Railway Station", "destination": "Kakatiya University (KU) Campus", "name": "Kazipet -> KU Campus via Waddepally", "distance": 7.9, "base_time": 15},

        # Hanamkonda Origins
        {"id": 12, "source": "Hanamkonda Bus Station", "destination": "Warangal Railway Station", "name": "Hanamkonda BS -> Warangal Station via MGM Hospital", "distance": 6.8, "base_time": 15},
        {"id": 13, "source": "Hanamkonda Bus Station", "destination": "Mulugu Road Junction", "name": "Hanamkonda BS -> Mulugu Road Circle", "distance": 4.5, "base_time": 10},
        {"id": 14, "source": "Hanamkonda Bus Station", "destination": "Warangal Fort Historic Zone", "name": "Hanamkonda BS -> Warangal Fort via JP Nerva", "distance": 9.3, "base_time": 20},

        # NIT & Medical Colleges Connections
        {"id": 15, "source": "NIT Warangal Campus", "destination": "Kakatiya Medical College (KMC)", "name": "NIT Campus -> KMC Medical Center", "distance": 5.2, "base_time": 10},
        {"id": 16, "source": "NIT Warangal Campus", "destination": "Hunter Road (Kishanpura)", "name": "NIT Campus -> Hunter Road Commercial", "distance": 4.1, "base_time": 8},

        # Subedari & City Center Crosses
        {"id": 17, "source": "Subedari Collectorate Circle", "destination": "MGM Hospital Circle", "name": "Subedari -> MGM Hospital Emergency Route", "distance": 5.4, "base_time": 11},
        {"id": 18, "source": "Subedari Collectorate Circle", "destination": "Warangal Railway Station", "name": "Subedari -> Warangal Station Direct", "distance": 7.2, "base_time": 14},

        # Outer Highways & Extensions
        {"id": 19, "source": "Mulugu Road Junction", "destination": "Narsampet Road Highway", "name": "Mulugu Road -> Narsampet Highway Link", "distance": 11.2, "base_time": 18},
        {"id": 20, "source": "Rampur Cross Road", "destination": "SR University, Hanamkonda", "name": "Rampur -> SR University North Entrance", "distance": 5.5, "base_time": 9}
    ]

    weather_options = ["Clear", "Rainy", "Foggy"]
    day_options = [0, 1, 2, 3, 4, 5, 6] # 0 = Monday, 6 = Sunday

    data = []

    for i in range(num_samples):
        route = random.choice(routes)
        hour = random.randint(0, 23) # All 24 hours of the day
        day_of_week = random.choice(day_options)
        is_weekend = 1 if day_of_week in [5, 6] else 0
        weather = random.choice(weather_options)
        
        # Peak hours: 8-11 AM and 4-9 PM
        is_peak = 1 if ((8 <= hour <= 11) or (16 <= hour <= 21)) and not is_weekend else 0
        
        vehicle_density = np.random.randint(80, 350)
        if is_peak:
            vehicle_density += np.random.randint(250, 550)
        if weather == "Rainy":
            vehicle_density += np.random.randint(60, 180)
            
        congestion = min(100, int((vehicle_density / 900.0) * 100))
        
        delay = (congestion / 100.0) * route["base_time"] * 1.3
        if weather == "Rainy":
            delay += 5.0
        elif weather == "Foggy":
            delay += 3.0
            
        actual_time = round(route["base_time"] + delay, 1)

        data.append({
            "route_id": route["id"],
            "source": route["source"],
            "destination": route["destination"],
            "route_name": route["name"],
            "distance_km": route["distance"],
            "hour_of_day": hour,
            "day_of_week": day_of_week,
            "is_weekend": is_weekend,
            "is_peak_hour": is_peak,
            "vehicle_density": vehicle_density,
            "weather": weather,
            "congestion_level": congestion,
            "travel_time_min": actual_time
        })

    df = pd.DataFrame(data)
    df.to_csv("sample_traffic_dataset.csv", index=False)
    print(f"Generated {num_samples} expanded traffic records for all Warangal & SRU locations in sample_traffic_dataset.csv")

if __name__ == "__main__":
    generate_traffic_data()
