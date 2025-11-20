import json

from app import db
from flask import (
    jsonify,
    request,
    Blueprint,
)
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models.finding_template import FindingTemplate
from app.models.user import User

from app.utils.finding import generate_finding_block
from app.utils.discord import send_discord_webhook

templateRouter = Blueprint("template", "app.routes", url_prefix="/api/templates")


@templateRouter.route("/", methods=["GET"])
@templateRouter.route("", methods=["GET"])
@jwt_required()
def template_list():
    """指摘事項テンプレートの一覧を取得する。

    Returns:
        tuple[Response, int]: テンプレートのリストを含むJSONレスポンスとステータスコード。
    """
    templates = db.session.scalars(db.select(FindingTemplate)).all()
    templates_data = [t.to_dict() for t in templates]
    return jsonify(templates_data), 200


@templateRouter.route("/<int:template_id>", methods=["GET"])
@templateRouter.route("/<int:template_id>/", methods=["GET"])
@jwt_required()
def template_detail(template_id: int):
    """指定されたIDの指摘事項テンプレート詳細を取得する。

    Args:
        template_id (int): 取得対象のテンプレートID。

    Returns:
        tuple[Response, int]: テンプレートの詳細データを含むJSONレスポンスとステータスコード。
    """
    template = db.session.get(FindingTemplate, template_id)
    if not template:
        return jsonify({"msg": "Template not found"}), 404
    return jsonify(template.to_dict()), 200


@templateRouter.route("/<int:template_id>/json", methods=["GET"])
@templateRouter.route("/<int:template_id>/json/", methods=["GET"])
@jwt_required()
def template_json(template_id: int):
    """指定されたIDの指摘事項テンプレートをJSON形式で取得する。

    指摘事項作成時にデータを埋め込むために利用される。

    Args:
        template_id (int): 取得対象のテンプレートID。

    Returns:
        tuple[Response, int]: 指摘事項の各項目に対応するデータを含むJSONレスポンスとステータスコード。
    """
    template = db.session.get(FindingTemplate, template_id)
    if not template:
        return jsonify({"msg": "Template not found"}), 404

    template_data = {
        "title": template.title,
        "severity": str(template.severity),
        "feasibility": str(template.feasibility),
        "severity_reason": template.severity_reason,
        "feasibility_reason": template.feasibility_reason,
        "locations": template.locations,
        "description": template.description,
        "reproduction_steps": template.reproduction_steps,
        "solutions": template.solutions,
        "other_remarks": template.other_remarks,
        "references": template.references,
        "not_found": template.not_found,
    }

    return jsonify(template_data), 200


@templateRouter.route("/add", methods=["POST"])
@templateRouter.route("/add/", methods=["POST"])
@jwt_required()
def template_add():
    """新しい指摘事項テンプレートを追加する。

    Returns:
        tuple[Response, int]: 作成されたテンプレートの情報を含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    template = FindingTemplate(
        title=data.get("title", "テンプレート"),
        severity=data.get("severity", "その他"),
        feasibility=data.get("feasibility", "不可"),
        severity_reason=data.get("severity_reason", ""),
        feasibility_reason=data.get("feasibility_reason", ""),
        description=data.get("description", ""),
        locations=data.get("locations", []),
        reproduction_steps=data.get("reproduction_steps", [""]),
        solutions=data.get("solutions", ""),
        other_remarks=data.get("other_remarks", ""),
        references=data.get("references", []),
        not_found=data.get("not_found", False),
    )

    db.session.add(template)
    db.session.commit()

    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    send_discord_webhook(
        f"{current_user.username}がテンプレート [{template.title}]({request_host}/templates/{template.id}) を追加しました。"
    )
    return jsonify(template.to_dict()), 201


@templateRouter.route("/<int:template_id>/edit", methods=["PUT"])
@templateRouter.route("/<int:template_id>/edit/", methods=["PUT"])
@jwt_required()
def template_edit(template_id: int):
    """指定されたIDの指摘事項テンプレートを編集する。

    Args:
        template_id (int): 編集対象のテンプレートID。

    Returns:
        tuple[Response, int]: 編集後のテンプレートデータを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    template = db.session.get(FindingTemplate, template_id)
    if not template:
        return jsonify({"msg": "Template not found"}), 404
    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    template.title = data.get("title", template.title)
    template.severity = data.get("severity", template.severity)
    template.feasibility = data.get("feasibility", template.feasibility)
    template.severity_reason = data.get("severity_reason", template.severity_reason)
    template.feasibility_reason = data.get("feasibility_reason", template.feasibility_reason)
    template.description = data.get("description", template.description)
    template.solutions = data.get("solutions", template.solutions)
    template.other_remarks = data.get("other_remarks", template.other_remarks)

    template.locations = data.get("locations", template.locations)
    template.reproduction_steps = data.get("reproduction_steps", template.reproduction_steps)
    template.references = data.get("references", template.references)

    template.not_found = data.get("not_found", template.not_found)

    db.session.commit()

    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    send_discord_webhook(
        f"{current_user.username} がテンプレート [{template.title}]({request_host}/templates/{template_id}) を編集しました。"
    )
    return jsonify(template.to_dict()), 200


@templateRouter.route("/<int:template_id>/delete", methods=["DELETE"])
@templateRouter.route("/<int:template_id>/delete/", methods=["DELETE"])
@jwt_required()
def delete_template(template_id: int):
    """指定されたIDの指摘事項テンプレートを削除する。

    管理者のみが削除可能。

    Args:
        template_id (int): 削除対象のテンプレートID。

    Returns:
        tuple[Response, int]: 削除成功メッセージを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    if not current_user.is_admin:
        return jsonify({"msg": "Permission denied"}), 403

    template = db.session.get(FindingTemplate, template_id)
    if not template:
        return jsonify({"msg": "Template not found"}), 404
    db.session.delete(template)
    db.session.commit()

    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    send_discord_webhook(
        f"{current_user.username} がテンプレート [{template.title}] を削除しました。 [テンプレート一覧]({request_host}/templates)"
    )
    return jsonify({"msg": "Template deleted successfully"}), 200


@templateRouter.route("/<int:template_id>/report-data", methods=["GET"])
@templateRouter.route("/<int:template_id>/report-data/", methods=["GET"])
@jwt_required()
def template_report_data(template_id: int):
    """指定されたIDの指摘事項テンプレートのレポート用データを取得する。

    Args:
        template_id (int): 取得対象のテンプレートID。

    Returns:
        tuple[Response, int]: テンプレートのデータを含むJSONレスポンスとステータスコード。
    """
    template = db.session.get(FindingTemplate, template_id)
    if not template:
        return jsonify({"msg": "Template not found"}), 404
    return jsonify(template.to_dict()), 200
