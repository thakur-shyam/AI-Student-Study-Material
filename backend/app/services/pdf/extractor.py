import re
from dataclasses import dataclass
from pathlib import Path
from typing import List

from docx import Document as DocxDocument
from pypdf import PdfReader

from app.services.ai.providers import AIService


@dataclass
class ExtractedPage:
    page_number: int
    text: str
    is_scanned: bool


@dataclass
class TextChunk:
    page_number: int
    chunk_index: int
    content: str
    token_count: int


def clean_text(raw: str) -> str:
    text = raw.replace("\x00", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def extract_pages(file_path: Path, file_type: str, ai_service: AIService) -> List[ExtractedPage]:
    ext = file_type.lower().lstrip(".")
    pages: List[ExtractedPage] = []

    if ext == "txt":
        content = clean_text(file_path.read_text(encoding="utf-8", errors="ignore"))
        if content:
            pages.append(ExtractedPage(page_number=1, text=content, is_scanned=False))
        return pages

    if ext == "docx":
        doc = DocxDocument(str(file_path))
        paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        content = clean_text("\n\n".join(paragraphs))
        if content:
            pages.append(ExtractedPage(page_number=1, text=content, is_scanned=False))
        return pages

    if ext == "pdf":
        reader = PdfReader(str(file_path))
        scanned_needed = True
        for idx, page in enumerate(reader.pages, start=1):
            extracted = clean_text(page.extract_text() or "")
            is_scanned = len(extracted) < 20
            if not is_scanned:
                scanned_needed = False
            pages.append(
                ExtractedPage(page_number=idx, text=extracted, is_scanned=is_scanned)
            )

        if scanned_needed and pages:
            ocr_text = clean_text(ai_service.ocr_pdf_with_gemini(file_path.read_bytes()))
            if ocr_text:
                return [ExtractedPage(page_number=1, text=ocr_text, is_scanned=True)]

        return pages

    raise ValueError(f"Unsupported file type: {file_type}")


def chunk_pages(
    pages: List[ExtractedPage],
    chunk_size_words: int = 220,
    overlap_words: int = 40,
) -> List[TextChunk]:
    chunks: List[TextChunk] = []
    chunk_idx = 0

    for page in pages:
        if not page.text.strip():
            continue
        words = page.text.split()
        if not words:
            continue

        start = 0
        while start < len(words):
            end = min(start + chunk_size_words, len(words))
            segment = " ".join(words[start:end])
            chunks.append(
                TextChunk(
                    page_number=page.page_number,
                    chunk_index=chunk_idx,
                    content=segment,
                    token_count=len(words[start:end]),
                )
            )
            chunk_idx += 1
            if end == len(words):
                break
            start = max(0, end - overlap_words)

    return chunks
