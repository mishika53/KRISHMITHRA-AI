# KrishiMitra AI — Machine Learning Pipeline

## Overview

The ML module provides a modular PyTorch transfer-learning and ONNX Runtime inference pipeline targeting Punjab's priority crops:
- **Wheat**: Yellow Rust, Brown Rust, Septoria Leaf Blotch, Healthy
- **Rice (Paddy)**: Leaf Blast, Bacterial Leaf Blight, Brown Spot, Healthy
- **Cotton**: Cotton Leaf Curl Virus (CLCuV), Bacterial Blight, Alternaria Leaf Spot, Healthy
- **Mustard**: Alternaria Blight, White Rust, Powdery Mildew, Healthy

## Quickstart

### 1. Export Pretrained MobileNetV3-Small ONNX Model
```bash
python -m ml.training.export_onnx
```
This downloads official `torchvision` ImageNet-1K pretrained `MobileNetV3-Small` weights, builds the 16-class classifier, exports `ml/models/krishimitra_crop_disease.onnx` (opset 17), validates numerical parity with ONNX Runtime, and copies the artifact to `frontend/public/models/` for offline browser inference.

### 2. Fine-Tune on PlantVillage + Punjab Crop Datasets
Organize your dataset into `train/<class_label>/` and `val/<class_label>/` folders matching the labels in `ml/models/class_labels.json`:
```bash
python -m ml.training.train --data-dir ml/datasets/processed --arch mobilenet_v3_small --epochs-head 5 --epochs-finetune 15
python -m ml.training.export_onnx --checkpoint ml/models/mobilenet_v3_small_best.pt
```
