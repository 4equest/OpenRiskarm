import json
import random
import string
from datetime import datetime

from flask import (
    Blueprint,
    jsonify,
    request,
)
from flask_jwt_extended import jwt_required, get_jwt_identity

from app import db
from app.models.domain import Domain
from app.models.finding import Finding
from app.models.finding_template import FindingTemplate
from app.models.setting import Setting
from app.models.user import User
from app.utils.discord import send_discord_webhook
from app.utils.finding import generate_finding_block
from app.utils.format import parse_csv_to_json

domainRouter = Blueprint("domain", __name__, url_prefix="/api/domains")


@domainRouter.route("/", methods=["GET"])
@domainRouter.route("", methods=["GET"])
@jwt_required()
def domain_list():
    """ドメインの一覧を取得する。

    クエリパラメータ `show_deleted` が `true` の場合、管理者は論理削除されたドメインも取得できる。
    管理者でない場合は、削除されていないドメインのみが返される。

    Returns:
        tuple[Response, int]: ドメインのリストを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    show_deleted = request.args.get("show_deleted", "false").lower() == "true"

    query = db.select(Domain)
    if not show_deleted or not current_user.is_admin:
        query = query.filter_by(deleted=False)

    domains = db.session.scalars(query).all()
    domains_data = [domain.to_dict() for domain in domains]
    return jsonify(domains_data), 200


@domainRouter.route("/add", methods=["POST"])
@domainRouter.route("/add/", methods=["POST"])
@jwt_required()
def domain_add():
    """新しいドメインを追加する。

    Returns:
        tuple[Response, int]: 作成されたドメインの情報を含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    data = request.get_json(silent=True)
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    name = data.get("name")
    if not name:
        return jsonify({"msg": "Missing 'name' in request"}), 400
    
    description = data.get("description")
    url = data.get("url")
    start_date_str = data.get("start_date")
    end_date_str = data.get("end_date")
    survey_items = data.get("survey_items", [])

    start_date = datetime.strptime(start_date_str, "%Y-%m-%d") if start_date_str else None
    end_date = datetime.strptime(end_date_str, "%Y-%m-%d") if end_date_str else None

    new_domain = Domain(
        name=name,
        description=description,
        url=url,
        start_date=start_date,
        end_date=end_date,
        survey_items=survey_items,
    )
    db.session.add(new_domain)
    db.session.commit()

    send_discord_webhook(
        f'{current_user.username}がドメイン [{new_domain.name}]({request_host}/domains/{new_domain.id}) を追加しました。'
    )
    return jsonify(new_domain.to_dict()), 201


@domainRouter.route("/bulk-add", methods=["POST"])
@jwt_required()
def bulk_domain_add():
    """CSVデータを使用して複数のドメインを一括で追加する。

    管理者のみが実行可能。

    Returns:
        tuple[Response, int]: 追加されたドメイン情報のリストを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    if not current_user.is_admin:
        return jsonify({"msg": "管理者権限が必要です。"}), 403

    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    csv_data = data.get("csv_data")
    if not csv_data:
        return jsonify({"msg": "No CSV data provided"}), 400

    try:
        domains_to_add = parse_csv_to_json(csv_data)
        added_domains = []
        for domain_data in domains_to_add:
            start_date = datetime.strptime(domain_data["start_date"], "%Y-%m-%d") if "start_date" in domain_data else None
            end_date = datetime.strptime(domain_data["end_date"], "%Y-%m-%d") if "end_date" in domain_data else None
            survey_items = domain_data.get("survey_items", [])

            domain = Domain(
                name=domain_data["name"],
                description=domain_data.get("description", ""),
                url=domain_data.get("url", ""),
                start_date=start_date,
                end_date=end_date,
                survey_items=survey_items,
            )
            db.session.add(domain)
            added_domains.append(domain)
        db.session.commit()
        request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
        send_discord_webhook(
            f"{current_user.username}が複数のドメインを一括追加しました。 [ドメイン一覧]({request_host}/domains)"
        )
        return jsonify([d.to_dict() for d in added_domains]), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"msg": f"Invalid CSV format or data: {str(e)}"}), 400


@domainRouter.route("/<int:domain_id>", methods=["GET"])
@domainRouter.route("/<int:domain_id>/", methods=["GET"])
@jwt_required()
def domain_detail(domain_id: int):
    """指定されたIDのドメイン詳細を取得する。

    紐づく指摘事項の情報も含まれる。

    Args:
        domain_id (int): 取得対象のドメインID。

    Returns:
        tuple[Response, int]: ドメインの詳細データを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    domain = db.session.get(Domain, domain_id)
    if not domain or (domain.deleted and not current_user.is_admin):
        return jsonify({"msg": "Domain not found"}), 404
    
    return jsonify(domain.to_dict(include_findings=True)), 200


