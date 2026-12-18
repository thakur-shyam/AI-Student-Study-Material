from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    clerk_user_id: str
    email: str
    full_name: str
    created_at: datetime


class SubjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)


class SubjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)


class SubjectRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    description: Optional[str]
    created_at: datetime
    updated_at: datetime


class RecentItem(BaseModel):
    id: str
    title: str
    subtitle: str
    created_at: datetime


class DashboardSummary(BaseModel):
    total_subjects: int
    total_documents: int
    total_conversations: int
    total_saved_notes: int
    total_diagrams: int
    recent_materials: List[RecentItem]
    recent_conversations: List[RecentItem]
    recent_diagrams: List[RecentItem]
