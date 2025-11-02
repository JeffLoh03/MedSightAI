# backend/mongodb_database.py
"""
MongoDB Database Connection and Utilities
"""

from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
from datetime import datetime
from mongodb_config import MONGODB_URL, DATABASE_NAME, EMR_COLLECTION, LUNG_SCAN_COLLECTION
import sys

# Global MongoDB client
_client = None
_db = None


def get_client():
    """Get or create MongoDB client"""
    global _client
    if _client is None:
        try:
            _client = MongoClient(MONGODB_URL, serverSelectionTimeoutMS=5000)
            # Test connection
            _client.admin.command('ping')
            print(f"✅ Successfully connected to MongoDB: {MONGODB_URL}")
        except (ConnectionFailure, ServerSelectionTimeoutError) as e:
            print(f"❌ Failed to connect to MongoDB: {e}")
            print(f"   Please check connection URL: {MONGODB_URL}")
            sys.exit(1)
    return _client


def get_db():
    """Get database instance"""
    global _db
    if _db is None:
        client = get_client()
        _db = client[DATABASE_NAME]
        print(f"📦 Using database: {DATABASE_NAME}")
    return _db


def init_db():
    """Initialize database (create indexes)"""
    db = get_db()
    
    # Create indexes for better query performance
    db[EMR_COLLECTION].create_index("patient_id")
    db[EMR_COLLECTION].create_index("admission_date")
    db[EMR_COLLECTION].create_index("department")
    db[EMR_COLLECTION].create_index("condition")
    
    # Indexes for scheduling-based collections
    db['patients'].create_index("patient_id")
    db['patients'].create_index("scan_date")
    db['patients'].create_index("risk_level")
    
    db['appointments'].create_index("patient_id")
    db['appointments'].create_index("appointment_date")
    db['appointments'].create_index("status")
    
    print("✅ Database indexes created successfully")


def close_connection():
    """Close MongoDB connection"""
    global _client
    if _client:
        _client.close()
        _client = None
        print("🔌 MongoDB connection closed")

