import json
import urllib.request

def test_route(origin, dest, lat1, lng1, lat2, lng2):
    payload = {
        "origin": origin,
        "originLat": lat1,
        "originLng": lng1,
        "destination": dest,
        "destinationLat": lat2,
        "destinationLng": lng2,
        "travelMode": "DRIVE"
    }
    req = urllib.request.Request(
        "http://localhost:8081/api/routes/calculate",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as resp:
        routes = json.loads(resp.read().decode("utf-8"))
        print(f"\n==========================================")
        print(f"TRIP: {origin} -> {dest}")
        print(f"Route count: {len(routes)}")
        for idx, r in enumerate(routes):
            pts = json.loads(r.get("waypointsJson", "[]"))
            print(f"  Route {idx}: {r.get('routeName')} | {r.get('distanceKm')} km | {r.get('estimatedTimeMins')} min | Points: {len(pts)}")
            # Check if points form a real road with > 20 points
            if len(pts) <= 6:
                print(f"    WARNING: Suspiciously low points count: {len(pts)}")
            else:
                print(f"    SUCCESS: Dense road coordinates ({len(pts)} points)")

if __name__ == "__main__":
    # Test 1: SR University -> Hanamkonda
    test_route("SR University", "Hanamkonda Bus Station", 18.090293, 79.469111, 18.002996, 79.566999)
    # Test 2: SR University -> Kazipet Railway Stadium
    test_route("SR University", "Kazipet Railway Stadium", 18.090293, 79.469111, 17.981880, 79.522240)
    # Test 3: SR University -> Warangal Fort
    test_route("SR University", "Warangal Fort", 18.090293, 79.469111, 17.954700, 79.616300)
    # Test 4: SR University -> Bhadrakali Temple
    test_route("SR University", "Bhadrakali Temple", 18.090293, 79.469111, 17.994400, 79.574600)
    # Test 5: SR University -> Ramappa Temple
    test_route("SR University", "Ramappa Temple", 18.090293, 79.469111, 18.259200, 79.943100)
    # Test 6: String-only destination fallback (no lat/lng passed)
    test_route("SR University", "Warangal Fort", 18.090293, 79.469111, None, None)
