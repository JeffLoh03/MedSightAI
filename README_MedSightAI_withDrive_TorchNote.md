# 🩺 MedSight AI
A medical imaging analysis platform featuring **lung segmentation** and **brain tumor detection** using deep learning models.  
The application provides AI-powered medical scan analysis, patient record management, and a doctor insights dashboard.

## 🚀 Features
- 🫁 **Lung Segmentation:** Analyze lung CT scans for abnormalities using a U-Net model.  
- 🧠 **Brain Tumor Detection:** Detect brain tumors using a ResNet34–U-Net segmentation model.  
- 📊 **EMR Analytics:** Upload and analyze Electronic Medical Records (CSV files).  
- 👨‍⚕️ **Doctor Insights:** View patient records, scan results, and overall statistics.  
- 💾 **MongoDB Integration:** Store patient data, scan results, and medical records.  

## 🧩 Model Setup Guide

### 1. Downloading Model Files
You can download both model files from Google Drive:

📂 **Google Drive Link:**  
👉 [https://drive.google.com/drive/folders/15hr4AahlMDsjYaIA2EYwN1LfKQJeqO4K?usp=drive_link](https://drive.google.com/drive/folders/15hr4AahlMDsjYaIA2EYwN1LfKQJeqO4K?usp=drive_link)

**Files included:**
- `Pytorch U-net trained model (2000).pth` — Lung Segmentation Model  
- `PyTorch(Brain_Tumor).pth` — Brain Tumor Detection Model  

After downloading, place them in one of the following folders:

#### Option 1: Create a `models/` folder in project root
```
4J/
├── models/
│   ├── Pytorch U-net trained model (2000).pth
│   └── PyTorch(Brain_Tumor).pth
├── backend/
└── src/
```

#### Option 2: Place inside `backend/models/`
```
4J/
├── backend/
│   ├── models/
│   │   ├── Pytorch U-net trained model (2000).pth
│   │   └── PyTorch(Brain_Tumor).pth
│   └── app.py
└── src/
```

### 2. Configuring Model Paths
Open `backend/app.py` and update the model paths (around line 30):

```python
MODEL_PATH = os.path.join("..", "Pytorch U-net trained model (2000).pth")
BRAIN_TUMOR_MODEL_PATH = os.path.join("..", "PyTorch(Brain_Tumor).pth")
```

#### If using a `models` folder in the root:
```python
MODEL_PATH = os.path.join("..", "models", "Pytorch U-net trained model (2000).pth")
BRAIN_TUMOR_MODEL_PATH = os.path.join("..", "models", "PyTorch(Brain_Tumor).pth")
```

#### If using `backend/models/`:
```python
MODEL_PATH = os.path.join("models", "Pytorch U-net trained model (2000).pth")
BRAIN_TUMOR_MODEL_PATH = os.path.join("models", "PyTorch(Brain_Tumor).pth")
```

#### If using a custom absolute path:
```python
MODEL_PATH = r"C:\path\to\models\Pytorch U-net trained model (2000).pth"
BRAIN_TUMOR_MODEL_PATH = r"C:\path\to\models\PyTorch(Brain_Tumor).pth"
```

### 3. Verifying Model Setup
When starting the backend, confirm these console messages appear:

```
Loading lung segmentation model from: [path]
Lung segmentation model loaded successfully
Loading brain tumor model from: [path]
Brain tumor model loaded successfully with ResNet34 encoder!
```

If errors appear:
- Check file names, spelling, and folder structure.
- Restart the backend after updating paths.

## 🧠 Prerequisites
- **Node.js** (v16+)  
- **Python** (v3.8+)  
- **MongoDB** (local or cloud)  
- **npm** or **yarn**  
- **Git** (optional)

## 🗂️ Project Structure
```
4J/
├── backend/
│   ├── app.py
│   ├── models/
│   ├── mongodb_config.py
│   ├── venv/
│   └── requirements.txt
├── src/
│   └── [frontend source files]
├── models/ (optional)
├── package.json
└── README.md
```

## ⚙️ Installation

### 1. Frontend Setup
```bash
npm install
```

**Frontend Libraries:** React, TypeScript, Vite, Radix UI, Tailwind CSS, Recharts, Sonner, Lucide React

### 2. Backend Setup
```bash
cd backend
.env\Scripts\Activate.ps1   # PowerShell
pip install -r requirements.txt
```

**Backend Libraries:** Flask, Flask-CORS, PyTorch, Torchvision, Pillow, NumPy, PyMongo, segmentation-models-pytorch

## ▶️ Running the Application

### Start Backend
```bash
cd backend
.env\Scripts\Activate.ps1
python app.py
```
Server starts at → `http://127.0.0.1:5000`

### Start Frontend
```bash
npm run dev
```
Frontend starts at → `http://localhost:5173`

## 💻 Usage
1. **Lung Segmentation:** Upload CT image → Analyze → View results  
2. **Brain Tumor Detection:** Upload MRI → Detect → Save results  
3. **EMR Analytics:** Upload CSV → View insights and charts  
4. **Doctor Insights:** View aggregated patient data  

## 🧩 Troubleshooting

### Backend
- `ModuleNotFoundError`: Check venv activation and dependencies.  
- `Model not found`: Ensure `.pth` file paths are correct.  
- Port conflicts: Change port in `app.py` or terminate running process.

### Frontend
- `npm install` fails → run `npm cache clean --force`  
- API errors → ensure backend runs on `127.0.0.1:5000`

### MongoDB
- Connection issues → update connection string in `mongodb_config.py`.  
- Missing database → it will be auto-created on first use.

## 🧪 Development Stack
| Layer | Technology |
|-------|-------------|
| **Frontend** | React + TypeScript + Vite |
| **Backend** | Flask (Python) |
| **Database** | MongoDB |
| **AI Models** | PyTorch (U-Net, ResNet34-U-Net) |

✅ **All set!**  
Once both servers are running, visit  
👉 `http://localhost:5173`  
to explore **MedSight AI**.


---
## ⚠️ Note on Large Files (`torch_cpu.dll` and Model Files)

### About `torch_cpu.dll`
- `torch_cpu.dll` is a **core library file** used by **PyTorch** on Windows for CPU operations.
- It is located in your virtual environment at:
  ```
  backend/venv/Lib/site-packages/torch/lib/torch_cpu.dll
  ```
- This file is automatically installed when you run:
  ```bash
  pip install torch
  ```
- Because it is large and environment-specific, it is **not included in this repository**.

### What You Should Do
- **Do not delete** this file from your local virtual environment—it is required for model loading and segmentation.  
- **Do not commit** this file to GitHub (add `venv/` to `.gitignore`).  
- When other users install dependencies with:
  ```bash
  pip install -r requirements.txt
  ```
  PyTorch will automatically restore this file for them.

### Files Excluded from Version Control
Add these lines to your `.gitignore` file:
```
# Exclude large and environment-specific files
backend/venv/
*.pth
```

