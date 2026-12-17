"""Transfer learning training script for KrishiMitra AI crop disease models.

Supports two-stage fine-tuning:
  1. Freeze ImageNet-pretrained MobileNetV3/EfficientNet backbone and train classification head.
  2. Unfreeze backbone for low-learning-rate end-to-end fine-tuning on PlantVillage / Punjab datasets.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Dict

import torch
import torch.nn as nn
from torch.optim import AdamW
from torch.optim.lr_scheduler import CosineAnnealingLR

from ml.training.dataset import create_dataloaders
from ml.training.model_builder import build_crop_classifier


def evaluate(model: nn.Module, loader: torch.utils.data.DataLoader, criterion: nn.Module, device: torch.device) -> Dict[str, float]:
    model.eval()
    total_loss = 0.0
    correct = 0
    total = 0

    with torch.no_grad():
        for images, labels in loader:
            images = images.to(device)
            labels = labels.to(device)
            logits = model(images)
            loss = criterion(logits, labels)
            total_loss += loss.item() * images.size(0)
            preds = logits.argmax(dim=1)
            correct += (preds == labels).sum().item()
            total += labels.size(0)

    return {
        "loss": total_loss / max(1, total),
        "accuracy": correct / max(1, total),
    }


def train_model(
    data_dir: Path,
    output_dir: Path,
    architecture: str = "mobilenet_v3_small",
    epochs_head: int = 5,
    epochs_finetune: int = 10,
    batch_size: int = 32,
    lr_head: float = 1e-3,
    lr_finetune: float = 2e-4,
) -> Path:
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    train_loader, val_loader, class_to_idx = create_dataloaders(data_dir, batch_size=batch_size)
    num_classes = len(class_to_idx)

    model = build_crop_classifier(
        num_classes=num_classes,
        architecture=architecture,
        pretrained=True,
        freeze_backbone=True,
    ).to(device)

    criterion = nn.CrossEntropyLoss(label_smoothing=0.05)
    output_dir.mkdir(parents=True, exist_ok=True)
    best_acc = 0.0
    best_ckpt = output_dir / f"{architecture}_best.pt"

    # Stage 1: Train classification head
    optimizer = AdamW(filter(lambda p: p.requires_grad, model.parameters()), lr=lr_head, weight_decay=1e-4)
    for epoch in range(1, epochs_head + 1):
        model.train()
        for images, labels in train_loader:
            images, labels = images.to(device), labels.to(device)
            optimizer.zero_grad()
            loss = criterion(model(images), labels)
            loss.backward()
            optimizer.step()

        metrics = evaluate(model, val_loader, criterion, device)
        print(f"[Head Epoch {epoch}/{epochs_head}] val_loss={metrics['loss']:.4f} val_acc={metrics['accuracy']:.4f}")
        if metrics["accuracy"] >= best_acc:
            best_acc = metrics["accuracy"]
            torch.save({"model_state_dict": model.state_dict(), "class_to_idx": class_to_idx, "architecture": architecture}, best_ckpt)

    # Stage 2: Unfreeze all layers for fine-tuning
    for param in model.parameters():
        param.requires_grad = True
    optimizer = AdamW(model.parameters(), lr=lr_finetune, weight_decay=1e-4)
    scheduler = CosineAnnealingLR(optimizer, T_max=max(1, epochs_finetune))

    for epoch in range(1, epochs_finetune + 1):
        model.train()
        for images, labels in train_loader:
            images, labels = images.to(device), labels.to(device)
            optimizer.zero_grad()
            loss = criterion(model(images), labels)
            loss.backward()
            optimizer.step()
        scheduler.step()

        metrics = evaluate(model, val_loader, criterion, device)
        print(f"[FineTune Epoch {epoch}/{epochs_finetune}] val_loss={metrics['loss']:.4f} val_acc={metrics['accuracy']:.4f}")
        if metrics["accuracy"] >= best_acc:
            best_acc = metrics["accuracy"]
            torch.save({"model_state_dict": model.state_dict(), "class_to_idx": class_to_idx, "architecture": architecture}, best_ckpt)

    summary_path = output_dir / "training_summary.json"
    with summary_path.open("w", encoding="utf-8") as handle:
        json.dump({"best_val_accuracy": best_acc, "num_classes": num_classes, "class_to_idx": class_to_idx}, handle, indent=2)
    print(f"Saved best checkpoint to {best_ckpt} (val_acc={best_acc:.4f})")
    return best_ckpt


def main() -> None:
    parser = argparse.ArgumentParser(description="Train KrishiMitra AI crop disease classifier")
    parser.add_argument("--data-dir", type=Path, required=True, help="Dataset root containing train/ and val/ folders")
    parser.add_argument("--output-dir", type=Path, default=Path("ml/models"))
    parser.add_argument("--arch", type=str, default="mobilenet_v3_small", choices=["mobilenet_v3_small", "efficientnet_b0"])
    parser.add_argument("--epochs-head", type=int, default=5)
    parser.add_argument("--epochs-finetune", type=int, default=10)
    parser.add_argument("--batch-size", type=int, default=32)
    args = parser.parse_args()

    train_model(
        data_dir=args.data_dir,
        output_dir=args.output_dir,
        architecture=args.arch,
        epochs_head=args.epochs_head,
        epochs_finetune=args.epochs_finetune,
        batch_size=args.batch_size,
    )


if __name__ == "__main__":
    main()
