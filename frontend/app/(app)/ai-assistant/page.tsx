"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bookmark,
  BookOpen,
  Check,
  Copy,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/chat/markdown-renderer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiClient } from "@/services/api";
import type { ChatMessage, Conversation, StudyDocument, Subject } from "@/types";

const EXPLANATION_MODES = [
  { value: "simple_words", label: "Simple Words" },
  { value: "beginner_level", label: "Beginner Level" },
  { value: "detailed_explanation", label: "Detailed Explanation" },
  { value: "real_life_examples", label: "Real-Life Examples" },
  { value: "exam_preparation", label: "Exam Preparation" },
  { value: "short_notes", label: "Short Notes" },
  { value: "step_by_step_solution", label: "Step-by-Step Solution" },
];

export default function AiAssistantPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvoId, setActiveConvoId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [subjectId, setSubjectId] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [mode, setMode] = useState("simple_words");
  const [prompt, setPrompt] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const [subjs, docs, convos] = await Promise.all([
        apiClient.listSubjects(null),
        apiClient.listDocuments(null),
        apiClient.listConversations(null),
      ]);
      setSubjects(subjs);
      setDocuments(docs.filter((d) => d.status === "completed"));
      setConversations(convos);
    } catch {
      // Handled when user sends or retries
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  async function selectConversation(id: string) {
    setActiveConvoId(id);
    setError(null);
    try {
      const msgs = await apiClient.getConversationMessages(null, id);
      setMessages(msgs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load conversation.");
    }
  }

  function startNewConversation() {
    setActiveConvoId(undefined);
    setMessages([]);
    setError(null);
  }

  async function sendMessage(customPrompt?: string) {
    const text = (customPrompt ?? prompt).trim();
    if (!text || sending) return;

    setSending(true);
    setError(null);
    if (!customPrompt) setPrompt("");

    const optimisticUser: ChatMessage = {
      id: `tmp-${Date.now()}`,
      conversation_id: activeConvoId || "pending",
      role: "user",
      content: text,
      citations: null,
      mode,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await apiClient.sendChat(null, {
        prompt: text,
        conversation_id: activeConvoId,
        subject_id: subjectId || undefined,
        document_id: documentId || undefined,
        mode,
      });
      setActiveConvoId(res.conversation_id);
      setMessages((prev) => [...prev, res.message]);
      const convos = await apiClient.listConversations(null);
      setConversations(convos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to get AI response.");
    } finally {
      setSending(false);
    }
  }

  async function handleClearConversation() {
    if (!activeConvoId) {
      setMessages([]);
      return;
    }
    await apiClient.deleteConversation(null, activeConvoId);
    setActiveConvoId(undefined);
    setMessages([]);
    setConversations((prev) => prev.filter((c) => c.id !== activeConvoId));
  }

  async function handleSaveAnswer(msg: ChatMessage) {
    await apiClient.saveMaterial(null, {
      item_type: "explanation",
      item_id: msg.id,
      title: msg.content.slice(0, 60).replace(/[#*\n]/g, " ").trim() || "AI Explanation",
      subject_id: subjectId || undefined,
    });
    setSavedId(msg.id);
    setTimeout(() => setSavedId(null), 2000);
  }

  function handleCopy(msg: ChatMessage) {
    void navigator.clipboard.writeText(msg.content);
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  const lastUserPrompt = [...messages].reverse().find((m) => m.role === "user")?.content;

  return (
    <div className="mx-auto flex h-[calc(100vh-7.5rem)] max-w-7xl flex-col gap-4 lg:flex-row">
      {/* History Sidebar */}
      <Card className="flex w-full shrink-0 flex-col p-3 lg:w-64">
        <Button onClick={startNewConversation} className="mb-3 w-full" size="sm">
          <MessageSquarePlus className="h-4 w-4" />
          New Conversation
        </Button>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <p className="p-3 text-center text-xs text-ink-secondary">
              No previous chats yet.
            </p>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => selectConversation(c.id)}
                className={`w-full truncate rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                  activeConvoId === c.id
                    ? "bg-primary-light text-primary"
                    : "text-ink-secondary hover:bg-canvas hover:text-ink-primary"
                }`}
              >
                {c.title}
              </button>
            ))
          )}
        </div>
      </Card>

      {/* Main Chat Panel */}
      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Selectors Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface p-3">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={documentId}
            onChange={(e) => setDocumentId(e.target.value)}
            className="max-w-[200px] rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
          >
            <option value="">All Uploaded Docs</option>
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>

          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="rounded-lg border border-border bg-primary-light px-2.5 py-1.5 text-xs font-medium text-primary-dark"
          >
            {EXPLANATION_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                Mode: {m.label}
              </option>
            ))}
          </select>

          <div className="ml-auto flex items-center gap-1.5">
            {lastUserPrompt && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => sendMessage(lastUserPrompt)}
                disabled={sending}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleClearConversation}>
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-canvas p-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-light text-primary">
                <BookOpen className="h-6 w-6" />
              </div>
              <h2 className="text-base font-semibold text-primary-dark">
                Ask Your AI Study Assistant
              </h2>
              <p className="mt-1 max-w-md text-xs text-ink-secondary">
                Select a subject or uploaded PDF above, choose an explanation mode, and
                ask any question. Answers cite exact document pages when available.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-3xl rounded-xl p-4 ${
                    msg.role === "user"
                      ? "bg-primary text-white"
                      : "border border-border bg-surface text-ink-primary"
                  }`}
                >
                  {msg.role === "user" ? (
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="space-y-3">
                      <MarkdownRenderer content={msg.content} />

                      {/* Citations */}
                      {msg.citations && msg.citations.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 border-t border-border pt-2">
                          {msg.citations.map((c, idx) => (
                            <span
                              key={`${c.document_id}-${c.page_number}-${idx}`}
                              className="rounded-md bg-primary-light px-2 py-0.5 text-[11px] font-medium text-primary-dark"
                            >
                              {c.document_title}, p. {c.page_number}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="border-t border-border pt-2">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                            General Knowledge
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => handleCopy(msg)}
                          className="inline-flex items-center gap-1 text-xs text-ink-secondary hover:text-primary"
                        >
                          {copiedId === msg.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          Copy
                        </button>
                        <button
                          onClick={() => handleSaveAnswer(msg)}
                          className="inline-flex items-center gap-1 text-xs text-ink-secondary hover:text-primary"
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          {savedId === msg.id ? "Saved!" : "Save Answer"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex justify-start">
              <div className="rounded-xl border border-border bg-surface px-4 py-3 text-xs text-ink-secondary">
                Searching study materials and generating explanation...
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Input */}
        <div className="flex items-center gap-2 border-t border-border bg-surface p-3">
          <input
            type="text"
            placeholder="Ask a question (e.g., Explain Laws of Motion in simple words with examples)..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            className="flex-1 rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <Button onClick={() => sendMessage()} disabled={sending || !prompt.trim()}>
            <Send className="h-4 w-4" />
            Send
          </Button>
        </div>
      </Card>
    </div>
  );
}
