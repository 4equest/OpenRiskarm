from app import db


class Setting(db.Model):
    __tablename__ = "settings"

    id = db.Column(db.Integer, primary_key=True)
    report_title = db.Column(
        db.String(255), nullable=False, default="脆弱性診断結果_{{domain.name}}"
    )
    not_found_prefix = db.Column(db.String(255), nullable=False, default="[未検出]")
    discord_webhook_url = db.Column(
        db.Text,
        nullable=False,
        default="",
    )
    def __init__(self, report_title=None, not_found_prefix=None, discord_webhook_url=None):
        if report_title is not None:
            self.report_title = report_title
        if not_found_prefix is not None:
            self.not_found_prefix = not_found_prefix
        if discord_webhook_url is not None:
            self.discord_webhook_url = discord_webhook_url

    def to_dict(self):
        return {
            "id": self.id,
            "report_title": self.report_title,
            "not_found_prefix": self.not_found_prefix,
            "discord_webhook_url": self.discord_webhook_url,
        }
