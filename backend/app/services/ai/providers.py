import hashlib
import math
import re
import time
from typing import Any, List, Optional

from fastapi import HTTPException, status
from google import genai
from google.genai import types as genai_types
from groq import Groq, RateLimitError, APITimeoutError, APIError

from app.core.config import Settings, get_settings


def _is_real_key(val: str) -> bool:
    return bool(val and val.strip() and "replace_me" not in val)


class AIService:
    """Modular AI provider abstraction for Groq (primary LLM) and Gemini (multimodal/embeddings)."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def has_groq(self) -> bool:
        return _is_real_key(self.settings.GROQ_API_KEY)

    def has_gemini(self) -> bool:
        return _is_real_key(self.settings.GEMINI_API_KEY)

    def generate_text(
        self,
        prompt: str,
        system_prompt: str = "You are a helpful academic AI study assistant.",
        temperature: float = 0.3,
        max_tokens: int = 2048,
    ) -> str:
        """
        Primary text generation using Groq (if configured), or Gemini if Groq key is not set yet.
        Never returns fake/hardcoded answers on failure.
        """
        if self.has_groq():
            return self._call_groq(system_prompt, prompt, temperature, max_tokens)
        if self.has_gemini():
            return self._call_gemini_text(system_prompt, prompt, temperature, max_tokens)

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="No AI API key configured. Set GROQ_API_KEY or GEMINI_API_KEY in backend/.env.",
        )

    def _call_groq(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float,
        max_tokens: int,
    ) -> str:
        client = Groq(api_key=self.settings.GROQ_API_KEY, timeout=45.0)
        last_err: Optional[Exception] = None
        for attempt in range(3):
            try:
                resp = client.chat.completions.create(
                    model=self.settings.GROQ_MODEL,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    temperature=temperature,
                    max_tokens=max_tokens,
                )
                content = resp.choices[0].message.content or ""
                if not content.strip():
                    raise HTTPException(
                        status_code=status.HTTP_502_BAD_GATEWAY,
                        detail="Groq returned an empty response.",
                    )
                return content.strip()
            except RateLimitError as exc:
                last_err = exc
                time.sleep(1.5 * (attempt + 1))
            except APITimeoutError as exc:
                raise HTTPException(
                    status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                    detail="AI service timed out. Please retry.",
                ) from exc
            except APIError as exc:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Groq API error: {exc}",
                ) from exc

        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Groq rate limit exceeded. Please retry shortly. ({last_err})",
        )

    def _call_gemini_text(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float,
        max_tokens: int,
    ) -> str:
        try:
            client = genai.Client(api_key=self.settings.GEMINI_API_KEY)
            resp = client.models.generate_content(
                model=self.settings.GEMINI_MODEL,
                contents=user_prompt,
                config=genai_types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=temperature,
                    max_output_tokens=max_tokens,
                ),
            )
            text = (resp.text or "").strip()
            if not text:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Gemini returned an empty response.",
                )
            return text
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Gemini API error: {exc}",
            ) from exc

    def ocr_pdf_with_gemini(self, pdf_bytes: bytes) -> str:
        """Uses Gemini multimodal capability to extract text from scanned PDFs."""
        if not self.has_gemini():
            return ""
        try:
            client = genai.Client(api_key=self.settings.GEMINI_API_KEY)
            resp = client.models.generate_content(
                model=self.settings.GEMINI_MODEL,
                contents=[
                    genai_types.Part.from_bytes(
                        data=pdf_bytes,
                        mime_type="application/pdf",
                    ),
                    "Extract all readable text from this document accurately, preserving headings and formulas. Output plain text only.",
                ],
            )
            return (resp.text or "").strip()
        except Exception:
            return ""

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        """Generates 768-dim embeddings via Gemini Embedding API, with deterministic local vector fallback."""
        if not texts:
            return []

        if self.has_gemini():
            try:
                client = genai.Client(api_key=self.settings.GEMINI_API_KEY)
                vectors: List[List[float]] = []
                for text in texts:
                    res = client.models.embed_content(
                        model=self.settings.EMBEDDING_MODEL,
                        contents=text[:8000],
                    )
                    emb = res.embeddings[0].values if res.embeddings else None
                    if emb:
                        vectors.append(list(emb))
                    else:
                        vectors.append(self._local_hash_embedding(text))
                return vectors
            except Exception:
                pass

        return [self._local_hash_embedding(t) for t in texts]

    @staticmethod
    def _local_hash_embedding(text: str, dim: int = 768) -> List[float]:
        """Deterministic normalized token-hash vector for offline/fallback semantic search."""
        vec = [0.0] * dim
        tokens = re.findall(r"[a-z0-9]+", text.lower())
        for tok in tokens:
            idx = int(hashlib.md5(tok.encode("utf-8")).hexdigest(), 16) % dim
            vec[idx] += 1.0
        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return [v / norm for v in vec]


def get_ai_service() -> AIService:
    return AIService()
