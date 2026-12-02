"""Generate repeatable, responsive WebP assets for the Fosem website."""

from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
IMAGE_DIR = ROOT / "assets" / "images"
OUTPUT_DIR = IMAGE_DIR / "responsive"

RESPONSIVE_IMAGES = (
    "slide1-partner-new.webp",
    "slide2-bms-new.webp",
    "slide2-surveillance-new.webp",
    "slide4-access-control.webp",
    "slide5-renewable-energy.webp",
    "slide6-hvac.webp",
    "slide7-fire-safety.webp",
    "slide8-smart-vehicle-management.webp",
    "slide9-secure-it.webp",
    "engineering_datacenter.webp",
    "engineering_airport.webp",
)

DISPLAY_ASSETS = (
    ("icon_critical_infra.webp", 520, 74, "expertise-critical-520.webp"),
    ("icon_commercial_real_estate.webp", 520, 74, "expertise-commercial-520.webp"),
    ("icon_urban_civil.webp", 520, 74, "expertise-urban-520.webp"),
    ("alcea-assa-abloy.png", 520, 82, "alcea-assa-abloy-520.webp"),
    ("genetec.webp", 520, 82, "genetec-520.webp"),
    ("control_room.webp", 1024, 76, "control-room-optimized.webp"),
)


def save_resized(source: Path, width: int, quality: int) -> Path:
    with Image.open(source) as image:
        if image.width <= width:
            raise ValueError(f"{source.name} is already {image.width}px wide")

        height = round(image.height * width / image.width)
        resized = image.resize((width, height), Image.Resampling.LANCZOS)
        destination = OUTPUT_DIR / f"{source.stem}-{width}.webp"
        resized.save(destination, "WEBP", quality=quality, method=6, optimize=True)
        return destination


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    for filename in RESPONSIVE_IMAGES:
        source = IMAGE_DIR / filename
        with Image.open(source) as image:
            source_width = image.width

        for width, quality in ((640, 74), (1280, 80)):
            if source_width > width:
                destination = save_resized(source, width, quality)
                print(f"generated {destination.relative_to(ROOT)}")

    logo_source = IMAGE_DIR / "new-logo-fixed-optimized.webp"
    logo_destination = OUTPUT_DIR / "fosem-logo-header.webp"
    with Image.open(logo_source) as logo:
        target_width = 360
        target_height = round(logo.height * target_width / logo.width)
        resized_logo = logo.resize((target_width, target_height), Image.Resampling.LANCZOS)
        resized_logo.save(logo_destination, "WEBP", quality=82, method=6, optimize=True)
    print(f"generated {logo_destination.relative_to(ROOT)}")

    for filename, target_width, quality, output_name in DISPLAY_ASSETS:
        source = ROOT / "assets" / filename
        destination = OUTPUT_DIR / output_name
        with Image.open(source) as image:
            target_width = min(target_width, image.width)
            target_height = round(image.height * target_width / image.width)
            resized = image.resize((target_width, target_height), Image.Resampling.LANCZOS)
            resized.save(destination, "WEBP", quality=quality, method=6, optimize=True)
        print(f"generated {destination.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
