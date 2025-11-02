# backend/init_db.py
"""
Database initialization script
Run this to create database tables: python init_db.py
"""

from database import init_db, engine
from db_config import DATABASE_URL

if __name__ == '__main__':
    print(f"Initializing database: {DATABASE_URL}")
    print("Creating tables...")
    init_db()
    print("Database initialized successfully!")
    print("\nYou can now start using the database API.")


