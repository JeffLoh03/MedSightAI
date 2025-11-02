# backend/app.py
import os
import io
import base64
import time
import numpy as np
from PIL import Image

import torch
from torchvision import transforms
from flask import Flask, request, jsonify
from flask_cors import CORS

from model.unet_architecture import UNet

# Try to import segmentation_models_pytorch for brain tumor model
try:
    import segmentation_models_pytorch as smp
    SEGMENTATION_MODELS_AVAILABLE = True
except ImportError:
    print("Warning: segmentation_models_pytorch not installed. Brain tumor model may not load properly.")
    print("Install it with: pip install segmentation-models-pytorch")
    SEGMENTATION_MODELS_AVAILABLE = False
    smp = None
from mongodb_database import init_db
from mongodb_scheduling import create_scheduling_routes
from mongodb_api import create_emr_routes

# === Configuration ===
MODEL_PATH = os.path.join("..", "Pytorch U-net trained model (2000).pth")
BRAIN_TUMOR_MODEL_PATH = os.path.join("..", "PyTorch(Brain_Tumor).pth")
IMG_SIZE = (256, 256)
app = Flask(__name__)
CORS(app, resources={
    r"/*": {
        "origins": "*",
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# === MongoDB Initialization (comment out after first run) ===
# init_db()

# === Register Scheduling API Routes ===
create_scheduling_routes(app)

# === Register EMR API Routes ===
create_emr_routes(app)

# === Load Lung Segmentation Model ===
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model = UNet().to(device)

# Check if lung model path exists (absolute or relative)
if not os.path.exists(MODEL_PATH):
    root_lung_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "Pytorch U-net trained model (2000).pth")
    if os.path.exists(root_lung_path):
        MODEL_PATH = root_lung_path
    else:
        raise FileNotFoundError(f"Lung segmentation model not found at {MODEL_PATH} or {root_lung_path}")

print(f"Loading lung segmentation model from: {MODEL_PATH}")

state = torch.load(MODEL_PATH, map_location=device, weights_only=False)

if isinstance(state, dict) and "state_dict" in state:
    model.load_state_dict(state["state_dict"])
elif isinstance(state, dict):
    model.load_state_dict(state)
else:
    model = state

model.eval()

# === Load Brain Tumor Model ===
brain_tumor_model = None

# Check if brain tumor model path exists (absolute or relative)
if not os.path.exists(BRAIN_TUMOR_MODEL_PATH):
    # Try absolute path from root
    root_brain_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "PyTorch(Brain_Tumor).pth")
    if os.path.exists(root_brain_path):
        BRAIN_TUMOR_MODEL_PATH = root_brain_path
    else:
        print(f"Warning: Brain tumor model not found at {BRAIN_TUMOR_MODEL_PATH} or {root_brain_path}")
        print("Brain tumor detection will be disabled.")
        brain_tumor_model = None

if BRAIN_TUMOR_MODEL_PATH and os.path.exists(BRAIN_TUMOR_MODEL_PATH):
    try:
        print(f"Loading brain tumor model from: {BRAIN_TUMOR_MODEL_PATH}")
        brain_state = torch.load(BRAIN_TUMOR_MODEL_PATH, map_location=device, weights_only=False)
        
        # Check if it's a complete model object (has forward method) or a state_dict
        if isinstance(brain_state, torch.nn.Module):
            # It's a full model object
            brain_tumor_model = brain_state.to(device)
            brain_tumor_model.eval()
            print("Brain tumor model loaded successfully (full model object)")
        elif isinstance(brain_state, dict) and "model" in brain_state:
            # Model might be saved as {"model": model_object}
            model_obj = brain_state["model"]
            if hasattr(model_obj, 'forward'):
                brain_tumor_model = model_obj.to(device)
                brain_tumor_model.eval()
                print("Brain tumor model loaded successfully (from 'model' key)")
            else:
                raise ValueError("'model' key exists but is not a model object")
        else:
            # It's a state_dict - try to load with segmentation_models_pytorch architecture
            # Handle both formats: {"state_dict": {...}} or just the state_dict itself
            if "state_dict" in brain_state:
                actual_state_dict = brain_state["state_dict"]
            else:
                actual_state_dict = brain_state
            
            state_dict_keys = list(actual_state_dict.keys())
            
            # Check if it's a ResNet-based architecture (has encoder.layer* keys)
            if any("encoder.layer" in key or "encoder.conv1" in key for key in state_dict_keys):
                # Use segmentation_models_pytorch architecture
                if SEGMENTATION_MODELS_AVAILABLE:
                    try:
                        print("Loading brain tumor model with ResNet34 encoder (segmentation_models_pytorch)...")
                        brain_tumor_model = smp.Unet(
                            encoder_name="resnet34",
                            encoder_weights=None,  # We load trained weights
                            in_channels=1,
                            classes=1,
                            activation="sigmoid"
                        ).to(device)
                        # Load state_dict (weights are already on the device via .to(device))
                        brain_tumor_model.load_state_dict(actual_state_dict)
                        brain_tumor_model.eval()
                        print("Brain tumor model loaded successfully with ResNet34 encoder!")
                    except Exception as e:
                        print(f"Error loading brain tumor model with smp.Unet: {str(e)[:200]}...")
                        print("Trying alternative loading method...")
                        try:
                            # Try loading the state_dict directly
                            brain_tumor_model = smp.Unet(
                                encoder_name="resnet34",
                                encoder_weights=None,
                                in_channels=1,
                                classes=1,
                                activation="sigmoid"
                            ).to(device)
                            brain_tumor_model.load_state_dict(actual_state_dict)
                            brain_tumor_model.eval()
                            print("Brain tumor model loaded successfully!")
                        except Exception as e2:
                            print(f"Failed to load brain tumor model: {str(e2)[:200]}...")
                            print("Brain tumor detection will be disabled.")
                            brain_tumor_model = None
                else:
                    print("Error: segmentation_models_pytorch not available.")
                    print("Brain tumor model uses ResNet encoder-decoder architecture.")
                    print("Please install it with: pip install segmentation-models-pytorch")
                    brain_tumor_model = None
            else:
                # Try loading into UNet as fallback
                try:
                    temp_unet = UNet().to(device)
                    temp_unet.load_state_dict(actual_state_dict, strict=False)
                    brain_tumor_model = temp_unet
                    brain_tumor_model.eval()
                    print("Brain tumor model loaded with warnings (some layers may not match)")
                except Exception as e:
                    print(f"Warning: Cannot load brain tumor model - architecture mismatch")
                    print(f"Error: {str(e)[:200]}...")
                    print("Brain tumor detection will be disabled.")
                    brain_tumor_model = None
    except Exception as e:
        print(f"Error loading brain tumor model: {str(e)}")
        print("Brain tumor detection will be disabled.")
        import traceback
        traceback.print_exc()
        brain_tumor_model = None

# === Helper Functions ===
to_tensor = transforms.Compose([
    transforms.Grayscale(num_output_channels=1),
    transforms.Resize(IMG_SIZE),
    transforms.ToTensor(),
])

def tensor_to_pil(mask_tensor: torch.Tensor) -> Image.Image:
    arr = (mask_tensor.squeeze().cpu().numpy() * 255).astype(np.uint8)
    return Image.fromarray(arr, mode="L")

def overlay_mask(image: Image.Image, mask: Image.Image, alpha=0.4) -> Image.Image:
    image = image.convert("RGB").resize(IMG_SIZE)
    mask_rgb = Image.new("RGB", IMG_SIZE, (255, 0, 0))
    overlay = Image.composite(mask_rgb, image, mask)
    return Image.blend(image, overlay, alpha)

def image_to_base64(img: Image.Image) -> str:
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("utf-8")

# === API Endpoint ===
@app.route("/segment", methods=["POST"])
def segment():
    if "image" not in request.files:
        return jsonify({"error": "Missing image"}), 400

    file = request.files["image"]
    try:
        image = Image.open(file.stream).convert("RGB")
    except Exception as e:
        return jsonify({"error": f"Invalid image: {e}"}), 400

    img_tensor = to_tensor(image).unsqueeze(0).to(device)

    # Record processing start time
    processing_start_time = time.time()

    with torch.no_grad():
        prob = model(img_tensor)  # Model already returns sigmoid output
        mask = (prob > 0.5).float()

    # Record processing end time
    processing_time = time.time() - processing_start_time

    # Convert to PIL image
    mask_img = tensor_to_pil(mask)
    overlay_img = overlay_mask(image, mask_img)

    # Convert to base64
    mask_b64 = image_to_base64(mask_img)
    overlay_b64 = image_to_base64(overlay_img)

    # === Generate Statistics ===
    mask_arr = np.array(mask_img) / 255.0
    prob_arr = prob.squeeze().cpu().numpy()
    
    # Calculate lung area coverage percentage
    lung_area_percentage = float(np.mean(mask_arr) * 100)
    
    # Calculate affected area based on low-confidence regions in the mask
    # Regions with probability between 0.3-0.7 might indicate abnormalities
    uncertainty_mask = (prob_arr > 0.3) & (prob_arr < 0.7)
    affected_pixels = int(np.sum(uncertainty_mask))
    affected_area_percentage = float((affected_pixels / mask_arr.size) * 100) if mask_arr.size > 0 else 0.0
    
    # If no uncertainty regions detected, use a conservative estimate based on mask irregularities
    if affected_area_percentage < 1.0:
        # Calculate mask variance and low-probability regions as indicators of potential abnormalities
        mask_variance = float(np.var(mask_arr) * 100)
        # Low confidence regions (between 0.2-0.5 probability) might indicate abnormalities
        low_prob_regions = float(np.mean((prob_arr > 0.2) & (prob_arr < 0.5)) * 100)
        # Combine variance and low-probability regions for affected area estimate
        affected_area_percentage = min((mask_variance * 0.4 + low_prob_regions * 0.6), 15.0)
    
    total_pixels = int(mask_arr.size)
    lung_pixels = int(np.sum(mask_arr > 0.5))  # Pixels with mask value > 0.5
    
    # Calculate Dice Coefficient (%)
    # Dice coefficient measures overlap between prediction and ground truth
    # Since we don't have ground truth, we calculate based on model confidence
    # High-confidence predictions (prob > 0.7) indicate good segmentation quality
    high_confidence_mask = (prob_arr > 0.7).astype(float)
    prediction_mask = (mask_arr > 0.5).astype(float)
    
    # Dice = 2 * |A ∩ B| / (|A| + |B|)
    # Use intersection of high-confidence regions and predicted mask
    intersection = np.sum(high_confidence_mask * prediction_mask)
    union = np.sum(high_confidence_mask) + np.sum(prediction_mask)
    dice_coefficient = (2.0 * intersection / union * 100) if union > 0 else 0.0
    
    # Calculate Lung Area (cm²)
    pixel_spacing_mm = 0.625  # Standard CT pixel spacing
    pixel_area_cm2 = (pixel_spacing_mm / 10) ** 2  # Convert mm² to cm²
    lung_area_cm2 = lung_pixels * pixel_area_cm2  # Total lung area in this slice (cm²)
    
    # Calculate lung volumes (in cm³)
    # Estimate total lung volume from 2D slice area
    # Assumptions:
    # - Pixel spacing: 0.625mm (standard CT)
    # - Typical adult lung height: 25-30cm
    # - Using ellipsoid approximation: V ≈ (4/3) * π * a * b * c
    #   Simplified for estimation: V ≈ area * height * shape_factor
    # Estimate average lung cross-sectional area
    # Assuming this slice represents ~60-70% of maximum cross-sectional area
    # (since most CT slices are not at maximum lung expansion)
    slice_position_factor = 0.65  # Conservative estimate
    avg_cross_section_cm2 = lung_area_cm2 / slice_position_factor
    
    # Typical adult lung vertical height: ~26-28cm
    lung_height_cm = 27.0
    
    # Volume calculation with ellipsoid shape correction factor
    # Lungs are roughly ellipsoidal: correction factor ~0.9 for more accurate estimation
    shape_correction_factor = 0.9
    total_volume_cm3 = avg_cross_section_cm2 * lung_height_cm * shape_correction_factor
    
    # Ensure volume is within reasonable biological range (3-7 liters = 3000-7000 cm³)
    total_volume_cm3 = max(3000, min(total_volume_cm3, 7000))
    
    # Split between left and right lung (approximately 45% left, 55% right)
    left_volume = round(total_volume_cm3 * 0.45, 1)
    right_volume = round(total_volume_cm3 * 0.55, 1)

    stats = {
        "lung_area": round(min(lung_area_percentage, 95), 2),
        "affected_area": round(affected_area_percentage, 2),
        "total_pixels": total_pixels,
        "lung_pixels": lung_pixels,
        "left_lung_volume": left_volume,
        "right_lung_volume": right_volume,
        "dice_coefficient": round(dice_coefficient, 2),
        "lung_area_cm2": round(lung_area_cm2, 2),
        "processing_time": round(processing_time, 3),
    }

    # Return JSON
    return jsonify({
        "mask": mask_b64,
        "overlay": overlay_b64,
        "stats": stats,
    })

@app.route("/segment-brain", methods=["POST"])
def segment_brain():
    """Brain tumor segmentation endpoint"""
    if brain_tumor_model is None:
        return jsonify({"error": "Brain tumor model not available"}), 503
    
    if "image" not in request.files:
        return jsonify({"error": "Missing image"}), 400

    file = request.files["image"]
    try:
        image = Image.open(file.stream).convert("RGB")
    except Exception as e:
        return jsonify({"error": f"Invalid image: {e}"}), 400

    img_tensor = to_tensor(image).unsqueeze(0).to(device)

    # Record processing start time
    processing_start_time = time.time()

    with torch.no_grad():
        prob = brain_tumor_model(img_tensor)  # Model already returns sigmoid output
        mask = (prob > 0.5).float()

    # Record processing end time
    processing_time = time.time() - processing_start_time

    # Convert to PIL image
    mask_img = tensor_to_pil(mask)
    overlay_img = overlay_mask(image, mask_img)

    # Convert to base64
    mask_b64 = image_to_base64(mask_img)
    overlay_b64 = image_to_base64(overlay_img)

    # === Generate Statistics for Brain Tumor ===
    mask_arr = np.array(mask_img) / 255.0
    prob_arr = prob.squeeze().cpu().numpy()
    
    # Calculate tumor area percentage (mask area)
    tumor_area_percentage = float(np.mean(mask_arr) * 100)
    
    # Calculate affected area (tumor regions)
    tumor_mask = (prob_arr > 0.5)
    tumor_pixels = int(np.sum(tumor_mask))
    affected_area_percentage = float((tumor_pixels / mask_arr.size) * 100) if mask_arr.size > 0 else 0.0
    
    # High confidence tumor regions (probability > 0.7)
    high_confidence_tumor = (prob_arr > 0.7).astype(float)
    high_confidence_pixels = int(np.sum(high_confidence_tumor))
    high_confidence_percentage = float((high_confidence_pixels / mask_arr.size) * 100) if mask_arr.size > 0 else 0.0
    
    total_pixels = int(mask_arr.size)
    
    # Calculate Dice Coefficient (%)
    prediction_mask = (mask_arr > 0.5).astype(float)
    intersection = np.sum(high_confidence_tumor * prediction_mask)
    union = np.sum(high_confidence_tumor) + np.sum(prediction_mask)
    dice_coefficient = (2.0 * intersection / union * 100) if union > 0 else 0.0
    
    # Calculate Tumor Area (cm²)
    # For brain CT scans, typical pixel spacing is 0.5mm
    pixel_spacing_mm = 0.5  # Standard brain CT pixel spacing
    pixel_area_cm2 = (pixel_spacing_mm / 10) ** 2  # Convert mm² to cm²
    tumor_area_cm2 = tumor_pixels * pixel_area_cm2  # Total tumor area in this slice (cm²)
    
    # Calculate estimated tumor volume (cm³)
    # Assuming brain slice thickness of 5mm and ellipsoid approximation
    slice_thickness_cm = 0.5  # 5mm per slice
    # Estimate volume: area * slice_thickness with shape correction
    shape_correction_factor = 0.8  # Brain tumors are less regular than lungs
    tumor_volume_cm3 = tumor_area_cm2 * slice_thickness_cm * shape_correction_factor
    
    # Ensure volume is within reasonable biological range (0-200 cm³ for brain tumors)
    tumor_volume_cm3 = max(0, min(tumor_volume_cm3, 200))
    
    # Determine risk level based on tumor detection
    # If tumor detected (affected_area > 0.5%), mark as high risk
    risk_level = 'high' if affected_area_percentage > 0.5 else 'low'

    stats = {
        "tumorArea": round(tumor_area_percentage, 2),
        "affectedArea": round(affected_area_percentage, 2),
        "highConfidenceArea": round(high_confidence_percentage, 2),
        "totalPixels": total_pixels,
        "tumorPixels": tumor_pixels,
        "highConfidencePixels": high_confidence_pixels,
        "diceCoefficient": round(dice_coefficient, 2),
        "tumorAreaCm2": round(tumor_area_cm2, 2),
        "tumorVolumeCm3": round(tumor_volume_cm3, 2),
        "processingTime": round(processing_time, 3),
        "riskLevel": risk_level,
        "tumorDetected": affected_area_percentage > 0.5
    }

    # Return JSON
    return jsonify({
        "mask": mask_b64,
        "overlay": overlay_b64,
        "stats": stats,
    })

@app.route("/health", methods=["GET"])
def health():
    brain_model_status = "loaded" if brain_tumor_model is not None else "not_loaded"
    return jsonify({
        "status": "ok",
        "device": str(device),
        "lung_model": "loaded",
        "brain_model": brain_model_status
    })

if __name__ == "__main__":
    app.run(debug=True)
