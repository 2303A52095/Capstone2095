-- ====================================================================
-- SR University Smart Traffic & Route Recommendation Platform
-- PostgreSQL Production DDL Database Schema & Initial Data Script
-- Location: SR University, Ananthasagar, Hanamkonda, Telangana 506371
-- ====================================================================

-- 1. Users Table (SR University Faculty, Staff, and Students)
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    employee_id VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    department VARCHAR(100),
    role VARCHAR(50),
    email VARCHAR(100) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Recent Searches Table (India-wide Location Search History)
CREATE TABLE IF NOT EXISTS recent_searches (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    place_name VARCHAR(255) NOT NULL,
    place_id VARCHAR(255),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    searched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Saved Places Table (Home, Hostel, Department, Office, Favorites)
CREATE TABLE IF NOT EXISTS saved_places (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    place_id VARCHAR(255),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    address TEXT
);

-- 4. Route History Table
CREATE TABLE IF NOT EXISTS route_history (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    source TEXT NOT NULL,
    destination TEXT NOT NULL,
    distance DOUBLE PRECISION,
    duration DOUBLE PRECISION,
    traffic_duration DOUBLE PRECISION,
    recommended BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Traffic Predictions Table (AI Inference Logs)
CREATE TABLE IF NOT EXISTS predictions (
    id BIGSERIAL PRIMARY KEY,
    route_identifier VARCHAR(150),
    predicted_travel_time DOUBLE PRECISION NOT NULL,
    congestion_level VARCHAR(50),
    confidence DOUBLE PRECISION,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. User Preferences Table
CREATE TABLE IF NOT EXISTS user_preferences (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    avoid_tolls BOOLEAN DEFAULT FALSE,
    avoid_highways BOOLEAN DEFAULT FALSE,
    preferred_route_type VARCHAR(50) DEFAULT 'FASTEST',
    preferred_destination VARCHAR(150),
    preferred_travel_time INT DEFAULT 17
);

-- 7. Live & Historical Traffic Feeds Table
CREATE TABLE IF NOT EXISTS traffic_history (
    id BIGSERIAL PRIMARY KEY,
    route_identifier VARCHAR(150) NOT NULL,
    traffic_level VARCHAR(50) NOT NULL,
    average_speed DOUBLE PRECISION,
    travel_time DOUBLE PRECISION,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ====================================================================
-- Initial Data Seeding
-- ====================================================================

INSERT INTO users (employee_id, name, department, role, email) VALUES
('SRU-FAC-101', 'Dr. K. Ramakrishna', 'Computer Science & Engineering', 'Professor', 'ramakrishna.k@sru.edu.in'),
('SRU-FAC-204', 'Dr. S. Anitha', 'AIML & Data Science', 'Associate Professor', 'anitha.s@sru.edu.in'),
('SRU-STU-501', 'V. Sai Tharun', 'Computer Science & Engineering', 'Student Scholar', 'saitharun.v@sru.edu.in')
ON CONFLICT (employee_id) DO NOTHING;

INSERT INTO user_preferences (user_id, avoid_tolls, avoid_highways, preferred_route_type, preferred_destination, preferred_travel_time) VALUES
(1, FALSE, FALSE, 'FASTEST', 'Hanamkonda Bus Station', 17)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO saved_places (user_id, name, address, latitude, longitude) VALUES
(1, 'Office / Department', 'CSE Block, SR University Campus, Ananthasagar, Hanamkonda', 18.090293, 79.469111),
(1, 'Residence / Home', 'Subedari, Hanamkonda, Telangana', 18.008108, 79.567560)
ON CONFLICT DO NOTHING;

INSERT INTO recent_searches (user_id, place_name, searched_at) VALUES
(1, 'Hanamkonda Bus Station, Telangana', CURRENT_TIMESTAMP - INTERVAL '1 HOUR'),
(1, 'Kazipet Junction Railway Station', CURRENT_TIMESTAMP - INTERVAL '2 HOUR'),
(1, 'Hyderabad Airport (RGIA)', CURRENT_TIMESTAMP - INTERVAL '1 DAY')
ON CONFLICT DO NOTHING;
