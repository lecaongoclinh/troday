"""Install the synthetic PDF for the file records in BE/insert_data.sql."""

import argparse
import hashlib
from pathlib import Path
import re


HERE = Path(__file__).resolve().parent
BE = HERE.parents[1] / "BE"
PDF_HASH = "fbf2d2c659e2922c168a8019ba3def8a9d34f2f72917567dab6f166664b339fd"


def storage_keys():
    sql = (BE / "insert_data.sql").read_text(encoding="utf-8")
    keys = set(re.findall(r"'(du-lieu-khoi-tao/[\w/-]+\.pdf)'", sql))
    # These three groups use CONCAT in the An Nhiên section of insert_data.sql.
    prefix = "du-lieu-khoi-tao/an-nhien/"
    keys.update(f"{prefix}HS-{number}.pdf" for number in (38, 43, 44, 45, 47, 49))
    keys.update(f"{prefix}demo-{name}.pdf" for name in ("an-nhien", "vuon-nang", "bo-tre"))
    keys.update(f"{prefix}HD-AN-A{room}.pdf" for room in (101, 102, 103, 201, 202, 203, 304))
    prefix = "du-lieu-khoi-tao/bon-nha/"
    for code, first in (("ML", 50), ("BM", 70), ("ST", 90), ("GM", 110)):
        keys.add(f"{prefix}{code}.pdf")
        keys.update(f"{prefix}HD-{code}-{room}.pdf" for room in (101, 102, 103, 201, 202, 203, 204))
        keys.update(f"{prefix}HS-{first + offset}.pdf" for offset in (0, 2, 10, 15))
    prefix = "du-lieu-khoi-tao/dec30/"
    keys.update(f"{prefix}HD-ML-{room}.pdf" for room in range(501, 506))
    keys.update(f"{prefix}HS-{number}.pdf" for number in (130, 131, 132, 133, 134, 137, 150, 151))
    return sorted(keys)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=BE / "uploads", help="Backend FILE_STORAGE_ROOT")
    root = parser.parse_args().root.resolve()
    pdf = (HERE / "demo-document.pdf").read_bytes()
    if len(pdf) != 647 or hashlib.sha256(pdf).hexdigest() != PDF_HASH:
        raise SystemExit("Invalid demo-document.pdf")
    created = 0
    keys = storage_keys()
    for key in keys:
        path = (root / key).resolve()
        path.relative_to(root)
        path.parent.mkdir(parents=True, exist_ok=True)
        try:
            with path.open("xb") as target:
                target.write(pdf)
            created += 1
        except FileExistsError:
            if path.read_bytes() != pdf:
                raise SystemExit(f"Existing file differs, left unchanged: {path}")
    print(f"Verified {len(keys)} demo files ({created} created) under {root}")


if __name__ == "__main__":
    main()
