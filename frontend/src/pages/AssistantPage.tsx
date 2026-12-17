import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bot, Send, ShieldAlert, User as UserIcon, WifiOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { useToast } from "../context/ToastContext";
import { assistantApi } from "../services/api";
import type { ChatMessage } from "../types";

export const AssistantPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const diagnosisIdParam = searchParams.get("diagnosisId");
  const diagnosisId = diagnosisIdParam ? Number(diagnosisIdParam) : undefined;

  const { isOnline } = useAuth();
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [sessionId, setSessionId] = useState<number | undefined>(undefined);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [disclaimer, setDisclaimer] = useState<string>("");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !isOnline) return;

    setSending(true);
    try {
      const res = await assistantApi.chat({
        message: trimmed,
        language,
        session_id: sessionId,
        diagnosis_id: diagnosisId,
      });
      setSessionId(res.session_id);
      setMessages(res.messages);
      setDisclaimer(res.disclaimer);
      setInput("");
    } catch (err: any) {
      showToast(err?.response?.data?.detail || "Could not reach AI assistant.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-900 sm:text-3xl">{t.assistant.title}</h1>
        <p className="mt-1 text-sm text-gray-600">{t.assistant.subtitle}</p>
      </div>

      {!isOnline && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <WifiOff className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{t.assistant.offlineWarning}</p>
        </div>
      )}

      {/* Quick Prompts */}
      <div className="rounded-2xl border border-forest-100 bg-white p-4 shadow-sm">
        <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-forest-800">
          {t.assistant.quickPromptsTitle}
        </p>
        <div className="flex flex-wrap gap-2">
          {t.assistant.prompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={!isOnline || sending}
              onClick={() => void sendMessage(prompt)}
              className="rounded-xl border border-forest-200 bg-forest-50 px-3 py-2 text-left text-xs font-medium text-forest-900 transition hover:bg-forest-100 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Transcript */}
      <div className="min-h-[340px] space-y-4 rounded-3xl border border-forest-100 bg-white p-5 shadow-sm">
        {messages.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center text-center text-gray-500">
            <Bot className="mb-3 h-10 w-10 text-forest-700" />
            <p className="max-w-md text-sm">{t.assistant.subtitle}</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-800 text-harvest-400">
                  <Bot className="h-5 w-5" />
                </div>
              )}
              <div
                className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-forest-800 text-white"
                    : "border border-forest-100 bg-soil-bg text-gray-800"
                }`}
              >
                {msg.content}
              </div>
              {msg.role === "user" && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-100 text-forest-900">
                  <UserIcon className="h-5 w-5" />
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {disclaimer && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{disclaimer}</span>
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.assistant.placeholder}
          disabled={!isOnline || sending}
          className="flex-1 rounded-2xl border border-gray-300 bg-white px-4 py-3.5 text-base focus:border-forest-700 focus:outline-none disabled:bg-gray-100"
        />
        <button
          type="submit"
          disabled={!isOnline || sending || !input.trim()}
          className="inline-flex items-center gap-2 rounded-2xl bg-forest-800 px-5 py-3.5 text-base font-bold text-white hover:bg-forest-700 disabled:opacity-50"
        >
          <Send className="h-5 w-5" />
          <span className="hidden sm:inline">{t.assistant.send}</span>
        </button>
      </form>
    </div>
  );
};
