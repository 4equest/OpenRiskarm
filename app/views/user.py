from flask import (
    jsonify,
    Blueprint,
)
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import db
from app.models.user import User
from app.models.finding import Finding

usersRouter = Blueprint("users", __name__, url_prefix="/api/users")


@usersRouter.route("/", methods=["GET"])
@jwt_required()
def user_list():
    """全ユーザーの一覧を取得する。

    Returns:
        Response: ユーザーのリストを含むJSONレスポンス。
    """
    users = db.session.scalars(db.select(User)).all()
    users_data = [user.to_dict() for user in users]
    return jsonify(users_data), 200


@usersRouter.route("/<int:user_id>", methods=["GET"])
@usersRouter.route("/<int:user_id>/", methods=["GET"])
@jwt_required()
def user_detail(user_id: int):
    """指定されたIDのユーザー詳細を取得する。

    Args:
        user_id (int): 取得対象のユーザーID。

    Returns:
        Response: ユーザーの詳細データを含むJSONレスポンス。
    """
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "User not found"}), 404
    return jsonify(user.to_dict()), 200


@usersRouter.route("/<int:user_id>/findings", methods=["GET"])
@usersRouter.route("/<int:user_id>/findings/", methods=["GET"])
@jwt_required()
def user_findings(user_id: int):
    """指定されたIDのユーザーが担当する指摘事項の一覧を取得する。

    Args:
        user_id (int): 担当者であるユーザーのID。

    Returns:
        Response: 担当する指摘事項のリストを含むJSONレスポンス。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "User not found"}), 404
    findings = db.session.scalars(db.select(Finding).filter_by(assigned_user_id=user.id, deleted=False)).all()
    return jsonify([f.to_dict() for f in findings]), 200


@usersRouter.route("/<int:user_id>/reviews", methods=["GET"])
@usersRouter.route("/<int:user_id>/reviews/", methods=["GET"])
@jwt_required()
def user_reviews(user_id: int):
    """指定されたIDのユーザーがレビュー担当の指摘事項の一覧を取得する。

    Args:
        user_id (int): レビュアーであるユーザーのID。

    Returns:
        Response: レビューを担当する指摘事項のリストを含むJSONレスポンス。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"msg": "User not found"}), 404
    findings = db.session.scalars(db.select(Finding).filter_by(reviewer_user_id=user.id, deleted=False)).all()
    return jsonify([f.to_dict() for f in findings]), 200
