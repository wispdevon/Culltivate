"""Prepare the benchmark manifest from downloaded public image sources."""

import argparse
from io import BytesIO
import json
from pathlib import Path
from shutil import copyfile
import tarfile
from xml.etree import ElementTree

from PIL import Image, ImageOps

CATS = (
    "Ragdoll_183", "Abyssinian_136", "Siamese_201", "Maine_Coon_126",
    "Birman_15", "British_Shorthair_129", "Sphynx_1", "Egyptian_Mau_195",
)
DOGS = (
    "boxer_16", "chihuahua_165", "pug_183", "english_cocker_spaniel_17",
    "beagle_120", "american_bulldog_174", "shiba_inu_136", "saint_bernard_145",
)
PAIRS = (
    ("Bombay_16", "leonberger_164"),
    ("Russian_Blue_146", "miniature_pinscher_119"),
)
NEGATIVES = ("astronaut.png", "camera.png", "coffee.png", "rocket.jpg")


def normalized_box(box, width, height):
    return [value / scale for value, scale in zip(box, (width, height, width, height))]


def read_pets(source):
    needed = {f"images/{name}.jpg": name for name in (*CATS, *DOGS, *(n for pair in PAIRS for n in pair))}
    with tarfile.open(source / "annotations.tar.gz", "r:gz") as annotations:
        xmls = {
            name: ElementTree.parse(annotations.extractfile(f"annotations/xmls/{name}.xml"))
            for name in needed.values()
        }
    pets = {}
    with tarfile.open(source / "images.tar.gz", "r|gz") as images:
        for entry in images:
            name = needed.pop(entry.name, None)
            if name is None:
                continue
            data = images.extractfile(entry).read()
            with Image.open(BytesIO(data)) as original:
                image = ImageOps.exif_transpose(original).convert("RGB")
            xml = xmls[name]
            if image.size != (int(xml.findtext("size/width")), int(xml.findtext("size/height"))):
                raise ValueError(f"Oxford annotation dimensions differ from {name}")
            heads = []
            for obj in xml.findall("object"):
                box = [int(obj.findtext(f"bndbox/{key}")) for key in ("xmin", "ymin", "xmax", "ymax")]
                heads.append({"label": obj.findtext("name"), "box": normalized_box(box, *image.size)})
            pets[name] = (data, image, heads)
            if not needed:
                break
    if needed:
        raise ValueError(f"Missing Oxford images: {', '.join(needed.values())}")
    return pets


def compose(target, pets):
    size = 384
    canvas = Image.new("RGB", (size * 2, size), "#303030")
    heads = []
    for column, (_, original, labels) in enumerate(pets):
        image = ImageOps.contain(original, (size, size), Image.Resampling.LANCZOS)
        x = column * size + (size - image.width) // 2
        y = (size - image.height) // 2
        canvas.paste(image, (x, y))
        for head in labels:
            x1, y1, x2, y2 = head["box"]
            box = [
                x + x1 * image.width, y + y1 * image.height,
                x + x2 * image.width, y + y2 * image.height,
            ]
            heads.append({"label": head["label"], "box": normalized_box(box, *canvas.size)})
    canvas.save(target)
    return heads


def prepare(source, output):
    pets = read_pets(source)
    output.mkdir(parents=True, exist_ok=True)
    manifest = []
    for group, names in (("cats", CATS), ("dogs", DOGS)):
        for name in names:
            data, _, heads = pets[name]
            file = f"{name}.jpg"
            (output / file).write_bytes(data)
            manifest.append({"group": group, "file": file, "heads": heads})
    for index, pair in enumerate(PAIRS, start=1):
        file = f"mixed-{index}.png"
        heads = compose(output / file, (pets[name] for name in pair))
        manifest.append({"group": "mixed", "file": file, "heads": heads})
    real = "real-mixed.jpg"
    with Image.open(source / real) as image:
        if image.size != (1200, 706):
            raise ValueError("real-mixed.jpg must be downloaded at the documented dimensions")
    copyfile(source / real, output / real)
    manifest.append({
        "group": "mixed",
        "file": real,
        "heads": [
            {"label": "cat", "box": normalized_box((298, 12, 744, 369), 1200, 706)},
            {"label": "dog", "box": normalized_box((381, 318, 765, 533), 1200, 706)},
        ],
    })
    for file in NEGATIVES:
        copyfile(source / file, output / file)
        manifest.append({"group": "negative", "file": file, "heads": []})
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    prepare(args.source, args.output)


if __name__ == "__main__":
    main()
