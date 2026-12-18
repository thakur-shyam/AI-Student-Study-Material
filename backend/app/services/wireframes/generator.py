import html
import json
import re
from typing import Any, Dict, List

from app.services.ai.providers import AIService
from app.services.diagrams.generator import strip_markdown_fences


def _esc(val: Any) -> str:
    return html.escape(str(val or ""))


def render_wireframe_svg(spec: Dict[str, Any]) -> str:
    """Deterministically renders a structured wireframe JSON spec into clean SVG."""
    layout_type = str(spec.get("layout_type", "dashboard")).lower()
    title = _esc(spec.get("title", "Application Wireframe"))
    nav_items: List[str] = [str(x) for x in spec.get("navigation", ["Home", "Explore", "Library", "Profile"])][:5]
    sections: List[Dict[str, Any]] = list(spec.get("sections", []))[:6]

    if layout_type == "mobile":
        return _render_mobile_svg(title, nav_items, sections)
    if layout_type in ("login", "register"):
        return _render_auth_svg(title, layout_type, spec)
    return _render_desktop_svg(title, nav_items, sections, layout_type)


def _render_desktop_svg(
    title: str,
    nav_items: List[str],
    sections: List[Dict[str, Any]],
    layout_type: str,
) -> str:
    has_sidebar = layout_type in ("dashboard", "admin")
    parts: List[str] = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" width="100%" height="auto">',
        '<rect width="960" height="600" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>',
        '<rect width="960" height="48" rx="12" fill="#F8FAFC" stroke="#E2E8F0"/>',
        '<circle cx="24" cy="24" r="6" fill="#94A3B8"/><circle cx="44" cy="24" r="6" fill="#CBD5E1"/><circle cx="64" cy="24" r="6" fill="#E2E8F0"/>',
        f'<text x="90" y="29" font-family="Inter, sans-serif" font-size="14" font-weight="700" fill="#172554">{title}</text>',
    ]

    content_x = 24
    content_w = 912

    if has_sidebar:
        parts.append('<rect x="0" y="48" width="200" height="552" fill="#F8FAFC" stroke="#E2E8F0"/>')
        for idx, item in enumerate(nav_items):
            y = 76 + idx * 42
            fill = "#EFF6FF" if idx == 0 else "#FFFFFF"
            stroke = "#2563EB" if idx == 0 else "#E2E8F0"
            tcolor = "#2563EB" if idx == 0 else "#475569"
            parts.append(f'<rect x="16" y="{y}" width="168" height="32" rx="6" fill="{fill}" stroke="{stroke}"/>')
            parts.append(f'<text x="28" y="{y + 20}" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="{tcolor}">{_esc(item[:20])}</text>')
        content_x = 224
        content_w = 712
    else:
        for idx, item in enumerate(nav_items):
            nx = 460 + idx * 96
            parts.append(f'<rect x="{nx}" y="12" width="84" height="24" rx="5" fill="#EFF6FF" stroke="#BFDBFE"/>')
            parts.append(f'<text x="{nx + 42}" y="28" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" fill="#1E40AF">{_esc(item[:11])}</text>')

    if not sections:
        sections = [
            {"name": "Hero / Summary", "components": ["Search Bar", "Primary CTA", "Status Badge"]},
            {"name": "Main Content Grid", "components": ["Card 1", "Card 2", "Card 3"]},
            {"name": "Activity / Table", "components": ["Row Item A", "Row Item B"]},
        ]

    y_cursor = 72
    row_h = max(110, min(160, int(500 / max(1, len(sections)))))
    for sec in sections[:3]:
        sname = _esc(sec.get("name", "Section"))
        comps = [str(c) for c in sec.get("components", ["Widget"])][:4]
        parts.append(f'<rect x="{content_x}" y="{y_cursor}" width="{content_w}" height="{row_h - 16}" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-dasharray="4 3"/>')
        parts.append(f'<text x="{content_x + 16}" y="{y_cursor + 24}" font-family="Inter, sans-serif" font-size="13" font-weight="700" fill="#1E293B">{sname}</text>')

        comp_w = int((content_w - 32 - (len(comps) - 1) * 12) / max(1, len(comps)))
        for ci, comp in enumerate(comps):
            cx = content_x + 16 + ci * (comp_w + 12)
            cy = y_cursor + 38
            ch = row_h - 68
            parts.append(f'<rect x="{cx}" y="{cy}" width="{comp_w}" height="{ch}" rx="6" fill="#EFF6FF" stroke="#93C5FD"/>')
            parts.append(f'<text x="{cx + comp_w // 2}" y="{cy + ch // 2 + 4}" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#1E40AF">{_esc(comp[:22])}</text>')

        y_cursor += row_h

    parts.append("</svg>")
    return "\n".join(parts)


