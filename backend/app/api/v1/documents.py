from pathlib import Path
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.security import get_current_user
from app.database.session import get_db
from app.models.entities import Document, DocumentChunk, DocumentEmbedding, DocumentPage, User
from app.schemas.features import DocumentRead, DocumentRename, DocumentStatusRead
from app.services.ai.providers import get_ai_service
from app.services.pdf.extractor import chunk_pages, extract_pages

router = APIRouter(prefix="/documents", tags=["Documents"])

ALLOWED_EXTENSIONS = {"pdf", "txt", "docx"}


@router.post("/upload", response_model=DocumentRead, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    title: Optional[str] = Form(default=None),
    subject_id: Optional[str] = Form(default=None),
    chapter_id: Optional[str] = Form(default=None),
    doc_type: str = Form(default="study_material"),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
    current_user: User = Depends(get_current_user),
) -> Document:
    filename = file.filename or "document"
    ext = Path(filename).suffix.lower().lstrip(".")
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '.{ext}'. Allowed types: PDF, TXT, DOCX.",
        )

    raw_bytes = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if not raw_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds {settings.MAX_UPLOAD_SIZE_MB} MB limit.",
        )

    user_dir = Path(settings.LOCAL_STORAGE_PATH) / current_user.id
    user_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4()}.{ext}"
    storage_path = user_dir / stored_name
    storage_path.write_bytes(raw_bytes)

    doc = Document(
        user_id=current_user.id,
        subject_id=subject_id or None,
        chapter_id=chapter_id or None,
        title=(title or Path(filename).stem).strip(),
        file_name=filename,
        file_type=ext,
        doc_type=doc_type,
        storage_path=str(storage_path),
        file_size_bytes=len(raw_bytes),
        status="processing",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    ai_service = get_ai_service()
    try:
        pages = extract_pages(storage_path, ext, ai_service)
        if not any(p.text.strip() for p in pages):
            doc.status = "failed"
            doc.error_message = "No readable text found in document (empty or unreadable scan)."
            db.commit()
            db.refresh(doc)
            return doc

        doc.page_count = len(pages)
        for p in pages:
            db.add(
                DocumentPage(
                    document_id=doc.id,
                    page_number=p.page_number,
                    raw_text=p.text,
                    is_scanned=p.is_scanned,
                )
            )

        chunks = chunk_pages(pages)
        vectors = ai_service.embed_texts([c.content for c in chunks])
        for c, vec in zip(chunks, vectors):
            chunk_row = DocumentChunk(
                user_id=current_user.id,
                document_id=doc.id,
                page_number=c.page_number,
                chunk_index=c.chunk_index,
                content=c.content,
                token_count=c.token_count,
            )
            db.add(chunk_row)
            db.flush()
            db.add(
                DocumentEmbedding(
                    chunk_id=chunk_row.id,
                    user_id=current_user.id,
                    embedding=vec,
                    model_name=settings.EMBEDDING_MODEL,
                )
            )

        doc.status = "completed"
        db.commit()
        db.refresh(doc)
    except Exception as exc:
        doc.status = "failed"
        doc.error_message = str(exc)
        db.commit()
        db.refresh(doc)

    return doc


@router.get("", response_model=List[DocumentRead])
def list_documents(
    subject_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[Document]:
    q = db.query(Document).filter(Document.user_id == current_user.id)
    if subject_id:
        q = q.filter(Document.subject_id == subject_id)
    if search:
        q = q.filter(Document.title.ilike(f"%{search.strip()}%"))
    return q.order_by(Document.created_at.desc()).all()


@router.get("/{document_id}", response_model=DocumentRead)
def get_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Document:
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    return doc


@router.patch("/{document_id}", response_model=DocumentRead)
def rename_document(
    document_id: str,
    payload: DocumentRename,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Document:
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    doc.title = payload.title.strip()
    db.commit()
    db.refresh(doc)
    return doc


@router.get("/{document_id}/status", response_model=DocumentStatusRead)
def get_document_status(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DocumentStatusRead:
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    return DocumentStatusRead(
        id=doc.id,
        status=doc.status,
        page_count=doc.page_count,
        error_message=doc.error_message,
    )


@router.get("/{document_id}/file")
def download_or_preview_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FileResponse:
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    path = Path(doc.storage_path)
    if not path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored file not found.")
    return FileResponse(path=path, filename=doc.file_name)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    path = Path(doc.storage_path)
    if path.exists():
        path.unlink(missing_ok=True)
    db.delete(doc)
    db.commit()
