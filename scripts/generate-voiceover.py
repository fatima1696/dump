import asyncio
import json
import os
import subprocess
from pathlib import Path
import edge_tts

FPS = 30
VOICE = "en-US-ChristopherNeural"

BEATS = [
    {
        "index": 0,
        "hudBadge": "GRAVITY & MOTION",
        "text": "Why do objects fall downward instead of drifting upward into the sky?",
        "caption": "WHY DO OBJECTS FALL DOWNWARD?",
        "highlight": "DOWNWARD",
    },
    {
        "index": 1,
        "hudBadge": "CURVED SPACETIME",
        "text": "Mass curves the fabric of spacetime around it, creating a gentle slope.",
        "caption": "MASS CURVES SPACETIME AROUND IT",
        "highlight": "SPACETIME",
    },
    {
        "index": 2,
        "hudBadge": "INERTIA IN ACTION",
        "text": "An object naturally follows the path of least resistance toward lower energy.",
        "caption": "FOLLOWING THE PATH OF LEAST RESISTANCE",
        "highlight": "LEAST RESISTANCE",
    },
    {
        "index": 3,
        "hudBadge": "NO UPWARD PULL",
        "text": "There is no hidden force pulling everyday objects upward off the ground.",
        "caption": "NO HIDDEN FORCE PULLING UPWARD",
        "highlight": "NO HIDDEN FORCE",
    },
    {
        "index": 4,
        "hudBadge": "EVERYDAY PHYSICS",
        "text": "That is why every drop and step stays grounded in seconds.",
        "caption": "EVERY DROP STAYS GROUNDED",
        "highlight": "GROUNDED",
    },
]


def get_audio_duration_sec(file_path: Path) -> float:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(file_path),
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return max(1.0, float(out))


async def synthesize_beats(tmp_dir: Path) -> list[dict]:
    beat_records = []
    current_frame = 0

    for beat in BEATS:
        mp3_path = tmp_dir / f"beat_{beat['index']}.mp3"
        communicate = edge_tts.Communicate(beat["text"], VOICE, rate="+4%")
        await communicate.save(str(mp3_path))

        duration_sec = get_audio_duration_sec(mp3_path)
        frame_count = max(60, int(round(duration_sec * FPS)))
        start_frame = current_frame
        end_frame = start_frame + frame_count
        current_frame = end_frame

        beat_records.append(
            {
                "index": beat["index"],
                "startFrame": start_frame,
                "endFrame": end_frame,
                "hudBadge": beat["hudBadge"],
                "caption": beat["caption"],
                "highlight": beat["highlight"],
                "mp3Path": str(mp3_path),
            }
        )

    return beat_records, current_frame


def concat_mp3s(beat_records: list[dict], out_mp3: Path) -> None:
    list_file = out_mp3.parent / "concat_list.txt"
    with open(list_file, "w", encoding="utf-8") as f:
        for rec in beat_records:
            f.write(f"file '{Path(rec['mp3Path']).resolve()}'\n")

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(list_file),
            "-c:a",
            "libmp3lame",
            "-b:a",
            "192k",
            str(out_mp3),
        ],
        check=True,
    )
    list_file.unlink(missing_ok=True)


def main() -> None:
    public_dir = Path("public")
    public_dir.mkdir(parents=True, exist_ok=True)
    tmp_dir = Path("tmp_audio")
    tmp_dir.mkdir(parents=True, exist_ok=True)

    out_mp3 = public_dir / "narration.mp3"
    out_json = public_dir / "timing.json"

    try:
        beat_records, total_frames = asyncio.run(synthesize_beats(tmp_dir))
        concat_mp3s(beat_records, out_mp3)
    except Exception as exc:
        print(f"TTS fallback triggered ({exc}); generating silent fallback audio.")
        total_frames = 1560
        duration_sec = total_frames / FPS
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "lavfi",
                "-i",
                f"anullsrc=r=44100:cl=mono",
                "-t",
                f"{duration_sec:.2f}",
                "-q:a",
                "9",
                str(out_mp3),
            ],
            check=True,
        )
        span = total_frames // len(BEATS)
        beat_records = []
        for i, b in enumerate(BEATS):
            s = i * span
            e = total_frames if i == len(BEATS) - 1 else (i + 1) * span
            beat_records.append(
                {
                    "index": b["index"],
                    "startFrame": s,
                    "endFrame": e,
                    "hudBadge": b["hudBadge"],
                    "caption": b["caption"],
                    "highlight": b["highlight"],
                }
            )

    clean_beats = [
        {k: v for k, v in rec.items() if k != "mp3Path"} for rec in beat_records
    ]

    with open(out_json, "w", encoding="utf-8") as f:
        json.dump({"fps": FPS, "totalFrames": total_frames, "beats": clean_beats}, f, indent=2)

    print(f"Wrote {out_mp3} and {out_json} ({total_frames} frames)")


if __name__ == "__main__":
    main()
