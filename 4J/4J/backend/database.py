# backend/database.py
from sqlalchemy import create_engine, Column, String, Integer, Float, Date, DateTime, Text, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
from db_config import DATABASE_URL

# Create engine
engine = create_engine(DATABASE_URL, echo=False)  # Set echo=True for SQL logging
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# === Database Models ===

class EMRRecord(Base):
    __tablename__ = 'emr_records'

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(String, index=True, nullable=False)
    admission_date = Column(Date, nullable=False)
    discharge_date = Column(Date, nullable=False)
    department = Column(String, nullable=False)
    condition = Column(String, nullable=False)
    gender = Column(String, nullable=False)
    age = Column(Integer, nullable=False)
    billing = Column(Float, nullable=False)
    los = Column(Integer, nullable=False)  # Length of stay
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class LungScan(Base):
    __tablename__ = 'lung_scans'

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(String, index=True, nullable=False)
    patient_name = Column(String, nullable=False)
    scan_date = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Image paths (stored on filesystem, not in DB)
    original_image_path = Column(String, nullable=False)
    segmented_image_path = Column(String, nullable=False)
    overlay_image_path = Column(String, nullable=False)
    
    # Statistics stored as JSON for flexibility
    stats = Column(JSON, nullable=False)  # Stores all stats as JSON
    risk_level = Column(String, nullable=False)  # 'high', 'medium', 'low'
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# === Database Initialization ===

def init_db():
    """Initialize database tables"""
    Base.metadata.create_all(bind=engine)


def get_db():
    """Dependency to get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

