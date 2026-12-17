"""Canonical class label mappings for KrishiMitra AI Punjab crop models."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List

DEFAULT_LABELS_PATH = Path(__file__).resolve().parent.parent / "models" / "class_labels.json"


def load_class_labels(labels_path: Path | str = DEFAULT_LABELS_PATH) -> Dict[int, dict]:
    """Load integer-indexed class metadata from JSON."""
    path = Path(labels_path)
    with path.open("r", encoding="utf-8") as handle:
        raw = json.load(handle)
    return {int(idx): entry for idx, entry in raw.items()}


def get_label_names(labels_path: Path | str = DEFAULT_LABELS_PATH) -> List[str]:
    """Return ordered list of canonical class label strings."""
    mapping = load_class_labels(labels_path)
    return [mapping[idx]["label"] for idx in sorted(mapping.keys())]
