import numpy as np
import pandas as pd
from typing import List, Dict, Any, Tuple

def extract_features(logs_df: pd.DataFrame) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Transforms raw log DataFrame into numerical feature matrix for Isolation Forest
    and calculates baseline distribution statistics for signal generation.
    """
    df = logs_df.copy()

    # Ensure correct datatypes
    df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")
    df["response_time_ms"] = pd.to_numeric(df["response_time_ms"], errors="coerce").fillna(0.0)
    df["status_code"] = pd.to_numeric(df["status_code"], errors="coerce").fillna(200).astype(int)
    df["severity"] = df["severity"].astype(str).str.upper()
    df["endpoint"] = df["endpoint"].astype(str)
    df["source_ip"] = df["source_ip"].astype(str)
    df["method"] = df["method"].astype(str).str.upper()

    total_logs = len(df)
    if total_logs == 0:
        return pd.DataFrame(), {}

    # Sort chronologically for time-window calculations
    df = df.sort_values("timestamp").reset_index(drop=True)

    # 1. Response Time Features
    mean_rt = df["response_time_ms"].mean()
    std_rt = df["response_time_ms"].std()
    std_rt = std_rt if std_rt and not np.isnan(std_rt) and std_rt > 0 else 1.0
    p95_rt = df["response_time_ms"].quantile(0.95)
    median_rt = df["response_time_ms"].median()

    df["log_response_time"] = np.log1p(np.maximum(0, df["response_time_ms"]))
    df["rt_zscore"] = (df["response_time_ms"] - mean_rt) / std_rt

    # 2. Status Code & Error Features
    df["is_error"] = (df["status_code"] >= 400).astype(int)
    df["is_5xx"] = (df["status_code"] >= 500).astype(int)
    df["is_401_403"] = df["status_code"].isin([401, 403]).astype(int)
    
    # Status category encoding
    def categorize_status(code: int) -> int:
        if 200 <= code < 300: return 0
        if 300 <= code < 400: return 1
        if 400 <= code < 500: return 2
        if 500 <= code < 600: return 3
        return 4
    df["status_category"] = df["status_code"].apply(categorize_status)

    # 3. Severity Encoding
    severity_map = {"INFO": 0, "DEBUG": 0, "WARN": 1, "WARNING": 1, "ERROR": 2, "CRITICAL": 3, "FATAL": 3}
    df["severity_encoded"] = df["severity"].map(lambda s: severity_map.get(s, 1))

    # 4. Source IP Aggregations & Frequency
    ip_counts = df["source_ip"].value_counts().to_dict()
    df["ip_total_requests"] = df["source_ip"].map(ip_counts)
    df["ip_frequency"] = df["ip_total_requests"] / max(total_logs, 1)

    ip_error_counts = df[df["is_error"] == 1]["source_ip"].value_counts().to_dict()
    df["ip_error_rate"] = df.apply(
        lambda r: ip_error_counts.get(r["source_ip"], 0) / max(ip_counts.get(r["source_ip"], 1), 1),
        axis=1
    )

    # 5. Endpoint Rarity & Frequency
    ep_counts = df["endpoint"].value_counts().to_dict()
    df["ep_count"] = df["endpoint"].map(ep_counts)
    df["ep_rarity"] = 1.0 - (df["ep_count"] / max(total_logs, 1))

    # 6. Time delta / burst rate per IP
    df["prev_ip_timestamp"] = df.groupby("source_ip")["timestamp"].shift(1)
    time_diff = (df["timestamp"] - df["prev_ip_timestamp"]).dt.total_seconds().fillna(60.0)
    # Rapid fire indicator: requests occurring within < 200ms
    df["is_rapid_burst"] = (time_diff < 0.3).astype(int)
    df["time_since_last_req_s"] = np.clip(time_diff, 0.01, 300.0)

    # 7. Method Encoding
    method_map = {"GET": 0, "POST": 1, "PUT": 2, "DELETE": 3, "PATCH": 4, "OPTIONS": 5, "HEAD": 6}
    df["method_encoded"] = df["method"].map(lambda m: method_map.get(m, 7))

    # Baseline statistics dictionary for rule generation
    baselines = {
        "mean_response_time": float(mean_rt),
        "median_response_time": float(median_rt),
        "p95_response_time": float(p95_rt),
        "std_response_time": float(std_rt),
        "overall_error_rate": float(df["is_error"].mean()),
        "overall_5xx_rate": float(df["is_5xx"].mean()),
        "total_logs": total_logs,
        "endpoint_frequencies": {k: v / max(total_logs, 1) for k, v in ep_counts.items()},
        "ip_frequencies": {k: v / max(total_logs, 1) for k, v in ip_counts.items()},
        "ip_error_rates": {k: ip_error_counts.get(k, 0) / max(v, 1) for k, v in ip_counts.items()},
    }

    # Selected feature columns for ML model
    feature_cols = [
        "log_response_time",
        "rt_zscore",
        "status_category",
        "is_error",
        "is_5xx",
        "is_401_403",
        "severity_encoded",
        "ip_frequency",
        "ip_error_rate",
        "ep_rarity",
        "is_rapid_burst",
        "method_encoded"
    ]

    return df[feature_cols].fillna(0.0), baselines
