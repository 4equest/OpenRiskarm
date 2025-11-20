import os
import uuid
from flask import (
    jsonify,
    request,
    Blueprint,
)
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from app import db # dbをインポート
from app.models.user import User
from app.utils.discord import send_discord_webhook
from app.views.template import templateRouter
from app.views.domain import domainRouter
from app.views.finding import findingRouter
from app.views.admin import adminRouter
from app.views.user import usersRouter
from app.controllers.report_controller import reportRouter

UPLOAD_FOLDER = "./app/static/uploads"
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif"}

router = Blueprint("router", __name__, url_prefix="/api")


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


@router.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    username = data.get("username", None)
    password = data.get("password", None)

    if not username or not password:
        return jsonify({"msg": "Missing username or password"}), 400

    user = db.session.scalar(db.select(User).filter_by(username=username))
    if user and user.check_password(password):
        access_token = create_access_token(identity=str(user.id))  # user.idを文字列に変換
        request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
        send_discord_webhook(
            f"{user.username} がログインしました。 [ダッシュボード]({request_host}/)"
        )
        return (
            jsonify(access_token=access_token, user_id=user.id, is_admin=user.is_admin),
            200,
        )

    if user is None:
        send_discord_webhook(f"未知のユーザー名: {username}でログインを試みました")
        return jsonify({"msg": "ユーザー名が間違っています"}), 401
    else:
        send_discord_webhook(f"{user.username} がログインに失敗しました。")
        return jsonify({"msg": "パスワードが間違っています"}), 401


@router.route("/logout", methods=["POST"])
@jwt_required()
def logout():
    current_user_id = get_jwt_identity()
    user = db.session.get(User, current_user_id)
    if user:
        send_discord_webhook(f"{user.username} がログアウトしました。")
    return jsonify({"msg": "Successfully logged out"}), 200


@router.route("/check_auth", methods=["GET"])
@jwt_required()
def check_auth():
    current_user_id = get_jwt_identity()
    # app.logger.info(f"check_auth: current_user_id = {current_user_id}, type = {type(current_user_id)}") # appをインポートしないためコメントアウト
    return jsonify({"msg": "Token is valid"}), 200

@router.route("/upload_image", methods=["POST"])
@jwt_required()
def upload_image():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    if file and file.filename and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        ext = filename.rsplit(".", 1)[1]
        unique_filename = f"{uuid.uuid4()}.{ext}"
        file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
        file.save(file_path)

        return jsonify(
            {"url": f"/static/uploads/{unique_filename}"} # url_forは使わない
        ), 200

    return jsonify({"error": "Invalid file type"}), 400

# app.register_blueprint(router) # appをインポートしないため削除
# app.register_blueprint(domainRouter)
# app.register_blueprint(findingRouter)
# app.register_blueprint(templateRouter)
# app.register_blueprint(adminRouter)
# app.register_blueprint(userRouter)
# app.register_blueprint(reportRouter)

# @app.route('/', defaults={'path': ''}) # appをインポートしないため削除
# @app.route('/<path:path>')
# def catch_all(path):
#     return app.send_static_file('index.html')
