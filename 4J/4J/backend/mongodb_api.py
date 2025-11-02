# backend/mongodb_api.py
"""
MongoDB API endpoints for Flask app
"""

from flask import request, jsonify
from bson import ObjectId
from datetime import datetime
from mongodb_database import get_db
from mongodb_config import EMR_COLLECTION, LUNG_SCAN_COLLECTION, IMAGE_STORAGE_DIR
import os
import uuid
import base64

# Collection name for patients (for Doctor's Insight)
PATIENTS_COLLECTION = 'patients'


# === Helper Functions ===

def json_serial(obj):
    """JSON serializer for objects not serializable by default json code"""
    if isinstance(obj, ObjectId):
        return str(obj)
    if isinstance(obj, datetime):
        return obj.isoformat()
    raise TypeError(f"Type {type(obj)} not serializable")


# === EMR Records API ===

def create_emr_routes(app):
    """Register EMR-related routes"""
    
    @app.route("/api/emr/upload", methods=["POST"])
    def upload_emr_records():
        """Upload multiple EMR records"""
        try:
            data = request.json
            records = data.get('records', [])
            
            db = get_db()
            emr_collection = db[EMR_COLLECTION]
            patients_collection = db[PATIENTS_COLLECTION]
            created_count = 0
            patients_created = 0
            
            for record_data in records:
                # Parse dates (handle multiple formats)
                admission_date_str = record_data.get('admissionDate', record_data.get('AdmissionDate', ''))
                discharge_date_str = record_data.get('dischargeDate', record_data.get('DischargeDate', ''))
                
                # Try different date formats
                admission_date_obj = None
                discharge_date_obj = None
                date_formats = ['%Y-%m-%d', '%Y/%m/%d', '%m/%d/%Y', '%d/%m/%Y', '%Y-%m-%d %H:%M:%S']
                
                for fmt in date_formats:
                    try:
                        admission_date_obj = datetime.strptime(admission_date_str, fmt)
                        break
                    except (ValueError, TypeError):
                        continue
                
                if not admission_date_obj:
                    # Try parsing as ISO format or default to today
                    try:
                        admission_date_obj = datetime.fromisoformat(admission_date_str.replace('Z', '+00:00'))
                    except:
                        admission_date_obj = datetime.now()
                
                for fmt in date_formats:
                    try:
                        discharge_date_obj = datetime.strptime(discharge_date_str, fmt)
                        break
                    except (ValueError, TypeError):
                        continue
                
                if not discharge_date_obj:
                    try:
                        discharge_date_obj = datetime.fromisoformat(discharge_date_str.replace('Z', '+00:00'))
                    except:
                        discharge_date_obj = datetime.now()
                
                # Check if EMR record already exists
                admission_date_iso = admission_date_obj.date().isoformat()
                existing = emr_collection.find_one({
                    'patient_id': record_data['patientId'],
                    'admission_date': admission_date_iso
                })
                
                if existing:
                    continue  # Skip duplicates
                
                # Insert new EMR record
                record_doc = {
                    'patient_id': record_data['patientId'],
                    'admission_date': admission_date_iso,
                    'discharge_date': discharge_date_obj.date().isoformat(),
                    'department': record_data['department'],
                    'condition': record_data['condition'],
                    'gender': record_data['gender'],
                    'age': record_data['age'],
                    'billing': record_data['billing'],
                    'los': record_data['los'],
                    'created_at': datetime.utcnow(),
                    'updated_at': datetime.utcnow()
                }
                
                emr_collection.insert_one(record_doc)
                created_count += 1
                
                # Also create/update patient record for Doctor's Insight
                patient_id = record_data['patientId']
                existing_patient = patients_collection.find_one({'patient_id': patient_id})
                
                # Calculate risk level based on condition (simplified logic)
                condition = record_data.get('condition', '').lower()
                risk_level = 'low'
                if any(keyword in condition for keyword in ['cancer', 'tumor', 'malignant', 'severe', 'critical', 'acute']):
                    risk_level = 'high'
                elif any(keyword in condition for keyword in ['pneumonia', 'infection', 'abnormal', 'moderate']):
                    risk_level = 'medium'
                
                # Create basic stats from EMR data
                scan_stats = {
                    'lung_area': 0,  # EMR doesn't have scan data
                    'affected_area': 0,
                    'left_lung_volume': 0,
                    'right_lung_volume': 0,
                    'total_pixels': 0,
                    'lung_pixels': 0,
                    'dice_coefficient': 0,
                    'lung_area_cm2': 0,
                    'processing_time': 0,
                    # Add EMR-specific stats
                    'los': record_data.get('los', 0),
                    'billing': record_data.get('billing', 0),
                    'department': record_data.get('department', '')
                }
                
                patient_name = f"Patient {patient_id}"  # Default name
                # Try to extract name if available (some CSV might have name field)
                if 'patientName' in record_data:
                    patient_name = record_data['patientName']
                elif 'name' in record_data:
                    patient_name = record_data['name']
                
                patient_doc = {
                    'patient_id': patient_id,
                    'patient_name': patient_name,
                    'scan_date': admission_date_obj,  # Use already parsed date
                    'condition': record_data.get('condition', ''),
                    'age': record_data.get('age'),
                    'gender': record_data.get('gender', ''),
                    'risk_level': risk_level,
                    'scan_stats': scan_stats,
                    'scan_images': {
                        'original': '',
                        'segmented': '',
                        'overlay': ''
                    },
                    'notes': f"EMR record from {record_data.get('department', 'Unknown')} department. LOS: {record_data.get('los', 0)} days.",
                    'created_at': datetime.utcnow(),
                    'updated_at': datetime.utcnow()
                }
                
                if existing_patient:
                    # Update existing patient with new EMR information
                    patients_collection.update_one(
                        {'patient_id': patient_id},
                        {'$set': {
                            'condition': patient_doc['condition'],
                            'age': patient_doc['age'],
                            'gender': patient_doc.get('gender', existing_patient.get('gender', '')),
                            'risk_level': patient_doc['risk_level'],
                            'scan_stats': patient_doc['scan_stats'],
                            'notes': patient_doc['notes'],
                            'updated_at': datetime.utcnow()
                        }}
                    )
                else:
                    # Create new patient record
                    patients_collection.insert_one(patient_doc)
                    patients_created += 1
            
            return jsonify({
                "success": True,
                "message": f"成功上传 {created_count} 条记录",
                "created": created_count,
                "patients_created": patients_created,
                "patients_updated": created_count - patients_created
            }), 201
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400
    
    @app.route("/api/emr/records", methods=["GET"])
    def get_emr_records():
        """Get all EMR records with optional filters"""
        try:
            db = get_db()
            collection = db[EMR_COLLECTION]
            
            # Build query filter
            query = {}
            
            patient_id = request.args.get('patientId')
            department = request.args.get('department')
            condition = request.args.get('condition')
            start_date = request.args.get('startDate')
            end_date = request.args.get('endDate')
            
            if patient_id:
                query['patient_id'] = patient_id
            if department:
                query['department'] = department
            if condition:
                query['condition'] = condition
            if start_date:
                query['admission_date'] = {'$gte': start_date}
            if end_date:
                if 'admission_date' in query:
                    query['admission_date']['$lte'] = end_date
                else:
                    query['admission_date'] = {'$lte': end_date}
            
            # Fetch records
            records_cursor = collection.find(query).sort('admission_date', -1)
            records = []
            
            for r in records_cursor:
                r['_id'] = str(r['_id'])  # Convert ObjectId to string
                records.append({
                    "id": r['_id'],
                    "patientId": r['patient_id'],
                    "admissionDate": r['admission_date'],
                    "dischargeDate": r['discharge_date'],
                    "department": r['department'],
                    "condition": r['condition'],
                    "gender": r['gender'],
                    "age": r['age'],
                    "billing": r['billing'],
                    "los": r['los']
                })
            
            return jsonify({
                "records": records,
                "count": len(records)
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
            original_data = data['originalImage'].split(',')[1] if ',' in data['originalImage'] else data['originalImage']
            segmented_data = data['segmentedImage'].split(',')[1] if ',' in data['segmentedImage'] else data['segmentedImage']
            overlay_data = data['overlayImage'].split(',')[1] if ',' in data['overlayImage'] else data['overlayImage']
            
            with open(original_path, 'wb') as f:
                f.write(base64.b64decode(original_data))
            with open(segmented_path, 'wb') as f:
                f.write(base64.b64decode(segmented_data))
            with open(overlay_path, 'wb') as f:
                f.write(base64.b64decode(overlay_data))
            
            db = get_db()
            collection = db[LUNG_SCAN_COLLECTION]
            
            scan_doc = {
                'patient_id': data['patientId'],
                'patient_name': data['patientName'],
                'scan_date': datetime.fromisoformat(data['scanDate'].replace('Z', '+00:00')),
                'original_image_path': original_path,
                'segmented_image_path': segmented_path,
                'overlay_image_path': overlay_path,
                'stats': data['stats'],
                'risk_level': data['riskLevel'],
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            }
            
            result = collection.insert_one(scan_doc)
            
            return jsonify({
                "success": True,
                "scanId": str(result.inserted_id),
                "message": "肺部分割扫描保存成功"
            }), 201
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400
    
    @app.route("/api/lung-scans", methods=["GET"])
    def get_lung_scans():
        """Get all lung scans with optional filters"""
        try:
            db = get_db()
            collection = db[LUNG_SCAN_COLLECTION]
            
            # Build query filter
            query = {}
            
            patient_id = request.args.get('patientId')
            risk_level = request.args.get('riskLevel')
            
            if patient_id:
                query['patient_id'] = patient_id
            if risk_level:
                query['risk_level'] = risk_level
            
            # Fetch scans
            scans_cursor = collection.find(query).sort('scan_date', -1)
            scans = []
            
            # Helper function to read image
            def image_to_base64(path):
                try:
                    with open(path, 'rb') as f:
                        return base64.b64encode(f.read()).decode('utf-8')
                except:
                    return None
            
            for s in scans_cursor:
                scan_data = {
                    "id": str(s['_id']),
                    "patientId": s['patient_id'],
                    "patientName": s['patient_name'],
                    "scanDate": s['scan_date'].isoformat() if isinstance(s['scan_date'], datetime) else s['scan_date'],
                    "stats": s['stats'],
                    "riskLevel": s['risk_level']
                }
                
                # Add images if files exist
                orig_img = image_to_base64(s['original_image_path'])
                seg_img = image_to_base64(s['segmented_image_path'])
                overlay_img = image_to_base64(s['overlay_image_path'])
                
                if orig_img:
                    scan_data['originalImage'] = f"data:image/png;base64,{orig_img}"
                if seg_img:
                    scan_data['segmentedImage'] = f"data:image/png;base64,{seg_img}"
                if overlay_img:
                    scan_data['overlayImage'] = f"data:image/png;base64,{overlay_img}"
                
                scans.append(scan_data)
            
            return jsonify({
                "scans": scans,
                "count": len(scans)
            }), 200
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400
    
    @app.route("/api/lung-scans/<scan_id>", methods=["GET"])
    def get_lung_scan(scan_id):
        """Get a specific lung scan by ID"""
        try:
            db = get_db()
            collection = db[LUNG_SCAN_COLLECTION]
            
            scan = collection.find_one({'_id': ObjectId(scan_id)})
            
            if not scan:
                return jsonify({"error": "扫描记录未找到"}), 404
            
            def image_to_base64(path):
                try:
                    with open(path, 'rb') as f:
                        return base64.b64encode(f.read()).decode('utf-8')
                except:
                    return None
            
            scan_data = {
                "id": str(scan['_id']),
                "patientId": scan['patient_id'],
                "patientName": scan['patient_name'],
                "scanDate": scan['scan_date'].isoformat() if isinstance(scan['scan_date'], datetime) else scan['scan_date'],
                "stats": scan['stats'],
                "riskLevel": scan['risk_level']
            }
            
            orig_img = image_to_base64(scan['original_image_path'])
            seg_img = image_to_base64(scan['segmented_image_path'])
            overlay_img = image_to_base64(scan['overlay_image_path'])
            
            if orig_img:
                scan_data['originalImage'] = f"data:image/png;base64,{orig_img}"
            if seg_img:
                scan_data['segmentedImage'] = f"data:image/png;base64,{seg_img}"
            if overlay_img:
                scan_data['overlayImage'] = f"data:image/png;base64,{overlay_img}"
            
            return jsonify(scan_data), 200
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400

