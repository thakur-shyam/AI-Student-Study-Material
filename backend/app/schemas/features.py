from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class ChapterCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    order_index: int = 0


class ChapterRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    subject_id: str
    title: str
    order_index: int
    created_at: datetime


class DocumentRename(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    subject_id: Optional[str]
    chapter_id: Optional[str]
    title: str
    file_name: str
    file_type: str
    doc_type: str
    file_size_bytes: int
    page_count: int
    status: str
    error_message: Optional[str]
    created_at: datetime
    updated_at: datetime


class DocumentStatusRead(BaseModel):
    id: str
    status: str
    page_count: int
    error_message: Optional[str]


class Citation(BaseModel):
    document_id: str
    document_title: str
    page_number: int
    score: float


class ChatRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=4000)
    conversation_id: Optional[str] = None
    subject_id: Optional[str] = None
    document_id: Optional[str] = None
    chapter_id: Optional[str] = None
    mode: str = "simple_words"


class MessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    conversation_id: str
    role: str
    content: str
    citations: Optional[Any]
    mode: Optional[str]
    created_at: datetime


class ChatResponse(BaseModel):
    conversation_id: str
    message: MessageRead
    used_uploaded_material: bool


class ConversationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    subject_id: Optional[str]
    title: str
    created_at: datetime
    updated_at: datetime


class ExplainRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=2000)
    subject_id: Optional[str] = None
    document_id: Optional[str] = None
    mode: str = "simple_words"


class NotesGenerateRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=1000)
    note_type: str = "chapter_notes"
    subject_id: Optional[str] = None
    document_id: Optional[str] = None


class NoteUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    content_markdown: Optional[str] = None


class NoteRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    subject_id: Optional[str]
    document_id: Optional[str]
    note_type: str
    title: str
    content_markdown: str
    created_at: datetime
    updated_at: datetime


class DiagramGenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=2000)
    diagram_type: str = "auto"
    subject_id: Optional[str] = None


class DiagramRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    subject_id: Optional[str]
    title: str
    diagram_type: str
    source_code: str
    explanation: str
    created_at: datetime


class WireframeGenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=2000)
    layout_type: str = "dashboard"


class WireframeRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    layout_type: str
    layout_spec: Dict[str, Any]
    svg_markup: str
    description: str
    created_at: datetime


class ArchitectureGenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=2000)
    arch_type: str = "web_application"


class ArchitectureRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    arch_type: str
    mermaid_code: str
    explanation: str
    created_at: datetime


class PyqSolveRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=3000)
    marks: int = 5
    subject_id: Optional[str] = None
    document_id: Optional[str] = None


class PyqSolveResponse(BaseModel):
    question: str
    marks: int
    answer_markdown: str
    citations: List[Citation]
    used_uploaded_material: bool


class SavedCreateRequest(BaseModel):
    item_type: str
    item_id: str
    title: str
    subject_id: Optional[str] = None


class SavedRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    subject_id: Optional[str]
    item_type: str
    item_id: str
    title: str
    created_at: datetime
