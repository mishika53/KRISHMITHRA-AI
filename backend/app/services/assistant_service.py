"""Grounded multilingual AI Farming Assistant service.

Retrieves verified PAU/ICAR disease knowledge from MySQL and generates simple explanations
in Punjabi (Gurmukhi), Hindi, or English. Never invents pesticide names or chemical dosages.
"""

from __future__ import annotations

import json
import logging
from typing import List, Optional, Tuple

import httpx

from app.core.config import get_settings
from app.models.chat import ChatMessage, ChatSession
from app.models.disease import Disease
from app.models.user import User
from app.repositories.chat_repo import ChatRepository
from app.repositories.diagnosis_repo import DiagnosisRepository
from app.repositories.disease_repo import DiseaseRepository
from app.schemas.assistant import (
    AssistantChatRequest,
    AssistantChatResponse,
    AssistantMessageResponse,
    ChatSessionSummary,
)
from app.services.disease_service import build_localized_explanation

logger = logging.getLogger(__name__)

DISCLAIMERS = {
    "en": "Advisory grounded in PAU/ICAR verified crop knowledge. Consult your local Krishi Vigyan Kendra (KVK) or Agriculture Development Officer (ADO) before applying any chemicals.",
    "pa": "ਇਹ ਸਲਾਹ ਪੀ.ਏ.ਯੂ./ਆਈ.ਸੀ.ਏ.ਆਰ. ਦੀ ਪ੍ਰਮਾਣਿਤ ਜਾਣਕਾਰੀ 'ਤੇ ਅਧਾਰਤ ਹੈ। ਕਿਸੇ ਵੀ ਦਵਾਈ ਦੇ ਛਿੜਕਾਅ ਤੋਂ ਪਹਿਲਾਂ ਆਪਣੇ ਨੇੜਲੇ ਕ੍ਰਿਸ਼ੀ ਵਿਗਿਆਨ ਕੇਂਦਰ (KVK) ਜਾਂ ਖੇਤੀਬਾੜੀ ਅਫ਼ਸਰ ਨਾਲ ਸਲਾਹ ਜ਼ਰੂਰ ਕਰੋ।",
    "hi": "यह सलाह पी.ए.यू./आई.सी.ए.आर. की प्रमाणित जानकारी पर आधारित है। किसी भी रसायन के उपयोग से पहले नजदीकी कृषि विज्ञान केंद्र (KVK) या कृषि अधिकारी से सलाह अवश्य लें।",
}

CROP_KEYWORDS = {
    "wheat": ["wheat", "kanak", "ਕਣਕ", "गेहूं", "गेहूँ", "rust", "ਕੁੰਗੀ", "रतुआ", "yellow", "ਪੀਲੀ", "पीला", "brown", "ਭੂਰੀ", "septoria"],
    "rice": ["rice", "paddy", "jhona", "dhan", "ਝੋਨਾ", "धान", "blast", "ਭੱਬੂ", "झुलसा", "blight", "ਜੀਵਾਣੂ", "जीवाणु", "brown spot"],
    "cotton": ["cotton", "narma", "kapas", "ਨਰਮਾ", "कपास", "curl", "ਮਰੋੜ", "मरोड़", "whitefly", "ਚਿੱਟੀ ਮੱਖੀ", "सफेद मक्खी", "alternaria"],
    "mustard": ["mustard", "sarson", "sarhon", "ਸਰ੍ਹੋਂ", "सरसों", "white rust", "ਚਿੱਟੀ ਕੁੰਗੀ", "powdery", "ਚਿੱਟਾ ਰੋਗ", "mildew", "blight"],
}


