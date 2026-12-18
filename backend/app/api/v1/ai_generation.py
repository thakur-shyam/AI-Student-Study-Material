from typing import List
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.entities import (
    ArchitectureDiagram,
    Diagram,
    GeneratedNote,
    User,
    Wireframe,
)
from app.schemas.features import (
    ArchitectureGenerateRequest,
    ArchitectureRead,
    Citation,
    DiagramGenerateRequest,
    DiagramRead,
    ExplainRequest,
    NoteRead,
    NotesGenerateRequest,
    NoteUpdateRequest,
    PyqSolveRequest,
    PyqSolveResponse,
    WireframeGenerateRequest,
    WireframeRead,
)
from app.services.ai.providers import get_ai_service
from app.services.diagrams.generator import (
    generate_architecture_payload,
    generate_diagram_payload,
)
from app.services.notes.pdf_export import build_notes_pdf
from app.services.rag.retriever import retrieve_relevant_chunks
from app.services.wireframes.generator import generate_wireframe_payload

router = APIRouter(tags=["AI Generation & Study Tools"])


@router.post("/ai/explain")
def explain_topic(
    payload: ExplainRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    ai = get_ai_service()
    chunks = retrieve_relevant_chunks(
        db=db,
        ai_service=ai,
        user_id=current_user.id,
        query=payload.topic,
        subject_id=payload.subject_id,
        document_id=payload.document_id,
        top_k=5,
    )
    context = "\n\n".join(
        f"[{c.document_title}, p. {c.page_number}]: {c.content}" for c in chunks
    )
    prompt = f"Context:\n{context}\n\nExplain: {payload.topic}" if context else payload.topic
    answer = ai.generate_text(
        prompt,
        system_prompt=f"Explain clearly in '{payload.mode}' mode using Markdown and KaTeX formulas.",
    )
    return {
        "topic": payload.topic,
        "explanation": answer,
        "citations": [
            {"document_id": c.document_id, "document_title": c.document_title, "page_number": c.page_number}
            for c in chunks
        ],
    }


@router.post("/ai/notes", response_model=NoteRead, status_code=status.HTTP_201_CREATED)
def generate_study_notes(
    payload: NotesGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> GeneratedNote:
    ai = get_ai_service()
    chunks = retrieve_relevant_chunks(
        db=db,
        ai_service=ai,
        user_id=current_user.id,
        query=payload.topic,
        subject_id=payload.subject_id,
        document_id=payload.document_id,
        top_k=6,
    )
    context = "\n\n".join(
        f"[{c.document_title}, p. {c.page_number}]: {c.content}" for c in chunks
    )
    system = (
        f"Generate structured '{payload.note_type}' study notes in Markdown with sections: "
        "Title, Introduction, Key Definitions, Main Concepts, Examples, Important Formulas (KaTeX), "
        "Exam Points, and Summary."
    )
    user_prompt = f"Source Material:\n{context}\n\nTopic: {payload.topic}" if context else payload.topic
    md = ai.generate_text(user_prompt, system_prompt=system, temperature=0.25, max_tokens=2500)

    note = GeneratedNote(
        user_id=current_user.id,
        subject_id=payload.subject_id or None,
        document_id=payload.document_id or None,
        note_type=payload.note_type,
        title=f"{payload.topic[:80]} ({payload.note_type.replace('_', ' ').title()})",
        content_markdown=md,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@router.get("/notes", response_model=List[NoteRead])
def list_notes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[GeneratedNote]:
    return (
        db.query(GeneratedNote)
        .filter(GeneratedNote.user_id == current_user.id)
        .order_by(GeneratedNote.updated_at.desc())
        .all()
    )


@router.patch("/notes/{note_id}", response_model=NoteRead)
def update_note(
    note_id: str,
    payload: NoteUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> GeneratedNote:
    note = (
        db.query(GeneratedNote)
        .filter(GeneratedNote.id == note_id, GeneratedNote.user_id == current_user.id)
        .first()
    )
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found.")
    if payload.title is not None:
        note.title = payload.title.strip()
    if payload.content_markdown is not None:
        note.content_markdown = payload.content_markdown
    db.commit()
    db.refresh(note)
    return note


@router.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(
    note_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    note = (
        db.query(GeneratedNote)
        .filter(GeneratedNote.id == note_id, GeneratedNote.user_id == current_user.id)
        .first()
    )
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found.")
    db.delete(note)
    db.commit()


@router.get("/notes/{note_id}/pdf")
def export_note_pdf(
    note_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    note = (
        db.query(GeneratedNote)
        .filter(GeneratedNote.id == note_id, GeneratedNote.user_id == current_user.id)
        .first()
    )
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found.")
    pdf_bytes = build_notes_pdf(note.title, note.content_markdown)
    safe_name = "".join(c if c.isalnum() or c in " -_" else "_" for c in note.title)[:60]
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.pdf"'},
    )


@router.post("/ai/diagram", response_model=DiagramRead, status_code=status.HTTP_201_CREATED)
def generate_diagram(
    payload: DiagramGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Diagram:
    ai = get_ai_service()
    try:
        result = generate_diagram_payload(ai, payload.prompt, payload.diagram_type)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc

    diag = Diagram(
        user_id=current_user.id,
        subject_id=payload.subject_id or None,
        title=result["title"],
        diagram_type=result["diagram_type"],
        source_code=result["source_code"],
        explanation=result["explanation"],
    )
    db.add(diag)
    db.commit()
    db.refresh(diag)
    return diag


@router.get("/diagrams", response_model=List[DiagramRead])
def list_diagrams(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[Diagram]:
    return (
        db.query(Diagram)
        .filter(Diagram.user_id == current_user.id)
        .order_by(Diagram.created_at.desc())
        .all()
    )


@router.post("/ai/wireframe", response_model=WireframeRead, status_code=status.HTTP_201_CREATED)
def generate_wireframe(
    payload: WireframeGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Wireframe:
    ai = get_ai_service()
    result = generate_wireframe_payload(ai, payload.prompt, payload.layout_type)
    wf = Wireframe(
        user_id=current_user.id,
        title=result["title"],
        layout_type=result["layout_type"],
        layout_spec=result["layout_spec"],
        svg_markup=result["svg_markup"],
        description=result["description"],
    )
    db.add(wf)
    db.commit()
    db.refresh(wf)
    return wf


@router.get("/wireframes", response_model=List[WireframeRead])
def list_wireframes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[Wireframe]:
    return (
        db.query(Wireframe)
        .filter(Wireframe.user_id == current_user.id)
        .order_by(Wireframe.created_at.desc())
        .all()
    )


@router.post("/ai/architecture", response_model=ArchitectureRead, status_code=status.HTTP_201_CREATED)
def generate_architecture(
    payload: ArchitectureGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ArchitectureDiagram:
    ai = get_ai_service()
    try:
        result = generate_architecture_payload(ai, payload.prompt, payload.arch_type)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc

    arch = ArchitectureDiagram(
        user_id=current_user.id,
        title=result["title"],
        arch_type=result["arch_type"],
        mermaid_code=result["mermaid_code"],
        explanation=result["explanation"],
    )
    db.add(arch)
    db.commit()
    db.refresh(arch)
    return arch


@router.get("/architecture", response_model=List[ArchitectureRead])
def list_architectures(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[ArchitectureDiagram]:
    return (
        db.query(ArchitectureDiagram)
        .filter(ArchitectureDiagram.user_id == current_user.id)
        .order_by(ArchitectureDiagram.created_at.desc())
        .all()
    )


@router.post("/ai/pyq", response_model=PyqSolveResponse)
def solve_pyq(
    payload: PyqSolveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> PyqSolveResponse:
    ai = get_ai_service()
    chunks = retrieve_relevant_chunks(
        db=db,
        ai_service=ai,
        user_id=current_user.id,
        query=payload.question,
        subject_id=payload.subject_id,
        document_id=payload.document_id,
        top_k=5,
    )
    context = "\n\n".join(
        f"[{c.document_title}, p. {c.page_number}]: {c.content}" for c in chunks
    )
    system = (
        f"You are an exam tutor. Write a {payload.marks}-mark exam-oriented answer in Markdown with: "
        "Introduction, Main Explanation / Step-by-Step Solution, Examples or Formulas (KaTeX), "
        "Important Scoring Points, and Conclusion. Cite uploaded sources inline if provided."
    )
    user_prompt = (
        f"Uploaded Reference Material:\n{context}\n\nQuestion ({payload.marks} Marks):\n{payload.question}"
        if context
        else f"Question ({payload.marks} Marks):\n{payload.question}\n(Note: No matching uploaded PDF excerpt found; answer using general academic knowledge.)"
    )
    answer = ai.generate_text(user_prompt, system_prompt=system, temperature=0.25, max_tokens=2200)
    return PyqSolveResponse(
        question=payload.question,
        marks=payload.marks,
        answer_markdown=answer,
        citations=[
            Citation(
                document_id=c.document_id,
                document_title=c.document_title,
                page_number=c.page_number,
                score=round(c.score, 3),
            )
            for c in chunks
        ],
        used_uploaded_material=len(chunks) > 0,
    )
