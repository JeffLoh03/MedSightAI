# backend/test_mongodb.py
"""
测试 MongoDB 连接和插入测试数据
运行: python test_mongodb.py
"""

from mongodb_database import get_db, init_db
from mongodb_config import EMR_COLLECTION, LUNG_SCAN_COLLECTION
from datetime import datetime
import json

def test_connection():
    """测试 MongoDB 连接"""
    print("=" * 60)
    print("MongoDB 连接测试")
    print("=" * 60)
    
    try:
        db = get_db()
        print("✅ MongoDB 连接成功！")
        return db
    except Exception as e:
        print(f"❌ 连接失败: {e}")
        return None

def insert_test_emr(db):
    """插入测试 EMR 数据"""
    print("\n" + "=" * 60)
    print("插入测试 EMR 数据")
    print("=" * 60)
    
    try:
        collection = db[EMR_COLLECTION]
        
        test_records = [
            {
                'patient_id': 'P001',
                'admission_date': '2024-01-15',
                'discharge_date': '2024-01-20',
                'department': 'Cardiology',
                'condition': 'Heart Failure',
                'gender': 'Male',
                'age': 65,
                'billing': 15000.00,
                'los': 5,
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            },
            {
                'patient_id': 'P002',
                'admission_date': '2024-01-16',
                'discharge_date': '2024-01-18',
                'department': 'Pulmonology',
                'condition': 'Pneumonia',
                'gender': 'Female',
                'age': 45,
                'billing': 8000.00,
                'los': 2,
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            },
            {
                'patient_id': 'P003',
                'admission_date': '2024-01-17',
                'discharge_date': '2024-01-25',
                'department': 'Oncology',
                'condition': 'Cancer',
                'gender': 'Male',
                'age': 58,
                'billing': 35000.00,
                'los': 8,
                'created_at': datetime.utcnow(),
                'updated_at': datetime.utcnow()
            }
        ]
        
        result = collection.insert_many(test_records)
        print(f"✅ 成功插入 {len(result.inserted_ids)} 条 EMR 记录")
        print(f"   插入的 ID: {[str(id) for id in result.inserted_ids]}")
        
        return True
    except Exception as e:
        print(f"❌ 插入失败: {e}")
        return False

def insert_test_scan(db):
    """插入测试肺部分割扫描数据"""
    print("\n" + "=" * 60)
    print("插入测试肺部分割扫描数据")
    print("=" * 60)
    
    try:
        collection = db[LUNG_SCAN_COLLECTION]
        
        test_scan = {
            'patient_id': 'P001',
            'patient_name': 'Test Patient',
            'scan_date': datetime.utcnow(),
            'original_image_path': 'test/original.png',
            'segmented_image_path': 'test/segmented.png',
            'overlay_image_path': 'test/overlay.png',
            'stats': {
                'lungArea': 38.2,
                'affectedArea': 9.5,
                'leftLungVolume': 1643.6,
                'rightLungVolume': 2008.8,
                'totalPixels': 65536,
                'lungPixels': 25011,
                'diceCoefficient': 85.5,
                'lungAreaCm2': 97.7,
                'processingTime': 1.234
            },
            'risk_level': 'medium',
            'created_at': datetime.utcnow(),
            'updated_at': datetime.utcnow()
        }
        
        result = collection.insert_one(test_scan)
        print(f"✅ 成功插入肺部分割扫描")
        print(f"   扫描 ID: {result.inserted_id}")
        
        return True
    except Exception as e:
        print(f"❌ 插入失败: {e}")
        return False

def view_data(db):
    """查看数据"""
    print("\n" + "=" * 60)
    print("查看数据库中的数据")
    print("=" * 60)
    
    emr_collection = db[EMR_COLLECTION]
    scan_collection = db[LUNG_SCAN_COLLECTION]
    
    emr_count = emr_collection.count_documents({})
    scan_count = scan_collection.count_documents({})
    
    print(f"\n📊 EMR 记录数量: {emr_count}")
    print(f"🫁 扫描记录数量: {scan_count}")
    
    if emr_count > 0:
        print("\nEMR 记录:")
        for record in emr_collection.find().limit(5):
            print(f"  - {record['patient_id']}: {record['condition']} ({record['department']})")
    
    if scan_count > 0:
        print("\n扫描记录:")
        for scan in scan_collection.find().limit(5):
            print(f"  - {scan['patient_id']}: {scan['patient_name']} (风险: {scan['risk_level']})")

if __name__ == '__main__':
    # 测试连接
    db = test_connection()
    if db is None:
        print("\n❌ 无法继续，请检查 MongoDB 连接配置")
        exit(1)
    
    # 初始化索引
    print("\n初始化数据库索引...")
    init_db()
    
    # 询问是否插入测试数据
    print("\n" + "=" * 60)
    response = input("是否插入测试数据？(y/n): ").strip().lower()
    
    if response == 'y':
        insert_test_emr(db)
        insert_test_scan(db)
    
    # 查看数据
    view_data(db)
    
    print("\n" + "=" * 60)
    print("✅ 测试完成！")
    print("\n现在可以：")
    print("1. 在 MongoDB Compass 中查看数据")
    print("2. 运行: python view_mongodb.py")
    print("=" * 60)

