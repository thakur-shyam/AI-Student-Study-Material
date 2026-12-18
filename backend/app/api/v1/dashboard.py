from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.entities import (
    ArchitectureDiagram,
    Conversation,
    Diagram,
    Document,
    GeneratedNote,
    Subject,
    User,
    Wireframe,
)
from app.schemas.common import DashboardSummary, RecentItem

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DashboardSummary:
    uid = current_user.id

    total_subjects = db.query(Subject).filter(Subject.user_id == uid).count()
    total_documents = db.query(Document).filter(Document.user_id == uid).count()
    total_conversations = db.query(Conversation).filter(Conversation.user_id == uid).count()
    total_saved_notes = db.query(GeneratedNote).filter(GeneratedNote.user_id == uid).count()
    total_diagrams = (
        db.query(Diagram).filter(Diagram.user_id == uid).count()
        + db.query(Wireframe).filter(Wireframe.user_id == uid).count()
        + db.query(ArchitectureDiagram).filter(ArchitectureDiagram.user_id == uid).count()
    )

    docs = (
        db.query(Document)
        .filter(Document.user_id == uid)
        .order_by(Document.created_at.desc())
        .limit(5)
        .all()
    )
    convos = (
        db.query(Conversation)
        .filter(Conversation.user_id == uid)
        .order_by(Conversation.created_at.desc())
        .limit(5)
        .all()
    )
    diags = (
        db.query(Diagram)
        .filter(Diagram.user_id == uid)
        .order_by(Diagram.created_at.desc())
        .limit(5)
        .all()
    )

    return DashboardSummary(
        total_subjects=total_subjects,
        total_documents=total_documents,
        total_conversations=total_conversations,
        total_saved_notes=total_saved_notes,
        total_diagrams=total_diagrams,
        recent_materials=[
            RecentItem(id=d.id, title=d.title, subtitle=f"{d.file_type.upper()} • {d.status}", created_at=d.created_at)
            for d in docs
        ],
        recent_conversations=[
            RecentItem(id=c.id, title=c.title, subtitle="AI Study Assistant", created_at=c.created_at)
            for c in convos
        ],
        recent_diagrams=[
            RecentItem(id=g.id, title=g.title, subtitle=g.diagram_type, created_at=g.created_at)
            for g in diags
        ],
    )
