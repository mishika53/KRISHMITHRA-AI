# KrishiMitra AI — ML Training & ONNX Export Guide

## Model Architecture
- Backbone: `MobileNetV3-Small` (optionally `EfficientNet-B0`) pretrained on ImageNet-1K via `torchvision.models`.
- Input Tensor: `pixel_values` float32 `[batch, 3, 224, 224]` RGB normalized with ImageNet mean `[0.485, 0.456, 0.406]` and std `[0.229, 0.224, 0.225]`.
- Output Tensor: `logits` float32 `[batch, 16]` corresponding to the 16 canonical classes in `ml/models/class_labels.json`.

## Confidence Thresholding
Both the FastAPI backend (`CropDiseasePredictor`) and the PWA browser engine (`offlineClassifier.ts`) apply softmax over `logits` and require `top_confidence >= 0.65` (configurable via `ML_CONFIDENCE_THRESHOLD` / `VITE_CONFIDENCE_THRESHOLD`). Any prediction below the threshold is flagged as uncertain and never presented as a confirmed diagnosis.

## Fine-Tuning on PlantVillage & Punjab Crop Datasets
1. Download PlantVillage and/or regional Punjab crop leaf datasets (Wheat Rust, Rice Blast/BLB/Brown Spot, Cotton CLCuV/Blight, Mustard Alternaria/White Rust/Powdery Mildew).
2. Structure `ml/datasets/processed/train/<class_label>/` and `val/<class_label>/`.
3. Run two-stage transfer learning:
   ```bash
   python -m ml.training.train --data-dir ml/datasets/processed --arch mobilenet_v3_small --epochs-head 5 --epochs-finetune 15
   ```
4. Export and verify ONNX parity + sync to PWA `frontend/public/models/`:
   ```bash
   python -m ml.training.export_onnx --checkpoint ml/models/mobilenet_v3_small_best.pt
   ```
