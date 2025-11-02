# backend/db_config.py
"""
Database Configuration and Utilities

For different database options:
1. PostgreSQL (Recommended for production):
   DATABASE_URL = 'postgresql://user:password@localhost:5432/medinsight_db'
   
2. SQLite (Good for development/testing):
   DATABASE_URL = 'sqlite:///./medinsight.db'
   
3. MySQL:
   DATABASE_URL = 'mysql+pymysql://user:password@localhost:3306/medinsight_db'
"""

import os

# Database configuration
DB_TYPE = os.getenv('DB_TYPE', 'sqlite')  # 'postgresql', 'sqlite', or 'mysql'

if DB_TYPE == 'postgresql':
    DATABASE_URL = os.getenv(
        'DATABASE_URL',
        'postgresql://postgres:password@localhost:5432/medinsight_db'
    )
elif DB_TYPE == 'mysql':
    DATABASE_URL = os.getenv(
        'DATABASE_URL',
        'mysql+pymysql://root:password@localhost:3306/medinsight_db'
    )
else:  # sqlite (default)
    DATABASE_URL = 'sqlite:///./medinsight.db'

# Image storage directory (store images on filesystem, not in DB)
IMAGE_STORAGE_DIR = os.path.join(os.path.dirname(__file__), 'uploads', 'images')
os.makedirs(IMAGE_STORAGE_DIR, exist_ok=True)


