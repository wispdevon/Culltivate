"""Measure a locally installed OWL-ViT ONNX model on pet-head fixtures."""

import argparse
from collections import defaultdict
import json
from pathlib import Path
from statistics import median, quantiles
from time import perf_counter

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps
from tokenizers import Tokenizer

SPECIES = ("cat", "dog")
PROMPTS = [f"a photo of a {label}'s face" for label in SPECIES]
IOU_LIMIT = 0.5
NMS_LIMIT = 0.3


def overlap(a, b):
    width = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    height = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    intersection = width * height
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    union = area_a + area_b - intersection
    return intersection / union if union else 0


class Detector:
    def __init__(self, directory, threads):
        options = ort.SessionOptions()
        options.intra_op_num_threads = threads
        self.model = directory / "model_int8.onnx"
        self.session = ort.InferenceSession(
            str(self.model), options, providers=["CPUExecutionProvider"]
        )
        tokenizer = Tokenizer.from_file(str(directory / "tokenizer.json"))
        tokenizer.enable_padding(length=16, pad_id=0, pad_token="!")
        tokenizer.enable_truncation(max_length=16)
        encoded = tokenizer.encode_batch(PROMPTS)
        self.inputs = {
            "input_ids": np.asarray([entry.ids for entry in encoded], dtype=np.int64),
            "attention_mask": np.asarray(
                [entry.attention_mask for entry in encoded], dtype=np.int64
            ),
        }
        config = json.loads((directory / "preprocessor_config.json").read_text())
        self.size = (config["size"]["width"], config["size"]["height"])
        self.rescale = config["rescale_factor"]
        self.mean = np.asarray(config["image_mean"], dtype=np.float32)
        self.std = np.asarray(config["image_std"], dtype=np.float32)

    def detect(self, image, threshold):
        resized = image.resize(self.size, Image.Resampling.BICUBIC)
        pixels = np.asarray(resized, dtype=np.float32)
        pixels = (pixels * self.rescale - self.mean) / self.std
        logits, boxes = self.session.run(
            ["logits", "pred_boxes"],
            self.inputs | {"pixel_values": pixels.transpose(2, 0, 1)[None, ...]},
        )
        labels = logits[0].argmax(axis=1)
        confidence = 1 / (1 + np.exp(-np.clip(logits[0].max(axis=1), -80, 80)))
        proposals = []
        for score, label, (cx, cy, width, height) in zip(confidence, labels, boxes[0]):
            if score < threshold:
                continue
            box = np.clip(
                [cx - width / 2, cy - height / 2, cx + width / 2, cy + height / 2],
                0,
                1,
            ).tolist()
            if box[0] < box[2] and box[1] < box[3]:
                proposals.append({"label": SPECIES[label], "score": float(score), "box": box})
        kept = []
        for proposal in sorted(proposals, key=lambda item: item["score"], reverse=True):
            if all(overlap(proposal["box"], other["box"]) <= NMS_LIMIT for other in kept):
                kept.append(proposal)
        return kept


def read_image(path):
    with Image.open(path) as image:
        return ImageOps.exif_transpose(image).convert("RGB")


def matched_count(expected, predicted):
    """Match each prediction to at most one remaining head of the same species."""
    remaining = list(expected)
    matched = 0
    for prediction in predicted:
        candidates = [
            (overlap(head["box"], prediction["box"]), index)
            for index, head in enumerate(remaining)
            if head["label"] == prediction["label"]
        ]
        if candidates:
            score, index = max(candidates)
            if score >= IOU_LIMIT:
                remaining.pop(index)
                matched += 1
    return matched


def evaluate(detector, manifest, threshold):
    fixtures = json.loads(manifest.read_text())
    if not fixtures:
        raise ValueError("the manifest needs at least one image")
    groups = defaultdict(lambda: {
        "images": 0, "heads": 0, "matched": 0, "false_positive_boxes": 0,
        "images_with_false_positives": 0,
    })
    elapsed = []
    detector.detect(Image.new("RGB", (32, 32)), threshold)
    for fixture in fixtures:
        image = read_image(manifest.parent / fixture["file"])
        start = perf_counter()
        predictions = detector.detect(image, threshold)
        elapsed.append((perf_counter() - start) * 1000)
        expected = fixture["heads"]
        matched = matched_count(expected, predictions)
        false_positives = len(predictions) - matched
        group = groups[fixture["group"]]
        group["images"] += 1
        group["heads"] += len(expected)
        group["matched"] += matched
        group["false_positive_boxes"] += false_positives
        group["images_with_false_positives"] += int(false_positives > 0)

    for group in groups.values():
        group["recall"] = group["matched"] / group["heads"] if group["heads"] else None
    return {
        "model_bytes": detector.model.stat().st_size,
        "threshold": threshold,
        "iou": IOU_LIMIT,
        "median_ms": median(elapsed),
        "p90_ms": quantiles(elapsed, n=10, method="inclusive")[8] if len(elapsed) > 1 else elapsed[0],
        "groups": dict(groups),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model-dir", type=Path, required=True)
    parser.add_argument("--threads", type=int, default=2)
    parser.add_argument("--threshold", type=float, default=0.03)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--manifest", type=Path)
    source.add_argument("--image", type=Path)
    args = parser.parse_args()
    if args.threads < 1 or not 0 < args.threshold < 1:
        parser.error("use at least one thread and a threshold between 0 and 1")
    detector = Detector(args.model_dir, args.threads)
    if args.image:
        result = detector.detect(read_image(args.image), args.threshold)
    else:
        result = evaluate(detector, args.manifest, args.threshold)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
