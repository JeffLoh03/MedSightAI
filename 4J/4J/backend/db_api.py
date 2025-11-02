# backend/db_api.py
"""
Database API endpoints for Flask app
Add these routes to your app.py
"""

from flask import request, jsonify
from sqlalchemy.orm import Session
from sqlalchemy import desc
from datetime import datetime
from database import get_db, EMRRecord, LungScan
from db_config import IMAGE_STORAGE_DIR
import os
import uuid


# === EMR Records API ===

def create_emr_routes(app):
    """Register EMR-related routes"""
    
    @app.route("/api/emr/upload", methods=["POST"])
    def upload_emr_records():
        """Upload multiple EMR records"""
        try:
            data = request.json
            records = data.get('records', [])
            
            db: Session = next(get_db())
            created_records = []
            
            for record_data in records:
                # Check if record already exists
                existing = db.query(EMRRecord).filter(
                    EMRRecord.patient_id == record_data['patientId'],
                    EMRRecord.admission_date == datetime.strptime(record_data['admissionDate'], '%Y-%m-%d').date()
                ).first()
                
                if existing:
                    continue  # Skip duplicates
                
                record = EMRRecord(
                    patient_id=record_data['patientId'],
                    admission_date=datetime.strptime(record_data['admissionDate'], '%Y-%m-%d').date(),
                    discharge_date=datetime.strptime(record_data['dischargeDate'], '%Y-%m-%d').date(),
                    department=record_data['department'],
                    condition=record_data['condition'],
                    gender=record_data['gender'],
                    age=record_data['age'],
                    billing=record_data['billing'],
                    los=record_data['los']
                )
                db.add(record)
                created_records.append(record_data['patientId'])
            
            db.commit()
            return jsonify({
                "success": True,
                "message": f"Uploaded {len(created_records)} records",
                "created": len(created_records)
            }), 201
            
        except Exception as e:
            if 'db' in locals():
                db.rollback()
            return jsonify({"error": str(e)}), 400
    
    @app.route("/api/emr/records", methods=["GET"])
    def get_emr_records():
        """Get all EMR records with optional filters"""
        try:
            db: Session = next(get_db())
            
            # Get query parameters
            patient_id = request.args.get('patientId')
            department = request.args.get('department')
            condition = request.args.get('condition')
            start_date = request.args.get('startDate')
            end_date = request.args.get('endDate')
            
            query = db.query(EMRRecord)
            
            if patient_id:
                query = query.filter(EMRRecord.patient_id == patient_id)
            if department:
                query = query.filter(EMRRecord.department == department)
            if condition:
                query = query.filter(EMRRecord.condition == condition)
            if start_date:
                query = query.filter(EMRRecord.admission_date >= datetime.strptime(start_date, '%Y-%m-%d').date())
            if end_date:
                query = query.filter(EMRRecord.admission_date <= datetime.strptime(end_date, '%Y-%m-%d').date())
            
            records = query.order_by(desc(EMRRecord.admission_date)).all()
            
            return jsonify({
                "records": [{
                    "patientId": r.patient_id,
                    "admissionDate": r.admission_date.isoformat(),
                    "dischargeDate": r.discharge_date.isoformat(),
                    "department": r.department,
                    "condition": r.condition,
                    "gender": r.gender,
                    "age": r.age,
                    "billing": r.billing,
                    "los": r.los
                } for r in records]
            }), 200
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400


# === Lung Scan API ===

def create_lung_scan_routes(app):
    """Register lung scan-related routes"""
    
    @app.route("/api/lung-scans", methods=["POST"])
    def save_lung_scan():
        """Save lung scan result to database"""
        try:
            data = request.json
            
            # Save images to filesystem
            scan_id = str(uuid.uuid4())
            original_path = os.path.join(IMAGE_STORAGE_DIR, f"{scan_id}_original.png")
            segmented_path = os.path.join(IMAGE_STORAGE_DIR, f"{scan_id}_segmented.png")
            overlay_path = os.path.join(IMAGE_STORAGE_DIR, f"{scan_id}_overlay.png")
            
            # Decode and save base64 images
            import base64
            with open(original_path, 'wb') as f:
                f.write(base64.b64decode(data['originalImage'].split(',')[1]))
            with open(segmented_path, 'wb') as f:
                f.write(base64.b64decode(data['segmentedImage'].split(',')[1]))
            with open(overlay_path, 'wb') as f:
                f.write(base64.b64decode(data['overlayImage'].split(',')[1]))
            
            db: Session = next(get_db())
            scan = LungScan(
                patient_id=data['patientId'],
                patient_name=data['patientName'],
                scan_date=datetime.fromisoformat(data['scanDate'].replace('Z', '+00:00')),
                original_image_path=original_path,
                segmented_image_path=segmented_path,
                overlay_image_path=overlay_path,
                stats=data['stats'],
                risk_level=data['riskLevel']
            )
            
            db.add(scan)
            db.commit()
            
            return jsonify({
                "success": True,
                "scanId": scan.id,
                "message": "Lung scan saved successfully"
            }), 201
            
        except Exception as e:
            if 'db' in locals():
                db.rollback()
            return jsonify({"error": str(e)}), 400
    
    @app.route("/api/lung-scans", methods=["GET"])
    def get_lung_scans():
        """Get all lung scans with optional filters"""
        try:
            db: Session = next(get_db())
            
            patient_id = request.args.get('patientId')
            risk_level = request.args.get('riskLevel')
            
            query = db.query(LungScan)
            
            if patient_id:
                query = query.filter(LungScan.patient_id == patient_id)
            if risk_level:
                query = query.filter(LungScan.risk_level == risk_level)
            
            scans = query.order_by(desc(LungScan.scan_date)).all()
            
            # Read images and convert to base64
            import base64
            def image_to_base64(path):
                with open(path, 'rb') as f:
                    return base64.b64encode(f.read()).decode('utf-8')
            
            return jsonify({
                "scans": [{
                    "id": s.id,
                    "patientId": s.patient_id,
                    "patientName": s.patient_name,
                    "scanDate": s.scan_date.isoformat(),
                    "originalImage": f"data:image/png;base64,{image_to_base64(s.original_image_path)}",
                    "segmentedImage": f"data:image/png;base64,{image_to_base64(s.segmented_image_path)}",
                    "overlayImage": f"data:image/png;base64,{image_to_base64(s.overlay_image_path)}",
                    "stats": s.stats,
                    "riskLevel": s.risk_level
                } for s in scans]
            }), 200
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400
    
    @app.route("/api/lung-scans/<int:scan_id>", methods=["GET"])
    def get_lung_scan(scan_id):
        """Get a specific lung scan by ID"""
        try:
            db: Session = next(get_db())
            scan = db.query(LungScan).filter(LungScan.id == scan_id).first()
            
            if not scan:
                return jsonify({"error": "Scan not found"}), 404
            
            import base64
            def image_to_base64(path):
                with open(path, 'rb') as f:
                    return base64.b64encode(f.read()).decode('utf-8')
            
            return jsonify({
                "id": scan.id,
                "patientId": scan.patient_id,
                "patientName": scan.patient_name,
                "scanDate": scan.scan_date.isoformat(),
                "originalImage": f"data:image/png;base64,{image_to_base64(scan.original_image_path)}",
                "segmentedImage": f"data:image/png;base64,{image_to_base64(scan.segmented_image_path)}",
                "overlayImage": f"data:image/png;base64,{image_to_base64(scan.overlay_image_path)}",
                "stats": scan.stats,
                "riskLevel": scan.risk_level
            }), 200
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400

