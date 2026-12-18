export interface RecentItem {
  id: string;
  title: string;
  subtitle: string;
  created_at: string;
}

export interface DashboardSummary {
  total_subjects: number;
  total_documents: number;
  total_conversations: number;
  total_saved_notes: number;
  total_diagrams: number;
  recent_materials: RecentItem[];
  recent_conversations: RecentItem[];
  recent_diagrams: RecentItem[];
}

export interface Subject {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Chapter {
  id: string;
  subject_id: string;
  title: string;
  order_index: number;
  created_at: string;
}

export interface StudyDocument {
  id: string;
  subject_id: string | null;
  chapter_id: string | null;
  title: string;
  file_name: string;
  file_type: string;
  doc_type: string;
  file_size_bytes: number;
  page_count: number;
  status: string;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface Citation {
  document_id: string;
  document_title: string;
  page_number: number;
  score: number;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  citations: Citation[] | null;
  mode: string | null;
  created_at: string;
}

export interface ChatResponse {
  conversation_id: string;
  message: ChatMessage;
  used_uploaded_material: boolean;
}

export interface Conversation {
  id: string;
  subject_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface GeneratedNote {
  id: string;
  subject_id: string | null;
  document_id: string | null;
  note_type: string;
  title: string;
  content_markdown: string;
  created_at: string;
  updated_at: string;
}

export interface DiagramItem {
  id: string;
  subject_id: string | null;
  title: string;
  diagram_type: string;
  source_code: string;
  explanation: string;
  created_at: string;
}

export interface WireframeItem {
  id: string;
  title: string;
  layout_type: string;
  layout_spec: Record<string, unknown>;
  svg_markup: string;
  description: string;
  created_at: string;
}

export interface ArchitectureItem {
  id: string;
  title: string;
  arch_type: string;
  mermaid_code: string;
  explanation: string;
  created_at: string;
}

export interface PyqSolveResponse {
  question: string;
  marks: number;
  answer_markdown: string;
  citations: Citation[];
  used_uploaded_material: boolean;
}

export interface SavedMaterial {
  id: string;
  subject_id: string | null;
  item_type: string;
  item_id: string;
  title: string;
  created_at: string;
}
