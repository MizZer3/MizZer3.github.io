#!/usr/bin/env python3
"""Extract optimized WebP frames from a product showcase video using FFmpeg.

Default behavior is tuned for the AURA X1 exploded-view sequence:
  - Trim window: 0.00s to 4.50s (all native frames)
  - Width: 1440px (aspect ratio preserved via Lanczos scaling)
  - Format: WebP (quality 84, compression level 4)
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path


def resolve_input_video(explicit_input: str | None, script_dir: Path) -> Path:
    if explicit_input:
        path = Path(explicit_input)
        if not path.is_absolute():
            path = script_dir / path
        if not path.exists():
            raise FileNotFoundError(f"Input video not found: {path}")
        return path

    for candidate in ("product_exploded.mp4", "product_360.mp4"):
        path = script_dir / candidate
        if path.exists():
            return path

    raise FileNotFoundError(
        f"No product_exploded.mp4 or product_360.mp4 found in {script_dir}"
    )


def sample_corner_background(frame_path: Path) -> tuple[str, tuple[int, int]] | None:
    try:
        from PIL import Image
    except ImportError:
        return None

    with Image.open(frame_path) as img:
        rgb = img.convert("RGB")
        w, h = rgb.size
        coords = [(8, 8), (w - 9, 8), (8, h - 9), (w - 9, h - 9)]
        samples = [rgb.getpixel(pt) for pt in coords]
        avg_r = round(sum(c[0] for c in samples) / len(samples))
        avg_g = round(sum(c[1] for c in samples) / len(samples))
        avg_b = round(sum(c[2] for c in samples) / len(samples))
        return f"#{avg_r:02X}{avg_g:02X}{avg_b:02X}", (w, h)


def main() -> int:
    script_dir = Path(__file__).resolve().parent

    parser = argparse.ArgumentParser(
        description="Extract scroll-ready WebP frames from product video via FFmpeg."
    )
    parser.add_argument(
        "--input",
        default=None,
        help="Input video path (defaults to product_exploded.mp4, then product_360.mp4)",
    )
    parser.add_argument(
        "--output",
        default="assets/frames",
        help="Output directory for WebP frames (default: assets/frames)",
    )
    parser.add_argument(
        "--start",
        type=float,
        default=0.0,
        help="Start timestamp in seconds (default: 0.0)",
    )
    parser.add_argument(
        "--end",
        type=float,
        default=4.5,
        help="End timestamp in seconds (default: 4.5)",
    )
    parser.add_argument(
        "--width",
        type=int,
        default=1440,
        help="Target frame width in pixels (default: 1440)",
    )
    parser.add_argument(
        "--quality",
        type=int,
        default=84,
        help="WebP quality 0-100 (default: 84)",
    )
    args = parser.parse_args()

    if shutil.which("ffmpeg") is None:
        print("Error: ffmpeg is not installed or not on PATH.", file=sys.stderr)
        return 1

    input_path = resolve_input_video(args.input, script_dir)
    output_dir = Path(args.output)
    if not output_dir.is_absolute():
        output_dir = script_dir / output_dir
    output_dir.mkdir(parents=True, exist_ok=True)

    # Clear stale frames before re-extracting
    for old_frame in output_dir.glob("frame_*.webp"):
        old_frame.unlink()

    output_pattern = output_dir / "frame_%04d.webp"
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(input_path),
        "-ss",
        str(args.start),
        "-to",
        str(args.end),
        "-vf",
        f"scale={args.width}:-2:flags=lanczos",
        "-c:v",
        "libwebp",
        "-quality",
        str(args.quality),
        "-compression_level",
        "4",
        str(output_pattern),
    ]

    print(f"Extracting frames from {input_path.name} ({args.start:.2f}s -> {args.end:.2f}s)...")
    result = subprocess.run(cmd, check=False)
    if result.returncode != 0:
        print(f"FFmpeg failed with exit code {result.returncode}.", file=sys.stderr)
        return result.returncode

    frames = sorted(output_dir.glob("frame_*.webp"))
    if not frames:
        print("Error: no frames were generated.", file=sys.stderr)
        return 1

    total_bytes = sum(f.stat().st_size for f in frames)
    total_mb = total_bytes / (1024 * 1024)
    avg_kb = (total_bytes / len(frames)) / 1024

    print(f"Extracted {len(frames)} WebP frames to {output_dir}")
    print(f"Total size: {total_mb:.2f} MB (avg {avg_kb:.1f} KB/frame)")

    info = sample_corner_background(frames[0])
    if info is not None:
        bg_hex, (w, h) = info
        print(f"Frame dimensions: {w}x{h} | Sampled 4-corner background: {bg_hex}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
