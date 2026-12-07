"""Build the Milestone 2 ZIP from the checked-out project and verify its contents."""

import argparse
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile


ROOT = Path(__file__).resolve().parents[2]
MILESTONE = "deliverables/milestone-2/"
ZIP_NAME = "ChefShop_Milestone_2_Submission.zip"


def submission_files():
    # The Git index is the allowlist. Local credentials, installed dependencies
    # and other untracked workstation files must never enter a submission.
    result = subprocess.run(
        ["git", "ls-files", "-z", "--", "README.md", "start-chefshop.ps1",
         "chefshop", "backend", "deliverables/team.json", MILESTONE],
        cwd=ROOT, check=True, capture_output=True,
    )
    names = []
    for raw in result.stdout.split(b"\0"):
        if not raw:
            continue
        name = raw.decode("utf-8")
        if name == MILESTONE + ZIP_NAME or name.startswith(("chefshop/.openai/", "chefshop/.vscode/", "chefshop/docs/")):
            continue
        path = ROOT / name
        if path.name.startswith(".env") and path.name != ".env.example":
            raise ValueError(f"Refusing to package a private configuration file: {name}")
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Expected a regular checked-out file: {name}")
        names.append(name)
    return names


def build(output):
    names = submission_files()
    required = {"README.md", "chefshop/src/index.html", "backend/artisan",
                "chefshop/scripts/test.cjs", MILESTONE + "ChefShop_Demo.mp4",
                MILESTONE + "ChefShop_Milestone_2_Report.pdf", MILESTONE + "ChefShop_Evaluation_Guide.pdf"}
    if not required.issubset(names):
        raise ValueError(f"Missing submission files: {required.difference(names)}")
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        candidate = Path(tmp) / ZIP_NAME
        with zipfile.ZipFile(candidate, "w", zipfile.ZIP_DEFLATED, compresslevel=4) as archive:
            for name in names:
                archive.write(ROOT / name, name)
        with zipfile.ZipFile(candidate) as archive:
            if archive.namelist() != names:
                raise ValueError("Archive manifest differs from the source file list")
            for name in names:
                with archive.open(name) as archived, (ROOT / name).open("rb") as source:
                    while True:
                        block = source.read(1 << 20)
                        if archived.read(1 << 20) != block:
                            raise ValueError(f"Archive content differs: {name}")
                        if not block:
                            break
        os.replace(candidate, output)
    print(f"Verified {len(names)} files against the working tree. Created {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / MILESTONE / ZIP_NAME)
    args = parser.parse_args()
    build(args.output.resolve())
