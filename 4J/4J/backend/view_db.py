# backend/view_db.py
"""
查看 SQLite 数据库内容的工具
运行: python view_db.py
"""

from database import SessionLocal, EMRRecord, LungScan
from db_config import DATABASE_URL
import os

def view_database():
    """查看数据库中的所有数据"""
    print("=" * 60)
    print("MedInsight Database Viewer")
    print("=" * 60)
    print(f"\n数据库位置: {DATABASE_URL}")
    
    # 如果是 SQLite，显示实际文件路径
    if DATABASE_URL.startswith('sqlite'):
        db_path = DATABASE_URL.replace('sqlite:///', '')
        abs_path = os.path.abspath(db_path)
        print(f"数据库文件路径: {abs_path}")
        print(f"文件是否存在: {os.path.exists(abs_path)}")
    
    print("\n" + "=" * 60)
    
    db = SessionLocal()
    
    try:
        # 查看 EMR 记录
        emr_count = db.query(EMRRecord).count()
        print(f"\n📊 EMR 记录总数: {emr_count}")
        
        if emr_count > 0:
            print("\n前 10 条 EMR 记录:")
            print("-" * 60)
            records = db.query(EMRRecord).limit(10).all()
            for r in records:
                print(f"ID: {r.id} | 患者ID: {r.patient_id} | 部门: {r.department} | "
                      f"疾病: {r.condition} | 账单: ${r.billing:.2f}")
        
        # 查看肺部分割扫描
        scan_count = db.query(LungScan).count()
        print(f"\n🫁 肺部分割扫描总数: {scan_count}")
        
        if scan_count > 0:
            print("\n所有扫描记录:")
            print("-" * 60)
            scans = db.query(LungScan).all()
            for s in scans:
                print(f"ID: {s.id} | 患者ID: {s.patient_id} | 患者姓名: {s.patient_name}")
                print(f"  扫描日期: {s.scan_date} | 风险等级: {s.risk_level}")
                print(f"  受影响区域: {s.stats.get('affectedArea', 'N/A')}%")
                print(f"  左肺体积: {s.stats.get('leftLungVolume', 'N/A')} cm³")
                print(f"  右肺体积: {s.stats.get('rightLungVolume', 'N/A')} cm³")
                print()
        
        if emr_count == 0 and scan_count == 0:
            print("\n⚠️  数据库为空，还没有数据。")
            print("   请先运行应用程序并上传 EMR 数据或进行肺部分割。")
            
    except Exception as e:
        print(f"\n❌ 错误: {e}")
        print("\n可能的原因:")
        print("1. 数据库还未初始化，请先运行: python init_db.py")
        print("2. 数据库文件不存在或路径错误")
    finally:
        db.close()
    
    print("\n" + "=" * 60)
    print("\n提示: 你可以使用以下工具查看数据库:")
    print("1. SQLite Browser (DB Browser for SQLite) - GUI 工具")
    print("2. 命令行: sqlite3 medinsight.db")
    print("3. Python: 使用此脚本 (python view_db.py)")

if __name__ == '__main__':
    view_database()


