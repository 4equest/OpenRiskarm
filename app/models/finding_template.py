from app import db
from sqlalchemy.dialects.sqlite import JSON
from sqlalchemy import event
from sqlalchemy.orm import validates


class FindingTemplate(db.Model):
    __tablename__ = "finding_templates"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    title = db.Column(db.String(200), nullable=False, default="Findingテンプレート")
    not_found = db.Column(db.Boolean, nullable=False, default=False)

    severity = db.Column(
        db.Enum("重大", "高", "中", "低", "その他", name="severity_levels"),
        nullable=False,
        default="その他",
    )
    feasibility = db.Column(
        db.Enum("高", "中", "低", "不可", name="feasibility_levels"),
        nullable=False,
        default="不可",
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

    risk_level = db.Column(
        db.Enum("緊急", "高", "中", "低", "その他", name="risk_levels"),
        nullable=False,
        default="その他",
    )

    def __init__(self, title, severity, feasibility, severity_reason, feasibility_reason, description, locations, reproduction_steps, solutions, other_remarks, references, not_found):
        self.title = title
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

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "not_found": self.not_found,
            "severity": str(self.severity),
            "feasibility": str(self.feasibility),
            "severity_reason": self.severity_reason,
            "feasibility_reason": self.feasibility_reason,
            "locations": self.locations,
            "description": self.description,
            "reproduction_steps": self.reproduction_steps,
            "solutions": self.solutions,
            "other_remarks": self.other_remarks,
            "references": self.references,
            "risk_level": str(self.risk_level),
        }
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

    risk_level = db.Column(
        db.Enum("緊急", "高", "中", "低", "その他", name="risk_levels"),
        nullable=False,
        default="その他",
    )

    # リスクレベル計算用のマトリックス
    severity_levels = ["重大", "高", "中", "低", "その他"]
    feasibility_levels = ["高", "中", "低", "不可"]
    risk_matrix = [
        ["緊急", "緊急", "高", "中", "その他"],
        ["緊急", "高", "中", "低", "その他"],
        ["高", "中", "低", "低", "その他"],
        ["中", "低", "低", "低", "その他"],
    ]

    @validates("severity", "feasibility")
    def validate_and_update_risk_level(self, key, value):
        if key == "severity":
            if value not in self.severity_levels:
                raise ValueError(f"Invalid severity level: {value}")
        elif key == "feasibility":
            if value not in self.feasibility_levels:
                raise ValueError(f"Invalid feasibility level: {value}")

        self.update_risk_level()
        return value

    def update_risk_level(self):
        if self.severity is None or self.feasibility is None:
            return
        severity_index = self.severity_levels.index(self.severity)
        feasibility_index = self.feasibility_levels.index(self.feasibility)
        self.risk_level = self.risk_matrix[feasibility_index][severity_index]


# データの変更があったときにリスクレベルを自動で更新
@event.listens_for(FindingTemplate, "after_insert")
@event.listens_for(FindingTemplate, "after_update")
def calculate_risk_level(mapper, connection, target):
    target.update_risk_level()
    # イベントリスナー内ではセッションをコミットしない
    # 変更はORMによって自動的に追跡され、後でコミットされる
