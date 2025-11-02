# How to Run the Website

This is a full-stack application with a **Python Flask backend** (port 5000) and a **React/TypeScript frontend** (port 3000).

## Prerequisites

1. **Python 3.8+** with pip
2. **Node.js 18+** with npm
3. **MongoDB** (optional - for data persistence)
   - Local MongoDB installation OR
   - MongoDB Atlas cloud account (connection string already configured in `backend/mongodb_config.py`)

## Setup Instructions

### Step 1: Install Backend Dependencies

```powershell
# Navigate to the backend directory
cd backend

# Create a virtual environment (recommended)
python -m venv venv

# Activate the virtual environment
# On Windows PowerShell:
.\venv\Scripts\Activate.ps1
# On Windows CMD:
# venv\Scripts\activate.bat

# Install Python dependencies
pip install -r requirements.txt
```

**Note:** PyTorch installation may take a while. If you encounter issues, you may need to install PyTorch separately based on your system (CPU or GPU support).

### Step 2: Install Frontend Dependencies

```powershell
# Navigate back to the root directory
cd ..

# Install Node.js dependencies
npm install
```

### Step 3: Verify Model File

Make sure the PyTorch model file exists:
- Expected location: `backend/model/unet_model.pth`
- If the model file is missing or in a different location, the backend will attempt to load it automatically

## Running the Application

### Option 1: Run Both Services Separately (Recommended)

**Terminal 1 - Backend (Flask API):**
```powershell
cd backend
python app.py
```

The backend should start on `http://127.0.0.1:5000`

**Terminal 2 - Frontend (React/Vite):**
```powershell
npm run dev
```

The frontend should start on `http://localhost:3000` and automatically open in your browser.

### Option 2: Run Frontend Only (Backend Already Running)

If the backend is already running, just start the frontend:
```powershell
npm run dev
```

## Accessing the Website

Once both services are running:
- **Frontend:** http://localhost:3000
- **Backend API:** http://127.0.0.1:5000

## Troubleshooting

### Backend Issues

1. **Model file not found:**
   - Ensure `backend/model/unet_model.pth` exists
   - Check if the model path in `app.py` is correct

2. **PyTorch installation issues:**
   - For CPU-only: `pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu`
   - For GPU (CUDA): Visit https://pytorch.org/get-started/locally/

3. **MongoDB connection errors:**
   - If you don't need MongoDB, the app should still work for lung segmentation
   - To use MongoDB, update the connection string in `backend/mongodb_config.py`

### Frontend Issues

1. **Port 3000 already in use:**
   - Change the port in `vite.config.ts` or kill the process using port 3000

2. **Cannot connect to backend:**
   - Ensure the backend is running on port 5000
   - Check that the backend URL in frontend code matches `http://127.0.0.1:5000`

### Common Issues

- **CORS errors:** Backend already has CORS enabled, should not be an issue
- **Module not found:** Run `npm install` again or `pip install -r requirements.txt` for Python modules

## Features

- **Lung Segmentation:** Upload CT scan images for automatic lung segmentation using UNet model
- **EMR Analytics:** View and analyze Electronic Medical Records data
- **Patient Scheduling:** Manage patient appointments and records
- **Doctor Insights:** Dashboard for healthcare providers

## Development Notes

- Backend runs with `debug=True` for development
- Frontend uses Vite with hot module replacement
- MongoDB is optional - the app works without it for basic segmentation features

