#!/usr/bin/env python3
import json
import os
import sys


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "missing audio path"}))
        sys.exit(1)

    audio_path = sys.argv[1]
    model_size = os.environ.get("WHISPER_MODEL", "small")

    try:
        from faster_whisper import WhisperModel
    except Exception as exc:
        print(
            json.dumps(
                {
                    "error": "faster-whisper not installed",
                    "detail": str(exc),
                }
            )
        )
        sys.exit(1)

    model = WhisperModel(model_size, device="cpu", compute_type="int8")
    segments, info = model.transcribe(audio_path, language="en")
    transcript = " ".join(segment.text.strip() for segment in segments if segment.text)

    print(
        json.dumps(
            {
                "language": info.language,
                "duration": info.duration,
                "transcript": transcript.strip(),
            }
        )
    )


if __name__ == "__main__":
    main()
