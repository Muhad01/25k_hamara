import json
import re
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INPUT = ROOT / "cap_cases.json"
OUTPUT = ROOT / "data" / "cap_cases_seed.sql"

COURT_ID = "c0000000-0000-0000-0000-000000000003"  # District Court of Downtown (mock_data.sql)
JUDGE_ID = "00000000-0000-0000-0000-000000000001"  # mock judge
CREATED_BY = "00000000-0000-0000-0000-000000000002"  # mock lawyer

CASE_TYPE_KEYWORDS = {
    "criminal": ["conviction", "sentence", "criminal", "habeas", "bail", "probation"],
    "civil": ["contract", "tort", "negligence", "damages", "property", "injunction"],
    "family": ["divorce", "custody", "child", "marriage"],
    "constitutional": ["first amendment", "fourth amendment", "equal protection", "due process"],
    "corporate": ["securities", "merger", "shareholder", "corporation"],
    "labor": ["employment", "union", "wages", "discrimination"],
    "tax": ["tax", "irs", "revenue", "income"],
}

ALLOWED_CASE_TYPES = {"criminal", "civil", "family", "constitutional", "corporate", "labor"}


def guess_case_type(text: str) -> str:
    t = text.lower()
    for label, keywords in CASE_TYPE_KEYWORDS.items():
        if any(k in t for k in keywords):
            return label
    return "civil"


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def slugify(s: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s.strip())
    return s.strip("-")[:30] or "CASE"


def main():
    if not INPUT.exists():
        raise SystemExit(f"Missing input: {INPUT}")

    raw = json.loads(INPUT.read_text(encoding="utf-8"))

    lines = []
    lines.append("-- Auto-generated CAP case seed")
    lines.append("BEGIN;")

    for idx, c in enumerate(raw[:100], start=1):
        case_id = str(uuid.uuid4())
        title = (c.get("name_abbreviation") or c.get("name") or "Unknown Case").replace("'", "''")
        description = (c.get("casebody", {}) or {}).get("summary") or "Imported from CAP"
        description = str(description).replace("'", "''")

        opinions = (c.get("casebody") or {}).get("opinions") or []
        full_text = "\n\n".join([o.get("text", "") for o in opinions]).strip()
        case_type = guess_case_type((full_text or title))
        if case_type not in ALLOWED_CASE_TYPES:
            case_type = "civil"

        word_count = len(re.findall(r"\b\w+\b", full_text))
        citation_count = len(c.get("citations") or [])
        length_score = clamp(word_count / 4000, 0, 1)
        cite_score = clamp(citation_count / 20, 0, 1)
        complexity = int(round(clamp(1 + 9 * (0.7 * length_score + 0.3 * cite_score), 1, 10)))

        decision_date = c.get("decision_date") or "2024-01-01"
        case_number = f"US-{slugify(title).upper()}-{idx:03d}"

        lines.append(
            "INSERT INTO public.cases (id, court_id, case_number, title, description, case_type, status, priority_level, complexity_score, filing_date, assigned_judge_id, created_by) "
            f"VALUES ('{case_id}', '{COURT_ID}', '{case_number}', '{title}', '{description}', '{case_type}', 'open', 3, {complexity}, '{decision_date}', '{JUDGE_ID}', '{CREATED_BY}') "
            "ON CONFLICT (court_id, case_number) DO NOTHING;"
        )

    lines.append("COMMIT;")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {OUTPUT}")


if __name__ == "__main__":
    main()
