import json
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INPUT = ROOT / "data" / "synthetic_cases.json"
OUTPUT = ROOT / "data" / "synthetic_outcomes.json"

random.seed(42)


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def main():
    if not INPUT.exists():
        raise SystemExit(f"Missing input: {INPUT}")

    cases = json.loads(INPUT.read_text(encoding="utf-8"))
    out = []

    for c in cases:
        case_type = c.get("case_type", "civil")
        complexity = c.get("complexity_score", 5)
        adj = c.get("adjournments_count", 0)

        base_settlement = 0.5
        if case_type in ("civil", "family", "labor"):
            base_settlement += 0.15
        if case_type in ("criminal", "constitutional"):
            base_settlement -= 0.1

        base_settlement -= (complexity - 5) * 0.03
        base_settlement -= adj * 0.02

        settlement_prob = clamp(base_settlement + random.uniform(-0.05, 0.05), 0.05, 0.95)

        base_plaintiff = 0.5
        if case_type in ("civil", "family"):
            base_plaintiff += 0.05
        if case_type in ("criminal", "constitutional"):
            base_plaintiff -= 0.05
        base_plaintiff -= (complexity - 5) * 0.02
        plaintiff_prob = clamp(base_plaintiff + random.uniform(-0.05, 0.05), 0.05, 0.95)

        base_appeal = 0.2 + (complexity / 20) + (adj * 0.03)
        if case_type in ("constitutional", "tax"):
            base_appeal += 0.1
        appeal_prob = clamp(base_appeal + random.uniform(-0.05, 0.05), 0.05, 0.9)

        out.append({
            **c,
            "settlement_probability": round(settlement_prob, 4),
            "plaintiff_win_probability": round(plaintiff_prob, 4),
            "appeal_probability": round(appeal_prob, 4),
        })

    OUTPUT.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"wrote {OUTPUT} ({len(out)} rows)")


if __name__ == "__main__":
    main()
