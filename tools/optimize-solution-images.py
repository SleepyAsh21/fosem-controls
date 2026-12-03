"""Create delivery copies of solution photos; retain all original images."""
import json
import re
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = (root / 'assets/js/main.js').read_text()
paths = sorted(set(re.findall(r"heroImage: '([^']+)'", source)))
manifest = {}
for path in paths:
    with Image.open(root / path) as image:
        destination = Path('assets/images/responsive') / (Path(path).stem + '-solution.webp')
        image.save(root / destination, 'WEBP', quality=85, method=6)
        # Do not replace an already smaller source.
        delivery = str(destination) if (root / destination).stat().st_size < (root / path).stat().st_size * 0.9 else path
        if delivery == path:
            (root / destination).unlink()
        manifest[path] = {'src': delivery, 'width': image.width, 'height': image.height}
source = re.sub(r'const solutionImages = .*?;\nconst solutionImage =', 'const solutionImages = ' + json.dumps(manifest, indent=2) + ';\nconst solutionImage =', source, flags=re.S)
(root / 'assets/js/main.js').write_text(source)
for path, item in manifest.items():
    print(f"{path}: {(root / path).stat().st_size} -> {(root / item['src']).stat().st_size}")

# The second hero photo previously used unusually heavy encodings at every size.
for original in [root / 'assets/images/slide2-building-management.webp', *sorted((root / 'assets/images/responsive').glob('slide2-building-management-[0-9]*.webp'))]:
    if '-delivery' in original.stem:
        continue
    destination = original.with_name(original.stem + '-delivery.webp')
    with Image.open(original) as image:
        image.save(destination, 'WEBP', quality=85, method=6)
    print(f'{original.name}: {original.stat().st_size} -> {destination.stat().st_size}')
