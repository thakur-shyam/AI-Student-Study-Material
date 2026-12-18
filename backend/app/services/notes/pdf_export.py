import io
import re
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer


def build_notes_pdf(title: str, markdown_content: str) -> bytes:
    """Renders study notes into a clean downloadable PDF using ReportLab."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=0.8 * inch,
        rightMargin=0.8 * inch,
        topMargin=0.8 * inch,
        bottomMargin=0.8 * inch,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "StudyTitle",
        parent=styles["Heading1"],
        fontSize=18,
        spaceAfter=12,
        textColor="#172554",
    )
    h2_style = ParagraphStyle(
        "StudyH2",
        parent=styles["Heading2"],
        fontSize=13,
        spaceBefore=10,
        spaceAfter=6,
        textColor="#2563EB",
    )
    body_style = ParagraphStyle(
        "StudyBody",
        parent=styles["BodyText"],
        fontSize=10.5,
        leading=15,
        spaceAfter=6,
        textColor="#1E293B",
    )

    story = [Paragraph(_escape_xml(title), title_style), Spacer(1, 8)]

    for raw_line in markdown_content.splitlines():
        line = raw_line.strip()
        if not line:
            story.append(Spacer(1, 6))
            continue
        if line.startswith("# "):
            story.append(Paragraph(_escape_xml(line[2:].strip()), title_style))
        elif line.startswith("## ") or line.startswith("### "):
            cleaned = re.sub(r"^#{2,3}\s+", "", line)
            story.append(Paragraph(_escape_xml(cleaned), h2_style))
        elif line.startswith("- ") or line.startswith("* "):
            story.append(Paragraph(f"&bull; {_escape_xml(line[2:].strip())}", body_style))
        else:
            cleaned = re.sub(r"\*\*(.*?)\*\*", r"<b>\1</b>", _escape_xml(line))
            story.append(Paragraph(cleaned, body_style))

    doc.build(story)
    return buffer.getvalue()


def _escape_xml(text: str) -> str:
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )
