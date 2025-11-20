from flask import (
    jsonify,
    request,
    Blueprint,
)
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import db

from app.models.user import User
from app.models.setting import Setting
from app.utils.template import sanitize_template_string

adminRouter = Blueprint("admin", __name__, url_prefix="/api/admin")


@adminRouter.route("/users", methods=["GET"])
@adminRouter.route("/users/", methods=["GET"])
@jwt_required()
def admin_user_list():
    """すべてのユーザーのリストを取得する。

    管理者権限を持つユーザーのみがアクセス可能。

    Returns:
        Response: ユーザー情報のリストを含むJSONレスポンス。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user or not current_user.is_admin:
        return jsonify({"msg": "Permission denied"}), 403

    users = db.session.scalars(db.select(User)).all()
    users_data = [user.to_dict() for user in users]
    return jsonify(users_data), 200


@adminRouter.route("/users/create", methods=["POST"])
@adminRouter.route("/users/create/", methods=["POST"])
@jwt_required()
def admin_user_create():
    """新しいユーザーを作成する。

    管理者権限を持つユーザーのみが作成可能。

    Returns:
        Response: 作成されたユーザーの情報を含むJSONレスポンス。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user or not current_user.is_admin:
        return jsonify({"msg": "Permission denied"}), 403

    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    username = data.get("username")
    password = data.get("password")
    is_admin = data.get("is_admin", False)

    if not username or not password:
        return jsonify({"msg": "Missing username or password"}), 400

    user = User(username=username, is_admin=is_admin)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    return jsonify(user.to_dict()), 201


@adminRouter.route("/users/<int:user_id>/delete", methods=["DELETE"])
@adminRouter.route("/users/<int:user_id>/delete/", methods=["DELETE"])
@jwt_required()
def admin_user_delete(user_id: int):
    """指定されたIDのユーザーを削除する。

    管理者権限を持つユーザーのみが削除可能。

    Args:
        user_id (int): 削除対象のユーザーID。

    Returns:
        Response: 削除成功メッセージを含むJSONレスポンス。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user or not current_user.is_admin:
        return jsonify({"msg": "Permission denied"}), 403

    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "User not found"}), 404
    db.session.delete(user)
    db.session.commit()

    return jsonify({"msg": "User deleted successfully"}), 200


@adminRouter.route("/settings", methods=["GET", "PUT"])
@adminRouter.route("/settings/", methods=["GET", "PUT"])
@jwt_required()
def admin_settings():
    """アプリケーション全体の設定を取得または更新する。

    GET: 現在の設定を取得する。
    PUT: 設定を更新する。

    管理者権限を持つユーザーのみがアクセス可能。

    Returns:
        Response: 現在の設定または更新後の設定を含むJSONレスポンス。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user or not current_user.is_admin:
        return jsonify({"msg": "Permission denied"}), 403

    setting = db.session.scalar(db.select(Setting).limit(1))
    if not setting:
        setting = Setting()
        db.session.add(setting)
        db.session.commit()
        setting = db.session.scalar(db.select(Setting).limit(1)) # 最新の状態を反映

    if request.method == "PUT":
        data = request.get_json()
        if not data:
            return jsonify({"msg": "Missing JSON in request"}), 400

        try:
            setting.report_title = sanitize_template_string(
                data.get("report_title", setting.report_title)
            )
            setting.not_found_prefix = sanitize_template_string(
                data.get("not_found_prefix", setting.not_found_prefix)
            )
        except ValueError:
            return jsonify({"msg": "レポートタイトルの文字列が正しくありません。"}), 400

        setting.discord_webhook_url = data.get("discord_webhook_url", setting.discord_webhook_url)
        db.session.commit()
        return jsonify(setting.to_dict()), 200
    
    return jsonify(setting.to_dict()), 200
