# Animal face detection study

The local OWL-ViT prototype found 13 of 22 cat and dog heads at 0.03 confidence and flagged 2 of 4 negative photos. This run supports using it as a baseline for comparison. A dedicated pet-head detector is the next candidate to evaluate before adding animal faces to Culltivate. The app's models, settings, and caches are independent of this study.

## Candidate comparison

| Candidate | Code and weights | Coverage and local runtime |
| --- | --- | --- |
| OWL-ViT base patch32 | Google's Scenic code and original checkpoint are Apache-2.0. The community ONNX card identifies the upstream checkpoint and has no separate license declaration. | Open vocabulary can query other species. This study measured cat and dog prompts using a 156.3 MB INT8 export on the ONNX Runtime CPU provider. [Scenic code license](https://github.com/google-research/scenic/blob/main/LICENSE), [Google checkpoint](https://huggingface.co/google/owlvit-base-patch32), [quantized export](https://huggingface.co/onnx-community/owlvit-base-patch32-ONNX/tree/4cba1467c378f89779ae66c7eff8f0f64985a0e3/onnx) |
| Kudelkin Pets Face Recognition | Source code is Apache-2.0. The author's checkpoint and config archive is CC BY 4.0. | Keypoint R-CNN predicts head regions and landmarks for cats and dogs. The author publishes PyTorch checkpoints in an 821.8 MB archive that includes other models. Measure the exact head checkpoint size and test a standalone export with the native ONNX runtime before integration. Their documentation lists Oxford among the project datasets, so use an independently sourced holdout for the next comparison. [Author's source](https://github.com/MarQuisCheshire/Pets-Face-Recognition), [author's checkpoints](https://zenodo.org/records/6665690) |
| `cat_detection` | Dart code is MIT. The author licenses the localizer and landmark weights CC BY-NC 4.0. | 17 MB TFLite cat-face localizer. Cat-only coverage, a separate runtime format, and restricted weights limit its use here. [Author's model and license notes](https://github.com/hugocornellier/cat_detection#license) |
| Grounding DINO Tiny | Official implementation and author checkpoint are Apache-2.0. | Open-vocabulary detection offers broader species prompts. The 689.4 MB published FP32 checkpoint makes it a heavier baseline. Quantized accuracy, face localization, and native ONNX compatibility remain to be measured. [Official implementation](https://github.com/IDEA-Research/GroundingDINO), [author's checkpoint](https://huggingface.co/IDEA-Research/grounding-dino-tiny) |
| MegaDetector V6 | Microsoft publishes MIT source and names MIT, Apache-2.0, and AGPL-3.0 weights by variant. | Its targets are animals, humans, and vehicles. Animal boxes can narrow a separate head detector's search. [Microsoft's project and model links](https://github.com/microsoft/MegaDetector) |

For broader supervised coverage, [AnimalWeb](https://openaccess.thecvf.com/content_CVPR_2020/papers/Khan_AnimalWeb_A_Large-Scale_Hierarchical_Dataset_of_Annotated_Animal_Faces_CVPR_2020_paper.pdf) is a dataset of animal facial landmarks and a face-detection benchmark. [PetFace](https://github.com/mapooon/PetFace) provides broader animal identification and face alignment experiments under its authors' non-commercial research terms.

## Measured baseline

23 images, 22 reference heads and one CPU pass per confidence setting. Head boxes come from Oxford's annotations for the single-species photos, with two side-by-side compositions made using separate Oxford images. One real mixed photo has two manually drawn boxes. The negatives include two human photos and two photos of objects. [Oxford-IIIT Pet dataset and CC BY-SA 4.0 terms](https://www.robots.ox.ac.uk/~vgg/data/pets/), [Krista Mangulsone's mixed photo and CC0 terms](https://commons.wikimedia.org/wiki/File:Real_life_best_friends_(Unsplash).jpg), [scikit-image negative fixture credits and terms](https://github.com/scikit-image/scikit-image/blob/v0.26.0/src/skimage/data/_fetchers.py)

Matching is one prediction per labeled head of the same species, with intersection over union of at least 0.50. Extra or wrong-species predictions count as false positives. Timing includes resizing, inference, and suppression after a warm-up image. It excludes model initialization and image decode.

| Group | Images | Matches / heads at 0.03 | False-positive boxes | Images with false positives |
| --- | ---: | ---: | ---: | ---: |
| Cats | 8 | 5 / 8 | 5 | 5 / 8 |
| Dogs | 8 | 5 / 8 | 5 | 4 / 8 |
| Mixed | 3 | 3 / 6 | 5 | 3 / 3 |
| Negative | 4 | — | 2 | 2 / 4 |

At 0.03, median CPU time was 289 ms and p90 was 297 ms. At the stricter 0.10 setting, the model returned zero predictions across the sample, with median 301 ms and p90 381 ms. Both runs used Linux x86-64, a Ryzen 5 7500F, two ONNX Runtime 1.29.0 CPU inference threads, 768 × 768 input, and the same 156,319,651-byte INT8 graph. The sample is small, two mixed images are synthetic compositions, and potential training-set overlap is unknown. Only cat and dog prompts were measured. Compatibility with Culltivate's packaged native runtime and performance on RAW files are unverified.

## Reproduce locally

From the repository root, use Python with Pillow, NumPy, ONNX Runtime and Tokenizers. The benchmark runs without network access after setup. Model weights and photos live outside Git.

```sh
work=$(mktemp -d)
python -m venv "$work/venv"
"$work/venv/bin/pip" install Pillow numpy onnxruntime tokenizers
mkdir "$work/model" "$work/source"

owl=https://huggingface.co/onnx-community/owlvit-base-patch32-ONNX/resolve/4cba1467c378f89779ae66c7eff8f0f64985a0e3
curl -fL "$owl/onnx/model_int8.onnx?download=true" -o "$work/model/model_int8.onnx"
curl -fL "$owl/tokenizer.json" -o "$work/model/tokenizer.json"
curl -fL "$owl/preprocessor_config.json" -o "$work/model/preprocessor_config.json"
echo "da62dbb5589017825d5ccd1e369c90ac967430d7963a7f6001f1c374ab44e852  $work/model/model_int8.onnx" | sha256sum -c -

oxford=https://www.robots.ox.ac.uk/~vgg/data/pets/data
curl -fL "$oxford/images.tar.gz" -o "$work/source/images.tar.gz"
curl -fL "$oxford/annotations.tar.gz" -o "$work/source/annotations.tar.gz"
curl -fL 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=1200' -o "$work/source/real-mixed.jpg"

skimage=https://raw.githubusercontent.com/scikit-image/scikit-image/v0.26.0/src/skimage/data
for image in astronaut.png camera.png coffee.png rocket.jpg; do
  curl -fL "$skimage/$image" -o "$work/source/$image"
done

"$work/venv/bin/python" benchmarks/animal-faces/prepare_fixtures.py "$work/source" "$work/fixtures"
"$work/venv/bin/python" benchmarks/animal-faces/benchmark.py \
  --model-dir "$work/model" --manifest "$work/fixtures/manifest.json" --threshold 0.03
```

For single-image inference, use `--image PATH` in place of `--manifest`. The runner prints species, score, and upright normalized corner coordinates for every retained box.
