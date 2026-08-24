import csv
import random
import datetime
from pathlib import Path

def generate_logs(output_path: str = "data/sample_logs.csv", total_records: int = 7500):
    random.seed(42)  # Deterministic seed for reproducible evaluation
    
    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    
    start_time = datetime.datetime(2026, 8, 20, 8, 0, 0)
    current_time = start_time
    
    # Normal distribution pools
    regular_ips = [
        f"192.168.1.{i}" for i in range(10, 60)
    ] + [
        f"10.0.{s}.{i}" for s in range(1, 4) for i in range(10, 30)
    ]
    
    regular_endpoints = [
        ("/api/users", "GET", 200, "INFO", (40, 130), "Fetch user profile"),
        ("/api/products", "GET", 200, "INFO", (50, 160), "Product catalog query"),
        ("/api/products/search", "GET", 200, "INFO", (90, 240), "Product keyword search"),
        ("/api/orders", "GET", 200, "INFO", (80, 210), "List user orders"),
        ("/api/orders", "POST", 201, "INFO", (120, 280), "Create new order"),
        ("/api/cart", "GET", 200, "INFO", (30, 90), "Get shopping cart"),
        ("/api/cart/items", "POST", 200, "INFO", (60, 140), "Add item to cart"),
        ("/api/auth/session", "GET", 200, "INFO", (25, 75), "Validate session token"),
        ("/api/notifications", "GET", 200, "INFO", (40, 110), "Fetch user notifications"),
    ]
    
    logs = []
    
    # Pre-plan anomaly windows and clusters
    # 1. Traffic Spike / Bot Abuse: IP 198.51.100.42 (indices ~ 1200-1450)
    # 2. Latency & Timeout Crisis: /api/payment (indices ~ 2500-2650)
    # 3. HTTP 5xx Outage Cascade: /api/inventory (indices ~ 4000-4150)
    # 4. Recon / Admin Endpoint Probe: IP 203.0.113.88 (indices ~ 5200-5300)
    # 5. Brute Force Auth Attack: IP 192.0.2.77 (indices ~ 6200-6350)
    # 6. Extreme Outliers: scattered throughout
    
    for i in range(total_records):
        # Increment timestamp naturally (0.5 to 4 seconds between regular logs)
        step_seconds = random.uniform(0.5, 3.5)
        current_time += datetime.timedelta(seconds=step_seconds)
        formatted_ts = current_time.strftime("%Y-%m-%d %H:%M:%S")
        
        # Check if in Anomaly Cluster 1: Traffic Spike / Bot Abuse
        if 1200 <= i < 1450 and random.random() < 0.85:
            current_time += datetime.timedelta(milliseconds=random.randint(10, 80))  # Rapid fire
            logs.append({
                "timestamp": current_time.strftime("%Y-%m-%d %H:%M:%S"),
                "source_ip": "198.51.100.42",
                "event_type": "API_REQUEST",
                "endpoint": random.choice(["/api/products", "/api/products/search", "/api/users"]),
                "method": "GET",
                "status_code": 200 if random.random() > 0.15 else 429,
                "severity": "WARN" if random.random() > 0.7 else "INFO",
                "response_time_ms": round(random.uniform(180, 480), 2),
                "message": "High-frequency automated scraper query"
            })
            continue

        # Check if in Anomaly Cluster 2: Latency & Timeout Crisis
        if 2500 <= i < 2650 and random.random() < 0.80:
            status = random.choice([500, 502, 504, 200])
            sev = "CRITICAL" if status in [502, 504] else "ERROR" if status == 500 else "WARN"
            resp_ms = round(random.uniform(4200, 11800), 2)
            logs.append({
                "timestamp": formatted_ts,
                "source_ip": random.choice(regular_ips[:15]),
                "event_type": "PAYMENT_TRANSACTION",
                "endpoint": "/api/payment/checkout",
                "method": "POST",
                "status_code": status,
                "severity": sev,
                "response_time_ms": resp_ms,
                "message": f"Payment gateway request timed out or responded with upstream error ({status})"
            })
            continue

        # Check if in Anomaly Cluster 3: 5xx Outage Cascade
        if 4000 <= i < 4150 and random.random() < 0.80:
            logs.append({
                "timestamp": formatted_ts,
                "source_ip": random.choice(regular_ips),
                "event_type": "DATABASE_ERROR",
                "endpoint": "/api/inventory/stock",
                "method": "GET",
                "status_code": random.choice([500, 503]),
                "severity": "CRITICAL",
                "response_time_ms": round(random.uniform(1200, 3800), 2),
                "message": "Connection pool exhausted: DB driver failed to acquire connection in time"
            })
            continue

        # Check if in Anomaly Cluster 4: Admin Endpoint Probe / Recon
        if 5200 <= i < 5300 and random.random() < 0.85:
            probe_endpoint = random.choice([
                "/admin/dashboard", "/internal/metrics", "/debug/pprof", 
                "/api/v1/secret-config", "/admin/db-backup", "/actuator/env"
            ])
            logs.append({
                "timestamp": formatted_ts,
                "source_ip": "203.0.113.88",
                "event_type": "SECURITY_PROBE",
                "endpoint": probe_endpoint,
                "method": random.choice(["GET", "POST"]),
                "status_code": random.choice([401, 403, 404]),
                "severity": "WARN",
                "response_time_ms": round(random.uniform(40, 160), 2),
                "message": f"Unauthorized access attempt to restricted endpoint {probe_endpoint}"
            })
            continue

        # Check if in Anomaly Cluster 5: Brute Force Authentication
        if 6200 <= i < 6350 and random.random() < 0.85:
            current_time += datetime.timedelta(milliseconds=random.randint(40, 150))
            logs.append({
                "timestamp": current_time.strftime("%Y-%m-%d %H:%M:%S"),
                "source_ip": "192.0.2.77",
                "event_type": "AUTH_FAILURE",
                "endpoint": "/api/auth/login",
                "method": "POST",
                "status_code": 401,
                "severity": "WARN",
                "response_time_ms": round(random.uniform(90, 180), 2),
                "message": "Authentication failed: invalid credentials provided"
            })
            continue

        # Check if single extreme outlier
        if random.random() < 0.003:
            logs.append({
                "timestamp": formatted_ts,
                "source_ip": random.choice(regular_ips),
                "event_type": "SYSTEM_OUTLIER",
                "endpoint": "/api/reports/export",
                "method": "GET",
                "status_code": 599,
                "severity": "CRITICAL",
                "response_time_ms": round(random.uniform(28000, 52000), 2),
                "message": "Heavy report query worker crashed with out-of-memory exception"
            })
            continue

        # Normal logs (92-94% of dataset)
        ep, method, status, sev, (min_rt, max_rt), msg = random.choice(regular_endpoints)
        
        # Occasional minor normal noise (e.g. natural 404s or client 400s)
        if random.random() < 0.025:
            status = 404
            sev = "INFO"
            msg = "Resource not found"
        elif random.random() < 0.01:
            status = 400
            sev = "WARN"
            msg = "Bad request: missing query parameter"

        logs.append({
            "timestamp": formatted_ts,
            "source_ip": random.choice(regular_ips),
            "event_type": "API_REQUEST",
            "endpoint": ep,
            "method": method,
            "status_code": status,
            "severity": sev,
            "response_time_ms": round(random.uniform(min_rt, max_rt), 2),
            "message": msg
        })

    fieldnames = [
        "timestamp", "source_ip", "event_type", "endpoint",
        "method", "status_code", "severity", "response_time_ms", "message"
    ]

    with open(output_path, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(logs)

    print(f"Successfully generated {len(logs)} logs to {output_path}")

if __name__ == "__main__":
    generate_logs()
