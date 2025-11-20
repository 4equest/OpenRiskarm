import json
from datetime import datetime # 追加

from flask import (
    Blueprint,
    jsonify,
    request,
)
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import db
from app.models.finding import Finding
from app.models.finding_template import FindingTemplate
from app.models.user import User
from app.utils.discord import send_discord_webhook
# from app.utils.finding import generate_finding_block # フロントエンドでMarkdownを処理するため削除

findingRouter = Blueprint("finding", __name__, url_prefix="/api/findings")


@findingRouter.route("/", methods=["GET"])
@findingRouter.route("", methods=["GET"])
@jwt_required()
def finding_list():
    """指摘事項の一覧を取得する。

    クエリパラメータ `show_deleted` が `true` の場合、管理者は論理削除された指摘事項も取得できる。
    管理者でない場合は、削除されていない指摘事項のみが返される。

    Returns:
        tuple[Response, int]: 指摘事項のリストを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    show_deleted = request.args.get("show_deleted", "false").lower() == "true"

    query = db.select(Finding)
    if not show_deleted or not current_user.is_admin:
        query = query.filter_by(deleted=False)
        # ドメインが削除されているFindingも非表示にする
        query = query.join(Finding.domain).filter(Finding.domain.has(deleted=False))

    findings = db.session.scalars(query).all()
    findings_data = [f.to_dict() for f in findings]
    return jsonify(findings_data), 200


@findingRouter.route("/<int:finding_id>", methods=["GET"])
@findingRouter.route("/<int:finding_id>/", methods=["GET"])
@jwt_required()
def finding_detail(finding_id: int):
    """指定されたIDの指摘事項の詳細を取得する。

    Args:
        finding_id (int): 取得対象の指摘事項ID。

    Returns:
        tuple[Response, int]: 指摘事項の詳細データを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    finding = db.session.get(Finding, finding_id)
    if not finding or (finding.deleted and not current_user.is_admin) or (finding.domain and finding.domain.deleted and not current_user.is_admin):
        return jsonify({"msg": "Finding not found"}), 404
    
    return jsonify(finding.to_dict()), 200


