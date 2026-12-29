#!/usr/bin/env python3
"""A jegyzet elmosódott ábráinak újrarajzolása SVG-be: content/abrak/<slug>/<kép neve>.svg

Futtatás:  python3 scripts/abrak/rajzol.py [képszám ...]   (kell: pip install fonttools, pandoc, és a rajz.py-ban felsorolt betűk)
Utána a scripts/build_content.py teszi be őket az eredeti képek helyére. Csak akkor kell futtatni, ha egy ábra változik.
"""
import hashlib
import importlib
import re
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path[:0] = [str(HERE), str(ROOT / "scripts")]
from build_content import SRC, slugify  # noqa: E402

ABRAK = {}
for m in ("i_1_2", "i_2_2", "i_vegyes", "ii_1", "ii_vegyes"):
    if (HERE / f"{m}.py").exists():
        ABRAK.update(importlib.import_module(m).ABRAK)


def main():
    want = {int(a) for a in sys.argv[1:]} or set(ABRAK)
    for docx in SRC.glob("*.docx"):
        slug = slugify(docx.stem.split(" ", 1)[0])
        with zipfile.ZipFile(docx) as z:
            for name in z.namelist():
                m = re.fullmatch(r"word/media/(image(\d+))\.\w+", name)
                if not m or int(m.group(2)) not in want or int(m.group(2)) not in ABRAK:
                    continue
                out = ROOT / "content" / "abrak" / slug / f"{m.group(1)}.svg"
                out.parent.mkdir(parents=True, exist_ok=True)
                out.write_text(ABRAK[int(m.group(2))]().svg(hashlib.sha1(z.read(name)).hexdigest()), encoding="utf-8")
                want.discard(int(m.group(2)))
    if want:
        raise SystemExit(f"Nem található a jegyzetben vagy nincs megrajzolva: {sorted(want)}")


if __name__ == "__main__":
    main()
