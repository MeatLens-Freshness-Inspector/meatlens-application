# MeatLens Plug-and-Play Training Handoff

MeatLens collects, labels, corrects (including disputed records), and exports
ready-to-train datasets directly from the **Developer Dashboard**. Actual model
training runs locally or on any notebook environment (e.g., Google Colab), then
results plug right back into the app.

## 1. Export the dataset from MeatLens
1. Open **Developer Dashboard → Datasets & Ground Truth Labels**.
2. Review/update `manual classification` labels (or apply approved disputes).
3. Click **Export Dataset** and download the generated ZIP.

Each exported ZIP contains:
- `inspections.csv` — `date`, `meat`, `meat type scope`, `manual classification`, `confidence`, `image file`
- `images/` — downloaded sample photos referenced by `inspections.csv`
- `manifest.json` — export counts, filters, and `rowsMissingImages`
- `training_manifest_template.json` — starter schema for re-import
- `README.md` — quick instructions bundled inside the archive

## 2. Train locally (or in Google Colab)
Unzip the export, train your CNN/ONNX pipeline using `inspections.csv` and
`images/`, and save your exported artifact(s) (for example, `model.onnx`) plus
your normalized evaluation metrics (`0.0` to `1.0`).

## 3. Package and plug the results back into MeatLens
Run the included stdlib-only packager:

```bash
python meatlens-app-intelligence/training/package_training_run.py \
  --run-id mobilenetv3small-2026-12-24 \
  --model-family mobilenetv3small \
  --model-variant cnn_only \
  --model-version v1.0.0 \
  --dataset-name meatlens-exported-dataset \
  --record-count 420 \
  --accuracy 0.91 \
  --precision 0.90 \
  --recall 0.91 \
  --f1-score 0.905 \
  --artifact model.onnx:"Trained ONNX model" \
  --output training-run-mobilenetv3small.zip
```

Upload the generated ZIP in **Developer Dashboard → Training → Import Run Results**.
The backend validates `manifest.json` and every listed artifact, stores the run,
and updates the dashboard overview immediately.

## Optional: In-App Cloud Training Modes
Inside **Developer Dashboard → Training**, two additional flows build on the
same `training-runs` store:
- **Google Colab Bridge (free GPU, available immediately once DB migration is applied):**
  Generates a pre-configured `.ipynb` notebook (and copyable cell) with a
  short-lived dataset download URL and callback token so Colab streams live
  progress and auto-imports the finished ONNX run without manual zipping.
- **AWS EC2 Worker (blueprint, not deployed yet):**
  See `meatlens-app-intelligence/ec2-training/README.md` for fully automated,
  headless EC2 training once deployed.