@findingRouter.route("/<int:finding_id>/progress", methods=["PUT"])
@findingRouter.route("/<int:finding_id>/progress/", methods=["PUT"])
@jwt_required()
def update_progress(finding_id: int):
    """指摘事項のステータス（進捗）を更新する。

    リクエストボディの `action` ("next" or "prev") に基づいてステータスを遷移させる。
    担当者、レビュアー、または管理者のみが操作可能。

    Args:
        finding_id (int): 更新対象の指摘事項ID。

    Returns:
        tuple[Response, int]: 更新後の指摘事項データを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    finding = db.session.get(Finding, finding_id)
    if not finding:
        return jsonify({"msg": "Finding not found"}), 404
    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    action = data.get("action")

    # 権限チェック
    if not (
        current_user.is_admin
        or (finding.assigned_user_id and current_user.id == finding.assigned_user_id)
        or (finding.reviewer_user_id and current_user.id == finding.reviewer_user_id)
    ):
        return jsonify({"msg": "Permission denied"}), 403

    old_status = finding.status

    # 進捗更新ロジック
    if action == "next":
        if finding.status == "NOT_STARTED" and (current_user.is_admin or (finding.assigned_user_id and current_user.id == finding.assigned_user_id)):
            finding.status = "WIP"
        elif finding.status == "WIP" and (current_user.is_admin or (finding.assigned_user_id and current_user.id == finding.assigned_user_id)):
            finding.status = "COMPLETED"
        elif finding.status == "COMPLETED" and (current_user.is_admin or (finding.reviewer_user_id and current_user.id == finding.reviewer_user_id)):
            finding.status = "REVIEWED"
    elif action == "prev":
        if finding.status == "REVIEWED" and (current_user.is_admin or (finding.reviewer_user_id and current_user.id == finding.reviewer_user_id) or (finding.assigned_user_id and current_user.id == finding.assigned_user_id)):
            finding.status = "COMPLETED"
        elif finding.status == "COMPLETED" and (current_user.is_admin or (finding.assigned_user_id and current_user.id == finding.assigned_user_id)):
            finding.status = "WIP"
        elif finding.status == "WIP" and (current_user.is_admin or (finding.assigned_user_id and current_user.id == finding.assigned_user_id)):
            finding.status = "NOT_STARTED"

    if old_status != finding.status:
        db.session.commit()
        request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
        send_discord_webhook(
            f"{current_user.username}がFinding [{finding.title}]({request_host}/domains/{finding.domain_id}/findings/{finding_id}) のステータスを{finding.status}に変更しました。"
        )
        return jsonify(finding.to_dict()), 200
    
    return jsonify({"msg": "No status change or permission denied"}), 400


@findingRouter.route("/<int:finding_id>/edit", methods=["PUT"])
@findingRouter.route("/<int:finding_id>/edit/", methods=["PUT"])
@jwt_required()
def finding_edit(finding_id: int):
    """指定されたIDの指摘事項を編集する。

    担当者または管理者のみが編集可能。

    Args:
        finding_id (int): 編集対象の指摘事項ID。

    Returns:
        tuple[Response, int]: 編集後の指摘事項データを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    finding = db.session.get(Finding, finding_id)
    if not finding:
        return jsonify({"msg": "Finding not found"}), 404
    templates = db.session.scalars(db.select(FindingTemplate)).all() # フロントエンドでテンプレートが必要な場合は別途APIで取得

    if finding.assigned_user_id != current_user.id and not current_user.is_admin:
        return jsonify({"msg": "Permission denied"}), 403

    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    finding.title = data.get("title", finding.title)
    finding.severity = data.get("severity", finding.severity)
    finding.feasibility = data.get("feasibility", finding.feasibility)
    finding.severity_reason = data.get("severity_reason", finding.severity_reason)
    finding.feasibility_reason = data.get("feasibility_reason", finding.feasibility_reason)
    finding.description = data.get("description", finding.description)
    finding.solutions = data.get("solutions", finding.solutions)
    finding.other_remarks = data.get("other_remarks", finding.other_remarks)

    finding.locations = data.get("locations", finding.locations)
    finding.reproduction_steps = data.get("reproduction_steps", finding.reproduction_steps)
    finding.references = data.get("references", finding.references)

    finding.not_found = data.get("not_found", finding.not_found)

    db.session.commit()

    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    send_discord_webhook(
        f"{current_user.username} がFinding [{finding.title}]({request_host}/domains/{finding.domain_id}/findings/{finding_id}) を編集しました。"
    )
    return jsonify(finding.to_dict()), 200


@findingRouter.route("/<int:finding_id>/delete", methods=["DELETE"])
@findingRouter.route("/<int:finding_id>/delete/", methods=["DELETE"])
@jwt_required()
def delete_finding(finding_id: int):
    """指定されたIDの指摘事項を論理削除する。

    管理者のみが削除可能。

    Args:
        finding_id (int): 論理削除対象の指摘事項ID。

    Returns:
        tuple[Response, int]: 削除成功メッセージを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user or not current_user.is_admin:
        return jsonify({"msg": "管理者権限が必要です。"}), 403

    finding = db.session.get(Finding, finding_id)
    if not finding:
        return jsonify({"msg": "Finding not found"}), 404

    finding.deleted = True
    finding.deleted_at = datetime.now()
    db.session.commit()
    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    send_discord_webhook(
        f"{current_user.username} がFinding [{finding.title}] を削除しました。 [指摘事項一覧]({request_host}/domains/{finding.domain_id}/findings)"
    )
    return jsonify({"msg": "Finding deleted successfully"}), 200

@findingRouter.route("/<int:finding_id>/restore", methods=["PUT"])
@findingRouter.route("/<int:finding_id>/restore/", methods=["PUT"])
@jwt_required()
def restore_finding(finding_id: int):
    """指定されたIDの論理削除された指摘事項を復元する。

    管理者のみが復元可能。

    Args:
        finding_id (int): 復元対象の指摘事項ID。

    Returns:
        tuple[Response, int]: 復元成功メッセージを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user or not current_user.is_admin:
        return jsonify({"msg": "管理者権限が必要です。"}), 403

    finding = db.session.get(Finding, finding_id)
    if not finding:
        return jsonify({"msg": "Finding not found"}), 404

    finding.deleted = False
    finding.deleted_at = None
    db.session.commit()

    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    send_discord_webhook(
        f"{current_user.username} がFinding [{finding.title}]({request_host}/domains/{finding.domain_id}/findings/{finding_id}) を復元しました。"
    )
    return jsonify({"msg": "Finding restored successfully"}), 200


