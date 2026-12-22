"""Create optional size-reduced JPEGs from verified SHA-256 originals."""
import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import numpy as np
from PIL import Image

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("originals", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    args.destination.mkdir(parents=True, exist_ok=True)
    manifest = {}
    total = saved = 0
    for source in sorted(args.originals.glob("*.jpg")):
        if not re.fullmatch(r"[a-f0-9]{64}", source.stem):
            continue
        data = source.read_bytes()
        if sha256(data).hexdigest() != source.stem:
            raise RuntimeError("Checksum originale")
        total += len(data)
        with Image.open(BytesIO(data)) as decoded:
            if decoded.mode != "RGB":
                continue
            original = np.asarray(decoded).astype(np.int16)
            for quality in ("keep", 95, 97):
                buffer = BytesIO()
                decoded.save(buffer, "JPEG", quality=quality, optimize=True, progressive=True, subsampling="keep",
                             icc_profile=decoded.info.get("icc_profile"), exif=decoded.getexif().tobytes())
                alternative = buffer.getvalue()
                if len(alternative) >= len(data)*.97:
                    continue
                with Image.open(BytesIO(alternative)) as encoded:
                    diff = original - np.asarray(encoded).astype(np.int16)
                mse = float(np.mean(diff.astype(np.float64)**2))
                worst = int(np.abs(diff).max())
                if mse > 1.65 or worst > 18:
                    continue
                new = sha256(alternative).hexdigest()
                (args.destination / (new + ".jpg")).write_bytes(alternative)
                manifest[source.stem] = {"replacement":new, "size":len(alternative),
                                         "mse":round(mse,6),"maxError":worst}
                saved += len(data)-len(alternative)
                break
    (args.destination / "manifest.json").write_text(json.dumps(manifest),encoding="utf-8")
    print(len(manifest),"varianti certificate per metriche pixel",saved,"byte risparmiati su",total)

if __name__ == "__main__":
    main()
