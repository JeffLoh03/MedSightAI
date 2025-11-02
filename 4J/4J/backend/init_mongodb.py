# backend/init_mongodb.py
"""
MongoDB 数据库初始化脚本
运行: python init_mongodb.py
"""

from mongodb_database import init_db, get_client, close_connection
from mongodb_config import MONGODB_URL, DATABASE_NAME

if __name__ == '__main__':
    print("=" * 60)
    print("MongoDB Database Initialization")
    print("=" * 60)
    print(f"\nConnection URL: {MONGODB_URL}")
    print(f"Database Name: {DATABASE_NAME}")
    print("\nInitializing...")
    
    try:
        init_db()
        print("\n✅ Initialization completed!")
        print("\nNow you can:")
        print("1. Start Flask app: python app.py")
        print("2. View database in MongoDB Compass")
        print("3. Run view script: python view_mongodb.py")
    except Exception as e:
        print(f"\n❌ Initialization failed: {e}")
        print("\nPlease check:")
        print("1. Is MongoDB URL correct (mongodb_config.py)")
        print("2. Is MongoDB service running")
        print("3. Is network connection normal")
    finally:
        close_connection()
    
    print("\n" + "=" * 60)

