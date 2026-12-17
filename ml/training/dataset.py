"""PyTorch Dataset and augmentation transforms for PlantVillage / Punjab crop datasets."""

from __future__ import annotations

from pathlib import Path
from typing import Dict, Tuple

from torch.utils.data import DataLoader
from torchvision import datasets, transforms

IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)


def get_transforms(image_size: int = 224) -> Dict[str, transforms.Compose]:
    """Return training and validation transforms aligned with inference preprocessing."""
    return {
        "train": transforms.Compose([
            transforms.RandomResizedCrop(image_size, scale=(0.75, 1.0)),
            transforms.RandomHorizontalFlip(p=0.5),
            transforms.RandomVerticalFlip(p=0.2),
            transforms.RandomRotation(degrees=20),
            transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2),
            transforms.ToTensor(),
            transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ]),
        "val": transforms.Compose([
            transforms.Resize((image_size, image_size)),
            transforms.ToTensor(),
            transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ]),
    }


def create_dataloaders(
    data_dir: Path | str,
    batch_size: int = 32,
    num_workers: int = 2,
    image_size: int = 224,
) -> Tuple[DataLoader, DataLoader, Dict[str, int]]:
    """Build train/val DataLoaders from `data_dir/train` and `data_dir/val` folders."""
    root = Path(data_dir)
    train_dir = root / "train"
    val_dir = root / "val"
    if not train_dir.exists() or not val_dir.exists():
        raise FileNotFoundError(
            f"Expected 'train' and 'val' subdirectories under {root}. "
            "Each subdirectory must contain folders named by class label."
        )

    tfms = get_transforms(image_size=image_size)
    train_ds = datasets.ImageFolder(train_dir, transform=tfms["train"])
    val_ds = datasets.ImageFolder(val_dir, transform=tfms["val"])

    train_loader = DataLoader(
        train_ds,
        batch_size=batch_size,
        shuffle=True,
        num_workers=num_workers,
        pin_memory=True,
    )
    val_loader = DataLoader(
        val_ds,
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        pin_memory=True,
    )
    return train_loader, val_loader, train_ds.class_to_idx
