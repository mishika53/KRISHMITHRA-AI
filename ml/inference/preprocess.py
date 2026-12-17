"""Shared image preprocessing for KrishiMitra AI ONNX crop disease inference.

Preprocessing steps intentionally mirror frontend ONNX Runtime Web preprocessing
in `frontend/src/ml/preprocess.ts` so online and offline predictions are consistent.
"""

from __future__ import annotations

from io import BytesIO
from typing import Tuple

import numpy as np
from PIL import Image, ImageOps

INPUT_SIZE: Tuple[int, int] = (224, 224)
IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def preprocess_image_bytes(image_bytes: bytes, target_size: Tuple[int, int] = INPUT_SIZE) -> np.ndarray:
    """Decode raw image bytes, normalize orientation, resize, and return NCHW float32 tensor.

    Args:
        image_bytes: Raw JPEG/PNG/WEBP bytes.
        target_size: Target (width, height), defaulting to (224, 224).

    Returns:
        NumPy array of shape (1, 3, H, W) and dtype float32.
    """
    with Image.open(BytesIO(image_bytes)) as img:
        # Respect EXIF orientation tags common in mobile phone camera photos
        img = ImageOps.exif_transpose(img)
        rgb_img = img.convert("RGB")
        resized = rgb_img.resize(target_size, Image.Resampling.BILINEAR)

    arr = np.asarray(resized, dtype=np.float32) / 255.0
    normalized = (arr - IMAGENET_MEAN) / IMAGENET_STD
    # Convert HWC -> CHW -> NCHW
    chw = np.transpose(normalized, (2, 0, 1))
    return np.expand_dims(chw, axis=0).astype(np.float32)
