"""Build browser-store and companion ZIPs from the checked-out release."""

import argparse
import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
STORE_FILES = (
    "audit-contract.js", "audit-panel.js", "background.js", "drive-account.js", "drive.js",
    "flow-bridge.js", "output-panel.js", "panel.css", "panel.html", "panel.js",
    "project-cards.js", "project-status.js", "prompts.js", "review-panel.js", "review.js",
    "styles.js", "update-panel.js", "updates.js", "view-controls.js", "zip.js",
    "icons/workbench-16.png", "icons/workbench-32.png", "icons/workbench-48.png",
)
HELPER_FILES = (
    "audit-contract.js", "codex-bridge.mjs", "codex-native.mjs", "drive-bridge.mjs",
    "install-codex-helper.ps1", "README.md",
)


def build(output: Path, tag: str | None) -> None:
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    if not re.fullmatch(r"(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}", version):
        raise ValueError("Use a three-component version in manifest.json.")
    if tag is not None and tag != "v" + version:
        raise ValueError("The release tag must match manifest.json: v" + version)

    output.mkdir(parents=True, exist_ok=True)
    manifest["permissions"] = [value for value in manifest["permissions"] if value != "alarms"]
    manifest.pop("host_permissions", None)
    store = output / "flow-prompt-workbench-store.zip"
    with ZipFile(store, "w", ZIP_DEFLATED) as archive:
        archive.writestr("manifest.json", json.dumps(manifest, indent=2) + "\n")
        archive.writestr("distribution.js", "export const storeBuild = true;\n")
        archive.write(ROOT / "icons/workbench-store-128.png", "icons/workbench-128.png")
        for name in STORE_FILES:
            archive.write(ROOT / name, name)
    with ZipFile(output / "flow-prompt-workbench-helpers.zip", "w", ZIP_DEFLATED) as archive:
        for name in HELPER_FILES:
            archive.write(ROOT / name, "flow-prompt-workbench-helpers/" + name)
    print(f"Packaged Workbench v{version}: {store}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "dist")
    parser.add_argument("--tag")
    args = parser.parse_args()
    build(args.output, args.tag)
