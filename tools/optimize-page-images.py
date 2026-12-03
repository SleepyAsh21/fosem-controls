"""Generate responsive delivery copies for service cards and the MEP hero."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
sources = [p for p in sorted((root / 'assets/images').glob('service-*.webp')) if p.name != 'service-maintenance.webp']
sources += [root / 'assets/images/service-maintenance-closeup.jpg', root / 'assets/images/mep-2026.jpg', root / 'assets/images/slide4-access-control.webp', root / 'assets/images/engineering_soc.webp']
for source in sources:
    with Image.open(source) as image:
        for width in sorted({min(400, image.width), min(800, image.width)}):
            height = round(image.height * width / image.width)
            target = root / 'assets/images/responsive' / f'{source.stem}-card-{width}.webp'
            image.resize((width, height), Image.Resampling.LANCZOS).save(target, 'WEBP', quality=82, method=6)
            if width == image.width and target.stat().st_size >= source.stat().st_size * 0.9:
                target.unlink()
            else:
                print(f'{target.name}: {target.stat().st_size} bytes (source {source.stat().st_size})')
