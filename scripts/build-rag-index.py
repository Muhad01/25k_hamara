import json
import os
import sys
from pathlib import Path

try:
    from sentence_transformers import SentenceTransformer
except Exception as exc:
    print("Missing dependency: sentence-transformers", file=sys.stderr)
    print("Install with: pip install sentence-transformers", file=sys.stderr)
    raise

ROOT = Path(__file__).resolve().parent.parent
INPUT = ROOT / "cap_cases.json"
OUTPUT = ROOT / "data" / "rag_index.json"

MAX_CHARS = 1800
MIN_CHARS = 400


def extract_cap_chunks(c):
    case_id = str(c.get("id"))
    case_name = c.get("name") or c.get("name_abbreviation") or "Unknown Case"
    court = (c.get("court") or {}).get("name")
    jurisdiction = (c.get("jurisdiction") or {}).get("name")
    decision_date = c.get("decision_date")
    citations = c.get("citations") or []
    citation = citations[0].get("cite") if citations else None
    opinions = (c.get("casebody") or {}).get("opinions") or []
    text = "\n\n".join([o.get("text", "") for o in opinions]).strip()
    if not text:
        return []

    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    chunks = []
    buf = ""
    idx = 0

    def push_buf():
        nonlocal buf, idx
        trimmed = buf.strip()
        if len(trimmed) >= MIN_CHARS:
            chunks.append(
                {
                    "id": f"{case_id}-{idx}",
                    "caseId": case_id,
                    "caseName": case_name,
                    "court": court,
                    "jurisdiction": jurisdiction,
                    "decisionDate": decision_date,
                    "citation": citation,
                    "text": trimmed,
                }
            )
            idx += 1
        buf = ""

    for p in paragraphs:
        candidate = (buf + "\n\n" + p) if buf else p
        if len(candidate) > MAX_CHARS:
            push_buf()
            buf = p
        else:
            buf = candidate

    if buf:
        push_buf()

    return chunks


def main():
    if not INPUT.exists():
        print(f"Missing input: {INPUT}", file=sys.stderr)
        sys.exit(1)

    raw = json.loads(INPUT.read_text(encoding="utf-8"))
    chunks = []
    for c in raw:
        chunks.extend(extract_cap_chunks(c))

    model_name = os.getenv("RAG_EMBEDDING_MODEL", "all-MiniLM-L6-v2")
    model = SentenceTransformer(model_name)

    texts = [c["text"] for c in chunks]
    embeddings = model.encode(texts, show_progress_bar=True, convert_to_numpy=True)

    index = []
    for i, chunk in enumerate(chunks):
        item = dict(chunk)
        item["embedding"] = embeddings[i].tolist()
        index.append(item)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(index, indent=2), encoding="utf-8")
    print(f"wrote {OUTPUT} ({len(index)} chunks)")


if __name__ == "__main__":
    main()