@domainRouter.route("/<int:domain_id>/edit", methods=["PUT"])
@domainRouter.route("/<int:domain_id>/edit/", methods=["PUT"])
@jwt_required()
def domain_edit(domain_id: int):
    """指定されたIDのドメイン情報を編集する。

    Args:
        domain_id (int): 編集対象のドメインID。

    Returns:
        tuple[Response, int]: 編集後のドメインデータを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    domain = db.session.get(Domain, domain_id)
    if not domain:
        return jsonify({"msg": "Domain not found"}), 404
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    domain.name = data.get("name", domain.name)
    domain.description = data.get("description", domain.description)
    domain.url = data.get("url", domain.url)
    
    start_date_str = data.get("start_date")
    end_date_str = data.get("end_date")

    domain.start_date = datetime.strptime(start_date_str, "%Y-%m-%d") if start_date_str else None
    domain.end_date = datetime.strptime(end_date_str, "%Y-%m-%d") if end_date_str else None
    
    domain.survey_items = data.get("survey_items", domain.survey_items)
    
    db.session.commit()

    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    send_discord_webhook(
        f"{current_user.username}がドメイン [{domain.name}]({request_host}/domains/{domain_id}) を編集しました。"
    )
    return jsonify(domain.to_dict()), 200




@domainRouter.route("/<int:domain_id>/findings", methods=["POST"])
@domainRouter.route("/<int:domain_id>/findings/", methods=["POST"])
@jwt_required()
def add_finding(domain_id: int):
    """指定されたドメインに新しい指摘事項を追加する。

    Args:
        domain_id (int): 指摘事項を追加するドメインのID。

    Returns:
        tuple[Response, int]: 作成された指摘事項のデータを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    data = request.get_json()
    if not data:
        return jsonify({"msg": "Missing JSON in request"}), 400

    report = Finding(
        title=data.get("title", "Finding"),
        assigned_user_id=current_user.id, # assigned_userをassigned_user_idに変更
        status=data.get("status", "NOT_STARTED"),
        domain_id=domain_id,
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

    db.session.add(report)
    db.session.commit()

    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    send_discord_webhook(
        f"{current_user.username}が [{report.title}]({request_host}/domains/{domain_id}/findings/{report.id}) を追加しました。"
    )
    return jsonify(report.to_dict()), 201


@domainRouter.route("/<int:domain_id>/delete", methods=["DELETE"])
@domainRouter.route("/<int:domain_id>/delete/", methods=["DELETE"])
@jwt_required()
def domain_delete(domain_id: int):
    """指定されたIDのドメインを論理削除する。

    管理者のみが削除可能。

    Args:
        domain_id (int): 論理削除対象のドメインID。

    Returns:
        tuple[Response, int]: 削除成功メッセージを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user or not current_user.is_admin:
        return jsonify({"msg": "管理者権限が必要です。"}), 403

    domain = db.session.get(Domain, domain_id)
    if not domain:
        return jsonify({"msg": "Domain not found"}), 404

    domain.deleted = True
    domain.deleted_at = datetime.now()
    db.session.commit()

    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    send_discord_webhook(
        f"{current_user.username}がドメイン [{domain.name}] を削除しました。 [ドメイン一覧]({request_host}/domains)"
    )
    return jsonify({"msg": "Domain deleted successfully"}), 200

@domainRouter.route("/<int:domain_id>/restore", methods=["PUT"])
@domainRouter.route("/<int:domain_id>/restore/", methods=["PUT"])
@jwt_required()
def domain_restore(domain_id: int):
    """指定されたIDの論理削除されたドメインを復元する。

    管理者のみが復元可能。

    Args:
        domain_id (int): 復元対象のドメインID。

    Returns:
        tuple[Response, int]: 復元成功メッセージを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user or not current_user.is_admin:
        return jsonify({"msg": "管理者権限が必要です。"}), 403

    domain = db.session.get(Domain, domain_id)
    if not domain:
        return jsonify({"msg": "Domain not found"}), 404

    domain.deleted = False
    domain.deleted_at = None
    db.session.commit()

    request_host = "/".join(request.headers.get("Referer", "").split("/")[:3])
    send_discord_webhook(
        f"{current_user.username}がドメイン [{domain.name}]({request_host}/domains/{domain_id}) を復元しました。"
    )
    return jsonify({"msg": "Domain restored successfully"}), 200

@domainRouter.route("/<int:domain_id>/findings", methods=["GET"])
@domainRouter.route("/<int:domain_id>/findings/", methods=["GET"])
@jwt_required()
def domain_findings_list(domain_id: int):
    """指定されたドメインに紐づく指摘事項の一覧を取得する。

    Args:
        domain_id (int): 指摘事項を取得するドメインのID。

    Returns:
        tuple[Response, int]: 指摘事項のリストを含むJSONレスポンスとステータスコード。
    """
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    domain = db.session.get(Domain, domain_id)
    if not domain or (domain.deleted and not current_user.is_admin):
        return jsonify({"msg": "Domain not found"}), 404
    
    # ドメインが削除されている場合、そのドメインに属するFindingも非表示にする
    # ただし、管理者の場合は表示できるようにする
    if domain.deleted and not current_user.is_admin:
        findings = []
    else:
        findings = db.session.scalars(db.select(Finding).filter_by(domain_id=domain_id, deleted=False)).all()
    
    return jsonify([f.to_dict() for f in findings]), 200
