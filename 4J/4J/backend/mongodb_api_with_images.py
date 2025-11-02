# backend/mongodb_api_with_images.py
"""
MongoDB API endpoints - 版本：将图片直接存储在 MongoDB 中
这样可以在 MongoDB Compass 中直接查看图片（base64 格式）
"""

from flask import request, jsonify
from bson import ObjectId
from datetime import datetime
from mongodb_database import get_db
from mongodb_config import EMR_COLLECTION, LUNG_SCAN_COLLECTION
import base64


# === Helper Functions ===

def json_serial(obj):
    """JSON serializer for objects not serializable by default json code"""
    if isinstance(obj, ObjectId):
        return str(obj)
    if isinstance(obj, datetime):
        return obj.isoformat()
    raise TypeError(f"Type {type(obj)} not serializable")


# === EMR Records API (保持不变) ===

def create_emr_routes(app):
    """Register EMR-related routes"""
    
    @app.route("/api/emr/upload", methods=["POST"])
    def upload_emr_records():
        """Upload multiple EMR records"""
        try:
            data = request.json
            records = data.get('records', [])
            
            db = get_db()
            collection = db[EMR_COLLECTION]
            created_count = 0
            
            for record_data in records:
                # Check if record already exists
                existing = collection.find_one({
                    'patient_id': record_data['patientId'],
                    'admission_date': datetime.strptime(record_data['admissionDate'], '%Y-%m-%d').date().isoformat()
                })
                
                if existing:
                    continue  # Skip duplicates
                
                # Insert new record
                record_doc = {
                    'patient_id': record_data['patientId'],
                    'admission_date': datetime.strptime(record_data['admissionDate'], '%Y-%m-%d').date().isoformat(),
                    'discharge_date': datetime.strptime(record_data['dischargeDate'], '%Y-%m-%d').date().isoformat(),
                    'department': record_data['department'],
                    'condition': record_data['condition'],
                    'gender': record_data['gender'],
                    'age': record_data['age'],
                    'billing': record_data['billing'],
                    'los': record_data['los'],
                    'created_at': datetime.utcnow(),
                    'updated_at': datetime.utcnow()
                }
                
                collection.insert_one(record_doc)
                created_count += 1
            
            return jsonify({
                "success": True,
                "message": f"Successfully uploaded {created_count} records",
                "created": created_count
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


# === Lung Scan API - 将图片存储在 MongoDB ===

def create_lung_scan_routes(app):
    """Register lung scan-related routes (图片存储在 MongoDB 中)"""
    
    @app.route("/api/lung-scans", methods=["POST"])
    def save_lung_scan():
        """Save lung scan result to database (store image metadata only, not images)"""
        try:
            data = request.json
            
            db = get_db()
            collection = db[LUNG_SCAN_COLLECTION]
            
            # Extract image info (size, format) without storing the actual image data
            original_data = data.get('originalImage', '')
            original_size = len(original_data) if original_data else 0
            
            scan_doc = {
                'patient_id': data['patientId'],
                'patient_name': data['patientName'],
                'scan_date': datetime.fromisoformat(data['scanDate'].replace('Z', '+00:00')),
                
                # Store image metadata only (not the actual images)
                'image_format': 'png',
                'has_original_image': bool(original_data),
                'has_segmented_image': bool(data.get('segmentedImage')),
                'has_overlay_image': bool(data.get('overlayImage')),
                'image_size_estimate': original_size,  # Approximate size in bytes
                
                'stats': data['stats'],
                'risk_level': data['riskLevel'],
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            }
            
            result = collection.insert_one(scan_doc)
            
            return jsonify({
                "success": True,
                "scanId": str(result.inserted_id),
                "message": "Lung scan saved successfully to MongoDB"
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
            
            for s in scans_cursor:
                scan_data = {
                    "id": str(s['_id']),
                    "patientId": s['patient_id'],
                    "patientName": s['patient_name'],
                    "scanDate": s['scan_date'].isoformat() if isinstance(s['scan_date'], datetime) else s['scan_date'],
                    "stats": s['stats'],
                    "riskLevel": s['risk_level'],
                    # Images not stored, but provide placeholder info
                    "originalImage": "Image data not stored",
                    "segmentedImage": "Image data not stored",
                    "overlayImage": "Image data not stored"
                }
                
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
                return jsonify({"error": "Scan record not found"}), 404
            
            scan_data = {
                "id": str(scan['_id']),
                "patientId": scan['patient_id'],
                "patientName": scan['patient_name'],
                "scanDate": scan['scan_date'].isoformat() if isinstance(scan['scan_date'], datetime) else scan['scan_date'],
                "stats": scan['stats'],
                "riskLevel": scan['risk_level'],
                # Images not stored, but provide placeholder info
                "originalImage": "Image data not stored",
                "segmentedImage": "Image data not stored",
                "overlayImage": "Image data not stored"
            }
            
            return jsonify(scan_data), 200
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400

