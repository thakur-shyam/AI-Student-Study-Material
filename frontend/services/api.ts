import type {
  ArchitectureItem,
  Chapter,
  ChatMessage,
  ChatResponse,
  Conversation,
  DashboardSummary,
  DiagramItem,
  GeneratedNote,
  PyqSolveResponse,
  SavedMaterial,
  StudyDocument,
  Subject,
  WireframeItem,
} from "@/types";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function apiFetch<T>(
  path: string,
  token: string | null,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "API request failed");
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export const apiClient = {
  getDashboardSummary: (token: string | null) =>
    apiFetch<DashboardSummary>("/api/v1/dashboard/summary", token),

  listSubjects: (token: string | null) =>
    apiFetch<Subject[]>("/api/v1/subjects", token),
  createSubject: (token: string | null, payload: { name: string; description?: string }) =>
    apiFetch<Subject>("/api/v1/subjects", token, { method: "POST", body: JSON.stringify(payload) }),
  deleteSubject: (token: string | null, id: string) =>
    apiFetch<void>(`/api/v1/subjects/${id}`, token, { method: "DELETE" }),

  listChapters: (token: string | null, subjectId: string) =>
    apiFetch<Chapter[]>(`/api/v1/subjects/${subjectId}/chapters`, token),
  createChapter: (token: string | null, subjectId: string, payload: { title: string; order_index?: number }) =>
    apiFetch<Chapter>(`/api/v1/subjects/${subjectId}/chapters`, token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listDocuments: (token: string | null, params?: { subject_id?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.subject_id) qs.set("subject_id", params.subject_id);
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<StudyDocument[]>(`/api/v1/documents${suffix}`, token);
  },
  uploadDocument: (token: string | null, formData: FormData) =>
    apiFetch<StudyDocument>("/api/v1/documents/upload", token, {
      method: "POST",
      body: formData,
    }),
  renameDocument: (token: string | null, id: string, title: string) =>
    apiFetch<StudyDocument>(`/api/v1/documents/${id}`, token, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    }),
  deleteDocument: (token: string | null, id: string) =>
    apiFetch<void>(`/api/v1/documents/${id}`, token, { method: "DELETE" }),

  sendChat: (
    token: string | null,
    payload: {
      prompt: string;
      conversation_id?: string;
      subject_id?: string;
      document_id?: string;
      chapter_id?: string;
      mode?: string;
    }
  ) =>
    apiFetch<ChatResponse>("/api/v1/chat", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listConversations: (token: string | null) =>
    apiFetch<Conversation[]>("/api/v1/chat/history", token),
  getConversationMessages: (token: string | null, conversationId: string) =>
    apiFetch<ChatMessage[]>(`/api/v1/chat/${conversationId}`, token),
  deleteConversation: (token: string | null, conversationId: string) =>
    apiFetch<void>(`/api/v1/chat/${conversationId}`, token, { method: "DELETE" }),

  generateNotes: (
    token: string | null,
    payload: { topic: string; note_type: string; subject_id?: string; document_id?: string }
  ) =>
    apiFetch<GeneratedNote>("/api/v1/ai/notes", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listNotes: (token: string | null) =>
    apiFetch<GeneratedNote[]>("/api/v1/notes", token),
  updateNote: (token: string | null, id: string, payload: { title?: string; content_markdown?: string }) =>
    apiFetch<GeneratedNote>(`/api/v1/notes/${id}`, token, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteNote: (token: string | null, id: string) =>
    apiFetch<void>(`/api/v1/notes/${id}`, token, { method: "DELETE" }),

  generateDiagram: (
    token: string | null,
    payload: { prompt: string; diagram_type: string; subject_id?: string }
  ) =>
    apiFetch<DiagramItem>("/api/v1/ai/diagram", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listDiagrams: (token: string | null) =>
    apiFetch<DiagramItem[]>("/api/v1/diagrams", token),

  generateWireframe: (
    token: string | null,
    payload: { prompt: string; layout_type: string }
  ) =>
    apiFetch<WireframeItem>("/api/v1/ai/wireframe", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listWireframes: (token: string | null) =>
    apiFetch<WireframeItem[]>("/api/v1/wireframes", token),

  generateArchitecture: (
    token: string | null,
    payload: { prompt: string; arch_type: string }
  ) =>
    apiFetch<ArchitectureItem>("/api/v1/ai/architecture", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listArchitectures: (token: string | null) =>
    apiFetch<ArchitectureItem[]>("/api/v1/architecture", token),

  solvePyq: (
    token: string | null,
    payload: { question: string; marks: number; subject_id?: string; document_id?: string }
  ) =>
    apiFetch<PyqSolveResponse>("/api/v1/ai/pyq", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listSaved: (
    token: string | null,
    params?: { item_type?: string; subject_id?: string; search?: string }
  ) => {
    const qs = new URLSearchParams();
    if (params?.item_type) qs.set("item_type", params.item_type);
    if (params?.subject_id) qs.set("subject_id", params.subject_id);
    if (params?.search) qs.set("search", params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiFetch<SavedMaterial[]>(`/api/v1/saved${suffix}`, token);
  },
  saveMaterial: (
    token: string | null,
    payload: { item_type: string; item_id: string; title: string; subject_id?: string }
  ) =>
    apiFetch<SavedMaterial>("/api/v1/saved", token, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteSaved: (token: string | null, id: string) =>
    apiFetch<void>(`/api/v1/saved/${id}`, token, { method: "DELETE" }),
};
