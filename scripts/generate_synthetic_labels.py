import json
import math
import random
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INPUT = ROOT / "cap_cases.json"
OUTPUT = ROOT / "data" / "synthetic_cases.json"

random.seed(42)

CASE_TYPE_KEYWORDS = {
    "criminal": ["conviction", "sentence", "criminal", "habeas", "bail", "probation"],
    "civil": ["contract", "tort", "negligence", "damages", "property", "injunction"],
    "tax": ["tax", "irs", "revenue", "income"],
    "family": ["divorce", "custody", "child", "marriage"],
    "constitutional": ["first amendment", "fourth amendment", "equal protection", "due process"],
}


def guess_case_type(text):
    t = text.lower()
    for label, keywords in CASE_TYPE_KEYWORDS.items():
        if any(k in t for k in keywords):
            return label
    return "civil"


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def main():
    if not INPUT.exists():
        raise SystemExit(f"Missing input: {INPUT}")

    raw = json.loads(INPUT.read_text(encoding="utf-8"))
    output = []

    for c in raw:
        case_id = str(c.get("id"))
        name = c.get("name") or c.get("name_abbreviation") or "Unknown Case"
        decision_date = c.get("decision_date")
        citations = c.get("citations") or []
        citation_count = len(citations)
        opinions = (c.get("casebody") or {}).get("opinions") or []
        full_text = "\n\n".join([o.get("text", "") for o in opinions]).strip()
        word_count = len(re.findall(r"\b\w+\b", full_text))
        paragraph_count = len([p for p in full_text.split("\n\n") if p.strip()])

        # Complexity proxy from word count and citations
        length_score = clamp(word_count / 4000, 0, 1)
        cite_score = clamp(citation_count / 20, 0, 1)
        complexity = int(round(clamp(1 + 9 * (0.7 * length_score + 0.3 * cite_score), 1, 10)))

        case_type = guess_case_type(full_text or name)

        # Synthetic targets
        base_minutes = 30 + complexity * 20
        noise = random.gauss(0, 15)
        hearing_duration_minutes = int(clamp(base_minutes + noise, 30, 360))

        num_hearings = int(clamp(1 + round(complexity / 2 + random.random()), 1, 8))
        adjournments = int(clamp(math.floor(random.expovariate(1 / max(1, complexity / 2))), 0, 6))

        output.append(
            {
                "case_id": case_id,
                "case_name": name,
                "decision_date": decision_date,
                "case_type": case_type,
                "citation_count": citation_count,
                "word_count": word_count,
                "paragraph_count": paragraph_count,
                "complexity_score": complexity,
                "hearing_duration_minutes": hearing_duration_minutes,
                "num_hearings": num_hearings,
                "adjournments_count": adjournments,
            }
        )

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(output, indent=2), encoding="utf-8")
    print(f"wrote {OUTPUT} ({len(output)} rows)")


if __name__ == "__main__":
    main()
