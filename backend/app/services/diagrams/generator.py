import json
import re
from typing import Dict, Tuple

from app.services.ai.providers import AIService


def validate_mermaid_syntax(code: str) -> Tuple[bool, str]:
    cleaned = code.strip()
    if not cleaned:
        return False, "Empty Mermaid diagram."

    valid_headers = (
        "flowchart",
        "graph",
        "sequenceDiagram",
        "classDiagram",
        "stateDiagram",
        "erDiagram",
        "xychart-beta",
    )
    first_line = cleaned.splitlines()[0].strip()
    if not any(first_line.startswith(h) for h in valid_headers):
        return False, f"Unsupported or missing Mermaid header: {first_line}"

    if cleaned.count("[") != cleaned.count("]") or cleaned.count("(") != cleaned.count(")"):
        return False, "Unbalanced brackets or parentheses in Mermaid diagram."

    return True, ""


def strip_markdown_fences(text: str) -> str:
    text = text.strip()
    match = re.search(r"```(?:mermaid|svg|json)?\s*\n([\s\S]*?)```", text, re.IGNORECASE)
    if match:
        return match.group(1).strip()
    return text


def sanitize_svg(svg_markup: str) -> str:
    cleaned = strip_markdown_fences(svg_markup)
    match = re.search(r"<svg[\s\S]*?</svg>", cleaned, re.IGNORECASE)
    if match:
        cleaned = match.group(0)
    else:
        start_match = re.search(r"<svg[\s\S]*", cleaned, re.IGNORECASE)
        if start_match:
            cleaned = start_match.group(0)
            last_gt = cleaned.rfind(">")
            if last_gt != -1:
                cleaned = cleaned[: last_gt + 1]
            cleaned = f"{cleaned}\n</svg>"
    if '\\"' in cleaned or "\\n" in cleaned:
        cleaned = cleaned.replace("\\n", "\n").replace('\\"', '"')
    cleaned = re.sub(r"<script[\s\S]*?</script>", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\son\w+\s*=\s*['\"][^'\"]*['\"]", "", cleaned, flags=re.IGNORECASE)
    if "<svg" not in cleaned.lower():
        raise ValueError("Generated output did not contain valid SVG markup.")
    return cleaned


def generate_diagram_payload(
    ai: AIService,
    prompt: str,
    diagram_type: str = "auto",
) -> Dict[str, str]:
    lower = prompt.lower()
    use_svg = diagram_type == "svg" or (
        diagram_type == "auto"
        and any(
            kw in lower
            for kw in (
                "force",
                "newton",
                "free body",
                "physics",
                "cell",
                "transformer",
                "circuit",
                "wave",
                "ray",
                "triangle",
                "graph",
                "vector",
            )
        )
    )

    if use_svg:
        system = (
            "You are a scientific and technical illustrator. Generate a clean, readable, well-labeled SVG diagram "
            "with viewBox='0 0 800 480' on a white (#FFFFFF) background using blue (#2563EB), dark slate (#1E293B), "
            "and soft blue (#EFF6FF) accents. Include clear labels, arrows, units, and formulas where applicable. "
            "Keep the SVG concise and well-structured. Output ONLY the raw <svg ...>...</svg> markup (no markdown fences, no JSON)."
        )
        raw = ai.generate_text(prompt, system_prompt=system, temperature=0.2, max_tokens=8192)
        svg = sanitize_svg(raw)
        return {
            "title": prompt[:80],
            "diagram_type": "svg",
            "source_code": svg,
            "explanation": f"Scientific SVG figure generated for: {prompt}",
        }

    system = (
        "You are an expert educational diagram architect. Generate a clean Mermaid.js diagram "
        "(flowchart TD/LR, sequenceDiagram, or erDiagram). Quote node labels that contain parentheses or special characters. "
        "Return ONLY JSON with keys: title, source_code (valid Mermaid syntax without markdown fences), explanation."
    )
    raw = ai.generate_text(prompt, system_prompt=system, temperature=0.2, max_tokens=2000)
    data = _parse_json_response(raw)
    code = strip_markdown_fences(data.get("source_code", raw))
    ok, err = validate_mermaid_syntax(code)
    if not ok:
        repair_prompt = f"Fix this Mermaid diagram syntax error ({err}):\n\n{code}\n\nReturn ONLY valid Mermaid syntax."
        code = strip_markdown_fences(ai.generate_text(repair_prompt, temperature=0.1, max_tokens=1200))
        ok2, err2 = validate_mermaid_syntax(code)
        if not ok2:
            raise ValueError(f"Invalid Mermaid syntax generated: {err2}")

    return {
        "title": data.get("title") or prompt[:80],
        "diagram_type": "mermaid",
        "source_code": code,
        "explanation": data.get("explanation") or "Structured Mermaid diagram generated for your study topic.",
    }


def generate_architecture_payload(
    ai: AIService,
    prompt: str,
    arch_type: str = "web_application",
) -> Dict[str, str]:
    system = (
        f"You are a Principal Software & Cloud Architect. Create a {arch_type} architecture diagram using Mermaid.js "
        "(use flowchart TD/LR with subgraphs for layers like Client, API Gateway, Services, Database, External Services; "
        "or erDiagram / sequenceDiagram if requested). Quote labels with parentheses. "
        "Return ONLY JSON with keys: title, mermaid_code (valid Mermaid without fences), explanation (covering components, connections, data flow, and system layers)."
    )
    raw = ai.generate_text(prompt, system_prompt=system, temperature=0.2, max_tokens=2200)
    data = _parse_json_response(raw)
    code = strip_markdown_fences(data.get("mermaid_code", raw))
    ok, err = validate_mermaid_syntax(code)
    if not ok:
        repair_prompt = f"Fix this Mermaid architecture diagram ({err}):\n\n{code}\n\nReturn ONLY valid Mermaid syntax."
        code = strip_markdown_fences(ai.generate_text(repair_prompt, temperature=0.1, max_tokens=1500))
        ok2, err2 = validate_mermaid_syntax(code)
        if not ok2:
            raise ValueError(f"Invalid Mermaid architecture syntax: {err2}")

    return {
        "title": data.get("title") or prompt[:80],
        "arch_type": arch_type,
        "mermaid_code": code,
        "explanation": data.get("explanation") or "System architecture diagram with components, layers, and data flow.",
    }


def _parse_json_response(raw: str) -> Dict[str, str]:
    cleaned = strip_markdown_fences(raw)
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return {str(k): str(v) for k, v in parsed.items()}
    except Exception:
        pass
    match = re.search(r"\{[\s\S]*\}", raw)
    if match:
        try:
            parsed = json.loads(match.group(0))
            if isinstance(parsed, dict):
                return {str(k): str(v) for k, v in parsed.items()}
        except Exception:
            pass
    return {}
