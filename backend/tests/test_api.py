def test_upload_and_query_workflow(client):
    csv_payload = """timestamp,source_ip,endpoint,status_code,severity,response_time_ms,message
2026-08-20 09:14:02,192.168.1.14,/api/users,200,INFO,82.0,Normal user fetch
2026-08-20 09:14:05,192.168.1.14,/api/users,200,INFO,85.0,Normal user fetch
2026-08-20 09:14:10,10.0.0.55,/api/payment,500,ERROR,7200.0,Payment database failure
"""
    # 1. Upload CSV
    response = client.post(
        "/api/logs/upload",
        files={"file": ("test_logs.csv", csv_payload.encode("utf-8"), "text/csv")}
    )
    assert response.status_code == 200
    upload_data = response.json()
    assert upload_data["total_rows"] == 3
    assert upload_data["valid_rows"] == 3
    assert upload_data["anomalies_detected"] >= 1

    # 2. Query Logs
    logs_res = client.get("/api/logs?page=1&page_size=10")
    assert logs_res.status_code == 200
    logs_data = logs_res.json()
    assert logs_data["total"] == 3

    # 3. Query Anomalies
    anomalies_res = client.get("/api/anomalies")
    assert anomalies_res.status_code == 200
    anomalies = anomalies_res.json()
    assert len(anomalies) >= 1

    # 4. Trigger AI explanation (handles unconfigured key gracefully)
    first_anomaly_id = anomalies[0]["id"]
    explain_res = client.post(f"/api/anomalies/{first_anomaly_id}/explain")
    assert explain_res.status_code == 200
    explanation = explain_res.json()
    assert "ai_explanation" in explanation
    assert "likely_root_cause" in explanation
    assert "recommended_action" in explanation

    # 5. Query Dashboard Stats
    dash_res = client.get("/api/dashboard/stats")
    assert dash_res.status_code == 200
    dash_data = dash_res.json()
    assert dash_data["stats"]["total_logs"] == 3
    assert dash_data["stats"]["total_anomalies"] >= 1
