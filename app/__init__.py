import os

from flask import Flask
from flask_login import (
    LoginManager,
    current_user,
    login_required,
    login_user,
    logout_user,
)
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import MetaData
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from datetime import timedelta # timedeltaをインポート

# 環境変数をロード
from dotenv import load_dotenv
load_dotenv()

# データベースの命名規則
metadata = MetaData(
    naming_convention={
        "ix": "ix_%(column_0_label)s",
        "uq": "uq_%(table_name)s_%(column_0_name)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
        "pk": "pk_%(table_name)s",
    }
)

db = SQLAlchemy(metadata=metadata)
migrate = Migrate()
jwt = JWTManager()
login_manager = LoginManager()

def create_app(config_name=None):
    app = Flask(
        __name__,
        static_folder='static', # Flaskのデフォルトの静的ファイルディレクトリ
        template_folder='templates' # Flaskのデフォルトのテンプレートディレクトリ
    )
    CORS(app) # CORSを有効にする

    if config_name == 'testing':
        app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///:memory:"
        app.config["TESTING"] = True
        app.config["JWT_SECRET_KEY"] = "test-secret"
        app.config["WTF_CSRF_ENABLED"] = False # CSRFを無効化
    else:
        app.config["JWT_SECRET_KEY"] = os.environ.get("JWT_SECRET_KEY", "super-secret") # JWTの秘密鍵
        app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get(
            "SQLALCHEMY_DATABASE_URI", "sqlite:///app.sqlite"
        )

    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(days=30) # JWTの有効期限を30日に設定
    app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "4equest_or_404equest")


    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    login_manager.init_app(app)

    with app.app_context():
        from . import routes, models # modelsをインポート
        from .routes import router, domainRouter, findingRouter, templateRouter, adminRouter, usersRouter, reportRouter
        
        app.register_blueprint(router)
        app.register_blueprint(domainRouter)
        app.register_blueprint(findingRouter)
        app.register_blueprint(templateRouter)
        app.register_blueprint(adminRouter)
        app.register_blueprint(usersRouter)
        app.register_blueprint(reportRouter)

        @app.route('/', defaults={'path': ''})
        @app.route('/<path:path>')
        def catch_all(path):
            return app.send_static_file('index.html')

    if not os.path.exists("./app/static/uploads"):
        os.makedirs("./app/static/uploads")

    return app

app = create_app()
