import json
import requests

from flask import current_app
from app.models.setting import Setting


def send_discord_webhook(message):
    setting = Setting.query.first()
    if (
            not setting
            or not setting.discord_webhook_url
            or setting.discord_webhook_url.strip() == ""
    ):
        return

    webhook_url = setting.discord_webhook_url
    data = {"username": "open-riskarm", "content": message}
    headers = {
        "Content-Type": "application/json",
    }
    response = requests.post(webhook_url, headers=headers, data=json.dumps(data))
    if response.status_code != 204:
        current_app.logger.error(f"Failed to send Discord webhook: {response.text}")
