import pytest
from unittest.mock import patch, MagicMock
from app.utils.discord import send_discord_webhook
from app.models.setting import Setting

def test_send_discord_webhook_success(client, _db):
    """
    Discord Webhookが正しく送信されることをテストする。
    """
    with client.application.app_context():
        setting = Setting(discord_webhook_url="http://test-webhook.com")
        _db.session.add(setting)
        _db.session.commit()

        with patch('app.utils.discord.requests.post') as mock_post:
            mock_response = MagicMock()
            mock_response.status_code = 204
            mock_post.return_value = mock_response

            send_discord_webhook("test message")

            mock_post.assert_called_once()
            args, kwargs = mock_post.call_args
            assert args[0] == "http://test-webhook.com"
            assert '"content": "test message"' in kwargs['data']
            assert '"username": "open-riskarm"' in kwargs['data']

def test_send_discord_webhook_not_configured(client, _db):
    """
    Webhook URLが設定されていない場合に何も起こらないことをテストする。
    """
    with client.application.app_context():
        setting = Setting(discord_webhook_url="")
        _db.session.add(setting)
        _db.session.commit()

        with patch('app.utils.discord.requests.post') as mock_post:
            send_discord_webhook("test message")
            
            mock_post.assert_not_called()

def test_send_discord_webhook_failure(client, _db):
    """
    Webhook送信が失敗した場合にエラーがログに出力されることをテストする。
    """
    with client.application.app_context():
        setting = Setting(discord_webhook_url="http://test-webhook.com")
        _db.session.add(setting)
        _db.session.commit()

        with patch('app.utils.discord.requests.post') as mock_post, \
             patch('app.utils.discord.current_app.logger.error') as mock_logger:

            mock_response = MagicMock()
            mock_response.status_code = 400
            mock_response.text = "Invalid Webhook"
            mock_post.return_value = mock_response

            send_discord_webhook("test message")

            mock_post.assert_called_once()
            mock_logger.assert_called_once_with("Failed to send Discord webhook: Invalid Webhook")