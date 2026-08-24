import json
import logging
import httpx
from typing import Dict, Any
from datetime import datetime, timezone
from app.core.config import settings

logger = logging.getLogger("smart_log_analyzer.ai")

class AIExplanationService:
    """
    Service responsible for explaining anomalies that our algorithmic detector
    has ALREADY detected.
    
    IMPORTANT:
    The AI does NOT detect or classify anomalies. It only provides root cause
    interpretation and actionable recommendations for flagged items.
    """

    def __init__(self):
        self.provider = settings.AI_PROVIDER.lower()
        self.api_key = settings.AI_API_KEY.strip()
        self.model = settings.AI_MODEL
        self.timeout = settings.AI_TIMEOUT_SECONDS

    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def explain_anomaly(
        self,
        log_data: Dict[str, Any],
        detection_signals: list,
        anomaly_score: float,
        anomaly_category: str
    ) -> Dict[str, Any]:
        """
        Calls the configured AI provider to generate plain-English explanation,
        likely root cause, and recommended next steps based strictly on
        programmatic detection signals and log attributes.
        """
        now_iso = datetime.now(timezone.utc).isoformat()
        if not self.is_configured():
            return {
                "explanation": (
                    f"This log was flagged by our programmatic algorithm with an anomaly score of "
                    f"{round(anomaly_score * 100, 1)}% ({anomaly_category}). "
                    f"AI explanation is unavailable because no AI_API_KEY is configured in .env."
                ),
                "likely_root_cause": "Rule/ML signal detection triggered on anomalous log metrics.",
                "recommended_action": "Set your AI_API_KEY in .env to enable automated LLM root cause analysis.",
                "ai_generated_at": now_iso,
                "provider": "offline-fallback",
                "model": "rule-based",
                "status": "unconfigured"
            }

        # Construct deterministic context
        signals_text = "\n".join([f"- {s}" for s in detection_signals]) if detection_signals else "- Anomaly score threshold exceeded"
        
        system_prompt = (
            "You are an expert site reliability and log-analysis assistant.\n"
            "IMPORTANT RULES:\n"
            "1. You are NOT responsible for deciding whether a log is anomalous. The application has ALREADY detected and flagged this log using a deterministic algorithm.\n"
            "2. Your job is ONLY to explain the anomaly, state the likely root cause hypothesis, and provide actionable next steps using the supplied log data and detection signals.\n"
            "3. Do NOT invent facts or hallucinate details not supported by the signals.\n"
            "4. Respond STRICTLY in valid JSON matching this exact structure:\n"
            "{\n"
            '  "explanation": "Concise plain-English explanation of what happened",\n'
            '  "likely_root_cause": "Most probable operational root cause hypothesis",\n'
            '  "recommended_action": "Specific next steps and remediation for the on-call engineer"\n'
            "}"
        )

        user_content = (
            f"LOG DETAILS:\n"
            f"- Timestamp: {log_data.get('timestamp')}\n"
            f"- Source IP: {log_data.get('source_ip')}\n"
            f"- HTTP Method & Endpoint: {log_data.get('method', 'GET')} {log_data.get('endpoint')}\n"
            f"- Status Code: {log_data.get('status_code')}\n"
            f"- Severity: {log_data.get('severity')}\n"
            f"- Response Time: {log_data.get('response_time_ms')} ms\n"
            f"- Message: {log_data.get('message', 'N/A')}\n\n"
            f"ALGORITHMIC DETECTION RESULTS:\n"
            f"- Anomaly Score: {round(anomaly_score * 100, 1)}%\n"
            f"- Category: {anomaly_category}\n"
            f"- Detected Signals:\n{signals_text}\n"
        )

        try:
            if self.provider == "gemini":
                return await self._call_gemini(system_prompt, user_content)
            else:
                return await self._call_openai_compatible(system_prompt, user_content)
        except Exception as e:
            logger.error(f"AI service invocation error ({self.provider}): {e}", exc_info=True)
            return {
                "explanation": (
                    f"Algorithmic detector flagged this event with {round(anomaly_score * 100, 1)}% confidence. "
                    f"Live AI explanation failed due to external provider error: {str(e)}"
                ),
                "likely_root_cause": "Hypothesis generation temporarily unavailable.",
                "recommended_action": "Inspect the raw log parameters and programmatic detection signals above.",
                "ai_generated_at": now_iso,
                "provider": self.provider,
                "model": self.model,
                "status": "error"
            }

    async def _call_gemini(self, system_prompt: str, user_content: str) -> Dict[str, Any]:
        """Calls Google Gemini API with JSON generation."""
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"
        headers = {"Content-Type": "application/json"}
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": f"{system_prompt}\n\n{user_content}"}
                    ]
                }
            ],
            "generationConfig": {
                "response_mime_type": "application/json",
                "temperature": 0.2
            }
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code != 200:
                raise Exception(f"Gemini API returned status {resp.status_code}: {resp.text}")
            
            data = resp.json()
            raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(raw_text)
            return {
                "explanation": parsed.get("explanation", "Event flagged as anomalous by detector."),
                "likely_root_cause": parsed.get("likely_root_cause", "Unusual operational behavior."),
                "recommended_action": parsed.get("recommended_action", "Check service metrics and server logs."),
                "ai_generated_at": datetime.now(timezone.utc).isoformat(),
                "provider": "gemini",
                "model": self.model,
                "status": "success"
            }

    async def _call_openai_compatible(self, system_prompt: str, user_content: str) -> Dict[str, Any]:
        """Calls OpenAI / OpenRouter / Groq / custom compatible endpoints."""
        url = f"{settings.AI_BASE_URL.rstrip('/')}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content}
            ],
            "response_format": {"type": "json_object"},
            "temperature": 0.2
        }

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code != 200:
                raise Exception(f"OpenAI-compatible API returned status {resp.status_code}: {resp.text}")
            
            data = resp.json()
            raw_text = data["choices"][0]["message"]["content"]
            parsed = json.loads(raw_text)
            return {
                "explanation": parsed.get("explanation", "Event flagged as anomalous by detector."),
                "likely_root_cause": parsed.get("likely_root_cause", "Unusual operational behavior."),
                "recommended_action": parsed.get("recommended_action", "Check service metrics and server logs."),
                "ai_generated_at": datetime.now(timezone.utc).isoformat(),
                "provider": "openai-compatible",
                "model": self.model,
                "status": "success"
            }

ai_explanation_service = AIExplanationService()
