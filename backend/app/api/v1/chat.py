from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.session import get_db
from app.models.entities import Conversation, Message, User
from app.schemas.features import ChatRequest, ChatResponse, ConversationRead, MessageRead
from app.services.ai.providers import get_ai_service
from app.services.rag.retriever import retrieve_relevant_chunks

router = APIRouter(prefix="/chat", tags=["AI Chat"])

MODE_INSTRUCTIONS = {
    "simple_words": "Explain in simple, everyday words that a student can grasp immediately, with relatable real-life examples.",
    "beginner_level": "Assume zero prior background. Start from basic definitions and build up gently.",
    "detailed_explanation": "Provide a thorough, structured academic explanation with definitions, derivations/formulas (in KaTeX $$...$$), examples, and applications.",
    "real_life_examples": "Focus heavily on concrete real-world examples and analogies to illustrate the concept.",
    "exam_preparation": "Format for university/board exams: key definitions, formulas, bullet-point takeaways, and common exam traps.",
    "short_notes": "Provide concise, high-yield revision notes with bullet points and key formulas.",
    "step_by_step_solution": "Break down the explanation or problem into clear numbered steps with intermediate reasoning.",
}


@router.post("", response_model=ChatResponse)
def chat_with_assistant(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatResponse:
    ai = get_ai_service()

    convo: Conversation | None = None
    if payload.conversation_id:
        convo = (
            db.query(Conversation)
            .filter(Conversation.id == payload.conversation_id, Conversation.user_id == current_user.id)
            .first()
        )
        if not convo:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    else:
        convo = Conversation(
            user_id=current_user.id,
            subject_id=payload.subject_id or None,
            title=payload.prompt.strip()[:80],
        )
        db.add(convo)
        db.commit()
        db.refresh(convo)

    user_msg = Message(
        conversation_id=convo.id,
        role="user",
        content=payload.prompt.strip(),
        mode=payload.mode,
    )
    db.add(user_msg)
    db.commit()

    chunks = retrieve_relevant_chunks(
        db=db,
        ai_service=ai,
        user_id=current_user.id,
        query=payload.prompt,
        subject_id=payload.subject_id,
        document_id=payload.document_id,
        top_k=5,
    )

    mode_guide = MODE_INSTRUCTIONS.get(payload.mode, MODE_INSTRUCTIONS["simple_words"])
    used_material = len(chunks) > 0

    if used_material:
        context_block = "\n\n".join(
            f"[Source: {c.document_title}, Page {c.page_number}]\n{c.content}"
            for c in chunks
        )
        system_prompt = (
            "You are an AI personal teacher for students. Answer using the provided study material excerpts. "
            "Cite the exact document name and page number inline like (Source: <Document>, p. <Page>) when referencing them. "
            "Never invent page numbers. Use Markdown and KaTeX ($...$ or $$...$$) for math formulas. "
            f"Style: {mode_guide}"
        )
        user_prompt = f"Study Material Excerpts:\n{context_block}\n\nStudent Question:\n{payload.prompt}"
    else:
        system_prompt = (
            "You are an AI personal teacher for students. No matching excerpts were found in the student's uploaded documents, "
            "so begin your answer with a clear note: '> **General Knowledge:** No matching section was found in your uploaded study materials; this explanation uses general academic knowledge.' "
            "Never claim a statement came from an uploaded PDF or invent page numbers. Use Markdown and KaTeX ($...$ or $$...$$) for math formulas. "
            f"Style: {mode_guide}"
        )
        user_prompt = payload.prompt

    answer = ai.generate_text(user_prompt, system_prompt=system_prompt, temperature=0.3, max_tokens=2048)
    citations_json = [
        {
            "document_id": c.document_id,
            "document_title": c.document_title,
            "page_number": c.page_number,
            "score": round(c.score, 3),
        }
        for c in chunks
    ]

    assistant_msg = Message(
        conversation_id=convo.id,
        role="assistant",
        content=answer,
        citations=citations_json,
        mode=payload.mode,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return ChatResponse(
        conversation_id=convo.id,
        message=MessageRead.model_validate(assistant_msg),
        used_uploaded_material=used_material,
    )


@router.get("/history", response_model=List[ConversationRead])
def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[Conversation]:
    return (
        db.query(Conversation)
        .filter(Conversation.user_id == current_user.id)
        .order_by(Conversation.updated_at.desc())
        .all()
    )


@router.get("/{conversation_id}", response_model=List[MessageRead])
def get_conversation_messages(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[Message]:
    convo = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if not convo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    return (
        db.query(Message)
        .filter(Message.conversation_id == convo.id)
        .order_by(Message.created_at.asc())
        .all()
    )


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    convo = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if not convo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    db.delete(convo)
    db.commit()
