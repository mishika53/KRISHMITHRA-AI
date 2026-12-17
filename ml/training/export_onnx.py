"""Export KrishiMitra AI PyTorch model to ONNX for backend & browser offline inference.

Usage:
    # Export with a fine-tuned checkpoint:
    python -m ml.training.export_onnx --checkpoint ml/models/mobilenet_v3_small_best.pt

    # Export pretrained ImageNet MobileNetV3-Small backbone (for pipeline & ONNX parity setup):
    python -m ml.training.export_onnx
"""

from __future__ import annotations

import argparse
import inspect
import json
import shutil
from pathlib import Path
from typing import Optional

import numpy as np
import onnx
import onnxruntime as ort
import torch

from ml.training.class_mapping import load_class_labels
from ml.training.model_builder import build_crop_classifier


def export_to_onnx(
    checkpoint_path: Optional[Path] = None,
    output_onnx: Path = Path("ml/models/krishimitra_crop_disease.onnx"),
    labels_path: Path = Path("ml/models/class_labels.json"),
    frontend_models_dir: Optional[Path] = Path("frontend/public/models"),
    architecture: str = "mobilenet_v3_small",
    opset_version: int = 17,
) -> Path:
    labels = load_class_labels(labels_path)
    num_classes = len(labels)

    if checkpoint_path and checkpoint_path.exists():
        ckpt = torch.load(checkpoint_path, map_location="cpu", weights_only=True)
        arch = ckpt.get("architecture", architecture)
        model = build_crop_classifier(num_classes=num_classes, architecture=arch, pretrained=False)
        model.load_state_dict(ckpt["model_state_dict"])
        weights_status = "fine_tuned"
    else:
        arch = architecture
        model = build_crop_classifier(num_classes=num_classes, architecture=arch, pretrained=True)
        weights_status = "imagenet_pretrained_backbone"

    model.eval()
    dummy_input = torch.randn(1, 3, 224, 224, dtype=torch.float32)

    output_onnx.parent.mkdir(parents=True, exist_ok=True)
    export_kwargs = dict(
        export_params=True,
        opset_version=opset_version,
        do_constant_folding=True,
        input_names=["pixel_values"],
        output_names=["logits"],
        dynamic_axes={"pixel_values": {0: "batch_size"}, "logits": {0: "batch_size"}},
    )
    if "dynamo" in inspect.signature(torch.onnx.export).parameters:
        export_kwargs["dynamo"] = False

    torch.onnx.export(
        model,
        dummy_input,
        str(output_onnx),
        **export_kwargs,
    )

    # Validate ONNX graph and numerical parity with PyTorch
    onnx_model = onnx.load(str(output_onnx))
    onnx.checker.check_model(onnx_model)

    with torch.no_grad():
        torch_out = model(dummy_input).numpy()

    session = ort.InferenceSession(str(output_onnx), providers=["CPUExecutionProvider"])
    ort_out = session.run(["logits"], {"pixel_values": dummy_input.numpy()})[0]
    max_diff = float(np.max(np.abs(torch_out - ort_out)))
    print(f"ONNX export verified (max_abs_diff={max_diff:.2e}, status={weights_status})")

    metadata = {
        "model_name": f"krishimitra_{arch}",
        "architecture": arch,
        "input_size": [224, 224],
        "mean": [0.485, 0.456, 0.406],
        "std": [0.229, 0.224, 0.225],
        "num_classes": num_classes,
        "opset_version": opset_version,
        "weights_status": weights_status,
        "max_parity_diff": max_diff,
    }
    meta_path = output_onnx.parent / "model_metadata.json"
    with meta_path.open("w", encoding="utf-8") as handle:
        json.dump(metadata, handle, indent=2)

    if frontend_models_dir:
        frontend_models_dir.mkdir(parents=True, exist_ok=True)
        shutil.copy2(output_onnx, frontend_models_dir / output_onnx.name)
        shutil.copy2(labels_path, frontend_models_dir / labels_path.name)
        shutil.copy2(meta_path, frontend_models_dir / meta_path.name)
        print(f"Synced ONNX model and metadata to {frontend_models_dir}")

    return output_onnx


def main() -> None:
    parser = argparse.ArgumentParser(description="Export KrishiMitra AI model to ONNX")
    parser.add_argument("--checkpoint", type=Path, default=None, help="Optional fine-tuned .pt checkpoint")
    parser.add_argument("--output", type=Path, default=Path("ml/models/krishimitra_crop_disease.onnx"))
    parser.add_argument("--labels", type=Path, default=Path("ml/models/class_labels.json"))
    parser.add_argument("--arch", type=str, default="mobilenet_v3_small", choices=["mobilenet_v3_small", "efficientnet_b0"])
    args = parser.parse_args()

    export_to_onnx(
        checkpoint_path=args.checkpoint,
        output_onnx=args.output,
        labels_path=args.labels,
        architecture=args.arch,
    )


if __name__ == "__main__":
    main()
