"""Build the unsigned Firefox add-on upload ZIP from the current source."""
from pathlib import Path
import json
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
names = ["manifest.json", "content.js", "background.js", "popup.html", "popup.js",
         "icon16.png", "icon32.png", "icon48.png", "icon128.png"]
output = root / "dist" / ("kick-oled-" + manifest["version"] + ".zip")
output.parent.mkdir(exist_ok=True)
with ZipFile(output, "w", ZIP_DEFLATED) as archive:
    for name in names:
        archive.write(root / name, name)
with ZipFile(output) as archive:
    assert archive.testzip() is None
print(output)
