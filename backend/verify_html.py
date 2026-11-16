import urllib.request

html = urllib.request.urlopen("http://localhost:8080").read().decode("utf-8")
print("1. Dashboard in HTML:", "1. Dashboard" in html)
print("2. Route Planner in HTML:", "2. Route Planner" in html)
print("Dashboard Pane Active:", 'id="dashboard-pane"' in html and 'tab-pane fade show active' in html)
print("Hamburger Menu Button:", 'data-bs-target="#sruMainMenuDrawer"' in html)
print("Drawer 1. Dashboard:", "🏠 1. Dashboard" in html)
print("Drawer 2. Route Planner:", "🗺 2. Route Planner" in html)
