import numpy as np
import pandas as pd
from typing import List, Dict, Any, Tuple
from sklearn.ensemble import IsolationForest
from app.detection.feature_engineering import extract_features

class AnomalyDetector:
    """
    Hybrid Anomaly Detection Engine combining Isolation Forest with
    deterministic statistical and domain rule signals.
    
    IMPORTANT: Anomaly detection is purely algorithmic and programmatic.
    AI/LLM is NEVER used in this phase.
    """

    def __init__(self, contamination: float = 0.07, random_state: int = 42):
        self.contamination = contamination
        self.random_state = random_state
        self.model = IsolationForest(
            n_estimators=120,
            max_samples="auto",
            contamination=self.contamination,
            random_state=self.random_state,
            n_jobs=-1
        )

    def detect(self, logs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Processes a list of raw log dictionaries and returns anomaly detection results
        including normalized anomaly scores (0-100%), classification flags, categories,
        and machine-readable detection signals.
        """
        if not logs:
            return []

        df = pd.DataFrame(logs)
        features_df, baselines = extract_features(df)

        if len(features_df) == 0:
            return []

        # Train Isolation Forest on feature matrix
        self.model.fit(features_df)
        
        # Lower decision function = more anomalous -> invert so higher = more anomalous
        raw_scores = -self.model.score_samples(features_df)
        
        # Normalize Isolation Forest raw scores to [0.0, 1.0]
        min_s, max_s = raw_scores.min(), raw_scores.max()
        if max_s > min_s:
            norm_if_scores = (raw_scores - min_s) / (max_s - min_s)
        else:
            norm_if_scores = np.zeros(len(raw_scores))

        predictions = self.model.predict(features_df)  # -1 = anomaly, 1 = normal

        results = []
        mean_rt = baselines.get("mean_response_time", 100.0)
        p95_rt = baselines.get("p95_response_time", 250.0)
        overall_error_rate = baselines.get("overall_error_rate", 0.05)
        ip_counts = df["source_ip"].value_counts().to_dict()
        avg_ip_count = np.mean(list(ip_counts.values())) if ip_counts else 1.0

        for idx, row in df.iterrows():
            signals: List[str] = []
            category_candidates: List[Tuple[str, float]] = []

            rt = float(row.get("response_time_ms", 0.0))
            status = int(row.get("status_code", 200))
            sev = str(row.get("severity", "INFO")).upper()
            ep = str(row.get("endpoint", ""))
            ip = str(row.get("source_ip", ""))
            method = str(row.get("method", "GET")).upper()
            msg = str(row.get("message", ""))

            # 1. Response Time Signal Evaluator
            if rt >= max(3000.0, p95_rt * 4.0):
                ratio = round(rt / max(mean_rt, 1.0), 1)
                signals.append(f"Response time ({rt:.0f}ms) is {ratio}x higher than baseline average ({mean_rt:.0f}ms)")
                category_candidates.append(("Latency Spike", 0.95))
            elif rt >= max(1500.0, p95_rt * 2.0):
                ratio = round(rt / max(mean_rt, 1.0), 1)
                signals.append(f"Elevated latency ({rt:.0f}ms) exceeds 95th percentile ({p95_rt:.0f}ms)")
                category_candidates.append(("Latency Spike", 0.70))

            # 2. Server Error (5xx) Signal Evaluator
            if status >= 500:
                signals.append(f"Server-side failure HTTP {status} detected on endpoint {ep}")
                if "connection pool" in msg.lower() or "exhausted" in msg.lower() or "database" in msg.lower():
                    signals.append("Backend database connection exhaustion / driver failure indicated")
                category_candidates.append(("5xx Outage Cascade", 0.90))

            # 3. Authentication Abuse / Brute Force Signal Evaluator
            if status == 401 and ("login" in ep.lower() or "auth" in ep.lower()):
                ip_err_rate = baselines.get("ip_error_rates", {}).get(ip, 0.0)
                ip_total = ip_counts.get(ip, 1)
                if ip_total >= 10 and ip_err_rate >= 0.70:
                    signals.append(f"High-frequency authentication failure cascade from IP {ip} ({ip_total} attempts, {int(ip_err_rate*100)}% failure rate)")
                    category_candidates.append(("Authentication Abuse", 0.95))
                else:
                    signals.append("Authentication failure (HTTP 401) on credentials endpoint")
                    category_candidates.append(("Authentication Abuse", 0.60))

            # 4. Restricted / Probe Endpoints Signal Evaluator
            sensitive_endpoints = ["/admin", "/internal", "/debug", "/pprof", "/secret", "/actuator", "/db-backup"]
            if any(s in ep.lower() for s in sensitive_endpoints):
                signals.append(f"Access attempt to restricted/sensitive path '{ep}' with status {status}")
                category_candidates.append(("Restricted Endpoint Probe", 0.90))

            # 5. Traffic Burst / Scraper Signal Evaluator
            ip_total = ip_counts.get(ip, 1)
            if ip_total > max(150, avg_ip_count * 5):
                signals.append(f"Source IP {ip} generated an abnormal volume of traffic ({ip_total} requests, {round(ip_total/max(avg_ip_count,1), 1)}x system average)")
                category_candidates.append(("Traffic Burst / Abuse", 0.85))

            # 6. Critical Severity Signal
            if sev in ["CRITICAL", "FATAL"]:
                signals.append(f"Log flagged with severe operational level: {sev}")
                category_candidates.append(("System Outlier", 0.80))

            # 7. Extreme Outlier Status / Values
            if status >= 590 or rt > 20000.0:
                signals.append(f"Extreme operational value detected (status={status}, response_time={rt:.0f}ms)")
                category_candidates.append(("System Outlier", 0.98))

            # Hybrid Score Synthesis
            if_norm = float(norm_if_scores[idx])
            is_if_anomaly = (predictions[idx] == -1)

            # Calculate deterministic rule score
            if category_candidates:
                rule_score = max(score for _, score in category_candidates)
                # Boost if multiple independent signals detected
                signal_boost = min(0.15, len(signals) * 0.05)
                rule_score = min(1.0, rule_score + signal_boost)
            else:
                rule_score = 0.05

            # Combine ML Isolation Forest score (40%) and Rule/Statistical score (60%)
            combined_score = (0.40 * if_norm) + (0.60 * rule_score)

            # Anomaly threshold decision:
            # A log is an anomaly if combined score >= 0.60 OR (Isolation Forest flags it AND at least 1 strong signal)
            is_anomaly = bool((combined_score >= 0.62) or (is_if_anomaly and len(signals) > 0 and combined_score >= 0.50))

            # Determine dominant category
            if is_anomaly:
                if len(category_candidates) > 1 and len(signals) >= 2:
                    category = "Multi-Signal Anomaly"
                elif category_candidates:
                    category = max(category_candidates, key=lambda x: x[1])[0]
                else:
                    category = "Statistical Outlier"
            else:
                category = "Normal"

            results.append({
                "is_anomaly": is_anomaly,
                "anomaly_score": round(float(combined_score), 4),
                "anomaly_percentage": round(float(combined_score * 100), 1),
                "anomaly_category": category,
                "detection_signals": signals if is_anomaly else []
            })

        return results
