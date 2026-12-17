"""Transfer-learning model builder for KrishiMitra AI (MobileNetV3-Small & EfficientNet-B0)."""

from __future__ import annotations

import torch
import torch.nn as nn
from torchvision import models


def build_crop_classifier(
    num_classes: int = 16,
    architecture: str = "mobilenet_v3_small",
    pretrained: bool = True,
    freeze_backbone: bool = False,
) -> nn.Module:
    """Create a pretrained vision backbone with a crop-disease classification head."""
    arch = architecture.lower()

    if arch == "mobilenet_v3_small":
        weights = models.MobileNet_V3_Small_Weights.IMAGENET1K_V1 if pretrained else None
        model = models.mobilenet_v3_small(weights=weights)
        if freeze_backbone:
            for param in model.features.parameters():
                param.requires_grad = False
        in_features = model.classifier[-1].in_features
        model.classifier[-1] = nn.Linear(in_features, num_classes)
        return model

    if arch == "efficientnet_b0":
        weights = models.EfficientNet_B0_Weights.IMAGENET1K_V1 if pretrained else None
        model = models.efficientnet_b0(weights=weights)
        if freeze_backbone:
            for param in model.features.parameters():
                param.requires_grad = False
        in_features = model.classifier[-1].in_features
        model.classifier[-1] = nn.Linear(in_features, num_classes)
        return model

    raise ValueError(f"Unsupported architecture '{architecture}'. Use 'mobilenet_v3_small' or 'efficientnet_b0'.")
