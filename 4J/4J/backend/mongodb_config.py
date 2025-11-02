# backend/mongodb_config.py
"""
MongoDB Configuration
请将您的 MongoDB Connection URL 填入下面的 MONGODB_URL
"""

import os

# MongoDB Connection URL
# 格式: mongodb://username:password@host:port/database
# 或者: mongodb+srv://username:password@cluster.mongodb.net/database
MONGODB_URL = os.getenv(
    'MONGODB_URL',
    'mongodb+srv://Lijia:Lijiaching12345@cluster0.oexagpb.mongodb.net/'  # 默认本地 MongoDB，请替换为您的连接字符串
)

# Database name
DATABASE_NAME = os.getenv('MONGO_DB_NAME', 'medinsight_db')

# Collections (MongoDB 中的表)
EMR_COLLECTION = 'emr_records'
LUNG_SCAN_COLLECTION = 'lung_scans'

# Image storage directory (store images on filesystem, not in DB)
IMAGE_STORAGE_DIR = os.path.join(os.path.dirname(__file__), 'uploads', 'images')
os.makedirs(IMAGE_STORAGE_DIR, exist_ok=True)

