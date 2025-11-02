# backend/view_mongodb.py
"""
查看 MongoDB 数据库内容的工具
运行: python view_mongodb.py
"""

from mongodb_database import get_db
from mongodb_config import EMR_COLLECTION, LUNG_SCAN_COLLECTION, MONGODB_URL, DATABASE_NAME

def view_database():
    """查看数据库中的所有数据"""
    print("=" * 60)
    print("MedInsight MongoDB Database Viewer")
    print("=" * 60)
    print(f"\nMongoDB 连接: {MONGODB_URL}")
    print(f"数据库名称: {DATABASE_NAME}")
    
    try:
        db = get_db()
        
        # 查看 EMR 记录
        emr_collection = db[EMR_COLLECTION]
        emr_count = emr_collection.count_documents({})
        print(f"\n📊 EMR 记录总数: {emr_count}")
        
        if emr_count > 0:
            print("\n前 10 条 EMR 记录:")
            print("-" * 60)
            records = emr_collection.find().limit(10).sort('created_at', -1)
            for r in records:
                print(f"ID: {r['_id']} | 患者ID: {r['patient_id']} | 部门: {r['department']} | "
                      f"疾病: {r['condition']} | 账单: ${r['billing']:.2f}")
        
        # 查看肺部分割扫描
        scan_collection = db[LUNG_SCAN_COLLECTION]
        scan_count = scan_collection.count_documents({})
        print(f"\n🫁 肺部分割扫描总数: {scan_count}")
        
        if scan_count > 0:
            print("\n所有扫描记录:")
            print("-" * 60)
            scans = scan_collection.find().sort('scan_date', -1)
            for s in scans:
                print(f"ID: {s['_id']} | 患者ID: {s['patient_id']} | 患者姓名: {s['patient_name']}")
                print(f"  扫描日期: {s['scan_date']} | 风险等级: {s['risk_level']}")
                if 'stats' in s:
                    stats = s['stats']
                    print(f"  受影响区域: {stats.get('affectedArea', 'N/A')}%")
                    print(f"  左肺体积: {stats.get('leftLungVolume', 'N/A')} cm³")
                    print(f"  右肺体积: {stats.get('rightLungVolume', 'N/A')} cm³")
                print()
        
        if emr_count == 0 and scan_count == 0:
            print("\n⚠️  数据库为空，还没有数据。")
            print("   请先运行应用程序并上传 EMR 数据或进行肺部分割。")
            
    except Exception as e:
        print(f"\n❌ 错误: {e}")
        print("\n可能的原因:")
        print("1. MongoDB 连接失败，请检查 mongodb_config.py 中的 MONGODB_URL")
        print("2. 数据库连接超时")
        print("3. 网络问题")
    
    print("\n" + "=" * 60)
    print("\n提示: 你可以在 MongoDB Compass 中查看数据:")
    print(f"   1. 打开 MongoDB Compass")
    print(f"   2. 连接: {MONGODB_URL}")
    print(f"   3. 选择数据库: {DATABASE_NAME}")
    print(f"   4. 查看集合: {EMR_COLLECTION} 和 {LUNG_SCAN_COLLECTION}")

if __name__ == '__main__':
    view_database()