def _render_auth_svg(title: str, layout_type: str, spec: Dict[str, Any]) -> str:
    heading = "Sign In" if layout_type == "login" else "Create Account"
    fields = spec.get("sections", [{}])[0].get("components", ["Email Address", "Password", "Submit Button"])
    parts = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" width="100%" height="auto">',
        '<rect width="960" height="600" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>',
        '<rect x="280" y="70" width="400" height="460" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>',
        f'<text x="480" y="118" text-anchor="middle" font-family="Inter, sans-serif" font-size="18" font-weight="700" fill="#172554">{title}</text>',
        f'<text x="480" y="144" text-anchor="middle" font-family="Inter, sans-serif" font-size="13" fill="#64748B">{heading}</text>',
    ]
    for idx, field in enumerate(fields[:5]):
        y = 175 + idx * 62
        is_btn = idx == len(fields[:5]) - 1 or "button" in str(field).lower() or "submit" in str(field).lower()
        fill = "#2563EB" if is_btn else "#F8FAFC"
        stroke = "#2563EB" if is_btn else "#CBD5E1"
        tcolor = "#FFFFFF" if is_btn else "#475569"
        parts.append(f'<rect x="320" y="{y}" width="320" height="42" rx="8" fill="{fill}" stroke="{stroke}"/>')
        parts.append(f'<text x="480" y="{y + 25}" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="{tcolor}">{_esc(field)}</text>')
    parts.append("</svg>")
    return "\n".join(parts)


def _render_mobile_svg(title: str, nav_items: List[str], sections: List[Dict[str, Any]]) -> str:
    parts = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 680" width="380" height="auto">',
        '<rect x="20" y="16" width="380" height="648" rx="32" fill="#FFFFFF" stroke="#1E293B" stroke-width="4"/>',
        '<rect x="150" y="28" width="120" height="12" rx="6" fill="#E2E8F0"/>',
        f'<text x="210" y="72" text-anchor="middle" font-family="Inter, sans-serif" font-size="15" font-weight="700" fill="#172554">{title[:26]}</text>',
    ]
    y = 94
    for sec in (sections or [{"name": "Overview", "components": ["Search", "Quick Card"]}])[:4]:
        parts.append(f'<rect x="44" y="{y}" width="332" height="104" rx="10" fill="#EFF6FF" stroke="#93C5FD"/>')
        parts.append(f'<text x="60" y="{y + 26}" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#1E40AF">{_esc(sec.get("name", "Card"))}</text>')
        comps = ", ".join(str(c) for c in sec.get("components", [])[:3])
        parts.append(f'<text x="60" y="{y + 54}" font-family="Inter, sans-serif" font-size="11" fill="#475569">{_esc(comps[:42])}</text>')
        y += 118

    parts.append('<rect x="36" y="592" width="348" height="48" rx="10" fill="#F8FAFC" stroke="#CBD5E1"/>')
    for idx, item in enumerate(nav_items[:4]):
        bx = 52 + idx * 84
        parts.append(f'<text x="{bx + 32}" y="620" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="#2563EB">{_esc(item[:9])}</text>')
    parts.append("</svg>")
    return "\n".join(parts)


def generate_wireframe_payload(
    ai: AIService,
    prompt: str,
    layout_type: str = "dashboard",
) -> Dict[str, Any]:
    system = (
        "You are a Senior UI/UX Product Designer. Design a structured wireframe specification for the user's request. "
        "Return ONLY valid JSON with keys:\n"
        "- title (string)\n"
        "- description (string)\n"
        "- layout_type (one of: dashboard, login, register, website, mobile, admin)\n"
        "- navigation (array of 3-5 short nav labels)\n"
        "- sections (array of 2-3 objects, each with 'name' and 'components' array of 2-4 UI element labels)\n"
        "- interaction_flow (string describing user flow)"
    )
    raw = ai.generate_text(
        f"Layout type preference: {layout_type}\nRequest: {prompt}",
        system_prompt=system,
        temperature=0.25,
        max_tokens=1500,
    )
    cleaned = strip_markdown_fences(raw)
    try:
        spec = json.loads(cleaned)
    except Exception:
        match = re.search(r"\{[\s\S]*\}", raw)
        spec = json.loads(match.group(0)) if match else {}

    if not isinstance(spec, dict) or not spec.get("sections"):
        spec = {
            "title": prompt[:60],
            "description": "Structured UI wireframe generated from prompt.",
            "layout_type": layout_type,
            "navigation": ["Dashboard", "Catalog", "Search", "Account"],
            "sections": [
                {"name": "Header & Filters", "components": ["Search Input", "Category Filter", "Action Button"]},
                {"name": "Main Workspace", "components": ["Summary Card", "Data List", "Details Panel"]},
            ],
            "interaction_flow": "Users navigate via the sidebar, filter items, and trigger primary actions.",
        }

    if layout_type != "auto":
        spec["layout_type"] = layout_type

    svg_markup = render_wireframe_svg(spec)
    return {
        "title": str(spec.get("title") or prompt[:60]),
        "layout_type": str(spec.get("layout_type", layout_type)),
        "layout_spec": spec,
        "svg_markup": svg_markup,
        "description": str(spec.get("description") or spec.get("interaction_flow") or ""),
    }
