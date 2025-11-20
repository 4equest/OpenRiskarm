from app import db
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash


class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(150), nullable=False, unique=True)
    password_hash = db.Column(db.String(256), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)

    def __init__(self, username, is_admin=False):
        self.username = username
        self.is_admin = is_admin

    assigned_findings = db.relationship(
        "Finding",
        foreign_keys="Finding.assigned_user_id",
        lazy=True,
        back_populates="assigned_user"
    )
    review_assigned_findings = db.relationship(
        "Finding",
        foreign_keys="Finding.reviewer_user_id",
        lazy=True,
        back_populates="reviewer_user"
    )

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "is_admin": self.is_admin,
        }
