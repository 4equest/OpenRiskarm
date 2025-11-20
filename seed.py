from app import db, app
from app.models.user import User
from app.models.setting import Setting

def init_db():
    # 管理者ユーザーを作成
    admin = User(username="admin", is_admin=True)
    admin.set_password("4equest")
    
    db.session.add(admin)

    
    # 初期設定
    setting = Setting()
    db.session.add(setting)
    
    db.session.commit()
    
def main():
    with app.app_context():
        # データベースを初期化
        db.create_all()
        init_db()
        print("Database initialized and admin user created.")

if __name__ == "__main__":
    main()
