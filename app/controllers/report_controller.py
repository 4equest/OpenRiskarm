import os
from flask import Blueprint, jsonify, request, Response
from flask_jwt_extended import jwt_required, get_jwt, get_jwt_identity
from playwright.sync_api import sync_playwright
from app import db
from app.models.domain import Domain
from app.models.finding import Finding
from app.models.setting import Setting
from app.models.user import User
from app.utils.finding import generate_finding_block # generate_finding_blockをインポートを削除

reportRouter = Blueprint("report", __name__, url_prefix="/api/reports")

@reportRouter.route("/domain/<int:domain_id>/", methods=["GET"])
@jwt_required()
def domain_report_data(domain_id):
    domain = db.session.get(Domain, domain_id)
    if not domain:
        return jsonify({"msg": "Domain not found"}), 404
    findings = domain.get_sorted_findings()
    settings = db.session.scalar(db.select(Setting).limit(1))

    # 各Findingにgenerate_finding_blockを適用を削除
    processed_findings = [generate_finding_block(f).to_dict() for f in findings]

    report_data = {
        "domain": domain.to_dict(),
        "findings": [f.to_dict() for f in findings], # 生のfindingsを返す
        "settings": settings.to_dict() if settings else {},
    }
    return jsonify(report_data), 200


@reportRouter.route("/domain/<int:domain_id>/pdf", methods=["GET"])
@jwt_required()
def generate_domain_report_pdf(domain_id):
    current_user_id = get_jwt_identity()
    current_user = db.session.get(User, current_user_id)
    if not current_user:
        return jsonify({"msg": "User not found"}), 404

    domain = db.session.get(Domain, domain_id)
    if not domain or (domain.deleted and not current_user.is_admin):
        return jsonify({"msg": "Domain not found"}), 404

    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return jsonify({"msg": "Missing or invalid Authorization header"}), 401
    token = auth_header.split(" ")[1]

    frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:5173")
    target_page_url = f"{frontend_url}/reports/domain/{domain.id}"

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        page.add_init_script(
            f"localStorage.setItem('token', '{token}');"
            f"localStorage.setItem('currentUserId', '{current_user_id}');"
        )

        try:
            page.goto(target_page_url, wait_until="networkidle")
            page.wait_for_selector(".finding-link", timeout=30000)

            pdf_bytes = page.pdf(
                format="A4",
                print_background=True,
            )
        except Exception as e:
            browser.close()
            return jsonify({"msg": f"Failed to generate PDF: {str(e)}"}), 500

        browser.close()

    response = Response(pdf_bytes, mimetype="application/pdf")
    response.headers["Content-Disposition"] = "attachment; filename=report.pdf"

    return response

@reportRouter.route("/finding/<int:finding_id>/", methods=["GET"])
@jwt_required()
def finding_report_data(finding_id):
    finding = db.session.get(Finding, finding_id)
    if not finding:
        return jsonify({"msg": "Finding not found"}), 404
    settings = db.session.scalar(db.select(Setting).limit(1))

    # Findingにgenerate_finding_blockを適用を削除
    processed_finding = generate_finding_block(finding)

    report_data = {
        "finding": finding.to_dict(), # 生のfindingを返す
        "settings": settings.to_dict() if settings else {},
    }
    return jsonify(report_data), 200