class AssistantService:
    def __init__(
        self,
        chat_repo: ChatRepository,
        disease_repo: DiseaseRepository,
        diagnosis_repo: DiagnosisRepository,
    ) -> None:
        self.chat_repo = chat_repo
        self.disease_repo = disease_repo
        self.diagnosis_repo = diagnosis_repo
        self.settings = get_settings()

    async def chat(self, user: User, payload: AssistantChatRequest) -> AssistantChatResponse:
        lang = payload.language
        session: Optional[ChatSession] = None
        if payload.session_id is not None:
            session = self.chat_repo.get_session_for_user(payload.session_id, user.id)

        if session is None:
            session = self.chat_repo.create_session(
                ChatSession(
                    user_id=user.id,
                    diagnosis_id=payload.diagnosis_id,
                    title=payload.message.strip()[:80],
                    language=lang,
                )
            )

        user_msg = self.chat_repo.add_message(
            ChatMessage(
                session_id=session.id,
                role="user",
                content=payload.message.strip(),
            )
        )

        # Grounded retrieval from verified PAU/ICAR database
        relevant_diseases = self._retrieve_relevant_diseases(
            user=user,
            query=payload.message,
            diagnosis_id=payload.diagnosis_id or session.diagnosis_id,
            crop_slug=payload.crop_slug,
        )

        reply_text, provider_used = await self._generate_grounded_reply(
            query=payload.message,
            language=lang,
            diseases=relevant_diseases,
        )

        slugs = [d.slug for d in relevant_diseases]
        assistant_msg = self.chat_repo.add_message(
            ChatMessage(
                session_id=session.id,
                role="assistant",
                content=reply_text,
                referenced_disease_slugs=json.dumps(slugs),
                provider=provider_used,
            )
        )

        updated_session = self.chat_repo.get_session_for_user(session.id, user.id)
        messages = [
            AssistantMessageResponse(
                id=m.id,
                role=m.role,
                content=m.content,
                referenced_disease_slugs=json.loads(m.referenced_disease_slugs) if m.referenced_disease_slugs else [],
                provider=m.provider,
                created_at=m.created_at,
            )
            for m in (updated_session.messages if updated_session else [user_msg, assistant_msg])
        ]

        return AssistantChatResponse(
            session_id=session.id,
            language=lang,
            reply=reply_text,
            provider=provider_used,
            referenced_diseases=slugs,
            disclaimer=DISCLAIMERS[lang],
            messages=messages,
        )

    def list_sessions(self, user: User) -> List[ChatSessionSummary]:
        sessions = self.chat_repo.list_sessions_for_user(user.id)
        return [
            ChatSessionSummary(
                id=s.id,
                title=s.title,
                language=s.language,
                diagnosis_id=s.diagnosis_id,
                updated_at=s.updated_at,
            )
            for s in sessions
        ]

    def _retrieve_relevant_diseases(
        self,
        user: User,
        query: str,
        diagnosis_id: Optional[int],
        crop_slug: Optional[str],
    ) -> List[Disease]:
        selected: List[Disease] = []
        seen_ids = set()

        if diagnosis_id is not None:
            diag = self.diagnosis_repo.get_by_id_for_user(diagnosis_id, user.id)
            if diag and diag.disease:
                selected.append(diag.disease)
                seen_ids.add(diag.disease.id)

        all_diseases = self.disease_repo.list_diseases(crop_slug=crop_slug, include_healthy=False)
        q_lower = query.lower()

        scored: List[Tuple[int, Disease]] = []
        for disease in all_diseases:
            if disease.id in seen_ids:
                continue
            score = 0
            crop_key = disease.crop.slug
            for kw in CROP_KEYWORDS.get(crop_key, []):
                if kw in q_lower:
                    score += 3
            searchable = " ".join([
                disease.name_en.lower(),
                disease.name_pa.lower(),
                disease.name_hi.lower(),
                disease.symptoms_en.lower(),
                disease.symptoms_pa.lower(),
                disease.symptoms_hi.lower(),
                disease.causes_en.lower(),
            ])
            for token in [t for t in q_lower.split() if len(t) >= 3]:
                if token in searchable:
                    score += 2
            if score > 0:
                scored.append((score, disease))

        scored.sort(key=lambda item: item[0], reverse=True)
        for _, d in scored[:3]:
            selected.append(d)
            seen_ids.add(d.id)

        # If query is general, provide top representative diseases from selected crop or all crops
        if not selected:
            for d in all_diseases[:4]:
                selected.append(d)

        return selected[:4]

    async def _generate_grounded_reply(
        self,
        query: str,
        language: str,
        diseases: List[Disease],
    ) -> Tuple[str, str]:
        context_blocks = [build_localized_explanation(d, language) for d in diseases]
        verified_context = "\n\n---\n\n".join(context_blocks)

        provider = self.settings.LLM_PROVIDER.lower().strip()
        api_key = self.settings.LLM_API_KEY.strip()

        if provider in ("openai", "openai_compatible") and api_key:
            try:
                reply = await self._call_openai_compatible(query, language, verified_context, api_key)
                return reply, provider
            except Exception as exc:
                logger.warning("External LLM call failed (%s); falling back to verified KB response.", exc)

        elif provider == "gemini" and api_key:
            try:
                reply = await self._call_gemini(query, language, verified_context, api_key)
                return reply, "gemini"
            except Exception as exc:
                logger.warning("Gemini API call failed (%s); falling back to verified KB response.", exc)

        return self._build_fallback_response(query, language, diseases), "grounded_fallback"

    def _build_system_prompt(self, language: str, verified_context: str) -> str:
        lang_name = {"pa": "Punjabi (Gurmukhi script)", "hi": "Hindi", "en": "English"}[language]
        return (
            "You are KrishiMitra AI, an agricultural assistant helping Punjab farmers.\n"
            f"Respond ONLY in simple, respectful {lang_name}.\n"
            "STRICT RULES:\n"
            "1. Use ONLY the verified PAU/ICAR disease knowledge provided below.\n"
            "2. NEVER invent pesticide names, chemical brands, or dosages.\n"
            "3. Explain clearly: (a) what the disease is, (b) why it occurs, (c) how to recognize it, "
            "(d) what farmers should do immediately, and (e) how to prevent spread next season.\n"
            "4. Always advise consulting a local PAU Krishi Vigyan Kendra (KVK) or Agriculture Development Officer (ADO) before chemical sprays.\n\n"
            f"VERIFIED KNOWLEDGE BASE:\n{verified_context}"
        )

    async def _call_openai_compatible(
        self, query: str, language: str, verified_context: str, api_key: str
    ) -> str:
        url = f"{self.settings.LLM_BASE_URL.rstrip('/')}/chat/completions"
        payload = {
            "model": self.settings.LLM_MODEL,
            "temperature": 0.2,
            "messages": [
                {"role": "system", "content": self._build_system_prompt(language, verified_context)},
                {"role": "user", "content": query},
            ],
        }
        async with httpx.AsyncClient(timeout=self.settings.LLM_TIMEOUT_SECONDS) as client:
            resp = await client.post(
                url,
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            return data["choices"][0]["message"]["content"].strip()

    async def _call_gemini(
        self, query: str, language: str, verified_context: str, api_key: str
    ) -> str:
        model = self.settings.LLM_MODEL or "gemini-1.5-flash"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
        system_prompt = self._build_system_prompt(language, verified_context)
        payload = {
            "contents": [
                {"role": "user", "parts": [{"text": f"{system_prompt}\n\nFarmer question: {query}"}]}
            ],
            "generationConfig": {"temperature": 0.2},
        }
        async with httpx.AsyncClient(timeout=self.settings.LLM_TIMEOUT_SECONDS) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()

    def _build_fallback_response(self, query: str, language: str, diseases: List[Disease]) -> str:
        if not diseases:
            if language == "pa":
                return "ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੀ ਫ਼ਸਲ (ਕਣਕ, ਝੋਨਾ, ਨਰਮਾ ਜਾਂ ਸਰ੍ਹੋਂ) ਅਤੇ ਪੱਤਿਆਂ ਦੇ ਲੱਛਣਾਂ ਬਾਰੇ ਦੱਸੋ ਜਾਂ ਪੱਤੇ ਦੀ ਫੋਟੋ ਅਪਲੋਡ ਕਰੋ।"
            if language == "hi":
                return "कृपया अपनी फसल (गेहूँ, धान, कपास या सरसों) और पत्तियों के लक्षणों के बारे में बताएं या पत्ती की फोटो अपलोड करें।"
            return "Please mention your crop (Wheat, Rice, Cotton, or Mustard) and leaf symptoms, or upload a leaf photo for diagnosis."

        intro = {
            "pa": "ਪੀ.ਏ.ਯੂ. (PAU) ਅਤੇ ਆਈ.ਸੀ.ਏ.ਆਰ. (ICAR) ਦੀ ਪ੍ਰਮਾਣਿਤ ਜਾਣਕਾਰੀ ਅਨੁਸਾਰ ਤੁਹਾਡੇ ਸਵਾਲ ਨਾਲ ਸੰਬੰਧਤ ਮੁੱਖ ਵੇਰਵੇ ਹੇਠਾਂ ਦਿੱਤੇ ਗਏ ਹਨ:\n\n",
            "hi": "पी.ए.यू. (PAU) और आई.सी.ए.आर. (ICAR) की प्रमाणित जानकारी के अनुसार आपके प्रश्न से संबंधित मुख्य विवरण नीचे दिए गए हैं:\n\n",
            "en": "Based on verified PAU/ICAR agricultural records relevant to your question:\n\n",
        }[language]

        blocks = [build_localized_explanation(d, language) for d in diseases[:2]]
        return intro + "\n\n".join(blocks)
