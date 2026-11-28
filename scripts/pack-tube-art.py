"""Pack one local thumbnail per entry into the tube texture. Requires Pillow and Node."""
import json
import math
from pathlib import Path
import subprocess

from PIL import Image, ImageOps

root = Path(__file__).resolve().parent.parent
assets = root / "dist" / "assets"
catalog = subprocess.check_output(
    ["node", "--input-type=module", "-e",
     "import {entries} from './dist/entries.js'; console.log(JSON.stringify(entries.map(e => e.art)));"],
    cwd=root,
    text=True,
)
artworks = json.loads(catalog)
columns, width, height = 12, 176, 124
sheet = Image.new("RGBA", (columns * width, math.ceil(len(artworks) / columns) * height))
for index, file in enumerate(artworks):
    if not file:
        continue
    path = assets / (file if file.endswith(".webp") else file + ".webp")
    with Image.open(path) as picture:
        thumb = ImageOps.fit(picture.convert("RGBA"), (width, height), Image.Resampling.LANCZOS)
        sheet.paste(thumb, (index % columns * width, index // columns * height))
sheet.save(assets / "tube.webp", quality=87, method=5)
(root / "dist" / "tube-texture.js").write_text(
    f"export const tubeTexture = {{ columns: {columns}, cellWidth: {width}, cellHeight: {height} }};\n"
)
