import json
import os
import sys

try:
    from sentence_transformers import SentenceTransformer
except Exception:
    print("Missing dependency: sentence-transformers", file=sys.stderr)
    print("Install with: pip install sentence-transformers", file=sys.stderr)
    sys.exit(1)


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/embed-query.py <text>", file=sys.stderr)
        sys.exit(1)

    text = sys.argv[1]
    model_name = os.getenv("RAG_EMBEDDING_MODEL", "all-MiniLM-L6-v2")
    model = SentenceTransformer(model_name)
    embedding = model.encode([text], convert_to_numpy=True)[0].tolist()
    print(json.dumps({"embedding": embedding}))


if __name__ == "__main__":
    main()
