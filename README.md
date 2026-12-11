# Capstone2095 - SR University Smart Traffic & Route Recommendation System

An AI-powered, full-stack smart traffic and route optimization web application designed specifically for **SR University stakeholders** (faculty, research scholars, and staff) in Hanamkonda / Warangal, Telangana.

---

## 📌 System Architecture

```
                       +-----------------------------------+
                       |   SR University SRAAP Portal      |
                       | (Stakeholder SSO Authenticated)   |
                       +-----------------------------------+
                                         |
                                         v
         +---------------------------------------------------------------+
         | Single Page Frontend Dashboard (HTML5 / Bootstrap 5 / Leaflet)|
         +---------------------------------------------------------------+
                                         |
                                REST API | Requests
                                         v
         +---------------------------------------------------------------+
         |    Spring Boot Java REST Backend (Controllers & JPA Repo)    |
         +---------------------------------------------------------------+
                      |                                       |
                      v                                       v
         +------------------------+             +------------------------+
         |  PostgreSQL / H2 DB    |             | Python FastAPI Service |
         | (Stakeholders, Routes, |             | (Scikit-Learn / XGBoost|
         | Traffic, Predictions)  |             |  Inference Engine)     |
         +------------------------+             +------------------------+
```

---

## 🚀 Key Features

1. **Seamless SRAAP SSO Integration**: Direct access to stakeholder dashboard without requiring separate login prompts.
2. **Fixed Source Location**: Commute calculations default from **SR University Campus, Hanamkonda** (`17.9784° N, 79.5341° E`).
3. **Interactive Leaflet Map**: Multi-polyline route rendering, custom status color coding (Green: Low, Orange: Moderate, Red: Heavy/Critical), and live marker popups.
4. **Machine Learning Congestion Engine**: Predicts expected commute delays, traffic density %, safety score, and alerts based on time of day, day of week, weather, and live vehicle count.
5. **Real-time Traffic Shift Simulation**: Interactive trigger allowing users to test live congestion recalculations and route re-evaluations.
6. **Dual Database Architecture**: Zero-config H2 embedded database mode for instant out-of-the-box demonstration + PostgreSQL production `schema.sql`.

---

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+), Bootstrap 5, FontAwesome, Leaflet.js
- **Backend**: Java 17, Spring Boot 3.1, Spring Data JPA, Spring Web REST APIs
- **AI / Machine Learning**: Python 3.10+, FastAPI, Scikit-Learn, Random Forest / XGBoost, Pandas, NumPy
- **Database**: PostgreSQL / H2 Database

---

## 📋 REST API Documentation

| Endpoint | Method | Description |
|---|---|---|
| `/api/dashboard` | `GET` | Returns system status, active stakeholder SSO details, and monitored routes summary. |
| `/api/routes` | `GET` | Retrieves all registered SR University routes and distance metrics. |
| `/api/routes/recommend` | `POST` | Accepts destination, commute hour, and weather code. Returns AI-sorted route recommendations. |
| `/api/traffic/live` | `GET` | Returns live sensor traffic feeds across Warangal/Hanamkonda sectors. |
| `/api/traffic/history` | `GET` | Returns historical traffic logs. |
| `/api/predict/congestion` | `POST` | Interfaces with Python ML microservice for travel time & safety score inference. |
| `/api/notifications` | `GET` | Returns real-time route alerts and traffic warnings. |

---

## 🚦 How to Run the Application

### 1. Run Python ML Service
```bash
cd ml_service
pip install -r requirements.txt
python app.py
```
*Service will start at `http://localhost:5000`*

### 2. Run Spring Boot Backend & Frontend
```bash
cd backend
mvn spring-boot:run
```
*Application Dashboard will be live at `http://localhost:8080`*
*H2 Database Console available at `http://localhost:8080/h2-console`*

---

## 🎓 Capstone Project Credits
Developed for **SR University, Ananthasagar, Hanamkonda, Telangana 506371**.
Department of Computer Science & Engineering / AIML.