@findingRouter.route("/<int:finding_id>/assign", methods=["PUT"])
@findingRouter.route("/<int:finding_id>/assign/", methods=["PUT"])
@jwt_required()
def finding_assign(finding_id: int):
    """指定されたIDの指摘事項に担当者を割り当てる。

    管理者のみが割り当て可能。

    Args:
        finding_id (int): 担当者を割り当てる指摘事項ID。

    Returns:
        tuple[Response, int]: 更新後の指摘事項データを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    if not current_user.is_admin:
        return jsonify({"msg": "Permission denied"}), 403

    finding = db.session.get(Finding, finding_id)
    if not finding:
        return jsonify({"msg": "Finding not found"}), 404
    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    user_id = data.get("user_id")
    user = db.session.get(User, user_id)

    if user:
        finding.assigned_user_id = user.id  # assigned_userをassigned_user_idに変更
        db.session.commit()
        request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
        send_discord_webhook(
            f"Finding [{finding.title}]({request_host}/domains/{finding.domain_id}/findings/{finding_id}) の担当者が{user.username}に変更されました。"
        )
        return jsonify(finding.to_dict()), 200
    else:
        return jsonify({"msg": "User not found"}), 404


@findingRouter.route("/<int:finding_id>/assign_reviewer", methods=["PUT"])
@findingRouter.route("/<int:finding_id>/assign_reviewer/", methods=["PUT"])
@jwt_required()
def finding_assign_reviewer(finding_id: int):
    """指定されたIDの指摘事項にレビュアーを割り当てる。

    担当者または管理者のみが割り当て可能。

    Args:
        finding_id (int): レビュアーを割り当てる指摘事項ID。

    Returns:
        tuple[Response, int]: 更新後の指摘事項データを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    finding = db.session.get(Finding, finding_id)
    if not finding:
        return jsonify({"msg": "Finding not found"}), 404

    if not current_user.is_admin and (finding.assigned_user_id and current_user.id != finding.assigned_user_id):
        return jsonify({"msg": "Permission denied"}), 403

    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    user_id = data.get("user_id")
    user = db.session.get(User, user_id)

    if user:
        if finding.assigned_user_id == user.id and not current_user.is_admin:
            return jsonify({"msg": "自身をレビュアーに指定する事はできません。"}), 400

        finding.reviewer_user_id = user.id  # reviewer_userをreviewer_user_idに変更
        db.session.commit()
        request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
        send_discord_webhook(
            f"Finding [{finding.title}]({request_host}/domains/{finding.domain_id}/findings/{finding_id}) のレビュアーが{user.username}に変更されました。"
        )
        return jsonify(finding.to_dict()), 200
    else:
        finding.reviewer_user_id = None  # reviewer_userをreviewer_user_idに変更
        db.session.commit()
        request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
        send_discord_webhook(
            f"Finding [{finding.title}]({request_host}/domains/{finding.domain_id}/findings/{finding_id}) のレビュアーが削除されました。"
        )
        return jsonify(finding.to_dict()), 200


@findingRouter.route("/<int:finding_id>/report-data", methods=["GET"])
@findingRouter.route("/<int:finding_id>/report-data/", methods=["GET"])
@jwt_required()
def finding_report_data(finding_id: int):
    """指定されたIDの指摘事項のレポート用データを取得する。

    Args:
        finding_id (int): 取得対象の指摘事項ID。

    Returns:
        tuple[Response, int]: 指摘事項のデータを含むJSONレスポンスとステータスコード。
    """
    finding = db.session.get(Finding, finding_id)
    if not finding:
        return jsonify({"msg": "Finding not found"}), 404
    return jsonify(finding.to_dict()), 200
