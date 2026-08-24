import csv
import io
import re
import datetime
from typing import List, Dict, Any, Tuple, Optional

# Regex for basic IPv4 / IPv6 validation
IP_PATTERN = re.compile(
    r"^(([0-9]{1,3}\.){3}[0-9]{1,3}|([0-9a-fA-F]{1,4}:){1,7}[0-9a-fA-F]{1,4}|localhost|127\.0\.0\.1)$"
)

VALID_SEVERITIES = {"DEBUG", "INFO", "WARN", "WARNING", "ERROR", "CRITICAL", "FATAL"}
VALID_METHODS = {"GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"}

def parse_flexible_timestamp(val: Any) -> Optional[datetime.datetime]:
    """Parses various timestamp string formats into standard datetime object."""
    if isinstance(val, datetime.datetime):
        return val
    if not val or not isinstance(val, str):
        return None
    
    val = val.strip()
    formats = [
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%d %H:%M:%S.%f",
        "%Y-%m-%dT%H:%M:%S.%f",
        "%Y-%m-%dT%H:%M:%SZ",
        "%Y/%m/%d %H:%M:%S",
        "%d-%m-%Y %H:%M:%S",
        "%d/%m/%Y %H:%M:%S",
    ]
    
    for fmt in formats:
        try:
            return datetime.datetime.strptime(val, fmt)
        except ValueError:
            continue
            
    # Fallback to fromisoformat
    try:
        return datetime.datetime.fromisoformat(val.replace("Z", "+00:00"))
    except Exception:
        return None

def validate_log_entry(raw: Dict[str, Any], row_number: int = 1) -> Tuple[Optional[Dict[str, Any]], Optional[Dict[str, Any]]]:
    """
    Validates a single raw log dictionary.
    Returns (cleaned_dict, None) if valid, or (None, error_dict) if invalid.
    """
    errors: List[str] = []

    # 1. Timestamp validation
    raw_ts = raw.get("timestamp")
    parsed_ts = parse_flexible_timestamp(raw_ts)
    if not parsed_ts:
        errors.append(f"Invalid or missing timestamp: '{raw_ts}'")

    # 2. Source IP validation
    source_ip = str(raw.get("source_ip", "")).strip()
    if not source_ip:
        errors.append("Missing source_ip")
    elif not IP_PATTERN.match(source_ip) and not source_ip.isalnum():
        # Allow internal hostnames as well, but warn if totally malformed
        pass

    # 3. Endpoint validation
    endpoint = str(raw.get("endpoint", "")).strip()
    if not endpoint:
        errors.append("Missing endpoint")

    # 4. Status Code validation
    raw_status = raw.get("status_code")
    status_code = 500
    if raw_status is None or str(raw_status).strip() == "":
        errors.append("Missing status_code")
    else:
        try:
            status_code = int(str(raw_status).strip())
            if status_code < 100 or status_code > 599:
                errors.append(f"HTTP status code out of range [100-599]: {status_code}")
        except (ValueError, TypeError):
            errors.append(f"Invalid numeric status_code: '{raw_status}'")

    # 5. Response Time validation
    raw_rt = raw.get("response_time_ms")
    response_time_ms = 0.0
    if raw_rt is None or str(raw_rt).strip() == "":
        errors.append("Missing response_time_ms")
    else:
        try:
            response_time_ms = float(str(raw_rt).strip())
            if response_time_ms < 0:
                errors.append(f"Negative response_time_ms: {response_time_ms}")
        except (ValueError, TypeError):
            errors.append(f"Invalid numeric response_time_ms: '{raw_rt}'")

    # 6. Severity normalization
    severity = str(raw.get("severity", "INFO")).strip().upper()
    if severity not in VALID_SEVERITIES:
        severity = "INFO"

    # 7. Method normalization
    method = str(raw.get("method", "GET")).strip().upper()
    if method not in VALID_METHODS:
        method = "GET"

    event_type = str(raw.get("event_type", "API_REQUEST")).strip() or "API_REQUEST"
    message = str(raw.get("message", "")).strip() if raw.get("message") is not None else None

    if errors:
        return None, {
            "row": row_number,
            "raw_data": raw,
            "errors": errors
        }

    return {
        "timestamp": parsed_ts,
        "source_ip": source_ip,
        "event_type": event_type,
        "endpoint": endpoint,
        "method": method,
        "status_code": status_code,
        "severity": severity,
        "response_time_ms": response_time_ms,
        "message": message
    }, None

def validate_and_parse_csv_content(csv_text: str) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """
    Parses and validates CSV text, returning (valid_records, invalid_records).
    Gracefully handles empty files, malformed rows, and unknown columns.
    """
    if not csv_text or not csv_text.strip():
        return [], [{"row": 0, "errors": ["CSV content is completely empty."]}]

    f = io.StringIO(csv_text.strip())
    reader = csv.DictReader(f)

    if not reader.fieldnames:
        return [], [{"row": 0, "errors": ["CSV header missing or unreadable."]}]

    # Normalize header names (lowercase, strip whitespace, replace hyphens/spaces with underscore)
    normalized_fieldnames = [c.lower().strip().replace("-", "_").replace(" ", "_") for c in reader.fieldnames]
    
    # Check for basic required columns
    required_cols = {"timestamp", "source_ip", "endpoint", "status_code"}
    missing = required_cols - set(normalized_fieldnames)
    if missing:
        return [], [{"row": 0, "errors": [f"Missing required columns in CSV header: {list(missing)}"]}]

    valid_records: List[Dict[str, Any]] = []
    invalid_records: List[Dict[str, Any]] = []

    f.seek(0)
    # Re-read with normalized fieldnames mapping
    raw_reader = csv.reader(f)
    header = next(raw_reader, None)
    clean_header = [c.lower().strip().replace("-", "_").replace(" ", "_") for c in (header or [])]

    for row_idx, row_values in enumerate(raw_reader, start=2):
        if not row_values or all(not v.strip() for v in row_values):
            continue  # Skip blank lines

        # Map to dictionary
        if len(row_values) != len(clean_header):
            invalid_records.append({
                "row": row_idx,
                "errors": [f"Column count mismatch: expected {len(clean_header)}, got {len(row_values)}"],
                "raw_data": str(row_values)
            })
            continue

        row_dict = dict(zip(clean_header, row_values))
        valid_item, err_item = validate_log_entry(row_dict, row_number=row_idx)
        if valid_item is not None:
            valid_records.append(valid_item)
        elif err_item is not None:
            invalid_records.append(err_item)

    return valid_records, invalid_records
