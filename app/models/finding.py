from app import db
from sqlalchemy.dialects.sqlite import JSON
from sqlalchemy import event
from sqlalchemy.orm import validates


class Finding(db.Model):
    __tablename__ = "findings"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    title = db.Column(db.String(200), nullable=False)
    assigned_user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    reviewer_user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    status = db.Column(
        db.Enum("NOT_STARTED", "WIP", "COMPLETED", "REVIEWED", name="report_status"),
        default="NOT_STARTED",
        nullable=False,
    )
    not_found = db.Column(db.Boolean, nullable=False, default=False)
    severity = db.Column(
        db.Enum("重大", "高", "中", "低", "その他", name="severity_levels"),
        nullable=False,
        default="その他",
        server_default="その他",
    )
    feasibility = db.Column(
        db.Enum("高", "中", "低", "不可", name="feasibility_levels"),
        nullable=False,
        default="不可",
        server_default="不可",
    )
    severity_reason = db.Column(db.Text, nullable=False, default="")
    feasibility_reason = db.Column(db.Text, nullable=False, default="")
    locations = db.Column(
        JSON, nullable=False, default=[]
    )  # [{"method": str, "url": str, "parameter": str}, ...]
    description = db.Column(db.Text, nullable=False, default="")
    reproduction_steps = db.Column(
        JSON, nullable=False, default=[""]
    )  # [str, str, ...]
    solutions = db.Column(db.Text, nullable=False, default="")
    other_remarks = db.Column(db.Text, nullable=False, default="")
    references = db.Column(JSON, nullable=False, default=[])  # [str, str, ...]
    domain_id = db.Column(db.Integer, db.ForeignKey("domains.id"), nullable=True)
    risk_level = db.Column(
        db.Enum("緊急", "高", "中", "低", "その他", name="risk_levels"),
        nullable=False,
        default="その他",
    )
    deleted = db.Column(db.Boolean, nullable=False, default=False)
    deleted_at = db.Column(db.DateTime, nullable=True)

    # リレーションシップの定義
    domain = db.relationship("Domain", back_populates="findings", lazy=True)
    assigned_user = db.relationship("User", foreign_keys=[assigned_user_id], lazy=True, back_populates="assigned_findings")
    reviewer_user = db.relationship("User", foreign_keys=[reviewer_user_id], lazy=True, back_populates="review_assigned_findings")

    def __init__(self, title, assigned_user_id, status, domain_id, severity, feasibility, severity_reason, feasibility_reason, description, locations, reproduction_steps, solutions, other_remarks, references, not_found, reviewer_user_id=None):
        self.title = title
        self.assigned_user_id = assigned_user_id
        self.reviewer_user_id = reviewer_user_id
        self.status = status
        self.domain_id = domain_id
        self.severity = severity
        self.feasibility = feasibility
        self.severity_reason = severity_reason
        self.feasibility_reason = feasibility_reason
        self.description = description
        self.locations = locations
        self.reproduction_steps = reproduction_steps
        self.solutions = solutions
        self.other_remarks = other_remarks
        self.references = references
        self.not_found = not_found
        self.deleted = False
        self.deleted_at = None

    def to_dict(self):
        data = {
            "id": self.id,
            "title": self.title,
            "assigned_user_id": self.assigned_user_id,
            "reviewer_user_id": self.reviewer_user_id,
            "status": str(self.status), # Enumを文字列に変換
            "not_found": self.not_found,
            "severity": str(self.severity), # Enumを文字列に変換
            "feasibility": str(self.feasibility), # Enumを文字列に変換
            "severity_reason": self.severity_reason,
            "feasibility_reason": self.feasibility_reason,
            "locations": self.locations,
            "description": self.description,
            "reproduction_steps": self.reproduction_steps,
            "solutions": self.solutions,
            "other_remarks": self.other_remarks,
            "references": self.references,
            "domain_id": self.domain_id,
            "risk_level": str(self.risk_level), # Enumを文字列に変換
            "deleted": self.deleted,
            "deleted_at": self.deleted_at.isoformat() if self.deleted_at else None,
        }
        if self.domain:
            data["domain"] = self.domain.to_dict(include_findings=False) # 循環参照を防ぐため
        if self.assigned_user:
            data["assigned_user"] = self.assigned_user.to_dict()
        # reviewer_userがNoneでない場合のみ追加
        if self.reviewer_user:
            data["reviewer_user"] = self.reviewer_user.to_dict()
        else:
            data["reviewer_user"] = None # 明示的にNoneを設定
        return data

    # 重複するカラム定義を削除
    # severity = db.Column(
    #     db.Enum("重大", "高", "中", "低", "その他", name="severity_levels"),
    #     nullable=False,
    #     default="その他",
    #     server_default="その他",
    # )
    # feasibility = db.Column(
    #     db.Enum("高", "中", "低", "不可", name="feasibility_levels"),
    #     nullable=False,
    #     default="不可",
    #     server_default="不可",
    # )
    # severity_reason = db.Column(db.Text, nullable=False, default="")
    # feasibility_reason = db.Column(db.Text, nullable=False, default="")
    # locations = db.Column(
    #     JSON, nullable=False, default=[]
    # )  # [{"method": str, "url": str, "parameter": str}, ...]
    # description = db.Column(db.Text, nullable=False, default="")
    # reproduction_steps = db.Column(
    #     JSON, nullable=False, default=[""]
    # )  # [str, str, ...]
    # solutions = db.Column(db.Text, nullable=False, default="")
    # other_remarks = db.Column(db.Text, nullable=False, default="")
    # references = db.Column(JSON, nullable=False, default=[])  # [str, str, ...]

    # domain_id = db.Column(db.Integer, db.ForeignKey("domains.id"), nullable=True)

    # risk_level = db.Column(
    #     db.Enum("緊急", "高", "中", "低", "その他", name="risk_levels"),
    #     nullable=False,
    #     default="その他",
    # )

    # リスクレベル計算用のマトリックス
    severity_levels = ["重大", "高", "中", "低", "その他"]
    feasibility_levels = ["高", "中", "低", "不可"]
    risk_matrix = [
        ["緊急", "緊急", "高", "中", "その他"],
        ["緊急", "高", "中", "低", "その他"],
        ["高", "中", "低", "低", "その他"],
        ["中", "低", "低", "低", "その他"],
    ]

    def update_risk_level(self):
        if self.severity is None or self.feasibility is None:
            return
        severity_index = self.severity_levels.index(self.severity)
        feasibility_index = self.feasibility_levels.index(self.feasibility)
        self.risk_level = self.risk_matrix[feasibility_index][severity_index]


# データの変更があったときにリスクレベルを自動で更新
@event.listens_for(Finding, "before_insert")
@event.listens_for(Finding, "before_update")
def before_save_calculate_risk_level(mapper, connection, target):
    target.update_risk_level()
