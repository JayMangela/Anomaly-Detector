import datetime
from app.detection.anomaly_detector import AnomalyDetector

def test_anomaly_detection_latency_spike():
    detector = AnomalyDetector(contamination=0.1)
    
    # 95 normal logs + 5 extreme latency logs
    logs = []
    base_time = datetime.datetime(2026, 8, 20, 10, 0, 0)
    
    for i in range(95):
        logs.append({
            "timestamp": (base_time + datetime.timedelta(seconds=i * 2)).strftime("%Y-%m-%d %H:%M:%S"),
            "source_ip": f"192.168.1.{10 + (i % 20)}",
            "event_type": "API_REQUEST",
            "endpoint": "/api/users",
            "method": "GET",
            "status_code": 200,
            "severity": "INFO",
            "response_time_ms": 75.0 + (i % 15),
            "message": "Success"
        })
        
    # Anomaly: 8500ms latency spike on payment
    for j in range(5):
        logs.append({
            "timestamp": (base_time + datetime.timedelta(seconds=300 + j * 2)).strftime("%Y-%m-%d %H:%M:%S"),
            "source_ip": "192.168.1.99",
            "event_type": "PAYMENT_TRANSACTION",
            "endpoint": "/api/payment/checkout",
            "method": "POST",
            "status_code": 504,
            "severity": "CRITICAL",
            "response_time_ms": 8500.0,
            "message": "Gateway Timeout"
        })

    results = detector.detect(logs)
    assert len(results) == 100

    # Verify normal records have low anomaly score
    normal_scores = [r["anomaly_score"] for r in results[:95]]
    assert sum(normal_scores) / len(normal_scores) < 0.45

    # Verify injected anomalies are detected
    anomalous_results = results[95:]
    for r in anomalous_results:
        assert r["is_anomaly"] is True
        assert r["anomaly_score"] >= 0.60
        assert len(r["detection_signals"]) > 0
        assert any("response time" in s.lower() or "5xx" in s.lower() for s in r["detection_signals"])

def test_anomaly_detection_auth_brute_force():
    detector = AnomalyDetector(contamination=0.1)
    logs = []
    base_time = datetime.datetime(2026, 8, 20, 11, 0, 0)
    
    # 80 normal logs
    for i in range(80):
        logs.append({
            "timestamp": (base_time + datetime.timedelta(seconds=i * 5)).strftime("%Y-%m-%d %H:%M:%S"),
            "source_ip": f"10.0.0.{i % 10}",
            "event_type": "API_REQUEST",
            "endpoint": "/api/products",
            "method": "GET",
            "status_code": 200,
            "severity": "INFO",
            "response_time_ms": 60.0,
            "message": "OK"
        })
        
    # Anomaly: 20 rapid 401 login attempts from single attacker IP
    for j in range(20):
        logs.append({
            "timestamp": (base_time + datetime.timedelta(seconds=400 + j)).strftime("%Y-%m-%d %H:%M:%S"),
            "source_ip": "198.51.100.99",
            "event_type": "AUTH_FAILURE",
            "endpoint": "/api/auth/login",
            "method": "POST",
            "status_code": 401,
            "severity": "WARN",
            "response_time_ms": 110.0,
            "message": "Invalid password"
        })

    results = detector.detect(logs)
    attack_results = results[80:]
    assert any(r["is_anomaly"] and "Authentication Abuse" in r.get("anomaly_category", "") for r in attack_results)
