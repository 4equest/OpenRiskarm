from app import db
from sqlalchemy.dialects.sqlite import JSON
from sqlalchemy.sql import case
from app.models.finding import Finding
from datetime import datetime


class Domain(db.Model):
    __tablename__ = "domains"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(
        db.String(200),
        nullable=False,
    )
    description = db.Column(db.Text, nullable=False, default="", server_default="")
    url = db.Column(db.String(200), nullable=False, default="", server_default="")
    start_date = db.Column(db.DateTime, nullable=False, default=db.func.now())
    end_date = db.Column(db.DateTime, nullable=False, default=db.func.now())
    survey_items = db.Column(JSON, nullable=False, default="", server_default='[""]')
    deleted = db.Column(db.Boolean, nullable=False, default=False)
    deleted_at = db.Column(db.DateTime, nullable=True)

    # findingsはrisk_level, severity, feasibilityでソート
    findings = db.relationship(
        "Finding",
        lazy=True,
        order_by="(Finding.risk_level, Finding.severity, Finding.feasibility)",
        back_populates="domain"
    )

    def __init__(self, name, description, url, start_date, end_date, survey_items):
        self.name = name
        self.description = description
        self.url = url
        self.start_date = start_date
        self.end_date = end_date
        self.survey_items = survey_items
        self.deleted = False
        self.deleted_at = None

    # されてると思ったけどされてないからメソッドで実装
    # type: ignore
    def get_sorted_findings(self):
        return (
            db.session.execute(
                db.select(Finding)
                .filter_by(domain_id=self.id, deleted=False) # 削除されていないFindingのみ取得
                .order_by(
                    case(
                        (db.cast(Finding.risk_level, db.String) == "緊急", 1),
                        (db.cast(Finding.risk_level, db.String) == "高", 2),
                        (db.cast(Finding.risk_level, db.String) == "中", 3),
                        (db.cast(Finding.risk_level, db.String) == "低", 4),
                        (db.cast(Finding.risk_level, db.String) == "その他", 5),
                        else_=6
                    ),
                    case(
                        (db.cast(Finding.severity, db.String) == "重大", 1), # type: ignore
                        (db.cast(Finding.severity, db.String) == "高", 2), # type: ignore
                        (db.cast(Finding.severity, db.String) == "中", 3), # type: ignore
                        (db.cast(Finding.severity, db.String) == "低", 4), # type: ignore
                        (db.cast(Finding.severity, db.String) == "その他", 5), # type: ignore
                        else_=6
                    ),
                    case(
                        (db.cast(Finding.feasibility, db.String) == "高", 1), # type: ignore
                        (db.cast(Finding.feasibility, db.String) == "中", 2), # type: ignore
                        (db.cast(Finding.feasibility, db.String) == "低", 3), # type: ignore
                        (db.cast(Finding.feasibility, db.String) == "不可", 4), # type: ignore
                        else_=5
                    ),
                )
            )
            .scalars()
            .all()
        )

    def to_dict(self, include_findings=False):
        data = {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "url": self.url,
            "start_date": self.start_date.isoformat() if self.start_date else None,
            "end_date": self.end_date.isoformat() if self.end_date else None,
            "survey_items": self.survey_items,
            "deleted": self.deleted,
            "deleted_at": self.deleted_at.isoformat() if self.deleted_at else None,
            "findings_count": db.session.scalar(db.select(db.func.count(Finding.id)).filter_by(domain_id=self.id, deleted=False)),
        }
        if include_findings:
            data["findings"] = [finding.to_dict() for finding in self.get_sorted_findings()]
        return data
