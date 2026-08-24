from app.utils.validation import validate_and_parse_csv_content, validate_log_entry

def test_valid_csv_parsing():
    csv_text = """timestamp,source_ip,event_type,endpoint,method,status_code,severity,response_time_ms,message
2026-08-20 09:14:02,192.168.1.14,API_REQUEST,/api/users,GET,200,INFO,82.5,"Request successful"
2026-08-20 09:14:05,192.168.1.15,API_REQUEST,/api/orders,POST,201,INFO,145.0,"Order created"
"""
    valid, invalid = validate_and_parse_csv_content(csv_text)
    assert len(valid) == 2
    assert len(invalid) == 0
    assert valid[0]["source_ip"] == "192.168.1.14"
    assert valid[0]["status_code"] == 200
    assert valid[0]["response_time_ms"] == 82.5

def test_empty_csv_handling():
    valid, invalid = validate_and_parse_csv_content("")
    assert len(valid) == 0
    assert len(invalid) == 1
    assert "empty" in invalid[0]["errors"][0].lower()

def test_malformed_rows_graceful_rejection():
    csv_text = """timestamp,source_ip,endpoint,status_code,response_time_ms
2026-08-20 09:14:02,192.168.1.14,/api/users,200,82.5
BAD_TIMESTAMP,192.168.1.15,/api/orders,200,100
2026-08-20 09:14:10,,/api/orders,200,100
2026-08-20 09:14:15,192.168.1.16,/api/orders,999,100
2026-08-20 09:14:20,192.168.1.17,/api/orders,200,-50
"""
    valid, invalid = validate_and_parse_csv_content(csv_text)
    # Row 1 is valid
    assert len(valid) == 1
    # 4 bad rows caught individually without crashing the parser
    assert len(invalid) == 4
    assert any("timestamp" in e for item in invalid for e in item["errors"])
    assert any("source_ip" in e for item in invalid for e in item["errors"])
    assert any("status code" in e.lower() for item in invalid for e in item["errors"])
    assert any("negative" in e.lower() for item in invalid for e in item["errors"])
