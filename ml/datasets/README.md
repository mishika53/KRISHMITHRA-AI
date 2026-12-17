# Datasets Directory

Place raw and processed crop leaf datasets here (excluded from Git via `.gitignore`).

## Recommended Datasets for Transfer Learning
1. **PlantVillage** (Base leaf representation pretraining — 54,000+ leaf images)
2. **Punjab / Indian Crop Disease Datasets**:
   - Wheat Rust & Foliar Disease Dataset (Yellow Rust, Brown Rust, Healthy)
   - Rice Leaf Diseases Dataset (Blast, Bacterial Blight, Brown Spot, Healthy)
   - Cotton Leaf Disease Dataset (CLCuV, Bacterial Blight, Alternaria, Healthy)
   - Mustard Leaf Disease Dataset (Alternaria Blight, White Rust, Powdery Mildew, Healthy)

## Expected Directory Layout for `ml/training/train.py`
```
ml/datasets/processed/
  train/
    wheat_yellow_rust/
    wheat_brown_rust/
    ...
  val/
    wheat_yellow_rust/
    wheat_brown_rust/
    ...
```
