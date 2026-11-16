import os
import pandas as pd
import numpy as np
import pickle
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error, r2_score
from generate_dataset import generate_traffic_data

def train_and_save_model():
    dataset_path = "sample_traffic_dataset.csv"
    if not os.path.exists(dataset_path):
        generate_traffic_data(1200)

    df = pd.read_csv(dataset_path)

    # Convert categorical weather to numeric
    weather_map = {"Clear": 0, "Rainy": 1, "Foggy": 2}
    df["weather_code"] = df["weather"].map(weather_map)

    features = [
        "route_id", "distance_km", "hour_of_day", "day_of_week",
        "is_weekend", "is_peak_hour", "vehicle_density", "weather_code"
    ]
    
    X = df[features]
    y_time = df["travel_time_min"]
    y_congestion = df["congestion_level"]

    X_train, X_test, y_train_time, y_test_time = train_test_split(X, y_time, test_size=0.2, random_state=42)
    _, _, y_train_cong, y_test_cong = train_test_split(X, y_congestion, test_size=0.2, random_state=42)

    # Train Travel Time Regressor
    model_time = RandomForestRegressor(n_estimators=100, random_state=42)
    model_time.fit(X_train, y_train_time)
    
    # Train Congestion Regressor
    model_cong = RandomForestRegressor(n_estimators=100, random_state=42)
    model_cong.fit(X_train, y_train_cong)

    y_pred_time = model_time.predict(X_test)
    rmse = np.sqrt(mean_squared_error(y_test_time, y_pred_time))
    r2 = r2_score(y_test_time, y_pred_time)

    print(f"[ML Model Trained] Travel Time RMSE: {rmse:.2f} mins, R2 Score: {r2:.3f}")

    # Save models
    with open("traffic_time_model.pkl", "wb") as f:
        pickle.dump(model_time, f)

    with open("traffic_cong_model.pkl", "wb") as f:
        pickle.dump(model_cong, f)

    print("Saved traffic_time_model.pkl and traffic_cong_model.pkl successfully!")

if __name__ == "__main__":
    train_and_save_model()
