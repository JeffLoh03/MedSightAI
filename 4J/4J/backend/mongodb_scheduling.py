# backend/mongodb_scheduling.py
"""
MongoDB API - Scheduling-focused database
Patients are created from lung scans or manual entry, with scheduling as the primary feature
"""

from flask import request, jsonify
from bson import ObjectId
from datetime import datetime
from mongodb_database import get_db
import base64

# Collection name for patients/appointments
PATIENTS_COLLECTION = 'patients'
APPOINTMENTS_COLLECTION = 'appointments'


def create_scheduling_routes(app):
    """Register scheduling-related routes"""
    
    # === Save Scan as Patient Record (Lung or Brain Tumor) ===
    @app.route("/api/patients/from-scan", methods=["POST"])
    def save_patient_from_scan():
        """Save scan (lung or brain tumor) and create patient record with images"""
        try:
            data = request.json
            
            # Extract base64 image data (keep as base64 for storage in MongoDB)
            original_image = data.get('originalImage', '')
            segmented_image = data.get('segmentedImage', '')
            overlay_image = data.get('overlayImage', '')
            
            # Ensure base64 strings have data URL prefix
            if original_image and not original_image.startswith('data:'):
                original_image = f"data:image/png;base64,{original_image}"
            if segmented_image and not segmented_image.startswith('data:'):
                segmented_image = f"data:image/png;base64,{segmented_image}"
            if overlay_image and not overlay_image.startswith('data:'):
                overlay_image = f"data:image/png;base64,{overlay_image}"
            
            # Determine scan type (default to 'lung' for backward compatibility)
            scan_type = data.get('scanType', 'lung')
            
            db = get_db()
            patients_collection = db[PATIENTS_COLLECTION]
            
            # Check if patient already exists
            existing_patient = patients_collection.find_one({'patient_id': data['patientId']})
            
            # Determine condition based on scan type
            if scan_type == 'brain':
                condition = 'Brain Tumor Detected' if data.get('stats', {}).get('tumorDetected', False) else 'Brain Scan Normal'
            else:
                condition = 'Lung Abnormality Detected'
            
            patient_doc = {
                'patient_id': data['patientId'],
                'patient_name': data['patientName'],
                
                # Scan data
                'scan_date': datetime.fromisoformat(data['scanDate'].replace('Z', '+00:00')),
                'scan_type': scan_type,  # 'lung' or 'brain'
                'scan_images': {
                    'original': original_image,
                    'segmented': segmented_image,
                    'overlay': overlay_image,
                },
                'scan_stats': data['stats'],
                'risk_level': data['riskLevel'],
                
                # Patient info (can be updated later)
                'age': None,
                'condition': condition,
                'notes': '',
                
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            }
            
            if existing_patient:
                # Update existing patient with new scan
                # Check if we should update or add as a new scan record
                update_data = {
                    'scan_date': patient_doc['scan_date'],
                    'scan_type': patient_doc['scan_type'],
                    'scan_images': patient_doc['scan_images'],
                    'scan_stats': patient_doc['scan_stats'],
                    'risk_level': patient_doc['risk_level'],
                    'condition': patient_doc['condition'],
                    'updated_at': datetime.utcnow()
                }
                
                # If patient has multiple scan types, preserve both conditions
                existing_condition = existing_patient.get('condition', '')
                if scan_type == 'brain' and 'Lung' in existing_condition:
                    update_data['condition'] = f"{existing_condition} | Brain Tumor Detected"
                elif scan_type == 'lung' and 'Brain' in existing_condition:
                    update_data['condition'] = f"Lung Abnormality Detected | {existing_condition.split('|')[1] if '|' in existing_condition else existing_condition}"
                
                patients_collection.update_one(
                    {'patient_id': data['patientId']},
                    {'$set': update_data}
                )
                patient_id = existing_patient['_id']
            else:
                # Create new patient
                result = patients_collection.insert_one(patient_doc)
                patient_id = result.inserted_id
            
            return jsonify({
                "success": True,
                "patientId": str(patient_id),
                "message": "Patient record saved successfully"
            }), 201
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400
    
    # === Get All Patients ===
    @app.route("/api/patients", methods=["GET"])
    def get_patients():
        """Get all patients from both patients collection and emr_records collection"""
        try:
            db = get_db()
            patients_collection = db[PATIENTS_COLLECTION]
            from mongodb_config import EMR_COLLECTION
            emr_collection = db[EMR_COLLECTION]
            
            # Get patients from patients collection (lung scan patients)
            patients = list(patients_collection.find().sort('scan_date', -1))
            
            # Get unique patients from EMR records (CSV uploaded patients)
            emr_records = list(emr_collection.find().sort('admission_date', -1))
            
            # Track which patient IDs we've already added
            added_patient_ids = set()
            
            result = []
            
            # First, add patients from patients collection
            for p in patients:
                # Convert scan_stats from snake_case to camelCase for frontend
                scan_stats = p.get('scan_stats', {})
                scan_type = p.get('scan_type', 'lung')
                stats_camel = {}
                if isinstance(scan_stats, dict):
                    if scan_type == 'brain':
                        # Brain tumor stats
                        stats_camel = {
                            'tumorArea': scan_stats.get('tumorArea', 0),
                            'affectedArea': scan_stats.get('affectedArea', 0),
                            'highConfidenceArea': scan_stats.get('highConfidenceArea', 0),
                            'totalPixels': scan_stats.get('totalPixels', 0),
                            'tumorPixels': scan_stats.get('tumorPixels', 0),
                            'highConfidencePixels': scan_stats.get('highConfidencePixels', 0),
                            'diceCoefficient': scan_stats.get('diceCoefficient', 0),
                            'tumorAreaCm2': scan_stats.get('tumorAreaCm2', 0),
                            'tumorVolumeCm3': scan_stats.get('tumorVolumeCm3', 0),
                            'processingTime': scan_stats.get('processingTime', 0),
                            'tumorDetected': scan_stats.get('tumorDetected', False),
                            'riskLevel': scan_stats.get('riskLevel', 'low')
                        }
                    else:
                        # Lung segmentation stats
                        stats_camel = {
                            'lungArea': scan_stats.get('lung_area', scan_stats.get('lungArea', 0)),
                            'affectedArea': scan_stats.get('affected_area', scan_stats.get('affectedArea', 0)),
                            'leftLungVolume': scan_stats.get('left_lung_volume', scan_stats.get('leftLungVolume', 0)),
                            'rightLungVolume': scan_stats.get('right_lung_volume', scan_stats.get('rightLungVolume', 0)),
                            'totalPixels': scan_stats.get('total_pixels', scan_stats.get('totalPixels', 0)),
                            'lungPixels': scan_stats.get('lung_pixels', scan_stats.get('lungPixels', 0)),
                            'diceCoefficient': scan_stats.get('dice_coefficient', scan_stats.get('diceCoefficient', 0)),
                            'lungAreaCm2': scan_stats.get('lung_area_cm2', scan_stats.get('lungAreaCm2', 0)),
                            'processingTime': scan_stats.get('processing_time', scan_stats.get('processingTime', 0)),
                            # Keep EMR-specific stats if present
                            'los': scan_stats.get('los', 0),
                            'billing': scan_stats.get('billing', 0),
                            'department': scan_stats.get('department', '')
                        }
                
                patient_data = {
                    "id": str(p['_id']),
                    "patientId": p['patient_id'],
                    "patientName": p['patient_name'],
                    "scanDate": p['scan_date'].isoformat() if isinstance(p['scan_date'], datetime) else p['scan_date'],
                    "scanType": p.get('scan_type', 'lung'),  # Default to 'lung' for backward compatibility
                    "stats": stats_camel,
                    "riskLevel": p.get('risk_level', 'low'),
                    "condition": p.get('condition', ''),
                    "age": p.get('age'),
                    "notes": p.get('notes', '')
                }
                
                # Get images from MongoDB (stored as base64)
                if 'scan_images' in p:
                    images = p['scan_images']
                    if isinstance(images, dict):
                        if images.get('original'):
                            patient_data['originalImage'] = images['original']
                        if images.get('segmented'):
                            patient_data['segmentedImage'] = images['segmented']
                        if images.get('overlay'):
                            patient_data['overlayImage'] = images['overlay']
                
                result.append(patient_data)
                added_patient_ids.add(p['patient_id'])
            
            # Now add patients from EMR records (CSV uploaded) that aren't already added
            # Group EMR records by patient_id to get the most recent admission for each patient
            emr_by_patient = {}
            for emr in emr_records:
                patient_id = emr.get('patient_id')
                if not patient_id:
                    continue
                
                # If patient not in emr_by_patient or this is a newer admission, store it
                if patient_id not in emr_by_patient:
                    emr_by_patient[patient_id] = emr
                else:
                    # Compare dates to keep the most recent admission
                    current_date = emr_by_patient[patient_id].get('admission_date', '')
                    new_date = emr.get('admission_date', '')
                    if new_date > current_date:
                        emr_by_patient[patient_id] = emr
            
            # Add EMR patients that aren't already in patients collection
            for patient_id, emr in emr_by_patient.items():
                if patient_id in added_patient_ids:
                    continue  # Skip if already added from patients collection
                
                # Calculate risk level based on condition
                condition = emr.get('condition', '').lower()
                risk_level = 'low'
                if any(keyword in condition for keyword in ['cancer', 'tumor', 'malignant', 'severe', 'critical', 'acute']):
                    risk_level = 'high'
                elif any(keyword in condition for keyword in ['pneumonia', 'infection', 'abnormal', 'moderate']):
                    risk_level = 'medium'
                
                # Create stats from EMR data
                stats_camel = {
                    'lungArea': 0,
                    'affectedArea': 0,
                    'leftLungVolume': 0,
                    'rightLungVolume': 0,
                    'totalPixels': 0,
                    'lungPixels': 0,
                    'diceCoefficient': 0,
                    'lungAreaCm2': 0,
                    'processingTime': 0,
                    # EMR-specific stats
                    'los': emr.get('los', 0),
                    'billing': emr.get('billing', 0),
                    'department': emr.get('department', '')
                }
                
                # Parse admission date
                admission_date = emr.get('admission_date')
                if isinstance(admission_date, str):
                    try:
                        from datetime import datetime as dt
                        admission_date = dt.strptime(admission_date, '%Y-%m-%d')
                    except:
                        admission_date = datetime.now()
                elif not isinstance(admission_date, datetime):
                    admission_date = datetime.now()
                
                patient_data = {
                    "id": f"emr_{str(emr['_id'])}",
                    "patientId": patient_id,
                    "patientName": f"Patient {patient_id}",  # Default name for EMR patients
                    "scanDate": admission_date.isoformat() if isinstance(admission_date, datetime) else str(admission_date),
                    "stats": stats_camel,
                    "riskLevel": risk_level,
                    "condition": emr.get('condition', ''),
                    "age": emr.get('age'),
                    "notes": f"EMR record from {emr.get('department', 'Unknown')} department. LOS: {emr.get('los', 0)} days. Admission: {emr.get('admission_date', 'N/A')}",
                    # No images for EMR patients
                    "originalImage": "",
                    "segmentedImage": "",
                    "overlayImage": ""
                }
                
                result.append(patient_data)
                added_patient_ids.add(patient_id)
            
            # Sort by scan date (newest first)
            result.sort(key=lambda x: x.get('scanDate', ''), reverse=True)
            
            return jsonify({"patients": result}), 200
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400
    
    # === Schedule Appointment ===
    @app.route("/api/appointments", methods=["POST"])
    def schedule_appointment():
        """Schedule an appointment for a patient"""
        try:
            data = request.json
            
            db = get_db()
            appointments_collection = db[APPOINTMENTS_COLLECTION]
            
            appointment_doc = {
                'patient_id': data['patientId'],
                'appointment_date': datetime.fromisoformat(data['appointmentDate'].replace('Z', '+00:00')),
                'notes': data.get('notes', ''),
                'status': 'scheduled',  # scheduled, completed, cancelled
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            }
            
            result = appointments_collection.insert_one(appointment_doc)
            
            return jsonify({
                "success": True,
                "appointmentId": str(result.inserted_id),
                "message": "Appointment scheduled successfully"
            }), 201
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400
    
    # === Get All Appointments ===
    @app.route("/api/appointments", methods=["GET"])
    def get_appointments():
        """Get all appointments"""
        try:
            db = get_db()
            appointments_collection = db[APPOINTMENTS_COLLECTION]
            
            appointments = list(appointments_collection.find().sort('appointment_date', 1))
            
            result = []
            for apt in appointments:
                result.append({
                    "id": str(apt['_id']),
                    "patientId": apt['patient_id'],
                    "appointmentDate": apt['appointment_date'].isoformat() if isinstance(apt['appointment_date'], datetime) else apt['appointment_date'],
                    "notes": apt.get('notes', ''),
                    "status": apt.get('status', 'scheduled')
                })
            
            return jsonify({"appointments": result}), 200
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400
    
    # === Get Patient with Appointments ===
    @app.route("/api/patients/<patient_id>/full", methods=["GET"])
    def get_patient_full(patient_id):
        """Get patient with all appointments"""
        try:
            db = get_db()
            patients_collection = db[PATIENTS_COLLECTION]
            appointments_collection = db[APPOINTMENTS_COLLECTION]
            
            patient = patients_collection.find_one({'patient_id': patient_id})
            if not patient:
                return jsonify({"error": "Patient not found"}), 404
            
            appointments = list(appointments_collection.find({'patient_id': patient_id}).sort('appointment_date', 1))
            
            patient_data = {
                "id": str(patient['_id']),
                "patientId": patient['patient_id'],
                "patientName": patient['patient_name'],
                "scanDate": patient['scan_date'].isoformat() if isinstance(patient['scan_date'], datetime) else patient['scan_date'],
                "stats": patient.get('scan_stats', {}),
                "riskLevel": patient.get('risk_level', 'low'),
                "condition": patient.get('condition', ''),
                "age": patient.get('age'),
                "notes": patient.get('notes', ''),
                "appointments": [{
                    "id": str(apt['_id']),
                    "appointmentDate": apt['appointment_date'].isoformat() if isinstance(apt['appointment_date'], datetime) else apt['appointment_date'],
                    "notes": apt.get('notes', ''),
                    "status": apt.get('status', 'scheduled')
                } for apt in appointments]
            }
            
            # Get images from MongoDB (stored as base64)
            if 'scan_images' in patient:
                images = patient['scan_images']
                if isinstance(images, dict):
                    if images.get('original'):
                        patient_data['originalImage'] = images['original']
                    if images.get('segmented'):
                        patient_data['segmentedImage'] = images['segmented']
                    if images.get('overlay'):
                        patient_data['overlayImage'] = images['overlay']
            
            return jsonify(patient_data), 200
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400

